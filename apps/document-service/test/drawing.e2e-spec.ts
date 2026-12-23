import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { createTestApp, createUser } from "@constructhub/service-kit/dist/testing/helpers";
import { AppModule } from "../src/app.module";
import { LlmService } from "@constructhub/llm";
import { DocumentParser } from "../src/dossier/parser";

let app: INestApplication;
let user: Awaited<ReturnType<typeof createUser>>;

beforeAll(async () => {
  ({ app } = await createTestApp(AppModule));
  user = await createUser(app, "drawing@test.local");
});

afterAll(() => app.close());

it("lets AI check an uploaded drawing; needs a file and a login", async () => {
  const ask = jest.spyOn(app.get(LlmService), "ask").mockResolvedValue({
    findings: [
      { severity: "error", location: "Tờ 2", message: "Tổng 12 m khác 11 m", basis: "Mục 3", suggestion: "Sửa số" },
      { severity: "fatal", location: "", message: "M2", basis: "", suggestion: "S2" },
    ],
  });
  await request(app.getHttpServer()).post("/api/drawings/check").expect(401);
  await user.post("/api/drawings/check").expect(400);
  expect(ask).not.toHaveBeenCalled();

  const res = await user
    .post("/api/drawings/check")
    .attach("file", Buffer.from("%PDF ban ve"), { filename: "HC-01.pdf", contentType: "application/pdf" })
    .expect(201);
  expect(res.body).toEqual({
    knowledge: "drawing-review.v1",
    findings: [
      { rule: "AI.DRAWING", severity: "error", message: "Tờ 2: Tổng 12 m khác 11 m", suggestion: "Sửa số (Căn cứ: Mục 3)" },
      { rule: "AI.DRAWING", severity: "warning", message: "M2", suggestion: "S2" },
    ],
  });
  expect(ask.mock.calls[0]![0].file!.data.toString()).toBe("%PDF ban ve");
  ask.mockRestore();
});

it("sends AI the text and picture of an AutoCAD file, whatever MIME type the browser gives", async () => {
  const ask = jest.spyOn(app.get(LlmService), "ask").mockResolvedValue({ findings: [] });
  const picture = { data: Buffer.from("png"), mimeType: "image/png" };
  const parse = jest.spyOn(app.get(DocumentParser), "parseDrawing").mockResolvedValue({ text: "(10, 70) HC-01", file: picture });
  for (const filename of ["HC-01.DWG", "HC-01.sv$"]) {
    await user
      .post("/api/drawings/check")
      .attach("file", Buffer.from("AC1032"), { filename, contentType: "application/octet-stream" })
      .expect(201);
  }
  expect(parse).toHaveBeenCalledTimes(2);
  expect(ask.mock.calls[0]![0].prompt).toContain("(10, 70) HC-01");
  expect(ask.mock.calls[0]![0].file).toBe(picture);
  ask.mockRestore();
  parse.mockRestore();
});
