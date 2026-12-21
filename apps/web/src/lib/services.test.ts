import { describe, expect, it } from "vitest";
import { serviceUrl } from "./services";

describe("serviceUrl", () => {
  it.each([
    ["/auth/login", "http://localhost:3100/api/auth/login"],
    ["/users", "http://localhost:3100/api/users"],
    ["/projects", "http://localhost:3200/api/projects"],
    ["/projects/p/contracts/c", "http://localhost:3200/api/projects/p/contracts/c"],
    ["/projects/p/contracts/c/terms", "http://localhost:3200/api/projects/p/contracts/c/terms"],
    ["/projects/p/contracts/c/dossier", "http://localhost:3300/api/projects/p/contracts/c/dossier"],
    ["/projects/p/contracts/c/dossier.zip", "http://localhost:3300/api/projects/p/contracts/c/dossier.zip"],
    ["/projects/p/contracts/c/documents/d/file", "http://localhost:3300/api/projects/p/contracts/c/documents/d/file"],
  ])("%s", (path, url) => expect(serviceUrl(path)).toBe(url));
});
