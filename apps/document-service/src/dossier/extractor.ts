import Anthropic from "@anthropic-ai/sdk";
import type { DocumentType } from "@constructhub/checklist";
import { GoogleGenAI } from "@google/genai";
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import OpenAI from "openai";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"] as const;
// The smallest provider limit (Claude: 32 MB per request) less the base64 overhead.
const MAX_BYTES = 20 * 1024 * 1024;

const FORMAT_HINT = {
  text: "văn bản như trong tài liệu",
  date: "ngày dạng YYYY-MM-DD",
  vnd: "số nguyên đồng, chỉ chữ số, không dấu phân cách",
  quantity: "số, dấu chấm thập phân, tối đa 4 chữ số thập phân",
} as const;

const SYSTEM = `Bạn đọc tài liệu hồ sơ công trình xây dựng ở Việt Nam và điền các trường được yêu cầu.
Chỉ ghi giá trị có trong tài liệu. Không đoán, không suy ra, không tính toán.
Trường không có hoặc không đọc rõ trong tài liệu thì để null.`;

interface Request {
  model: string;
  data: string; // base64
  mimeType: string;
  prompt: string;
  schema: Record<string, unknown>;
}

/** Each run returns the model's JSON text, or null when it gave none. */
const PROVIDERS = {
  claude: {
    keys: ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"],
    model: "claude-opus-5-5",
    async run({ model, data, mimeType, prompt, schema }: Request) {
      const file: Anthropic.Beta.BetaContentBlockParam =
        mimeType === "application/pdf"
          ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
          : { type: "image", source: { type: "base64", media_type: mimeType as (typeof IMAGE_TYPES)[number], data } };
      const res = await new Anthropic().beta.messages.create({
        model,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: SYSTEM,
        output_config: { format: { type: "json_schema", schema } },
        messages: [{ role: "user", content: [file, { type: "text", text: prompt }] }],
      });
      if (res.stop_reason === "refusal") throw new UnprocessableEntityException("AI không đọc tài liệu này; nhập tay.");
      const text = res.content.find((b) => b.type === "text");
      return res.stop_reason === "end_turn" && text ? text.text : null;
    },
  },
  openai: {
    keys: ["OPENAI_API_KEY"],
    model: "gpt-6.3-astra",
    async run({ model, data, mimeType, prompt, schema }: Request) {
      const url = `data:${mimeType};base64,${data}`;
      const res = await new OpenAI().responses.create({
        model,
        instructions: SYSTEM,
        input: [
          {
            role: "user",
            content: [
              mimeType === "application/pdf"
                ? { type: "input_file", filename: "document.pdf", file_data: url }
                : { type: "input_image", image_url: url, detail: "auto" },
              { type: "input_text", text: prompt },
            ],
          },
        ],
        text: { format: { type: "json_schema", name: "document_fields", schema, strict: true } },
      });
      return res.status === "completed" ? res.output_text || null : null;
    },
  },
  google: {
    keys: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
    model: "gemini-3.8-flash",
    async run({ model, data, mimeType, prompt, schema }: Request) {
      const res = await new GoogleGenAI({}).models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ inlineData: { mimeType, data } }, { text: prompt }] }],
        config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseJsonSchema: schema },
      });
      return res.text ?? null;
    },
  },
};

/**
 * Reads a PDF or image with the AI chosen by AI_PROVIDER (claude, openai or google; default claude)
 * and drafts the document type's fields. AI_MODEL overrides the provider's default model.
 * The result is a draft for a person to check.
 */
@Injectable()
export class Extractor {
  async extract(type: DocumentType, data: Buffer, mimeType: string): Promise<Record<string, string | null>> {
    const name = process.env.AI_PROVIDER || "claude";
    const provider = Object.hasOwn(PROVIDERS, name) ? PROVIDERS[name as keyof typeof PROVIDERS] : undefined;
    if (!provider) throw new ServiceUnavailableException(`AI_PROVIDER không hợp lệ: ${name}. Chọn claude, openai hoặc google.`);
    // shortcut: needs a key in env, so an `ant auth login` profile is not used for Claude; relax for claude if that is wanted.
    if (!provider.keys.some((k) => process.env[k])) {
      throw new ServiceUnavailableException(`Chưa cấu hình AI: đặt ${provider.keys[0]} cho document-service.`);
    }
    if (mimeType !== "application/pdf" && !(IMAGE_TYPES as readonly string[]).includes(mimeType)) {
      throw new BadRequestException("AI chỉ đọc được PDF hoặc ảnh.");
    }
    if (data.length > MAX_BYTES) throw new BadRequestException("File quá lớn để AI đọc (tối đa 20 MB).");

    let text: string | null;
    try {
      text = await provider.run({
        model: process.env.AI_MODEL || provider.model,
        data: data.toString("base64"),
        mimeType,
        prompt: `Đây là "${type.name}". Điền các trường theo schema.`,
        schema: {
          type: "object",
          properties: Object.fromEntries(
            type.fields.map((f) => [f.key, { type: ["string", "null"], description: `${f.label} (${FORMAT_HINT[f.type]})` }]),
          ),
          required: type.fields.map((f) => f.key),
          additionalProperties: false,
        },
      });
    } catch (error) {
      if (error instanceof UnprocessableEntityException) throw error;
      // All three SDKs put the HTTP status on their errors.
      const status = (error as { status?: number }).status;
      if (status === 401 || status === 403) throw new ServiceUnavailableException(`Key của ${name} không hợp lệ hoặc không có quyền.`);
      throw new BadGatewayException(`AI (${name}) lỗi: ${(error as Error).message}`);
    }
    if (!text) throw new BadGatewayException("AI không trả về kết quả đầy đủ.");

    const raw = JSON.parse(text) as Record<string, unknown>;
    // Keep only known keys and string values; format is checked when a person confirms.
    return Object.fromEntries(type.fields.map((f) => [f.key, typeof raw[f.key] === "string" ? (raw[f.key] as string) : null]));
  }
}
