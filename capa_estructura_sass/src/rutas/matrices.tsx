"use client";

/**
 * Panel genérico de matrices Word de una plantilla con `matrixBy` (RF-58): la lista en tarjetas (ítem principal, ítem
 * opcional, versión, estado y autor), y para la persona administradora, subir una matriz y cambiar su estado. Lo monta
 * cada nicho dentro de su página de plantillas con los mantenedores y rótulos de su rubro; aquí no se nombra ninguno.
 * Los permisos los decide el servidor: `isAdmin` solo oculta lo que no se puede usar.
 */
import * as React from "react";
import { api, type CatalogItem, type Matrix } from "@capabase/core/client";
import { Upload } from "lucide-react";

import { ListaCargando, ListaError, useCarga } from "../comun/estados-lista";
import { BotonAccion, MensajeError } from "../comun/piezas";
import { useAccion } from "../comun/use-accion";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

/** Un mantenedor del panel: su id, el rótulo con que se elige («Emisor») y el campo que da el nombre del ítem */
export interface CatalogoMatriz {
  id: string;
  label: string;
  campoTitulo: string;
}

export interface MatricesProps {
  templateId: string;
  catalogo: CatalogoMatriz;
  catalogoOpcional?: CatalogoMatriz;
  isAdmin: boolean;
}

const ESTADOS: Record<Matrix["status"], { texto: string; variante: "default" | "secondary" | "outline" }> = {
  vigente: { texto: "Vigente", variante: "default" },
  borrador: { texto: "Borrador", variante: "secondary" },
  retirada: { texto: "Retirada", variante: "outline" },
};
const SIN_OPCIONAL = "__sin__";
const ACEPTA = ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type Nombres = Record<string, string>;

/** `{ id → nombre }` de los ítems de un mantenedor */
const nombresDe = (items: CatalogItem[], campo: string): Nombres => Object.fromEntries(items.map((i) => [i.id, i.data[campo] ?? i.id]));

export default function Matrices({ templateId, catalogo, catalogoOpcional, isAdmin }: MatricesProps) {
  const lista = useCarga(() => api.listMatrices(templateId));
  const items = useCarga(async () => ({
    principal: await api.listCatalog(catalogo.id),
    opcional: catalogoOpcional ? await api.listCatalog(catalogoOpcional.id) : [],
  }));
  // Las matrices y los mantenedores se ven como una sola carga: un mantenedor que falla o carga nunca se muestra como
  // «—» ni como lista vacía (el resumen nunca se deriva de una lista vacía por error). Reintentar recarga las dos.
  const recargarTodo = React.useCallback(async () => {
    await Promise.all([lista.recargar(), items.recargar()]);
  }, [lista.recargar, items.recargar]);
  const error = lista.estado.tipo === "error" ? lista.estado.mensaje : items.estado.tipo === "error" ? items.estado.mensaje : null;

  if (error) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <ListaError mensaje={error} onReintentar={recargarTodo} />
      </div>
    );
  }
  if (lista.estado.tipo !== "listo" || items.estado.tipo !== "listo") {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <ListaCargando filas={2} etiqueta="Cargando…" />
      </div>
    );
  }

  const matrices = lista.estado.datos;
  const datos = items.estado.datos;
  const nombres = {
    principal: nombresDe(datos.principal, catalogo.campoTitulo),
    opcional: catalogoOpcional ? nombresDe(datos.opcional, catalogoOpcional.campoTitulo) : {},
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {matrices.length === 0 ? (
        <p className="rounded-md border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">Todavía no hay matrices.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {matrices.map((m) => (
            <TarjetaMatriz
              key={m.id}
              matriz={m}
              templateId={templateId}
              principal={nombres.principal[m.selections[catalogo.id]] ?? "—"}
              opcional={
                catalogoOpcional
                  ? m.selections[catalogoOpcional.id]
                    ? (nombres.opcional[m.selections[catalogoOpcional.id]] ?? "—")
                    : `Sin ${catalogoOpcional.label.toLowerCase()}`
                  : null
              }
              isAdmin={isAdmin}
              onCambio={lista.recargar}
            />
          ))}
        </ul>
      )}
      {isAdmin ? (
        <FormularioSubida
          templateId={templateId}
          catalogo={catalogo}
          catalogoOpcional={catalogoOpcional}
          principal={datos.principal}
          opcional={datos.opcional}
          onSubida={lista.recargar}
        />
      ) : null}
    </div>
  );
}

