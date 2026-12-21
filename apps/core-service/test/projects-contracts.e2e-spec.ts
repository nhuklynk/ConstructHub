import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { PrismaService } from "@constructhub/service-kit";
import { createTestApp, createUser } from "@constructhub/service-kit/dist/testing/helpers";
import { AppModule } from "../src/app.module";

let app: INestApplication;
let prisma: PrismaService;
let admin: Awaited<ReturnType<typeof createUser>>;
let manager: Awaited<ReturnType<typeof createUser>>;
let engineer: Awaited<ReturnType<typeof createUser>>;
let outsider: Awaited<ReturnType<typeof createUser>>;
let projectId: string;

const contractBody = {
  number: "15/2026/HĐXD",
  title: "Thi công nền mặt đường Km0+000 - Km5+000",
  signedDate: "2026-03-01",
  type: "UNIT_PRICE_FIXED",
  valueExclVat: "12500000000",
  vatRate: "0.08",
  terms: { advanceRate: "0.15", recoveryRate: "0.2", retentionRate: "0.05", plannedPeriods: 6 },
};

beforeAll(async () => {
  ({ app, prisma } = await createTestApp(AppModule));
  admin = await createUser(app, "admin@test.local", true);
  manager = await createUser(app, "manager@test.local");
  engineer = await createUser(app, "engineer@test.local");
  outsider = await createUser(app, "outsider@test.local");

  const res = await admin
    .post("/api/projects")
    .send({ code: "QL1A-01", name: "Đường QL1A đoạn 1", structureType: "ROAD", workType: "NEW_CONSTRUCTION", managerId: manager.user.id })
    .expect(201);
  projectId = res.body.id;
  await manager.put(`/api/projects/${projectId}/members/${engineer.user.id}`).send({ role: "ENGINEER" }).expect(200);
});

afterAll(() => app.close());

describe("auth", () => {
  it("rejects requests without a token", () => request(app.getHttpServer()).get("/api/projects").expect(401));
});

describe("project access", () => {
  it("lists only the projects a user belongs to, with their role", async () => {
    const mine = await engineer.get("/api/projects").expect(200);
    expect(mine.body).toEqual([expect.objectContaining({ code: "QL1A-01", myRole: "ENGINEER" })]);
    expect((await outsider.get("/api/projects").expect(200)).body).toEqual([]);
  });

  it("hides a project from non-members with 404", () => outsider.get(`/api/projects/${projectId}`).expect(404));

  it("only admins create projects", () =>
    manager.post("/api/projects").send({ code: "X", name: "X", structureType: "ROAD", workType: "REPAIR" }).expect(403));

  it("only managers change members", () =>
    engineer.put(`/api/projects/${projectId}/members/${outsider.user.id}`).send({ role: "VIEWER" }).expect(403));
});

describe("contracts", () => {
  let contractId: string;

  it("lets a manager create a contract with initial terms, money as whole VND", async () => {
    const res = await manager.post(`/api/projects/${projectId}/contracts`).send(contractBody).expect(201);
    contractId = res.body.id;
    expect(res.body).toMatchObject({ valueExclVat: 12_500_000_000, vatRate: "0.08" });
    expect(res.body.terms).toEqual([
      expect.objectContaining({ effectiveFrom: "2026-03-01T00:00:00.000Z", advanceRate: "0.15", retentionRate: "0.05" }),
    ]);
  });

  it("creates a contract from just its number; figures come later", async () => {
    const res = await manager.post(`/api/projects/${projectId}/contracts`).send({ number: "16/2026" }).expect(201);
    expect(res.body).toMatchObject({ number: "16/2026", valueExclVat: null, vatRate: null, terms: [] });
  });

  it("requires a signing date when terms are given", () =>
    manager
      .post(`/api/projects/${projectId}/contracts`)
      .send({ number: "17/2026", terms: contractBody.terms })
      .expect(400));

  it("does not let an engineer create a contract", () =>
    engineer.post(`/api/projects/${projectId}/contracts`).send({ ...contractBody, number: "X" }).expect(403));

  it("rejects float money and rates above 1", async () => {
    const res = await manager
      .post(`/api/projects/${projectId}/contracts`)
      .send({ ...contractBody, number: "Y", valueExclVat: "1000.5", vatRate: "1.5" })
      .expect(400);
    expect(res.body.message).toHaveLength(2);
  });

  it("returns 409 for a duplicate contract number in the same project", () =>
    manager.post(`/api/projects/${projectId}/contracts`).send(contractBody).expect(409));

  it("adds effective-dated terms without editing the old row", async () => {
    await manager
      .post(`/api/projects/${projectId}/contracts/${contractId}/terms`)
      .send({ effectiveFrom: "2026-09-01", advanceRate: "0.15", recoveryRate: "0.25", retentionRate: "0.05", note: "PL 01" })
      .expect(201);
    const res = await engineer.get(`/api/projects/${projectId}/contracts/${contractId}`).expect(200);
    expect(res.body.terms.map((t: { recoveryRate: string }) => t.recoveryRate)).toEqual(["0.2", "0.25"]);
  });

  it("does not serve a contract through another project's URL", async () => {
    const other = await admin
      .post("/api/projects")
      .send({ code: "OTHER", name: "Khác", structureType: "BRIDGE", workType: "UPGRADE", managerId: outsider.user.id })
      .expect(201);
    await outsider.get(`/api/projects/${other.body.id}/contracts/${contractId}`).expect(404);
  });

  it("writes an audit log for every change", async () => {
    const actions = await prisma.auditLog.findMany({ where: { projectId }, orderBy: { id: "asc" } });
    expect(actions.map((a) => `${a.action} ${a.entity}`)).toEqual([
      "CREATE Project",
      "CREATE ProjectMember",
      "CREATE Contract",
      "CREATE Contract",
      "CREATE ContractTerms",
    ]);
  });
});
