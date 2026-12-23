// Keep in step with CAD_TYPES in apps/web drawing-check.tsx.
export const CAD_TYPES = [".dwg", ".dxf", ".dwt", ".dws", ".dwf", ".dwfx", ".bak", ".sv$", ".plt"];

/** The JSON the AI must answer with. */
export const SCHEMA = {
  type: "object",
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: ["error", "warning", "info"] },
          location: { type: "string", description: "Vị trí trên bản vẽ: tờ, mặt cắt, khung tên, lý trình" },
          message: { type: "string", description: "Mô tả vấn đề, có số liệu cụ thể" },
          basis: { type: "string", description: "Căn cứ: mục kiến thức hoặc chỗ đối chiếu trên bản vẽ" },
          suggestion: { type: "string", description: "Đề xuất xử lý" },
        },
        required: ["severity", "location", "message", "basis", "suggestion"],
        additionalProperties: false,
      },
    },
  },
  required: ["findings"],
  additionalProperties: false,
};
