// Jest setupFile for every service: point tests at the separate test database, never the dev one.
import "../env";

if (!process.env.TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL is not set");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET ||= "test-secret";
delete process.env.S3_BUCKET; // tests never touch R2
process.env.FILE_STORAGE_DIR = require("node:path").join(require("node:os").tmpdir(), "constructhub-test-files");
