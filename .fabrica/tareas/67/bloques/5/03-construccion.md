# Construcción · tarea 67 · bloque 5/8 · RF-81 envío a la notaría y RF-82 correcciones que se repiten · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | Pendiente 1: sin el estado `correcciones` ni el `.then` de `save`; la versión de `EquivalenceProposals` sale de `Object.values(job.fields).reduce((n, f) => n + (f.history?.length ?? 0), 0)`, así que sube con todo guardado de un valor, también «Usar este valor» de los cruces. Pendiente 3: `ordenarPorNivel` recibe una copia de `job` con `comoLeido` en cada dato |
| capausuario_nicho_juridico/components/review/field-row.tsx | M | Pendiente 3: `comoLeido` exportado (un dato `equivalence` cuenta como `heuristic`), usado en `isDoubtful` y `nivelDe`. Pendiente 6: la línea «Se leyó «…» y se aplicó la equivalencia de la empresa.» muestra el valor con `shownValue(field, …)` |
| capausuario_nicho_juridico/components/app/enviar-documento.tsx | M | Pendiente 2: el `SelectTrigger` «Notaría» con las clases que pidió rev-ui (44 px en el teléfono, la notaría y su correo completos). Pendiente 4: con `puede` y un error de `api.prepareSend`, un `Alert` destructivo con `errorMessage(preparado.error)` y el bloque ya no devuelve `null` en ese caso. Pendiente 7: el botón va dentro de `<AlertDialogTrigger asChild>`, sin el `onClick` que solo abría |
| capabase_core/src/engine/envio.ts | M | Pendiente 5: sin `EMAIL_RE` ni `pareceCorreo`; `recipientOf` usa `snapshotRecipient` de `./respuesta` (que no cambia) |
| capausuario_nicho_juridico/components/review/equivalence-proposals.tsx | M | Pendiente 6: «Corregiste tres veces «…» por «…» en …» con `shownValue` y el campo del pack de la sesión |
| capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx | M | Pendiente 6: «Valor leído» y «Valor nuevo» con `shownValue`. Pendiente 7: «Quitar» dentro de `<AlertDialogTrigger asChild>`, sin `onClick` |

Los archivos de la vuelta 1 que no se nombran aquí no cambiaron (tabla completa en el commit `a81fe40`).

## Criterios → test que lo cubre
Igual que en la vuelta 1 (los cambios no mueven ningún Cn de test):
- RF-81 · C1–C14 y C22 → `capabase_core/test/envio-documento.test.ts` (verde, también tras usar `snapshotRecipient`: C1, C3 y C13 d)
- RF-81 · C15–C17 → `capabase_core/test/correo.test.ts` (verde)
- RF-81 · C18 y RF-82 · C11 → `capabase_core/test/aislamiento.test.ts` (verde)
- RF-81 · C19 y RF-82 · C12 → `capabase_core/test/solo-lectura.test.ts` (verde)
- RF-81 · C20–C21 → `capausuario_nicho_juridico/tests/envio-notaria.test.ts` y `tests/mantenedores-completos.test.ts` (verde)
- RF-82 · C1–C10, C13, C14, C22–C25 → `capabase_core/test/equivalencias.test.ts` (verde)
- RF-82 · C15–C16 → `capausuario_nicho_juridico/tests/equivalencias.test.ts` (verde)
- RF-81 · C23–C26 y RF-82 · C17–C21, C26–C28 → sin test (comandos `rg` de la spec): siguen dando sus patrones; los literales no cambiaron («Corregiste tres veces», «se aplicó la equivalencia de la empresa», etc.)

Comandos corridos:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/envio-documento.test.ts test/equivalencias.test.ts test/correo.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts` → **90/90 verde**.
- `cd capausuario_nicho_juridico && pnpm exec vitest run tests/envio-notaria.test.ts tests/equivalencias.test.ts tests/mantenedores-completos.test.ts` → **11/11 verde**.
- Suites completas: `capabase_core` **117 archivos, 1392/1392**; `capausuario_nicho_juridico` **42 archivos, 169/169**.
- `pnpm typecheck` → los 4 paquetes sin errores.
- `pnpm exec eslint` sobre los 5 archivos tocados del jurídico → sin salida.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` → 0 («SIN PLANTILLAS»).

