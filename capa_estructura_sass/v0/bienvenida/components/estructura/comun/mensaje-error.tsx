import { AlertCircle } from "lucide-react"

import { cn } from "@/lib/utils"

export function MensajeError({ mensaje, id, className }: { mensaje: string | null | undefined; id?: string; className?: string }) {
  if (!mensaje) return null
  return (
    <div
      id={id}
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="leading-relaxed text-pretty">{mensaje}</p>
    </div>
  )
}
