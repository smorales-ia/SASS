# Construcción · tarea 65 · bloque 1/9 (RF-58, RF-61) · vuelta 3
Estado: LISTA

## Archivos (vuelta 3; los de las vueltas 1 y 2 siguen como quedaron en 191a532)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | `RefsField`: cada fila de casilla pasa de `items-start` a `items-center`, y el `Label` de la casilla queda con `flex-1 min-h-11 sm:min-h-0 font-normal break-words`. A 375 px el rótulo entero es un blanco de 44 px de alto que marca la casilla (por su `htmlFor`); desde `sm` vuelve a su alto natural. No toqué la `Checkbox` ni su `onCheckedChange` |

No toqué ningún archivo del candado ni del nicho genérico. El archivo está en la §4 de `01-spec.md`.

## Pendientes del aprobador (vuelta 2) → cómo se atendieron
1. **[rev-ui] 44 px en las casillas de «Mutuarias asociadas»**: lo hice tal como lo pide el pendiente (diff de 2 líneas, `page.tsx:349` y `:356`). El `Label` de `components/ui/label.tsx` ya es `flex items-center`, así que con `min-h-11` el texto queda centrado en la fila.
   - `grep -c "min-h-11 sm:min-h-0" 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'` → 1.
   - La fila de `RefsField` ya no lleva `items-start`. El único `sm:items-start` que queda en el archivo está en la línea 98: es la cabecera de la página, que no es parte del pendiente.

Descarte del aprobador (`.gitleaksignore`): no es mío y no lo toqué.

## Criterios → test que lo cubre (igual que en la vuelta 1)
RF-58: C1–C7, C9–C17, C29 → `capabase_core/test/matrices.test.ts` · C7 → `aislamiento.test.ts` · C8 → `solo-lectura.test.ts` · C15 → además `plantillas.test.ts` · C18–C23 → `capa_estructura_sass/src/rutas/matrices.test.tsx` · C24, C26, C27 → `capausuario_nicho_juridico/tests/matrices.test.ts` · C25 → `tests/flujo-escritura.test.ts` · C28 → los dos `grep -c` de la spec · C30 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` vacío.
RF-61: C1–C9 → `capabase_core/test/mantenedores-filas.test.ts` · C10–C15, C22 → `tests/mantenedores-completos.test.ts` · C16–C18 → `lib/catalog-fields.test.ts` · C19–C21 y el grep de C22 → comandos de la spec.

Comandos corridos en esta vuelta:
- `capausuario_nicho_juridico`: `pnpm exec vitest run tests/mantenedores-completos.test.ts lib/catalog-fields.test.ts tests/matrices.test.ts tests/flujo-escritura.test.ts` → 4 archivos, 14/14 en verde.
- `pnpm typecheck` (los 4 paquetes) → limpio. `pnpm lint` → limpio.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → «SIN PLANTILLAS», exit 0.
- No volví a correr las suites del núcleo ni de `capa_estructura_sass`: esta vuelta no toca esos paquetes.

## Desvíos
- Ninguno. El orden de las clases es el que fija el pendiente (`flex-1 min-h-11 sm:min-h-0 …`), para que su grep contiguo coincida. El lint no exige ordenarlas.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
