# Construcción · tarea 66 · bloque 3/7 (RF-69, RF-70) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/entrada/correo-entrada.ts` | M | `private enCurso = new Map<string, Promise<void>>()` por id de registro; el tramo que coteja y guarda pasa a `procesar()`; en `recibir()` un id que ya está en `enCurso` hace `await` de esa promesa y `continue` (si falló, el error se propaga y sale 500); la clave se borra en `finally`. Cabecera ajustada. Se borra `rutsDe` y se usa `rutsInText` (`ruts.has(limpio)`) |
| `capabase_core/src/ingreso/propuesta.ts` | M | `export` de `rutsInText` (un solo extractor de RUT para el ingreso y el correo de entrada); sin cambio de lógica |
| `capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx` | M | el `onChange` de «Buscar la operación» limpia `jobId`: no se puede asociar a una operación que dejó de estar a la vista |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx` | M | `AlertDialogContent className="max-h-[90svh] overflow-y-auto"` en «Enviar respuesta», el patrón de mantenedores, insumos y cross-checks |

El resto de los archivos del bloque sigue como en la vuelta 1 (commit 0b0f01b).

## Criterios → test que lo cubre
- RF-69 · C1–C21 → `capabase_core/test/correo-entrada.test.ts`: verde (C7 sigue con un solo cotejo en Memory, File y Postgres; C8 asocia por «RUT 12.345.678-5» con `rutsInText`).
- RF-69 · C3 (rutas públicas) → `integracion-acceso-venta.test.ts`, `integracion-cobro.test.ts`, `integracion-cuentas.test.ts`: verde (suite completa).
- RF-69 · C22 y RF-70 · C21 → `capabase_core/test/aislamiento.test.ts`: verde.
- RF-69 · C23 y RF-70 · C22 → `capabase_core/test/solo-lectura.test.ts`: verde.
- RF-69 · C24 → `rg -n 'inbox' capabase_core/docs/CONTRATO-UI.md` (sin cambios).
- RF-69 · C25–C27 y RF-70 · C23 → `capausuario_nicho_juridico/tests/correo-entrada.test.ts`: verde.
- RF-69 · C28 → `capausuario_nicho_juridico/lib/por-asociar.test.ts`: verde.
- RF-69 · C29, C30 y RF-70 · C24–C29 → `rg` de la spec; la segunda prueba de C29 (sin `w-[Npx]`, `min-w-[Npx]` ni colores fijos agregados) sigue limpia sobre el diff con `origin/dev` y sobre el cambio de esta vuelta.
- RF-70 · C1–C16 y C30 → `capabase_core/test/respuesta.test.ts`: verde.
- RF-70 · C17–C20 → `capabase_core/test/correo.test.ts`: verde.
- Ingreso desde documento (no regresión de `rutsInText`) → `capabase_core/test/ingreso.test.ts`: verde.

Comandos corridos en esta vuelta:
- `pnpm --filter @capabase/core exec vitest run test/correo-entrada.test.ts test/ingreso.test.ts test/respuesta.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts test/correo.test.ts` → 6 archivos, 100 pasados.
- `pnpm --filter @capabase/core test` → 97 archivos, 1196 pasados.
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/correo-entrada.test.ts lib/por-asociar.test.ts` → 5 pasados.
- `pnpm typecheck` → sin errores.
- `node scripts/fabrica/alcance.mjs verificar 66 --sin-brain` → CE1 OK (166 archivos), CE2 OK, CUMPLE.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (sin plantillas).
- Prueba descartable fuera del repo (carpeta temporal de la sesión, no queda en la rama): dos `recibir()` del mismo `MessageId` a la vez con la descarga del adjunto detenida → `cotejar` llamado 1 vez; un tercero después → sigue en 1. Verde.

## Pendientes del aprobador
- `[rev-codigo] correo-entrada.ts:238 · proceso único` → hecho como pide: `enCurso` (`Map` por id), tramo movido a `procesar()`, `await` + `continue` si ya está, `delete` en `finally`, cabecera dice lo que el código cumple (dentro del proceso). Lectura de `recibir()`: entre el `get` y el `set` del mapa no hay `await`, así que ningún camino coteja un id que ya está en `enCurso`. `correo-entrada.test.ts` en verde con C7 en un cotejo.
- `[rev-codigo] correo-entrada.ts:94 · rutsDe duplica rutsInText` → `rutsInText` exportado desde `propuesta.ts`, importado en `correo-entrada.ts`, `ruts.has(limpio)`, `rutsDe` borrado. `rg -n 'rutsDe' capabase_core/src` sin resultados; `correo-entrada.test.ts` e `ingreso.test.ts` en verde; la fila de `propuesta.ts` ya está en la §4 (CE1 OK).
- `[rev-ux] por-asociar/page.tsx:183 · jobId al buscar` → `onChange={(e) => { setBusqueda(e.target.value); setJobId(""); }}`; el `rg` da la línea 183; `pnpm typecheck` sin errores.
- `[rev-ui] visto-bueno/page.tsx:431 · diálogo sin alto máximo` → `AlertDialogContent className="max-h-[90svh] overflow-y-auto"`; el `rg` da la línea 431; la segunda prueba de C29 sigue limpia.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen (ver commit 0b0f01b y el 03 de esa vuelta).
- `rutsInText` reconoce RUT con puntos completos o sin puntos (7–8 cifras); el `rutsDe` anterior aceptaba además puntos parciales («12.345678-5»). Queda el criterio del ingreso, que es lo que pidió el revisor (un solo extractor).

## Notas fuera de alcance (FA-128)
- El proceso único es por proceso: con dos réplicas del servidor, dos avisos simultáneos del mismo correo en réplicas distintas aún cotejan dos veces (el registro queda uno solo por el id determinista en File y Postgres). Hoy hay un solo servicio en Railway; si se escala, haría falta un candado en la base como el de `tareas_corridas`.
- No se agregó una prueba de concurrencia en la rama: un archivo de test nuevo no está en la §4 (CE1). Si el aprobador la quiere, el probador-rojo puede sumarla a `correo-entrada.test.ts` (descarga del adjunto detenida con una promesa, dos `recibir()` a la vez, `cotejar` una vez).

## Tests que creo mal
- Ninguno.
