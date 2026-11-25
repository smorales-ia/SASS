"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type CatalogItem } from "@capabase/core/client";
import { ArrowRight, BookOpenCheck, FolderTree, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";
import { useResource } from "@/lib/use-resource";

const TEMPLATE_ID = "escritura";

export default function NuevaOperacionPage() {
  useTrail([{ label: "Operaciones", href: "/operaciones" }, { label: "Nueva operación" }]);
  const router = useRouter();
  const { pack, canEdit } = useSession();
  const template = pack.templates.find((t) => t.id === TEMPLATE_ID);
  const requires = template?.requires ?? [];

  const catalogs = useResource(async () => {
    const entries = await Promise.all(requires.map(async (r) => [r.catalog, await api.listCatalog(r.catalog)] as const));
    return Object.fromEntries(entries) as Record<string, CatalogItem[]>;
  });

  const [name, setName] = useState("");
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing = requires.filter((r) => catalogs.data && !catalogs.data[r.catalog]?.length);
  const titleOf = (catalogId: string, item: CatalogItem) => {
    const def = pack.catalogs.find((c) => c.id === catalogId);
    return item.data[def?.titleField ?? "nombre"] ?? item.id;
  };
  const selectedTitle = (catalogId: string) => {
    const item = catalogs.data?.[catalogId]?.find((i) => i.id === selections[catalogId]);
    return item ? titleOf(catalogId, item) : null;
  };
  const ready = name.trim().length > 1 && requires.every((r) => selections[r.catalog]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setCreating(true);
    setError(null);
    try {
      const job = await api.createJob({ templateId: TEMPLATE_ID, name: name.trim(), selections });
      toast.success("Operación creada. Ahora entrega los insumos.");
      router.push(`/operaciones/${job.id}/insumos`);
    } catch (err) {
      setError(errorMessage(err, "No se pudo crear la operación. Inténtalo de nuevo."));
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Nueva operación"
        description="Indica quién compra y elige la mutuaria y el proyecto. Con eso se arma la carpeta del comprador y se cargan los datos fijos del proyecto."
      />

      {!canEdit ? (
        <Alert>
          <AlertDescription>Tu rol es de solo lectura: puedes ver las operaciones, pero no crear nuevas. Pide a la persona administradora que cambie tu rol.</AlertDescription>
        </Alert>
      ) : catalogs.error ? (
        <ErrorState title="No pudimos cargar las mutuarias y los proyectos" error={catalogs.error} onRetry={() => void catalogs.reload()} />
      ) : catalogs.loading && !catalogs.data ? (
        <LoadingState label="Cargando mutuarias y proyectos…" />
      ) : missing.length ? (
        <EmptyState
          icon={BookOpenCheck}
          title={`Primero agrega ${missing.map((m) => (m.catalog === "mutuarias" ? "una mutuaria" : m.catalog === "proyectos" ? "un proyecto" : m.label.toLowerCase())).join(" y ")}`}
          description="La escritura toma de los mantenedores al representante del acreedor, los antecedentes del inmueble matriz, los deslindes y las superficies. Sin ellos no se puede crear la operación."
          action={
            <Button asChild variant="brand">
              <Link href="/mantenedores">Ir a Mantenedores</Link>
            </Button>
          }
        />
      ) : (
        <form onSubmit={create}>
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg font-semibold">Datos de la operación</CardTitle>
              <CardDescription>Todo esto se puede corregir más adelante en la revisión de datos.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="op-name">Nombre del comprador</Label>
                <Input
                  id="op-name"
                  required
                  autoFocus
                  placeholder="Nombre y apellidos, como se usa en la carpeta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-describedby="op-name-hint"
                  className="h-10"
                />
                <p id="op-name-hint" className="text-xs text-muted-foreground">
                  Identifica la operación y da nombre a la carpeta del comprador.
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {requires.map((r) => (
                  <div key={r.catalog} className="space-y-1.5">
                    <Label htmlFor={`sel-${r.catalog}`}>{r.label}</Label>
                    <Select value={selections[r.catalog] ?? ""} onValueChange={(v) => setSelections((s) => ({ ...s, [r.catalog]: v }))}>
                      <SelectTrigger id={`sel-${r.catalog}`} className="h-10 w-full data-[size=default]:h-10">
                        <SelectValue placeholder={`Elige ${r.label.toLowerCase()}`} />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {(catalogs.data?.[r.catalog] ?? []).map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {titleOf(r.catalog, item)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <div className="flex gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
                <FolderTree className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">Carpeta del comprador</p>
                  <p className="break-words text-muted-foreground">
                    {[selectedTitle("mutuarias") ?? "Mutuaria", selectedTitle("proyectos") ?? "Proyecto", "Operaciones individuales", name.trim() || "Comprador"].join(" / ")}
                  </p>
                  <p className="text-xs text-muted-foreground">Si no existe se crea con esta estructura; nunca se duplican las carpetas de la mutuaria ni del proyecto.</p>
                </div>
              </div>
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
            <CardFooter className="flex justify-end gap-2 border-t py-3">
              <Button asChild variant="ghost">
                <Link href="/inicio">Cancelar</Link>
              </Button>
              <Button type="submit" variant="brand" disabled={!ready || creating}>
                {creating ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden /> Creando la operación…
                  </>
                ) : (
                  <>
                    Crear y entregar insumos <ArrowRight aria-hidden />
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}
    </div>
  );
}