function TarjetaMatriz({
  matriz,
  templateId,
  principal,
  opcional,
  isAdmin,
  onCambio,
}: {
  matriz: Matrix;
  templateId: string;
  principal: string;
  opcional: string | null;
  isAdmin: boolean;
  onCambio: () => Promise<void>;
}) {
  const estado = ESTADOS[matriz.status] ?? ESTADOS.borrador;
  const destino: "vigente" | "retirada" = matriz.status === "vigente" ? "retirada" : "vigente";
  const { pendiente, error, ejecutar } = useAccion<void>(async () => {
    await api.setMatrixStatus(templateId, matriz.id, destino);
    await onCambio();
  });
  const fecha = new Date(matriz.createdAt);

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 text-card-foreground">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-medium break-words">{principal}</p>
          {opcional ? <p className="text-sm break-words text-muted-foreground">{opcional}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Versión {matriz.version}</span>
          <Badge variant={estado.variante}>{estado.texto}</Badge>
        </div>
      </div>
      <p className="text-xs break-words text-muted-foreground">
        Subida por {matriz.uploadedBy}
        {Number.isNaN(fecha.getTime()) ? null : <time dateTime={matriz.createdAt}> · {fecha.toLocaleDateString("es-CL")}</time>}
      </p>
      {isAdmin ? (
        <div className="flex flex-col gap-2">
          <MensajeError mensaje={error} />
          <BotonAccion
            type="button"
            variant={destino === "vigente" ? "default" : "outline"}
            size="sm"
            className="h-11 w-full sm:h-9 sm:w-auto sm:self-end"
            pendiente={pendiente}
            textoPendiente={destino === "vigente" ? "Dejando vigente…" : "Retirando…"}
            onClick={() => void ejecutar()}
          >
            {destino === "vigente" ? "Dejar vigente" : "Retirar"}
          </BotonAccion>
        </div>
      ) : null}
    </li>
  );
}

function FormularioSubida({
  templateId,
  catalogo,
  catalogoOpcional,
  principal,
  opcional,
  onSubida,
}: {
  templateId: string;
  catalogo: CatalogoMatriz;
  catalogoOpcional?: CatalogoMatriz;
  principal: CatalogItem[];
  opcional: CatalogItem[];
  onSubida: () => Promise<void>;
}) {
  const base = React.useId();
  const [elegido, setElegido] = React.useState("");
  const [elegidoOpcional, setElegidoOpcional] = React.useState(SIN_OPCIONAL);
  const [archivo, setArchivo] = React.useState<File | null>(null);
  const [claveArchivo, setClaveArchivo] = React.useState(0);
  const [etiquetas, setEtiquetas] = React.useState<{ faltan: string[]; sobran: string[] } | null>(null);
  const { pendiente, error, ejecutar } = useAccion<void>(async () => {
    if (!archivo || !elegido) return;
    const selections: Record<string, string> = { [catalogo.id]: elegido };
    if (catalogoOpcional && elegidoOpcional !== SIN_OPCIONAL) selections[catalogoOpcional.id] = elegidoOpcional;
    const subida = await api.uploadMatrix(templateId, archivo, selections);
    setEtiquetas({ faltan: subida.missingTags ?? [], sobran: subida.extraTags ?? [] });
    setArchivo(null);
    setClaveArchivo((k) => k + 1);
    await onSubida();
  });
  const listo = !!elegido && !!archivo;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!listo || pendiente) return;
    setEtiquetas(null);
    void ejecutar();
  }

  const lista = (tags: string[]) => tags.map((t) => `{${t}}`).join(", ");

  return (
    <form onSubmit={enviar} noValidate className="flex min-w-0 flex-col gap-4 rounded-lg border border-dashed p-4">
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${base}-principal`}>{catalogo.label}</Label>
          <Select value={elegido} onValueChange={setElegido} disabled={pendiente}>
            <SelectTrigger id={`${base}-principal`} className="h-10 w-full">
              <SelectValue placeholder={`Elige ${catalogo.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {principal.map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.data[catalogo.campoTitulo] ?? i.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {catalogoOpcional ? (
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor={`${base}-opcional`}>{catalogoOpcional.label}</Label>
            <Select value={elegidoOpcional} onValueChange={setElegidoOpcional} disabled={pendiente}>
              <SelectTrigger id={`${base}-opcional`} className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SIN_OPCIONAL}>{`Sin ${catalogoOpcional.label.toLowerCase()}`}</SelectItem>
                {opcional.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.data[catalogoOpcional.campoTitulo] ?? i.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <Label htmlFor={`${base}-archivo`}>Archivo Word de la matriz</Label>
        <Input
          key={claveArchivo}
          id={`${base}-archivo`}
          type="file"
          accept={ACEPTA}
          className="h-10"
          disabled={pendiente}
          onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
        />
      </div>
      <MensajeError mensaje={error} />
      {etiquetas && (etiquetas.faltan.length || etiquetas.sobran.length) ? (
        <div role="status" className="flex flex-col gap-1 text-sm break-words">
          {etiquetas.faltan.length ? <p>Faltan estas etiquetas: {lista(etiquetas.faltan)}</p> : null}
          {etiquetas.sobran.length ? <p>Sobran estas etiquetas: {lista(etiquetas.sobran)}</p> : null}
        </div>
      ) : null}
      <BotonAccion type="submit" className="w-full sm:w-auto sm:self-end" pendiente={pendiente} textoPendiente="Subiendo…" disabled={!listo}>
        <Upload aria-hidden="true" />
        Subir matriz
      </BotonAccion>
    </form>
  );
}
