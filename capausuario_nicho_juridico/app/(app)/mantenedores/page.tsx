"use client";

import { useState } from "react";
import { formatNumber, formatRut, isValidRut } from "@capabase/core";
import { api, type CatalogItem, type PackInfo } from "@capabase/core/client";
import { BookOpenCheck, Info, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDateTime } from "@/lib/format";
import { useResource } from "@/lib/use-resource";

type CatalogDef = PackInfo["catalogs"][number];

export default function MantenedoresPage() {
  useTrail([{ label: "Mantenedores" }]);
  const { pack } = useSession();
  const catalogs = pack.catalogs;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Estudio"
        title="Mantenedores"
        description="Los datos fijos que alimentan cada escritura y que no vienen en los insumos de la operación."
      />
      <Alert className="border-border bg-card">
        <Info className="text-link" aria-hidden />
        <AlertDescription>
          Cada cambio crea una nueva versión del ítem. Las escrituras anteriores conservan los datos con que se hicieron; las siguientes usan la versión vigente.
        </AlertDescription>
      </Alert>
      {catalogs.length ? (
        <Tabs defaultValue={catalogs[0].id}>
          <TabsList className="h-auto">
            {catalogs.map((c) => (
              <TabsTrigger key={c.id} value={c.id}>
                {c.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {catalogs.map((c) => (
            <TabsContent key={c.id} value={c.id} className="pt-3">
              <CatalogPanel def={c} />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <EmptyState icon={BookOpenCheck} title="Este producto no usa mantenedores" />
      )}
    </div>
  );
}

function CatalogPanel({ def }: { def: CatalogDef }) {
  const { canEdit } = useSession();
  const items = useResource(() => api.listCatalog(def.id), [def.id]);
  const [editing, setEditing] = useState<CatalogItem | "new" | null>(null);
  const columns = def.fields.filter((f) => f.key !== def.titleField && f.type !== "longtext").slice(0, 2);

  async function remove(item: CatalogItem) {
    try {
      await api.deleteCatalogItem(def.id, item.id);
      toast.success(`Se eliminó ${item.data[def.titleField]}.`);
      void items.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-bold text-primary">{def.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{def.description}</p>
        </div>
        {canEdit ? (
          <Button variant="brand" className="shrink-0" onClick={() => setEditing("new")}>
            <Plus data-icon="inline-start" aria-hidden /> Agregar {def.singular.toLowerCase()}
          </Button>
        ) : null}
      </div>

      {items.error ? (
        <ErrorState title={`No pudimos cargar ${def.name.toLowerCase()}`} error={items.error} onRetry={() => void items.reload()} />
      ) : items.loading && !items.data ? (
        <LoadingState label={`Cargando ${def.name.toLowerCase()}…`} />
      ) : !items.data?.length ? (
        <EmptyState
          icon={BookOpenCheck}
          title={`Aún no hay ${def.name.toLowerCase()}`}
          description={`Agrega ${def.singular === "Mutuaria" ? "la primera" : "el primero"} para poder crear operaciones.`}
          action={canEdit ? <Button variant="brand" onClick={() => setEditing("new")}>Agregar {def.singular.toLowerCase()}</Button> : null}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">{def.fields.find((f) => f.key === def.titleField)?.label ?? "Nombre"}</TableHead>
                {columns.map((c) => (
                  <TableHead key={c.key} className="hidden md:table-cell">
                    {c.label}
                  </TableHead>
                ))}
                <TableHead>Versión</TableHead>
                <TableHead className="hidden sm:table-cell">Actualizado</TableHead>
                <TableHead className="pr-4 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.data.map((it) => (
                <TableRow key={it.id}>
                  <TableCell className="max-w-[16rem] pl-4 font-semibold whitespace-normal text-primary">{it.data[def.titleField]}</TableCell>
                  {columns.map((c) => (
                    <TableCell key={c.key} className="hidden md:table-cell">
                      {c.type === "rut" ? formatRut(it.data[c.key]) : it.data[c.key] || <span className="text-muted-foreground">Sin dato</span>}
                    </TableCell>
                  ))}
                  <TableCell>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-primary">v{it.version}</span>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{formatDateTime(it.updatedAt)}</TableCell>
                  <TableCell className="pr-4">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => setEditing(it)} aria-label={`${canEdit ? "Editar" : "Ver"} ${it.data[def.titleField]}`}>
                        <Pencil aria-hidden /> {canEdit ? "Editar" : "Ver"}
                      </Button>
                      {canEdit ? (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="icon-sm" variant="ghost" aria-label={`Eliminar ${it.data[def.titleField]}`}>
                              <Trash2 aria-hidden />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar {it.data[def.titleField]}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                No podrás elegirlo en operaciones nuevas. Las escrituras ya generadas conservan sus datos. Esta acción no se puede deshacer.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => void remove(it)} className="bg-danger text-white hover:bg-danger/90">
                                Eliminar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ItemDialog
        def={def}
        item={editing}
        readOnly={!canEdit}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          void items.reload();
        }}
      />
    </div>
  );
}

function ItemDialog({ def, item, readOnly, onClose, onSaved }: { def: CatalogDef; item: CatalogItem | "new" | null; readOnly: boolean; onClose: () => void; onSaved: () => void }) {
  const open = item !== null;
  const isNew = item === "new";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        {open ? <ItemForm key={isNew ? "new" : item.id} def={def} item={isNew ? null : item} readOnly={readOnly} onClose={onClose} onSaved={onSaved} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ItemForm({ def, item, readOnly, onClose, onSaved }: { def: CatalogDef; item: CatalogItem | null; readOnly: boolean; onClose: () => void; onSaved: () => void }) {
  const [data, setData] = useState<Record<string, string>>(() => {
    const d: Record<string, string> = {};
    for (const f of def.fields) {
      const v = item?.data[f.key] ?? "";
      d[f.key] = f.type === "rut" ? formatRut(v) : f.type === "number" && v ? formatNumber(v) : v;
    }
    return d;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const problems: Record<string, string> = {};
  for (const f of def.fields) {
    const v = (data[f.key] ?? "").trim();
    if (f.required && !v) problems[f.key] = "Obligatorio";
    else if (v && f.type === "rut" && !isValidRut(v)) problems[f.key] = "RUT no válido";
    else if (v && f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) problems[f.key] = "Correo no válido";
    else if (v && f.type === "number" && !/^[\d.,\s]+$/.test(v)) problems[f.key] = "Debe ser un número";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(problems).length) return;
    setSaving(true);
    setError(null);
    const payload: Record<string, string> = {};
    for (const f of def.fields) {
      let v = (data[f.key] ?? "").trim();
      if (f.type === "rut" && v) v = formatRut(v);
      payload[f.key] = v;
    }
    try {
      if (item) await api.updateCatalogItem(def.id, item.id, payload);
      else await api.createCatalogItem(def.id, payload);
      toast.success(item ? `Cambios guardados. ${def.singular} queda en la versión ${item.version + 1}.` : `${def.singular} agregado.`);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <DialogHeader>
        <DialogTitle>{readOnly ? def.singular : item ? `Editar ${def.singular.toLowerCase()}` : `Agregar ${def.singular.toLowerCase()}`}</DialogTitle>
        <DialogDescription>
          {item ? `Versión vigente: ${item.version}. Al guardar se crea la versión ${item.version + 1}; las escrituras anteriores conservan la que tenían.` : "Los campos con * son obligatorios."}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        {def.fields.map((f) => {
          const id = `cat-${f.key}`;
          const problem = touched ? problems[f.key] : undefined;
          const wide = f.type === "longtext" || f.key === def.titleField;
          const set = (v: string) => setData((d) => ({ ...d, [f.key]: v }));
          return (
            <div key={f.key} className={wide ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
              <Label htmlFor={id}>
                {f.label}
                {f.required ? <span className="text-danger">*</span> : null}
              </Label>
              {f.type === "longtext" ? (
                <Textarea id={id} value={data[f.key]} onChange={(e) => set(e.target.value)} rows={4} disabled={readOnly} aria-invalid={!!problem || undefined} className="font-serif" />
              ) : (
                <Input
                  id={id}
                  type={f.type === "email" ? "email" : "text"}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  value={data[f.key]}
                  onChange={(e) => set(e.target.value)}
                  onBlur={() => f.type === "rut" && data[f.key] && set(formatRut(data[f.key]))}
                  disabled={readOnly}
                  aria-invalid={!!problem || undefined}
                  placeholder={f.type === "rut" ? "12.345.678-5" : undefined}
                  className="h-9"
                />
              )}
              {problem ? <p className="text-xs text-danger">{problem}</p> : null}
            </div>
          );
        })}
      </div>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {readOnly ? "Cerrar" : "Cancelar"}
        </Button>
        {!readOnly ? (
          <Button type="submit" variant="brand" disabled={saving}>
            {saving ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        ) : null}
      </DialogFooter>
    </form>
  );
}
