import { execSync } from "node:child_process";
import path from "node:path";

/** Brings the test database to the latest migration before any test runs. */
export default function globalSetup() {
  require("./env");
  execSync("npx prisma migrate deploy", {
    cwd: path.join(__dirname, "..", ".."), // the service-kit package, which owns the migrations
    env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL },
    stdio: "pipe",
  });
}
