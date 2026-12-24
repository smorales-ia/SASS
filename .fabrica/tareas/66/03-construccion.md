# Construcción · tarea 66 · bloque 2/7 (RF-68) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/cotejo.ts | A | `compareItem` (R1–R3, opción como palabra entera, igualdad exacta `sameExpected`, IA comprobada en el texto); `variantsOf` y `enumStem` pasan aquí desde `capabase.ts`; reexporta `compareFieldList` y `compareFieldsFor` (ver Desvíos) |
| capabase_core/src/engine/capabase.ts | M | `compareRead` lee el ítem elegido del mantenedor de `fieldsBy` (versión actual, misma empresa) y arma la lista con `compareFieldsFor`; cada ítem sale de `compareItem`. Se quitan `variantsOf`, `enumStem`, el `sameValue` privado y el import de `util/chile` que solo ellos usaban. Sirve también al cierre (`inscripciones-cbr`): la regla de «calza» es una sola |
| capabase_core/src/types.ts | M | `CompareConfig.fieldsBy?: { catalog; field }` y las puras `compareFieldList` y `compareFieldsFor` junto a `CompareConfig` (ver Desvíos) |
| capabase_core/src/client.ts | M | reexporta `compareFieldList` y `compareFieldsFor` (desde `./types`) |
| capausuario_nicho_juridico/lib/pack.ts | M | `visto-bueno`: los 16 de siempre + las 9 de la Respuesta RF-68 · P2, en ese orden, y `fieldsBy: { catalog: "mutuarias", field: "datosCotejo" }`; `mutuarias`: campo `datosCotejo` justo antes de `insumosExigidos` |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx | M | `STATUS_UI.unreadable` → «Revísalo tú» (tabla y tarjetas usan el mismo `STATUS_UI`) |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | `CasillasField` común (el marcado que tenía `InsumosExigidosField`); `InsumosExigidosField` lo usa sin cambiar su marcado ni su valor; `DatosCotejoField` nuevo: una casilla por clave del cotejo que declara ese campo en `fieldsBy`, con la etiqueta de `pack.fields`, guarda las claves en el orden de la lista; se guarda con el botón «Guardar» (Regla D ya cumplida) |

Los tests del candado (`capabase_core/test/cotejo.test.ts`, `tests/cotejo-por-mutuaria.test.ts`, `lib/insumos.test.ts`,
`tests/flujo-escritura.test.ts`) no se tocaron.

## Criterios → test que lo cubre
- C1 → `capabase_core/test/cotejo.test.ts` › «C1 · lista de datos a cotejar y su omisión» (verde)
- C2 → ídem › «C2 · el ítem elegido define qué se coteja» (verde)
- C3 → ídem › «C3 · un RUT dentro de otro no calza» (verde)
- C4 → ídem › «C4 · un monto dentro de otro no calza» (verde)
- C5 → ídem › «C5 · una fecha exige igualdad exacta» (verde)
- C6 → ídem › «C6 · un nombre parcial no calza» (verde)
- C7 → ídem › «C7 · una opción calza solo como palabra entera» (verde)
- C8 → ídem › «C8 · lo que dice la IA se comprueba en el documento» (verde)
- C9 → ídem › «C9 · lo no comprobado nunca da visto bueno» (verde)
- C10 → `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` › «C10 · lista por omisión y campo de la mutuaria» (verde)
- C11 → ídem › «C11 · la mutuaria de la operación elige los datos» (verde)
- C12 → `capausuario_nicho_juridico/lib/insumos.test.ts` › «C19 · Mutuarias trae el campo de insumos exigidos» (verde)
- C13 → `tests/flujo-escritura.test.ts`, `tests/informe-final.test.ts` y `lib/segundo-comprador.test.ts` (verdes; los dos últimos sin cambios)
- C14 → `tests/cotejo-por-mutuaria.test.ts` › «C14 · una coincidencia parcial ya no calza» (verde)
- C15 → `rg -n 'Revísalo tú' …/visto-bueno/page.tsx` da 1 línea (27, `unreadable` en `STATUS_UI`); `rg -c '"No se pudo leer"' …` no da nada (sale 1)
- C16 → `rg 'fieldsBy' …/mantenedores/page.tsx` da 3 líneas; `rg 'compareFieldList'` da 2 (import de `@capabase/core/client` en la línea 5 y el uso); `rg -c 'Guardando…'` da 1. Las casillas salen solo de `cotejo.fields` del cotejo cuyo `fieldsBy` es ese mantenedor y ese campo; sin campo de texto libre; mismo marcado que `insumosExigidos` porque los dos usan `CasillasField` (`role="group"`, `aria-label={field.label}`, `grid gap-2 sm:grid-cols-2`, `Checkbox` + `Label htmlFor` con `min-h-11 sm:min-h-0` y `break-words`, `disabled`, `field.hint` debajo)

