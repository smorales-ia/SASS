"use client";

/** Piezas propias de la consola del operador (desde `v0/plataforma/components/estructura/plataforma/comunes.tsx`). */
import * as React from "react";
import { Check, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { cn } from "../lib/utils";

export function EncabezadoSeccion({ titulo, descripcion, acciones }: { titulo: string; descripcion?: string; acciones?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-balance">{titulo}</h1>
        {descripcion ? <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-2">{acciones}</div> : null}
    </header>
  );
}

/** Campo «Motivo» obligatorio de toda acción sobre una empresa (RN-04): queda en las bitácoras. */
export function CampoMotivo({
  id,
  valor,
  onCambio,
  disabled,
  ayuda = "Obligatorio. Queda registrado en la bitácora de la plataforma y en la de la empresa.",
}: {
  id: string;
  valor: string;
  onCambio: (v: string) => void;
  disabled?: boolean;
  ayuda?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Motivo</Label>
      <Textarea
        id={id}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        required
        aria-required="true"
        aria-describedby={`${id}-ayuda`}
        rows={3}
        maxLength={500}
        disabled={disabled}
        className="bg-card"
      />
      <p id={`${id}-ayuda`} className="text-xs text-muted-foreground">
        {ayuda}
      </p>
    </div>
  );
}

/** Etiqueta y ayuda alrededor de un control que no es un `Input` simple (selector, archivo, interruptor). */
export function CampoConEtiqueta({
  id,
  etiqueta,
  ayuda,
  children,
  className,
}: {
  id: string;
  etiqueta: string;
  ayuda?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {ayuda ? (
        <p id={`${id}-ayuda`} className="text-xs leading-relaxed text-muted-foreground">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

export function Paginacion({
  pagina,
  totalPaginas,
  total,
  porPagina,
  onCambiar,
}: {
  pagina: number;
  totalPaginas: number;
  total: number;
  porPagina: number;
  onCambiar: (p: number) => void;
}) {
  if (total === 0) return null;
  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground" aria-live="polite">
        {desde}–{hasta} de {total}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => onCambiar(pagina - 1)} disabled={pagina <= 1}>
          <ChevronLeft aria-hidden="true" />
          Anterior
        </Button>
        <span className="text-muted-foreground tabular-nums">
          Página {pagina} de {totalPaginas}
        </span>
        <Button variant="outline" size="sm" onClick={() => onCambiar(pagina + 1)} disabled={pagina >= totalPaginas}>
          Siguiente
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

/** Nombre del producto (de `api.pack()`) con la marca «Plataforma». */
export function MarcaPlataforma({ productName, className }: { productName: string; className?: string }) {
  return (
    <span className={cn("flex items-baseline gap-2 font-semibold tracking-tight", className)}>
      {productName ? <span>{productName}</span> : null}
      <span className="rounded-sm border border-current/30 px-1.5 py-px text-[11px] font-medium tracking-wide uppercase opacity-80">
        Plataforma
      </span>
    </span>
  );
}

export async function copiarTexto(texto: string) {
  await navigator.clipboard.writeText(texto);
}

/**
 * Copia un texto al portapapeles. Su nombre es el texto visible («Copiar», luego «Copiado»); `describe` apunta al
 * elemento con lo que se copia. Sin temporizadores: vuelve a «Copiar» si cambia el texto.
 */
export function BotonCopiar({ texto, etiqueta = "Copiar", describe }: { texto: string; etiqueta?: string; describe?: string }) {
  const [copiado, setCopiado] = React.useState<string | null>(null);
  const listo = copiado === texto;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-describedby={describe}
      onClick={async () => {
        try {
          await copiarTexto(texto);
          setCopiado(texto);
        } catch {
          toast.error("No pudimos copiar. Selecciona el texto y cópialo a mano.");
        }
      }}
    >
      {listo ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {listo ? "Copiado" : etiqueta}
    </Button>
  );
}
