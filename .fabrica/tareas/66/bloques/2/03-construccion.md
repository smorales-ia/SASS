# Construcción · tarea 66 · bloque 2/7 (RF-68) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `cleanCatalogData`: si un cotejo del pack declara el campo en `fieldsBy` (`catalog` = este mantenedor, `field` = esta clave), se guarda sin pasar por `normalizeValue` (que corta un `text` a 300): solo las claves de `cotejo.fields` que trae `compareFieldList(String(v))`, en el orden de la lista, unidas por coma; sin ninguna válida no se guarda (vale «todas»). El tipo del campo sigue `text` (C10). Import de `compareFieldList` desde `./cotejo` |
| capabase_core/src/engine/cotejo.ts | M | `compareItem`, rama del lector por rótulo (`findField`): con `rut` o `enum` e igualdad, devuelve `{ found: null, status: "unreadable" }` en vez de `match`; `mismatch` igual; fechas, montos y textos sin cambios |

Lo construido en la vuelta 1 (cotejo.ts nuevo, compare con `fieldsBy`, `types.ts`, `client.ts`, `pack.ts`, las dos
pantallas) sigue igual; su detalle está en el commit 13516dc. Los tests del candado no se tocaron.

## Criterios → test que lo cubre
- C1 → `capabase_core/test/cotejo.test.ts` › «C1 · lista de datos a cotejar y su omisión» (verde)
- C2 → ídem › «C2 · el ítem elegido define qué se coteja» (verde)
- C3 → ídem › «C3 · un RUT dentro de otro no calza» y «C3 · lector por rótulo: RUT y opción a medias no calzan» (verdes)
- C4 → ídem › «C4 · un monto dentro de otro no calza» (verde)
- C5 → ídem › «C5 · una fecha exige igualdad exacta» (verde)
- C6 → ídem › «C6 · un nombre parcial no calza» (verde; el rótulo de texto sigue dando `mismatch` con `found`)
- C7 → ídem › «C7 · una opción calza solo como palabra entera» (verde)
- C8 → ídem › «C8 · lo que dice la IA se comprueba en el documento» (verde)
- C9 → ídem › «C9 · lo no comprobado nunca da visto bueno» (verde)
- C10 → `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` › «C10 · lista por omisión y campo de la mutuaria» (verde)
- C11 → ídem › «C11 · la mutuaria de la operación elige los datos» (verde)
- C12 → `capausuario_nicho_juridico/lib/insumos.test.ts` › «C19 · Mutuarias trae el campo de insumos exigidos» (verde)
- C13 → `tests/flujo-escritura.test.ts`, `tests/informe-final.test.ts` y `lib/segundo-comprador.test.ts` (verdes)
- C14 → `tests/cotejo-por-mutuaria.test.ts` › «C14 · una coincidencia parcial ya no calza» (verde)
- C15 → sin cambio desde la vuelta 1: `rg -n 'Revísalo tú'` da 1 línea (`unreadable` en `STATUS_UI`); `"No se pudo leer"` no aparece
- C16 → sin cambio en la pantalla desde la vuelta 1; además `tests/cotejo-por-mutuaria.test.ts` › «C16 · la elección de las 25 claves se guarda entera» (verde): las 25 claves (383 caracteres) se guardan enteras

Comandos corridos (24-dic-2026):
- `pnpm --filter @capabase/core exec vitest run test/cotejo.test.ts test/cierre.test.ts` → 30/30
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cotejo-por-mutuaria.test.ts tests/flujo-escritura.test.ts lib/insumos.test.ts tests/informe-final.test.ts lib/segundo-comprador.test.ts` → 28/28
- Suites completas: `pnpm --filter @capabase/core test` 95 archivos / 1150 tests, `pnpm --filter capausuario_nicho_juridico test` 31 / 131, genérico 6 / 14; ningún `failed`
- `pnpm typecheck` verde · `pnpm lint` 0 errores (2 advertencias previas en `lib/segundo-comprador.test.ts`)
- `node scripts/fabrica/alcance.mjs verificar 66` → CE1, CE2, CE3 OK · `base-vigente.mjs revisar --spec …/01-spec.md` → 0 (sin plantillas)

## Pendientes del aprobador (vuelta 1 → 2)
- **[rev-codigo] capabase.ts:1003 (corte a 300 en `cleanCatalogData`)** → atendido como pide el pendiente: el campo de
  `fieldsBy` se trata antes de `normalizeValue`, con las claves válidas en el orden de la lista y `continue`. El tipo
  del campo no cambia. Lo prueba «C16 · la elección de las 25 claves se guarda entera» (verde) y las dos suites completas
  sin `failed`.
- **[rev-codigo] cotejo.ts:39-42 (lector por rótulo con `rut` y `enum`)** → atendido: con igualdad devuelve
  `unreadable` y `found: null`; `mismatch` queda igual; fechas, montos y textos no cambian. Lo prueba «C3 · lector por
  rótulo: RUT y opción a medias no calzan» (verde, con sus gemelos de presencia, que calzan por `completeHit`), y C3, C6,
  C7, C13 y C14 siguen en verde.
- **[probador-rojo] (dos casos nuevos)** → los escribió el probador-rojo en la etapa 2 (están en el candado); no los toqué.

## Desvíos
- Ninguno nuevo. Siguen los de la vuelta 1 (puras del SDK en `types.ts` reexportadas por `cotejo.ts`, por el build del
  navegador; `compareItem` sin las tablas del documento).
- Nota (FA-128, sin cambio): una elección guardada solo con claves fuera de la lista (p. ej. «zzz») no se guarda y vale
  «todas», lo mismo que hace `compareFieldsFor` al leerla. Un ítem viejo que ya se hubiera guardado cortado conserva su
  texto: al cotejar, la clave cortada no calza con ninguna de la lista y se ignora (spec §3 NO: no se migran ítems).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
