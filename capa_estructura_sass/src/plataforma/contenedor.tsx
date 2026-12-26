"use client";

/**
 * Contenedor de la consola del operador (RF-41): monta cada pantalla de `/plataforma/**` con el SDK del núcleo a través
 * del controlador. Fuera de entrar y del alta, lo primero es `GET plataforma/me`: sin sesión de operador (401) lleva a
 * entrar sin leer la sección, y una lectura o acción que más tarde responde 401 también (respuesta RF-35 · P2). El
 * `challenge` y el token del alta viven solo en memoria. Monta su propio `Toaster`: `/plataforma` va fuera de la app.
 */
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { api, type DatosAltaOperador, type FiltroCobros, type FiltroEmpresas, type OperadorActual } from "@capabase/core/client";

import { ListaCargando, ListaError, useCarga } from "../comun/estados-lista";
import { MensajeError } from "../comun/piezas";
import { Toaster } from "../ui/sonner";
import { AltaOperador } from "./alta-operador";
import { BitacoraPlataforma } from "./bitacora-plataforma";
import { ConsolaPlataforma } from "./consola-plataforma";
import { crearControlador, ENLACE_VENCIDO, type ControladorPlataforma, type Resultado } from "./controlador";
import { DetalleEmpresa } from "./detalle-empresa";
import { EntrarOperador, MarcoAcceso } from "./entrar-operador";
import { ListaCobros } from "./lista-cobros";
import { ListaContactos } from "./lista-contactos";
import { ListaEmpresas } from "./lista-empresas";
import { ListaEnviosAvisos } from "./lista-envios-avisos";
import { ListaOperadores } from "./lista-operadores";
import { ListaPlanes } from "./lista-planes";
import { ResumenPlataforma } from "./resumen-plataforma";
import { BASE_PLATAFORMA, hrefPlataforma, seccionDe, type PantallaPlataforma } from "./secciones";

export interface ContenedorPlataformaProps {
  pantalla: PantallaPlataforma;
  /** Inicio del nicho: a donde lleva «Entrar como soporte» (respuesta RF-41 · P3). */
  hrefInicio: string;
}

type Navegar = (destino: string) => void;

interface Herramientas {
  c: ControladorPlataforma;
  /** Abre una lectura: devuelve sus datos o, si falla, lanza su error (y con 401 lleva a entrar). */
  leer: <T>(resultado: Promise<Resultado<T>>) => Promise<T>;
  /** Cierra una acción: muestra su aviso o lanza su error para que el diálogo lo muestre (y con 401 lleva a entrar). */
  hecho: <T>(resultado: Promise<Resultado<T>>) => Promise<Resultado<T> & { ok: true }>;
  ir: Navegar;
}

const lista = <T,>(datos: T[] | undefined | null): T[] => (Array.isArray(datos) ? datos : []);

function useHerramientas(c: ControladorPlataforma): Herramientas {
  const router = useRouter();
  return React.useMemo(() => {
    const salir = (destino: string) => router.replace(destino);
    return {
      c,
      ir: (destino: string) => router.push(destino),
      async leer<T>(resultado: Promise<Resultado<T>>): Promise<T> {
        const r = await resultado;
        if (r.ok) return r.datos as T;
        if (r.destino) salir(r.destino);
        throw new Error(r.error);
      },
      async hecho<T>(resultado: Promise<Resultado<T>>): Promise<Resultado<T> & { ok: true }> {
        const r = await resultado;
        if (!r.ok) {
          if (r.destino) salir(r.destino);
          throw new Error(r.error);
        }
        if (r.aviso) toast.success(r.aviso);
        return r;
      },
    };
  }, [c, router]);
}

/** El nombre del producto (`api.pack()`); mientras llega o si falla, vacío. */
function useProducto(c: ControladorPlataforma): string {
  const [nombre, setNombre] = React.useState("");
  const iniciada = React.useRef(false);
  React.useEffect(() => {
    if (iniciada.current) return;
    iniciada.current = true;
    void c.cargarProducto().then((r) => {
      if (r.ok && r.datos) setNombre(r.datos);
    });
  }, [c]);
  return nombre;
}

/** La unidad del cupo del pack (RF-56); mientras llega o si falla, «trabajos». */
function useUnidad(c: ControladorPlataforma): string {
  const [unidad, setUnidad] = React.useState("trabajos");
  const iniciada = React.useRef(false);
  React.useEffect(() => {
    if (iniciada.current) return;
    iniciada.current = true;
    void c.cargarUnidad().then((r) => {
      if (r.ok && r.datos) setUnidad(r.datos);
    });
  }, [c]);
  return unidad;
}

