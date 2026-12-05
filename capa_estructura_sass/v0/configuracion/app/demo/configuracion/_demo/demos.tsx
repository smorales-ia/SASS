"use client";

import * as React from "react";

import {
  ConfiguracionMarco,
  SeccionAvisos,
  SeccionEmpresa,
  SeccionEquipo,
  SeccionPerfil,
  SeccionSeguridad,
  type SeccionConfiguracion,
} from "@/components/estructura/configuracion";
import * as mock from "@/lib/mock";
import type { Invitacion, Miembro } from "@/lib/tipos-estructura";
import { esperar, hrefsDemo, type RolDemo } from "./utilidades";

function Marco({
  seccion,
  rol,
  soloAdmin,
  children,
}: {
  seccion: SeccionConfiguracion;
  rol: RolDemo;
  soloAdmin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <ConfiguracionMarco
      productName={mock.productNameDemo}
      seccionActiva={seccion}
      hrefs={hrefsDemo(rol)}
      puedeEditar={!soloAdmin || rol === "admin"}
    >
      {children}
    </ConfiguracionMarco>
  );
}

export function DemoPerfil({ rol, correoVerificado }: { rol: RolDemo; correoVerificado: boolean }) {
  const usuario = rol === "lector" ? mock.usuarioLector : mock.usuarioAdmin;
  const [nombre, setNombre] = React.useState(usuario.nombre);
  return (
    <Marco seccion="perfil" rol={rol}>
      <SeccionPerfil
        productName={mock.productNameDemo}
        nombre={nombre}
        email={usuario.email}
        correoVerificado={correoVerificado}
        onGuardarNombre={async (n) => {
          await esperar();
          setNombre(n);
        }}
        onReenviarConfirmacion={() => esperar()}
        onCambiarContrasena={async ({ actual }) => {
          await esperar();
          if (actual === "incorrecta") {
            throw new Error("La contraseña actual no es correcta. Escríbela de nuevo o, si no la recuerdas, cierra sesión y usa “Olvidé mi contraseña”.");
          }
        }}
      />
    </Marco>
  );
}

export function DemoEmpresa({ rol, vacia }: { rol: RolDemo; vacia: boolean }) {
  return (
    <Marco seccion="empresa" rol={rol} soloAdmin>
      <SeccionEmpresa
        productName={mock.productNameDemo}
        puedeEditar={rol === "admin"}
        nombreEmpresa={mock.nombreEmpresa}
        facturacion={vacia ? mock.perfilFacturacionVacio : mock.perfilFacturacion}
        onGuardarNombre={() => esperar()}
        onGuardarFacturacion={() => esperar()}
      />
    </Marco>
  );
}

export type CasoEquipo = "normal" | "limite" | "invitaciones" | "cargando" | "error";

