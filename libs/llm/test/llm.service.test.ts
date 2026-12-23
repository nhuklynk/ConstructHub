import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LlmService } from "../src";

const ANSWER = '{"ok":"có"}';
// What each provider's HTTP API answers, cut down to what the providers read.
const PROVIDERS = {
  claude: { key: "ANTHROPIC_API_KEY", body: { type: "message", role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: ANSWER }] } },
  openai: {
    key: "OPENAI_API_KEY",
    body: { object: "response", status: "completed", output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: ANSWER, annotations: [] }] }] },
  },
  google: { key: "GEMINI_API_KEY", body: { candidates: [{ content: { role: "model", parts: [{ text: ANSWER }] } }] } },
};
const ask = (mimeType = "application/pdf") => new LlmService().ask({ system: "s", prompt: "p", schema: { type: "object" }, file: { data: Buffer.from("x"), mimeType } });
const reply = (body: unknown, status = 200) => vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(body, { status }));

beforeEach(() => {
  for (const key of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY", "AI_PROVIDER", "AI_MODEL"]) vi.stubEnv(key, "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each(Object.entries(PROVIDERS))("returns the JSON answer of %s, and tells a bad key apart", async (name, { key, body }) => {
  vi.stubEnv("AI_PROVIDER", name);
  await expect(ask()).rejects.toMatchObject({ status: 503, message: expect.stringContaining(key) });

  vi.stubEnv(key, "test-key");
  const fetch = reply(body);
  expect(await ask()).toEqual({ ok: "có" });
  expect(fetch).toHaveBeenCalledOnce();

  reply({ error: { message: "bad key" } }, 401);
  await expect(ask()).rejects.toMatchObject({ status: 503, message: expect.stringContaining("không hợp lệ") });
});

it("refuses an unknown provider and files AI cannot read", async () => {
  vi.stubEnv("AI_PROVIDER", "khac");
  await expect(ask()).rejects.toMatchObject({ status: 503 });
  vi.stubEnv("AI_PROVIDER", "claude");
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  await expect(ask("text/html")).rejects.toMatchObject({ status: 400 });
});
