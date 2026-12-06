"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  AccesoMarco,
  EstadoVerificacion,
  FormCrearCuenta,
  FormEntrar,
  FormOlvide,
  FormRestablecer,
  TarjetaInvitacion,
} from "@/components/estructura/acceso";
import { datosInvitacion, marcaDemo } from "@/lib/mock";

const { productName, puntos, correoSoporte, diasPrueba } = marcaDemo;

const esperar = () => new Promise<void>((resolver) => setTimeout(resolver, 600));

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <AccesoMarco productName={productName} puntos={puntos} correoSoporte={correoSoporte}>
      {children}
    </AccesoMarco>
  );
}

export function DemoEntrar({ conError = false }: { conError?: boolean }) {
  const intentos = useRef(conError ? 1 : 0);
  return (
    <Marco>
      <FormEntrar
        productName={productName}
        hrefOlvide="/demo/acceso/olvide"
        hrefCrearCuenta="/demo/acceso/crear-cuenta"
        emailInicial={conError ? "camila.rojas@losaromos.cl" : undefined}
        errorInicial={conError ? "Correo o contraseña incorrectos" : undefined}
        onEntrar={async () => {
          await esperar();
          if (conError) {
            intentos.current += 1;
            throw new Error(
              intentos.current >= 3
                ? "Demasiados intentos. Espera unos minutos y vuelve a intentar."
                : "Correo o contraseña incorrectos",
            );
          }
          toast.success("Entraste a tu cuenta. En el producto irías al inicio.");
        }}
      />
    </Marco>
  );
}

export function DemoCrearCuenta() {
  return (
    <Marco>
      <FormCrearCuenta
        productName={productName}
        diasPrueba={diasPrueba}
        hrefTerminos="/demo/terminos"
        hrefPrivacidad="/demo/privacidad"
        hrefEntrar="/demo/acceso/entrar"
        onCrear={async (datos) => {
          await esperar();
          if (datos.email.toLowerCase().endsWith("@losaromos.cl")) {
            throw new Error("Ya existe una cuenta con este correo. Entra con él o usa otro correo.");
          }
          toast.success(`Creamos la cuenta de ${datos.empresa}. Te enviamos un correo para confirmarla.`);
        }}
      />
    </Marco>
  );
}

export function DemoVerificacion({ estado }: { estado: "verificando" | "listo" | "vencido" }) {
  return (
    <Marco>
      <EstadoVerificacion
        estado={estado}
        hrefInicio="/demo"
        onReenviar={async () => {
          await esperar();
        }}
      />
    </Marco>
  );
}

export function DemoOlvide({ enviado = false }: { enviado?: boolean }) {
  return (
    <Marco>
      <FormOlvide
        hrefEntrar="/demo/acceso/entrar"
        enviadoInicial={enviado}
        onEnviar={async () => {
          await esperar();
        }}
      />
    </Marco>
  );
}

export function DemoRestablecer({ estado = "formulario" }: { estado?: "formulario" | "vencido" | "listo" }) {
  return (
    <Marco>
      <FormRestablecer
        estadoInicial={estado}
        hrefEntrar="/demo/acceso/entrar"
        hrefPedirNuevo="/demo/acceso/olvide"
        onGuardar={async () => {
          await esperar();
        }}
      />
    </Marco>
  );
}

export function DemoInvitacion({ estado }: { estado: "vigente" | "vencida" }) {
  const router = useRouter();
  return (
    <Marco>
      <TarjetaInvitacion
        productName={productName}
        invitacion={datosInvitacion}
        estado={estado}
        onAceptar={async () => {
          await esperar();
          toast.success(`Te uniste a ${datosInvitacion.empresa}.`);
          router.push("/demo");
        }}
      />
    </Marco>
  );
}
