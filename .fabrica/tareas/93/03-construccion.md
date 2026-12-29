# Construcción · tarea 93 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `OutputTemplate.requiredPeople?: Array<{ field; message }>`, con su comentario (S4–S6) |
| capabase_core/src/engine/values.ts | M | `normalizeValue` ya no corta `longtext` (4.000) ni `text` (300): `default` devuelve el texto entero. Nuevos `MAX_LONGTEXT` (30.000), `MAX_TEXT` (300), `maxLength`, `overLength`, `tooLongMessage` (S1) y `tooLongReadNote` (S2), con miles en es-CL por `formatNumber`. `rowsFrom` devuelve además `tooLong` (primera columna que se pasa) sin dejar de armar las filas. El `enum` (80) y la fecha libre (120) no cambian (NO) |
| capabase_core/src/engine/capabase.ts | M | `cleanCatalogData`: 400 S1 para un campo y para una columna de `rows` que se pasan (solo un valor nuevo; lo ya guardado en el ítem no se vuelve a medir). `reviewFields`: valida todas las claves (plantilla y cierre) antes de `patchJob` y responde 400 con el primero en el orden de la petición, sin guardar nada. `extractFields`: un valor no escrito por la persona que se pasa queda entero, con la `note` S2 y `requiresConfirmation` (si el campo está activo). Nuevo `personIssues` (privado): un `error` por persona presente sin su etiqueta en la matriz elegida; se suma a `validate` al terminar la lectura, en `reviewFields` y en `revalidate`. `approve` reemplaza los avisos de persona guardados por los de la matriz vigente de ese momento antes de `pendingApproval` (persiste los nuevos al rechazar y al aprobar). `matrixDocx` lanza `UserFacingError` con el mensaje si falta una persona: `error_generacion` sin salida |
| capabase_core/src/plantillas/matrices.ts | M | `Matrices.etiquetasDeLaElegida(job, t)`: las etiquetas de la matriz que `elegir` da (por `etiquetasDeWord`), o `null` |
| capabase_core/docs/CONTRATO-UI.md | M | Filas de `PATCH jobs/:id/fields`, `catalogs` (400 de 30.000 y 300, aviso de lectura larga) y `POST jobs/:id/approve` (409 por persona sin etiqueta, `requiredPeople`) |
| capausuario_nicho_juridico/lib/pack.ts | M | `requiredPeople` de `escritura`: `fiador.nombre`, `comprador2.nombre`, `mandatario.nombre` con los textos de C17 |
| capausuario_nicho_juridico/components/review/field-row.tsx | M | Prop `saveError?: string`, pintada con `role="alert"` dentro del `<div id={descId}>` (y cuenta para `aria-invalid`). Exporta `sinClaves`, que usan las dos páginas |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | `save` limpia el borrador solo si `api.reviewFields` resuelve (`.then(() => after?.())`); con error deja el borrador y guarda el mensaje por clave en `saveErrors`, que va a `<FieldRow saveError=…>`. El aviso flotante de error se reemplaza por el mensaje en la fila. «Guardando…» y «Aprobando…» sin cambios |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | M | Lo mismo en `DatosDelInforme`; la carátula no cambia |

## Criterios → test que lo cubre
Verde en local: `cd capabase_core && pnpm exec vitest run test/texto-largo.test.ts test/personas-en-matriz.test.ts` (18/18) y
`cd capausuario_nicho_juridico && pnpm exec vitest run tests/personas-en-matriz.test.ts tests/revision-conserva-borrador.test.ts` (6/6).
- C1–C9 → `capabase_core/test/texto-largo.test.ts` › «C1 …» a «C9 …» (incluye «C7 · un longtext del mantenedor…»)
- C10–C16 → `capabase_core/test/personas-en-matriz.test.ts` › «C10 …» (los dos casos) a «C16 …»; segunda parte de C16: `matrices.test.ts` e `integracion-escritura.test.ts` en verde dentro de la suite completa del núcleo (131 archivos, 1556 tests, sin cambiarlos)
- C17–C21 → `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts`; segunda parte de C20: `tests/flujo-escritura.test.ts` en verde dentro de la suite completa del jurídico (46 archivos, 186 tests)
- C22 → `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts`
- C23 → `grep -c "30.000"` = 2, `grep -cw "300"` = 2, `grep -c "requiredPeople"` = 1 en `capabase_core/docs/CONTRATO-UI.md`
- C24 → `grep -rniE "fiador|mandatari|segundo comprador|comprador2" capabase_core/src --include=*.ts`: una sola línea, `capabase_core/src/render/docx.ts:83`
- C25 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'`: vacío
- Otros: `pnpm typecheck` verde en los 4 paquetes (tras `pnpm install --frozen-lockfile`, que trajo `@sentry/nextjs`, faltante en el contenedor); `pnpm lint` sin errores (7 avisos que ya estaban); suite del genérico 14/14; `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Lo ya guardado no se vuelve a medir.** En `cleanCatalogData` el 400 solo cae sobre un valor distinto del que el ítem ya tenía guardado en ese campo; en `reviewFields`, sobre un valor distinto del actual del dato. Causa: una semilla del pack (`seedCatalogs`, sin validar, NO de la spec) o un valor leído entero (S2, confirmable tal cual) podrían pasarse del máximo, y sin esto editar otro campo del ítem o reenviar el mismo valor rompería con un 400 que la persona no causó (C9, `issue.md:37`). La spec no lo dice explícito; no cambia ningún Cn.
- **El aviso flotante de error al guardar un dato se quitó** en la revisión y en los datos del informe: el mensaje va ahora en la fila del dato (§3 SÍ, skill `reglas-proyecto` §Mensajes «el mensaje va junto al formulario»). Los avisos flotantes de éxito no cambian.
- **Avisos de persona en `revalidate`.** Además de la lectura y el guardado de la revisión, `revalidate` (lo usan `removeFile` y `confirmFileIdentity`) suma los avisos de persona: si no, recalcular los avisos por esa vía los borraría hasta el siguiente guardado.
- **Varias personas sin etiqueta al generar:** el `error` junta sus mensajes separados por un espacio (la spec habla de «el mensaje», en singular; los tests tienen una sola persona).
- **Nota combinada:** si un valor leído ya traía `note` (p. ej. «La lectura con IA falló…»), el aviso S2 va primero y la nota anterior se conserva detrás.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Los nichos muestran `note` como aviso en la fila (`field-row.tsx`); el nicho genérico no se tocó (C25) y hereda el núcleo sin cambio de pantalla.
- `PackInfo.templates` (lo que ve la UI del pack) no expone `requiredPeople`: no hizo falta, el aviso llega por `job.issues`.
