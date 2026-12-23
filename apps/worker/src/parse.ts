import ExcelJS from "exceljs";
import { unzipSync, zipSync } from "fflate";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

// Unpacked XML the parsers may get. Word XML can take 200 times its size in memory, and two files are read at once in Node's 4 GB.
const MAX_WORD_XML = 8 * 1024 * 1024;
const MAX_EXCEL_XML = 15 * 1024 * 1024;

/** A problem with the file itself, worded for the user. */
export class ParseError extends Error {}

/**
 * The document's text with its positions ("[Trang 2]", "[Sheet QT]", "B7: ...").
 * null means the text layer cannot be trusted (scan, legacy font) and AI must look at the file itself.
 */
export async function parseDocument(ext: string, data: Buffer): Promise<string | null> {
  const parse = { ".docx": parseDocx, ".xlsx": parseXlsx, ".pdf": parsePdf }[ext];
  if (!parse) throw new ParseError(`Không hỗ trợ định dạng ${ext}.`);
  try {
    return await parse(data);
  } catch (error) {
    if (error instanceof ParseError) throw error;
    console.error(`worker: cannot parse ${ext}:`, error);
    throw new ParseError("Không mở được file: file hỏng hoặc có đặt mật khẩu.");
  }
}

/**
 * A Word or Excel file without its pictures, stored uncompressed. A few KB can unpack to gigabytes, and the parsers unpack
 * without a limit. They get what was unpacked here, so a file that lies about its sizes gains nothing.
 */
function unpacked(data: Buffer, limit: number): Buffer {
  let budget = limit;
  const files = unzipSync(new Uint8Array(data), {
    filter: (f) => {
      if (!/\.(xml|rels)$/i.test(f.name)) return false;
      budget -= Math.max(f.size, f.originalSize);
      if (budget < 0) throw new ParseError("Nội dung file quá lớn để đọc. Tách nhỏ file rồi tải lại.");
      return true;
    },
  });
  return Buffer.from(zipSync(files, { level: 0 }));
}

/** HTML keeps which cell belongs to which table row; pictures are dropped. */
async function parseDocx(data: Buffer) {
  const { value } = await mammoth.convertToHtml({ buffer: unpacked(data, MAX_WORD_XML) }, { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) });
  if (!value.replace(/<[^>]*>/g, "").trim()) throw new ParseError("File Word không có chữ (có thể chỉ chứa ảnh). Xuất sang PDF rồi tải lại.");
  return value;
}

async function parseXlsx(data: Buffer) {
  const book = new ExcelJS.Workbook();
  // exceljs types predate Node's generic Buffer.
  await book.xlsx.load(unpacked(data, MAX_EXCEL_XML) as unknown as Parameters<typeof book.xlsx.load>[0]);
  const sheets: string[] = [];
  for (const sheet of book.worksheets) {
    const rows: string[] = [];
    sheet.eachRow((row) => {
      const cells: string[] = [];
      row.eachCell((cell) => {
        // Every cell of a merged range repeats the first one's value.
        if (cell.isMerged && cell.master !== cell) return;
        const text = cellText(cell);
        if (text) cells.push(`${cell.address}: ${text}`);
      });
      if (cells.length > 0) rows.push(cells.join(" | "));
    });
    if (rows.length > 0) sheets.push(`[Sheet ${sheet.name}]\n${rows.join("\n")}`);
  }
  if (sheets.length === 0) throw new ParseError("File Excel không có dữ liệu.");
  return sheets.join("\n\n");
}

function cellText(cell: ExcelJS.Cell): string {
  const value = cell.type === ExcelJS.ValueType.Formula ? cell.result : cell.value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (value === undefined || value === null) return cell.formula ? `=${cell.formula} (chưa có kết quả)` : "";
  if (typeof value === "object") return "error" in value ? String(value.error) : cell.text;
  return String(value);
}

// Characters Unicode Vietnamese never uses but TCVN3/VNI fonts show in its place ("Hîp ®ång", "Hôïp ñoàng"), and unmapped glyphs.
const GARBLED = /[®µ¸¶¨§«¬­îïñöäëåûø\uFFFD\uE000-\uF8FF]/g;

async function parsePdf(data: Buffer) {
  const { text: pages } = await extractText(await getDocumentProxy(new Uint8Array(data)), { mergePages: false });
  const letters = pages.join("").replace(/\s/g, "");
  const scanned = pages.some((p) => p.replace(/\s/g, "").length < 20);
  if (scanned || (letters.match(GARBLED)?.length ?? 0) > letters.length * 0.01) return null;
  return pages.map((p, i) => `[Trang ${i + 1}]\n${p}`).join("\n\n");
}
