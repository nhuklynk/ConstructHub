import { type INestApplication, type Type } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { configureApp } from "../app.setup";
import { hashPassword } from "../auth/password";
import { PrismaService } from "../common/prisma.service";

/** Boots one service against an emptied test database. */
export async function createTestApp(appModule: Type) {
  const moduleRef = await Test.createTestingModule({ imports: [appModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  const prisma = app.get(PrismaService);
  await prisma.$executeRawUnsafe(
    "TRUNCATE checks, audit_logs, documents, contract_terms, contracts, project_members, projects, users RESTART IDENTITY CASCADE",
  );
  await prisma.role.deleteMany({ where: { code: null } }); // the default roles come from the migration
  return { app, prisma };
}

/**
 * Creates a user and returns a supertest agent signed in as them. The token is
 * signed here, as auth-service would sign it, so other services test on their own.
 */
export async function createUser(app: INestApplication, email: string, isAdmin = false, role = "VIEWER") {
  const prisma = app.get(PrismaService);
  const user = await prisma.user.create({
    data: { email, name: email.split("@")[0]!, passwordHash: await hashPassword("password-123"), isAdmin, role: { connect: { code: role } } },
  });
  const token = await app.get(JwtService).signAsync({ sub: user.id });
  const http = () => request(app.getHttpServer());
  return {
    user,
    get: (url: string) => http().get(url).set("Authorization", `Bearer ${token}`),
    post: (url: string) => http().post(url).set("Authorization", `Bearer ${token}`),
    patch: (url: string) => http().patch(url).set("Authorization", `Bearer ${token}`),
    put: (url: string) => http().put(url).set("Authorization", `Bearer ${token}`),
    delete: (url: string) => http().delete(url).set("Authorization", `Bearer ${token}`),
  };
}
