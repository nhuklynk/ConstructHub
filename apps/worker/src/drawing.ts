import { type DwgDatabase, Dwg_File_Type, LibreDwg } from "@mlightcad/libredwg-web";
import { Resvg } from "@resvg/resvg-js";
import { strFromU8, unzipSync } from "fflate";
import { ParseError } from "./parse";

/** Text of an AutoCAD drawing with its positions, and a PNG of its main sheet when the format gives us the linework. */
export type ParsedDrawing = { text: string; image?: string }; // base64

type Point = [x: number, y: number];
type Sheet = { name: string; lines: Point[][]; texts: { at?: Point; height: number; angle: number; text: string }[]; notes: string[] };

const IMAGE_SIZE = 2400;
// Nested block references can multiply without end; far above any real drawing.
const MAX_LINES = 500_000;

/** By content, not extension: .dwt, .dws, .bak and .sv$ are DWG files under another name. */
export async function parseDrawing(data: Buffer): Promise<ParsedDrawing> {
  const head = data.subarray(0, 4096).toString("latin1");
  let result: ParsedDrawing;
  try {
    if (/^AC10\d\d/.test(head)) result = describe(await parseCad(data, Dwg_File_Type.DWG));
    else if (head.startsWith("AutoCAD Binary DXF") || /^\s*(999\r?\n.*\r?\n\s*)*0\r?\nSECTION/.test(head.replace("\u00ef\u00bb\u00bf", "")))
      result = describe(await parseCad(data, Dwg_File_Type.DXF));
    else if (head.startsWith("(DWF V") || head.startsWith("PK")) result = parseDwf(data);
    else if (/(^|[;\s\x1bA-Z])(IN|PU|PD|SP\d*|PG|BP)[;\s\d,]/.test(head)) result = describe(parsePlt(data));
    else throw new ParseError("Không nhận ra nội dung file AutoCAD. Xuất bản vẽ sang PDF rồi tải lại.");
  } catch (error) {
    if (error instanceof ParseError) throw error;
    console.error("worker: cannot parse drawing:", error);
    throw new ParseError("Không mở được bản vẽ: file hỏng hoặc có đặt mật khẩu. Xuất sang PDF rồi tải lại.");
  }
  return result;
}

// ---- DWG, DXF ----

type Matrix = [a: number, b: number, c: number, d: number, e: number, f: number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m: Matrix, x: number, y: number): Point => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

let library: Promise<LibreDwg> | undefined;

async function parseCad(data: Buffer, type: Dwg_File_Type): Promise<Sheet[]> {
  const lib = await (library ??= LibreDwg.create() as Promise<LibreDwg>);
  const pointer = lib.dwg_read_data(new Uint8Array(data).buffer, type);
  if (!pointer) throw new Error("libredwg returned nothing");
  let db: DwgDatabase;
  try {
    db = lib.convert(pointer);
  } finally {
    lib.dwg_free(pointer);
  }
  return readSheets(db, type === Dwg_File_Type.DXF ? switchedOffLayers(data.toString("utf8")) : []);
}

/** A DXF marks a layer as off with a negative colour, which libredwg loses. Binary DXF is not text, so its layers stay on. */
function switchedOffLayers(dxf: string): string[] {
  if (dxf.startsWith("AutoCAD Binary DXF")) return [];
  const rows = dxf.split(/\r?\n/); // pairs of lines: a group code, then its value
  const off: string[] = [];
  let [inLayer, name] = [false, ""];
  for (let i = 0; i + 1 < rows.length; i += 2) {
    const [code, value] = [rows[i]!.trim(), rows[i + 1]!.trim()];
    if (code === "0") [inLayer, name] = [value === "LAYER", ""];
    else if (inLayer && code === "2") name = value;
    else if (inLayer && code === "62" && value.startsWith("-")) off.push(name);
  }
  return off;
}

