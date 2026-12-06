"use client";

import * as React from "react";
import { BadgeCheck, CircleAlert, Info } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  BotonAccion,
  Campo,
  MensajeError,
  TarjetaSeccion,
  claseSoloLectura,
  propsDeCampo,
  useAccion,
} from "./compartido";

export interface SeccionPerfilProps {
  productName: string;
  nombre: string;
  email: string;
  correoVerificado: boolean;
  onGuardarNombre: (nombre: string) => Promise<void>;
  onReenviarConfirmacion: () => Promise<void>;
  onCambiarContrasena: (datos: { actual: string; nueva: string }) => Promise<void>;
}

const LARGO_MINIMO = 10;

export function SeccionPerfil(props: SeccionPerfilProps) {
  return (
    <div className="flex flex-col gap-6">
      <BloqueDatos {...props} />
      <BloqueContrasena onCambiarContrasena={props.onCambiarContrasena} />
    </div>
  );
}

function BloqueDatos({
  productName,
  nombre: nombreInicial,
  email,
  correoVerificado,
  onGuardarNombre,
  onReenviarConfirmacion,
}: SeccionPerfilProps) {
  const [nombre, setNombre] = React.useState(nombreInicial);
  const [errorNombre, setErrorNombre] = React.useState<string | null>(null);
  const guardar = useAccion(onGuardarNombre);
  const reenviar = useAccion(onReenviarConfirmacion);
  const sinCambios = nombre.trim() === nombreInicial.trim();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (limpio.length < 2) {
      setErrorNombre("Escribe tu nombre para que el resto del equipo te reconozca.");
      return;
    }
    setErrorNombre(null);
    if (await guardar.ejecutar(limpio)) toast.success("Nombre guardado");
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo="Perfil"
        descripcion={`Así te ven los demás miembros de tu empresa en ${productName}.`}
        pie={
          <>
            <MensajeError mensaje={guardar.error} className="sm:mr-auto" />
            <BotonAccion
              type="submit"
              pendiente={guardar.pendiente}
              textoPendiente="Guardando…"
              disabled={sinCambios}
            >
              Guardar
            </BotonAccion>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="perfil-nombre" etiqueta="Nombre" error={errorNombre}>
            <Input
              {...propsDeCampo("perfil-nombre", errorNombre)}
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={80}
            />
          </Campo>

          <Campo
            id="perfil-correo"
            etiqueta="Correo"
            ayuda="Es el correo con el que ingresas. No se puede cambiar desde aquí."
          >
            <Input
              {...propsDeCampo("perfil-correo", null, true)}
              type="email"
              value={email}
              readOnly
              className={claseSoloLectura}
            />
          </Campo>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-md border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            {correoVerificado ? (
              <Badge variant="success">
                <BadgeCheck aria-hidden="true" />
                Confirmado
              </Badge>
            ) : (
              <Badge variant="warning">
                <CircleAlert aria-hidden="true" />
                Sin confirmar
              </Badge>
            )}
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              {correoVerificado
                ? "Tu correo está confirmado. Te enviaremos ahí los avisos y enlaces de acceso."
                : `Abre el enlace que te enviamos a ${email} para confirmarlo. Si no lo encuentras, revisa la carpeta de correo no deseado o pide uno nuevo.`}
            </p>
          </div>
          {!correoVerificado ? (
            <BotonAccion
              type="button"
              variant="outline"
              className="shrink-0"
              pendiente={reenviar.pendiente}
              textoPendiente="Reenviando…"
              onClick={async () => {
                if (await reenviar.ejecutar()) toast.success(`Te enviamos un nuevo enlace a ${email}`);
              }}
            >
              Reenviar confirmación
            </BotonAccion>
          ) : null}
        </div>
        <MensajeError mensaje={reenviar.error} className="mt-3" />
      </TarjetaSeccion>
    </form>
  );
}

function BloqueContrasena({
  onCambiarContrasena,
}: {
  onCambiarContrasena: SeccionPerfilProps["onCambiarContrasena"];
}) {
  const [actual, setActual] = React.useState("");
  const [nueva, setNueva] = React.useState("");
  const [repetir, setRepetir] = React.useState("");
  const [errores, setErrores] = React.useState<{ actual?: string; nueva?: string; repetir?: string }>({});
  const cambiar = useAccion(onCambiarContrasena);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const siguientes: typeof errores = {};
    if (!actual) siguientes.actual = "Escribe tu contraseña actual.";
    if (nueva.length < LARGO_MINIMO) {
      siguientes.nueva = `Usa al menos ${LARGO_MINIMO} caracteres.`;
    } else if (nueva === actual) {
      siguientes.nueva = "La nueva contraseña debe ser distinta de la actual.";
    }
    if (repetir !== nueva) siguientes.repetir = "No coincide con la nueva contraseña. Escríbela de nuevo.";
    setErrores(siguientes);
    if (Object.keys(siguientes).length > 0) return;

    if (await cambiar.ejecutar({ actual, nueva })) {
      setActual("");
      setNueva("");
      setRepetir("");
      toast.success("Contraseña cambiada. Cerramos tus demás sesiones.");
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <TarjetaSeccion
        titulo="Cambiar contraseña"
        descripcion={
          <span className="inline-flex items-start gap-1.5">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Al cambiarla cerramos tus demás sesiones.
          </span>
        }
        pie={
          <>
            <MensajeError mensaje={cambiar.error} className="sm:mr-auto" />
            <BotonAccion type="submit" pendiente={cambiar.pendiente} textoPendiente="Cambiando…">
              Cambiar contraseña
            </BotonAccion>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="clave-actual" etiqueta="Contraseña actual" error={errores.actual} className="sm:col-span-2 sm:max-w-[calc(50%-0.625rem)]">
            <Input
              {...propsDeCampo("clave-actual", errores.actual)}
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
            />
          </Campo>
          <Campo
            id="clave-nueva"
            etiqueta="Nueva contraseña"
            error={errores.nueva}
            ayuda={`Al menos ${LARGO_MINIMO} caracteres.`}
          >
            <Input
              {...propsDeCampo("clave-nueva", errores.nueva, true)}
              type="password"
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
            />
          </Campo>
          <Campo id="clave-repetir" etiqueta="Repetir nueva contraseña" error={errores.repetir}>
            <Input
              {...propsDeCampo("clave-repetir", errores.repetir)}
              type="password"
              autoComplete="new-password"
              value={repetir}
              onChange={(e) => setRepetir(e.target.value)}
            />
          </Campo>
        </div>
      </TarjetaSeccion>
    </form>
  );
}
