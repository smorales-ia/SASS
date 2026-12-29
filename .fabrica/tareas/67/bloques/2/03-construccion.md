# Construcción · tarea 67 · bloque 2/8 (RF-76, RF-77) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | «Ver en Mi carpeta» solo si `!latest.deliveredIn` (con un conector externo la salida no está en la carpeta interna que abre `/carpeta`); el `<p>` «Reemplazó al borrador en la carpeta…» solo si `!informe.definitivo.folderError`. Títulos, rutas y literales iguales. |
| capa_estructura_sass/src/marco/carpeta-pendiente.tsx | M | Tras `onJob(job)`, si la salida devuelta sigue con `folderError`, lanza `Error(`${NO_SE_PUDO_GUARDAR_EN_CARPETA}. ${reason}`)`: `MensajeError` lo muestra junto al botón y el botón se rehabilita (Regla D, RF-76 C7). Botón `h-11 sm:h-9 sm:w-auto` (44 px a 375 px). |
| capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.tsx | M | `export const TITULO_CARPETA` (antes `TITULO` local) y quitada la prop `ayuda` inventada del campo, sin texto en su lugar. |
| capa_estructura_sass/src/componentes/configuracion/index.ts | M | Reexporta `TITULO_CARPETA` junto a `SeccionCarpeta` (para un nicho que lo use desde el índice). |
| capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx | M | Importa `TITULO_CARPETA` de `seccion-carpeta` en vez de redeclararlo; quitado el estado `actual`/`setActual`; `onDesconectar` usa `carga.actualizar(() => nuevo)` y la sección recibe `carga.estado.datos`. |
| capabase_core/src/carpeta/conexion.ts | M | Borrada la copia local de `mismoTexto` (y `timingSafeEqual` del import); importa `mismoTexto` de `../auth/google`. `guardarCredencial` no escribe si `x.conectadaEn !== c.conectadaEn` (como `vencer`) y su `.catch` hace `console.error` con mensaje fijo, el orgId y solo `e.name`. |
| capabase_core/src/engine/capabase.ts | M | En el catch del reintento de la carpeta (tarea avisos), tras el `console.error`, `avisarError(this.reportarError, e, { origen: "tarea", ruta: "tarea avisos" })`, igual que la purga. |

El ciclo `conexion.ts → auth/google.ts → index.ts` no es nuevo: `engine/capabase.ts` ya importa `../auth/google`.

## Criterios → test que lo cubre (verde en local, 2026-12-26T04:40Z)
- RF-76 · C1 a C10, C17 a C19 → `capabase_core/test/carpeta-volver-a-guardar.test.ts`.
- RF-76 · C8 → además `test/aislamiento.test.ts` y `test/solo-lectura.test.ts`.
- RF-76 · C11 a C14 → `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx`.
- RF-76 · C15, C16 → los `grep` de la spec sobre `operaciones/[id]/page.tsx` e `insumos/page.tsx` (el `<CarpetaPendiente>` y su montaje no cambiaron).
- RF-77 · C1 a C6, C27 a C29 → `capabase_core/test/carpeta-contrato.test.ts`.
- RF-77 · C7 a C14 → `test/carpeta-conexion.test.ts`; C11 matriz → `test/aislamiento.test.ts`.
- RF-77 · C15 a C18, C20 → `test/carpeta-entrega.test.ts`; C20 además en `avisos-catalogo`, `avisos-textos`, `avisos-preferencias` e `integracion-cuentas`.
- RF-77 · C19, C30 a C34 → `test/carpeta-borrado.test.ts`.
- RF-77 · C21 a C24 → `seccion-carpeta.test.tsx`; C25 → `pagina-empresa.test.tsx`.
- RF-77 · C26 → sin cambios en `package.json` ni en el lockfile.
- RF-77 · C35 → `capausuario_nicho_juridico/lib/retencion.test.ts`.

Corridas de esta vuelta:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/carpeta- test/aislamiento.test.ts test/solo-lectura.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/avisos-textos.test.ts test/integracion-cuentas.test.ts` → 11 archivos · 127 pasadas · exit 0.
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/carpeta-pendiente.test.tsx src/componentes/configuracion/seccion-carpeta.test.tsx src/contenedores/configuracion/pagina-empresa.test.tsx` → 3 archivos · 15 pasadas.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/retencion.test.ts` → 4 pasadas.
- `TZ=UTC pnpm run test` → exit 0 · núcleo 113 / 1317 · capa_estructura_sass 58 / 311 · genérico 6 / 14 · jurídico 38 / 163.
- `pnpm typecheck` → los 4 paquetes, exit 0.
- `pnpm --filter ./capausuario_nicho_juridico build` → exit 0.
- `node scripts/fabrica/alcance.mjs verificar 67` → CE1, CE2, CE3 OK, CUMPLE.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` → «SIN PLANTILLAS», exit 0.

