/**
 * Lectores de documentos: convierten cualquier archivo soportado en texto
 * (con marcas de página) y, cuando aplica, en tablas. Todo local: ningún
 * documento sale del servidor en esta etapa.
 */
export interface ReadResult {
  kind: "pdf" | "docx" | "xlsx" | "csv" | "text" | "image" | "unsupported";
  text: string;
  pages?: number;
  /** Filas de planillas: [hoja][fila][celda] */
  tables?: string[][][];
  /** El documento necesita lectura con visión (escaneado o imagen) */
  needsVision?: boolean;
  error?: string;
}

export const SUPPORTED_EXTENSIONS = ["pdf", "docx", "xlsx", "xls", "csv", "txt", "md", "json", "png", "jpg", "jpeg", "webp"];

export function extensionOf(name: string): string {
  return name.toLowerCase().split(".").pop() ?? "";
}

export function isSupported(name: string): boolean {
  return SUPPORTED_EXTENSIONS.includes(extensionOf(name));
}

export async function readDocument(data: Buffer | Uint8Array, fileName: string): Promise<ReadResult> {
  const ext = extensionOf(fileName);
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  try {
    switch (ext) {
      case "pdf":
        return await readPdf(buf);
      case "docx":
        return await readDocx(buf);
      case "xlsx":
      case "xls":
        return await readXlsx(buf);
      case "csv":
        return readCsv(buf);
      case "txt":
      case "md":
      case "json":
        return { kind: "text", text: buf.toString("utf8") };
      case "png":
      case "jpg":
      case "jpeg":
      case "webp":
        return { kind: "image", text: "", needsVision: true };
      default:
        return { kind: "unsupported", text: "", error: "Este formato no está soportado" };
    }
  } catch (e) {
    return { kind: ext === "pdf" ? "pdf" : "unsupported", text: "", error: "No pudimos leer este archivo. Puede estar dañado o protegido con contraseña." , needsVision: ext === "pdf" ? false : undefined };
  }
}

async function readPdf(buf: Buffer): Promise<ReadResult> {
  const { getDocumentProxy, extractText } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const pages = (Array.isArray(text) ? text : [text]).map((t) => tidy(t));
  const joined = pages.map((t, i) => `[Página ${i + 1}]\n${t}`).join("\n\n");
  const meaningful = pages.join("").replace(/\s/g, "").length;
  return { kind: "pdf", text: joined, pages: totalPages, needsVision: meaningful < 40 * Math.max(1, totalPages) };
}

async function readDocx(buf: Buffer): Promise<ReadResult> {
  const mammoth = await import("mammoth");
  const res = await mammoth.extractRawText({ buffer: buf });
  return { kind: "docx", text: tidy(res.value) };
}

function cellText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("result" in o) return cellText(o.result);
    if ("richText" in o && Array.isArray(o.richText)) return (o.richText as Array<{ text: string }>).map((r) => r.text).join("");
    if ("text" in o) return String(o.text);
    if ("hyperlink" in o) return String(o.hyperlink);
    return "";
  }
  return String(v).trim();
}

async function readXlsx(buf: Buffer): Promise<ReadResult> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  const tables: string[][][] = [];
  const lines: string[] = [];
  wb.eachSheet((ws) => {
    const sheet: string[][] = [];
    lines.push(`[Hoja ${ws.name}]`);
    ws.eachRow({ includeEmpty: false }, (row) => {
      const cells: string[] = [];
      row.eachCell({ includeEmpty: false }, (cell) => {
        const t = cellText(cell.value);
        if (t && cells[cells.length - 1] !== t) cells.push(t); // celdas combinadas repiten valor
      });
      if (cells.length) {
        sheet.push(cells);
        lines.push(cells.join(" | "));
      }
    });
    tables.push(sheet);
  });
  return { kind: "xlsx", text: lines.join("\n"), tables };
}

function readCsv(buf: Buffer): ReadResult {
  const text = buf.toString("utf8");
  const sep = (text.match(/;/g)?.length ?? 0) > (text.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows = text.split(/\r?\n/).filter(Boolean).map((l) => l.split(sep).map((c) => c.replace(/^"|"$/g, "").trim()));
  return { kind: "csv", text: rows.map((r) => r.join(" | ")).join("\n"), tables: [rows] };
}

function tidy(s: string): string {
  return s
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, "  ")
    .trim();
}
