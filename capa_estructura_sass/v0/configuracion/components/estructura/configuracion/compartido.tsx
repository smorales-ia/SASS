"use client";

import * as React from "react";
import { AlertCircle, Inbox, Loader2, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Rol } from "@/lib/tipos-estructura";

export const ETIQUETA_ROL: Record<Rol, string> = {
  admin: "Administrador",
  editor: "Editor",
  lector: "Lector",
};

export const DESCRIPCION_ROL: Record<Rol, string> = {
  admin: "Gestiona miembros, plan, facturación y todos los documentos de la empresa.",
  editor: "Sube documentos, crea trabajos y descarga los resultados.",
  lector: "Ve los documentos y descarga resultados, sin modificar nada.",
};

export function mensajeDeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.";
}

/** Ejecuta una acción async y expone su estado pendiente y su error. */
export function useAccion<A extends unknown[]>(accion: (...args: A) => Promise<void>) {
  const [pendiente, setPendiente] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const ejecutar = React.useCallback(
    async (...args: A): Promise<boolean> => {
      setPendiente(true);
      setError(null);
      try {
        await accion(...args);
        return true;
      } catch (e) {
        setError(mensajeDeError(e));
        return false;
      } finally {
        setPendiente(false);
      }
    },
    [accion],
  );

  return { pendiente, error, setError, ejecutar };
}

type BotonAccionProps = React.ComponentProps<typeof Button> & {
  pendiente: boolean;
  textoPendiente: string;
};

export function BotonAccion({
  pendiente,
  textoPendiente,
  children,
  disabled,
  ...props
}: BotonAccionProps) {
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
  );
}

export function MensajeError({ mensaje, className }: { mensaje: string | null; className?: string }) {
  if (!mensaje) return null;
  return (
    <p
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{mensaje}</span>
    </p>
  );
}

export function TarjetaSeccion({
  titulo,
  descripcion,
  children,
  pie,
  accionCabecera,
  id,
}: {
  titulo: string;
  descripcion?: React.ReactNode;
  children: React.ReactNode;
  pie?: React.ReactNode;
  accionCabecera?: React.ReactNode;
  id?: string;
}) {
  const tituloId = React.useId();
  return (
    <section
      id={id}
      aria-labelledby={tituloId}
      className="overflow-hidden rounded-lg border bg-card text-card-foreground"
    >
      <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={tituloId} className="text-base font-semibold text-pretty">
            {titulo}
          </h2>
          {descripcion ? (
            <div className="text-sm leading-relaxed text-muted-foreground text-pretty">{descripcion}</div>
          ) : null}
        </div>
        {accionCabecera ? <div className="shrink-0">{accionCabecera}</div> : null}
      </div>
      <div className="px-4 py-5 sm:px-6">{children}</div>
      {pie ? (
        <div className="flex flex-col-reverse gap-3 border-t bg-muted/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          {pie}
        </div>
      ) : null}
    </section>
  );
}

export function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  children,
  className,
}: {
  id: string;
  etiqueta: string;
  ayuda?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm leading-relaxed text-destructive">
          {error}
        </p>
      ) : ayuda ? (
        <p id={`${id}-ayuda`} className="text-sm leading-relaxed text-muted-foreground">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

/** Props de accesibilidad para un input asociado a un Campo. */
export function propsDeCampo(id: string, error?: string | null, ayuda?: boolean) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined,
  } as const;
}

export const claseSoloLectura =
  "read-only:bg-muted read-only:text-foreground read-only:shadow-none read-only:focus-visible:ring-0";

export function ConfirmarAccion({
  disparador,
  titulo,
  descripcion,
  textoConfirmar,
  textoPendiente,
  destructiva = true,
  onConfirmar,
  abierto: abiertoControlado,
  onAbiertoChange,
}: {
  disparador?: React.ReactNode;
  abierto?: boolean;
  onAbiertoChange?: (abierto: boolean) => void;
  titulo: string;
  descripcion: React.ReactNode;
  textoConfirmar: string;
  textoPendiente: string;
  destructiva?: boolean;
  onConfirmar: () => Promise<void>;
}) {
  const [abiertoInterno, setAbiertoInterno] = React.useState(false);
  const abierto = abiertoControlado ?? abiertoInterno;
  const setAbierto = (valor: boolean) => {
    setAbiertoInterno(valor);
    onAbiertoChange?.(valor);
  };
  const { pendiente, error, setError, ejecutar } = useAccion(onConfirmar);

  return (
    <AlertDialog
      open={abierto}
      onOpenChange={(siguiente) => {
        if (pendiente) return;
        if (!siguiente) setError(null);
        setAbierto(siguiente);
      }}
    >
      {disparador ? <AlertDialogTrigger asChild>{disparador}</AlertDialogTrigger> : null}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed">{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <MensajeError mensaje={error} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendiente}>Cancelar</AlertDialogCancel>
          <BotonAccion
            variant={destructiva ? "destructive" : "default"}
            pendiente={pendiente}
            textoPendiente={textoPendiente}
            onClick={async () => {
              const ok = await ejecutar();
              if (ok) setAbierto(false);
            }}
          >
            {textoConfirmar}
          </BotonAccion>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ListaCargando({ filas = 3, etiqueta }: { filas?: number; etiqueta: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{etiqueta}</span>
      {Array.from({ length: filas }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-md border p-4">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="hidden h-8 w-20 sm:block" />
        </div>
      ))}
    </div>
  );
}

export function ListaError({
  mensaje,
  onReintentar,
}: {
  mensaje: string;
  onReintentar?: () => Promise<void>;
}) {
  const { pendiente, error, ejecutar } = useAccion(onReintentar ?? (async () => {}));
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-md border border-dashed border-destructive/40 px-4 py-8 text-center"
    >
      <AlertCircle className="size-6 text-destructive" aria-hidden="true" />
      <p className="max-w-sm text-sm leading-relaxed text-pretty">{error ?? mensaje}</p>
      {onReintentar ? (
        <BotonAccion
          variant="outline"
          size="sm"
          pendiente={pendiente}
          textoPendiente="Reintentando…"
          onClick={() => ejecutar()}
        >
          <RotateCw aria-hidden="true" />
          Reintentar
        </BotonAccion>
      ) : null}
    </div>
  );
}

export function ListaVacia({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-dashed px-4 py-8 text-center">
      <Inbox className="size-6 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">{titulo}</p>
      <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">{texto}</p>
    </div>
  );
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function Avatar({ nombre }: { nombre: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
    >
      {iniciales(nombre)}
    </span>
  );
}