export function ContenedorPlataforma({ pantalla, hrefInicio }: ContenedorPlataformaProps) {
  const c = React.useMemo(() => crearControlador(api, { hrefInicio }), [hrefInicio]);
  const h = useHerramientas(c);
  const productName = useProducto(c);

  let contenido: React.ReactNode;
  if (pantalla.tipo === "entrar") contenido = <PantallaEntrar h={h} productName={productName} />;
  else if (pantalla.tipo === "alta") contenido = <PantallaAlta h={h} productName={productName} />;
  else contenido = <Consola h={h} pantalla={pantalla} productName={productName} />;

  return (
    <>
      {contenido}
      <Toaster position="top-center" />
    </>
  );
}

// ───────────────────────── sin sesión: entrar y alta ─────────────────────────

function PantallaEntrar({ h, productName }: { h: Herramientas; productName: string }) {
  /** El `challenge` del paso 1: solo en memoria, nunca en el navegador. */
  const challenge = React.useRef("");
  return (
    <EntrarOperador
      productName={productName}
      onEntrar={async (d) => {
        const r = await h.c.entrar(d);
        if (!r.ok) throw new Error(r.error);
        challenge.current = r.datos?.challenge ?? "";
      }}
      onVerificar={async ({ codigo }) => {
        const r = await h.c.verificar(challenge.current, codigo);
        if (!r.ok) throw new Error(r.error);
        h.ir(r.destino ?? BASE_PLATAFORMA);
      }}
    />
  );
}

type EstadoAlta = { tipo: "cargando" } | { tipo: "error"; mensaje: string } | { tipo: "listo"; datos: DatosAltaOperador };

function PantallaAlta({ h, productName }: { h: Herramientas; productName: string }) {
  const parametros = useSearchParams();
  const token = parametros?.get("t") ?? "";
  const [estado, setEstado] = React.useState<EstadoAlta>(() => (token ? { tipo: "cargando" } : { tipo: "error", mensaje: ENLACE_VENCIDO }));
  const [codigos, setCodigos] = React.useState<string[] | null>(null);
  const pedido = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!token) {
      setEstado({ tipo: "error", mensaje: ENLACE_VENCIDO });
      return;
    }
    if (pedido.current === token) return;
    pedido.current = token;
    void h.c.cargarAlta(token).then((r) => setEstado(r.ok && r.datos ? { tipo: "listo", datos: r.datos } : { tipo: "error", mensaje: r.ok ? ENLACE_VENCIDO : r.error }));
  }, [h, token]);

  if (estado.tipo === "error") {
    return (
      <MarcoAcceso productName={productName} titulo="Crea tu cuenta de operador">
        <MensajeError mensaje={estado.mensaje} />
      </MarcoAcceso>
    );
  }
  if (estado.tipo === "cargando") {
    return (
      <MarcoAcceso productName={productName} titulo="Crea tu cuenta de operador">
        <ListaCargando filas={2} etiqueta="Cargando tu invitación…" />
      </MarcoAcceso>
    );
  }
  return (
    <AltaOperador
      productName={productName}
      email={estado.datos.email}
      claveSecreta={estado.datos.secret}
      otpauth={estado.datos.otpauth}
      codigosRespaldo={codigos ?? undefined}
      onConfirmar={async (d) => {
        const r = await h.c.completarAlta(token, d);
        if (!r.ok) throw new Error(r.error);
        setCodigos(lista(r.datos));
      }}
    />
  );
}

// ───────────────────────── con sesión: la consola ─────────────────────────

function Consola({ h, pantalla, productName }: { h: Herramientas; pantalla: PantallaPlataforma; productName: string }) {
  const { estado, recargar } = useCarga<OperadorActual>(() => h.leer(h.c.cargarOperador()));
  const unidad = useUnidad(h.c);

  if (estado.tipo === "cargando") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <ListaCargando etiqueta="Cargando la consola…" />
      </div>
    );
  }
  if (estado.tipo === "error") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <ListaError mensaje={estado.mensaje} onReintentar={recargar} />
      </div>
    );
  }

  const operador = estado.datos;
  return (
    <ConsolaPlataforma
      productName={productName}
      seccionActiva={seccionDe(pantalla)}
      operador={operador}
      onSalir={async () => {
        const r = await h.c.salir();
        if (!r.ok) throw new Error(r.error);
        h.ir(r.destino ?? BASE_PLATAFORMA);
      }}
    >
      <Seccion key={hrefPlataforma(pantalla)} h={h} pantalla={pantalla} operador={operador} unidad={unidad} />
    </ConsolaPlataforma>
  );
}

