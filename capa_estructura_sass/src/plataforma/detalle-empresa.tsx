"use client";

/**
 * Detalle de una empresa (RF-15, RF-16, RF-17, desde `v0/plataforma`): encabezado, menú «Acciones» según el estado,
 * pestañas Resumen, Miembros, Cobros, Avisos enviados y Bitácora, y un diálogo con motivo obligatorio por acción (RN-04).
 * Una cuenta suspendida conserva ver, descargar y exportar (RN-02): el texto de suspender no dice lo contrario.
 */
import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Ban, CalendarPlus, ChevronDown, CirclePlay, Eye, HandCoins, Moon, RefreshCw, Repeat, type LucideIcon } from "lucide-react";
import { ROTULOS_PERFIL_INTERNACIONAL, type AuditEvent, type AvisoConsola, type Cobro, type DetalleEmpresa as DatosDetalle, type Plan } from "@capabase/core/client";

import { ListaVacia } from "../comun/estados-lista";
import { etiquetaRol } from "../comun/roles";
import { claveDia, formatoCLP, formatoFecha, formatoFechaHora, formatoFechaLarga, formatoMonto, formatoPeriodo } from "../lib/formato";
import { Button } from "../ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { CampoConEtiqueta } from "./comunes";
import { DialogoAccion } from "./dialogo-accion";
import { etiquetaCanal, etiquetaMotivoSuspension, InsigniaEstadoCobro, InsigniaEstadoCuenta, InsigniaEstadoEnvio } from "./insignias";
import { precioNeto } from "./lista-planes";
import { accionesDisponibles, type AccionEmpresa } from "./secciones";
import { type Columna, TablaResponsiva } from "./tabla-responsiva";

export interface ConMotivo {
  motivo: string;
}
export type MedioPago = "transferencia" | "deposito" | "otro";
export interface DatosPagoManual extends ConMotivo {
  monto: string;
  fecha: string;
  medio: MedioPago;
  periodo: string;
}

export interface DetalleEmpresaProps {
  datos: DatosDetalle;
  planes: Plan[];
  hrefVolver: string;
  onSuspender: (d: ConMotivo) => Promise<void>;
  onReactivar: (d: ConMotivo) => Promise<void>;
  onCambiarPlan: (d: ConMotivo & { planId: string }) => Promise<void>;
  onExtenderPrueba: (d: ConMotivo & { dias: number }) => Promise<void>;
  onRegistrarPago: (d: DatosPagoManual) => Promise<void>;
  onSincronizar: (d: ConMotivo) => Promise<void>;
  onEntrarSoporte: (d: ConMotivo) => Promise<void>;
  /** #67 RF-80: habilita o deshabilita el trabajo nocturno; si lanza, el rótulo no cambia. */
  onTrabajoNocturno: (d: ConMotivo & { habilitado: boolean }) => Promise<void>;
  /** La unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`); sin ella, «trabajos» (RF-56). */
  jobNounPlural?: string;
}

const iconoAccion: Record<AccionEmpresa, LucideIcon> = {
  suspender: Ban,
  reactivar: CirclePlay,
  cambiar_plan: Repeat,
  extender_prueba: CalendarPlus,
  pago_manual: HandCoins,
  sincronizar: RefreshCw,
  soporte: Eye,
};

const mediosPago: Record<MedioPago, string> = { transferencia: "Transferencia", deposito: "Depósito", otro: "Otro" };

/** Avisos de una cuenta con cobro automático activo (issue #92, literales) */
const AVISO_SUSPENDER_COBRO = "El cobro automático sigue activo en la pasarela. Suspender no lo detiene.";
const AVISO_PAGO_COBRO = "Esta cuenta tiene un cobro automático activo.";

/** Hoy en Chile, «AAAA-MM-DD». */
const hoy = () => claveDia(new Date());

/**
 * El pago manual parte con el total con IVA del plan vigente, tal como lo entrega el servidor (RF-57 · respuesta P2); sin
 * ese total, vacío: la pantalla nunca lo calcula ni propone el neto. El operador lo puede cambiar.
 */
