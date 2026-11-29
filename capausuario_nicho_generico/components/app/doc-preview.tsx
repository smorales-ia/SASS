import type { DocBlock, InlineRun } from "@capabase/core/client";
import { InfoIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const DRAFT_NOTICE = "Este es un borrador generado automáticamente. Revísalo antes de usarlo o compartirlo.";

function Runs({ runs }: { runs: InlineRun[] }) {
  return (
    <>
      {runs.map((r, i) => {
        let node: React.ReactNode = r.text;
        if (r.bold) node = <strong>{node}</strong>;
        if (r.italic) node = <em>{node}</em>;
        if (r.underline) node = <u>{node}</u>;
        return <span key={i}>{node}</span>;
      })}
    </>
  );
}

const ALIGN = { left: "text-left", center: "text-center", right: "text-right", justify: "text-justify" } as const;

/** Renderiza los bloques del documento generado como una hoja con tipografía serif */
export function DocPreview({ blocks, hideNotice }: { blocks: DocBlock[]; hideNotice?: string }) {
  return (
    <div className="font-serif text-[15px] leading-relaxed text-foreground/90">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "heading": {
            if (b.level === 1) return <h2 key={i} className="mt-2 mb-4 text-2xl font-semibold text-foreground">{b.text}</h2>;
            if (b.level === 2) return <h3 key={i} className="mt-6 mb-2 font-sans text-xs font-semibold tracking-wide text-primary uppercase">{b.text}</h3>;
            return <h4 key={i} className="mt-4 mb-2 text-base font-semibold text-foreground">{b.text}</h4>;
          }
          case "paragraph":
            return (
              <p key={i} className={cn("mb-3", b.align && ALIGN[b.align])}>
                <Runs runs={b.runs} />
              </p>
            );
          case "list": {
            const items = b.items.map((it, j) => <li key={j}>{it}</li>);
            return b.ordered ? (
              <ol key={i} className="mb-3 list-decimal space-y-1 pl-6">
                {items}
              </ol>
            ) : (
              <ul key={i} className="mb-3 list-disc space-y-1 pl-6">
                {items}
              </ul>
            );
          }
          case "table":
            return (
              <div key={i} className="mb-4 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  {b.header && (
                    <thead>
                      <tr>
                        {b.header.map((h, j) => (
                          <th key={j} scope="col" className="border border-primary/25 bg-accent px-2 py-1.5 text-left font-semibold text-accent-foreground">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {b.rows.map((row, j) => (
                      <tr key={j}>
                        {row.map((c, k) => (
                          <td key={k} className="border border-primary/25 px-2 py-1.5 align-top">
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
            if (hideNotice && b.text === hideNotice) return null;
            return (
              <div key={i} className="mb-4 flex items-start gap-2 rounded-md border border-warning/30 bg-warning-surface px-3 py-2 font-sans text-sm text-warning-foreground">
                <InfoIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                <span>{b.text}</span>
              </div>
            );
          case "pagebreak":
            return <div key={i} className="-mx-6 my-8 border-t-8 border-muted md:-mx-12" role="separator" aria-label="Salto de página" />;
          default:
            return null;
        }
      })}
    </div>
  );
}
