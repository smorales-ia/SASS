"use client"

import * as React from "react"

import type { PasoBienvenida } from "@/lib/tipos-estructura"
import { IndicadorPasos } from "./indicador-pasos"
import { PasoEmpresa } from "./paso-empresa"
import { crearFila, PasoEquipo, type FilaInvitacion, type InvitacionNueva } from "./paso-equipo"
import { PasoListo, type ItemResumen } from "./paso-listo"
import { PasoPrimerTrabajo } from "./paso-primer-trabajo"

type IdPaso = PasoBienvenida["id"]

const ORDEN: IdPaso[] = ["empresa", "equipo", "primer_trabajo", "listo"]

export interface AsistenteBienvenidaProps {
  productName: string
  pasos: PasoBienvenida[]
  empresaNombre: string
  tieneMuestras: boolean
  /** Palabra para "trabajo" en este producto, por ejemplo "trabajo" o "documento". */
  jobNoun: string
  hrefCrearTrabajo: string
  hrefInicio: string
  pasoInicial?: IdPaso
  /** Filas precargadas en el paso Equipo (máximo 3). */
  invitacionesIniciales?: InvitacionNueva[]
  onGuardarEmpresa: (nombre: string) => Promise<void>
  /** Puede rechazar con ErrorInvitacionParcial para marcar solo las filas que fallaron. */
  onInvitar: (lista: InvitacionNueva[]) => Promise<void>
  onOmitir: () => Promise<void>
  onProbarMuestra: () => Promise<void>
}

function pasoPorId(pasos: PasoBienvenida[], id: IdPaso): PasoBienvenida {
  return pasos.find((p) => p.id === id) ?? { id, titulo: "", descripcion: "", hecho: false, omitible: false }
}

export function AsistenteBienvenida({
  productName,
  pasos,
  empresaNombre,
  tieneMuestras,
  jobNoun,
  hrefCrearTrabajo,
  hrefInicio,
  pasoInicial = "empresa",
  invitacionesIniciales,
  onGuardarEmpresa,
  onInvitar,
  onOmitir,
  onProbarMuestra,
}: AsistenteBienvenidaProps) {
  const [indice, setIndice] = React.useState(() => Math.max(0, ORDEN.indexOf(pasoInicial)))
  const [nombreEmpresa, setNombreEmpresa] = React.useState(empresaNombre)
  const [hechos, setHechos] = React.useState<Record<IdPaso, boolean>>(() =>
    Object.fromEntries(ORDEN.map((id) => [id, pasoPorId(pasos, id).hecho])) as Record<IdPaso, boolean>,
  )
  const [equipoOmitido, setEquipoOmitido] = React.useState(false)
  const [muestraProbada, setMuestraProbada] = React.useState(false)
  const [enviadas, setEnviadas] = React.useState<string[]>([])
  const [filas, setFilas] = React.useState<FilaInvitacion[]>(() => {
    const iniciales = (invitacionesIniciales ?? []).slice(0, 3)
    return iniciales.length > 0 ? iniciales.map((inv, i) => crearFila(`fila-${i}`, inv)) : [crearFila("fila-0")]
  })

  const contenedorRef = React.useRef<HTMLDivElement>(null)
  const primerRender = React.useRef(true)

  React.useEffect(() => {
    if (primerRender.current) {
      primerRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    contenedorRef.current?.querySelector<HTMLElement>("[data-titulo-paso]")?.focus()
  }, [indice])

  const ir = (destino: number) => setIndice(Math.min(Math.max(destino, 0), ORDEN.length - 1))
  const siguiente = () => ir(indice + 1)
  const anterior = () => ir(indice - 1)
  const marcar = (id: IdPaso) => setHechos((h) => ({ ...h, [id]: true }))

  const etiquetas = ["Empresa", "Equipo", `Primer ${jobNoun}`, "Listo"]
  const idActual = ORDEN[indice]

  const resumen: ItemResumen[] = [
    hechos.empresa
      ? { id: "empresa", hecho: true, texto: `Empresa confirmada: ${nombreEmpresa}` }
      : { id: "empresa", hecho: false, texto: "Confirmar el nombre de la empresa quedó pendiente." },
    enviadas.length > 0
      ? {
          id: "equipo",
          hecho: true,
          texto: enviadas.length === 1 ? "Invitaste a 1 persona" : `Invitaste a ${enviadas.length} personas`,
          detalle: enviadas.join(", "),
        }
      : hechos.equipo
        ? { id: "equipo", hecho: true, texto: "Invitaste a tu equipo" }
        : {
            id: "equipo",
            hecho: false,
            texto: equipoOmitido ? "Dejaste la invitación del equipo para después." : "Invitar a tu equipo quedó pendiente.",
          },
    muestraProbada
      ? { id: "primer_trabajo", hecho: true, texto: "Probaste con un documento de muestra" }
      : hechos.primer_trabajo
        ? { id: "primer_trabajo", hecho: true, texto: `Hiciste tu primer ${jobNoun}` }
        : { id: "primer_trabajo", hecho: false, texto: `Tu primer ${jobNoun} quedó pendiente.` },
  ]

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-semibold tracking-tight">{productName}</p>
          <IndicadorPasos etiquetas={etiquetas} actual={indice} />
        </div>
      </header>

      <div ref={contenedorRef} className="flex flex-1 flex-col">
        {idActual === "empresa" && (
          <PasoEmpresa
            paso={pasoPorId(pasos, "empresa")}
            nombreInicial={nombreEmpresa}
            onGuardarEmpresa={onGuardarEmpresa}
            onGuardado={(nombre) => {
              setNombreEmpresa(nombre)
              marcar("empresa")
              siguiente()
            }}
          />
        )}

        {idActual === "equipo" && (
          <PasoEquipo
            paso={pasoPorId(pasos, "equipo")}
            filas={filas}
            setFilas={setFilas}
            puedeContinuar={hechos.equipo || equipoOmitido || enviadas.length > 0}
            onInvitar={onInvitar}
            onOmitir={onOmitir}
            onEnviadas={(emails) => {
              setEnviadas((actuales) => [...actuales, ...emails.filter((e) => !actuales.includes(e))])
              marcar("equipo")
            }}
            onTodasEnviadas={siguiente}
            onOmitido={() => {
              setEquipoOmitido(true)
              siguiente()
            }}
            onAtras={anterior}
            onContinuar={siguiente}
          />
        )}

        {idActual === "primer_trabajo" && (
          <PasoPrimerTrabajo
            paso={pasoPorId(pasos, "primer_trabajo")}
            tieneMuestras={tieneMuestras}
            jobNoun={jobNoun}
            hrefCrearTrabajo={hrefCrearTrabajo}
            onProbarMuestra={onProbarMuestra}
            onMuestraLista={() => {
              setMuestraProbada(true)
              marcar("primer_trabajo")
              siguiente()
            }}
            onAtras={anterior}
            onContinuar={siguiente}
          />
        )}

        {idActual === "listo" && (
          <PasoListo paso={pasoPorId(pasos, "listo")} resumen={resumen} hrefInicio={hrefInicio} onAtras={anterior} />
        )}
      </div>
    </div>
  )
}
