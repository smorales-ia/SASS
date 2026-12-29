"use client";

/**
 * Planes del catálogo (RF-16, desde `v0/plataforma`): tabla, crear y editar; un plan no se borra, se oculta con
 * «Visible». El id de un plan nuevo lo arma el controlador desde su nombre (S7). El formulario edita además la variante
 * del plan en Lemon Squeezy y su precio en dólares (RF-44).
 */
import * as React from "react";
import { Info, Pencil, Plus } from "lucide-react";
import type { Plan } from "@capabase/core/client";

import { ListaCargando, ListaError, ListaVacia } from "../comun/estados-lista";
import { formatoCLP, formatoNumero } from "../lib/formato";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { Textarea } from "../ui/textarea";
import type { BorradorPlan } from "./controlador";
import { CampoConEtiqueta, EncabezadoSeccion } from "./comunes";
import { DialogoAccion } from "./dialogo-accion";
import { Insignia } from "./insignias";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface ListaPlanesProps {
  planes: Plan[];
  onGuardar: (plan: BorradorPlan) => Promise<void>;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => Promise<void>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
}

/** El precio neto con «+ IVA» (RF-57); sin precio, «A convenir» sin «+ IVA». También lo usa el detalle de empresa. */
export const precioNeto =(precioMensual: string) => (precioMensual ? `${formatoCLP(precioMensual)} + IVA` : formatoCLP(precioMensual));

function aBorrador(plan: Plan | undefined, siguienteOrden: number): Omit<BorradorPlan, "id"> {
  return {
    nombre: plan?.nombre ?? "",
    descripcion: plan?.descripcion ?? "",
    precioMensual: plan?.precioMensual ?? "",
    trabajosMes: plan ? String(plan.limites.trabajosMes) : "",
    miembros: plan ? String(plan.limites.miembros) : "",
    visible: plan?.visible ?? true,
    orden: String(plan?.orden ?? siguienteOrden),
    // RF-44: la variante en Lemon Squeezy y el precio en dólares que ven las empresas con ese cobro
    idsProveedor: { lemonsqueezy: plan?.idsProveedor?.lemonsqueezy ?? "" },
    precioUsd: plan?.precioUsd ?? "",
  };
}

/** Precio en dólares con punto y dos decimales (RF-44), o vacío */
const precioUsdValido = (v: string) => v === "" || /^(?:0|[1-9]\d*)\.\d{2}$/.test(v);

/** Un entero mayor que 0 escrito con dígitos. */
const enteroPositivo = (v: string) => /^0*[1-9]\d*$/.test(v);

/** Columnas de la tabla; «{Unidad} por mes» con la unidad del pack. */
const columnasDe = (porMes: string): Columna<Plan>[] => [
  {
    id: "nombre",
    encabezado: "Plan",
    principal: true,
    celda: (p) => (
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{p.nombre}</span>
        {p.descripcion ? <span className="text-xs font-normal text-muted-foreground lg:max-w-xs lg:truncate">{p.descripcion}</span> : null}
      </span>
    ),
  },
  { id: "precio", encabezado: "Precio mensual", alinear: "derecha", celda: (p) => precioNeto(p.precioMensual) },
  { id: "trabajos", encabezado: porMes, alinear: "derecha", celda: (p) => formatoNumero(p.limites.trabajosMes) },
  { id: "miembros", encabezado: "Personas", alinear: "derecha", celda: (p) => formatoNumero(p.limites.miembros) },
  { id: "visible", encabezado: "Visible", celda: (p) => (p.visible ? <Insignia tono="exito">Visible</Insignia> : <Insignia>Oculto</Insignia>) },
  { id: "orden", encabezado: "Orden", alinear: "derecha", celda: (p) => p.orden },
];

