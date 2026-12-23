import { BadGatewayException, type INestApplication, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService, saveFile, saveTemp } from "@constructhub/service-kit";
import request from "supertest";
import { createTestApp, createUser } from "@constructhub/service-kit/dist/testing/helpers";
import { AppModule } from "../src/app.module";
import { LlmService } from "@constructhub/llm";
import { randomBytes } from "node:crypto";
import { Writable } from "node:stream";
import { DossierService } from "../src/dossier/dossier.service";
import { DossierQueue } from "../src/dossier/dossier.queue";
import { Extractor } from "../src/dossier/extractor";
import { IntakeService } from "../src/dossier/intake.service";
import { DocumentParser } from "../src/dossier/parser";

// Links need R2; here a test writes the file where the browser would have sent it.
jest.mock("@constructhub/service-kit", () => ({
  ...jest.requireActual("@constructhub/service-kit"),
  uploadUrl: async (id: string) => `https://r2.test/${id}`,
}));

let app: INestApplication;
let manager: Awaited<ReturnType<typeof createUser>>;
let viewer: Awaited<ReturnType<typeof createUser>>;
let base: string;
let queue: { land: jest.SpyInstance; read: jest.SpyInstance };

/** Asks for a link, "uploads" the bytes and lets the background job find them. Returns the document's id. */
async function upload(itemCode: string, fileName: string, content: string) {
  const data = Buffer.from(content);
  const res = await manager.post(`${base}/dossier/${itemCode}/uploads`).send({ files: [{ fileName, size: data.length }] }).expect(201);
  const { id } = res.body[0] as { id: string };
  await saveTemp(id, data);
  expect(await app.get(IntakeService).land(id)).toBe(true);
  return id;
}
const row = (id: string) => app.get(PrismaService).document.findUniqueOrThrow({ where: { id } });

beforeAll(async () => {
  const { app: started, prisma } = await createTestApp(AppModule);
  app = started;
  // The jobs run in the service process, on Redis; tests call them directly.
  const jobs = app.get(DossierQueue);
  queue = { land: jest.spyOn(jobs, "land").mockResolvedValue(), read: jest.spyOn(jobs, "read").mockResolvedValue() };
  manager = await createUser(app, "manager@test.local", false, "MANAGER");
  viewer = await createUser(app, "viewer@test.local");
  // Projects and contracts belong to core-service; here they are plain rows in the shared database.
  const project = await prisma.project.create({
    data: {
      code: "P1",
      name: "P1",
      structureType: "ROAD",
      workType: "NEW_CONSTRUCTION",
      members: { create: [{ userId: manager.user.id }, { userId: viewer.user.id }] },
    },
  });
  const contract = await prisma.contract.create({ data: { projectId: project.id, number: "01/HĐ" } });
  base = `/api/projects/${project.id}/contracts/${contract.id}`;
});

afterAll(() => app.close());

