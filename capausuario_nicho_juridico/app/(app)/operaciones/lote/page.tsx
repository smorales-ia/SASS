"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type CatalogItem } from "@capabase/core/client";
import { ArrowLeft, BookOpenCheck, Check, FileText, FileUp, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BottomBar } from "@/components/app/bottom-bar";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";
import {
  DESCRIPCION_SIN_MANTENEDORES,
  ETIQUETA_NOMBRE,
  LIMITE_LOTE,
  type LecturaLote,
  type ResultadoLote,
  TEXTO_CARGANDO_MANTENEDORES,
  TITULO_ERROR_MANTENEDORES,
  agruparLote,
  crearLote,
  mantenedoresFaltantes,
  puedeCrearLote,
  textoBotonCrear,
  textoExcesoLote,
  textoLeyendo,
  textoPrimeroAgrega,
  textoResultadoLote,
  titleOf,
} from "@/lib/lote";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

/** Lo que quedó sin subir en una operación ya creada: en su tarjeta y en el aviso al terminar */
const AVISO_NO_SUBIDOS = "Estos archivos no se subieron. Agrégalos en los insumos de la operación.";

/** Un nombre de archivo que no choca con los ya soltados: «ODE.xlsx», «ODE (2).xlsx»… (los grupos guardan sus archivos por nombre) */
function claveUnica(nombre: string, usadas: Set<string>): string {
  if (!usadas.has(nombre)) return nombre;
  const punto = nombre.lastIndexOf(".");
  for (let n = 2; ; n++) {
    const candidata = punto > 0 ? `${nombre.slice(0, punto)} (${n})${nombre.slice(punto)}` : `${nombre} (${n})`;
    if (!usadas.has(candidata)) return candidata;
  }
}

/**
 * Crear varias operaciones en lote (RF-66): se sueltan los archivos de varios compradores, se leen uno por uno con el
 * lector local, se agrupan por el RUT del comprador y, tras la confirmación, se crean hasta 30 operaciones con sus
 * archivos. Lo que no se pudo asociar queda a la vista y no se sube.
 */
