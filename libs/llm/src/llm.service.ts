import { BadGatewayException, BadRequestException, Injectable, ServiceUnavailableException, UnprocessableEntityException } from "@nestjs/common";
import { llmConfig, MAX_FILE_BYTES } from "./llm.config";
import { IMAGE_TYPES, type LlmRequest } from "./llm.model";

@Injectable()
export class LlmService {
  /** Asks the configured AI and returns its JSON answer. */
  async ask(request: LlmRequest): Promise<Record<string, unknown>> {
    const { name, provider, model } = llmConfig();
    const { file } = request;
    if (file && file.mimeType !== "application/pdf" && !(IMAGE_TYPES as readonly string[]).includes(file.mimeType)) {
      throw new BadRequestException("AI chỉ đọc được PDF hoặc ảnh.");
    }
    if (file && file.data.length > MAX_FILE_BYTES) throw new BadRequestException("File quá lớn để AI đọc (tối đa 20 MB).");

    let text: string | null;
    try {
      text = await provider.run({
        model,
        system: request.system,
        prompt: request.prompt,
        schema: request.schema,
        file: file && { data: file.data.toString("base64"), mimeType: file.mimeType },
      });
    } catch (error) {
      if (error instanceof UnprocessableEntityException) throw error;
      // All three SDKs put the HTTP status on their errors.
      const status = (error as { status?: number }).status;
      if (status === 401 || status === 403) throw new ServiceUnavailableException(`Key của ${name} không hợp lệ hoặc không có quyền.`);
      throw new BadGatewayException(`AI (${name}) lỗi: ${(error as Error).message}`);
    }
    if (!text) throw new BadGatewayException("AI không trả về kết quả đầy đủ.");
    return JSON.parse(text) as Record<string, unknown>;
  }
}
