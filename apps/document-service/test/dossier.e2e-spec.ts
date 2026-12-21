import type { INestApplication } from "@nestjs/common";
import { createTestApp, createUser } from "@constructhub/service-kit/dist/testing/helpers";
import { AppModule } from "../src/app.module";
import { Extractor } from "../src/dossier/extractor";

let app: INestApplication;
let manager: Awaited<ReturnType<typeof createUser>>;
let viewer: Awaited<ReturnType<typeof createUser>>;
let base: string;

beforeAll(async () => {
  const { app: started, prisma } = await createTestApp(AppModule);
  app = started;
  manager = await createUser(app, "manager@test.local");
  viewer = await createUser(app, "viewer@test.local");
  // Projects and contracts belong to core-service; here they are plain rows in the shared database.
  const project = await prisma.project.create({
    data: {
      code: "P1",
      name: "P1",
      structureType: "ROAD",
      workType: "NEW_CONSTRUCTION",
      members: { create: [{ userId: manager.user.id, role: "MANAGER" }, { userId: viewer.user.id, role: "VIEWER" }] },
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

  it("uploads files under an item and keeps Vietnamese file names", async () => {
    const res = await manager
      .post(`${base}/dossier/CON-01/documents`)
      .attach("files", Buffer.from("%PDF hop dong"), { filename: "Hợp đồng ký.pdf", contentType: "application/pdf" })
      .expect(201);
    documentId = res.body[0].id;
    expect(res.body[0]).toMatchObject({ itemCode: "CON-01", fileName: "Hợp đồng ký.pdf", size: 13 });

    const dossier = await viewer.get(`${base}/dossier`).expect(200);
    const item = dossier.body.items.find((i: { code: string }) => i.code === "CON-01");
    expect(item.documents.map((d: { fileName: string }) => d.fileName)).toEqual(["Hợp đồng ký.pdf"]);
  });

  it("serves the original bytes back", async () => {
    const res = await viewer.get(`${base}/documents/${documentId}/file`).buffer(true).expect(200);
    expect(res.body.toString()).toBe("%PDF hop dong");
    expect(res.headers["content-disposition"]).toMatch(/^attachment;/);
  });

  it("shows a PDF inline on request but never an HTML file", async () => {
    const pdf = await viewer.get(`${base}/documents/${documentId}/file?inline=1`).expect(200);
    expect(pdf.headers["content-disposition"]).toMatch(/^inline;/);

    const html = await manager
      .post(`${base}/dossier/CON-01/documents`)
      .attach("files", Buffer.from("<script>alert(1)</script>"), { filename: "x.html", contentType: "text/html" })
      .expect(201);
    const res = await viewer.get(`${base}/documents/${html.body[0].id}/file?inline=1`).expect(200);
    expect(res.headers["content-disposition"]).toMatch(/^attachment;/);
    await manager.delete(`${base}/documents/${html.body[0].id}`).expect(200);
  });

  it("does not let a viewer upload", () =>
    viewer.post(`${base}/dossier/CON-01/documents`).attach("files", Buffer.from("x"), "x.pdf").expect(403));

  it("rejects an item code that is not in the checklist", () =>
    manager.post(`${base}/dossier/NOPE/documents`).attach("files", Buffer.from("x"), "x.pdf").expect(404));

  it("zips the dossier with one folder per item", async () => {
    await manager.post(`${base}/dossier/CON-01/documents`).attach("files", Buffer.from("other"), "Hợp đồng ký.pdf").expect(201);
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
    const extract = jest.spyOn(app.get(Extractor), "extract").mockResolvedValue(draft);

    await viewer.post(`${base}/documents/${documentId}/extract`).expect(403);
    const res = await manager.post(`${base}/documents/${documentId}/extract`).expect(201);
    expect(res.body.extracted).toEqual(draft);
    expect(extract.mock.calls[0]![0].code).toBe("CONTRACT");
    expect(extract.mock.calls[0]![1].toString()).toBe("%PDF hop dong");

    let item = (await viewer.get(`${base}/dossier`).expect(200)).body.items.find((i: { code: string }) => i.code === "CON-01");
    expect(item.fields.map((f: { key: string }) => f.key)).toEqual(["number", "signed_on", "value"]);
    expect(item.documents[0]).toMatchObject({ status: "UPLOADED", extracted: draft, metadata: null });

    await viewer.put(`${base}/documents/${documentId}/metadata`).send({ values: draft }).expect(403);
    const bad = await manager.put(`${base}/documents/${documentId}/metadata`).send({ values: { ...draft, signed_on: "15/01/2026" } }).expect(400);
    expect(bad.body.message).toContain("Ngày ký: sai định dạng date");

    await manager.put(`${base}/documents/${documentId}/metadata`).send({ values: draft }).expect(200);
    item = (await viewer.get(`${base}/dossier`).expect(200)).body.items.find((i: { code: string }) => i.code === "CON-01");
    expect(item.documents[0]).toMatchObject({ status: "CONFIRMED", metadata: draft });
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
    await expect(new Extractor().extract(type, pdf, "application/pdf")).rejects.toThrow("AI_PROVIDER không hợp lệ");
    for (const [provider, key] of [["claude", "ANTHROPIC_API_KEY"], ["openai", "OPENAI_API_KEY"], ["google", "GEMINI_API_KEY"]]) {
      process.env.AI_PROVIDER = provider;
      await expect(new Extractor().extract(type, pdf, "application/pdf")).rejects.toThrow(`đặt ${key}`);
    }
    process.env.OPENAI_API_KEY = "test";
    process.env.AI_PROVIDER = "openai";
    await expect(new Extractor().extract(type, Buffer.from("x"), "text/html")).rejects.toThrow("chỉ đọc được PDF hoặc ảnh");
  });
});
