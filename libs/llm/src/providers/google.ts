import { GoogleGenAI } from "@google/genai";
import type { Provider, ProviderRequest } from "../llm.model";

export const google: Provider = {
  keys: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
  model: "gemini-3.8-flash",
  async run({ model, system, prompt, schema, file }: ProviderRequest) {
    const res = await new GoogleGenAI({}).models.generateContent({
      model,
      contents: [
        { role: "user", parts: [...(file ? [{ inlineData: { mimeType: file.mimeType, data: file.data } }] : []), { text: prompt }] },
      ],
      config: { systemInstruction: system, responseMimeType: "application/json", responseJsonSchema: schema },
    });
    return res.text ?? null;
  },
};
