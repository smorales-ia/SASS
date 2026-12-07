import type * as React from "react";
import Link from "next/link";

import { cn } from "../lib/utils";

export function EncabezadoTarjeta({ titulo, descripcion }: { titulo: React.ReactNode; descripcion?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-1.5">
      <h1 className="text-xl font-semibold tracking-tight text-balance">{titulo}</h1>
      {descripcion ? <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{descripcion}</p> : null}
    </div>
  );
}

const tonos = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
};

export function EstadoMensaje({
  icono,
  tono,
  titulo,
  texto,
  children,
  vivo = false,
}: {
  icono: React.ReactNode;
  tono: keyof typeof tonos;
  titulo: string;
  texto?: React.ReactNode;
  children?: React.ReactNode;
  vivo?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-2 text-center" role={vivo ? "status" : undefined}>
      <span className={cn("flex size-12 items-center justify-center rounded-full [&_svg]:size-6", tonos[tono])} aria-hidden="true">
        {icono}
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-balance">{titulo}</h1>
        {texto ? <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{texto}</p> : null}
      </div>
      {children ? <div className="flex w-full flex-col gap-3">{children}</div> : null}
    </div>
  );
}

export function EnlaceTexto({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
    >
      {children}
    </Link>
  );
}
