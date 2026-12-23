// Creates the local dev admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD. Idempotent.
import "../src/env";
import { hashPassword } from "../src/auth/password";
import { PrismaService } from "../src/common/prisma.service";

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env");

  const prisma = new PrismaService();
  await prisma.user.upsert({
    where: { email },
    create: { email, name: "Quản trị hệ thống", passwordHash: await hashPassword(password), isAdmin: true, role: { connect: { code: "VIEWER" } } },
    update: {},
  });
  await prisma.$disconnect();
  console.log(`Admin ready: ${email}`);
}

void main();
