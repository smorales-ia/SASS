"use client"

import * as React from "react"
import { Info, Pencil, Plus, Tags } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { formatoCLP } from "@/lib/formato"
import type { Plan } from "@/lib/tipos-estructura"
import type { DatosPlan, EstadoLista } from "@/lib/tipos-plataforma"
import { Campo, EncabezadoSeccion } from "./comunes"
import { DialogoAccion } from "./dialogo-accion"
import { EsqueletoLista, EstadoError, EstadoVacio } from "./estados-lista"
import { Insignia } from "./insignias"
import { type Columna, TablaResponsiva } from "./tabla-responsiva"

export interface ListaPlanesProps extends EstadoLista {
  planes: Plan[]
  onGuardar: (plan: DatosPlan) => Promise<void>
  /** Abre el diálogo al cargar. Útil para la demostración. */
  dialogoInicial?: "nuevo" | { editar: string }
}

interface Borrador {
  nombre: string
  descripcion: string
  precioMensual: string
  trabajosMes: string
  miembros: string
  visible: boolean
  orden: string
}

function aBorrador(plan: Plan | undefined, siguienteOrden: number): Borrador {
  return {
    nombre: plan?.nombre ?? "",
    descripcion: plan?.descripcion ?? "",
    precioMensual: plan?.precioMensual ?? "",
    trabajosMes: plan ? String(plan.limites.trabajosMes) : "",
    miembros: plan ? String(plan.limites.miembros) : "",
    visible: plan?.visible ?? true,
    orden: String(plan?.orden ?? siguienteOrden),
  }
}

const entero = (v: string) => /^\d+$/.test(v) && Number(v) > 0

const columnas: Columna<Plan>[] = [
  {
    id: "nombre",
    encabezado: "Plan",
    principal: true,
    celda: (p) => (
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{p.nombre}</span>
        <span className="text-xs font-normal text-muted-foreground lg:max-w-xs lg:truncate">{p.descripcion}</span>
      </span>
    ),
  },
  { id: "precio", encabezado: "Precio mensual", alinear: "derecha", celda: (p) => formatoCLP(p.precioMensual) },
  { id: "trabajos", encabezado: "Trabajos por mes", alinear: "derecha", celda: (p) => p.limites.trabajosMes.toLocaleString("es-CL") },
  { id: "miembros", encabezado: "Personas", alinear: "derecha", celda: (p) => p.limites.miembros.toLocaleString("es-CL") },
  { id: "visible", encabezado: "Visible", celda: (p) => (p.visible ? <Insignia tono="exito">Visible</Insignia> : <Insignia>Oculto</Insignia>) },
  { id: "orden", encabezado: "Orden", alinear: "derecha", celda: (p) => p.orden },
]

export function ListaPlanes({ planes, onGuardar, dialogoInicial, cargando, error, onReintentar }: ListaPlanesProps) {
  const ordenados = React.useMemo(() => [...planes].sort((a, b) => a.orden - b.orden), [planes])
  const siguienteOrden = (ordenados.at(-1)?.orden ?? 0) + 1
  const inicial = typeof dialogoInicial === "object" ? planes.find((p) => p.id === dialogoInicial.editar) : undefined

  const [abierto, setAbierto] = React.useState(!!dialogoInicial)
  const [editando, setEditando] = React.useState<Plan | undefined>(inicial)
  const [b, setB] = React.useState<Borrador>(() => aBorrador(inicial, siguienteOrden))

  function abrir(plan?: Plan) {
    setEditando(plan)
    setB(aBorrador(plan, siguienteOrden))
    setAbierto(true)
  }

  const precioValido = b.precioMensual === "" || /^\d+$/.test(b.precioMensual)
  const valido = b.nombre.trim().length > 0 && precioValido && entero(b.trabajosMes) && entero(b.miembros) && /^\d+$/.test(b.orden)
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((x) => ({ ...x, [k]: v }))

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
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <EsqueletoLista filas={4} columnas={6} />
      ) : ordenados.length === 0 ? (
        <EstadoVacio
          icono={Tags}
          titulo="Todavía no hay planes"
          texto="Crea al menos un plan para que las empresas puedan suscribirse."
          accion={
            <Button size="sm" onClick={() => abrir()}>
              <Plus aria-hidden="true" />
              Nuevo plan
            </Button>
          }
        />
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
        onEnviar={() =>
          onGuardar({
            id: editando?.id,
            nombre: b.nombre.trim(),
            descripcion: b.descripcion.trim(),
            precioMensual: b.precioMensual,
            limites: { trabajosMes: Number(b.trabajosMes), miembros: Number(b.miembros) },
            visible: b.visible,
            orden: Number(b.orden),
          })
        }
      >
        <Campo id="plan-nombre" etiqueta="Nombre">
          <Input id="plan-nombre" value={b.nombre} onChange={(e) => set("nombre", e.target.value)} required maxLength={40} />
        </Campo>
        <Campo id="plan-descripcion" etiqueta="Descripción">
          <Textarea id="plan-descripcion" rows={2} value={b.descripcion} onChange={(e) => set("descripcion", e.target.value)} maxLength={160} />
        </Campo>
        <Campo
          id="plan-precio"
          etiqueta="Precio mensual en CLP"
          ayuda={b.precioMensual ? `Se mostrará como ${formatoCLP(b.precioMensual)}.` : "Sin decimales ni puntos. Déjalo vacío para mostrar “A convenir”."}
        >
          <Input
            id="plan-precio"
            inputMode="numeric"
            value={b.precioMensual}
            onChange={(e) => set("precioMensual", e.target.value.replace(/\D/g, ""))}
            aria-describedby="plan-precio-ayuda"
          />
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo id="plan-trabajos" etiqueta="Trabajos por mes">
            <Input id="plan-trabajos" inputMode="numeric" value={b.trabajosMes} onChange={(e) => set("trabajosMes", e.target.value.replace(/\D/g, ""))} />
          </Campo>
          <Campo id="plan-miembros" etiqueta="Personas">
            <Input id="plan-miembros" inputMode="numeric" value={b.miembros} onChange={(e) => set("miembros", e.target.value.replace(/\D/g, ""))} />
          </Campo>
          <Campo id="plan-orden" etiqueta="Orden" ayuda="Menor aparece primero.">
            <Input id="plan-orden" inputMode="numeric" value={b.orden} onChange={(e) => set("orden", e.target.value.replace(/\D/g, ""))} aria-describedby="plan-orden-ayuda" />
          </Campo>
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
  )
}