describe("settlement dossier", () => {
  let documentId: string;

  it("lists every checklist item, all empty at first", async () => {
    const res = await viewer.get(`${base}/dossier`).expect(200);
    expect(res.body.items).toHaveLength(15);
    expect(res.body.items.every((i: { documents: unknown[] }) => i.documents.length === 0)).toBe(true);
  });

  it("files an upload once it is in storage and keeps Vietnamese file names", async () => {
    const size = Buffer.from("%PDF hop dong").length;
    const res = await manager.post(`${base}/dossier/CON-01/uploads`).send({ files: [{ fileName: "Hợp đồng ký.pdf", size }] }).expect(201);
    documentId = res.body[0].id;
    expect(res.body).toEqual([{ id: documentId, url: `https://r2.test/${documentId}` }]);
    expect(queue.land).toHaveBeenCalledWith(documentId);

    const conItem = async () => (await viewer.get(`${base}/dossier`).expect(200)).body.items.find((i: { code: string }) => i.code === "CON-01");
    const intake = app.get(IntakeService);
    expect(await intake.land(documentId)).toBe(false); // nothing there yet
    expect(await conItem()).toMatchObject({ documents: [], uploads: [{ id: documentId, fileName: "Hợp đồng ký.pdf", status: "ACCEPTED" }] });

    await saveTemp(documentId, Buffer.from("%PDF hop dong"));
    expect(await intake.land(documentId)).toBe(true);
    expect(await intake.land(documentId)).toBe(true); // a job that runs twice files it once
    expect(await conItem()).toMatchObject({
      uploads: [],
      documents: [{ id: documentId, fileName: "Hợp đồng ký.pdf", mimeType: "application/pdf", size, status: "UPLOADED", processing: "NOT_STARTED" }],
    });
    expect((await conItem()).documents).toHaveLength(1);
    expect(queue.read).toHaveBeenCalledWith({ documentId, actorId: manager.user.id });
  });

  it("fails an upload whose file never came or has another size", async () => {
    const prisma = app.get(PrismaService);
    const res = await manager
      .post(`${base}/dossier/CON-01/uploads`)
      .send({ files: [{ fileName: "a.pdf", size: 3 }, { fileName: "b.pdf", size: 3 }] })
      .expect(201);
    const [late, wrong] = res.body.map((u: { id: string }) => u.id);
    await prisma.uploadRequest.update({ where: { id: late }, data: { expiresAt: new Date(Date.now() - 60_000) } });
    await saveTemp(wrong, Buffer.from("four"));
    for (const id of [late, wrong]) {
      expect(await app.get(IntakeService).land(id)).toBe(true);
      expect((await prisma.uploadRequest.findUniqueOrThrow({ where: { id } })).status).toBe("FAILED");
      expect(await prisma.document.count({ where: { id } })).toBe(0);
    }
  });

  it("serves the original bytes back", async () => {
    const res = await viewer.get(`${base}/documents/${documentId}/file`).buffer(true).expect(200);
    expect(res.body.toString()).toBe("%PDF hop dong");
    expect(res.headers["content-disposition"]).toMatch(/^attachment;/);
  });

  it("shows a PDF inline on request but never a file the browser could run", async () => {
    const pdf = await viewer.get(`${base}/documents/${documentId}/file?inline=1`).expect(200);
    expect(pdf.headers["content-disposition"]).toMatch(/^inline;/);

    const word = await upload("CON-01", "cu.doc", "<script>alert(1)</script>");
    expect(await row(word)).toMatchObject({ mimeType: "application/msword", processing: "SKIPPED" });
    const res = await viewer.get(`${base}/documents/${word}/file?inline=1`).expect(200);
    expect(res.headers["content-disposition"]).toMatch(/^attachment;/);
    await manager.post(`${base}/documents/${word}/extract`).expect(400);
    await manager.delete(`${base}/documents/${word}`).expect(200);
  });

  it("gives links only to who may upload, for a real item and files it takes", async () => {
    const ask = (who: typeof manager, item: string, files: object[]) => who.post(`${base}/dossier/${item}/uploads`).send({ files });
    const file = { fileName: "x.pdf", size: 1 };
    await ask(viewer, "CON-01", [file]).expect(403);
    await ask(manager, "NOPE", [file]).expect(404);
    await ask(manager, "CON-01", []).expect(400);
    await ask(manager, "CON-01", [{ fileName: "x.html", size: 1 }]).expect(400);
    await ask(manager, "CON-01", [{ fileName: "x.pdf", size: 50 * 1024 * 1024 + 1 }]).expect(400);
    await ask(manager, "CON-01", [{ fileName: "x.pdf", size: 0 }]).expect(400);
    await ask(manager, "CON-01", Array(21).fill(file)).expect(400);
  });

  it("stops writing the zip when the client leaves, and fails when a file cannot be read", async () => {
    const service = app.get(DossierService);
    const entries = [{ sha256: await saveFile(randomBytes(2_000_000)), name: "a" }, { sha256: await saveFile(randomBytes(2_000_000)), name: "b" }];
    const leaves = new Writable({ write() { this.destroy(); } });
    await service.writeZip(entries, leaves); // used to wait forever

    const out = new Writable({ write: (_chunk, _enc, done) => done() });
    await expect(service.writeZip([{ sha256: "0".repeat(64), name: "a" }], out)).rejects.toThrow("ENOENT");
    expect(out.destroyed).toBe(true);
  });

  it("zips the dossier with one folder per item", async () => {
    await upload("CON-01", "Hợp đồng ký.pdf", "other");
    const res = await viewer.get(`${base}/dossier.zip`).buffer(true).parse((r: NodeJS.ReadableStream, cb: (err: Error | null, body: Buffer) => void) => {
      const chunks: Buffer[] = [];
      r.on("data", (c: Buffer) => chunks.push(c));
      r.on("end", () => cb(null, Buffer.concat(chunks)));
    }).expect(200);
    const zip = (res.body as Buffer).toString("utf8");
    expect(zip.startsWith("PK")).toBe(true);
    expect(zip).toContain("01. CON-01 Hợp đồng thi công đã ký/Hợp đồng ký.pdf");
    expect(zip).toContain("01. CON-01 Hợp đồng thi công đã ký/Hợp đồng ký (2).pdf");
  });

  it("drafts fields with AI, then a person confirms them", async () => {
    const draft = { number: "01/HĐ", signed_on: "2026-01-15", value: "15000000000" };
    // Stands in for the worker, a separate process.
    const parse = jest.spyOn(app.get(DocumentParser), "parse").mockResolvedValue({ text: "[Trang 1]\nSố 01/HĐ" });
    const ask = jest.spyOn(app.get(LlmService), "ask").mockResolvedValue({ ...draft, matches_type: true, made_up: "x" });

    await viewer.post(`${base}/documents/${documentId}/extract`).expect(403);
    queue.read.mockClear();
    await manager.post(`${base}/documents/${documentId}/extract`).expect(201);
    expect(queue.read).toHaveBeenCalledWith({ documentId, actorId: manager.user.id });
    await app.get(IntakeService).read({ documentId, actorId: manager.user.id });
    expect(parse).toHaveBeenCalledWith("Hợp đồng ký.pdf", "application/pdf", Buffer.from("%PDF hop dong"));
    expect(ask.mock.calls[0]![0].prompt).toContain("[Trang 1]\nSố 01/HĐ");
    expect(ask.mock.calls[0]![0].file).toBeUndefined();
    parse.mockRestore();
    ask.mockRestore();

    let item = (await viewer.get(`${base}/dossier`).expect(200)).body.items.find((i: { code: string }) => i.code === "CON-01");
    expect(item.fields.map((f: { key: string }) => f.key)).toEqual(["number", "signed_on", "value"]);
    expect(item.documents[0]).toMatchObject({ status: "UPLOADED", processing: "PASSED", processingNotes: [], extracted: draft, metadata: null });

    await viewer.put(`${base}/documents/${documentId}/metadata`).send({ values: draft }).expect(403);
    const bad = await manager.put(`${base}/documents/${documentId}/metadata`).send({ values: { ...draft, signed_on: "15/01/2026" } }).expect(400);
    expect(bad.body.message).toContain("Ngày ký: sai định dạng date");

    await manager.put(`${base}/documents/${documentId}/metadata`).send({ values: draft }).expect(200);
    item = (await viewer.get(`${base}/dossier`).expect(200)).body.items.find((i: { code: string }) => i.code === "CON-01");
    expect(item.documents[0]).toMatchObject({ status: "CONFIRMED", metadata: draft });
  });

  it("flags a copy, a repeated number, the wrong type and missing fields, and never confirms or drops them", async () => {
    const parse = jest.spyOn(app.get(DocumentParser), "parse").mockResolvedValue({ text: "x" });
    const ask = jest.spyOn(app.get(LlmService), "ask");
    const full = { matches_type: true, number: "02/HĐ", signed_on: "2026-01-15", value: "1" };
    const cases = [
      { content: "%PDF hop dong", answer: undefined, notes: ["Trùng nội dung với file Hợp đồng ký.pdf (CON-01)."] },
      { content: "scan 2", answer: { ...full, number: "01 / hđ" }, notes: ["Trùng số 01 / hđ với file Hợp đồng ký.pdf."] },
      { content: "la", answer: { ...full, matches_type: false, value: null }, notes: ["AI thấy nội dung không phải Hợp đồng thi công."] },
      { content: "thieu", answer: { ...full, number: "03/HĐ", value: null }, notes: ["Giá trị hợp đồng: bắt buộc"] },
    ];
    for (const { content, answer, notes } of cases) {
      ask.mockClear();
      if (answer) ask.mockResolvedValue(answer);
      const id = await upload("CON-01", "ban khac.pdf", content);
      await app.get(IntakeService).read({ documentId: id, actorId: manager.user.id });
      expect(ask).toHaveBeenCalledTimes(answer ? 1 : 0); // a copy costs no AI call
      expect(await row(id)).toMatchObject({ processing: "NEEDS_REVIEW", processingNotes: notes, status: "UPLOADED", metadata: null });
      await manager.delete(`${base}/documents/${id}`).expect(200);
    }
    parse.mockRestore();
    ask.mockRestore();
  });

  it("keeps what a person confirmed when AI reads again, and says why a reading failed", async () => {
    const intake = app.get(IntakeService);
    const job = { documentId, actorId: manager.user.id };
    const parse = jest.spyOn(app.get(DocumentParser), "parse").mockResolvedValue({ text: "x" });
    const ask = jest.spyOn(app.get(LlmService), "ask").mockResolvedValue({ matches_type: true, number: "99", signed_on: "2026-02-02", value: "9" });
    await intake.read(job);
    expect(await row(documentId)).toMatchObject({ status: "CONFIRMED", metadata: { number: "01/HĐ" }, extracted: { number: "99" } });

    ask.mockRejectedValue(new BadGatewayException("AI bận"));
    await expect(intake.read(job)).rejects.toThrow("AI bận");
    await intake.failReading(job, new BadGatewayException("AI bận"));
    expect(await row(documentId)).toMatchObject({ processing: "FAILED", processingNotes: ["AI bận"], status: "CONFIRMED" });
    await intake.failReading(job, new Error("connect ECONNREFUSED 10.0.0.1"));
    expect((await row(documentId)).processingNotes).toEqual(["Xử lý tài liệu bị lỗi. Hãy thử lại."]);
    parse.mockRestore();
    ask.mockRestore();
  });

  it("checks the dossier by rule: a confirmed contract, every other required item missing", async () => {
    const res = await viewer.get(`${base}/dossier/validation`).expect(200);
    expect(res.body.rulesVersion).toBe(2);
    const missing = res.body.findings.filter((f: { rule: string }) => f.rule === "COMPLETENESS.MISSING").map((f: { itemCode: string }) => f.itemCode);
    expect(missing).toContain("SET-01");
    expect(missing).not.toContain("CON-01");
  });

  it("lets AI review the dossier with the knowledge, dropping references it made up", async () => {
    const ask = jest.spyOn(app.get(LlmService), "ask").mockResolvedValue({
      findings: [
        { severity: "warning", itemCode: "CON-01", documentId: documentId, message: "M1", basis: "Mục 3", suggestion: "S1" },
        { severity: "fatal", itemCode: "XX-99", documentId: "made-up", message: "M2", basis: "", suggestion: "S2" },
      ],
    });
    await viewer.post(`${base}/dossier/review`).expect(403);
    const res = await manager.post(`${base}/dossier/review`).expect(201);
    expect(res.body.knowledge).toBe("dossier-review.v1");
    expect(res.body.findings).toEqual([
      { rule: "AI.REVIEW", severity: "warning", itemCode: "CON-01", documentId, message: "M1", suggestion: "S1 (Căn cứ: Mục 3)" },
      { rule: "AI.REVIEW", severity: "warning", message: "M2", suggestion: "S2" },
    ]);
    const { system, prompt } = ask.mock.calls[0]![0];
    expect(system).toContain("Nghị định 37/2015/NĐ-CP");
    expect(prompt).toContain(documentId);
    expect(prompt).toContain("Thiếu tài liệu bắt buộc");
    ask.mockRestore();
  });

  it("reviews one document with the skill of its type, and refuses a type that has none", async () => {
    const parse = jest.spyOn(app.get(DocumentParser), "parse").mockResolvedValue({ text: "[Trang 1]\nSố 01/HĐ" });
    const ask = jest.spyOn(app.get(LlmService), "ask").mockResolvedValue({
      findings: [{ severity: "error", location: "Trang 1", message: "Số khác chữ", basis: "Mục 2", suggestion: "Sửa" }],
    });
    await viewer.post(`${base}/documents/${documentId}/review`).expect(403);
    const res = await manager.post(`${base}/documents/${documentId}/review`).expect(201);
    expect(res.body).toEqual({
      knowledge: "contract-review.v1",
      findings: [{ rule: "AI.DOCUMENT", severity: "error", itemCode: "CON-01", documentId, message: "Trang 1: Số khác chữ", suggestion: "Sửa (Căn cứ: Mục 2)" }],
    });
    expect(ask.mock.calls[0]![0].system).toContain("# Kiến thức kiểm tra hợp đồng thi công");
    expect(ask.mock.calls[0]![0].prompt).toContain("Số 01/HĐ");

    const drawing = await upload("ASB-01", "bv.pdf", "x");
    await manager.post(`${base}/documents/${drawing}/review`).expect(400);
    await manager.delete(`${base}/documents/${drawing}`).expect(200);
    expect(ask).toHaveBeenCalledTimes(1);
    parse.mockRestore();
    ask.mockRestore();
  });

  it("removes a file from the dossier without deleting the record", async () => {
    await viewer.delete(`${base}/documents/${documentId}`).expect(403);
    await manager.delete(`${base}/documents/${documentId}`).expect(200);
    const dossier = await viewer.get(`${base}/dossier`).expect(200);
    const item = dossier.body.items.find((i: { code: string }) => i.code === "CON-01");
    expect(item.documents).toHaveLength(1);
    // The file itself is still retrievable for the audit trail.
    await viewer.get(`${base}/documents/${documentId}/file`).expect(200);
  });
});

