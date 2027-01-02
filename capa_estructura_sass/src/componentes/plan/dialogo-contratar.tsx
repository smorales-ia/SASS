"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, Loader2, Lock, Mail } from "lucide-react";

import type { InicioContratacion, Plan } from "@capabase/core/client";
import { BotonAccion, MensajeError } from "../../comun/piezas";
import { useAccion } from "../../comun/use-accion";
import { NOTA_IMPUESTOS_USD, formatoCLP, formatoNumero, formatoUSD, precioEnDolares } from "../../lib/formato";
import { Button } from "../../ui/button";
import { tienePrecio } from "./etiquetas";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog";

export interface DialogoContratarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productName: string;
  plan: Plan | null;
  /** `false` cuando faltan datos de facturación de la empresa. */
  perfilCompleto: boolean;
  /** `true` con el perfil internacional (Lemon Squeezy, RF-44): sin RUT ni giro, no se piden. */
  internacional?: boolean;
  /** Ruta de la sección Empresa de Configuración. */
  empresaHref: string;
  onContratar: (plan: Plan) => Promise<InicioContratacion>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
}

/**
 * IVA o total del plan como lo entrega el servidor (RF-57): la pantalla nunca lo calcula. Sin precio, «A convenir»;
 * con precio pero sin el dato, `______` (ADR-010).
 */
function montoDelServidor(plan: Plan, monto: string | undefined): string {
  if (!tienePrecio(plan.precioMensual)) return formatoCLP("");
  return monto && tienePrecio(monto) ? formatoCLP(monto) : "______";
}

/** Instrucciones del pago manual (con o sin diálogo propio). */
function VistaInstrucciones({ plan, texto }: { plan: Plan; texto: string }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Instrucciones de pago</DialogTitle>
        <DialogDescription>Sigue estos pasos para pagar el plan {plan.nombre}.</DialogDescription>
      </DialogHeader>
      <div className="rounded-md border border-border bg-muted p-4 text-sm leading-relaxed break-words whitespace-pre-line">
        {texto}
      </div>
      <p className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
        <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Te avisaremos por correo cuando registremos tu pago.
      </p>
      <DialogFooter>
        <DialogClose asChild>
          <Button className="h-10">Entendido</Button>
        </DialogClose>
      </DialogFooter>
    </>
  );
}

export interface DialogoInstruccionesProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: Plan | null;
  texto: string;
}

/**
 * Las instrucciones del pago manual en un diálogo propio. Las pantallas del paquete las muestran dentro de
 * DialogoContratar; se conserva como export público.
 */
export function DialogoInstrucciones({ open, onOpenChange, plan, texto }: DialogoInstruccionesProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{plan ? <VistaInstrucciones plan={plan} texto={texto} /> : null}</DialogContent>
    </Dialog>
  );
}

/**
 * Contratar un plan: resumen y «Continuar al pago», que lleva a la página de pago del proveedor o muestra las
 * instrucciones del pago manual. Un plan sin precio (RF-39) confirma antes con «Enviar pedido», porque el pedido avisa
 * a los operadores y no se deshace (ADR-010). Sin datos de facturación completos, pide completarlos primero.
 */
