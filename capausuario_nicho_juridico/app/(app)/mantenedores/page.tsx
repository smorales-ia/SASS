"use client";

import { useState } from "react";
import { formatNumber, formatRut, isValidRut } from "@capabase/core";
import { api, compareFieldList, type CatalogItem, type PackInfo } from "@capabase/core/client";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDateTime } from "@/lib/format";
import { useResource } from "@/lib/use-resource";
import { parseRefs, parseRows, tableColumns } from "@/lib/catalog-fields";
import { CAMPO_INSUMOS_EXIGIDOS, escribirInsumosExigidos, leerInsumosExigidos } from "@/lib/insumos";
import { CatalogRowsField } from "@/components/app/catalog-rows-field";
import { Checkbox } from "@/components/ui/checkbox";

type CatalogDef = PackInfo["catalogs"][number];
type CatalogField = CatalogDef["fields"][number];
/** Opción que deja vacío un `enum` opcional: el `Select` no acepta el valor "" como opción */
const SIN_ELEGIR = "__sin_elegir__";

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
          <TabsList className="max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto">
            {catalogs.map((c) => (
              <TabsTrigger key={c.id} value={c.id} className="h-11 flex-none sm:h-8">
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
  const { canEdit, pack } = useSession();
  const items = useResource(() => api.listCatalog(def.id), [def.id]);
  const [editing, setEditing] = useState<CatalogItem | "new" | null>(null);
  const columns = tableColumns(def);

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
          // «para poder crear operaciones» solo es cierto si alguna plantilla exige este mantenedor (RF-61 · C22); uno opcional no frena nada (#96)
          description={pack.templates.some((t) => t.requires?.some((r) => r.catalog === def.id && r.required !== false)) ? `Agrega ${def.singular === "Mutuaria" ? "la primera" : "el primero"} para poder crear operaciones.` : undefined}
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
  const { pack } = useSession();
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

  // `refs` y `rows` (RF-61) se editan como lista y viajan como su texto JSON: vacíos si la lista no tiene nada
  const vacio = (f: CatalogField, v: string) => (f.type === "refs" ? !parseRefs(v).length : f.type === "rows" ? !parseRows(v).length : !v);
  const problems: Record<string, string> = {};
  for (const f of def.fields) {
    const v = (data[f.key] ?? "").trim();
    if (f.required && vacio(f, v)) problems[f.key] = "Obligatorio";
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
          const insumos = f.key === CAMPO_INSUMOS_EXIGIDOS;
          // #66 RF-68: el campo que un cotejo declara en `fieldsBy` elige sus datos, solo dentro de su lista
          const cotejo = pack.compare.find((c) => c.fieldsBy?.catalog === def.id && c.fieldsBy.field === f.key);
          const wide = f.type === "longtext" || f.type === "refs" || f.type === "rows" || insumos || !!cotejo || f.key === def.titleField;
          const set = (v: string) => setData((d) => ({ ...d, [f.key]: v }));
          return (
            <div key={f.key} className={wide ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
              <Label htmlFor={id}>
                {f.label}
                {f.required ? <span className="text-danger">*</span> : null}
              </Label>
              {insumos ? (
                <InsumosExigidosField id={id} field={f} value={data[f.key]} onChange={set} disabled={readOnly} />
              ) : cotejo ? (
                <DatosCotejoField id={id} field={f} keys={cotejo.fields} value={data[f.key]} onChange={set} disabled={readOnly} />
              ) : f.type === "refs" ? (
                <RefsField id={id} field={f} value={data[f.key]} onChange={set} disabled={readOnly} />
              ) : f.type === "rows" ? (
                <CatalogRowsField id={id} label={f.label} columns={f.columns ?? []} rows={parseRows(data[f.key])} onChange={(rows) => set(JSON.stringify(rows))} disabled={readOnly} />
              ) : f.type === "date" ? (
                <Input id={id} type="date" value={data[f.key]} onChange={(e) => set(e.target.value)} disabled={readOnly} aria-invalid={!!problem || undefined} className="h-9" />
              ) : f.type === "longtext" ? (
                <Textarea id={id} value={data[f.key]} onChange={(e) => set(e.target.value)} rows={4} disabled={readOnly} aria-invalid={!!problem || undefined} className="font-serif" />
              ) : f.type === "enum" ? (
                // #96: un campo con opciones se elige, como en la revisión de datos; elegir no llama al servidor
                <Select value={data[f.key] ?? ""} onValueChange={(v) => set(v === SIN_ELEGIR ? "" : v)} disabled={readOnly}>
                  <SelectTrigger id={id} aria-invalid={!!problem || undefined} className="h-9 w-full data-[size=default]:h-9">
                    <SelectValue placeholder="Elige una opción" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {!f.required ? <SelectItem value={SIN_ELEGIR}>Sin elegir</SelectItem> : null}
                    {(f.options ?? []).map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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

/**
 * Insumos exigidos de una mutuaria (RF-63): una casilla por tipo de documento del pack. Viaja como los ids separados por
 * coma; sin ninguno marcado, la operación exige la ODE. Marcar no llama al servidor: se guarda con el formulario.
 */
function InsumosExigidosField({ id, field, value, onChange, disabled }: { id: string; field: CatalogField; value: string | undefined; onChange: (v: string) => void; disabled: boolean }) {
  const { pack } = useSession();
  return (
    <CasillasField
      id={id}
      field={field}
      options={pack.documentTypes.map((t) => ({ id: t.id, label: t.name }))}
      selected={leerInsumosExigidos(value)}
      onChange={(ids) => onChange(escribirInsumosExigidos(ids))}
      disabled={disabled}
    />
  );
}

/**
 * Datos que se cotejan (#66 RF-68): una casilla por clave de la lista del cotejo que declara este campo en `fieldsBy`,
 * con la etiqueta del dato; no hay forma de escribir otra clave. Viaja como las claves separadas por coma, en el orden de
 * la lista; sin ninguna marcada se cotejan todas. Marcar no llama al servidor: se guarda con el formulario.
 */
function DatosCotejoField({ id, field, keys, value, onChange, disabled }: { id: string; field: CatalogField; keys: string[]; value: string | undefined; onChange: (v: string) => void; disabled: boolean }) {
  const { pack } = useSession();
  const labels = new Map(pack.fields.map((f) => [f.key, f.label]));
  return (
    <CasillasField
      id={id}
      field={field}
      options={keys.map((k) => ({ id: k, label: labels.get(k) ?? k }))}
      selected={compareFieldList(value)}
      onChange={(ids) => onChange(keys.filter((k) => ids.includes(k)).join(","))}
      disabled={disabled}
    />
  );
}

/** Grupo de casillas de un campo de mantenedor que guarda una lista de ids (RF-63 y #66 RF-68); a 375 px no desborda */
function CasillasField({ id, field, options, selected, onChange, disabled }: { id: string; field: CatalogField; options: Array<{ id: string; label: string }>; selected: string[]; onChange: (ids: string[]) => void; disabled: boolean }) {
  return (
    <div className="space-y-2">
      <div id={id} role="group" aria-label={field.label} className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const cid = `${id}-${o.id}`;
          return (
            <div key={o.id} className="flex min-w-0 items-center gap-2">
              <Checkbox id={cid} checked={selected.includes(o.id)} disabled={disabled} onCheckedChange={(c) => onChange(c ? [...selected, o.id] : selected.filter((x) => x !== o.id))} />
              <Label htmlFor={cid} className="flex-1 min-h-11 sm:min-h-0 font-normal break-words">
                {o.label}
              </Label>
            </div>
          );
        })}
      </div>
      {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
    </div>
  );
}

/**
 * Campo `refs` (RF-61): una casilla por ítem del mantenedor referido de la empresa. Un id de un ítem que ya no existe no
 * se muestra pero sigue en la lista: el núcleo lo conserva al guardar sin validarlo otra vez (S4; marcar no llama al
 * servidor).
 */
function RefsField({ id, field, value, onChange, disabled }: { id: string; field: CatalogField; value: string | undefined; onChange: (v: string) => void; disabled: boolean }) {
  const { pack } = useSession();
  const refCatalog = field.ref?.catalog ?? "";
  const items = useResource(() => api.listCatalog(refCatalog), [refCatalog]);
  const def = pack.catalogs.find((c) => c.id === refCatalog);
  const elegidos = parseRefs(value);

  if (items.error) return <p className="text-sm text-danger">{errorMessage(items.error)}</p>;
  if (!items.data) return <LoadingState label={`Cargando ${(def?.name ?? field.label).toLowerCase()}…`} />;
  if (!items.data.length) return <p className="text-sm text-muted-foreground">Sin dato</p>;
  return (
    <div id={id} role="group" aria-label={field.label} className="grid gap-2 sm:grid-cols-2">
      {items.data.map((it) => {
        const cid = `${id}-${it.id}`;
        const marcado = elegidos.includes(it.id);
        return (
          <div key={it.id} className="flex min-w-0 items-center gap-2">
            <Checkbox
              id={cid}
              checked={marcado}
              disabled={disabled}
              onCheckedChange={(c) => onChange(JSON.stringify(c ? [...elegidos, it.id] : elegidos.filter((x) => x !== it.id)))}
            />
            <Label htmlFor={cid} className="flex-1 min-h-11 sm:min-h-0 font-normal break-words">
              {it.data[def?.titleField ?? "nombre"] ?? it.id}
            </Label>
          </div>
        );
      })}
    </div>
  );
}
