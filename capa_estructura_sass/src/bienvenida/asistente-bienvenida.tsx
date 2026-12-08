"use client";

import * as React from "react";

import { IndicadorPasos } from "./indicador-pasos";
import { PasoEmpresa } from "./paso-empresa";
import { crearFila, type FilaInvitacion, type InvitacionNueva, PasoEquipo } from "./paso-equipo";
import { type ItemResumen, PasoListo } from "./paso-listo";
import { PasoPrimerTrabajo } from "./paso-primer-trabajo";
import { type IdPaso, ORDEN_PASOS, type PasoConTexto, TEXTOS_PASOS, textosTrabajo } from "./textos";

export interface AsistenteBienvenidaProps {
  productName: string;
  pasos: PasoConTexto[];
  empresaNombre: string;
  /** Sustantivo de trabajo del producto, en singular. */
  jobNoun: string;
  hrefNuevoTrabajo: string;
  hrefInicio: string;
  pasoInicial?: IdPaso;
  onGuardarEmpresa: (nombre: string) => Promise<void>;
  /** Puede rechazar con `ErrorInvitacionParcial` para marcar solo las filas que fallaron. */
  onInvitar: (lista: InvitacionNueva[]) => Promise<void>;
  onOmitir: () => Promise<void>;
  /** Resuelve `true` si la muestra quedó creada; `false` si ya se fue a crear un trabajo nuevo. */
  onProbarMuestra: () => Promise<boolean>;
}

function pasoPorId(pasos: PasoConTexto[], id: IdPaso): PasoConTexto {
  return pasos.find((p) => p.id === id) ?? { id, hecho: false, omitible: false, ...TEXTOS_PASOS[id] };
}

/** Asistente a pantalla completa de la primera vez (RF-37): Empresa, Equipo, el trabajo inicial y Listo. */
export function AsistenteBienvenida({
  productName,
  pasos,
  empresaNombre,
  jobNoun,
  hrefNuevoTrabajo,
  hrefInicio,
  pasoInicial = "empresa",
  onGuardarEmpresa,
  onInvitar,
  onOmitir,
  onProbarMuestra,
}: AsistenteBienvenidaProps) {
  const [indice, setIndice] = React.useState(() => Math.max(0, ORDEN_PASOS.indexOf(pasoInicial)));
  const [nombreEmpresa, setNombreEmpresa] = React.useState(empresaNombre);
  const [hechos, setHechos] = React.useState<Record<IdPaso, boolean>>(
    () => Object.fromEntries(ORDEN_PASOS.map((id) => [id, pasoPorId(pasos, id).hecho])) as Record<IdPaso, boolean>,
  );
  const [equipoOmitido, setEquipoOmitido] = React.useState(false);
  const [muestraProbada, setMuestraProbada] = React.useState(false);
  const [enviadas, setEnviadas] = React.useState<string[]>([]);
  const contadorFilas = React.useRef(1);
  const [filas, setFilas] = React.useState<FilaInvitacion[]>(() => [crearFila("fila-0")]);

  const contenedorRef = React.useRef<HTMLDivElement>(null);
  const primerRender = React.useRef(true);

  React.useEffect(() => {
    if (primerRender.current) {
      primerRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    contenedorRef.current?.querySelector<HTMLElement>("[data-titulo-paso]")?.focus();
  }, [indice]);

  const ir = (destino: number) => setIndice(Math.min(Math.max(destino, 0), ORDEN_PASOS.length - 1));
  const siguiente = () => ir(indice + 1);
  const anterior = () => ir(indice - 1);
  const marcar = (id: IdPaso) => setHechos((h) => ({ ...h, [id]: true }));

  const textos = textosTrabajo(jobNoun);
  const etiquetas = ["Empresa", "Equipo", textos.etiquetaPaso, "Listo"];
  const idActual = ORDEN_PASOS[indice];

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
        ? { id: "primer_trabajo", hecho: true, texto: textos.hecho }
        : { id: "primer_trabajo", hecho: false, texto: textos.pendiente },
  ];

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
              setNombreEmpresa(nombre);
              marcar("empresa");
              siguiente();
            }}
          />
        )}

        {idActual === "equipo" && (
          <PasoEquipo
            paso={pasoPorId(pasos, "equipo")}
            filas={filas}
            setFilas={setFilas}
            nuevaClave={() => `fila-${contadorFilas.current++}`}
            puedeContinuar={hechos.equipo || equipoOmitido || enviadas.length > 0}
            onInvitar={onInvitar}
            onOmitir={onOmitir}
            onEnviadas={(emails) => {
              setEnviadas((actuales) => [...actuales, ...emails.filter((e) => !actuales.includes(e))]);
              marcar("equipo");
            }}
            onTodasEnviadas={siguiente}
            onOmitido={() => {
              setEquipoOmitido(true);
              siguiente();
            }}
            onAtras={anterior}
            onContinuar={siguiente}
          />
        )}

        {idActual === "primer_trabajo" && (
          <PasoPrimerTrabajo
            paso={pasoPorId(pasos, "primer_trabajo")}
            jobNoun={jobNoun}
            hrefNuevoTrabajo={hrefNuevoTrabajo}
            onProbarMuestra={onProbarMuestra}
            onMuestraLista={() => {
              setMuestraProbada(true);
              marcar("primer_trabajo");
              siguiente();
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
  );
}