Comandos corridos (24-dic-2026):
- `pnpm --filter @capabase/core exec vitest run test/cotejo.test.ts test/cierre.test.ts` → 29/29
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cotejo-por-mutuaria.test.ts tests/flujo-escritura.test.ts lib/insumos.test.ts tests/informe-final.test.ts lib/segundo-comprador.test.ts` → 27/27
- Suites completas: núcleo 95 archivos / 1149 tests, jurídico 31 / 130, genérico 6 / 14, todo verde
- `pnpm typecheck` verde · `pnpm lint` sin errores (2 advertencias previas en `lib/segundo-comprador.test.ts`)
- `pnpm --filter capausuario_nicho_juridico build` y `pnpm --filter capausuario_nicho_generico build` verdes
- `node scripts/fabrica/alcance.mjs verificar 66` → CE1, CE2, CE3 OK · `base-vigente.mjs revisar` → 0 (sin plantillas)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **`compareFieldList` y `compareFieldsFor` viven en `capabase_core/src/types.ts`**, no en `engine/cotejo.ts`, que las
  reexporta (así `import { compareFieldList } from "./engine/cotejo"` sigue sirviendo). Causa: con ellas en `cotejo.ts`,
  `client.ts` arrastraba `cotejo.ts → ai/heuristic.ts (findField) → util/misc.ts → node:crypto` y el build del jurídico
  fallaba (`UnhandledSchemeError: Reading from "node:crypto"`, traza `cotejo.ts → client.ts → capa_estructura_sass/src/acceso/paginas.tsx`).
  `compareItem` necesita `findField` (lo exige C6), así que `cotejo.ts` no puede ser apto para el navegador sin tocar
  `heuristic.ts`, que está fuera de §4. `types.ts` ya tiene una pura compartida con el SDK (`plazoInactividad`), y así
  el diff queda dentro de §4 (CE1 OK). Alternativa para otra tarea: cambiar en `ai/heuristic.ts` el import de
  `normalizeText` a `../util/text` (misma función) y mover las dos puras de vuelta a `cotejo.ts`.
- **`compareItem` no recibe las tablas del documento** (la firma de la spec tiene 4 parámetros). Antes, `findField`
  recibía `tables` de un borrador en planilla; ahora lee las líneas del texto. Solo cambia el lector por rótulo de un
  borrador `.xlsx`, poco probable en un visto bueno. Si se quiere conservar, basta un 5.º parámetro opcional.
- **Notas para el responsable (sin cambio de código):** con IA y un borrador escaneado (sin texto, solo visión), lo que
  diga el modelo nunca se puede comprobar en el texto: todo queda «Revísalo tú». Es lo que pide RF-68 (b) y §3 de la
  spec, pero cambia la experiencia con borradores escaneados. El resumen «N elementos no calzan o no se pudieron leer»
  y «No encontrado» quedan como estaban (spec §3 NO).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
