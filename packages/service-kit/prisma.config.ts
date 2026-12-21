import path from "node:path";
import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile(path.join(__dirname, "../../.env"));
} catch {
  // No .env file: rely on the real environment.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "ts-node prisma/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