export function DialogoContratar({
  open,
  onOpenChange,
  productName,
  plan,
  perfilCompleto,
  internacional = false,
  empresaHref,
  onContratar,
  jobNounPlural = "trabajos",
}: DialogoContratarProps) {
  const unidad = jobNounPlural.trim() || "trabajos";
  const [resultado, setResultado] = React.useState<InicioContratacion | null>(null);
  const contratar = useAccion<Plan>(async (elegido) => {
    const inicio = await onContratar(elegido);
    setResultado(inicio);
    if (inicio.tipo === "redirigir") window.location.assign(inicio.url);
  });
  const bloqueado = contratar.pendiente || resultado?.tipo === "redirigir";
  const enUsd = plan ? precioEnDolares(plan) : false;
  // plan sin precio (RF-39): pago manual, se confirma el pedido a los operadores en vez de ir al procesador
  const pagoManual = plan ? !tienePrecio(plan.precioMensual) : false;

  function cambiarApertura(abierto: boolean) {
    if (!abierto && bloqueado) return;
    if (!abierto) {
      setResultado(null);
      contratar.setError(null);
    }
    onOpenChange(abierto);
  }

  return (
    <Dialog open={open} onOpenChange={cambiarApertura}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!bloqueado}>
        {plan && !perfilCompleto ? (
          <>
            <DialogHeader>
              <DialogTitle>Contratar {plan.nombre}</DialogTitle>
              <DialogDescription>Completa los datos de facturación de tu empresa para contratar.</DialogDescription>
            </DialogHeader>
            {/* el perfil internacional (RF-44) no pide RUT ni giro: el título y la descripción bastan */}
            {internacional ? null : (
              <p className="flex gap-3 rounded-md bg-muted p-4 text-sm leading-relaxed">
                <Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                Necesitamos la razón social, el RUT, el giro, la dirección y el correo de facturación para emitir tus facturas.
              </p>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" className="h-10">
                  Cerrar
                </Button>
              </DialogClose>
              <Button asChild className="h-10">
                <Link href={empresaHref}>Completar datos de la empresa</Link>
              </Button>
            </DialogFooter>
          </>
        ) : null}

        {plan && perfilCompleto && resultado?.tipo === "instrucciones" ? (
          <VistaInstrucciones plan={plan} texto={resultado.texto} />
        ) : null}

        {plan && perfilCompleto && resultado?.tipo === "redirigir" ? (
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
        ) : null}

        {plan && perfilCompleto && !resultado ? (
          <>
            <DialogHeader>
              <DialogTitle>Contratar {plan.nombre}</DialogTitle>
              <DialogDescription>
                {pagoManual ? "Revisa el resumen antes de enviar el pedido." : "Revisa el resumen antes de continuar."}
              </DialogDescription>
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
                  {formatoNumero(plan.limites.trabajosMes)} {unidad} al mes, hasta {formatoNumero(plan.limites.miembros)} personas
                </dd>
              </div>
              {pagoManual ? null : enUsd ? (
                // en dólares con Lemon Squeezy (RF-44 · respuesta P3): sin neto ni IVA chileno
                <div className="flex justify-between gap-4 p-3">
                  <dt className="text-muted-foreground">Precio</dt>
                  <dd className="text-right font-semibold tabular-nums">{formatoUSD(plan.precioUsd ?? "")} al mes</dd>
                </div>
              ) : (
                <>
                  <div className="flex justify-between gap-4 p-3">
                    <dt className="text-muted-foreground">Neto mensual</dt>
                    <dd className="text-right tabular-nums">{formatoCLP(plan.precioMensual)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 p-3">
                    <dt className="text-muted-foreground">IVA</dt>
                    <dd className="text-right tabular-nums">{montoDelServidor(plan, plan.precioIva)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 p-3">
                    <dt className="text-muted-foreground">Total mensual</dt>
                    <dd className="text-right font-semibold tabular-nums">{montoDelServidor(plan, plan.precioTotal)}</dd>
                  </div>
                </>
              )}
            </dl>
            {enUsd && !pagoManual ? <p className="text-sm text-muted-foreground">{NOTA_IMPUESTOS_USD}</p> : null}
            {pagoManual ? (
              <p className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Este plan no se paga en línea. Al enviar el pedido, un operador coordinará el pago contigo.
              </p>
            ) : (
              <p className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Pagarás en la página segura de nuestro procesador de pagos, con tarjeta o con tu cuenta en el procesador. No guardamos datos de tu tarjeta.
              </p>
            )}
            <MensajeError mensaje={contratar.error} />
            <DialogFooter>
              <Button variant="outline" className="h-10" onClick={() => cambiarApertura(false)} disabled={contratar.pendiente}>
                Cancelar
              </Button>
              <BotonAccion
                className="w-full sm:w-auto"
                pendiente={contratar.pendiente}
                textoPendiente={pagoManual ? "Enviando…" : "Preparando el pago…"}
                onClick={() => contratar.ejecutar(plan)}
              >
                {pagoManual ? "Enviar pedido" : "Continuar al pago"}
              </BotonAccion>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
