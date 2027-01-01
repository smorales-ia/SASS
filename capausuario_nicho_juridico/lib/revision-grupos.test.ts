/**
 * Tarea 95 · C23: la revisión separa los datos que la matriz no usa. Contrato de `revision-grupos.ts`:
 * `separarPorMatriz(fields, unusedFields?)` → `{ grupos: [nombre, campos][], fueraDeMatriz: campos[] }`.
 */
import { describe, expect, it } from "vitest";
import { pack } from "./pack";
import { separarPorMatriz } from "./revision-grupos";

const escritura = pack.templates.find((t) => t.id === "escritura")!;
const campos = escritura.fields!.map((k) => pack.fields.find((f) => f.key === k)!);

/** Los grupos de la pantalla de revisión hoy: por `group`, en el orden de los campos */
function gruposDeHoy() {
  const mapa = new Map<string, typeof campos>();
  for (const f of campos) {
    const g = f.group ?? "Otros datos";
    if (!mapa.has(g)) mapa.set(g, []);
    mapa.get(g)!.push(f);
  }
  return [...mapa.entries()];
}

const claves = (grupos: Array<[string, Array<{ key: string }>]>) => grupos.map(([g, l]) => [g, l.map((f) => f.key)]);

describe("grupos de la revisión", () => {
  it("C23 · los datos fuera de la matriz se ven aparte", () => {
    const { grupos, fueraDeMatriz } = separarPorMatriz(campos, ["inmueble.deslindes"]);
    expect(fueraDeMatriz.map((f) => f.key)).toEqual(["inmueble.deslindes"]);
    const inmueble = grupos.find(([g]) => g === "Inmueble")![1].map((f) => f.key);
    expect(inmueble).toContain("inmueble.rol");
    expect(inmueble).not.toContain("inmueble.deslindes");
    expect(claves(grupos)).toEqual(claves(gruposDeHoy()).map(([g, l]) => [g, (l as string[]).filter((k) => k !== "inmueble.deslindes")]));

    for (const sinLista of [undefined, []]) {
      const hoy = separarPorMatriz(campos, sinLista);
      expect(hoy.fueraDeMatriz).toEqual([]);
      expect(claves(hoy.grupos)).toEqual(claves(gruposDeHoy()));
    }
  });
});
