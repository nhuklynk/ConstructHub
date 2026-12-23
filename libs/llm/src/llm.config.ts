import { ServiceUnavailableException } from "@nestjs/common";
import type { Provider } from "./llm.model";
import { claude } from "./providers/claude";
import { google } from "./providers/google";
import { openai } from "./providers/openai";

// The smallest provider limit (Claude: 32 MB per request) less the base64 overhead.
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

const PROVIDERS: Record<string, Provider> = { claude, openai, google };

/**
 * The provider chosen by AI_PROVIDER (claude, openai or google; default claude) and its model, or AI_MODEL when set.
 * Read on every call, so a service without AI settings still starts.
 */
export function llmConfig() {
  const name = process.env.AI_PROVIDER || "claude";
  const provider = Object.hasOwn(PROVIDERS, name) ? PROVIDERS[name] : undefined;
  if (!provider) throw new ServiceUnavailableException(`AI_PROVIDER không hợp lệ: ${name}. Chọn claude, openai hoặc google.`);
  // shortcut: needs a key in env, so an `ant auth login` profile is not used for Claude; relax for claude if that is wanted.
  if (!provider.keys.some((k) => process.env[k])) {
    throw new ServiceUnavailableException(`Chưa cấu hình AI: đặt ${provider.keys[0]} trong .env.`);
  }
  return { name, provider, model: process.env.AI_MODEL || provider.model };
}