function readSheets(db: DwgDatabase, off: string[]): Sheet[] {
  const blocks = new Map(db.tables.BLOCK_RECORD.entries.map((b) => [b.name, b]));
  const hidden = new Set([...off, ...db.tables.LAYER.entries.filter((l) => l.off || l.frozen).map((l) => l.name)]);
  const styles = new Map(db.tables.DIMSTYLE.entries.map((s) => [s.name, s]));
  let lines = 0;

  // Entities are a wide union that differs per type, and old files miss fields; the switch below is the check.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const walk = (sheet: Sheet, entities: any[], parent: Matrix, depth: number) => {
    for (const e of entities) {
      if (e.isVisible === false || hidden.has(e.layer)) continue;
      // Flat entities seen from behind are stored mirrored; these types are stored in world coordinates instead.
      const mirrored = e.extrusionDirection?.z < 0 && !["LINE", "MTEXT", "ELLIPSE", "SPLINE", "DIMENSION", "POLYLINE3D"].includes(e.type);
      const m = mirrored ? multiply(parent, [-1, 0, 0, 1, 0, 0]) : parent;
      const draw = (points: { x: number; y: number }[], closed = false) => {
        if (points.length < 2) return;
        if (++lines > MAX_LINES) throw new ParseError("Bản vẽ quá phức tạp để đọc. Tách nhỏ hoặc xuất sang PDF rồi tải lại.");
        const line = points.map((p) => apply(m, p.x, p.y));
        sheet.lines.push(closed ? [...line, line[0]!] : line);
      };
      const write = (text: unknown, at: { x: number; y: number }, height: number, rotation = 0) => {
        const clean = cleanText(String(text ?? ""));
        if (!clean || !at) return;
        const scale = Math.hypot(m[2], m[3]);
        sheet.texts.push({ at: apply(m, at.x, at.y), height: height * scale, angle: rotation + Math.atan2(m[1], m[0]), text: clean });
      };
      const insert = (name: string, at: { x: number; y: number }, rotation: number, sx: number, sy: number) => {
        const block = blocks.get(name);
        if (!block || depth >= 16) return;
        const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
        const place = multiply(m, [cos * sx, sin * sx, -sin * sy, cos * sy, at.x, at.y]);
        walk(sheet, block.entities, multiply(place, [1, 0, 0, 1, -(block.basePoint?.x ?? 0), -(block.basePoint?.y ?? 0)]), depth + 1);
      };

      switch (e.type) {
        case "LINE":
          draw([e.startPoint, e.endPoint]);
          break;
        case "LWPOLYLINE":
        case "POLYLINE2D":
        case "POLYLINE3D": {
          const closed = Boolean(e.flag & (e.type === "LWPOLYLINE" ? 0x201 : 1));
          draw(withBulges(e.vertices, closed), closed);
          break;
        }
        case "LEADER":
          draw(e.vertices);
          break;
        case "SPLINE":
          // shortcut: straight segments between its points, close enough for a picture.
          draw(e.fitPoints?.length > 1 ? e.fitPoints : e.controlPoints);
          break;
        case "CIRCLE":
          draw(arc(e.center, { x: e.radius, y: 0 }, 1, 0, 2 * Math.PI));
          break;
        case "ARC":
          draw(arc(e.center, { x: e.radius, y: 0 }, 1, e.startAngle, e.endAngle));
          break;
        case "ELLIPSE":
          draw(arc(e.center, e.majorAxisEndPoint, e.axisRatio, e.startAngle, e.endAngle));
          break;
        case "SOLID":
          draw([e.corner1, e.corner2, e.corner4 ?? e.corner3, e.corner3], true);
          break;
        case "TEXT":
          write(e.text, e.startPoint, e.textHeight, e.rotation);
          break;
        case "MTEXT":
          write(e.text, e.insertionPoint, e.textHeight, e.rotation);
          break;
        case "MULTILEADER":
          write(e.textContent?.text ?? e.textContent, e.textAnchor ?? e.contentBasePosition, e.textHeight ?? 1, e.textRotation);
          break;
        case "INSERT": {
          const [columns, rows] = [Math.max(e.columnCount || 1, 1), Math.max(e.rowCount || 1, 1)];
          for (let i = 0; i < columns * rows; i++) {
            if (lines > MAX_LINES) break;
            lines++; // an array of empty blocks must also run into the limit
            const [dx, dy] = [(i % columns) * (e.columnSpacing || 0), Math.floor(i / columns) * (e.rowSpacing || 0)];
            const [cos, sin] = [Math.cos(e.rotation), Math.sin(e.rotation)];
            const at = { x: e.insertionPoint.x + dx * cos - dy * sin, y: e.insertionPoint.y + dx * sin + dy * cos };
            insert(e.name, at, e.rotation, e.xScale, e.yScale);
          }
          for (const a of e.attribs ?? []) {
            if (!(a.flags & 1)) write(a.text?.text, a.text?.startPoint, a.text?.textHeight, a.text?.rotation);
          }
          break;
        }
        case "ACAD_TABLE":
          insert(e.name, e.startPoint, Math.atan2(e.directionVector?.y ?? 0, e.directionVector?.x ?? 1), 1, 1);
          break;
        case "DIMENSION": {
          insert(e.name, { x: 0, y: 0 }, 0, 1, 1); // drawn in place, in the coordinates of its parent
          const typed = cleanText(e.text ?? "");
          if (!typed || typed.includes("<>") || !Number.isFinite(e.measurement)) break;
          const angular = [2, 5].includes(e.dimensionType & 7);
          const factor = angular ? 180 / Math.PI : Math.abs(styles.get(e.styleName)?.DIMLFAC || 1);
          const at = apply(m, e.textPoint?.x ?? 0, e.textPoint?.y ?? 0);
          sheet.notes.push(`${position(at)} ghi tay "${typed}", AutoCAD đo được ${round(e.measurement * factor)}${angular ? "°" : ""}`);
          break;
        }
      }
    }
  };

  const layouts = new Map((db.objects.LAYOUT ?? []).map((l) => [l.paperSpaceTableId, l.layoutName]));
  return db.tables.BLOCK_RECORD.entries
    .filter((b) => /^\*(model|paper)_space/i.test(b.name))
    .map((b) => {
      const sheet: Sheet = { name: /^\*model/i.test(b.name) ? "Model" : `Layout ${layouts.get(b.handle) ?? b.name}`, lines: [], texts: [], notes: [] };
      walk(sheet, b.entities ?? [], IDENTITY, 0);
      return sheet;
    });
}