## Pendientes del aprobador
1. **[rev-codigo] revision/page.tsx · RF-82 · C18 (versión de las propuestas):** atendido como se pidió. `rg -n 'setCorrecciones' …/revision/page.tsx` → sin salida; `version` sale de `job.fields[*].history`. `cross-checks.tsx` no se tocó.
2. **[rev-ui] enviar-documento.tsx:143 · trigger «Notaría»:** atendido con las clases exactas. `rg -n 'data-\[size=default\]:min-h-11|line-clamp-none'` → línea 157, las dos. Sin textos nuevos.
3. **[rev-codigo] field-row.tsx · lectura dudosa y nivel con `equivalence`:** atendido. En vez de repetir el mapeo en dos archivos, `field-row.tsx` exporta `comoLeido(state)` y la página lo importa para `ordenarPorNivel` (FA-125). `lib/` no se tocó.
4. **[rev-codigo] enviar-documento.tsx:59 · error de `prepareSend`:** atendido. `rg -n 'preparado\.error'` → línea 65 con `errorMessage(`; el `Alert` va en el bloque; sin «Reintentar».
5. **[rev-codigo] envio.ts:24 · validación de correo copiada:** atendido. `rg -n 'EMAIL_RE|pareceCorreo' capabase_core/src/engine/envio.ts` → sin salida; `respuesta.ts` sin cambios; `envio-documento.test.ts` verde.
6. **[rev-ux] valores internos de un sí/no:** atendido en los tres archivos con `shownValue` (`displayValue` del núcleo da «Sí»/«No» para `boolean`). `rg -n 'shownValue'` da los tres archivos.
7. **[rev-ux] foco al cerrar los diálogos:** atendido. `rg -n 'AlertDialogTrigger'` da los dos archivos y `rg -n 'setAbierto\(true\)'` en ellos → sin salida.

## Desvíos
- **Pendiente 6, de dónde sale el campo:** el aprobador nombró `pack.fields.find(...)` de `@/lib/pack`. Usé el `pack` de `useSession()`, que ya traen los dos componentes y que usa la página de revisión (`page.tsx:121`). Trae los mismos `fields` (`PackInfo.fields` = `PackField`) y evita meter el pack entero del servidor (`lib/pack.ts`, que hoy solo importan páginas de servidor) en un componente de cliente. La verificación (`rg shownValue` en los tres) se cumple igual.
- **Pendiente 3, mapeo en un solo lugar:** `comoLeido` es una función genérica exportada de `field-row.tsx` y no el `const leido = …` en línea que se escribió en el pendiente. Así la página no repite el mapeo. El efecto es el mismo.
- **Pendiente 4:** si una lectura anterior de `prepareSend` salió bien y la siguiente falla, `useResource` puede conservar el dato anterior. En ese caso se ven el botón y el error juntos. No lo cambié porque el pendiente no lo pide y el envío vuelve a validarse en el servidor (409/400).
- Los desvíos de la vuelta 1 siguen igual (casos en `aislamiento.test.ts`, respuesta de `POST jobs/:id/send`, `asunto` nulo, `errorMessage` de `lib/format.ts`, «Cancelar» importado, texto de «Mantenedores» en dos partes, diálogo de envío sin descripción).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `isDoubtful` (`lib/field-values.ts:55`) y `nivelDe` (`lib/nivel-lectura.ts:20`) solo miran `ai`/`heuristic`. Lo más limpio sería que contaran `equivalence` ahí mismo, pero `lib/` no está en §4. `comoLeido` lo cubre desde el componente.
- Las mismas de la vuelta 1: el comentario de `deleteOrg` y las cifras de INT-1 (7 rutas nuevas con sesión, `solo-lectura.test.ts` en 43).
