import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { PrismaService } from "@constructhub/service-kit";
import { createTestApp, createUser } from "@constructhub/service-kit/dist/testing/helpers";
import { AppModule } from "../src/app.module";
import { LlmService } from "@constructhub/llm";
import { DocumentParser } from "../src/dossier/parser";

let app: INestApplication;
let prisma: PrismaService;
let user: Awaited<ReturnType<typeof createUser>>;
let other: Awaited<ReturnType<typeof createUser>>;
let admin: Awaited<ReturnType<typeof createUser>>;

beforeAll(async () => {
  ({ app, prisma } = await createTestApp(AppModule));
  user = await createUser(app, "user@test.local");
  other = await createUser(app, "other@test.local");
  admin = await createUser(app, "admin@test.local", true);
  jest.spyOn(app.get(DocumentParser), "parse").mockImplementation(async (_name, mimeType, data) => ({ file: { data, mimeType } }));
});

afterAll(() => app.close());

const attach = (name: string) => [Buffer.from(name), { filename: name, contentType: "application/pdf" }] as const;
const counted = (types: { code: string; count: number }[]) => types.filter((t) => t.count > 0).map((t) => [t.code, t.count]);

it("counts the files AI checked, by type; a failed file or failed check counts for nothing", async () => {
  await request(app.getHttpServer()).get("/api/checks/summary").expect(401);

  const ask = jest.spyOn(app.get(LlmService), "ask").mockImplementation(async ({ file }) => {
    const name = file?.data.toString();
    if (name === "hong.pdf") throw new Error("File hỏng");
    if (name === "la.pdf") return { itemCode: "NONE", fields: [] };
    if (name?.startsWith("nk")) return { itemCode: "DIA-01", fields: [] };
    return { findings: [], passed: [] };
  });
  await user
    .post("/api/sandbox/assess")
    .attach("files", ...attach("nk1.pdf"))
    .attach("files", ...attach("nk2.pdf"))
    .attach("files", ...attach("la.pdf"))
    .attach("files", ...attach("hong.pdf"))
    .expect(201);
  await other.post("/api/drawings/check").attach("file", ...attach("HC-01.pdf")).expect(201);
  await other.post("/api/drawings/check").attach("file", ...attach("hong.pdf")).expect(500);
  ask.mockRestore();

  const mine = (await user.get("/api/checks/summary").expect(200)).body;
  expect(mine).toMatchObject({ drawings: 0, documents: 3 });
  expect(mine.types).toHaveLength(15);
  expect(counted(mine.types)).toEqual([["DIA-01", 2]]);

  expect((await other.get("/api/checks/summary").expect(200)).body).toMatchObject({ drawings: 1, documents: 0 });
  expect((await admin.get("/api/checks/summary").expect(200)).body).toMatchObject({ drawings: 1, documents: 3 });
});

it("counts the last 30 days by Vietnam's calendar day, each user their own", async () => {
  await prisma.check.deleteMany();
  jest.useFakeTimers({ now: new Date("2026-06-30T18:00:00Z"), doNotFake: ["nextTick", "setImmediate", "setTimeout", "setInterval", "clearTimeout", "clearInterval"] });
  const at = (createdAt: string, kind: "DOCUMENT" | "DRAWING", userId = user.user.id) => ({ createdAt: new Date(createdAt), kind, userId });
  await prisma.check.createMany({
    data: [
      at("2026-06-30T17:00:00Z", "DRAWING"), // 1 July 00:00 in Vietnam
      at("2026-06-30T16:59:00Z", "DOCUMENT"), // still 30 June
      at("2026-06-30T10:00:00Z", "DOCUMENT"),
      at("2026-06-01T17:00:00Z", "DOCUMENT"), // first moment of the first day shown
      at("2026-06-01T16:59:00Z", "DOCUMENT"), // a minute too old
      at("2026-06-30T10:00:00Z", "DOCUMENT", other.user.id),
    ],
  });
  try {
    const { days } = (await user.get("/api/checks/summary").expect(200)).body;
    expect(days).toHaveLength(30);
    expect(days.filter((d: { documents: number; drawings: number }) => d.documents + d.drawings > 0)).toEqual([
      { date: "2026-06-02", documents: 1, drawings: 0 },
      { date: "2026-06-30", documents: 2, drawings: 0 },
      { date: "2026-07-01", documents: 0, drawings: 1 },
    ]);
    const all = (await admin.get("/api/checks/summary").expect(200)).body.days;
    expect(all.at(-2)).toEqual({ date: "2026-06-30", documents: 3, drawings: 0 });
  } finally {
    jest.useRealTimers();
  }
});