function Seccion({ h, pantalla, operador, unidad }: { h: Herramientas; pantalla: PantallaPlataforma; operador: OperadorActual; unidad: string }) {
  switch (pantalla.tipo) {
    case "empresas":
      return <SeccionEmpresas h={h} />;
    case "empresa":
      return <SeccionEmpresa h={h} id={pantalla.id} jobNounPlural={unidad} />;
    case "planes":
      return <SeccionPlanes h={h} jobNounPlural={unidad} />;
    case "cobros":
      return <SeccionCobros h={h} />;
    case "avisos":
      return <SeccionAvisos h={h} />;
    case "bitacora":
      return <SeccionBitacora h={h} />;
    case "operadores":
      return <SeccionOperadores h={h} emailActual={operador.email} />;
    case "contactos":
      return <SeccionContactos h={h} />;
    default:
      return <SeccionResumen h={h} />;
  }
}

/** `cargando`, `error` y `onReintentar` de una lista, desde su carga. */
function estadoDe<T>(carga: ReturnType<typeof useCarga<T>>) {
  return {
    cargando: carga.estado.tipo === "cargando",
    error: carga.estado.tipo === "error" ? carga.estado.mensaje : null,
    onReintentar: carga.recargar,
  };
}

const datosDe = <T,>(carga: ReturnType<typeof useCarga<T>>): T | null => (carga.estado.tipo === "listo" ? carga.estado.datos : null);

function SeccionResumen({ h }: { h: Herramientas }) {
  const carga = useCarga(() => h.leer(h.c.cargarResumen()));
  return <ResumenPlataforma resumen={datosDe(carga)} {...estadoDe(carga)} />;
}

/** Los planes para los filtros y formularios: si no se pueden leer, la lista sigue sin ellos. */
function usePlanes(h: Herramientas) {
  const carga = useCarga(() => h.leer(h.c.cargarPlanes()));
  return lista(datosDe(carga));
}

function SeccionEmpresas({ h }: { h: Herramientas }) {
  const filtro = React.useRef<FiltroEmpresas>({});
  const carga = useCarga(() => h.leer(h.c.cargarEmpresas(filtro.current)));
  const planes = usePlanes(h);
  return (
    <ListaEmpresas
      empresas={lista(datosDe(carga))}
      planes={planes}
      hrefEmpresa={(id) => hrefPlataforma({ tipo: "empresa", id })}
      onFiltrar={(f) => {
        filtro.current = f;
        void carga.recargar();
      }}
      {...estadoDe(carga)}
    />
  );
}

function SeccionEmpresa({ h, id, jobNounPlural }: { h: Herramientas; id: string; jobNounPlural: string }) {
  const carga = useCarga(() => h.leer(h.c.cargarEmpresa(id)));
  const planes = usePlanes(h);
  const datos = datosDe(carga);

  if (!datos) {
    const { error, onReintentar } = estadoDe(carga);
    return error ? <ListaError mensaje={error} onReintentar={onReintentar} /> : <ListaCargando etiqueta="Cargando la empresa…" />;
  }

  type Accion = Parameters<ControladorPlataforma["accionEmpresa"]>[1];
  const accion = (a: Accion) => async (d: Parameters<ControladorPlataforma["accionEmpresa"]>[2]) => {
    const r = await h.hecho(h.c.accionEmpresa(id, a, d));
    if (r.datos) carga.actualizar(() => r.datos!);
    else await carga.recargar();
  };

  return (
    <DetalleEmpresa
      datos={datos}
      planes={planes}
      jobNounPlural={jobNounPlural}
      hrefVolver={hrefPlataforma({ tipo: "empresas" })}
      onSuspender={accion("suspender")}
      onReactivar={accion("reactivar")}
      onCambiarPlan={accion("cambiar_plan")}
      onExtenderPrueba={accion("extender_prueba")}
      onRegistrarPago={accion("pago_manual")}
      onSincronizar={accion("sincronizar")}
      onEntrarSoporte={async ({ motivo }) => {
        const r = await h.hecho(h.c.entrarComoSoporte(id, motivo));
        if (r.destino) h.ir(r.destino);
      }}
      onTrabajoNocturno={async ({ habilitado, motivo }) => {
        const r = await h.hecho(h.c.trabajoNocturno(id, habilitado, motivo));
        if (r.datos) carga.actualizar(() => r.datos!);
        else await carga.recargar();
      }}
    />
  );
}

