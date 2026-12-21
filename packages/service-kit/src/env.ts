// Imported first by main.ts so .env is loaded before any module reads process.env.
import path from "node:path";

try {
  process.loadEnvFile(path.join(__dirname, "../../../.env"));
} catch {
  // No .env file: rely on the real environment.
}