export default function LotePage() {
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: "Crear varias en lote" }]);
  const router = useRouter();
  const { pack, canEdit } = useSession();
  // la primera plantilla visible que se puede crear desde un documento (S7)
  const template = pack.templates.find((t) => !t.hidden && t.intake);
  const requires = template?.requires ?? [];

  const catalogs = useResource(async () => {
    const entries = await Promise.all(requires.map(async (r) => [r.catalog, await api.listCatalog(r.catalog)] as const));
    return Object.fromEntries(entries) as Record<string, CatalogItem[]>;
  });
  // sin ítems en un mantenedor obligatorio no se puede crear ninguna: se muestra lo mismo que en «Nueva operación»
  const faltantes = mantenedoresFaltantes(requires, catalogs.data);

  const [lecturas, setLecturas] = useState<LecturaLote[]>([]);
  const [archivos, setArchivos] = useState<Map<string, File>>(() => new Map());
  const [leyendo, setLeyendo] = useState<{ actual: number; total: number } | null>(null);
  const [ediciones, setEdiciones] = useState<Record<string, { nombre?: string; selections?: Record<string, string> }>>({});
  const [creadas, setCreadas] = useState<ResultadoLote["creadas"]>([]);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const ocupado = !!leyendo || creando;
  // tras crear parte del lote no se suman archivos: uno con el RUT de una operación ya creada no se subiría nunca;
  // «Empezar de nuevo» abre otro lote
  const zonaCerrada = ocupado || creadas.length > 0;
  const { grupos: propuestos, sinAsociar } = agruparLote(lecturas);
  const enLista = (catalogId: string, id: string) => (catalogs.data?.[catalogId] ?? []).some((i) => i.id === id);
  const grupos = propuestos.map((g) => {
    const ed = ediciones[g.rut] ?? {};
    const selections = Object.fromEntries(Object.entries({ ...g.selections, ...(ed.selections ?? {}) }).filter(([c, id]) => id && enLista(c, id)));
    return { ...g, nombre: ed.nombre ?? g.nombre, selections };
  });
  const creadaDe = new Map(creadas.map((c) => [c.rut, c]));
  const pendientes = grupos.filter((g) => !creadaDe.has(g.rut));

  async function leer(lista: File[]) {
    if (!template || ocupado || creadas.length > 0 || !lista.length) return;
    setError(null);
    setResultado(null);
    const usadas = new Set(archivos.keys());
    const nuevos = new Map(archivos);
    for (let i = 0; i < lista.length; i++) {
      setLeyendo({ actual: i + 1, total: lista.length });
      const file = lista[i];
      const clave = claveUnica(file.name, usadas);
      usadas.add(clave);
      nuevos.set(clave, file);
      let lectura: LecturaLote;
      try {
        lectura = { ...(await api.proposeFromFile(template.id, file)), fileName: clave };
      } catch (e) {
        lectura = { fileName: clave, error: errorMessage(e) };
      }
      setLecturas((l) => [...l, lectura]);
    }
    setArchivos(nuevos);
    setLeyendo(null);
  }

  async function crear() {
    if (!template || ocupado || !puedeCrearLote(pendientes, requires)) return;
    setCreando(true);
    setError(null);
    setResultado(null);
    const total = pendientes.length;
    const r = await crearLote({ templateId: template.id, grupos: pendientes, archivos, api });
    setCreadas((c) => [...c, ...r.creadas]);
    const texto = textoResultadoLote(r.creadas.length, total);
    if (!r.error) {
      // lo no subido de todo el lote, también de los intentos anteriores; el aviso se queda hasta que se cierre
      const noSubidos = [...creadas, ...r.creadas].flatMap((c) => c.noSubidos);
      if (noSubidos.length) toast.error(texto, { description: `${AVISO_NO_SUBIDOS} ${noSubidos.map((n) => `${n.archivo}: ${n.motivo}`).join(" · ")}`, duration: Infinity });
      else toast.success(texto);
      // el botón sigue en vuelo hasta que cambie la pantalla
      router.push("/operaciones");
      return;
    }
    setResultado(texto);
    setError(r.error);
    setCreando(false);
  }

  function empezarDeNuevo() {
    setLecturas([]);
    setArchivos(new Map());
    setEdiciones({});
    setCreadas([]);
    setError(null);
    setResultado(null);
  }

  const editar = (rut: string, cambio: { nombre?: string; selections?: Record<string, string> }) =>
    setEdiciones((e) => ({ ...e, [rut]: { ...e[rut], ...cambio, selections: { ...e[rut]?.selections, ...cambio.selections } } }));

  return (
    <div>
      <PageHeader eyebrow="Nueva operación" title="Crear varias en lote" description={`Suelta los archivos de varios compradores: se agrupan por el RUT del comprador y creas hasta ${LIMITE_LOTE} operaciones de una vez.`} />

      <div className="mt-7 flex flex-col gap-6">
        {!canEdit ? (
          <Alert>
            <AlertDescription>Tu rol es de solo lectura: puedes ver las operaciones, pero no crear nuevas. Pide a la persona administradora que cambie tu rol.</AlertDescription>
          </Alert>
        ) : !template ? null : catalogs.error ? (
          <ErrorState title={TITULO_ERROR_MANTENEDORES} error={catalogs.error} onRetry={() => void catalogs.reload()} />
        ) : catalogs.loading && !catalogs.data ? (
          <LoadingState label={TEXTO_CARGANDO_MANTENEDORES} />
        ) : faltantes.length ? (
          <EmptyState
            icon={BookOpenCheck}
            title={textoPrimeroAgrega(faltantes)}
            description={DESCRIPCION_SIN_MANTENEDORES}
            action={
              <Button asChild variant="brand">
                <Link href="/mantenedores">Ir a Mantenedores</Link>
              </Button>
            }
          />
        ) : (
          <>
            <label
              htmlFor="lote-archivos"
              aria-disabled={creadas.length > 0 || ocupado}
              onDragOver={(e) => {
                e.preventDefault();
                if (!zonaCerrada) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void leer(Array.from(e.dataTransfer.files));
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                dragging ? "border-brand bg-muted" : "border-primary/25 bg-card hover:border-primary/40",
                ocupado ? "cursor-wait opacity-70" : zonaCerrada && "cursor-not-allowed opacity-70",
              )}
            >
              {leyendo ? <Loader2 className="size-7 animate-spin text-brand" aria-hidden /> : <FileUp className="size-7 text-primary" aria-hidden />}
              <span className="text-base font-bold text-primary" role={leyendo ? "status" : undefined}>
                {leyendo ? textoLeyendo(leyendo.actual, leyendo.total) : "Suelta aquí los archivos o elígelos"}
              </span>
              <input
                id="lote-archivos"
                type="file"
                multiple
                aria-label="Suelta aquí los archivos o elígelos"
                className="sr-only"
                disabled={zonaCerrada}
                onChange={(e) => {
                  void leer(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
            </label>

            {grupos.length ? (
              <section aria-labelledby="h-grupos" className="flex flex-col gap-3">
                <h2 id="h-grupos" className="text-xl font-bold text-primary">
                  Operaciones del lote
                </h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  {grupos.map((g, i) => {
                    const creada = creadaDe.get(g.rut);
                    const bloqueado = !!creada || ocupado;
                    return (
                      <Card key={g.rut} className="py-0">
                        <CardContent className="flex flex-col gap-4 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-primary">RUT {g.rut}</p>
                            {creada ? (
                              <Badge variant="secondary">
                                <Check aria-hidden /> Creada
                              </Badge>
                            ) : null}
                          </div>
                          <div className="flex flex-col gap-2">
                            <Label htmlFor={`lote-nombre-${i}`}>{ETIQUETA_NOMBRE}</Label>
                            <Input id={`lote-nombre-${i}`} value={g.nombre} disabled={bloqueado} onChange={(e) => editar(g.rut, { nombre: e.target.value })} className="h-10" aria-invalid={!creada && g.nombre.trim().length < 2} />
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            {requires.map((r) => (
                              <div key={r.catalog} className="flex min-w-0 flex-col gap-2">
                                <Label htmlFor={`lote-${r.catalog}-${i}`}>{r.label}</Label>
                                <Select value={g.selections[r.catalog] ?? ""} disabled={bloqueado} onValueChange={(v) => editar(g.rut, { selections: { [r.catalog]: v } })}>
                                  <SelectTrigger id={`lote-${r.catalog}-${i}`} className="h-10 w-full data-[size=default]:h-10">
                                    <SelectValue placeholder={`Elige ${r.label.toLowerCase()}`} />
                                  </SelectTrigger>
                                  <SelectContent position="popper">
                                    {(catalogs.data?.[r.catalog] ?? []).map((item) => (
                                      <SelectItem key={item.id} value={item.id}>
                                        {titleOf(pack.catalogs, r.catalog, item)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            ))}
                          </div>
                          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                            {g.archivos.map((a) => (
                              <li key={a} className="flex min-w-0 items-center gap-2">
                                <FileText className="size-4 shrink-0" aria-hidden />
                                <span className="min-w-0 break-words">{a}</span>
                              </li>
                            ))}
                          </ul>
                          {creada?.noSubidos.length ? (
                            <Alert variant="destructive">
                              <AlertDescription>
                                <p>{AVISO_NO_SUBIDOS}</p>
                                <ul className="flex flex-col gap-1">
                                  {creada.noSubidos.map((n) => (
                                    <li key={n.archivo} className="break-words">
                                      {n.archivo}: {n.motivo}
                                    </li>
                                  ))}
                                </ul>
                              </AlertDescription>
                            </Alert>
                          ) : null}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {sinAsociar.length ? (
              <section aria-labelledby="h-sin-asociar" className="flex flex-col gap-3">
                <div>
                  <h2 id="h-sin-asociar" className="text-xl font-bold text-primary">
                    Sin asociar
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">Estos archivos no se suben a ninguna operación. Agrégalos a mano en los insumos de la que corresponda.</p>
                </div>
                <Card className="py-0">
                  <CardContent className="p-5">
                    <ul className="flex flex-col gap-3">
                      {sinAsociar.map((s) => (
                        <li key={s.archivo} className="flex min-w-0 flex-col gap-0.5 text-sm">
                          <span className="flex min-w-0 items-center gap-2 font-medium text-primary">
                            <FileText className="size-4 shrink-0" aria-hidden />
                            <span className="min-w-0 break-words">{s.archivo}</span>
                          </span>
                          <span className="text-muted-foreground">{s.motivo}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </section>
            ) : null}

            {pendientes.length > LIMITE_LOTE ? (
              <Alert variant="destructive">
                <AlertDescription>{textoExcesoLote(pendientes.length)}</AlertDescription>
              </Alert>
            ) : null}
            {resultado || error ? (
              <Alert variant="destructive" role="alert">
                <AlertDescription>
                  {resultado ? <p>{resultado}</p> : null}
                  {error ? <p>{error}</p> : null}
                </AlertDescription>
              </Alert>
            ) : null}
          </>
        )}
      </div>

      {canEdit && template ? (
        <BottomBar>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="ghost" className="self-start">
              <Link href="/operaciones">
                <ArrowLeft data-icon="inline-start" aria-hidden /> Salir
              </Link>
            </Button>
            <Button type="button" variant="outline" className="self-start" disabled={ocupado || (!lecturas.length && !creadas.length)} onClick={empezarDeNuevo}>
              <RotateCcw data-icon="inline-start" aria-hidden /> Empezar de nuevo
            </Button>
          </div>
          <Button type="button" variant="brand" className="h-11 min-w-40" disabled={ocupado || !puedeCrearLote(pendientes, requires)} onClick={() => void crear()}>
            {creando ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Creando operaciones…
              </>
            ) : (
              textoBotonCrear(pendientes.length)
            )}
          </Button>
        </BottomBar>
      ) : null}
    </div>
  );
}
