import type { DocBlock } from "../types";

/** Bloques → Word (.docx) */
export async function blocksToDocx(blocks: DocBlock[], opts: { title?: string; serif?: boolean } = {}): Promise<Buffer> {
  const d = await import("docx");
  const font = opts.serif ? "Times New Roman" : "Calibri";
  const children: Array<InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>> = [];
  const HL = { 1: d.HeadingLevel.HEADING_1, 2: d.HeadingLevel.HEADING_2, 3: d.HeadingLevel.HEADING_3 } as const;
  const AL = { left: d.AlignmentType.LEFT, center: d.AlignmentType.CENTER, right: d.AlignmentType.RIGHT, justify: d.AlignmentType.JUSTIFIED } as const;

  for (const b of blocks) {
    switch (b.type) {
      case "heading":
        children.push(new d.Paragraph({ heading: HL[b.level], children: [new d.TextRun({ text: b.text, bold: true, font })], spacing: { before: 240, after: 120 } }));
        break;
      case "paragraph":
        children.push(
          new d.Paragraph({
            alignment: AL[b.align ?? "justify"],
            spacing: { after: 160, line: 300 },
            children: b.runs.map((r) => new d.TextRun({ text: r.text, bold: r.bold, italics: r.italic, underline: r.underline ? {} : undefined, font })),
          }),
        );
        break;
      case "list":
        b.items.forEach((item, i) =>
          children.push(
            b.ordered
              ? new d.Paragraph({ children: [new d.TextRun({ text: `${i + 1}. ${item}`, font })], indent: { left: 360 }, spacing: { after: 80 } })
              : new d.Paragraph({ children: [new d.TextRun({ text: item, font })], bullet: { level: 0 }, spacing: { after: 80 } }),
          ),
        );
        break;
      case "table": {
        const all = [...(b.header ? [b.header] : []), ...b.rows];
        if (!all.length) break;
        const cols = Math.max(...all.map((r) => r.length));
        children.push(
          new d.Table({
            width: { size: 100, type: d.WidthType.PERCENTAGE },
            rows: all.map(
              (r, ri) =>
                new d.TableRow({
                  tableHeader: ri === 0 && !!b.header,
                  children: Array.from({ length: cols }, (_, ci) =>
                    new d.TableCell({
                      children: [new d.Paragraph({ children: [new d.TextRun({ text: r[ci] ?? "", bold: ri === 0 && !!b.header, font, size: 20 })] })],
                      shading: ri === 0 && b.header ? { fill: "E8F0FF", type: d.ShadingType.CLEAR, color: "auto" } : undefined,
                    }),
                  ),
                }),
            ),
          }),
        );
        children.push(new d.Paragraph({ children: [] }));
        break;
      }
      case "notice":
        children.push(
          new d.Paragraph({
            children: [new d.TextRun({ text: b.text, italics: true, font, color: "6B7280" })],
            border: { left: { style: d.BorderStyle.SINGLE, size: 12, color: "E88C30", space: 8 } },
            spacing: { before: 120, after: 160 },
          }),
        );
        break;
      case "pagebreak":
        children.push(new d.Paragraph({ children: [new d.PageBreak()] }));
        break;
    }
  }
  const doc = new d.Document({
    title: opts.title,
    creator: "Generador de documentos",
    styles: { default: { document: { run: { font, size: 22 } } } },
    sections: [{ properties: { page: { margin: { top: 1418, bottom: 1418, left: 1701, right: 1418 } } }, children }],
  });
  return Buffer.from(await d.Packer.toBuffer(doc));
}

/**
 * Rellena una plantilla Word con etiquetas docxtemplater:
 *   {comprador.nombre}   {#tieneFiador}…{/tieneFiador}   {^tieneFiador}…{/tieneFiador}
 * Los datos ausentes quedan como "______" para completar a mano (nunca se inventan).
 */
export async function fillDocxTemplate(template: Buffer, data: Record<string, unknown>): Promise<Buffer> {
  const PizZip = (await import("pizzip")).default;
  const Docxtemplater = (await import("docxtemplater")).default;
  const zip = new PizZip(template);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: (part: { module?: string; value?: string }) => (part.module ? "" : "______"),
    parser: (tag: string) => ({
      get: (scope: unknown) => {
        if (tag === ".") return scope;
        return tag.split(".").reduce<unknown>((acc, k) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[k.trim()] : undefined), scope);
      },
    }),
  });
  doc.render(data);
  return doc.getZip().generate({ type: "nodebuffer", compression: "DEFLATE" }) as Buffer;
}

/** Word → bloques (para vista previa, PDF y Markdown de plantillas fijas) */
export async function docxToBlocks(buf: Buffer): Promise<DocBlock[]> {
  const mammoth = await import("mammoth");
  const { htmlToBlocks } = await import("./blocks");
  const res = await mammoth.convertToHtml({ buffer: buf });
  return htmlToBlocks(res.value);
}
