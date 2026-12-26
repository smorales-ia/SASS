import type { DocBlock } from "@capabase/core/client";
import { cn } from "@/lib/utils";

const WORDS_PER_PAGE = 450;

function blockWords(b: DocBlock): number {
  switch (b.type) {
    case "heading":
    case "notice":
      return b.text.split(/\s+/).length + 8;
    case "paragraph":
      return b.runs.map((r) => r.text).join("").split(/\s+/).length;
    case "list":
      return b.items.join(" ").split(/\s+/).length;
    case "table":
      return [...(b.header ?? []), ...b.rows.flat()].join(" ").split(/\s+/).length + 10;
    default:
      return 0;
  }
}

/** Reparte los bloques en hojas (por saltos de página o por extensión aproximada) */
export function paginate(blocks: DocBlock[]): DocBlock[][] {
  const pages: DocBlock[][] = [[]];
  let words = 0;
  for (const b of blocks) {
    if (b.type === "pagebreak") {
      if (pages[pages.length - 1].length) pages.push([]);
      words = 0;
      continue;
    }
    const w = blockWords(b);
    if (words > 0 && words + w > WORDS_PER_PAGE && pages[pages.length - 1].length) {
      pages.push([]);
      words = 0;
    }
    pages[pages.length - 1].push(b);
    words += w;
  }
  return pages.filter((p) => p.length);
}

function Block({ b }: { b: DocBlock }) {
  switch (b.type) {
    case "heading": {
      const cls = b.level === 1 ? "text-center text-base font-bold uppercase tracking-wide" : b.level === 2 ? "text-[0.95rem] font-bold" : "text-sm font-bold";
      const Tag = (b.level === 1 ? "h2" : b.level === 2 ? "h3" : "h4") as "h2" | "h3" | "h4";
      return <Tag className={cn("font-serif", cls)}>{b.text}</Tag>;
    }
    case "paragraph": {
      const text = b.runs.map((r) => r.text).join("");
      // Títulos de la carátula: líneas breves todas en negrita se centran
      const isTitle = !b.align && text.length < 90 && b.runs.length > 0 && b.runs.every((r) => r.bold || !r.text.trim());
      const align = b.align ?? (isTitle ? "center" : "justify");
      return (
        <p className={cn(align === "center" ? "text-center" : align === "right" ? "text-right" : align === "left" ? "text-left" : "text-justify hyphens-auto")} lang="es">
          {b.runs.map((r, i) => (
            <span key={i} className={cn(r.bold && "font-bold", r.italic && "italic", r.underline && "underline")}>
              {r.text}
            </span>
          ))}
        </p>
      );
    }
    case "list": {
      const L = b.ordered ? "ol" : "ul";
      return (
        <L className={cn("space-y-1 pl-6", b.ordered ? "list-decimal" : "list-disc")}>
          {b.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </L>
      );
    }
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[0.8rem]">
            {b.header ? (
              <thead>
                <tr>
                  {b.header.map((h, i) => (
                    <th key={i} className="border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j} className="border border-neutral-400 px-2 py-1 align-top">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "notice":
      return <p className="rounded border border-amber-600/40 bg-amber-50 px-3 py-2 font-sans text-xs text-amber-900">{b.text}</p>;
    default:
      return null;
  }
}

/**
 * Vista previa del documento en hojas con tipografía serif. Con `marca` (#67 RF-80, «Borrador sin revisar»), cada hoja la
 * lleva arriba: un borrador no se confunde con el documento aprobado
 */
export function DocumentPreview({ blocks, label, marca }: { blocks: DocBlock[]; label: string; marca?: string }) {
  const pages = paginate(blocks);
  return (
    <div className="space-y-6" aria-label={label}>
      {pages.map((p, i) => (
        <article
          key={i}
          className="mx-auto w-full max-w-[52rem] rounded-sm bg-paper px-5 py-8 font-serif text-[0.9rem] leading-[1.75] text-paper-foreground shadow-[0_1px_3px_rgba(0,0,0,0.12),0_8px_24px_-12px_rgba(0,0,0,0.25)] ring-1 ring-black/5 sm:px-12 sm:py-12"
          aria-label={`Página ${i + 1} de ${pages.length}`}
        >
          {marca ? <p className="mb-6 rounded border border-warning/40 bg-warning-soft px-3 py-2 text-center font-sans text-xs font-semibold tracking-wide text-warning uppercase">{marca}</p> : null}
          <div className="space-y-3">
            {p.map((b, j) => (
              <Block key={j} b={b} />
            ))}
          </div>
          <p className="mt-8 border-t border-neutral-200 pt-2 text-center font-sans text-[0.7rem] text-neutral-500">
            Página {i + 1} de {pages.length}
          </p>
        </article>
      ))}
    </div>
  );
}
