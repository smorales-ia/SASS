"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@capabase/core/client";
import { ChartColumn } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { SIN_DATO } from "@/lib/etapas";
import { MES, mesInicial, vistaMensual } from "@/lib/reportes";
import { useResource } from "@/lib/use-resource";

/** Vista mensual (#66 RF-74): las operaciones creadas en el mes por mutuaria y etapa, el tiempo por etapa y los datos corregidos */
export default function ReportesPage() {
  useTrail([{ label: "Reportes" }]);
  return (
    <Suspense fallback={<LoadingState label="Cargando el reporte…" />}>
      <Reportes />
    </Suspense>
  );
}

function Reportes() {
  const params = useSearchParams();
  const { pack } = useSession();
  const etapas = pack.stages ?? [];
  const [mes, setMes] = useState(() => mesInicial(params.get("mes"), new Date()));
  // lo escrito y lo consultado van aparte: donde el campo de mes es de texto (Firefox y Safari de escritorio), escribir no
  // se revierte y solo un «AAAA-MM» completo cambia el mes consultado
  const [texto, setTexto] = useState(mes);
  const cambiarTexto = (valor: string) => {
    setTexto(valor);
    if (MES.test(valor)) setMes(valor);
  };
  const reporte = useResource(() => api.monthlyReport(mes), [mes]);
  const vista = reporte.data ? vistaMensual(reporte.data, etapas) : null;

  return (
    <div className="space-y-5">
      <PageHeader title="Reportes" />

      <Card className="py-0">
        <CardContent className="flex flex-col gap-1 p-4 sm:max-w-xs">
          <Label htmlFor="reporte-mes">Mes</Label>
          <Input id="reporte-mes" type="month" placeholder="AAAA-MM" value={texto} onChange={(e) => cambiarTexto(e.target.value)} className="h-11 sm:h-10" />
        </CardContent>
      </Card>

      {reporte.error ? (
        <ErrorState title="No pudimos cargar el reporte" error={reporte.error} onRetry={() => void reporte.reload()} />
      ) : reporte.loading || !vista ? (
        <LoadingState label="Cargando el reporte…" />
      ) : vista.vacia ? (
        <EmptyState icon={ChartColumn} title="No hay operaciones creadas en este mes." />
      ) : (
        <>
          <Card className="py-0">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="text-base font-bold text-primary">Operaciones por mutuaria y etapa</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2">
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mutuaria</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      {etapas.map((e) => (
                        <TableHead key={e.id} className="text-right">
                          {e.label}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vista.grupos.map((g, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{g.nombre}</TableCell>
                        <TableCell className="text-right">{g.total}</TableCell>
                        {g.etapas.map((e) => (
                          <TableCell key={e.rotulo} className="text-right">
                            {e.total}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <ul className="flex flex-col gap-3 md:hidden">
                {vista.grupos.map((g, i) => (
                  <li key={i} className="rounded-md border p-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 font-medium break-words">{g.nombre}</span>
                      <span className="shrink-0 text-sm font-semibold">{g.total}</span>
                    </div>
                    <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
                      {g.etapas.map((e) => (
                        <div key={e.rotulo} className="contents">
                          <dt className="min-w-0 break-words text-muted-foreground">{e.rotulo}</dt>
                          <dd className="text-right">{e.total}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="text-base font-bold text-primary">Tiempo por etapa</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2">
              <ul className="flex flex-col gap-1 text-sm">
                {vista.tiempos.map((t) => (
                  <li key={t} className="break-words">
                    {t}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="text-base font-bold text-primary">Datos corregidos por campo</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2">
              {vista.corregidos.length ? (
                <ul className="flex flex-col gap-1 text-sm">
                  {vista.corregidos.map((c) => (
                    <li key={c.rotulo} className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 break-words">{c.rotulo}</span>
                      <span className="shrink-0 font-semibold">{c.total}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">{SIN_DATO}</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
