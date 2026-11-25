"use client";

import Link from "next/link";
import { api } from "@capabase/core/client";
import { AlertTriangle, ArrowRight, CheckCircle2, ClipboardCheck, FileText, Loader, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { StatusBadge } from "@/components/app/status-badge";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { formatDateTime } from "@/lib/format";
import { primaryAction } from "@/lib/status";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

export default function InicioPage() {
  useTrail([{ label: "Inicio" }]);
  const { session, canEdit } = useSession();
  const stats = useResource(() => api.stats());
  const recent = useResource(() => api.listJobs({ pageSize: 6 }));

  const firstName = session.user.name.split(" ")[0];
  const cards = [
    { label: "Por revisar", value: stats.data?.pendingReview, icon: ClipboardCheck, tone: "text-warning", href: "/operaciones?estado=pendiente_revision,aprobada" },
    { label: "En proceso", value: stats.data?.inProgress, icon: Loader, tone: "text-foreground", href: "/operaciones?estado=extrayendo,generando" },
    { label: "Generadas este mes", value: stats.data?.thisMonth, icon: CheckCircle2, tone: "text-success", href: "/operaciones?estado=generada" },
    { label: "Con error", value: stats.data?.errors, icon: AlertTriangle, tone: "text-danger", href: "/operaciones?estado=error_extraccion,error_generacion" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHeader
        eyebrow={session.org.name}
        title={`Hola, ${firstName}`}
        description="Este es el estado de tus operaciones. Las que esperan tu revisión van primero."
        actions={
          canEdit ? (
            <Button asChild variant="brand" size="lg">
              <Link href="/operaciones/nueva">
                <Plus aria-hidden /> Nueva operación
              </Link>
            </Button>
          ) : null
        }
      />

      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.error ? (
          <ErrorState className="col-span-full" title="No pudimos cargar el resumen" error={stats.error} onRetry={() => void stats.reload()} />
        ) : (
          cards.map((c) => (
            <Link key={c.label} href={c.href} className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card size="sm" className="h-full transition-shadow group-hover:shadow-md">
                <CardContent className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
                    {stats.loading && stats.data === undefined ? (
                      <Skeleton className="h-8 w-10" aria-label="Cargando" />
                    ) : (
                      <p className="font-heading text-3xl font-semibold tabular-nums">{c.value ?? 0}</p>
                    )}
                  </div>
                  <c.icon className={cn("size-5", c.tone)} aria-hidden />
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="font-heading text-lg font-semibold">Operaciones recientes</CardTitle>
            <CardAction>
              <Button asChild variant="ghost" size="sm">
                <Link href="/operaciones">
                  Ver todas <ArrowRight aria-hidden />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            {recent.error ? (
              <div className="px-4">
                <ErrorState title="No pudimos cargar tus operaciones" error={recent.error} onRetry={() => void recent.reload()} />
              </div>
            ) : recent.loading && !recent.data ? (
              <div className="space-y-3 px-4" role="status" aria-label="Cargando operaciones recientes">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : !recent.data?.items.length ? (
              <div className="px-4">
                <EmptyState
                  icon={FileText}
                  title="Todavía no hay operaciones"
                  description="Crea la primera: eliges la mutuaria y el proyecto, entregas los insumos y el sistema lee los datos para que los revises."
                  action={
                    canEdit ? (
                      <Button asChild variant="brand">
                        <Link href="/operaciones/nueva">
                          <Plus aria-hidden /> Nueva operación
                        </Link>
                      </Button>
                    ) : null
                  }
                />
              </div>
            ) : (
              <ul className="divide-y">
                {recent.data.items.map((j) => {
                  const action = primaryAction(j.id, j.status);
                  return (
                    <li key={j.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <Link href={action.href} className="block truncate font-medium hover:underline">
                          {j.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <StatusBadge status={j.status} />
                          <span>Actualizada {formatDateTime(j.updatedAt)}</span>
                          {j.pendingConfirmations > 0 && (j.status === "pendiente_revision" || j.status === "aprobada") ? (
                            <span className="text-warning">{j.pendingConfirmations} por confirmar</span>
                          ) : null}
                        </div>
                      </div>
                      <Button asChild size="sm" variant={j.status === "pendiente_revision" ? "brand" : "outline"} className="self-start sm:self-auto">
                        <Link href={action.href}>{action.label}</Link>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit bg-ink text-ink-foreground ring-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold">
              <ShieldCheck className="size-5 text-gold" aria-hidden /> Cómo trabajamos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm text-ink-foreground/85">
              <li>
                <span className="font-semibold text-ink-foreground">1. Crea la operación</span> con la mutuaria y el proyecto.
              </li>
              <li>
                <span className="font-semibold text-ink-foreground">2. Entrega los insumos</span> desde la carpeta del comprador o subiéndolos.
              </li>
              <li>
                <span className="font-semibold text-ink-foreground">3. Revisa cada dato</span> con el documento al lado y confirma lo que exige criterio profesional.
              </li>
              <li>
                <span className="font-semibold text-ink-foreground">4. Aprueba</span>: la escritura sale con tu plantilla fija y queda en la carpeta del comprador.
              </li>
            </ol>
            <p className="mt-4 border-t border-white/15 pt-3 text-xs text-ink-foreground/70">
              El sistema solo lee datos; nunca redacta la escritura. Nada se genera ni se envía sin tu aprobación.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
