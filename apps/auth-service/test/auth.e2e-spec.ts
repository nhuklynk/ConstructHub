import type { INestApplication } from "@nestjs/common";
import request from "supertest";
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
    const body = { email: "new@test.local", name: "Người mới", password: "password-123" };
    await member.post("/api/users").send(body).expect(403);
    await admin.post("/api/users").send(body).expect(201);
  });
});