function SeccionPlanes({ h, jobNounPlural }: { h: Herramientas; jobNounPlural: string }) {
  const carga = useCarga(() => h.leer(h.c.cargarPlanes()));
  return (
    <ListaPlanes
      planes={lista(datosDe(carga))}
      jobNounPlural={jobNounPlural}
      onGuardar={async (b) => {
        const r = await h.hecho(h.c.guardarPlan(b));
        if (r.datos) carga.actualizar(() => r.datos!);
        else await carga.recargar();
      }}
      {...estadoDe(carga)}
    />
  );
}

function SeccionCobros({ h }: { h: Herramientas }) {
  const filtro = React.useRef<FiltroCobros>({});
  const carga = useCarga(() => h.leer(h.c.cargarCobros(filtro.current)));
  const tras = async (resultado: ReturnType<ControladorPlataforma["registrarFactura"]>) => {
    const r = await h.hecho(resultado);
    if (r.datos) carga.actualizar(() => r.datos!);
    else await carga.recargar();
  };
  return (
    <ListaCobros
      cobros={lista(datosDe(carga))}
      hrefEmpresa={(id) => hrefPlataforma({ tipo: "empresa", id })}
      onFiltrar={(f) => {
        filtro.current = f;
        void carga.recargar();
      }}
      onRegistrarFactura={({ cobroId, folio, archivo }) => tras(h.c.registrarFactura(cobroId, folio, archivo, filtro.current))}
      onAnular={({ cobroId, motivo }) => tras(h.c.anularCobro(cobroId, motivo, filtro.current))}
      {...estadoDe(carga)}
    />
  );
}

function SeccionAvisos({ h }: { h: Herramientas }) {
  const filtro = React.useRef<{ estado?: string }>({});
  const carga = useCarga(() => h.leer(h.c.cargarAvisos(filtro.current)));
  return (
    <ListaEnviosAvisos
      envios={lista(datosDe(carga))}
      onFiltrar={(f) => {
        filtro.current = f;
        void carga.recargar();
      }}
      onReintentarEnvio={async (envio) => {
        const r = await h.hecho(h.c.reintentarAviso(envio, filtro.current));
        if (r.datos) carga.actualizar(() => r.datos!);
        else await carga.recargar();
      }}
      {...estadoDe(carga)}
    />
  );
}

function SeccionBitacora({ h }: { h: Herramientas }) {
  const carga = useCarga(() => h.leer(h.c.cargarBitacora()));
  return <BitacoraPlataforma entradas={lista(datosDe(carga))} {...estadoDe(carga)} />;
}

/** Mensajes de la página de contacto (RF-54): tras marcar uno, la lista se vuelve a leer */
function SeccionContactos({ h }: { h: Herramientas }) {
  const carga = useCarga(() => h.leer(h.c.cargarContactos()));
  return (
    <ListaContactos
      contactos={lista(datosDe(carga))}
      onMarcar={async (id) => {
        const r = await h.hecho(h.c.marcarContactoRespondido(id));
        if (r.datos) carga.actualizar(() => r.datos!);
        else await carga.recargar();
      }}
      {...estadoDe(carga)}
    />
  );
}

function SeccionOperadores({ h, emailActual }: { h: Herramientas; emailActual: string }) {
  const carga = useCarga(() => h.leer(h.c.cargarOperadores()));
  const [enlace, setEnlace] = React.useState<string | undefined>(undefined);
  return (
    <ListaOperadores
      operadores={lista(datosDe(carga))}
      emailActual={emailActual}
      enlaceInvitacion={enlace}
      onInvitar={async ({ email }) => {
        setEnlace(undefined);
        const r = await h.hecho(h.c.invitarOperador(email));
        setEnlace(r.datos?.enlace);
        if (r.datos?.operadores) carga.actualizar(() => r.datos!.operadores!);
        else await carga.recargar();
      }}
      onDesactivar={async (id) => {
        const r = await h.hecho(h.c.desactivarOperador(id));
        if (r.datos) carga.actualizar(() => r.datos!);
        else await carga.recargar();
      }}
      {...estadoDe(carga)}
    />
  );
}
