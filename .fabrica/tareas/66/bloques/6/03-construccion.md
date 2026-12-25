# Construcción · tarea 66 · bloque 6/7 (RF-74 reportes · RF-75 registro y eliminación) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/engine/capabase.ts` | M | `purgeExpired`: el borrado por `ORG_AUDIT_RETENTION_DAYS` salta las líneas con `jobId` de un trabajo que sigue en `this.jobs(o.id)` (RF-75 · S4); el `catch` de cada trabajo suma `avisarError(this.reportarError, e, { origen: "tarea", ruta: "tarea purga" })` tras el `console.error` (stack-app §Sentry). `removeFile`: dentro del mismo `patchJob` anota `f.folderCopy` en `copiasSueltas` (RF-75 · S5); quitar un insumo sigue sin borrar su copia |
| `capabase_core/src/types.ts` | M | `Job.copiasSueltas?: string[]` |
| `capabase_core/src/engine/retencion.ts` | M | `copiasRegistradas` amplía el `Pick` y suma `copiasSueltas`; `anonimizarTrabajo` ya no la copia (arma el objeto campo a campo) |
| `capabase_core/test/purga-y-copias.test.ts` | A | 3 casos propios (no están en el candado): S4, S5 y el aviso de la purga |
| `capausuario_nicho_juridico/lib/reportes.ts` | M | `mesInicial` usa `santiagoMonth(ahora) ?? ""` y `nombreExportacion` usa `santiagoDay(ahora)` de `@capabase/core/chile`; fuera el `Intl` local. `SIN_DATO` se importa de `./etapas`. `MES` pasa a exportarse para el campo de mes |
| `capa_estructura_sass/src/comun/guardar-archivo.ts` | A | `guardarArchivo` movido tal cual desde `configuracion-plan.tsx` |
| `capa_estructura_sass/src/marco/index.ts` | M | exporta `guardarArchivo` |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | M | importa `guardarArchivo` de `../comun/guardar-archivo` (borra la copia local) |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | M | la descarga del Excel usa `guardarArchivo` de `@capabase/estructura/marco` |
| `capausuario_nicho_juridico/app/(app)/reportes/page.tsx` | M | estado `texto` para el `value` del campo; `setMes` solo si `MES.test(valor)`; `placeholder="AAAA-MM"` |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | M | los 2 `SelectTrigger` de retención con `w-full data-[size=default]:h-11 sm:data-[size=default]:h-8` |

## Criterios → test que lo cubre
Los de las vueltas 1 y 2 siguen igual (tabla en `02-pruebas.md`; todos en verde). Lo que suma esta vuelta:
- RF-75 · S4 (y C8 de la limpieza) → `capabase_core/test/purga-y-copias.test.ts` › «S4 · a los 365 días la purga no borra
  las líneas de un trabajo que sigue existiendo» (la de un trabajo vivo sigue; la de un trabajo inexistente y el «inicio
  de sesión» de hace 400 días se borran).
- RF-75 · S5 / C6 → ídem › «S5 · quitar un insumo deja su copia y borrar la operación se la lleva».
- Aviso de la purga → ídem › «un trabajo que la purga no pudo borrar llega al aviso de errores sin su id en la ruta».
- RF-74 · C19 a C22 (`mesInicial`, nombres) → `capausuario_nicho_juridico/lib/reportes.test.ts` (verde con el núcleo).

