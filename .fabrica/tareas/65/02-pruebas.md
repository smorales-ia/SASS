# Pruebas en rojo · tarea 65 · bloque 7/9 (RF-66)

Spec: `01-spec.md`. Datos inventados y la ODE de `muestras/` (RN-12); `MemoryStore`, carpeta temporal, `LocalGateway`
(o un gateway simulado), SDK y `fetch` simulados.

N = `capabase_core/test/ingreso.test.ts` · S = `capabase_core/test/solo-lectura.test.ts` ·
P = `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` · L = `capausuario_nicho_juridico/lib/lote.test.ts`

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | N | `C1 · propone nombre, RUT y los ítems que aparecen en el texto` | 404 «Ruta no encontrada» en vez de 200 |
| C2 | N | `C2 · el ítem se reconoce por su RUT y el RUT se normaliza` | igual que C1 |
| C3 | N | `C3 · con ninguno o con varios ítems no se propone nada` | igual que C1 |
| C4 | N | `C4 · lo que no se puede asociar sale con su motivo, sin adivinar ni usar la IA` | 404 en vez de 200 |
| C5 | N | `C5 · proponer no escribe nada` | las 8 llamadas dan 404 (gemelo de presencia) |
| C6 | N | `C6 · rol, archivo, formato, plantilla y tope` | `(a) lector`: 404 en vez de 403 |
| C7 | S | `C1 · C8 · cuenta suspendida: toda mutación … responde 402` (caso que ya existe) | 28 rutas y la tabla trae 29 |
| C8 | N | `C8 · la propuesta solo usa ítems de la propia empresa` | 404 en vez de 200 |
| C9 | N | `C9 · packInfo y SDK` | `intake` `undefined` en `GET pack` |
| C10 | N | `C10 · sin términos del rubro en lo común` | `src/ingreso/propuesta.ts`: `false` en vez de `true` |
| C12 | P | `C12 · la escritura se puede crear desde la ODE` | `intake` `undefined` en `escritura` |
| C13 | P | `C13 · la ODE de muestra propone el comprador y nada que no traiga` | `app.proposeFromFile` `undefined` |
| C14 | P | `C14 · mutuaria y proyecto que la ODE nombra se proponen` | igual que C13 |
| C15 | L | `C15 · agrupa por RUT y deja a la vista lo que no asocia` | `Cannot find module '/lib/lote'` (la spec lo crea) |
| C16 | L | `C16 · hasta 30 grupos completos` | igual que C15 |
| C17 | L | `C17 · textos del lote` | igual que C15 |
| C18 | L | `C18 · crea una a una y sube cada archivo a su operación` | igual que C15 |
| C19 | L | `C19 · se detiene en el primer error y dice qué quedó sin subir` | igual que C15 |
| C20 | L | `C20 · la propuesta de la ODE en el formulario` | igual que C15 |

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/ingreso.test.ts test/solo-lectura.test.ts` → 6 pasados, 10 fallidos
  (los 6 que pasan son C2 a C7 de RF-13, sin cambios).
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/lote.test.ts tests/crear-desde-insumos.test.ts` → 0 pasados,
  9 fallidos.
- `pnpm typecheck` (raíz, tras `pnpm install --frozen-lockfile`) → sin errores en los 4 paquetes. Lo que aún no existe en
  los tipos (`intake`, `proposeFromFile`, `lib/lote`) se tipa en el test.

## Para el constructor
- **`capabase_core/test/aislamiento/casos-ingreso.ts` lo creas tú** (§4 de la spec): el candado del probador solo deja
  `*.test.ts`. Exporta `casos` con un solo elemento de `clave: "POST templates/:id/intake"` y `tipo: "propio"` (forma de
  `casos-muestra.ts`; la petición lleva el archivo en el campo `file`). C8 lo importa y la matriz de
  `test/aislamiento.test.ts` lo exige en cuanto exista la ruta.
- **Formas de `lib/lote.ts` que la spec no fijaba y los tests sí:**
  - `agruparLote(lecturas)`: cada lectura es la `IntakeProposal` del archivo o `{ fileName, error }` si fue rechazado.
  - `grupoListo(grupo, requires)` y `puedeCrearLote(grupos, requires)`.
  - `crearLote({ templateId, grupos, archivos, api })`: `archivos` es un `Map<string, File>` con la clave de
    `grupo.archivos`.
  - `aplicarPropuesta` y `pendientesPropuesta` reciben `(propuesta, requires, catalogos)`, con
    `catalogos = { <mantenedor>: [{ id, … }] }`; `textoPendientesPropuesta(pendientes)`.
- **Nombres repetidos (no lo cubre la spec):** los grupos guardan los archivos por nombre; dos compradores con un archivo
  del mismo nombre (p. ej. «ODE.xlsx») chocarían en el `Map`. La pantalla del lote debe dar a cada lectura un `fileName`
  único antes de `agruparLote`.

## Cn sin test
| Cn | Verificación | Motivo |
|---|---|---|
| C11 | el `rg` de la spec sobre `CONTRATO-UI.md` | documentación |
| C21, C22 | los `rg` de la spec | pantallas: el nicho no tiene entorno DOM; la lógica va en C15–C20 |
| C23 | los `rg` y el `git diff` de la spec | revisión de las pantallas y de las líneas agregadas |
| C24 | el `git diff --stat` de la spec | el nicho genérico no cambia |

C8 además pide `pnpm --filter @capabase/core test aislamiento` sin fallas (prueba que ya existe).

## Candado
- `capabase_core/test/ingreso.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts`
- `capausuario_nicho_juridico/lib/lote.test.ts`
