import { readFileSync } from "node:fs";
import { strToU8, zipSync } from "fflate";
import { expect, it } from "vitest";
import { cleanText, parseDrawing } from "../src/drawing";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const isPng = (image?: string) => Buffer.from(image ?? "", "base64").subarray(1, 4).toString() === "PNG";

// Drawn in AutoCAD: a 120 x 60 box, dimensions 70 and 50, and a total typed over as 130.
it("reads text, positions and typed-over dimensions from a DWG", async () => {
  const { text, image } = await parseDrawing(fixture("ban-ve.dwg"));
  expect(text).toContain("(10, 70) BAN VE HOAN CONG HC-01 Km0+000");
  expect(text).toContain('ghi tay "130", AutoCAD đo được 120');
  expect(text).not.toContain('ghi tay "70"');
  expect(isPng(image)).toBe(true);
});

it("reads a DXF: nested blocks land in place, hidden layers stay out", async () => {
  const dxf = [
    "0 SECTION 2 TABLES 0 TABLE 2 LAYER 70 1 0 LAYER 2 TAT 70 0 62 -7 6 CONTINUOUS 0 ENDTAB 0 ENDSEC",
    "0 SECTION 2 BLOCKS 0 BLOCK 8 0 2 KHUNG 70 0 10 5 20 5 30 0 3 KHUNG 1 ",
    "0 TEXT 8 0 10 6 20 5 30 0 40 1 1 COC-1 0 ENDBLK 8 0 0 ENDSEC",
    "0 SECTION 2 ENTITIES 0 INSERT 8 0 2 KHUNG 10 100 20 50 30 0 41 2 42 2 50 90",
    "0 TEXT 8 TAT 10 0 20 0 30 0 40 1 1 AN-DI 0 LINE 8 0 10 0 20 0 30 0 11 9 21 9 31 0 0 ENDSEC 0 EOF",
  ];
  const { text } = await parseDrawing(Buffer.from(dxf.join(" ").replace("KHUNG 1  ", "KHUNG 1 _ ").split(" ").join("\n") + "\n"));
  // Base (5, 5), text at (6, 5): offset (1, 0), scaled by 2 and turned 90 degrees, from (100, 50).
  expect(text).toContain("(100, 52) COC-1");
  expect(text).not.toContain("AN-DI");
});

it("reads the text of DWF sheets and says there is no picture", async () => {
  const { text, image } = await parseDrawing(fixture("ban-ve.dwf"));
  expect(text).toContain("BAN VE HOAN CONG HC-01 Km0+000");
  expect(text).toContain("không có hình");
  expect(image).toBeUndefined();
});

it("reads text and linework of DWFx sheets", async () => {
  const page = `<FixedPage Width="100" Height="50"><Canvas RenderTransform="1,0,0,1,5,5"><Path Stroke="#FF000000" StrokeThickness="1" Data="F1 M0,0h90v40"/><Glyphs OriginX="1" OriginY="9" FontRenderingEmSize="8" UnicodeString="&#x0110;&#x01B0;&#x1EDD;ng &amp; c&#x1EA7;u"/></Canvas></FixedPage>`;
  const { text, image } = await parseDrawing(Buffer.from(zipSync({ "dwf/1/FixedPage.fpage": strToU8(page) })));
  expect(text).toContain("[Tờ 1]\nĐường & cầu");
  expect(isPng(image)).toBe(true);
});

it("reads labels and pen strokes of a PLT", async () => {
  const { text, image } = await parseDrawing(Buffer.from("\x1b%-12345X@PJL ENTER LANGUAGE=HPGL2\r\n\x1b%-1BIN;SP1;PU0,0;PD400,0,400,200;PR;PU100,50;LBMAT CAT A-A\x03PG;", "latin1"));
  expect(text).toContain("(500, 250) MAT CAT A-A");
  expect(isPng(image)).toBe(true);
  // PE, base 64: pen up to (0, 0) absolute, then (+1, +2): digits 63 + n, last digit 191 + n, sign in the lowest bit.
  const packed = [..."IN;PE<="].map((c) => c.charCodeAt(0)).concat(191, 191, 193, 195, 59);
  const pe = await parseDrawing(Buffer.concat([Buffer.from(packed), Buffer.from("LBX\x03")]));
  expect(pe.text).toContain("(1, 2) X");
});

it("explains files it cannot read", async () => {
  await expect(parseDrawing(Buffer.from("khong phai ban ve"))).rejects.toThrow("Không nhận ra");
  await expect(parseDrawing(Buffer.from("AC1032 hong"))).rejects.toThrow("trống hoặc file hỏng");
  await expect(parseDrawing(Buffer.from("IN;SP1;PU0,0;"))).rejects.toThrow("không có nét vẽ");
});

it("drops AutoCAD formatting codes", () => {
  expect(cleanText("{\\fArial|b0|i0;C\\U+1EA7u} \\H2.5;Km0\\PL=12%%p0.1 %%c20")).toBe("Cầu Km0 / L=12±0.1 ⌀20");
});
