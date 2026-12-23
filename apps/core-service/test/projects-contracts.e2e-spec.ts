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
  manager = await createUser(app, "manager@test.local", false, "MANAGER");
  engineer = await createUser(app, "engineer@test.local", false, "ENGINEER");
  outsider = await createUser(app, "outsider@test.local");

  const res = await admin
    .post("/api/projects")
    .send({ code: "QL1A-01", name: "Đường QL1A đoạn 1", structureType: "ROAD", workType: "NEW_CONSTRUCTION", memberId: manager.user.id })
    .expect(201);
  projectId = res.body.id;
  await manager.put(`/api/projects/${projectId}/members/${engineer.user.id}`).expect(200);
});

afterAll(() => app.close());

describe("auth", () => {
  it("rejects requests without a token", () => request(app.getHttpServer()).get("/api/projects").expect(401));
});

describe("project access", () => {
  it("lists only the projects a user belongs to, newest first", async () => {
    const mine = await engineer.get("/api/projects").expect(200);
    expect(mine.body).toEqual([expect.objectContaining({ code: "QL1A-01" })]);
    expect((await outsider.get("/api/projects").expect(200)).body).toEqual([]);
  });

  it("hides a project from non-members with 404", () => outsider.get(`/api/projects/${projectId}`).expect(404));

  it("only admins create projects", () =>
    manager.post("/api/projects").send({ code: "X", name: "X", structureType: "ROAD", workType: "REPAIR" }).expect(403));

  it("follows the permissions of the user's role at once", async () => {
    const url = `/api/projects/${projectId}`;
    const where = { code: "ENGINEER" };
    await engineer.patch(url).send({ location: "Hà Nội" }).expect(403);
    const { permissions } = await prisma.role.findUniqueOrThrow({ where });
    await prisma.role.update({ where, data: { permissions: [...permissions, "PROJECT_EDIT"] } });
    try {
      await engineer.patch(url).send({ location: "Hà Nội" }).expect(200);
    } finally {
      await prisma.role.update({ where, data: { permissions } }); // shared by the other services' tests
    }
    await engineer.patch(url).send({ location: "Huế" }).expect(403);
  });

  it("a role gives nothing in a project the user is not a member of", async () => {
    const stranger = await createUser(app, "stranger@test.local", false, "MANAGER");
    await stranger.patch(`/api/projects/${projectId}`).send({ location: "Huế" }).expect(404);
  });

  it("only managers change members", () =>
    engineer.put(`/api/projects/${projectId}/members/${outsider.user.id}`).expect(403));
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
      .send({ code: "OTHER", name: "Khác", structureType: "BRIDGE", workType: "UPGRADE", memberId: outsider.user.id })
      .expect(201);
    await outsider.get(`/api/projects/${other.body.id}/contracts/${contractId}`).expect(404);
  });

  it("lets only a manager or admin delete a project; it is hidden from everyone but kept", async () => {
    const body = { name: "Xóa", structureType: "ROAD", workType: "REPAIR", memberId: manager.user.id };
    const { id } = (await admin.post("/api/projects").send({ ...body, code: "DEL-1" }).expect(201)).body;
    const url = `/api/projects/${id}`;
    await manager.put(`${url}/members/${engineer.user.id}`).expect(200);
    await manager.post(`${url}/contracts`).send({ number: "1" }).expect(201);

    await engineer.delete(url).expect(403);
    await outsider.delete(url).expect(404);
    await manager.delete(url).expect(200);

    for (const user of [admin, manager]) {
      await user.get(url).expect(404);
      await user.get(`${url}/contracts`).expect(404);
      await user.delete(url).expect(404);
      const list = await user.get("/api/projects").expect(200);
      expect(list.body.map((p: { code: string }) => p.code)).not.toContain("DEL-1");
    }
    expect(await prisma.project.findUnique({ where: { id }, include: { contracts: true } })).toMatchObject({
      removedBy: manager.user.id,
      contracts: [{ number: "1" }],
    });
    expect(await prisma.auditLog.count({ where: { projectId: id, action: "DELETE", entity: "Project", actorId: manager.user.id } })).toBe(1);

    const other = await admin.post("/api/projects").send({ ...body, code: "DEL-2" }).expect(201);
    await admin.delete(`/api/projects/${other.body.id}`).expect(200);
  });

  it("writes an audit log for every change", async () => {
    const actions = await prisma.auditLog.findMany({ where: { projectId }, orderBy: { id: "asc" } });
    expect(actions.map((a) => `${a.action} ${a.entity}`)).toEqual([
      "CREATE Project",
      "CREATE ProjectMember",
      "UPDATE Project",
      "CREATE Contract",
      "CREATE Contract",
      "CREATE ContractTerms",
    ]);
  });
});