## Verificación (corrida en esta vuelta)
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/purga-y-copias.test.ts test/registro-eliminacion.test.ts` → 2 archivos, 18/18.
- `cd capabase_core && TZ=UTC pnpm exec vitest run` (suite completa) → 105 archivos, **1255 pasados / 0 fallidos**.
- `cd capa_estructura_sass && pnpm exec vitest run` (equivale a `pnpm --filter @capabase/estructura test`) → 56 archivos, 302/302.
- `cd capausuario_nicho_juridico && pnpm exec vitest run` → 37 archivos, 149/149 (incluye `lib/reportes.test.ts`).
- `pnpm typecheck` → sin errores (4 paquetes).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 → 3)
1. `[rev-codigo] capabase.ts:3101` purga y líneas con `jobId` → hecho como lo pide (`vivos` = ids de `this.jobs(o.id)`,
   filtro `x.at < auditLimit && !(x.jobId && vivos.has(x.jobId))`). Caso en `purga-y-copias.test.ts` (verde).
2. `[rev-codigo] capabase.ts:1790` copia de un insumo quitado → `Job.copiasSueltas` en `types.ts`, anotada en el mismo
   `patchJob` de `removeFile` y leída por `copiasRegistradas`. `grep copiasSueltas`: types.ts:945, capabase.ts:1794,
   retencion.ts:38-41. Caso en `purga-y-copias.test.ts` (verde).
3. `[rev-codigo] capabase.ts:3114` aviso a Sentry → `avisarError(this.reportarError, e, { origen: "tarea", ruta: "tarea purga" })`
   en capabase.ts:3120, `avisarError` importado de `../util/errores`. Typecheck sin errores; además un caso lo mide.
4. `[rev-codigo] reportes.ts:24` → `santiagoMonth`/`santiagoDay` del núcleo; `grep America/Santiago lib/reportes.ts` sin
   coincidencias; `lib/reportes.test.ts` en verde.
5. `[rev-codigo] reportes.ts:9` → `SIN_DATO` importado de `./etapas`. El grep de `const SIN_DATO` en `lib/` todavía da
   `lista-operaciones.ts:7` y `legal.ts:11`: los dos ya están así en `origin/dev` y quedan fuera de §4 (el de `legal.ts`
   es otro valor, «______»). Ver nota FA-128.
6. `[rev-codigo] operaciones/page.tsx:135` → `guardarArchivo` movido a `capa_estructura_sass/src/comun/guardar-archivo.ts`,
   exportado en `marco/index.ts`, importado en `configuracion-plan.tsx` y `operaciones/page.tsx`. El grep de
   `createObjectURL` (sin tests) da `comun/guardar-archivo.ts:3` y además `plataforma/alta-operador.tsx:35`, que ya existe
   así en `origin/dev` y no es de este bloque. Ver nota FA-128. `@capabase/estructura` en verde (302/302).
7. `[rev-ux] reportes/page.tsx:44` → estado `texto` con `setTexto`, `setMes` solo cuando el texto calza, `placeholder="AAAA-MM"`,
   sin textos de ayuda nuevos. Desvío menor: la página no repite el regex literal, importa `MES` de `lib/reportes.ts`
   (que es exactamente `/^\d{4}-(0[1-9]|1[0-2])$/`). Así no queda escrito dos veces (reglas-proyecto §Estructura); el
   grep del pendiente encuentra `MES.test(valor)` en reportes/page.tsx:39 y el regex en lib/reportes.ts.
8. `[rev-ui] privacidad.tsx:72` → los dos `SelectTrigger`; `grep -c "data-[size=default]:h-11"` = 2.

**Para el director (CE1):** sumar a §4 de `01-spec.md` `capabase_core/test/purga-y-copias.test.ts`,
`capa_estructura_sass/src/comun/guardar-archivo.ts` y `capa_estructura_sass/src/contenedores/configuracion-plan.tsx`, como
dicen los pendientes 1 y 6. También `capa_estructura_sass/src/marco/index.ts` ya está en §4 (RF-75), y `capabase_core/test/s3-storage.test.ts`
sigue faltando desde la vuelta 2. Hoy §4 no tiene ninguno de los tres primeros.

## Desvíos
- El del pendiente 7 (regex importado, no repetido).
- Los de las vueltas 1 y 2 siguen igual (texto de `fileText` sin `detail`, `selectionSnapshots` con solo el título,
  carpetas vacías solo tras borrar un archivo, la purga sin `marcarSiProcesada`, `TEXTOS_LEGALES.version` sin subir —decide
  el responsable—, y la nota FA-128 sobre `leeme()` de la exportación de la empresa).

## Notas fuera de alcance (FA-128)
- `capausuario_nicho_juridico/lib/lista-operaciones.ts:7` define su propio `SIN_DATO = "Sin dato"` (ya en `origin/dev`): podría
  importarlo de `./etapas` en una tarea aparte.
- `capa_estructura_sass/src/plataforma/alta-operador.tsx:35` (`descargarTexto`) repite el patrón de `guardarArchivo` con un
  `Blob` de texto (ya en `origin/dev`): podría usar `guardarArchivo(new Blob([contenido], …), nombre)` en una tarea aparte.

## Tests que creo mal (no los toqué: decide el aprobador)
- Sigue abierto el menor de la vuelta 2: el `rg` de RF-75 · C23 sobre `capausuario_nicho_juridico/lib` encuentra la frase
  dentro del propio `lib/retencion.test.ts` (la aserción `not.toContain`); el código no la tiene. Propongo excluir `*.test.ts`
  en ese comando.
