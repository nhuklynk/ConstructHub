import { readFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { ParseError, parseDocument } from "../src/parse";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));

/** A minimal PDF, one page per string; octal escapes give bytes of the font's WinAnsi encoding. */
function pdf(...pages: string[]) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ...pages.flatMap((text, i) => {
      const stream = `BT /F1 12 Tf 50 700 Td (${text}) Tj ET`;
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      ];
    }),
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  return Buffer.from(`${body}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`, "latin1");
}

describe("parseDocument", () => {
  it("reads Word text and keeps table rows together", async () => {
    const text = await parseDocument(".docx", fixture("hop-dong.docx"));
    expect(text).toContain("HỢP ĐỒNG THI CÔNG số 01/2026/HĐ, ký ngày 01/03/2026");
    expect(text).toMatch(/<tr><td><p>Giá trị hợp đồng<\/p><\/td><td><p>15\.000\.000\.000 đồng<\/p><\/td><\/tr>/);
  });

  it("reads Excel cells with their addresses: formula results, dates, merged cells once", async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("QT");
    sheet.getCell("A1").value = "Bảng quyết toán";
    sheet.mergeCells("A1:C1");
    sheet.getCell("A2").value = new Date("2026-02-01T00:00:00Z");
    sheet.getCell("B2").value = { formula: "C2+1", result: 5500000000 };
    sheet.getCell("C2").value = { formula: "D2" } as ExcelJS.CellFormulaValue;
    book.addWorksheet("Trống");
    const text = await parseDocument(".xlsx", Buffer.from(await book.xlsx.writeBuffer()));
    expect(text).toBe("[Sheet QT]\nA1: Bảng quyết toán\nA2: 2026-02-01 | B2: 5500000000 | C2: =D2 (chưa có kết quả)");
  });

  it("reads a PDF with text page by page", async () => {
    const text = await parseDocument(".pdf", pdf("Hop dong so 01/2026 gia tri 15000000000", "Trang hai co du chu de doc duoc"));
    expect(text).toBe("[Trang 1]\nHop dong so 01/2026 gia tri 15000000000\n\n[Trang 2]\nTrang hai co du chu de doc duoc");
  });

  it("leaves a PDF to AI's eyes when a page has no text or the font is a legacy Vietnamese one", async () => {
    expect(await parseDocument(".pdf", pdf("Hop dong so 01/2026 gia tri 15000000000", ""))).toBeNull();
    // "Hîp ®ång thi c«ng", TCVN3 for "Hợp đồng thi công"
    expect(await parseDocument(".pdf", pdf("H\\356p \\256\\345ng thi c\\253ng x\\251y dung"))).toBeNull();
  });

  it("reads Word and Excel files that hold pictures", async () => {
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("QT");
    sheet.getCell("A1").value = "Có ảnh";
    sheet.addImage(book.addImage({ base64: png.toString("base64"), extension: "png" }), "B2:C3");
    expect(await parseDocument(".xlsx", Buffer.from(await book.xlsx.writeBuffer()))).toBe("[Sheet QT]\nA1: Có ảnh");

    const files = unzipSync(new Uint8Array(fixture("hop-dong.docx")));
    const text = (name: string) => Buffer.from(files[name]!).toString("utf8");
    const rels = "word/_rels/document.xml.rels";
    files["word/media/a.png"] = new Uint8Array(png);
    files[rels] = strToU8(
      files[rels]
        ? text(rels).replace("</Relationships>", '<Relationship Id="rPic" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/a.png"/></Relationships>')
        : '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rPic" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/a.png"/></Relationships>',
    );
    const picture =
      '<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rPic"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
    files["word/document.xml"] = strToU8(text("word/document.xml").replace(/<w:body>/, `<w:body>${picture}`));
    const html = await parseDocument(".docx", Buffer.from(zipSync(files)));
    expect(html).toContain("<img"); // the picture was really there
    expect(html).toContain("HỢP ĐỒNG THI CÔNG");
  });

  it("refuses a small file that unpacks to a huge one, also when it lies about its size", async () => {
    const bomb = Buffer.from(zipSync({ "word/document.xml": new Uint8Array(20 * 1024 * 1024) }));
    expect(bomb.length).toBeLessThan(100_000);
    for (const ext of [".docx", ".xlsx"]) await expect(parseDocument(ext, bomb)).rejects.toThrow("quá lớn");
    bomb.writeUInt32LE(10, bomb.indexOf("PK\x01\x02") + 24); // the unpacked size in the zip's directory
    for (const ext of [".docx", ".xlsx"]) await expect(parseDocument(ext, bomb)).rejects.toThrow(ParseError);
  });

  it("says what is wrong with a file it cannot read", async () => {
    await expect(parseDocument(".docx", fixture("khong-chu.docx"))).rejects.toThrow("không có chữ");
    for (const ext of [".docx", ".xlsx", ".pdf"]) await expect(parseDocument(ext, Buffer.from("hỏng"))).rejects.toThrow("Không mở được file");
    await expect(parseDocument(".zip", Buffer.from(""))).rejects.toThrow("Không hỗ trợ");
  });
});
