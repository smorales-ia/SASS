import * as React from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"

type BotonAccionProps = React.ComponentProps<typeof Button> & {
  pendiente: boolean
  /** Texto en gerundio mientras la acción está pendiente, por ejemplo "Enviando…". */
  textoPendiente: string
}

export function BotonAccion({ pendiente, textoPendiente, disabled, children, ...props }: BotonAccionProps) {
  return (
    <Button disabled={pendiente || disabled} aria-busy={pendiente || undefined} {...props}>
      {pendiente ? (
        <>
          <Loader2 className="animate-spin" aria-hidden="true" />
          {textoPendiente}
        </>
      ) : (
        children
      )}
    </Button>
  )
}
