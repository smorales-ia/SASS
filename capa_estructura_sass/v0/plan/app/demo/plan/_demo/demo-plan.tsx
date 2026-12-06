"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"

import type { Cobro, Cuenta, Plan } from "@/lib/tipos-estructura"
import { formatoFecha } from "@/lib/formato"
import {
  escenariosPlan,
  instruccionesPagoManual,
  planes,
  productNameDemo,
  type EscenarioPlanId,
} from "@/lib/mock"
import {
  DialogoCambiarPlan,
  DialogoCancelar,
  DialogoContratar,
  HistorialDeCobros,
  PlanActual,
  PlanActualSkeleton,
  SelectorDePlanes,
  UsoDelPlan,
  UsoDelPlanSkeleton,
  type ResultadoContratar,
} from "@/components/estructura/plan"
import { esperar } from "@/app/demo/_comun/marco-demo"

export function DemoPlan({ escenario }: { escenario: EscenarioPlanId }) {
  const datos = escenariosPlan[escenario]
  const [cuenta, setCuenta] = useState<Cuenta>(datos.cuenta)
  const [cobros] = useState<Cobro[]>(datos.cobros)
  const [estadoListas, setEstadoListas] = useState<"cargando" | "error" | "listo">(datos.estadoListas ?? "listo")
  const [fallar, setFallar] = useState(false)
  const fallarRef = useRef(fallar)
  fallarRef.current = fallar

  const planInicial = datos.abrirContratar ? (planes.find((p) => p.id === datos.abrirContratar) ?? null) : null
  const [contratar, setContratar] = useState<{ open: boolean; plan: Plan | null }>({
    open: planInicial !== null,
    plan: planInicial,
  })
  const [cambiar, setCambiar] = useState<{ open: boolean; plan: Plan | null }>({ open: false, plan: null })
  const [cancelarAbierto, setCancelarAbierto] = useState(false)

  async function simular(mensajeError: string) {
    await esperar(600)
    if (fallarRef.current) throw new Error(mensajeError)
  }

  const errorRed = "Se perdió la conexión con el servidor. Revisa tu conexión a internet e intenta de nuevo."

  function elegir(plan: Plan) {
    if (cuenta.estado === "prueba" || cuenta.estado === "suspendida") {
      setContratar({ open: true, plan })
    } else {
      setCambiar({ open: true, plan })
    }
  }

  async function reintentarListas() {
    await esperar(600)
    setEstadoListas("listo")
  }

  const cargando = estadoListas === "cargando"
  const errorListas = estadoListas === "error"

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={fallar}
            onChange={(e) => setFallar(e.target.checked)}
            className="size-4 accent-primary"
          />
          Simular fallo en las acciones
        </label>
        {cargando && (
          <button
            type="button"
            onClick={() => setEstadoListas("listo")}
            className="w-fit rounded-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Terminar la carga
          </button>
        )}
      </div>

      {cargando ? (
        <>
          <PlanActualSkeleton />
          <UsoDelPlanSkeleton />
        </>
      ) : (
        <>
          <PlanActual
            productName={productNameDemo}
            cuenta={cuenta}
            onReanudar={async () => {
              await simular(`No pudimos reanudar tu plan. ${errorRed}`)
              setCuenta((c) => ({ ...c, cancelarAlFinal: false }))
              toast.success("Reanudamos tu plan.")
            }}
            onActualizarPago={async () => {
              await simular(`No pudimos abrir la página de pago. ${errorRed}`)
              toast("En la app real, aquí irías a la página del procesador de pagos.")
            }}
            onAbrirCambiarPlan={() => {
              const otro = planes.find((p) => p.visible && p.id !== cuenta.plan.id && p.precioMensual) ?? null
              setCambiar({ open: true, plan: otro })
            }}
            onAbrirCancelar={() => setCancelarAbierto(true)}
          />
          <UsoDelPlan uso={cuenta.uso} limites={cuenta.plan.limites} />
        </>
      )}

      <SelectorDePlanes
        productName={productNameDemo}
        planes={planes}
        planActualId={cuenta.plan.id}
        cargando={cargando}
        error={errorListas ? `No pudimos cargar los planes. ${errorRed}` : null}
        onReintentar={reintentarListas}
        onElegir={elegir}
        onContactar={async (plan) => {
          await simular(`No pudimos enviar tu solicitud. ${errorRed}`)
          toast.success(`Recibimos tu solicitud por el plan ${plan.nombre}. Te escribiremos al correo de tu cuenta.`)
        }}
      />

      <HistorialDeCobros
        cobros={cobros}
        cargando={cargando}
        error={errorListas ? `No pudimos cargar tu historial de cobros. ${errorRed}` : null}
        onReintentar={reintentarListas}
        onDescargarFactura={async (cobro) => {
          await simular(`No pudimos descargar la factura folio ${cobro.folio}. ${errorRed}`)
          toast.success(`Descargamos la factura folio ${cobro.folio}.`)
        }}
      />

      <DialogoContratar
        open={contratar.open}
        onOpenChange={(open) => setContratar((c) => ({ ...c, open }))}
        productName={productNameDemo}
        plan={contratar.plan}
        perfilCompleto={datos.perfilCompleto}
        empresaHref="/demo/plan/empresa"
        onContratar={async (): Promise<ResultadoContratar> => {
          await simular(`No pudimos iniciar el pago. ${errorRed}`)
          if (datos.modoContratar === "instrucciones") {
            return { tipo: "instrucciones", texto: instruccionesPagoManual }
          }
          return { tipo: "redirigir", url: "/demo/plan/vuelta?pago=confirmando" }
        }}
      />

      <DialogoCambiarPlan
        open={cambiar.open}
        onOpenChange={(open) => setCambiar((c) => ({ ...c, open }))}
        planActual={cuenta.plan}
        planNuevo={cambiar.plan}
        periodoFin={cuenta.periodoFin}
        miembrosActuales={cuenta.uso.miembros}
        miembrosHref="/demo/plan/miembros"
        onCambiar={async (plan) => {
          await simular(`No pudimos programar el cambio de plan. ${errorRed}`)
          toast.success(
            cuenta.periodoFin
              ? `Programamos el cambio al plan ${plan.nombre} desde el ${formatoFecha(cuenta.periodoFin)}.`
              : `Programamos el cambio al plan ${plan.nombre}.`,
          )
        }}
      />

      <DialogoCancelar
        open={cancelarAbierto}
        onOpenChange={setCancelarAbierto}
        periodoFin={cuenta.periodoFin}
        onCancelar={async () => {
          await simular(`No pudimos cancelar tu plan. ${errorRed}`)
          setCuenta((c) => ({ ...c, cancelarAlFinal: true }))
          toast.success("Cancelaste tu plan. Seguirá activo hasta el fin del período.")
        }}
      />
    </div>
  )
}
