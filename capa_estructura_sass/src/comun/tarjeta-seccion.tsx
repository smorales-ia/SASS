import * as React from "react";

/** Tarjeta de una sección de pantalla: título, descripción, acción opcional en la cabecera, contenido y pie. */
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
    <section id={id} aria-labelledby={tituloId} className="overflow-hidden rounded-lg border bg-card text-card-foreground">
      <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={tituloId} className="text-base font-semibold text-pretty">
            {titulo}
          </h2>
          {descripcion ? <div className="text-sm leading-relaxed text-muted-foreground text-pretty">{descripcion}</div> : null}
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
