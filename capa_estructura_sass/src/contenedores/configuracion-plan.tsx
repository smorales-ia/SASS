"use client";

/**
 * Contenedor de `/configuracion/plan` (RF-39): el plan, el estado y el uso de la cuenta para todos; para un
 * administrador, además, los planes, contratar, cambiar, cancelar o reanudar y el historial de cobros. El servidor decide
 * (403 a los demás roles en las rutas de admin, que ni se piden): tras cada acción correcta se vuelve a leer la cuenta.
 */
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api, type CobroHistorial, type Cuenta, type Plan, type RespuestaPerfilFacturacion } from "@capabase/core/client";

import { AvisoSoloAdmin } from "../componentes/configuracion/configuracion-marco";
import { ListaError, useCarga } from "../comun/estados-lista";
import { guardarArchivo } from "../comun/guardar-archivo";
import { mensajeDeError } from "../comun/use-accion";
import {
  AvisoVueltaPago,
  DialogoCambiarPlan,
  DialogoCancelar,
  DialogoContratar,
  DialogoInstrucciones,
  HistorialDeCobros,
  PlanActual,
  PlanActualSkeleton,
  SelectorDePlanes,
  UsoDelPlan,
  UsoDelPlanSkeleton,
} from "../componentes/plan";
import { formatoFechaLarga } from "../lib/formato";

const EMPRESA_HREF = "/configuracion/empresa";
const EQUIPO_HREF = "/configuracion/equipo";

async function cargar() {
  const [sesion, pack, cuenta] = await Promise.all([api.me(), api.pack(), api.account()]);
  // la unidad del cupo es la del pack (RF-56); un pack sin ella deja «trabajos»
  const jobNounPlural = pack.branding.jobNoun?.plural?.trim() || "trabajos";
  return { sesion, productName: pack.branding.productName, jobNounPlural, cuenta };
}

/**
 * Los datos de facturación con texto: la misma regla con que el núcleo deja contratar (RF-19). Con el perfil
 * internacional (Lemon Squeezy, RF-44 · respuesta P2), `pais`, `nombreLegal`, dirección y correo; si no, los seis chilenos.
 */
function perfilCompleto(perfil: RespuestaPerfilFacturacion): boolean {
  const exigidos = perfil.internacional
    ? [perfil.pais, perfil.nombreLegal, perfil.direccion, perfil.correoFacturacion]
    : [perfil.razonSocial, perfil.rut, perfil.giro, perfil.direccion, perfil.comuna, perfil.correoFacturacion];
  return exigidos.every((campo) => typeof campo === "string" && campo.trim() !== "");
}

/** La pantalla mientras se lee la cuenta. */
export function PlanCargando() {
  return (
    <div role="status" aria-label="Cargando tu plan" className="flex flex-col gap-6">
      <PlanActualSkeleton />
      <UsoDelPlanSkeleton />
    </div>
  );
}

