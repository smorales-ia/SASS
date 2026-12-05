"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Ban,
  CalendarPlus,
  ChevronDown,
  CirclePlay,
  Eye,
  HandCoins,
  RefreshCw,
  Repeat,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatoCLP, formatoFecha, formatoFechaHora, formatoPeriodo } from "@/lib/formato"
import type { Cobro, EntradaBitacora, EnvioAviso, Miembro, MotivoSuspension, Plan, Rol } from "@/lib/tipos-estructura"
import type {
  ConMotivo,
  DatosCambiarPlan,
  DatosDetalleEmpresa,
  DatosExtenderPrueba,
  DatosPagoManual,
  MedioPago,
} from "@/lib/tipos-plataforma"
import { Campo } from "./comunes"
import { DialogoAccion } from "./dialogo-accion"
import { EstadoVacio } from "./estados-lista"
import { InsigniaEstadoCobro, InsigniaEstadoCuenta, InsigniaEstadoEnvio } from "./insignias"
import { type Columna, TablaResponsiva } from "./tabla-responsiva"

export type AccionEmpresa = "suspender" | "reactivar" | "cambiar_plan" | "extender_prueba" | "pago_manual" | "sincronizar" | "soporte"

export interface DetalleEmpresaProps {
  datos: DatosDetalleEmpresa
  planes: Plan[]
  etiquetasEvento?: Record<string, string>
  hrefVolver: string
  onSuspender: (d: ConMotivo) => Promise<void>
  onReactivar: (d: ConMotivo) => Promise<void>
  onCambiarPlan: (d: DatosCambiarPlan) => Promise<void>
  onExtenderPrueba: (d: DatosExtenderPrueba) => Promise<void>
  onRegistrarPago: (d: DatosPagoManual) => Promise<void>
  onSincronizar: (d: ConMotivo) => Promise<void>
  onEntrarSoporte: (d: ConMotivo) => Promise<void>
  /** Abre un diálogo al cargar. Útil para la demostración. */
  accionInicial?: AccionEmpresa
}

const motivosSuspension: Record<MotivoSuspension, string> = {
  fin_prueba: "Terminó la prueba",
  impago: "Impago",
  operador: "Suspendida por un operador",
  cancelacion: "Canceló la suscripción",
}

const etiquetaRol: Record<Rol, string> = { admin: "Administrador", editor: "Editor", lector: "Lector" }

const mediosPago: Record<MedioPago, string> = { transferencia: "Transferencia", deposito: "Depósito", otro: "Otro" }

function periodoActual() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`
}

function hoyISO() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="min-w-0 text-sm font-medium break-words sm:text-right">{children}</dd>
    </div>
  )
}

function BarraUso({ etiqueta, usado, limite }: { etiqueta: string; usado: number; limite: number }) {
  const pct = limite > 0 ? Math.min(100, Math.round((usado / limite) * 100)) : 0
  const tono = pct >= 100 ? "bg-destructive" : pct >= 90 ? "bg-warning" : "bg-primary"
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{etiqueta}</span>
        <span className="font-medium tabular-nums">
          {usado}/{limite}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={limite} aria-valuenow={usado}>
        <div className={`h-full rounded-full ${tono}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Panel({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-semibold">{titulo}</h2>
      {children}
    </section>
  )
}