function arc(center: { x: number; y: number }, major: { x: number; y: number }, ratio: number, start: number, end: number) {
  const sweep = end > start ? end - start : end - start + 2 * Math.PI;
  const steps = Math.max(2, Math.ceil(sweep / (Math.PI / 24)));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = start + (sweep * i) / steps;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle) * ratio];
    return { x: center.x + major.x * cos - major.y * sin, y: center.y + major.y * cos + major.x * sin };
  });
}

/** A vertex with a bulge starts an arc to the next one; bulge = tan(angle / 4). */
function withBulges(vertices: { x: number; y: number; bulge?: number }[], closed: boolean) {
  return vertices.flatMap((p, i) => {
    const q = vertices[i + 1] ?? (closed ? vertices[0] : undefined);
    if (!q || !p.bulge) return [p];
    const angle = 4 * Math.atan(p.bulge);
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const k = (1 - p.bulge ** 2) / (4 * p.bulge);
    const c = { x: (p.x + q.x) / 2 - dy * k, y: (p.y + q.y) / 2 + dx * k };
    return Array.from({ length: 12 }, (_, n) => {
      const [cos, sin] = [Math.cos((angle * n) / 12), Math.sin((angle * n) / 12)];
      return { x: c.x + (p.x - c.x) * cos - (p.y - c.y) * sin, y: c.y + (p.x - c.x) * sin + (p.y - c.y) * cos };
    });
  });
}

