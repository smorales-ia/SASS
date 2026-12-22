"use client";

/**
 * Tarjeta «Segundo factor» de Seguridad (RF-51): su estado; sin factor, activarlo (QR, clave, primer código y los 10
 * códigos de respaldo); con factor, generar códigos nuevos y, solo si la empresa no lo exige, desactivarlo con un código
 * vigente (respuesta RF-51 · P2); para un admin, el interruptor que lo exige a toda la empresa. Por props: el SDK lo usa
 * el contenedor.
 */
import * as React from "react";
import { Loader2 } from "lucide-react";

import { CodigosRespaldo, InscribirFactor } from "../../acceso/form-segundo-factor";
import { BotonAccion, Campo, MensajeError } from "../../comun/piezas";
import { TarjetaSeccion } from "../../comun/tarjeta-seccion";
import { useAccion } from "../../comun/use-accion";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Label } from "../../ui/label";
import { Switch } from "../../ui/switch";

export interface SeccionSegundoFactorProps {
  /** Si la persona tiene el segundo factor activo (`PublicUser.segundoFactor`). */
  activo: boolean;
  /** Si la empresa lo exige: entonces no se puede desactivar. */
  exigido: boolean;
  /** Solo un admin ve y cambia la exigencia para toda la empresa. */
  esAdmin: boolean;
  onPreparar: () => Promise<{ secret: string; otpauth: string }>;
  /** Confirma el primer código; devuelve los 10 códigos de respaldo. */
  onConfirmar: (codigo: string) => Promise<string[]>;
  onDesactivar: (codigo: string) => Promise<void>;
  /** Con un código vigente; devuelve los 10 códigos nuevos. */
  onGenerarCodigos: (codigo: string) => Promise<string[]>;
  onExigir: (valor: boolean) => Promise<void>;
}

type Vista = "estado" | "inscribir" | "desactivar" | "generar";

export function SeccionSegundoFactor(props: SeccionSegundoFactorProps) {
  const [activo, setActivo] = React.useState(props.activo);
  const [exigido, setExigido] = React.useState(props.exigido);
  const [vista, setVista] = React.useState<Vista>("estado");
  const [alta, setAlta] = React.useState<{ secret: string; otpauth: string } | null>(null);
  const [codigos, setCodigos] = React.useState<string[] | null>(null);

  const preparar = useAccion<void>(async () => {
    setAlta(await props.onPreparar());
    setVista("inscribir");
  });
  const exigir = useAccion<boolean>(async (valor) => {
    await props.onExigir(valor);
    setExigido(valor);
  });
  const alEstado = () => setVista("estado");

  let contenido: React.ReactNode;
  if (codigos) {
    contenido = <CodigosRespaldo codigos={codigos} textoContinuar="Ya los guardé" onContinuar={() => setCodigos(null)} idBase="seguridad" />;
  } else if (vista === "inscribir" && alta) {
    contenido = (
      <InscribirFactor
        secret={alta.secret}
        otpauth={alta.otpauth}
        idBase="seguridad"
        onCancelar={alEstado}
        onConfirmar={async (codigo) => {
          const nuevos = await props.onConfirmar(codigo);
          setActivo(true);
          setAlta(null);
          setVista("estado");
          setCodigos(nuevos);
        }}
      />
    );
  } else if (vista === "desactivar") {
    contenido = (
      <FormCodigoVigente
        textoEnviar="Desactivar"
        textoPendiente="Desactivando…"
        onCancelar={alEstado}
        onEnviar={async (codigo) => {
          await props.onDesactivar(codigo);
          setActivo(false);
          setVista("estado");
        }}
      />
    );
  } else if (vista === "generar") {
    contenido = (
      <FormCodigoVigente
        textoEnviar="Generar códigos"
        textoPendiente="Generando…"
        onCancelar={alEstado}
        onEnviar={async (codigo) => {
          const nuevos = await props.onGenerarCodigos(codigo);
          setVista("estado");
          setCodigos(nuevos);
        }}
      />
    );
  } else if (!activo) {
    contenido = (
      <div className="flex flex-col gap-3">
        <MensajeError mensaje={preparar.error} />
        <BotonAccion
          type="button"
          className="w-full sm:w-auto sm:self-start"
          pendiente={preparar.pendiente}
          textoPendiente="Preparando…"
          onClick={() => void preparar.ejecutar()}
        >
          Activar segundo factor
        </BotonAccion>
      </div>
    );
  } else {
    contenido = (
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="button" variant="outline" className="h-10" onClick={() => setVista("generar")}>
          Generar códigos de respaldo nuevos
        </Button>
        {!exigido ? (
          <Button type="button" variant="outline" className="h-10" onClick={() => setVista("desactivar")}>
            Desactivar segundo factor
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <TarjetaSeccion
      titulo="Segundo factor"
      accionCabecera={activo ? <Badge className="bg-success/10 text-success">Activo</Badge> : <Badge variant="secondary">No activo</Badge>}
    >
      <div className="flex min-w-0 flex-col gap-6">
        {contenido}
        {props.esAdmin ? (
          <div className="flex flex-col gap-3 border-t pt-5">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="seguridad-exigir" className="leading-relaxed">
                Exigir segundo factor a toda la empresa
              </Label>
              <Switch
                id="seguridad-exigir"
                checked={exigido}
                disabled={exigir.pendiente}
                onCheckedChange={(valor) => void exigir.ejecutar(valor)}
              />
            </div>
            {exigir.pendiente ? (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Guardando…
              </span>
            ) : null}
            <MensajeError mensaje={exigir.error} />
          </div>
        ) : null}
      </div>
    </TarjetaSeccion>
  );
}

/** Un código vigente de la app o uno de respaldo para desactivar o generar códigos: el error, junto al formulario. */
function FormCodigoVigente({
  textoEnviar,
  textoPendiente,
  onEnviar,
  onCancelar,
}: {
  textoEnviar: string;
  textoPendiente: string;
  onEnviar: (codigo: string) => Promise<void>;
  onCancelar: () => void;
}) {
  const [codigo, setCodigo] = React.useState("");
  const enviar = useAccion<string>(onEnviar);

  return (
    <form
      className="flex flex-col gap-5 sm:max-w-md"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (codigo.trim() && !enviar.pendiente) void enviar.ejecutar(codigo.trim());
      }}
    >
      <Campo
        id="seguridad-codigo-vigente"
        etiqueta="Código de tu app o de respaldo"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        className="font-mono"
        value={codigo}
        onChange={(e) => {
          setCodigo(e.target.value);
          enviar.setError(null);
        }}
        disabled={enviar.pendiente}
      />
      <MensajeError mensaje={enviar.error} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="h-10" disabled={enviar.pendiente} onClick={onCancelar}>
          Cancelar
        </Button>
        <BotonAccion type="submit" className="sm:w-auto" pendiente={enviar.pendiente} textoPendiente={textoPendiente} disabled={!codigo.trim()}>
          {textoEnviar}
        </BotonAccion>
      </div>
    </form>
  );
}
