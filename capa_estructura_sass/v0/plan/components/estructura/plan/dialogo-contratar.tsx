"use client"

import { useState } from "react"
import Link from "next/link"
import { Building2, Loader2, Lock, Mail } from "lucide-react"

import type { Plan } from "@/lib/tipos-estructura"
import { formatoCLP, formatoNumero } from "@/lib/formato"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MensajeError } from "@/components/estructura/comun/alerta"
import { BotonAccion } from "@/components/estructura/comun/boton-accion"
import { useAccion } from "@/components/estructura/comun/use-accion"

export type ResultadoContratar = { tipo: "redirigir"; url: string } | { tipo: "instrucciones"; texto: string }

export interface DialogoContratarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productName: string
  plan: Plan | null
  /** false cuando faltan datos de facturación de la empresa. */
  perfilCompleto: boolean
  /** Ruta de la sección Empresa de Configuración. */
  empresaHref: string
  onContratar: (plan: Plan) => Promise<ResultadoContratar>
}

export function DialogoContratar({
  open,
  onOpenChange,
  productName,
  plan,
  perfilCompleto,
  empresaHref,
  onContratar,
}: DialogoContratarProps) {
  const [resultado, setResultado] = useState<ResultadoContratar | null>(null)
  const contratar = useAccion(onContratar)
  const bloqueado = contratar.pendiente || resultado?.tipo === "redirigir"

  function cambiarApertura(abierto: boolean) {
    if (!abierto && bloqueado) return
    if (!abierto) {
      setResultado(null)
      contratar.limpiarError()
    }
    onOpenChange(abierto)
  }

  async function continuar() {
    if (!plan) return
    const r = await contratar.ejecutar(plan)
    if (!r.ok) return
    setResultado(r.valor)
    if (r.valor.tipo === "redirigir") window.location.assign(r.valor.url)
  }

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent cerrable={!bloqueado}>
        {plan && !perfilCompleto && (
          <>
            <DialogHeader>
              <DialogTitle>Contratar {plan.nombre}</DialogTitle>
              <DialogDescription>Completa los datos de facturación de tu empresa para contratar.</DialogDescription>
            </DialogHeader>
            <p className="flex gap-3 rounded-md bg-muted p-4 text-sm leading-relaxed">
              <Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              Necesitamos la razón social, el RUT, el giro, la dirección y el correo de facturación para emitir tus
              facturas.
            </p>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cerrar</Button>
              </DialogClose>
              <Button asChild>
                <Link href={empresaHref}>Completar datos de la empresa</Link>
              </Button>
            </DialogFooter>
          </>
        )}

        {plan && perfilCompleto && resultado?.tipo === "instrucciones" && (
          <>
            <DialogHeader>
              <DialogTitle>Instrucciones de pago</DialogTitle>
              <DialogDescription>Sigue estos pasos para pagar el plan {plan.nombre}.</DialogDescription>
            </DialogHeader>
            <div className="rounded-md border border-border bg-muted p-4 text-sm leading-relaxed break-words whitespace-pre-line">
              {resultado.texto}
            </div>
            <p className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
              <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Te avisaremos por correo cuando registremos tu pago.
            </p>
            <DialogFooter>
              <DialogClose asChild>
                <Button>Entendido</Button>
              </DialogClose>
            </DialogFooter>
          </>
        )}

        {plan && perfilCompleto && resultado?.tipo === "redirigir" && (
          <>
            <DialogHeader>
              <DialogTitle>Continuar al pago</DialogTitle>
              <DialogDescription className="sr-only">Redirección a la página de pago.</DialogDescription>
            </DialogHeader>
            <p role="status" className="flex items-center gap-3 rounded-md bg-muted p-4 text-sm">
              <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
              Te estamos llevando a la página de pago…
            </p>
          </>
        )}

        {plan && perfilCompleto && !resultado && (
          <>
            <DialogHeader>
              <DialogTitle>Contratar {plan.nombre}</DialogTitle>
              <DialogDescription>Revisa el resumen antes de continuar.</DialogDescription>
            </DialogHeader>
            <dl className="flex flex-col divide-y divide-border rounded-md border border-border text-sm">
              <div className="flex justify-between gap-4 p-3">
                <dt className="text-muted-foreground">Plan</dt>
                <dd className="text-right font-medium">
                  {plan.nombre} de {productName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 p-3">
                <dt className="text-muted-foreground">Incluye</dt>
                <dd className="text-right">
                  {formatoNumero(plan.limites.trabajosMes)} trabajos al mes, hasta{" "}
                  {formatoNumero(plan.limites.miembros)} personas
                </dd>
              </div>
              <div className="flex justify-between gap-4 p-3">
                <dt className="text-muted-foreground">Monto mensual</dt>
                <dd className="text-right font-semibold tabular-nums">{formatoCLP(plan.precioMensual)}</dd>
              </div>
            </dl>
            <p className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
              <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Pagarás en la página segura de nuestro procesador de pagos, con tarjeta o con tu cuenta en el procesador.
              No guardamos datos de tu tarjeta.
            </p>
            <MensajeError mensaje={contratar.error} />
            <DialogFooter>
              <Button variant="outline" onClick={() => cambiarApertura(false)} disabled={contratar.pendiente}>
                Cancelar
              </Button>
              <BotonAccion pendiente={contratar.pendiente} textoPendiente="Preparando el pago…" onClick={continuar}>
                Continuar al pago
              </BotonAccion>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