export function DemoEquipo({ rol, caso }: { rol: RolDemo; caso: CasoEquipo }) {
  const inicialMiembros =
    rol === "lector" ? mock.miembrosVistaLector : caso === "limite" ? mock.miembrosLimite : mock.miembros;
  const [miembros, setMiembros] = React.useState<Miembro[]>(inicialMiembros);
  const [invitaciones, setInvitaciones] = React.useState<Invitacion[]>(
    caso === "invitaciones" || rol === "lector" ? mock.invitaciones : [],
  );
  const [error, setError] = React.useState<string | null>(
    caso === "error" ? "No pudimos cargar los miembros de tu empresa. Revisa tu conexión e inténtalo de nuevo." : null,
  );

  return (
    <Marco seccion="equipo" rol={rol} soloAdmin>
      <SeccionEquipo
        productName={mock.productNameDemo}
        empresa={mock.nombreEmpresa}
        puedeEditar={rol === "admin"}
        limite={mock.planEquipo.limites.miembros}
        miembros={miembros}
        invitaciones={invitaciones}
        hrefCambiarPlan={hrefsDemo(rol).plan}
        cargando={caso === "cargando"}
        error={error}
        onReintentar={async () => {
          await esperar();
          setError(null);
        }}
        onInvitar={async (datos) => {
          await esperar();
          if (miembros.some((m) => m.email === datos.email)) {
            throw new Error("Ese correo ya pertenece a un miembro de la empresa. Revisa la lista de miembros o usa otro correo.");
          }
          if (invitaciones.some((i) => i.email === datos.email)) {
            throw new Error("Ya hay una invitación pendiente para ese correo. Puedes reenviarla desde Invitaciones pendientes.");
          }
          const ahora = new Date();
          const vence = new Date(ahora.getTime() + 7 * 24 * 60 * 60 * 1000);
          setInvitaciones((l) => [
            ...l,
            { id: `i${Date.now()}`, email: datos.email, rol: datos.rol, enviada: ahora.toISOString(), vence: vence.toISOString() },
          ]);
        }}
        onCambiarRol={async (id, nuevoRol) => {
          await esperar();
          setMiembros((l) => l.map((m) => (m.id === id ? { ...m, rol: nuevoRol } : m)));
        }}
        onEnviarRestablecer={() => esperar()}
        onQuitar={async (id) => {
          await esperar();
          setMiembros((l) => l.filter((m) => m.id !== id));
        }}
        onReenviarInvitacion={() => esperar()}
        onAnularInvitacion={async (id) => {
          await esperar();
          setInvitaciones((l) => l.filter((i) => i.id !== id));
        }}
      />
    </Marco>
  );
}

export type CasoLista = "normal" | "cargando" | "error" | "vacio";

export function DemoSeguridad({ rol, caso }: { rol: RolDemo; caso: CasoLista }) {
  const [sesiones, setSesiones] = React.useState(
    caso === "vacio" ? mock.sesiones.filter((s) => s.actual) : mock.sesiones,
  );
  const [error, setError] = React.useState<string | null>(
    caso === "error" ? "No pudimos cargar tus sesiones. Revisa tu conexión e inténtalo de nuevo." : null,
  );

  return (
    <Marco seccion="seguridad" rol={rol}>
      <SeccionSeguridad
        productName={mock.productNameDemo}
        sesiones={sesiones}
        cargando={caso === "cargando"}
        error={error}
        onReintentar={async () => {
          await esperar();
          setError(null);
        }}
        onCerrarSesion={async (id) => {
          await esperar();
          setSesiones((l) => l.filter((s) => s.id !== id));
        }}
        onCerrarDemas={async () => {
          await esperar();
          setSesiones((l) => l.filter((s) => s.actual));
        }}
      />
    </Marco>
  );
}

export function DemoAvisos({ rol, caso }: { rol: RolDemo; caso: CasoLista }) {
  const [preferencias, setPreferencias] = React.useState(caso === "vacio" ? [] : mock.preferenciasAviso);
  const [error, setError] = React.useState<string | null>(
    caso === "error" ? "No pudimos cargar tus preferencias de avisos. Revisa tu conexión e inténtalo de nuevo." : null,
  );

  return (
    <Marco seccion="avisos" rol={rol}>
      <SeccionAvisos
        productName={mock.productNameDemo}
        preferencias={preferencias}
        cargando={caso === "cargando"}
        error={error}
        onReintentar={async () => {
          await esperar();
          setError(null);
        }}
        onCambiarPreferencia={async (evento, correo) => {
          await esperar();
          if (evento === "cuota_cercana") {
            throw new Error("No pudimos guardar esta preferencia. Inténtalo de nuevo en unos minutos.");
          }
          setPreferencias((l) => l.map((p) => (p.evento === evento ? { ...p, correo } : p)));
        }}
      />
    </Marco>
  );
}

export function DemoMarcoVacio({
  seccion,
  rol,
  children,
}: {
  seccion: SeccionConfiguracion;
  rol: RolDemo;
  children: React.ReactNode;
}) {
  return (
    <Marco seccion={seccion} rol={rol}>
      {children}
    </Marco>
  );
}
