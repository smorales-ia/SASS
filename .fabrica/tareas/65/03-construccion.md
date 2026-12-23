# Construcción · tarea 65 · bloque 5/9 (RF-65 origen y confianza por dato) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | Pendiente 1: `const [orden] = useState(() => ordenarPorNivel(fields, job).map((f) => f.key))`; `activeFields` = los campos activos ordenados por su posición en `orden` (uno que no esté, al final y en el orden del pack). Un dato corregido pierde su nivel pero su fila no salta; la insignia sigue en vivo con `nivelDe(state)` |
| capabase_core/src/engine/values.ts | M | Pendientes 2 y 3: `export function pageSpans(text)` (marca `[Página N]`, tramo desde la marca hasta la siguiente o el final) y `export function isImageName(name)` (`png`, `jpg`, `jpeg`, `webp`). En values.ts y no en provenance.ts para no arrastrar `node:crypto` al navegador |
| capabase_core/src/engine/provenance.ts | M | Pendiente 2: `pageOf` usa `pageSpans`; se borra la expresión `MARCA_PAGINA` local |
| capabase_core/src/client.ts | M | Pendientes 2 y 3: reexporta `isImageName` y `pageSpans` junto a `listFrom` |
| capausuario_nicho_juridico/lib/nivel-lectura.ts | M | Pendientes 2 y 3: `tramoDePagina` = `pageSpans(text).find((s) => s.page === page)`; `export const esImagen = isImageName` |
| capabase_core/src/engine/capabase.ts | M | Pendientes 3 y 4: `provenance()` usa `isImageName(file.name)` y `CONFIANZA_MINIMA_DE_LECTURA`; se quita el import de `extensionOf`, que ya no se usa |
| capabase_core/src/engine/cross-check.ts | M | Pendiente 4: `export const CONFIANZA_MINIMA_DE_LECTURA = 0.5`, usada en `readOne` |

**Archivos agregados por la skill (FA-128):** `capabase_core/src/engine/values.ts` y `capabase_core/src/client.ts` no están
en §4 de esta spec. Están en §4 de otras specs de la tanda, así que CE1 los acepta. Los pide el aprobador por la skill
`reglas-proyecto` §Estructura: lo que el núcleo define se importa del SDK.

## Criterios → test que lo cubre
- C1–C8 y C16 → `capabase_core/test/origen-confianza.test.ts` (9/9 en verde). C1 ahora pasa por `pageSpans`; C7 y C16, por
  `isImageName` y la constante del umbral.
- C9–C13 → `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` (5/5 en verde). C11 pasa por `pageSpans`; C12, por `esImagen = isImageName`.
- C14 → `pnpm typecheck` (los 4 paquetes, sin errores); `eslint` sobre `nivel-lectura.ts` y `revision/page.tsx`, sin avisos;
  `pnpm --filter capausuario_nicho_juridico build` en verde.
- C15 y C17: sin cambios en esta vuelta. Los archivos de pantalla solo cambian en el orden, y `CONTRATO-UI.md` no se tocó.
- RF-64 sin cambios: `capabase_core/test/cruces.test.ts` en verde.
- Suites completas: `capabase_core` 88 archivos / 1057 pruebas (TZ=UTC); `capausuario_nicho_juridico` 23 / 84. Todo en verde.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → 0 («SIN PLANTILLAS»).

## Pendientes del aprobador
1. **Orden fijado (page.tsx:109):** atendido como se pidió. Grep `ordenarPorNivel` → línea 109, dentro de `useState(() => …)`.
2. **`pageSpans` (values.ts):** creada y usada en `pageOf` y en `tramoDePagina`. Grep `\[P[áa]gina` en
   `capausuario_nicho_juridico/lib/` → 0 líneas. Grep `pageSpans` en `client.ts` → 1. C1 y C11 en verde, y el build del jurídico también.
3. **`isImageName` (values.ts):** creada; la usan `provenance()` de capabase.ts y `esImagen` de la lib. `readers/index.ts`
   no se tocó. Grep `png.*jpe?g.*webp|"png", "jpg"` en capabase.ts y nivel-lectura.ts → 0 líneas. C7, C12 y C16 en verde.
4. **`CONFIANZA_MINIMA_DE_LECTURA` (cross-check.ts):** creada; la usan `readOne` y `provenance()`. Grep
   `confidence (<|>=) 0\.5` en los dos archivos → 0 líneas. La constante aparece 2 veces en cada uno.
   `origen-confianza.test.ts` y `cruces.test.ts` en verde.

## Desvíos
- `pageOf` ahora busca la cita en el tramo que empieza en la marca (antes empezaba justo después de ella), el mismo tramo
  de `tramoDePagina`. Solo cambia algo si la cita fuera el propio texto «Página N»: entonces da esa página, que es la correcta.
- La expresión de `pageSpans` es la misma de antes (`/\[P[áa]gina (\d+)\]/g`, con o sin tilde y sensible a mayúsculas, tal como escribe la marca el lector).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas (FA-128)
- `alcance.mjs verificar 65` da CE1 FALLA solo por `.gitleaksignore`. Ese archivo lo cambió el commit 871792e (excepción
  de gitleaks en la spec RF-59), no esta vuelta: es para el director o para INT-1.
- La deuda baja de la vuelta 1 sigue igual: no la toqué porque no estaba en `pendientes`.