function pagoInicial(plan: Plan | null): Omit<DatosPagoManual, "motivo"> {
  const fecha = hoy();
  return { monto: plan?.precioTotal ?? "", fecha, medio: "transferencia", periodo: fecha.slice(0, 7) };
}
function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="min-w-0 text-sm font-medium break-words sm:text-right">{children}</dd>
    </div>
  );
}

function BarraUso({ etiqueta, usado, limite }: { etiqueta: string; usado: number; limite: number | null }) {
  const pct = limite && limite > 0 ? Math.min(100, Math.round((usado / limite) * 100)) : 0;
  const tono = pct >= 100 ? "bg-destructive" : pct >= 90 ? "bg-warning" : "bg-primary";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{etiqueta}</span>
        <span className="font-medium tabular-nums">{limite === null ? usado : `${usado}/${limite}`}</span>
      </div>
      {limite !== null ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={etiqueta} aria-valuemin={0} aria-valuemax={limite} aria-valuenow={usado}>
          <div className={`h-full rounded-full ${tono}`} style={{ width: `${pct}%` }} />
        </div>
      ) : null}
    </div>
  );
}

function Panel({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

type Miembro = DatosDetalle["miembros"][number];

const columnasMiembros: Columna<Miembro>[] = [
  { id: "nombre", encabezado: "Nombre", principal: true, celda: (m) => m.nombre },
  { id: "email", encabezado: "Correo", celda: (m) => <span className="break-all">{m.email}</span> },
  { id: "rol", encabezado: "Rol", celda: (m) => etiquetaRol[m.rol] ?? m.rol },
  { id: "ultimo", encabezado: "Último ingreso", celda: (m) => (m.ultimoIngreso ? formatoFechaHora(m.ultimoIngreso) : "Nunca ha entrado") },
];
const columnasCobros: Columna<Cobro>[] = [
  { id: "fecha", encabezado: "Fecha", principal: true, celda: (c) => formatoFechaLarga(c.fecha) },
  { id: "periodo", encabezado: "Período", celda: (c) => (c.periodo ? formatoPeriodo(c.periodo) : "Sin período") },
  { id: "monto", encabezado: "Monto", alinear: "derecha", celda: (c) => formatoMonto(c.monto, c.moneda) },
  { id: "estado", encabezado: "Estado", celda: (c) => <InsigniaEstadoCobro estado={c.estado} /> },
  { id: "folio", encabezado: "Folio", celda: (c) => c.factura?.folio ?? <span className="text-muted-foreground">Sin factura</span> },
];
const columnasAvisos: Columna<AvisoConsola>[] = [
  { id: "fecha", encabezado: "Fecha", principal: true, celda: (a) => formatoFechaHora(a.fecha) },
  { id: "evento", encabezado: "Evento", celda: (a) => a.evento },
  { id: "canal", encabezado: "Canal", celda: (a) => etiquetaCanal(a.canal) },
  { id: "estado", encabezado: "Estado", celda: (a) => <InsigniaEstadoEnvio estado={a.estado} /> },
  { id: "error", encabezado: "Error", className: "lg:whitespace-normal", celda: (a) => a.error ?? <span className="text-muted-foreground">Sin error</span> },
];

export function DetalleEmpresa({
  datos,
  planes,
  hrefVolver,
  onSuspender,
  onReactivar,
  onCambiarPlan,
  onExtenderPrueba,
  onRegistrarPago,
  onSincronizar,
  onEntrarSoporte,
  onTrabajoNocturno,
  jobNounPlural = "trabajos",
}: DetalleEmpresaProps) {
  const unidad = jobNounPlural.trim() || "trabajos";
  const { empresa, suscripcion, plan, perfilFacturacion: facturacion, uso, limites, miembros, cobros, avisos, bitacora } = datos;
  // #92: la regla es del núcleo (`cobroAutomatico`); la pantalla solo avisa en suspender y en registrar pago
  const cobroAutomatico = datos.cobroAutomatico === true;
  const [abierta, setAbierta] = React.useState<AccionEmpresa | null>(null);
  const [planId, setPlanId] = React.useState(suscripcion.planId);
  const [dias, setDias] = React.useState("7");
  const [pago, setPago] = React.useState(() => pagoInicial(plan));
  // #67 RF-80: el trabajo nocturno lo habilita o deshabilita el operador con motivo; la acción la hace el contenedor
  // (`onTrabajoNocturno`) y, tras el éxito, cambia su rótulo sin recargar la página
  const [nocturno, setNocturno] = React.useState(datos.trabajoNocturno === true);
  const [nocheAbierta, setNocheAbierta] = React.useState(false);
  React.useEffect(() => setNocturno(datos.trabajoNocturno === true), [datos.trabajoNocturno]);
  const accionNoche = nocturno ? "Deshabilitar trabajo nocturno" : "Habilitar trabajo nocturno";

  function abrir(a: AccionEmpresa) {
    if (a === "cambiar_plan") setPlanId(suscripcion.planId);
    if (a === "extender_prueba") setDias("7");
    if (a === "pago_manual") setPago(pagoInicial(plan));
    setAbierta(a);
  }

  const cerrar = (v: boolean) => {
    if (!v) setAbierta(null);
  };
  const estado = suscripcion.estado;
  const suspendida = estado === "suspendida";
  const diasValidos = /^\d{1,2}$/.test(dias) && Number.parseInt(dias, 10) >= 1 && Number.parseInt(dias, 10) <= 60;
  const pagoValido = /^0*[1-9]\d*$/.test(pago.monto) && /^\d{4}-\d{2}-\d{2}$/.test(pago.fecha) && /^\d{4}-\d{2}$/.test(pago.periodo);
  const planesDisponibles = planes.filter((p) => p.visible || p.id === suscripcion.planId);

  return (
    <>
      <div className="flex flex-col gap-4">
        <Link
          href={hrefVolver}
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Empresas
        </Link>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-balance break-words">{empresa.nombre}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <InsigniaEstadoCuenta estado={estado} />
              <span>{plan ? `Plan ${plan.nombre}` : "Sin plan"}</span>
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
            <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-2rem)]">
              {accionesDisponibles(estado).map((a) => {
                const Icono = iconoAccion[a.accion];
                const peligro = a.accion === "suspender";
                return (
                  <React.Fragment key={a.accion}>
                    {a.accion === "soporte" ? <DropdownMenuSeparator /> : null}
                    <DropdownMenuItem
                      disabled={a.deshabilitada}
                      onSelect={() => abrir(a.accion)}
                      className={peligro ? "text-destructive focus:text-destructive" : undefined}
                    >
                      <Icono aria-hidden="true" className={peligro ? "text-destructive" : undefined} />
                      {a.etiqueta}
                    </DropdownMenuItem>
                  </React.Fragment>
                );
              })}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setNocheAbierta(true)}>
                <Moon aria-hidden="true" />
                {accionNoche}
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
                {plan ? `${plan.nombre} · ${precioNeto(plan.precioMensual)}${plan.precioMensual ? " al mes" : ""}` : "Sin plan"}
              </Dato>
              <Dato etiqueta="Estado">
                <InsigniaEstadoCuenta estado={estado} />
              </Dato>
              {suspendida && suscripcion.suspendidaPor ? (
                <Dato etiqueta="Motivo de suspensión">{etiquetaMotivoSuspension[suscripcion.suspendidaPor] ?? suscripcion.suspendidaPor}</Dato>
              ) : null}
              {estado === "prueba" ? (
                <Dato etiqueta="Fin de la prueba">{formatoFecha(suscripcion.pruebaHasta)}</Dato>
              ) : (
                <Dato etiqueta="Fin del período">{formatoFecha(suscripcion.periodoFin)}</Dato>
              )}
              <Dato etiqueta="Renovación">{suscripcion.cancelarAlFinal ? "Se cancela al final del período" : "Automática"}</Dato>
            </dl>
            {suscripcion.motivoMora ? (
              <p role="note" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm leading-relaxed text-destructive">
                Último error de pago: {suscripcion.motivoMora}
              </p>
            ) : null}
            <div className="flex flex-col gap-3 border-t pt-4">
              <BarraUso etiqueta={`${unidad.charAt(0).toUpperCase()}${unidad.slice(1)} este mes`} usado={uso.trabajosMes} limite={limites?.trabajosMes ?? null} />
              <BarraUso etiqueta="Miembros" usado={uso.miembros} limite={limites?.miembros ?? null} />
            </div>
          </Panel>
          <Panel titulo="Datos de facturación">
            {facturacion ? (
              <dl className="flex flex-col gap-3">
                <Dato etiqueta="Razón social">{facturacion.razonSocial || "______"}</Dato>
                <Dato etiqueta="RUT">
                  <span className="tabular-nums">{facturacion.rut || "______"}</span>
                </Dato>
                <Dato etiqueta="Giro">{facturacion.giro || "______"}</Dato>
                <Dato etiqueta="Dirección">{facturacion.direccion || "______"}</Dato>
                <Dato etiqueta="Comuna">{facturacion.comuna || "______"}</Dato>
                <Dato etiqueta="Correo de facturación">
                  <span className="break-all">{facturacion.correoFacturacion || "______"}</span>
                </Dato>
                {/* los datos de una empresa de fuera de Chile, si los guardó (RF-44 · respuesta P2) */}
                {facturacion.pais !== undefined ? <Dato etiqueta={ROTULOS_PERFIL_INTERNACIONAL.pais}>{facturacion.pais || "______"}</Dato> : null}
                {facturacion.nombreLegal !== undefined ? (
                  <Dato etiqueta={ROTULOS_PERFIL_INTERNACIONAL.nombreLegal}>{facturacion.nombreLegal || "______"}</Dato>
                ) : null}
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
            <ListaVacia titulo="Sin miembros" texto="Esta empresa no tiene miembros activos." />
          )}
        </TabsContent>

        <TabsContent value="cobros">
          {cobros.length ? (
            <TablaResponsiva etiqueta="Cobros de la empresa" filas={cobros} columnas={columnasCobros} clave={(c) => c.id} />
          ) : (
            <ListaVacia titulo="Sin cobros" texto="Todavía no se ha cobrado a esta empresa." />
          )}
        </TabsContent>

        <TabsContent value="avisos">
          {avisos.length ? (
            <TablaResponsiva etiqueta="Avisos enviados a la empresa" filas={avisos} columnas={columnasAvisos} clave={(a) => a.id} />
          ) : (
            <ListaVacia titulo="Sin avisos enviados" texto="No se le han enviado avisos a esta empresa." />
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
        descripcion="Los miembros no podrán crear trabajos hasta que reactives la cuenta. Sus datos se conservan."
        advertencia={cobroAutomatico ? AVISO_SUSPENDER_COBRO : undefined}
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
        valido={planId !== "" && planId !== suscripcion.planId}
        onEnviar={(motivo) => onCambiarPlan({ planId, motivo })}
      >
        <CampoConEtiqueta id="plan-nuevo" etiqueta="Nuevo plan">
          <Select value={planId} onValueChange={setPlanId}>
            <SelectTrigger id="plan-nuevo" className="w-full">
              <SelectValue placeholder="Elige un plan" />
            </SelectTrigger>
            <SelectContent>
              {planesDisponibles.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nombre} · {precioNeto(p.precioMensual)}
                  {p.id === suscripcion.planId ? " (actual)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CampoConEtiqueta>
      </DialogoAccion>
      <DialogoAccion
        idBase="extender"
        abierto={abierta === "extender_prueba"}
        onCambio={cerrar}
        titulo="Extender prueba"
        descripcion={`La prueba termina el ${formatoFecha(suscripcion.pruebaHasta)}.`}
        textoBoton="Extender prueba"
        textoPendiente="Extendiendo…"
        valido={diasValidos}
        onEnviar={(motivo) => onExtenderPrueba({ dias: Number.parseInt(dias, 10), motivo })}
      >
        <CampoConEtiqueta id="extender-dias" etiqueta="Días" ayuda="Entre 1 y 60 días.">
          <Input
            id="extender-dias"
            inputMode="numeric"
            value={dias}
            onChange={(e) => setDias(e.target.value.replace(/\D/g, "").slice(0, 2))}
            aria-describedby="extender-dias-ayuda"
            aria-invalid={!diasValidos || undefined}
          />
        </CampoConEtiqueta>
      </DialogoAccion>
      <DialogoAccion
        idBase="pago"
        abierto={abierta === "pago_manual"}
        onCambio={cerrar}
        titulo="Registrar pago manual"
        descripcion="Úsalo cuando la empresa pagó por fuera del procesador de pagos. El pago queda como cobro manual."
        advertencia={cobroAutomatico ? AVISO_PAGO_COBRO : undefined}
        textoBoton="Registrar pago"
        textoPendiente="Registrando…"
        valido={pagoValido}
        onEnviar={(motivo) => onRegistrarPago({ ...pago, motivo })}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoConEtiqueta id="pago-monto" etiqueta="Monto en CLP" ayuda={pago.monto ? formatoCLP(pago.monto) : "Solo dígitos, sin puntos."}>
            <Input
              id="pago-monto"
              inputMode="numeric"
              value={pago.monto}
              onChange={(e) => setPago((p) => ({ ...p, monto: e.target.value.replace(/\D/g, "") }))}
              aria-describedby="pago-monto-ayuda"
            />
          </CampoConEtiqueta>
          <CampoConEtiqueta id="pago-fecha" etiqueta="Fecha del pago">
            <Input id="pago-fecha" type="date" value={pago.fecha} onChange={(e) => setPago((p) => ({ ...p, fecha: e.target.value }))} />
          </CampoConEtiqueta>
          <CampoConEtiqueta id="pago-medio" etiqueta="Medio">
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
          </CampoConEtiqueta>
          <CampoConEtiqueta id="pago-periodo" etiqueta="Período que paga">
            <Input id="pago-periodo" type="month" value={pago.periodo} onChange={(e) => setPago((p) => ({ ...p, periodo: e.target.value }))} />
          </CampoConEtiqueta>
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
        textoBoton="Entrar"
        textoPendiente="Entrando…"
        onEnviar={(motivo) => onEntrarSoporte({ motivo })}
      />
      <DialogoAccion
        idBase="trabajo-nocturno"
        abierto={nocheAbierta}
        onCambio={setNocheAbierta}
        titulo={accionNoche}
        textoBoton={accionNoche}
        textoPendiente="Guardando…"
        onEnviar={async (motivo) => {
          const habilitado = !nocturno;
          await onTrabajoNocturno({ habilitado, motivo });
          setNocturno(habilitado);
        }}
      />
    </>
  );
}

function ListaBitacoraEmpresa({ entradas }: { entradas: AuditEvent[] }) {
  if (!entradas.length) return <ListaVacia titulo="Sin registros" texto="Ningún operador ha hecho cambios en esta empresa." />;
  return (
    <ol className="flex flex-col divide-y rounded-lg border bg-card">
      {entradas.map((e, i) => (
        <li key={`${e.at}-${i}`} className="flex flex-col gap-1 px-4 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className="min-w-0 break-words">
              <span className="font-medium">{e.by}</span> · {e.action}
            </p>
            <time dateTime={e.at} className="text-xs text-muted-foreground tabular-nums">
              {formatoFechaHora(e.at)}
            </time>
          </div>
          {e.detail ? <p className="break-words text-muted-foreground">{e.detail}</p> : null}
        </li>
      ))}
    </ol>
  );
}