export function ListaPlanes({ planes, onGuardar, cargando, error, onReintentar, jobNounPlural = "trabajos" }: ListaPlanesProps) {
  const unidad = jobNounPlural.trim() || "trabajos";
  const porMes = `${unidad.charAt(0).toUpperCase()}${unidad.slice(1)} por mes`;
  const columnas = React.useMemo(() => columnasDe(porMes), [porMes]);
  const ordenados = React.useMemo(() => [...planes].sort((a, b) => a.orden - b.orden), [planes]);
  const siguienteOrden = (ordenados.at(-1)?.orden ?? 0) + 1;

  const [abierto, setAbierto] = React.useState(false);
  const [editando, setEditando] = React.useState<Plan | undefined>(undefined);
  const [b, setB] = React.useState(() => aBorrador(undefined, siguienteOrden));

  function abrir(plan?: Plan) {
    setEditando(plan);
    setB(aBorrador(plan, siguienteOrden));
    setAbierto(true);
  }

  const precioValido = b.precioMensual === "" || /^\d+$/.test(b.precioMensual);
  const valido =
    b.nombre.trim().length > 0 &&
    precioValido &&
    precioUsdValido(b.precioUsd ?? "") &&
    enteroPositivo(b.trabajosMes) &&
    enteroPositivo(b.miembros) &&
    /^\d+$/.test(b.orden);
  const set = <K extends keyof typeof b>(k: K, v: (typeof b)[K]) => setB((x) => ({ ...x, [k]: v }));

  return (
    <>
      <EncabezadoSeccion
        titulo="Planes"
        descripcion="Precios y límites que ven las empresas al elegir su suscripción."
        acciones={
          <Button onClick={() => abrir()}>
            <Plus aria-hidden="true" />
            Nuevo plan
          </Button>
        }
      />
      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Un plan con empresas suscritas no se borra: se oculta.
      </p>

      {error ? (
        <ListaError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <ListaCargando etiqueta="Cargando planes…" />
      ) : ordenados.length === 0 ? (
        <ListaVacia titulo="Todavía no hay planes" texto="Crea al menos un plan para que las empresas puedan suscribirse." />
      ) : (
        <TablaResponsiva
          etiqueta="Planes"
          filas={ordenados}
          columnas={columnas}
          clave={(p) => p.id}
          acciones={(p) => (
            <Button variant="outline" size="sm" onClick={() => abrir(p)} aria-label={`Editar ${p.nombre}`}>
              <Pencil aria-hidden="true" />
              Editar
            </Button>
          )}
        />
      )}

      <DialogoAccion
        idBase="plan-form"
        abierto={abierto}
        onCambio={setAbierto}
        conMotivo={false}
        titulo={editando ? `Editar ${editando.nombre}` : "Nuevo plan"}
        descripcion={editando ? "Los cambios de precio rigen desde el próximo cobro de cada empresa." : undefined}
        textoBoton={editando ? "Guardar cambios" : "Crear plan"}
        textoPendiente="Guardando…"
        valido={valido}
        onEnviar={() => onGuardar({ ...b, ...(editando ? { id: editando.id } : {}) })}
      >
        <CampoConEtiqueta id="plan-nombre" etiqueta="Nombre">
          <Input id="plan-nombre" value={b.nombre} onChange={(e) => set("nombre", e.target.value)} required maxLength={40} />
        </CampoConEtiqueta>
        <CampoConEtiqueta id="plan-descripcion" etiqueta="Descripción">
          <Textarea id="plan-descripcion" rows={2} value={b.descripcion} onChange={(e) => set("descripcion", e.target.value)} maxLength={160} />
        </CampoConEtiqueta>
        <CampoConEtiqueta
          id="plan-precio"
          etiqueta="Precio mensual en CLP"
          ayuda={b.precioMensual ? `Se mostrará como ${precioNeto(b.precioMensual)}.` : "Sin decimales ni puntos. Déjalo vacío para mostrar «A convenir»."}
        >
          <Input
            id="plan-precio"
            inputMode="numeric"
            value={b.precioMensual}
            onChange={(e) => set("precioMensual", e.target.value.replace(/\D/g, ""))}
            aria-describedby="plan-precio-ayuda"
          />
        </CampoConEtiqueta>
        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
          <CampoConEtiqueta id="plan-variante-ls" etiqueta="Id de la variante en Lemon Squeezy">
            <Input
              id="plan-variante-ls"
              inputMode="numeric"
              value={b.idsProveedor?.lemonsqueezy ?? ""}
              onChange={(e) => set("idsProveedor", { lemonsqueezy: e.target.value.replace(/\D/g, "") })}
            />
          </CampoConEtiqueta>
          <CampoConEtiqueta id="plan-precio-usd" etiqueta="Precio en dólares" ayuda="Solo para mostrar. Con punto y dos decimales, por ejemplo 49.00.">
            <Input
              id="plan-precio-usd"
              inputMode="decimal"
              value={b.precioUsd ?? ""}
              onChange={(e) => set("precioUsd", e.target.value.replace(/[^\d.]/g, ""))}
              aria-describedby="plan-precio-usd-ayuda"
              aria-invalid={!precioUsdValido(b.precioUsd ?? "") || undefined}
            />
          </CampoConEtiqueta>
        </div>
        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
          <CampoConEtiqueta id="plan-trabajos" etiqueta={porMes}>
            <Input id="plan-trabajos" inputMode="numeric" value={b.trabajosMes} onChange={(e) => set("trabajosMes", e.target.value.replace(/\D/g, ""))} />
          </CampoConEtiqueta>
          <CampoConEtiqueta id="plan-miembros" etiqueta="Personas">
            <Input id="plan-miembros" inputMode="numeric" value={b.miembros} onChange={(e) => set("miembros", e.target.value.replace(/\D/g, ""))} />
          </CampoConEtiqueta>
          <CampoConEtiqueta id="plan-orden" etiqueta="Orden" ayuda="Menor aparece primero.">
            <Input
              id="plan-orden"
              inputMode="numeric"
              value={b.orden}
              onChange={(e) => set("orden", e.target.value.replace(/\D/g, ""))}
              aria-describedby="plan-orden-ayuda"
            />
          </CampoConEtiqueta>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan-visible">Visible</Label>
            <div className="flex h-9 items-center gap-2">
              <Switch id="plan-visible" checked={b.visible} onCheckedChange={(v) => set("visible", v)} aria-describedby="plan-visible-ayuda" />
              <span id="plan-visible-ayuda" className="text-sm text-muted-foreground">
                {b.visible ? "Se ofrece a las empresas" : "Oculto"}
              </span>
            </div>
          </div>
        </div>
      </DialogoAccion>
    </>
  );
}
