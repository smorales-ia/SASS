import type { DocBlock } from "../types";

/** Caracteres fuera de WinAnsi (fuentes estándar de PDF) se reemplazan por equivalentes */
function safe(s: string): string {
  return s
    .replace(/☐/g, "[ ]")
    .replace(/☑|✓|✔/g, "[x]")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/→/g, "->")
    .replace(/[^\u0000-ÿ€–—…•]/g, "");
}

/** Bloques → PDF (carta, márgenes de documento formal) */
export async function blocksToPdf(blocks: DocBlock[], opts: { title?: string; serif?: boolean } = {}): Promise<Buffer> {
  const PDFDocument = (await import("pdfkit")).default;
  const doc = new PDFDocument({ size: "LETTER", margins: { top: 72, bottom: 72, left: 85, right: 72 }, info: { Title: opts.title ?? "Documento", Creator: "Generador de documentos" } });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  const regular = opts.serif ? "Times-Roman" : "Helvetica";
  const bold = opts.serif ? "Times-Bold" : "Helvetica-Bold";
  const italic = opts.serif ? "Times-Italic" : "Helvetica-Oblique";
  const boldItalic = opts.serif ? "Times-BoldItalic" : "Helvetica-BoldOblique";
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  for (const b of blocks) {
    switch (b.type) {
      case "heading": {
        const size = b.level === 1 ? 16 : b.level === 2 ? 13 : 11.5;
        doc.moveDown(b.level === 1 ? 0.2 : 0.6).font(bold).fontSize(size).fillColor("#0B2447").text(safe(b.text), { width });
        doc.moveDown(0.3).fillColor("#1F2937");
        break;
      }
      case "paragraph": {
        doc.fontSize(10.5).fillColor("#1F2937");
        b.runs.forEach((r, i) => {
          const f = r.bold && r.italic ? boldItalic : r.bold ? bold : r.italic ? italic : regular;
          doc.font(f).text(safe(r.text), { width, align: b.align === "center" ? "center" : b.align === "right" ? "right" : "justify", continued: i < b.runs.length - 1, underline: !!r.underline, lineGap: 2 });
        });
        doc.moveDown(0.6);
        break;
      }
      case "list":
        doc.font(regular).fontSize(10.5).fillColor("#1F2937");
        b.items.forEach((item, i) => doc.text(`${b.ordered ? `${i + 1}.` : "•"} ${safe(item)}`, { width: width - 14, indent: 0, lineGap: 2, align: "left" }));
        doc.moveDown(0.6);
        break;
      case "table": {
        const all = [...(b.header ? [b.header] : []), ...b.rows];
        if (!all.length) break;
        const cols = Math.max(...all.map((r) => r.length));
        const colW = width / cols;
        doc.fontSize(9);
        for (let ri = 0; ri < all.length; ri++) {
          const row = all[ri];
          const isHeader = ri === 0 && !!b.header;
          doc.font(isHeader ? bold : regular);
          const h = Math.max(...Array.from({ length: cols }, (_, ci) => doc.heightOfString(safe(row[ci] ?? ""), { width: colW - 8 }))) + 8;
          if (doc.y + h > doc.page.height - doc.page.margins.bottom) doc.addPage();
          const y = doc.y;
          for (let ci = 0; ci < cols; ci++) {
            const x = doc.page.margins.left + ci * colW;
            if (isHeader) doc.rect(x, y, colW, h).fill("#E8F0FF");
            doc.rect(x, y, colW, h).lineWidth(0.5).stroke("#CBD5E1");
            doc.fillColor("#1F2937").text(safe(row[ci] ?? ""), x + 4, y + 4, { width: colW - 8 });
          }
          doc.x = doc.page.margins.left;
          doc.y = y + h;
        }
        doc.moveDown(0.8);
        break;
      }
      case "notice":
        doc.font(italic).fontSize(9.5).fillColor("#6B7280").text(safe(b.text), { width });
        doc.moveDown(0.6).fillColor("#1F2937");
        break;
      case "pagebreak":
        doc.addPage();
        break;
    }
  }
  doc.end();
  return done;
}
