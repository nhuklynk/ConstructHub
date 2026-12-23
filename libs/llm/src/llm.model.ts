export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

/** What a service asks: JSON matching `schema`, optionally about one PDF or image. */
export interface LlmRequest {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  file?: { data: Buffer; mimeType: string };
}

/** The same request as a provider gets it: with the model, and the file in base64. */
export interface ProviderRequest extends Omit<LlmRequest, "file"> {
  model: string;
  file?: { data: string; mimeType: string };
}

export interface Provider {
  /** Environment variables that may hold its API key; one is enough. */
  keys: string[];
  /** Used when AI_MODEL is not set. */
  model: string;
  /** Returns the model's JSON text, or null when it gave none. */
  run(request: ProviderRequest): Promise<string | null>;
}