## Pendientes del aprobador (vuelta 2 → 3)
1. [rev-codigo] page.tsx:284, enlace con OneDrive o Google Drive → `{!latest.deliveredIn ? <Link…>Ver en Mi carpeta</Link> : null}`. `grep -n deliveredIn` → línea 285 (la condición); `grep -c 'Ver en Mi carpeta'` → 1; build del jurídico en verde.
2. [rev-ui] page.tsx:328, aviso de reemplazo con `folderError` → `{!informe.definitivo.folderError ? <p>…</p> : null}`. `grep -n folderError` → línea 332, junto al literal; `grep -c` del literal → 1, sin cambios.
3. [rev-ux] carpeta-pendiente.tsx:39 → después de `onJob(job)`, `const sigue = job.outputs?.find((o) => o.id === salida.id)?.folderError; if (sigue) throw new Error(…)`, con la constante del SDK y el motivo del núcleo, sin literal nuevo. `grep -n folderError` → línea 42, dentro de la acción; C11 a C14 verdes; el test no se tocó.
4. [rev-ui] carpeta-pendiente.tsx:48 → `h-11 sm:h-9 sm:w-auto`; el grep da 1 línea (52).
5. [rev-ux] seccion-carpeta.tsx:136 → prop `ayuda` quitada, sin otro texto; `grep -c 'crea esta carpeta'` → 0; C21 a C24 verdes.
6. [rev-codigo] pagina-empresa.tsx:84 y :92 → `TITULO_CARPETA` exportado de `seccion-carpeta.tsx` e importado en el contenedor; `carga.actualizar(() => nuevo)`. `grep -rn '"Carpeta de entrega"' … | grep -v test` → 1 línea (seccion-carpeta.tsx:27); `grep -c setActual` → 0; C25 verde.
7. [rev-codigo] conexion.ts:123 → `mismoTexto` importado de `../auth/google`; `grep -c 'function mismoTexto'` → 0; `grep -n 'from "../auth/google"'` → 1 (línea 22); C10 de carpeta-conexion verde.
8. [rev-codigo] conexion.ts:250-253 → comparación de `conectadaEn` dentro del `update` de `guardarCredencial` (línea 249) y `console.error` con `e.name`, sin el token; ya no queda `.catch(() => undefined)` en ese tramo (el que sigue en la línea 293 es de `vencer`, fuera del pendiente). carpeta-contrato y carpeta-conexion verdes.
9. [rev-codigo] capabase.ts:445 → `avisarError(…, { origen: "tarea", ruta: "tarea avisos" })` después del `console.error`; `grep -n 'tarea avisos'` → 1 línea (447); carpeta-volver-a-guardar (C4) verde.

## Desvíos
- Los mismos de la vuelta 1, sin cambios: no se crearon `capabase_core/src/carpeta/contrato.test-kit.ts` ni `capabase_core/test/aislamiento/casos-carpeta.ts` (ver 02-pruebas.md «Diferencias con la spec»); `NOMBRE_PROVEEDOR_CARPETA` vive en `types.ts` para que el SDK no arrastre `node:crypto` al navegador; la sección en estado «vencida» trae además «Desconectar».
- Pendiente 6: el contenedor importa de `seccion-carpeta` directamente. Igual reexporté `TITULO_CARPETA` en `componentes/configuracion/index.ts`, junto a `SeccionCarpeta` (una línea, sin otro efecto).

## Notas fuera de alcance (FA-128)
- El pendiente 3 no tiene test propio: C11 a C14 no cubren un 200 con `folderError` que se mantiene. Si el aprobador quiere fijarlo, sería un caso nuevo del probador en `carpeta-pendiente.test.tsx`.
- Sigue abierto el hallazgo descartado de rev-ux sobre `removeDeliveredCopy` con el definitivo en `folderError`: va a «Pendientes» del PR para el responsable (06-aprobacion.json, descartes).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
