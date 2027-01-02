VEREDICTO: PASA

# Auditoría ciega · tarea 166 · vuelta 1

Auditor: auditor-ciego · fecha: 2027-01-02 · HEAD `a39b5e0` · base `origin/dev` · leído de la carpeta solo `01-spec.md`.

## Criterios del cambio

| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/ayudantes/colecciones.test.ts:20-37` replica los cinco archivos de la spec y exige `nombres` = `["col_constante","col_exportada","col_generico","col_literal"]`, `donde["col_constante"]` = `["capabase_core/src/a/dos.ts:4"]`, `sinResolver` = `[]`. vitest verbose: `✓ … C1 · descubre literales, constantes y exportadas sin lista a mano`. |
| C2 | OK | `colecciones.test.ts:39-47`: `aperturasFueraDeDatos(archivos, nombres)` = `["capabase_core/src/plataforma/otra.ts:1"]`, `✓ C2`. `grep -rn "POR_EMPRESA" capabase_core/test` → sin salida, `exit=1`. |
| C3 | OK | `colecciones.test.ts:49-72`: `sinResolver` = `["capabase_core/src/x/y.ts:1 · nombreNuevo"]`, `nombres` = `[]`, doble `export const` también sin resolver; `✓ C3`. Implementación en `colecciones.ts:253-265` (`resolver`: `fuera.length > 1` → `undefined`). |
| C4 | OK | `colecciones.test.ts:74-110`: `sinResolver` = `[]`, `arrayContaining` de las 13, `donde["operaciones_borradas"]` ∋ `limites.ts:43`, `donde["vistos_carpeta"]` ∋ `carpeta-vigilada.ts:130`, fila `NOMBRES_POR_VARIABLE` = `COLECCIONES_DE_TRABAJO.map(c => c.coleccion)`; `✓ C4`. Comprobado en el código real: `capabase_core/src/plataforma/limites.ts:43` abre `"operaciones_borradas"`; `carpeta-vigilada.ts:44` `const VISTOS = "vistos_carpeta"` y `:130` `.collection<RegistroVisto>(VISTOS)`; `retencion.ts:14-17` define las dos de trabajo. Sonda propia con `fuentesDelNucleo()`: 13 nombres exactos, `sinResolver: []`, `donde["correos_entrada"]` = `[capabase.ts:2036, correo-entrada.ts:138]` (la fila de variable sí se aplica), `donde["equivalencias"]` = `[capabase.ts:639]`. |
| C5 | OK | `capabase_core/test/aislamiento.test.ts:654-664` (C10): `fuentesDelNucleo()`, `sinResolver` = `[]`, `sinRazon` = `[]`, `vigiladas` ∋ `operaciones_borradas`, `vistos_carpeta`, `aperturasFueraDeDatos(archivos, conjunto.vigiladas)` = `[]`. vitest verbose: `✓ aislamiento · FileStore > C10` y `✓ aislamiento · PostgresStore > C10`. |
| C6 | OK | `colecciones.test.ts:112-125` con los dos textos literales de la spec: `nombres` = `["real"]`, `donde["real"]` = `["capabase_core/src/x/c.ts:3"]`, `aperturasFueraDeDatos` = `["capabase_core/src/engine/d.ts:4"]`, `sinComentarios("a // b\nc")` con 2 líneas; `✓ C6`. `colecciones.ts:40-116` (`sinComentarios` reemplaza por espacios y conserva `\n`). |
| C7 | OK | `colecciones.test.ts:127-145`: `{ vigiladas: ["a","c"], sinRazon: ["c"] }`, `sinRazon` real = `[]`, cada fila de `NOMBRES_POR_VARIABLE` con `razon.trim() !== ""`; `✓ C7`. `EXCLUIDAS` = `[]` (`colecciones.ts:31`), fila única con razón (`colecciones.ts:20-27`). |
| C8 | OK | `TZ=UTC pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/ayudantes/colecciones.test.ts` → `Test Files 2 passed (2) · Tests 34 passed (34)`, con `FileStore` y `PostgresStore`. C9 conserva 10 `expect(v(` antes (`git show origin/dev:…`) y después; en el diff solo cambia la línea de `v` (`aperturasFueraDeDatos([{ ruta, texto }], ["jobs", "cobros"])`). `git diff origin/dev...HEAD -- capabase_core/test/aislamiento.test.ts ':(exclude).fabrica'`: hunks solo en el import (`+1` línea), borrado de `POR_EMPRESA` y de `aperturasFueraDeDatos`, C9 y C10. `path`, `fs`, `fileURLToPath` siguen usados (`aislamiento.test.ts:205-208,306-310`): lint en verde. |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 166`)

```
CE1 OK · 24 archivos, todos en la spec o en .fabrica/tareas/166/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`.

## Alcance (`git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'`)

| Archivo | Cambio | Alcance |
|---|---|---|
| `capabase_core/test/ayudantes/colecciones.ts` | nuevo, 329 líneas | dentro (§4 crear) |
| `capabase_core/test/ayudantes/colecciones.test.ts` | nuevo, 146 líneas | dentro (§4 crear) |
| `capabase_core/test/aislamiento.test.ts` | +9 / −29 | dentro (§4 modificar) |

Alcance NO respetado: ningún archivo de `capabase_core/src/`, de los nichos, `docs/brain/INDICE.md`, `docs/brain/pruebas/**`, `package.json` ni lockfile en el diff; `cargarRutas`, `rutasSinCaso`, `publicasFueraDeLista` y `casos-*.ts` sin tocar; sin dependencia nueva (el ayudante trabaja sobre texto, RO-119).

## Reglas duras

- Carpeta de la Spec (`docs/_md/`) y `docs/brain/**` intactos: `git diff --stat origin/dev...HEAD -- docs/_md docs/brain` vacío.
- Sin `idea_base/`, `.env*` ni `.data/` en el diff; los fixtures de C1–C3 y C6 son inventados.
- Nombres en español en `capabase_core/test/ayudantes/` (hermano `rutas-publicas.ts`): coherente con la regla de idioma por carpeta.
- Sin pantalla, sin mensajes al usuario, sin cambios de estados de la cuenta: `stack-app`, `plataforma-datos` y §Mensajes no se activan.
- Spec §1.2 RF-03 (b) leída por el mapa (líneas 38-45): la lista blanca sigue por carpeta `capabase_core/src/datos/` (`colecciones.ts:299`).
- Hueco declarado en la spec §6 (alias `const c = store.paraEmpresa(o); c.collection("x")`) sigue existiendo y no es de esta tarea; en `capabase_core/src/` hoy no hay `paraEmpresa(` sin `.collection` en la misma línea fuera de las definiciones de `store/*.ts` (grep).

## Comandos corridos

| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` | 3 archivos, +484 / −29 |
| `node scripts/fabrica/alcance.mjs verificar 166` | CUMPLE (arriba) |
| `grep -rn "POR_EMPRESA" capabase_core/test` | sin salida (exit 1) |
| `TZ=UTC pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/ayudantes/colecciones.test.ts` | 2 archivos, 34 pruebas en verde |
| `TZ=UTC pnpm test` | core 143 archivos / 1662 ✓ · capa_estructura_sass 69 / 358 ✓ · genérico 6 / 14 ✓ · jurídico 51 / 235 ✓ · exit 0 |
| `pnpm typecheck` | 4 paquetes `Done`, exit 0 |
| `pnpm lint` | 0 errores, 7 avisos preexistentes en `capausuario_nicho_juridico` (fuera del diff), exit 0 |
| `pnpm brain:check` | exit 0 (avisos de tamaño de agentes, preexistentes) |
| `pnpm spec:check` | mapa al día, 129 archivos, 0 errores |
| `pnpm test:hooks` | 1052 tests, 0 fail |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo `capabase_core/test/**`) |

## Observaciones (no son FAIL)

- `resolver` (`colecciones.ts:253-265`): si la constante exportada está en un solo otro archivo pero con dos valores, cae a `NOMBRES_POR_VARIABLE` en vez de quedar sin resolver; el orden difiere un matiz del §3 de la spec, sin efecto en el código de hoy (C4 y la sonda lo miden).
- `docs/brain/INDICE.md:29` sigue nombrando `POR_EMPRESA`: la spec lo deja fuera de alcance a propósito (riesgo alto) y lo manda al bibliotecario.
