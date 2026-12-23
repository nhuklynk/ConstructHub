import OpenAI from "openai";
import type { Provider, ProviderRequest } from "../llm.model";

export const openai: Provider = {
  keys: ["OPENAI_API_KEY"],
  model: "gpt-6.3-astra",
  async run({ model, system, prompt, schema, file }: ProviderRequest) {
    const url = file && `data:${file.mimeType};base64,${file.data}`;
    const res = await new OpenAI().responses.create({
      model,
      instructions: system,
      input: [
        {
          role: "user",
          content: [
            ...(file && url
              ? [
                  file.mimeType === "application/pdf"
                    ? ({ type: "input_file", filename: "document.pdf", file_data: url } as const)
                    : ({ type: "input_image", image_url: url, detail: "auto" } as const),
                ]
              : []),
            { type: "input_text", text: prompt },
          ],
        },
      ],
      text: { format: { type: "json_schema", name: "result", schema, strict: true } },
    });
    return res.status === "completed" ? res.output_text || null : null;
  },
};