export function PaginaPlan() {
  const parametros = useSearchParams();
  const [pago, setPago] = React.useState(parametros?.get("pago") ?? null);
  const { estado, recargar, actualizar } = useCarga(cargar);

  if (estado.tipo === "cargando") return <PlanCargando />;
  if (estado.tipo === "error") return <ListaError mensaje={estado.mensaje} onReintentar={recargar} />;

  const { sesion, productName, jobNounPlural, cuenta } = estado.datos;
  const esAdmin = sesion.user.role === "admin";

  /** Vuelve a leer la cuenta tras una acción: lo que se ve es lo que dice el servidor. */
  async function recargarCuenta() {
    try {
      const nueva = await api.account();
      actualizar((d) => ({ ...d, cuenta: nueva }));
    } catch (e) {
      toast.error(mensajeDeError(e));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AvisoVueltaPago pago={pago} onCerrar={() => setPago(null)} />
      {esAdmin ? (
        <PlanAdmin productName={productName} jobNounPlural={jobNounPlural} cuenta={cuenta} recargarCuenta={recargarCuenta} />
      ) : (
        <>
          <AvisoSoloAdmin />
          <PlanActual productName={productName} cuenta={cuenta} />
          {cuenta.limites ? <UsoDelPlan uso={cuenta.uso} limites={cuenta.limites} jobNounPlural={jobNounPlural} /> : null}
        </>
      )}
    </div>
  );
}

type Eleccion = { open: boolean; plan: Plan | null };

function PlanAdmin({
  productName,
  jobNounPlural,
  cuenta,
  recargarCuenta,
}: {
  productName: string;
  jobNounPlural: string;
  cuenta: Cuenta;
  recargarCuenta: () => Promise<void>;
}) {
  const planes = useCarga<Plan[]>(() => api.plans());
  const cobros = useCarga<CobroHistorial[]>(() => api.payments());
  const perfil = useCarga<RespuestaPerfilFacturacion>(() => api.billingProfile());

  const [contratar, setContratar] = React.useState<Eleccion>({ open: false, plan: null });
  const [cambiar, setCambiar] = React.useState<Eleccion>({ open: false, plan: null });
  const [cancelarAbierto, setCancelarAbierto] = React.useState(false);
  const [instrucciones, setInstrucciones] = React.useState<{ open: boolean; plan: Plan | null; texto: string }>({
    open: false,
    plan: null,
    texto: "",
  });

  // Con la cuenta en curso, cualquier plan se cambia; en prueba o suspendida se contrata (ninguno es «Tu plan»). Si el
  // servidor dice que se puede volver a contratar (la pasarela canceló la suscripción pagada), también se contrata.
  const enCurso = (cuenta.estado === "activa" || cuenta.estado === "pago_pendiente") && !cuenta.volverAContratar;
  // Sin leer aún el perfil (o si falló la lectura) se deja seguir: el núcleo igual responde 400 si faltan datos.
  const completo = perfil.estado.tipo === "listo" ? perfilCompleto(perfil.estado.datos) : true;

  function elegir(plan: Plan) {
    if (enCurso) setCambiar({ open: true, plan });
    else setContratar({ open: true, plan });
  }

  /** Plan sin precio en prueba o suspendida: se contrata directo y se muestran las instrucciones del pago manual. */
  async function contactar(plan: Plan) {
    const inicio = await api.subscribe(plan.id);
    if (inicio.tipo === "redirigir") window.location.assign(inicio.url);
    else setInstrucciones({ open: true, plan, texto: inicio.texto });
  }

  return (
    <>
      <PlanActual
        productName={productName}
        cuenta={cuenta}
        onReanudar={async () => {
          await api.resumePlan();
          toast.success("Reanudamos tu plan.");
          void recargarCuenta();
        }}
        onAbrirCancelar={() => setCancelarAbierto(true)}
      />
      {cuenta.limites ? <UsoDelPlan uso={cuenta.uso} limites={cuenta.limites} jobNounPlural={jobNounPlural} /> : null}

      <SelectorDePlanes
        jobNounPlural={jobNounPlural}
        productName={productName}
        planes={planes.estado.tipo === "listo" ? planes.estado.datos : []}
        planActualId={enCurso ? cuenta.plan?.id : undefined}
        cargando={planes.estado.tipo === "cargando"}
        error={planes.estado.tipo === "error" ? planes.estado.mensaje : null}
        onReintentar={planes.recargar}
        onElegir={elegir}
        onContactar={enCurso ? undefined : contactar}
      />

      <HistorialDeCobros
        cobros={cobros.estado.tipo === "listo" ? cobros.estado.datos : []}
        cargando={cobros.estado.tipo === "cargando"}
        error={cobros.estado.tipo === "error" ? cobros.estado.mensaje : null}
        onReintentar={cobros.recargar}
        onDescargarFactura={async (cobro) => {
          const pdf = await api.paymentInvoice(cobro.id);
          guardarArchivo(pdf, `factura-${cobro.folio ?? cobro.id}.pdf`);
        }}
      />

      <DialogoContratar
        open={contratar.open}
        onOpenChange={(open) => setContratar((c) => ({ ...c, open }))}
        productName={productName}
        plan={contratar.plan}
        perfilCompleto={completo}
        internacional={perfil.estado.tipo === "listo" && perfil.estado.datos.internacional === true}
        empresaHref={EMPRESA_HREF}
        jobNounPlural={jobNounPlural}
        onContratar={(plan) => api.subscribe(plan.id)}
      />

      <DialogoInstrucciones
        open={instrucciones.open}
        onOpenChange={(open) => setInstrucciones((i) => ({ ...i, open }))}
        plan={instrucciones.plan}
        texto={instrucciones.texto}
      />

      <DialogoCambiarPlan
        open={cambiar.open}
        onOpenChange={(open) => setCambiar((c) => ({ ...c, open }))}
        planActual={cuenta.plan}
        planNuevo={cambiar.plan}
        periodoFin={cuenta.periodoFin}
        miembrosActuales={cuenta.uso.miembros}
        miembrosHref={EQUIPO_HREF}
        jobNounPlural={jobNounPlural}
        onCambiar={async (plan) => {
          await api.changePlan(plan.id);
          toast.success(
            cuenta.periodoFin
              ? `Programamos el cambio al plan ${plan.nombre} desde el ${formatoFechaLarga(cuenta.periodoFin)}.`
              : `Programamos el cambio al plan ${plan.nombre}.`,
          );
          void recargarCuenta();
        }}
      />

      <DialogoCancelar
        open={cancelarAbierto}
        onOpenChange={setCancelarAbierto}
        periodoFin={cuenta.periodoFin}
        sinReanudar={cuenta.sinReanudar === true}
        onCancelar={async () => {
          await api.cancelPlan();
          toast.success("Cancelaste tu plan. Seguirá activo hasta el fin del período.");
          void recargarCuenta();
        }}
      />
    </>
  );
}
