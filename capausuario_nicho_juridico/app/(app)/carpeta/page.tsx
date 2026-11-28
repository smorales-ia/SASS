"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@capabase/core/client";
import { ChevronRight, File, FileSpreadsheet, FileText, Folder, FolderOpen, Home, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { formatBytes, formatDateTime } from "@/lib/format";
import { useResource } from "@/lib/use-resource";

const LEVELS = ["Mutuaria", "Proyecto", "Operaciones individuales", "Comprador"];

export default function CarpetaPage() {
  useTrail([{ label: "Mi carpeta" }]);
  return (
    <Suspense fallback={<LoadingState label="Abriendo tu carpeta…" />}>
      <Explorer />
    </Suspense>
  );
}

function fileIcon(name: string) {
  if (/\.(xlsx?|csv)$/i.test(name)) return FileSpreadsheet;
  if (/\.(docx?|pdf|txt|md)$/i.test(name)) return FileText;
  return File;
}

function Explorer() {
  const params = useSearchParams();
  const path = (params.get("ruta") ?? "").replace(/^\/+|\/+$/g, "");
  const listing = useResource(() => api.browseFolder(path), [path]);
  const segments = path ? path.split("/") : [];
  const nextLevel = LEVELS[segments.length];
  const entries = [...(listing.data?.entries ?? [])].sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, "es") : a.kind === "folder" ? -1 : 1));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mi carpeta"
        description="La carpeta de tu estudio, con la estructura de siempre: mutuaria, proyecto, operaciones individuales y comprador. Aquí quedan los insumos y las escrituras generadas."
      />

      <nav aria-label="Ubicación en la carpeta" className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-sm">
        <Link href="/carpeta" className="inline-flex items-center gap-1 rounded px-1.5 py-1 font-medium text-primary hover:bg-muted">
          <Home className="size-3.5" aria-hidden /> Mi carpeta
        </Link>
        {segments.map((s, i) => {
          const href = `/carpeta?ruta=${encodeURIComponent(segments.slice(0, i + 1).join("/"))}`;
          const last = i === segments.length - 1;
          return (
            <span key={i} className="inline-flex items-center gap-1">
              <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
              {last ? (
                <span className="rounded px-1.5 py-1 font-semibold text-primary" aria-current="page">
                  {s}
                </span>
              ) : (
                <Link href={href} className="rounded px-1.5 py-1 hover:bg-muted">
                  {s}
                </Link>
              )}
              <span className="sr-only">({LEVELS[i] ?? "carpeta"})</span>
            </span>
          );
        })}
      </nav>

      {listing.error ? (
        <ErrorState title="No pudimos abrir esta carpeta" error={listing.error} onRetry={() => void listing.reload()} />
      ) : listing.loading && !listing.data ? (
        <LoadingState label="Leyendo el contenido de la carpeta…" />
      ) : !entries.length ? (
        <EmptyState
          icon={FolderOpen}
          title={path ? "Esta carpeta está vacía" : "Tu carpeta todavía está vacía"}
          description={path ? undefined : "Al crear una operación se arma aquí la carpeta del comprador. Los archivos que subas y las escrituras generadas quedan en ella."}
        />
      ) : (
        <Card className="py-0">
          {nextLevel ? (
            <p className="border-b px-4 py-2 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{nextLevel === "Comprador" ? "Compradores" : nextLevel === "Operaciones individuales" ? "Carpetas" : `${nextLevel}s`}</p>
          ) : null}
          <ul className="divide-y">
            {entries.map((e) => {
              if (e.kind === "folder") {
                return (
                  <li key={e.path}>
                    <Link href={`/carpeta?ruta=${encodeURIComponent(e.path)}`} className="flex items-center gap-3 px-4 py-3 text-sm outline-none hover:bg-muted/60 focus-visible:bg-muted">
                      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-primary">
                        <Folder className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold text-primary">{e.name}</span>
                      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                );
              }
              const Icon = fileIcon(e.name);
              return (
                <li key={e.path} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{e.name}</span>
                  <span className="hidden text-xs text-muted-foreground sm:inline">{formatDateTime(e.modifiedAt)}</span>
                  <span className="w-16 text-right text-xs text-muted-foreground tabular-nums">{formatBytes(e.size)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Alert>
        <Info aria-hidden />
        <AlertDescription>Esta vista es de solo lectura. Para descargar una escritura o un insumo, ábrelo desde su operación.</AlertDescription>
      </Alert>
    </div>
  );
}
