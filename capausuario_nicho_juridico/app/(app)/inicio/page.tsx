"use client";

import Link from "next/link";
import { api } from "@capabase/core/client";
import { ListaBienvenida, ProximosVencimientos, ResultadoNoche } from "@capabase/estructura/marco";
import { AlertTriangle, ArrowRight, ClipboardCheck, Clock3, FileCheck2, FileText, Landmark, MailCheck, Plus, Scale, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { gruposInicio } from "@/lib/etapas";
import { formatDateTime } from "@/lib/format";
import { filaOperacion } from "@/lib/lista-operaciones";
import { primaryAction } from "@/lib/status";
import { useResource } from "@/lib/use-resource";

export default function InicioPage() {
  useTrail([{ label: "Inicio" }]);
  const { session, canEdit } = useSession();
  const stats = useResource(() => api.stats());
  const recent = useResource(() => api.listJobs({ pageSize: 5 }));

  const firstName = session.user.name.split(" ")[0];
  const cards: Array<{ label: string; value: number | undefined; icon: typeof ClipboardCheck; note?: string; href: string }> = [
    { label: "Por revisar", value: stats.data?.pendingReview, icon: ClipboardCheck, note: "Esperan tu confirmación", href: "/operaciones?estado=pendiente_revision,aprobada" },
    { label: "En proceso", value: stats.data?.inProgress, icon: Clock3, note: "Leyendo o generando", href: "/operaciones?estado=extrayendo,generando" },
    { label: "Listas este mes", value: stats.data?.thisMonth, icon: FileCheck2, note: "Escrituras e informes generados", href: "/operaciones?estado=generada" },
    { label: "Con error", value: stats.data?.errors, icon: AlertTriangle, note: "Para revisar y reintentar", href: "/operaciones?estado=error_extraccion,error_generacion" },
    // #66 RF-67: los dos grupos por etapa, solo con rótulo y conteo (S8)
    ...gruposInicio(stats.data?.byStage).map((g, i) => ({ label: g.rotulo, value: stats.data ? g.total : undefined, icon: i === 0 ? MailCheck : Landmark, href: g.href })),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={session.org.name}
        title={`Hola, ${firstName}`}
        description="Este es el estado de tus operaciones. Las que esperan tu revisión van primero."
        actions={
          canEdit ? (
            <Button asChild variant="brand" className="h-11">
              <Link href="/operaciones/nueva">
                <Plus data-icon="inline-start" aria-hidden /> Nueva operación
              </Link>
            </Button>
          ) : null
        }
      />

      <ListaBienvenida hrefNuevoTrabajo="/operaciones/nueva" />

      <section aria-label="Resumen de actividad" className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.error ? (
          <ErrorState className="col-span-full" title="No pudimos cargar el resumen" error={stats.error} onRetry={() => void stats.reload()} />
        ) : (
          cards.map((c) => (
            <Link key={c.label} href={c.href} className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card className="h-full py-0 transition-shadow group-hover:shadow-sm">
                <CardContent className="flex items-start justify-between gap-2 p-5">
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{c.label}</p>
                    {stats.loading && stats.data === undefined ? (
                      <Skeleton className="mt-2 h-9 w-12" aria-label="Cargando" />
                    ) : (
                      <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums">{c.value ?? 0}</p>
                    )}
                    {c.note ? <p className="mt-1 text-xs text-muted-foreground">{c.note}</p> : null}
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-primary">
                    <c.icon className="size-5" aria-hidden />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </section>

      {/* #67 RF-80: lo que dejó la noche (solo con el trabajo nocturno habilitado y una noche con resultados) */}
      <ResultadoNoche hrefOperacion={(jobId) => `/operaciones/${jobId}`} />

      {/* #66 RF-72: lo que vence en los próximos 14 días, cada fecha con el enlace a su operación */}
      <ProximosVencimientos hrefOperacion={(jobId) => `/operaciones/${jobId}`} />

      <section aria-label="Operaciones recientes">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-primary">Operaciones recientes</h2>
            <p className="text-sm text-muted-foreground">Continúa donde lo dejaste.</p>
          </div>
          <Button asChild variant="ghost" className="text-link hover:text-link">
            <Link href="/operaciones">
              Ver todas <ArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </div>
        {recent.error ? (
          <ErrorState title="No pudimos cargar tus operaciones" error={recent.error} onRetry={() => void recent.reload()} />
        ) : recent.loading && !recent.data ? (
          <div className="flex flex-col gap-3" role="status" aria-label="Cargando operaciones recientes">
            <p className="text-sm text-muted-foreground">Estamos organizando tus operaciones recientes…</p>
            {[0, 1, 2].map((i) => (
              <Card key={i} className="py-0">
                <CardContent className="flex items-center gap-4 p-4">
                  <Skeleton className="size-11 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="mb-2 h-4 w-2/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <Skeleton className="h-7 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !recent.data?.items.length ? (
          <EmptyState
            icon={FileText}
            title="Todavía no hay operaciones"
            description="Crea la primera: eliges la mutuaria y el proyecto, entregas los insumos y el sistema lee los datos para que los revises."
            action={
              canEdit ? (
                <Button asChild variant="brand">
                  <Link href="/operaciones/nueva">
                    <Plus data-icon="inline-start" aria-hidden /> Crear mi primera operación
                  </Link>
                </Button>
              ) : null
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {recent.data.items.map((j) => {
              const action = primaryAction(j.id, j.status, j.templateId);
              const pending = j.pendingConfirmations > 0 && (j.status === "pendiente_revision" || j.status === "aprobada");
              const fila = filaOperacion(j);
              return (
                <li key={j.id}>
                  <Card className="py-0 transition-shadow hover:shadow-sm">
                    <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                      <Link href={action.href} aria-label={`Abrir la operación de ${fila.comprador}`} className="flex min-w-0 flex-1 items-center gap-4 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                          <Scale className="size-5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold break-words text-primary">{fila.comprador}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                            <span className="font-mono">{fila.identificador}</span>
                            <span aria-hidden>·</span>
                            <span className="break-words">{fila.mutuaria}</span>
                            <span aria-hidden>·</span>
                            <span className="break-words">{fila.proyecto}</span>
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                            <span>Actualizada {formatDateTime(j.updatedAt)}</span>
                            <span aria-hidden>·</span>
                            <span>{j.templateName}</span>
                            {pending ? (
                              <>
                                <span aria-hidden>·</span>
                                <span className="font-medium text-warning">{j.pendingConfirmations} por confirmar</span>
                              </>
                            ) : null}
                          </span>
                        </span>
                      </Link>
                      <div className="flex items-center justify-between gap-3 pl-[3.75rem] sm:pl-0">
                        <StatusBadge status={j.status} />
                        <Button asChild size="sm" variant={j.status === "pendiente_revision" ? "brand" : "outline"}>
                          <Link href={action.href}>{action.label}</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Card className="overflow-hidden border-0 bg-ink py-0 text-ink-foreground ring-0">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-ink-foreground/75">
              <ShieldCheck className="size-4 text-gold" aria-hidden /> Cómo trabajamos
            </p>
            <h2 className="mt-1 text-xl font-bold">De los insumos del comprador a la escritura, con tu aprobación en cada paso</h2>
            <p className="mt-1 max-w-xl text-sm text-ink-foreground/75">
              Creas la operación con la mutuaria y el proyecto, entregas los insumos, revisas cada dato con el documento al lado y apruebas. La escritura sale con tu plantilla fija y queda en la carpeta del comprador. El sistema solo lee datos; nunca redacta.
            </p>
          </div>
          {canEdit ? (
            <Button asChild variant="brand" className="shrink-0">
              <Link href="/operaciones/nueva">
                Crear operación <ArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