export function DetalleEmpresa({
  datos,
  planes,
  etiquetasEvento = {},
  hrefVolver,
  onSuspender,
  onReactivar,
  onCambiarPlan,
  onExtenderPrueba,
  onRegistrarPago,
  onSincronizar,
  onEntrarSoporte,
  accionInicial,
}: DetalleEmpresaProps) {
  const { empresa, cuenta, facturacion, miembros, cobros, avisos, bitacora } = datos
  const [abierta, setAbierta] = React.useState<AccionEmpresa | null>(accionInicial ?? null)

  const [planId, setPlanId] = React.useState(cuenta.plan.id)
  const [dias, setDias] = React.useState("7")
  const [pago, setPago] = React.useState<{ monto: string; fecha: string; medio: MedioPago; periodo: string }>({
    monto: cuenta.plan.precioMensual,
    fecha: hoyISO(),
    medio: "transferencia",
    periodo: periodoActual(),
  })

  function abrir(a: AccionEmpresa) {
    if (a === "cambiar_plan") setPlanId(cuenta.plan.id)
    if (a === "extender_prueba") setDias("7")
    if (a === "pago_manual") setPago({ monto: cuenta.plan.precioMensual, fecha: hoyISO(), medio: "transferencia", periodo: periodoActual() })
    setAbierta(a)
  }

  const cerrar = (v: boolean) => !v && setAbierta(null)
  const suspendida = cuenta.estado === "suspendida"
  const diasNum = Number(dias)
  const diasValidos = Number.isInteger(diasNum) && diasNum >= 1 && diasNum <= 60
  const pagoValido = /^\d+$/.test(pago.monto) && Number(pago.monto) > 0 && !!pago.fecha && /^\d{4}-\d{2}$/.test(pago.periodo)
  const planesDisponibles = planes.filter((p) => p.visible || p.id === cuenta.plan.id)

  const columnasMiembros: Columna<Miembro>[] = [
    { id: "nombre", encabezado: "Nombre", principal: true, celda: (m) => m.nombre },
    { id: "email", encabezado: "Correo", celda: (m) => <span className="break-all">{m.email}</span> },
    { id: "rol", encabezado: "Rol", celda: (m) => etiquetaRol[m.rol] },
    { id: "ultimo", encabezado: "Último ingreso", celda: (m) => (m.ultimoIngreso ? formatoFechaHora(m.ultimoIngreso) : "Nunca ha entrado") },
  ]
  const columnasCobros: Columna<Cobro>[] = [
    { id: "fecha", encabezado: "Fecha", principal: true, celda: (c) => formatoFecha(c.fecha) },
    { id: "periodo", encabezado: "Período", celda: (c) => formatoPeriodo(c.periodo) },
    { id: "monto", encabezado: "Monto", alinear: "derecha", celda: (c) => formatoCLP(c.monto) },
    { id: "estado", encabezado: "Estado", celda: (c) => <InsigniaEstadoCobro estado={c.estado} /> },
    { id: "folio", encabezado: "Folio", celda: (c) => c.folio ?? "Sin factura" },
  ]
  const columnasAvisos: Columna<EnvioAviso>[] = [
    { id: "fecha", encabezado: "Fecha", principal: true, celda: (a) => formatoFechaHora(a.fecha) },
    { id: "evento", encabezado: "Evento", celda: (a) => etiquetasEvento[a.evento] ?? a.evento },
    { id: "canal", encabezado: "Canal", celda: (a) => (a.canal === "app" ? "En la app" : "Correo") },
    { id: "estado", encabezado: "Estado", celda: (a) => <InsigniaEstadoEnvio estado={a.estado} /> },
    { id: "error", encabezado: "Error", celda: (a) => a.error ?? "—" },
  ]

  return (
    <>
      <div className="flex flex-col gap-4">
        <Link href={hrefVolver} className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Empresas
        </Link>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-balance break-words">{empresa.nombre}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <InsigniaEstadoCuenta estado={cuenta.estado} />
              <span>Plan {cuenta.plan.nombre}</span>
              <span aria-hidden="true">·</span>
              <span>Alta el {formatoFecha(empresa.alta)}</span>
            </div>
          </div>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full bg-card sm:w-auto">
                Acciones
                <ChevronDown aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              {suspendida ? (
                <DropdownMenuItem onSelect={() => abrir("reactivar")}>
                  <CirclePlay aria-hidden="true" />
                  Reactivar
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => abrir("suspender")} className="text-destructive focus:text-destructive">
                  <Ban aria-hidden="true" className="text-destructive" />
                  Suspender
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => abrir("cambiar_plan")}>
                <Repeat aria-hidden="true" />
                Cambiar plan
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => abrir("extender_prueba")} disabled={cuenta.estado !== "prueba"}>
                <CalendarPlus aria-hidden="true" />
                Extender prueba
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => abrir("pago_manual")}>
                <HandCoins aria-hidden="true" />
                Registrar pago manual
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => abrir("sincronizar")}>
                <RefreshCw aria-hidden="true" />
                Sincronizar con el procesador de pagos
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => abrir("soporte")}>
                <Eye aria-hidden="true" />
                Entrar como soporte
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
      </div>

      <Tabs defaultValue="resumen" className="flex flex-col gap-4">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="w-max">
            <TabsTrigger value="resumen">Resumen</TabsTrigger>
            <TabsTrigger value="miembros">Miembros ({miembros.length})</TabsTrigger>
            <TabsTrigger value="cobros">Cobros</TabsTrigger>
            <TabsTrigger value="avisos">Avisos enviados</TabsTrigger>
            <TabsTrigger value="bitacora">Bitácora</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="resumen" className="grid gap-4 lg:grid-cols-2">
          <Panel titulo="Suscripción">
            <dl className="flex flex-col gap-3">
              <Dato etiqueta="Plan">
                {cuenta.plan.nombre} · {formatoCLP(cuenta.plan.precioMensual)}
                {cuenta.plan.precioMensual ? " al mes" : ""}
              </Dato>
              <Dato etiqueta="Estado">
                <InsigniaEstadoCuenta estado={cuenta.estado} />
              </Dato>
              {suspendida && cuenta.motivoSuspension ? <Dato etiqueta="Motivo de suspensión">{motivosSuspension[cuenta.motivoSuspension]}</Dato> : null}
              {cuenta.estado === "prueba" && cuenta.pruebaDiasRestantes !== undefined ? (
                <Dato etiqueta="Prueba">
                  {cuenta.pruebaDiasRestantes === 1 ? "Queda 1 día" : `Quedan ${cuenta.pruebaDiasRestantes} días`}
                </Dato>
              ) : null}
              <Dato etiqueta={cuenta.estado === "prueba" ? "Fin de la prueba" : "Fin del período"}>{formatoFecha(cuenta.periodoFin)}</Dato>
              <Dato etiqueta="Renovación">{cuenta.cancelarAlFinal ? "Se cancela al final del período" : "Automática"}</Dato>
              <Dato etiqueta="Correo verificado">{cuenta.correoVerificado ? "Sí" : "No"}</Dato>
            </dl>
            {cuenta.ultimoErrorPago ? (
              <p role="note" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive">
                Último error de pago: {cuenta.ultimoErrorPago}
              </p>
            ) : null}
            <div className="flex flex-col gap-3 border-t pt-4">
              <BarraUso etiqueta="Trabajos este mes" usado={cuenta.uso.trabajosMes} limite={cuenta.plan.limites.trabajosMes} />
              <BarraUso etiqueta="Miembros" usado={cuenta.uso.miembros} limite={cuenta.plan.limites.miembros} />
            </div>
          </Panel>
          <Panel titulo="Datos de facturación">
            {facturacion ? (
              <dl className="flex flex-col gap-3">
                <Dato etiqueta="Razón social">{facturacion.razonSocial}</Dato>
                <Dato etiqueta="RUT">
                  <span className="tabular-nums">{facturacion.rut}</span>
                </Dato>
                <Dato etiqueta="Giro">{facturacion.giro}</Dato>
                <Dato etiqueta="Dirección">{facturacion.direccion}</Dato>
                <Dato etiqueta="Comuna">{facturacion.comuna}</Dato>
                <Dato etiqueta="Correo de facturación">
                  <span className="break-all">{facturacion.correoFacturacion}</span>
                </Dato>
              </dl>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">La empresa todavía no ingresa sus datos de facturación.</p>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="miembros">
          {miembros.length ? (
            <TablaResponsiva etiqueta="Miembros de la empresa" filas={miembros} columnas={columnasMiembros} clave={(m) => m.id} />
          ) : (
            <EstadoVacio titulo="Sin miembros" texto="Esta empresa no tiene miembros activos." />
          )}
        </TabsContent>

        <TabsContent value="cobros">
          {cobros.length ? (
            <TablaResponsiva etiqueta="Cobros de la empresa" filas={cobros} columnas={columnasCobros} clave={(c) => c.id} />
          ) : (
            <EstadoVacio titulo="Sin cobros" texto="Todavía no se ha cobrado a esta empresa." />
          )}
        </TabsContent>

        <TabsContent value="avisos">
          {avisos.length ? (
            <TablaResponsiva etiqueta="Avisos enviados a la empresa" filas={avisos} columnas={columnasAvisos} clave={(a) => a.id} />
          ) : (
            <EstadoVacio titulo="Sin avisos enviados" texto="No se le han enviado avisos a esta empresa." />
          )}
        </TabsContent>

        <TabsContent value="bitacora">
          <ListaBitacoraEmpresa entradas={bitacora} />
        </TabsContent>
      </Tabs>

      <DialogoAccion
        idBase="suspender"
        abierto={abierta === "suspender"}
        onCambio={cerrar}
        titulo={`Suspender ${empresa.nombre}`}
        descripcion="Los miembros no podrán crear trabajos ni descargar documentos hasta que reactives la cuenta. Sus datos se conservan."
        textoBoton="Suspender"
        textoPendiente="Suspendiendo…"
        destructivo
        onEnviar={(motivo) => onSuspender({ motivo })}
      />
      <DialogoAccion
        idBase="reactivar"
        abierto={abierta === "reactivar"}
        onCambio={cerrar}
        titulo={`Reactivar ${empresa.nombre}`}
        descripcion="Los miembros vuelven a tener acceso de inmediato con el plan actual."
        textoBoton="Reactivar"
        textoPendiente="Reactivando…"
        onEnviar={(motivo) => onReactivar({ motivo })}
      />
      <DialogoAccion
        idBase="plan"
        abierto={abierta === "cambiar_plan"}
        onCambio={cerrar}
        titulo="Cambiar plan"
        descripcion="El nuevo plan y sus límites rigen desde ahora. El precio se ajusta en el próximo cobro."
        textoBoton="Cambiar plan"
        textoPendiente="Cambiando…"
        valido={planId !== cuenta.plan.id}
        onEnviar={(motivo) => onCambiarPlan({ planId, motivo })}
      >
        <Campo id="plan-nuevo" etiqueta="Nuevo plan">
          <Select value={planId} onValueChange={setPlanId}>
            <SelectTrigger id="plan-nuevo" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {planesDisponibles.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nombre} · {formatoCLP(p.precioMensual)}
                  {p.id === cuenta.plan.id ? " (actual)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Campo>
      </DialogoAccion>
      <DialogoAccion
        idBase="extender"
        abierto={abierta === "extender_prueba"}
        onCambio={cerrar}
        titulo="Extender prueba"
        descripcion={`La prueba termina el ${formatoFecha(cuenta.periodoFin)}.`}
        textoBoton="Extender prueba"
        textoPendiente="Extendiendo…"
        valido={diasValidos}
        onEnviar={(motivo) => onExtenderPrueba({ dias: diasNum, motivo })}
      >
        <Campo id="extender-dias" etiqueta="Días" ayuda="Entre 1 y 60 días.">
          <Input id="extender-dias" type="number" inputMode="numeric" min={1} max={60} step={1} value={dias} onChange={(e) => setDias(e.target.value)} aria-describedby="extender-dias-ayuda" aria-invalid={!diasValidos || undefined} />
        </Campo>
      </DialogoAccion>
      <DialogoAccion
        idBase="pago"
        abierto={abierta === "pago_manual"}
        onCambio={cerrar}
        titulo="Registrar pago manual"
        descripcion="Úsalo cuando la empresa pagó por fuera del procesador de pagos. El pago queda como cobro manual."
        textoBoton="Registrar pago"
        textoPendiente="Registrando…"
        valido={pagoValido}
        onEnviar={(motivo) => onRegistrarPago({ ...pago, motivo })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="pago-monto" etiqueta="Monto en CLP" ayuda={pago.monto ? formatoCLP(pago.monto) : "Solo dígitos, sin puntos."}>
            <Input id="pago-monto" inputMode="numeric" value={pago.monto} onChange={(e) => setPago((p) => ({ ...p, monto: e.target.value.replace(/\D/g, "") }))} aria-describedby="pago-monto-ayuda" />
          </Campo>
          <Campo id="pago-fecha" etiqueta="Fecha del pago">
            <Input id="pago-fecha" type="date" value={pago.fecha} onChange={(e) => setPago((p) => ({ ...p, fecha: e.target.value }))} />
          </Campo>
          <Campo id="pago-medio" etiqueta="Medio">
            <Select value={pago.medio} onValueChange={(v) => setPago((p) => ({ ...p, medio: v as MedioPago }))}>
              <SelectTrigger id="pago-medio" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(mediosPago) as MedioPago[]).map((m) => (
                  <SelectItem key={m} value={m}>
                    {mediosPago[m]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo id="pago-periodo" etiqueta="Período que paga">
            <Input id="pago-periodo" type="month" value={pago.periodo} onChange={(e) => setPago((p) => ({ ...p, periodo: e.target.value }))} />
          </Campo>
        </div>
      </DialogoAccion>
      <DialogoAccion
        idBase="sincronizar"
        abierto={abierta === "sincronizar"}
        onCambio={cerrar}
        titulo="Sincronizar con el procesador de pagos"
        descripcion="Trae el estado de la suscripción y de los cobros desde el procesador de pagos. Si hay diferencias, el procesador manda."
        textoBoton="Sincronizar"
        textoPendiente="Sincronizando…"
        onEnviar={(motivo) => onSincronizar({ motivo })}
      />
      <DialogoAccion
        idBase="soporte"
        abierto={abierta === "soporte"}
        onCambio={cerrar}
        titulo="Entrar como soporte"
        advertencia="Entrarás en modo solo lectura por 30 minutos. La empresa verá este ingreso y su motivo en su bitácora."
        textoBoton="Entrar como soporte"
        textoPendiente="Entrando…"
        onEnviar={(motivo) => onEntrarSoporte({ motivo })}
      />
    </>
  )
}

function ListaBitacoraEmpresa({ entradas }: { entradas: EntradaBitacora[] }) {
  if (!entradas.length) return <EstadoVacio titulo="Sin registros" texto="Ningún operador ha hecho cambios en esta empresa." />
  return (
    <ol className="flex flex-col divide-y rounded-lg border bg-card">
      {entradas.map((e) => (
        <li key={e.id} className="flex flex-col gap-1 px-4 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p>
              <span className="font-medium">{e.quien}</span> {e.accion.toLocaleLowerCase("es-CL")}
            </p>
            <time dateTime={e.fecha} className="text-xs text-muted-foreground tabular-nums">
              {formatoFechaHora(e.fecha)}
            </time>
          </div>
          <p className="text-muted-foreground">{e.detalle}</p>
          {e.motivo ? <p className="text-muted-foreground">Motivo: {e.motivo}</p> : null}
        </li>
      ))}
    </ol>
  )
}