describe("AI provider choice", () => {
  const type = { code: "X", name: "X", fields: [{ key: "number", label: "Số", type: "text" as const, required: true }] };
  const pdf = Buffer.from("%PDF");
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  it("rejects an unknown provider and a provider without its key, before any network call", async () => {
    for (const k of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"]) delete process.env[k];
    process.env.AI_PROVIDER = "toString";
    await expect(new Extractor(new LlmService()).extract(type, { file: { data: pdf, mimeType: "application/pdf" } })).rejects.toThrow("AI_PROVIDER không hợp lệ");
    for (const [provider, key] of [["claude", "ANTHROPIC_API_KEY"], ["openai", "OPENAI_API_KEY"], ["google", "GEMINI_API_KEY"]]) {
      process.env.AI_PROVIDER = provider;
      await expect(new Extractor(new LlmService()).extract(type, { file: { data: pdf, mimeType: "application/pdf" } })).rejects.toThrow(`đặt ${key}`);
    }
    process.env.OPENAI_API_KEY = "test";
    process.env.AI_PROVIDER = "openai";
    await expect(new Extractor(new LlmService()).extract(type, { file: { data: pdf, mimeType: "text/html" } })).rejects.toThrow("chỉ đọc được PDF hoặc ảnh");
  });
});

describe("document parser", () => {
  it("sends photos straight to AI and turns away formats nobody can read, without the queue", async () => {
    const parser = new DocumentParser();
    const data = Buffer.from("x");
    expect(await parser.parse("anh.png", "image/png", data)).toEqual({ file: { data, mimeType: "image/png" } });
    await expect(parser.parse("cu.DOC", "application/msword", data)).rejects.toThrow("Lưu lại thành .docx");
    await expect(parser.parse("x.html", "text/html", data)).rejects.toThrow("Chỉ đọc được");
  });
});

describe("sandbox", () => {
  const pdf = (name: string) => [Buffer.from(name), { filename: name, contentType: "application/pdf" }] as const;
  let ask: jest.SpyInstance;
  let parse: jest.SpyInstance;
  // The worker is a separate process; here every file goes to AI as it is unless a test says otherwise.
  beforeEach(() => {
    parse = jest.spyOn(app.get(DocumentParser), "parse").mockImplementation(async (_name, mimeType, data) => ({ file: { data, mimeType } }));
  });
  afterEach(() => {
    ask.mockRestore();
    parse.mockRestore();
  });

  it("gives AI the parsed text instead of the file, and passes on where each value was found", async () => {
    parse.mockResolvedValue({ text: "[Sheet QT]\nB7: 5500000000" });
    ask = jest.spyOn(app.get(LlmService), "ask").mockImplementation(async ({ prompt }) =>
      prompt.includes("B7: 5500000000")
        ? { itemCode: "SET-01", fields: [{ key: "remaining_value", value: "5500000000", source: "Sheet QT, ô B7" }, { key: "paid_value", value: "1", source: "" }] }
        : { findings: [], passed: [] },
    );
    const res = await viewer.post("/api/sandbox/assess").attach("files", Buffer.from("PK"), "Quyết toán.xlsx").expect(201);
    expect(parse.mock.calls[0]![0]).toBe("Quyết toán.xlsx");
    expect(ask.mock.calls[0]![0].file).toBeUndefined();
    expect(res.body.files[0]).toMatchObject({ itemCode: "SET-01", sources: { remaining_value: "Sheet QT, ô B7" } });
    expect(res.body.files[0].sources).not.toHaveProperty("paid_value");
  });

  it("files and reads each upload, then reports what is wrong and what is right, storing nothing", async () => {
    const before = await app.get(PrismaService).document.count();
    ask = jest.spyOn(app.get(LlmService), "ask").mockImplementation(async ({ file }) => {
      const name = file?.data.toString();
      if (name === "Hợp đồng.pdf") {
        const fields = [
          { key: "number", value: "01/HĐ" }, { key: "signed_on", value: "2026-03-01" }, { key: "value", value: "1000" }, { key: "made_up", value: "x" },
        ];
        return { itemCode: "CON-01", fields };
      }
      if (name === "la.pdf") return { itemCode: "NONE", fields: [] };
      if (name === "hong.pdf") throw new Error("File hỏng");
      return { findings: [], passed: [{ itemCode: "CON-01", message: "Đúng", basis: "Mục 4" }, { itemCode: "XX", message: "P2", basis: "" }] };
    });
    const res = await viewer
      .post("/api/sandbox/assess")
      .attach("files", ...pdf("Hợp đồng.pdf"))
      .attach("files", ...pdf("la.pdf"))
      .attach("files", ...pdf("hong.pdf"))
      .expect(201);
    expect(res.body.files).toMatchObject([
      { fileName: "Hợp đồng.pdf", itemCode: "CON-01", values: { number: "01/HĐ", signed_on: "2026-03-01", value: "1000" }, error: null },
      { fileName: "la.pdf", itemCode: null, error: null },
      { fileName: "hong.pdf", itemCode: null, error: "File hỏng" },
    ]);
    expect(res.body.files[0].values).not.toHaveProperty("made_up");
    const missing = res.body.findings.filter((f: { rule: string }) => f.rule === "COMPLETENESS.MISSING").map((f: { itemCode: string }) => f.itemCode);
    expect(missing).toContain("SET-01");
    expect(missing).not.toContain("CON-01");
    expect(res.body.passed).toEqual([{ itemCode: "CON-01", message: "Đúng", basis: "Mục 4" }, { message: "P2", basis: "" }]);
    expect(await app.get(PrismaService).document.count()).toBe(before);
  });

  it("checks each file with its type's skill, and says so when one check fails", async () => {
    ask = jest.spyOn(app.get(LlmService), "ask").mockImplementation(async ({ system, file }) => {
      const name = file?.data.toString();
      if (system.includes("# Kiến thức kiểm tra hợp đồng thi công")) {
        return { findings: [{ severity: "error", location: "", message: "M", basis: "", suggestion: "S" }] };
      }
      if (system.includes("# Kiến thức kiểm tra phiếu kết quả thí nghiệm")) throw new Error("AI bận");
      if (name === "hd.pdf") return { itemCode: "CON-01", fields: [] };
      if (name === "tn.pdf") return { itemCode: "LAB-01", fields: [] };
      if (name === "bv.pdf") return { itemCode: "ASB-01", fields: [] };
      return { findings: [], passed: [] };
    });
    const res = await viewer
      .post("/api/sandbox/assess")
      .attach("files", ...pdf("hd.pdf"))
      .attach("files", ...pdf("tn.pdf"))
      .attach("files", ...pdf("bv.pdf"))
      .expect(201);
    expect(res.body.files.map((f: { skill: string | null }) => f.skill)).toEqual(["contract-review.v1", null, null]);
    const own = res.body.findings.filter((f: { rule: string }) => f.rule === "AI.DOCUMENT");
    expect(own).toMatchObject([
      { itemCode: "CON-01", documentId: res.body.files[0].id, severity: "error", message: "hd.pdf: M" },
      { itemCode: "LAB-01", severity: "warning", message: expect.stringContaining("AI bận") },
    ]);
  });

  it("reports the cause when no file could be read, and needs files and a login", async () => {
    ask = jest.spyOn(app.get(LlmService), "ask").mockRejectedValue(new ServiceUnavailableException("Chưa cấu hình AI"));
    const res = await viewer.post("/api/sandbox/assess").attach("files", ...pdf("a.pdf")).expect(503);
    expect(res.body.message).toBe("Chưa cấu hình AI");
    await viewer.post("/api/sandbox/assess").expect(400);
    await request(app.getHttpServer()).post("/api/sandbox/assess").expect(401);
  });
});
