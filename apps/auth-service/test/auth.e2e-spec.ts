import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import request from "supertest";
import { PrismaService } from "@constructhub/service-kit";
import { createTestApp, createUser } from "@constructhub/service-kit/dist/testing/helpers";
import { AppModule } from "../src/app.module";

let app: INestApplication;
let admin: Awaited<ReturnType<typeof createUser>>;
let member: Awaited<ReturnType<typeof createUser>>;

beforeAll(async () => {
  ({ app } = await createTestApp(AppModule));
  admin = await createUser(app, "admin", true);
  member = await createUser(app, "member@test.local");
});

afterAll(() => app.close());

describe("auth-service", () => {
  it("logs in with a plain username and returns a token the other services accept", async () => {
    const res = await request(app.getHttpServer()).post("/api/auth/login").send({ email: "admin", password: "password-123" }).expect(200);
    await request(app.getHttpServer()).get("/api/auth/me").set("Authorization", `Bearer ${res.body.accessToken}`).expect(200);
  });

  it("rejects a wrong password", () =>
    request(app.getHttpServer()).post("/api/auth/login").send({ email: "admin", password: "nope" }).expect(401));

  it("rejects requests without a token", () => request(app.getHttpServer()).get("/api/auth/me").expect(401));

  it("only admins create users", async () => {
    const body = { email: "new@test.local", name: "Người mới", password: "password-123", roleId: member.user.roleId };
    await member.post("/api/users").send(body).expect(403);
    await admin.post("/api/users").send(body).expect(201);
  });

  it("lets only admins lock accounts and grant admin, never their own", async () => {
    const { user, get } = await createUser(app, "target@test.local");
    const url = `/api/users/${user.id}`;
    await member.patch(url).send({ isAdmin: true }).expect(403);
    await member.get("/api/users/all").expect(403);
    await admin.patch(`/api/users/${admin.user.id}`).send({ active: false }).expect(400);

    expect((await admin.patch(url).send({ isAdmin: true }).expect(200)).body).toMatchObject({ isAdmin: true, active: true });
    await get("/api/users/all").expect(200);

    await admin.patch(url).send({ active: false }).expect(200);
    await get("/api/auth/me").expect(401);
    expect((await admin.get("/api/users/all").expect(200)).body).toContainEqual(expect.objectContaining({ id: user.id, active: false }));
    expect(await app.get(PrismaService).auditLog.count({ where: { entity: "User", entityId: user.id, action: "UPDATE" } })).toBe(2);
  });

  describe("passwords", () => {
    const login = (email: string, password: string) => request(app.getHttpServer()).post("/api/auth/login").send({ email, password });
    const me = (token: string) => request(app.getHttpServer()).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    const oldToken = (sub: string) => app.get(JwtService).signAsync({ sub, iat: Math.floor(Date.now() / 1000) - 60 });

    it("changes your own password with the current one, and ends older sessions", async () => {
      const { user, post } = await createUser(app, "changer@test.local");
      const old = await oldToken(user.id);
      await me(old).expect(200);
      await post("/api/auth/password").send({ currentPassword: "wrong", newPassword: "new-password" }).expect(400);
      await post("/api/auth/password").send({ currentPassword: "password-123", newPassword: "short" }).expect(400);
      const res = await post("/api/auth/password").send({ currentPassword: "password-123", newPassword: "new-password" }).expect(200);
      await me(res.body.accessToken).expect(200);
      await me(old).expect(401);
      await login(user.email, "password-123").expect(401);
      await login(user.email, "new-password").expect(200);
      const log = await app.get(PrismaService).auditLog.findFirstOrThrow({ where: { entityId: user.id, action: "UPDATE" } });
      expect(JSON.stringify(log)).not.toContain("scrypt");
    });

    it("stops after 10 wrong passwords, for unknown accounts too; only an admin's reset lifts it early", async () => {
      const { user } = await createUser(app, "forgot@test.local");
      const old = await oldToken(user.id);
      const statuses = await Promise.all(Array.from({ length: 11 }, () => login("Forgot@test.local", "nope").then((r) => r.status)));
      expect(statuses.sort()).toEqual([...Array(10).fill(401), 429]);
      await login(user.email, "password-123").expect(429);
      for (let i = 0; i < 10; i++) await login("nobody@test.local", "nope").expect(401);
      await login("nobody@test.local", "nope").expect(429);

      const url = `/api/users/${user.id}/password`;
      await member.put(url).send({ password: "reset-password" }).expect(403);
      await admin.put(`/api/users/${admin.user.id}/password`).send({ password: "reset-password" }).expect(400);
      await admin.put(url).send({ password: "reset-password" }).expect(200);
      await me(old).expect(401);
      await login(user.email, "reset-password").expect(200);
    });
  });

  it("ships the default roles, which keep their name and cannot be deleted", async () => {
    await member.get("/api/roles").expect(403);
    const roles = (await admin.get("/api/roles").expect(200)).body as { id: string; name: string; isDefault: boolean; permissions: string[] }[];
    expect(roles.map((r) => [r.name, r.isDefault, r.permissions.length]).sort()).toEqual([
      ["Cán bộ hồ sơ", true, 3],
      ["Kế toán", true, 1],
      ["Kỹ thuật / QA-QC", true, 1],
      ["Quản lý dự án", true, 7],
      ["Xem", true, 0],
    ].sort());
    const url = `/api/roles/${roles[0]!.id}`;
    await admin.patch(url).send({ name: "Khác" }).expect(400);
    await admin.delete(url).expect(400);
  });

  it("creates a role, assigns it to a user, and deletes it only once nobody has it", async () => {
    const body = { name: " Thủ kho ", permissions: ["DOCUMENT_UPLOAD"] };
    await member.post("/api/roles").send(body).expect(403);
    await admin.post("/api/roles").send({ ...body, permissions: ["NOPE"] }).expect(400);
    await admin.post("/api/roles").send({ ...body, name: " " }).expect(400);
    const role = (await admin.post("/api/roles").send(body).expect(201)).body;
    expect(role.name).toBe("Thủ kho");
    await admin.post("/api/roles").send({ ...body, name: "Thủ kho" }).expect(409);

    const { user, get } = await createUser(app, "keeper@test.local");
    const old = user.roleId;
    const permissions = async () => (await get("/api/auth/me").expect(200)).body.permissions;
    expect(await permissions()).toEqual([]);
    await admin.patch(`/api/users/${user.id}`).send({ roleId: "00000000-0000-4000-8000-000000000000" }).expect(409);
    expect((await admin.patch(`/api/users/${user.id}`).send({ roleId: role.id }).expect(200)).body.role).toEqual({ id: role.id, name: "Thủ kho" });
    expect(await permissions()).toEqual(["DOCUMENT_UPLOAD"]);

    const url = `/api/roles/${role.id}`;
    await admin.patch(url).send({ permissions: ["CONTRACT_EDIT"] }).expect(200);
    expect(await permissions()).toEqual(["CONTRACT_EDIT"]);
    await admin.delete(url).expect(409);
    await admin.patch(`/api/users/${user.id}`).send({ roleId: old }).expect(200);
    await admin.delete(url).expect(200);
  });

  describe("Google sign-in", () => {
    const signIn = async (claims: object, status = 200) => {
      const id_token = await app.get(JwtService).signAsync(claims);
      jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ id_token }, { status }));
      return request(app.getHttpServer()).post("/api/auth/google").send({ code: "code" });
    };

    beforeEach(() => {
      process.env.GOOGLE_CLIENT_ID = "client";
      process.env.GOOGLE_CLIENT_SECRET = "secret";
    });
    afterEach(() => jest.restoreAllMocks());

    it("signs in the existing account with that email", async () => {
      const res = await signIn({ email: "Member@test.local", email_verified: true });
      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(member.user.id);
      await request(app.getHttpServer()).get("/api/auth/me").set("Authorization", `Bearer ${res.body.accessToken}`).expect(200);
    });

    it("rejects an unverified email and a code Google refuses", async () => {
      expect((await signIn({ email: "member@test.local", email_verified: false })).status).toBe(401);
      expect((await signIn({ email: "member@test.local", email_verified: true }, 400)).status).toBe(401);
    });

    it("lets an unknown email in only after an admin approves it", async () => {
      const claims = { email: "Stranger@test.local", email_verified: true, name: "Người lạ" };
      const first = await signIn(claims);
      expect(first.status).toBe(403);
      expect(first.body).toMatchObject({ pending: true });
      expect(first.body.accessToken).toBeUndefined();
      expect((await signIn(claims)).status).toBe(403);

      const prisma = app.get(PrismaService);
      const user = await prisma.user.findUniqueOrThrow({ where: { email: "stranger@test.local" }, include: { role: true, memberships: true } });
      expect(user).toMatchObject({ name: "Người lạ", isAdmin: false, active: false, pending: true, role: { code: "VIEWER" }, memberships: [] });
      expect(await prisma.auditLog.count({ where: { entity: "User", entityId: user.id, action: "CREATE" } })).toBe(1);

      const url = `/api/users/${user.id}`;
      await member.patch(url).send({ active: true }).expect(403);
      expect((await admin.patch(url).send({ roleId: user.roleId }).expect(200)).body).toMatchObject({ active: false, pending: true });
      expect((await admin.patch(url).send({ active: true }).expect(200)).body).toMatchObject({ active: true, pending: false });
      expect((await signIn(claims)).body.user.id).toBe(user.id);
    });

    it("rejects deactivated accounts", async () => {
      const prisma = app.get(PrismaService);
      const inactive = await createUser(app, "inactive@test.local");
      await prisma.user.update({ where: { id: inactive.user.id }, data: { active: false } });
      const res = await signIn({ email: "inactive@test.local", email_verified: true });
      expect(res.status).toBe(403);
      expect(res.body.pending).toBeUndefined();
    });

    it("answers 503 when not configured", async () => {
      delete process.env.GOOGLE_CLIENT_ID;
      await request(app.getHttpServer()).get("/api/auth/google?state=s").expect(503);
    });
  });
});
