import { api, type GeneratedOutput, type Job } from "@capabase/core/client";
import { ArrowDownToLine } from "lucide-react";
import { Button } from "@/components/ui/button";

/** #66 RF-71: descargas Word y PDF de un informe (borrador o definitivo); las usan el detalle y el informe final */
export function InformeDownloads({ job, out }: { job: Job; out: GeneratedOutput }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline" className="h-11 sm:h-8">
        <a href={api.outputUrl(job.id, out.id, "docx")} download>
          <ArrowDownToLine data-icon="inline-start" aria-hidden /> Word
        </a>
      </Button>
      <Button asChild size="sm" variant="outline" className="h-11 sm:h-8">
        <a href={api.outputUrl(job.id, out.id, "pdf")} download>
          <ArrowDownToLine data-icon="inline-start" aria-hidden /> PDF
        </a>
      </Button>
    </div>
  );
}
