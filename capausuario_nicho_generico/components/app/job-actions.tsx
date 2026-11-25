"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DownloadIcon, EllipsisVerticalIcon, EyeIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { api, type JobSummary } from "@capabase/core/client";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isDownloadFormat, jobActionLabel, jobHref, statusGroup } from "@/lib/jobs";

interface JobActionsProps {
  job: Pick<JobSummary, "id" | "name" | "status">;
  onDeleted: () => void;
  showRegenerate?: boolean;
}

/** Menú de acciones de un documento (tarjetas del inicio y filas del historial) */
export function JobActions({ job, onDeleted, showRegenerate = false }: JobActionsProps) {
  const router = useRouter();
  const { org, canEdit } = useSession();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const group = statusGroup(job.status);
  const format = isDownloadFormat(org.settings.defaultFormat) ? org.settings.defaultFormat : "docx";

  const regenerate = async () => {
    try {
      await api.regenerate(job.id);
      router.push(`/trabajos/${job.id}/proceso`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const remove = async () => {
    try {
      await api.deleteJob(job.id);
      toast.success("Documento eliminado");
      onDeleted();
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Acciones para ${job.name}`} onClick={(e) => e.stopPropagation()}>
            <EllipsisVerticalIcon aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={jobHref(job)}>
              <EyeIcon aria-hidden />
              {jobActionLabel(job.status)}
            </Link>
          </DropdownMenuItem>
          {group === "listo" && (
            <DropdownMenuItem asChild>
              <a href={api.outputUrl(job.id, "latest", format)} download>
                <DownloadIcon aria-hidden />
                Descargar
              </a>
            </DropdownMenuItem>
          )}
          {showRegenerate && canEdit && (group === "listo" || group === "error") && (
            <DropdownMenuItem onSelect={() => void regenerate()}>
              <RefreshCwIcon aria-hidden />
              Regenerar
            </DropdownMenuItem>
          )}
          {canEdit && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
                <Trash2Icon aria-hidden />
                Eliminar
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="¿Eliminar este documento?"
        description={
          <>
            Se eliminarán «{job.name}», sus archivos fuente y todas sus versiones. Esta acción no se puede deshacer.
          </>
        }
        confirmLabel="Eliminar"
        busyLabel="Eliminando…"
        destructive
        onConfirm={remove}
      />
    </>
  );
}
