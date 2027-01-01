"use client";

/**
 * Editor de un campo `rows` de mantenedor (RF-61), por ejemplo las unidades de un proyecto: un bloque apilado por fila
 * con sus columnas (sin tabla, para que a 375 px nada se desborde), y botones para agregar y quitar filas. Agregar o
 * quitar no llama al servidor: lo guarda el formulario del ítem. El bloque raíz lleva el `id` del rótulo del campo y se
 * anuncia como grupo con ese rótulo (`label`).
 */
import type { FieldDef } from "@capabase/core";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CatalogRowsField({
  id,
  label,
  columns,
  rows,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  columns: FieldDef[];
  rows: Array<Record<string, string>>;
  onChange: (rows: Array<Record<string, string>>) => void;
  disabled?: boolean;
}) {
  const primera = columns[0];
  const nombre = (primera?.label ?? "fila").toLowerCase();
  const cambiar = (i: number, key: string, value: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  return (
    <div id={id} role="group" aria-label={label} className="space-y-3">
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((row, i) => (
            <li key={i} className="space-y-3 rounded-lg border border-border p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {columns.map((c) => {
                  const cid = `${id}-${i}-${c.key}`;
                  // #96: una columna de texto largo (los deslindes de la unidad) ocupa el ancho de la fila
                  const largo = c.type === "longtext";
                  return (
                    <div key={c.key} className={largo ? "min-w-0 space-y-1.5 sm:col-span-2" : "min-w-0 space-y-1.5"}>
                      <Label htmlFor={cid}>
                        {c.label}
                        {c.required ? <span className="text-danger">*</span> : null}
                      </Label>
                      {largo ? (
                        <Textarea id={cid} value={row[c.key] ?? ""} onChange={(e) => cambiar(i, c.key, e.target.value)} rows={3} disabled={disabled} className="font-serif" />
                      ) : (
                        <Input id={cid} value={row[c.key] ?? ""} onChange={(e) => cambiar(i, c.key, e.target.value)} disabled={disabled} className="h-9" />
                      )}
                    </div>
                  );
                })}
              </div>
              {!disabled ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-11 sm:h-7"
                  onClick={() => onChange(rows.filter((_, j) => j !== i))}
                  aria-label={`Quitar ${nombre} ${row[primera?.key ?? ""] || i + 1}`}
                >
                  <Trash2 aria-hidden /> Quitar
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {!disabled ? (
        <Button type="button" size="sm" variant="outline" className="h-11 sm:h-7" onClick={() => onChange([...rows, {}])}>
          <Plus aria-hidden /> Agregar {nombre}
        </Button>
      ) : null}
    </div>
  );
}