/** Drops AutoCAD formatting codes: "\\fArial|b0;C\\U+1EA7u" is "Cầu", "%%c20" is "⌀20". */
export function cleanText(raw: string): string {
  return raw
    .replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/%%([dpc])/gi, (_, code: string) => ({ d: "°", p: "±", c: "⌀" })[code.toLowerCase()]!)
    .replace(/%%[uok]/gi, "")
    .replace(/\\S([^;]*);/g, (_, stacked: string) => stacked.replace(/[#^]/, "/"))
    .replace(/\\[ACcFfHhQTWp][^;\\{}]*;/g, "")
    .replace(/\\P/g, "\n")
    .replace(/\\~/g, " ")
    .replace(/\\[LlOoKkNX]/g, "")
    .replace(/(?<!\\)[{}]/g, "")
    .replace(/\\([\\{}])/g, "$1")
    .replace(/\s*\n\s*/g, " / ")
    .trim();
}

// ---- DWF, DWFx: published sheets, no model behind them ----

function parseDwf(data: Buffer): ParsedDrawing {
  // Only the sheets: a small zip can hold a huge entry, so cap what gets unpacked.
  let budget = 200 * 1024 * 1024;
  const files = unzipSync(new Uint8Array(data), {
    filter: (f) => {
      if (!/\.(w2d|fpage)$/i.test(f.name)) return false;
      budget -= f.originalSize;
      if (budget < 0) throw new ParseError("File DWF quá lớn để đọc. Xuất sang PDF rồi tải lại.");
      return true;
    },
  });
  const pages = Object.entries(files).map(([name, bytes]) => (/fpage$/i.test(name) ? xpsPage(strFromU8(bytes)) : { texts: w2dTexts(Buffer.from(bytes)), svg: undefined }));
  const pictured = pages.reduce((best, p, i) => ((p.svg?.length ?? 0) > (pages[best]?.svg?.length ?? 0) ? i : best), 0);
  const svg = pages[pictured]?.svg;
  const text = pages
    .map((p, i) => (p.texts.length > 0 ? `[Tờ ${i + 1}]\n${p.texts.join("\n")}` : ""))
    .filter(Boolean)
    .join("\n\n");
  if (!text && !svg) throw new ParseError("File DWF không có chữ đọc được. Xuất bản vẽ sang PDF rồi tải lại.");
  return svg
    ? { text: `Ảnh đính kèm là tờ ${pictured + 1}.\n${text}`, image: toPng(svg) }
    : { text: `File DWF: chỉ đọc được chữ, không có hình và vị trí. Đừng kết luận về nét vẽ hay chữ ký, con dấu.\n${text}` };
}

/** Text opcode "x": two int32, then a string quoted with ' or { count, UTF-16 }. */
function w2dTexts(data: Buffer): string[] {
  const texts: string[] = [];
  for (let i = 0; i + 14 < data.length; i++) {
    if (data[i] !== 0x78) continue;
    if (data[i + 9] === 0x27) {
      const end = data.indexOf(0x27, i + 10);
      const text = end > 0 && end - i < 1000 ? data.toString("latin1", i + 10, end) : "";
      if (!/^[\x20-\x7e\xa0-\xff]+$/.test(text)) continue;
      texts.push(text);
      i = end;
    } else if (data[i + 9] === 0x7b) {
      const end = i + 14 + data.readInt32LE(i + 10) * 2;
      if (end <= i + 14 || end - i > 2000 || data[end] !== 0x7d) continue;
      texts.push(data.toString("utf16le", i + 14, end));
      i = end;
    }
  }
  return texts;
}

/** XPS markup is close enough to SVG to translate tag by tag; pictures and gradients are left out. */
function xpsPage(xml: string): { texts: string[]; svg?: string } {
  const texts: string[] = [];
  const attribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
  const colour = (value?: string) => (value?.startsWith("#") ? `#${value.slice(-6)}` : "none");
  const transform = (tag: string) => {
    const matrix = attribute(tag, "RenderTransform");
    return matrix && !matrix.startsWith("{") ? ` transform="matrix(${matrix})"` : "";
  };
  const body = (xml.match(/<\/?(Canvas|Path|Glyphs)(\s[^>]*)?>/g) ?? []).map((tag) => {
    if (tag.startsWith("</")) return tag === "</Canvas>" ? "</g>" : "";
    if (tag.startsWith("<Canvas")) return `<g${transform(tag)}${tag.endsWith("/>") ? "/>" : ">"}`;
    if (tag.startsWith("<Path")) {
      const d = attribute(tag, "Data")?.replace(/^\s*F\s*[01]/, "");
      if (!d || d.startsWith("{")) return "";
      const width = attribute(tag, "StrokeThickness") ?? "1";
      return `<path d="${d}" fill="${colour(attribute(tag, "Fill"))}" stroke="${colour(attribute(tag, "Stroke"))}" stroke-width="${width}"${transform(tag)}/>`;
    }
    const text = attribute(tag, "UnicodeString")?.replace(/^\{\}/, "");
    if (!text) return "";
    texts.push(unescapeXml(text));
    const [x, y, size] = ["OriginX", "OriginY", "FontRenderingEmSize"].map((n) => attribute(tag, n) ?? "0");
    return `<g${transform(tag)}><text x="${x}" y="${y}" font-size="${size}">${text}</text></g>`;
  });
  const page = /<FixedPage[^>]*>/.exec(xml)?.[0] ?? "";
  const [width, height] = [attribute(page, "Width"), attribute(page, "Height")];
  if (!width || !height || body.every((b) => !b.startsWith("<path"))) return { texts };
  return { texts, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body.join("")}</svg>` };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const unescapeXml = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
    hex || dec ? String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10)) : (ENTITIES[name] ?? all),
  );
const escapeXml = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!).replace(/[\x00-\x1f\ufffe\uffff]/g, " ");

// ---- PLT: HP-GL and HP-GL/2 plotter files ----

/** shortcut: scaling (IP, SC) and rotation (RO) are ignored, so a sheet may show turned; add them if AI misreads those. */
function parsePlt(data: Buffer): Sheet[] {
  const source = stripPcl(data);
  const newSheet = (n: number): Sheet => ({ name: `Trang ${n}`, lines: [], texts: [], notes: [] });
  const sheets = [newSheet(1)];
  let at: Point = [0, 0];
  let down = false;
  let relative = false;
  let height = 150; // plotter units (0.025 mm)
  let labelEnd = "\x03";
  let points = 0;

  const move = (to: Point, draw = down) => {
    if (++points > MAX_LINES * 10) throw new ParseError("File PLT quá phức tạp để đọc. Xuất sang PDF rồi tải lại.");
    const { lines } = sheets.at(-1)!;
    const last = lines.at(-1);
    const end = last?.at(-1);
    if (draw && end && end[0] === at[0] && end[1] === at[1]) last!.push(to);
    else if (draw) lines.push([at, to]);
    at = to;
  };

  const command = /[A-Za-z]{2}/g;
  for (let match = command.exec(source); match; match = command.exec(source)) {
    const name = match[0].toUpperCase();
    const start = command.lastIndex;
    if (name === "LB" || name === "PE") {
      const stop = source.indexOf(name === "LB" ? labelEnd : ";", start);
      const end = stop < 0 ? source.length : stop;
      const body = source.slice(start, end);
      if (name === "PE") for (const step of decodePe(body)) move(step.absolute ? step.to : [at[0] + step.to[0], at[1] + step.to[1]], step.down);
      else if (body.trim()) sheets.at(-1)!.texts.push({ at, height, angle: 0, text: body.trim() });
      command.lastIndex = end + 1;
      continue;
    }
    if (name === "DT") {
      if (source[start] && source[start] !== ";") labelEnd = source[start]!;
      command.lastIndex = start + 1;
      continue;
    }
    const args = /^[^A-Za-z;\x1b]*/.exec(source.slice(start, start + 200_000))![0];
    command.lastIndex = start + args.length;
    const n = (args.match(/[-+]?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (name === "PG" && sheets.at(-1)!.lines.length > 0) sheets.push(newSheet(sheets.length + 1));
    else if (name === "PU") down = false;
    else if (name === "PD") down = true;
    else if (name === "PA") relative = false;
    else if (name === "PR") relative = true;
    else if (name === "IN") [at, down, relative] = [[0, 0], false, false];
    else if (name === "SI" && n[1]) height = Math.abs(n[1]) * 400; // cm
    else if ((name === "AA" || name === "AR") && n.length >= 3) {
      const [cx, cy] = name === "AA" ? [n[0]!, n[1]!] : [at[0] + n[0]!, at[1] + n[1]!];
      const [dx, dy, sweep] = [at[0] - cx, at[1] - cy, (n[2]! * Math.PI) / 180];
      for (let i = 1; i <= 24; i++) {
        const [cos, sin] = [Math.cos((sweep * i) / 24), Math.sin((sweep * i) / 24)];
        move([cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]);
      }
    } else if (name === "CI" && n[0]) {
      sheets.at(-1)!.lines.push(arc({ x: at[0], y: at[1] }, { x: n[0], y: 0 }, 1, 0, 2 * Math.PI).map((p) => [p.x, p.y]));
    }
    if (["PU", "PD", "PA", "PR"].includes(name)) {
      for (let i = 0; i + 1 < n.length; i += 2) move(relative ? [at[0] + n[i]!, at[1] + n[i + 1]!] : [n[i]!, n[i + 1]!]);
    }
  }
  if (sheets.every((s) => s.lines.length === 0)) throw new ParseError("File PLT không có nét vẽ đọc được (có thể in dạng ảnh). Xuất sang PDF rồi tải lại.");
  return sheets;
}

/** HP-GL/2 printers get PCL escapes around the drawing, some followed by raw bytes. */
function stripPcl(data: Buffer): string {
  const source = data.toString("latin1");
  let out = "";
  let from = 0;
  const escape = /\x1b(?:%-12345X[^\x1b]*|[^A-Z@\x1b]*[A-Z@])/g;
  for (let m = escape.exec(source); m; m = escape.exec(source)) {
    out += `${source.slice(from, m.index)};`;
    const raw = /(\d+)W$/.exec(m[0]);
    from = escape.lastIndex += raw ? Number(raw[1]) : 0;
  }
  return out + source.slice(from);
}

/** PE packs coordinates in base 64 (or 32 after "7"); the last digit of a number is offset, the lowest bit is its sign. */
function* decodePe(body: string): Generator<{ to: Point; absolute: boolean; down: boolean }> {
  let [base, value, scale, fraction] = [64, 0, 1, 0];
  let expects: "pen" | "fraction" | undefined;
  let [absolute, down] = [false, true];
  let x: number | undefined;
  for (const char of body) {
    const code = char.charCodeAt(0);
    if (char === "7") base = 32;
    else if (char === ":") expects = "pen";
    else if (char === ">") expects = "fraction";
    else if (char === "<") down = false;
    else if (char === "=") absolute = true;
    if ((code & 127) < 63) continue;
    const last = base === 64 ? code >= 191 : (code & 127) >= 95;
    const digit = base === 64 ? code - (last ? 191 : 63) : (code & 127) - (last ? 95 : 63);
    value += digit * scale;
    scale *= base;
    if (!last) continue;
    const number = (value % 2 ? -1 : 1) * Math.floor(value / 2);
    [value, scale] = [0, 1];
    if (expects) {
      if (expects === "fraction") fraction = number;
      expects = undefined;
    } else if (x === undefined) x = number / 2 ** fraction;
    else {
      yield { to: [x, number / 2 ** fraction], absolute, down };
      [x, absolute, down] = [undefined, false, true];
    }
  }
}

// ---- What AI gets ----

const round = (n: number) => Math.round(n * 100) / 100;
const position = ([x, y]: Point) => `(${round(x)}, ${round(y)})`;

/** shortcut: one picture, of the sheet with the most linework; send one per sheet once LlmService takes several files. */
function describe(sheets: Sheet[]): ParsedDrawing {
  const used = sheets.filter((s) => s.lines.length > 0 || s.texts.length > 0);
  if (used.length === 0) throw new ParseError("Không đọc được nét vẽ hay chữ nào: bản vẽ trống hoặc file hỏng.");
  const main = used.reduce((a, b) => (b.lines.length > a.lines.length ? b : a));
  const text = used
    .map((s) => {
      // Top to bottom, then left to right, as a person reads the sheet.
      const texts = [...s.texts].sort((a, b) => b.at![1] - a.at![1] || a.at![0] - b.at![0]).map((t) => `${position(t.at!)} ${t.text}`);
      const notes = s.notes.length > 0 ? `\nKích thước bị ghi đè bằng tay:\n${s.notes.join("\n")}` : "";
      return `[${s.name}]\n${texts.join("\n")}${notes}`;
    })
    .join("\n\n");
  return { text: `Ảnh đính kèm là [${main.name}]. Mỗi dòng dưới đây là một chữ trên bản vẽ kèm tọa độ (x, y).\n${text}`, image: toPng(toSvg(main)) };
}

function toSvg(sheet: Sheet): string {
  const textEnds = sheet.texts.map((t) => {
    const [width, cos, sin] = [t.text.length * t.height * 0.8, Math.cos(t.angle), Math.sin(t.angle)];
    return [t.at![0] + width * cos - t.height * sin, t.at![1] + width * sin + t.height * cos] as Point;
  });
  const points = [...sheet.lines.flat(), ...sheet.texts.map((t) => t.at!), ...textEnds].filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const [left, right] = extent(points.map((p) => p[0]));
  const [bottom, top] = extent(points.map((p) => p[1]));
  const scale = IMAGE_SIZE / (Math.max(right - left, top - bottom) || 1);
  const px = (x: number) => ((x - left) * scale + 20).toFixed(1);
  const py = (y: number) => ((top - y) * scale + 20).toFixed(1);
  const paths = sheet.lines
    .filter((line) => line.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)))
    .map((line) => `<path d="M${line.map(([x, y]) => `${px(x)} ${py(y)}`).join("L")}"/>`);
  const texts = sheet.texts
    .filter((t) => Number.isFinite(t.at![0] + t.at![1] + t.angle) && t.height * scale >= 2)
    .map((t) => {
      const [x, y] = [px(t.at![0]), py(t.at![1])];
      return `<text x="${x}" y="${y}" font-size="${(t.height * scale * 1.3).toFixed(1)}" transform="rotate(${((-t.angle * 180) / Math.PI).toFixed(1)} ${x} ${y})">${escapeXml(t.text)}</text>`;
    });
  const size = [right - left, top - bottom].map((n) => Math.ceil(n * scale) + 40);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size[0]} ${size[1]}"><g fill="none" stroke="#000" stroke-width="1.5">${paths.join("")}</g><g fill="#000">${texts.join("")}</g></svg>`;
}

/** Leaves out strays: one point far away would shrink the whole drawing to a dot. */
function extent(values: number[]): [number, number] {
  const sorted = Float64Array.from(values).sort();
  const at = (q: number) => sorted[Math.floor(q * (sorted.length - 1))] ?? 0;
  const [min, max, low, high] = [at(0), at(1), at(0.02), at(0.98)];
  const margin = high - low;
  return margin > 0 && max - min > margin * 10 ? [Math.max(min, low - margin / 2), Math.min(max, high + margin / 2)] : [min, max];
}

/** resvg uses the machine's fonts: a Linux server needs one with Vietnamese (fonts-dejavu), or the picture has no text. */
function toPng(svg: string): string {
  const wide = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)!;
  const mode = Number(wide[1]) >= Number(wide[2]) ? "width" : "height";
  return new Resvg(svg, { background: "white", fitTo: { mode, value: IMAGE_SIZE }, font: { defaultFontFamily: "Arial" } }).render().asPng().toString("base64");
}
