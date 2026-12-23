import Anthropic from "@anthropic-ai/sdk";
import { UnprocessableEntityException } from "@nestjs/common";
import type { ImageType, Provider, ProviderRequest } from "../llm.model";

export const claude: Provider = {
  keys: ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"],
  model: "claude-opus-5-5",
  async run({ model, system, prompt, schema, file }: ProviderRequest) {
    const content: Anthropic.Beta.BetaContentBlockParam[] = [{ type: "text", text: prompt }];
    if (file) {
      content.unshift(
        file.mimeType === "application/pdf"
          ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: file.data } }
          : { type: "image", source: { type: "base64", media_type: file.mimeType as ImageType, data: file.data } },
      );
    }
    const res = await new Anthropic().beta.messages.create({
      model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      output_config: { format: { type: "json_schema", schema } },
      messages: [{ role: "user", content }],
    });
    if (res.stop_reason === "refusal") throw new UnprocessableEntityException("AI từ chối xử lý yêu cầu này.");
    const text = res.content.find((b) => b.type === "text");
    return res.stop_reason === "end_turn" && text ? text.text : null;
  },
};
