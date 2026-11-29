"use client";

import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote, PageHeader } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { TemplateGrid } from "@/components/app/template-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { usePack } from "@/lib/use-pack";

export default function TemplatesPage() {
  const router = useRouter();
  const { canEdit } = useSession();
  const { pack, error, reload } = usePack();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-7 px-4 py-8 md:px-6 md:py-10">
      <PageHeader
        title="Plantillas"
        description={
          <>
            Elige qué quieres obtener a partir de tus archivos. En un par de pasos tendrás un borrador listo para revisar.
            {!canEdit && " Tu rol permite ver las plantillas, pero no crear documentos."}
          </>
        }
      />

      {error ? (
        <ErrorState title="No pudimos cargar las plantillas" description={error} onRetry={reload} />
      ) : !pack ? (
        <div className="flex flex-col gap-4">
          <LoadingNote>Cargando las plantillas…</LoadingNote>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        </div>
      ) : (
        <TemplateGrid templates={pack.templates} mode="browse" onChoose={canEdit ? (id) => router.push(`/nuevo?plantilla=${encodeURIComponent(id)}`) : undefined} />
      )}
    </div>
  );
}
