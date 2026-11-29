"use client";

import Link from "next/link";
import type { JobSummary } from "@capabase/core/client";
import { JobActions } from "@/components/app/job-actions";
import { StatusBadge } from "@/components/app/status-badge";
import { TemplateIcon } from "@/components/app/template-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { dateTime, plural, relativeTime } from "@/lib/format";
import { jobActionLabel, jobHref } from "@/lib/jobs";

interface JobRowProps {
  job: JobSummary;
  icon?: string;
  onDeleted: () => void;
  showRegenerate?: boolean;
}

/** Fila de un documento: ícono, nombre, estado, plantilla y acciones (inicio e historial) */
export function JobRow({ job, icon, onDeleted, showRegenerate }: JobRowProps) {
  return (
    <Card className="py-0 shadow-none transition-colors hover:bg-muted/30">
      <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
            <TemplateIcon name={icon} className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-pretty">
                <Link href={jobHref(job)} className="rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                  {job.name}
                </Link>
              </h3>
              <StatusBadge status={job.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground text-pretty">{job.templateName}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {plural(job.filesCount, "archivo fuente", "archivos fuente")} · Actualizado <time dateTime={job.updatedAt} title={dateTime(job.updatedAt)}>{relativeTime(job.updatedAt)}</time>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <Button asChild size="sm">
            <Link href={jobHref(job)}>{jobActionLabel(job.status)}</Link>
          </Button>
          <JobActions job={job} onDeleted={onDeleted} showRegenerate={showRegenerate} />
        </div>
      </CardContent>
    </Card>
  );
}
