/**
 * Modelo de documento intermedio (bloques) y sus conversiones a Markdown,
 * HTML y desde Markdown/HTML. Las conversiones a Word y PDF están en docx.ts y pdf.ts.
 */
import type { DocBlock, InlineRun } from "../types";

// ───────────── Markdown → bloques ─────────────

export function parseInline(text: string): InlineRun[] {
  const runs: InlineRun[] = [];
  const re = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index) });
    const t = m[0];
    if (t.startsWith("***")) runs.push({ text: t.slice(3, -3), bold: true, italic: true });
    else if (t.startsWith("**") || t.startsWith("__")) runs.push({ text: t.slice(2, -2), bold: true });
    else runs.push({ text: t.slice(1, -1), italic: true });
    last = m.index + t.length;
  }
  if (last < text.length) runs.push({ text: text.slice(last) });
  return runs.length ? runs : [{ text }];
}

export function markdownToBlocks(md: string): DocBlock[] {
  const lines = md.replace(/\r/g, "").split("\n");
  const blocks: DocBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) {
      blocks.push({ type: "paragraph", runs: parseInline(para.join(" ").trim()) });
      para = [];
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (!t) {
      flush();
      continue;
    }
    const h = t.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      flush();
      blocks.push({ type: "heading", level: Math.min(3, h[1].length) as 1 | 2 | 3, text: h[2].replace(/\*\*/g, "").trim() });
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(t)) {
      flush();
      continue;
    }
    if (t.startsWith(">")) {
      flush();
      blocks.push({ type: "notice", text: t.replace(/^>\s?/, "").replace(/\*\*/g, "") });
      continue;
    }
    if (/^\|.*\|$/.test(t)) {
      flush();
      const rows: string[][] = [];
      let j = i;
      while (j < lines.length && /^\|.*\|$/.test(lines[j].trim())) {
        const cells = lines[j].trim().slice(1, -1).split("|").map((c) => c.trim().replace(/\*\*/g, ""));
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        j++;
      }
      i = j - 1;
      const [header, ...body] = rows;
      blocks.push({ type: "table", header, rows: body });
      continue;
    }
    const li = t.match(/^([-*•]|\d+[.)])\s+(.*)$/);
    if (li) {
      flush();
      const ordered = /\d/.test(li[1]);
      const items: string[] = [li[2]];
      let j = i + 1;
      while (j < lines.length) {
        const n = lines[j].trim().match(/^([-*•]|\d+[.)])\s+(.*)$/);
        if (!n || /\d/.test(n[1]) !== ordered) break;
        items.push(n[2]);
        j++;
      }
      i = j - 1;
      blocks.push({ type: "list", ordered, items: items.map((x) => x.replace(/\*\*/g, "")) });
      continue;
    }
    para.push(t);
  }
  flush();
  return blocks;
}

// ───────────── bloques → Markdown / HTML / texto ─────────────

function runsToMd(runs: InlineRun[]): string {
  return runs.map((r) => (r.bold && r.italic ? `***${r.text}***` : r.bold ? `**${r.text}**` : r.italic ? `*${r.text}*` : r.text)).join("");
}

export function blocksToMarkdown(blocks: DocBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "heading":
        out.push(`${"#".repeat(b.level)} ${b.text}`);
        break;
      case "paragraph":
        out.push(runsToMd(b.runs));
        break;
      case "list":
        out.push(b.items.map((x, i) => (b.ordered ? `${i + 1}. ${x}` : `- ${x}`)).join("\n"));
        break;
      case "table": {
        const cols = Math.max(b.header?.length ?? 0, ...b.rows.map((r) => r.length));
        const header = b.header ?? Array(cols).fill("");
        const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
        out.push([`| ${header.map(esc).join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`, ...b.rows.map((r) => `| ${r.map(esc).join(" | ")} |`)].join("\n"));
        break;
      }
      case "notice":
        out.push(`> ${b.text}`);
        break;
      case "pagebreak":
        out.push("---");
        break;
    }
  }
  return out.join("\n\n") + "\n";
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function runsToHtml(runs: InlineRun[]): string {
  return runs
    .map((r) => {
      let t = escapeHtml(r.text);
      if (r.bold) t = `<strong>${t}</strong>`;
      if (r.italic) t = `<em>${t}</em>`;
      if (r.underline) t = `<u>${t}</u>`;
      return t;
    })
    .join("");
}

export function blocksToHtml(blocks: DocBlock[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return `<h${b.level}>${escapeHtml(b.text)}</h${b.level}>`;
        case "paragraph":
          return `<p${b.align && b.align !== "left" ? ` style="text-align:${b.align}"` : ""}>${runsToHtml(b.runs)}</p>`;
        case "list": {
          const tag = b.ordered ? "ol" : "ul";
          return `<${tag}>${b.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</${tag}>`;
        }
        case "table":
          return `<table>${b.header ? `<thead><tr>${b.header.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>` : ""}<tbody>${b.rows
            .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`;
        case "notice":
          return `<aside class="notice">${escapeHtml(b.text)}</aside>`;
        case "pagebreak":
          return `<hr class="pagebreak"/>`;
      }
    })
    .join("\n");
}

export function blocksToText(blocks: DocBlock[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "heading":
          return b.text.toUpperCase();
        case "paragraph":
          return b.runs.map((r) => r.text).join("");
        case "list":
          return b.items.map((i) => `- ${i}`).join("\n");
        case "table":
          return [b.header, ...b.rows].filter(Boolean).map((r) => r!.join(" | ")).join("\n");
        case "notice":
          return b.text;
        default:
          return "";
      }
    })
    .join("\n\n");
}

// ───────────── HTML simple (salida de mammoth) → bloques ─────────────

function decode(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function htmlInline(html: string): InlineRun[] {
  const runs: InlineRun[] = [];
  const re = /<(strong|b|em|i|u)>([\s\S]*?)<\/\1>/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m.index > last) runs.push({ text: decode(html.slice(last, m.index)) });
    const tag = m[1].toLowerCase();
    const inner = htmlInline(m[2]);
    for (const r of inner) runs.push({ ...r, bold: r.bold || tag === "strong" || tag === "b", italic: r.italic || tag === "em" || tag === "i", underline: r.underline || tag === "u" });
    last = m.index + m[0].length;
  }
  if (last < html.length) runs.push({ text: decode(html.slice(last)) });
  return runs.filter((r) => r.text);
}

export function htmlToBlocks(html: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  const re = /<(h[1-6]|p|ul|ol|table)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase();
    const inner = m[2];
    if (tag.startsWith("h")) blocks.push({ type: "heading", level: Math.min(3, Number(tag[1])) as 1 | 2 | 3, text: decode(inner).trim() });
    else if (tag === "p") {
      const runs = htmlInline(inner);
      if (runs.length) blocks.push({ type: "paragraph", runs, align: "justify" });
    } else if (tag === "ul" || tag === "ol") {
      const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => decode(x[1]).trim());
      blocks.push({ type: "list", ordered: tag === "ol", items });
    } else if (tag === "table") {
      const rows = [...inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => [...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => decode(c[1]).trim()));
      blocks.push({ type: "table", rows });
    }
  }
  return blocks;
}
