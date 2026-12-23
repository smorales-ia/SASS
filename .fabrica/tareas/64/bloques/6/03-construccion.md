# Construcción · tarea 64 · bloque 6/7 «errores y respaldo» (RF-48, RF-49) · vuelta 3
Estado: LISTA

## Vuelta 3 · archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/consola.ts | M | `resumen`: la lectura del estado del respaldo va en try/catch; si lanza, `console.error("[capabase] resumen: no se pudo leer el estado del respaldo: <mensaje>")` y el resumen sale sin `respaldo` (nunca `ultimo: null`). El resto de los indicadores no depende del almacenamiento |
| capabase_core/src/tareas/respaldo.ts | M | exporta `carpetaBase(dataDir)` = `<dataDir>/db` y `carpetaArchivos(dataDir)` = `<dataDir>/archivos` (única definición de la disposición del directorio de datos) |
| capabase_core/src/tareas/restaurar-respaldo.ts | M | `armar` usa `carpetaBase`/`carpetaArchivos` |
| capabase_core/src/engine/capabase.ts | M | el constructor usa `carpetaBase`/`carpetaArchivos` (mismo resultado que antes) |
| capabase_core/docs/PRIVACIDAD.md | M | §4 fila «Respaldos de la base»: «los 14 más recientes y el más reciente de cada una de las 8 semanas más recientes con respaldo; los demás los borra la misma tarea después de cada respaldo exitoso». §8: «mientras la tarea diaria corra con normalidad, un dato borrado deja de estar en ellos en unas 8 semanas; si la tarea deja de correr, los últimos respaldos se conservan hasta que vuelva» (y el paréntesis del plazo, igual que el §4) |
| capausuario_nicho_juridico/app/global-error.tsx | M | `<head>` antes de `<body>` con `<meta name="viewport" content="width=device-width, initial-scale=1" />` y `<title>Algo no salió bien</title>`. Sigue con `"use client"`, `./globals.css` y `ErrorGlobal` |

## Vuelta 3 · pendientes del aprobador (06-aprobacion.json, vuelta 2)
- [rev-codigo] consola.ts:73 resumen dependiente del almacenamiento → try/catch con el log pedido; sin `respaldo` si falla. `grep -n 'no se pudo leer el estado del respaldo' capabase_core/src/plataforma/consola.ts` → una línea (78). `pnpm --filter @capabase/core test` → 81 archivos · 976/976 (RF-49 · C10 verde). Atiende también la baja de rev-ux en consola.ts:73.
- [rev-codigo] restaurar-respaldo.ts:34-35 disposición duplicada → `carpetaBase`/`carpetaArchivos` en `respaldo.ts`, usadas en los dos sitios. `grep -nE 'join\([^)]*"(db|archivos)"' capabase_core/src/engine/capabase.ts capabase_core/src/tareas/restaurar-respaldo.ts` → sin salida; `restaurar-respaldo.test.ts` verde (dentro de la suite del núcleo).
- [rev-codigo] PRIVACIDAD.md:164 plazo falso → texto reemplazado tal como lo pide el pendiente, y la fila del §4 precisada. `grep -n 'a más tardar en 8 semanas' capabase_core/docs/PRIVACIDAD.md` → sin salida. Atiende también la baja de rev-ux en PRIVACIDAD.md:162.
- [rev-ui] global-error.tsx:13 sin viewport → `<head>` con viewport y título. `grep -n 'name="viewport"' capausuario_nicho_juridico/app/global-error.tsx` → una línea (15). `pnpm --filter capausuario_nicho_juridico test` → 13 archivos · 29/29 (C18 verde). `pnpm --filter capausuario_nicho_juridico build` → salida 0. Atiende también la baja de rev-ux en global-error.tsx (título).

## Vuelta 3 · verificación
- `pnpm --filter @capabase/core test` → 81 archivos · 976/976.
- `pnpm --filter capausuario_nicho_juridico test` → 13 · 29/29; `build` del jurídico → salida 0.
- `pnpm typecheck` → salida 0 en los 4 paquetes.
- `node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Vuelta 3 · desvíos
- Ninguno. Los seis archivos están en §4 de `01-spec.md`. No atendí las bajas no pedidas (alto de «Reintentar», tema oscuro en la pantalla de error, texto «no hay ninguno» del correo): no están en los pendientes.

## Vuelta 3 · tests que creo mal
- Ninguno.

---

## Vuelta 2 · archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/api/rutas.ts | M | solo el comentario de la línea 65 (RF-51, bloque 3): «códigos de respaldo nuevos» → «códigos de recuperación nuevos», para que el texto no contenga «respald» (RF-49 · C5). Ninguna ruta cambia |

## Vuelta 2 · pendientes del aprobador (06-aprobacion.json, vuelta 1)
- [probador-rojo] `respaldo.test.ts` C5 con sesión inactiva → lo atendió el probador-rojo (commit f12ba3b: sesión y trabajo después de `correr`). Quedaba rojo por `rutas.ts` con «respald» (pendiente para el constructor en `02-pruebas.md` §Vuelta 2) → comentario reescrito. C5 verde.
- [probador-rojo] `integracion-cuentas.test.ts:428/:436` conteos fijos → lo atendió el probador-rojo (pisos con `toBeGreaterThanOrEqual`). `grep -nE 'toHaveLength\((22|16)\)' capabase_core/test/integracion-cuentas.test.ts` sin salida; INT-1 · C7 verde.

## Vuelta 2 · verificación
- `capabase_core`: los 13 archivos de la etapa 2 (incluye `integracion-cuentas.test.ts`) → 145/145.
- `pnpm --filter @capabase/core test` → 81 archivos · 976/976 (RF-48 · C23 en el núcleo).
- `pnpm typecheck` → salida 0 en los 4 paquetes.
- `node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Vuelta 2 · desvíos
- `capabase_core/src/api/rutas.ts` no está en §4 de `01-spec-RF-49.md`, pero C5 exige su texto sin «respald» y la rama ya lo cambia desde el bloque 3 (está en el diff de la tanda). Cambio de una palabra en un comentario. Para el director: sumarlo a §4 de RF-49 junto con `integracion-cuentas.test.ts`. `src/api/**` es riesgo alto (skill `reglas-proyecto`); aquí no cambia comportamiento.

## Vuelta 2 · tests que creo mal
- Ninguno.

---

## Vuelta 1 · archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/util/errores.ts | A | RF-48: `POR_CONFIRMAR_SENTRY` (`camposEvento`, `etiquetas`), `filtrarEvento` (lista blanca; de la excepción solo `type` y marcos; de `sdk` solo `name`/`version`), `rutaComoPatron`, `origenSentry`, `opcionesSentry`, `avisarError`, tipos `ReportarError`/`ContextoError`. Puro, sin Node ni Next |
| capabase_core/src/index.ts | M | exporta lo de `util/errores.ts` (entrada segura para el navegador) |
| capabase_core/src/util/security-headers.ts | M | `conexiones?: readonly string[]` → `connect-src 'self' <orígenes>`; sin ellos o con `[]`, la CSP de RF-46 idéntica |
| capabase_core/src/engine/capabase.ts | M | `CapabaseConfig.reportarError` y `Capabase.reportarError`; lo entrega a `Tareas`; cuerpo `respaldo` (`tareaRespaldo`); `Consola` recibe `respaldo: (ahora) => estadoRespaldo(storage, ahora)`; tres comentarios «las 8 tareas» al día |
| capabase_core/src/api/handler.ts | M | en el `catch` del 500, después del `console.error` de hoy: `avisarError(app.reportarError, e, { origen: "api", metodo, ruta })`, con `ruta` = `ruta.patron` o `desconocida`. `HttpError` no se avisa; cuerpo y código del 500 sin cambios |
| capabase_core/src/tareas/tareas.ts | M | `respaldo` en `NombreTarea` y en `TAREAS` (diaria, después de `limpieza`); `DepsTareas.reportarError`; aviso después del `console.error` del candado y del cuerpo; comentario de la lista |
| capabase_core/src/tareas/respaldo.ts | A | RF-49: `respaldar` (gzip de `node:zlib`, `respaldos/respaldo-<día Santiago>.json.gz`), retención `conservar` (14 + el más reciente de 8 semanas lunes–domingo), `estadoRespaldo` (último por fecha de nombre, `fecha` = `modifiedAt`, `atrasado` > 48 h o sin respaldo), `tareaRespaldo` (respalda y, salga bien o mal, avisa si está atrasado: `operador_respaldo_atrasado`, empresa fija `plataforma`, período = día de Santiago; nunca lanza el aviso), `restaurar`, `leerRespaldo` |
| capabase_core/src/tareas/restaurar-respaldo.ts | A | comando: `main(argv, env)` → código; arma base y almacenamiento como `server.ts` (sin el motor); textos de C13–C15; se niega con `colecciones()` no vacío; corre solo como comando (no al importarse); cierra el pool de Postgres |
| capabase_core/src/datos/todas-las-colecciones.ts | A | `volcarColecciones` y `cargarColecciones`: único lugar con `.collection(<variable>)` (aislamiento) |
| capabase_core/src/store/store.ts | M | `Store.colecciones(): Promise<string[]>` |
| capabase_core/src/store/file-store.ts | M | `FileStore.colecciones()` (archivos `*.json` de la carpeta ∪ abiertas; cuenta registros) con un `abrir` privado para no escribir `.collection(variable)` fuera de `datos/`; `FileCollection.contar()`; `MemoryStore.colecciones()` |
| capabase_core/src/store/postgres-store.ts | M | `colecciones()` con `select distinct collection`, ordenado en JS (igual que los otros dos, RO-106) |
| capabase_core/src/plataforma/consola.ts | M | `OpcionesConsola.respaldo?`; `resumen` suma `respaldo` si la opción existe |
| capabase_core/src/types.ts | M | `ResumenPlataforma.respaldo?: EstadoRespaldo` y el tipo `EstadoRespaldo` |
| capabase_core/src/avisos/textos.ts · catalogo.ts | M | `operador_respaldo_atrasado` (operadores, solo correo, no apagable), textos literales de C9 |
| capabase_core/README.md | M | sección «Respaldo y restauración (RF-49)» con el comando |
| capabase_core/docs/PRIVACIDAD.md | M | §4 fila «Respaldos de la base»; §8 ya no pide al anexo el plazo de los respaldos del servicio, solo el de las copias del hosting |
| capa_estructura_sass/01-diseno-construccion.md | M | fila `respaldo` en la tabla de tareas |
| capa_estructura_sass/src/rutas/error-global.tsx | A | `ErrorGlobal` (cliente): avisa una vez al montarse (un fallo de `avisar` se absorbe), mensaje canónico, botón «Reintentar» (`Button` de `src/ui/`), colores del tema |
| capa_estructura_sass/src/lib/formato.ts | M | `formatoTamano` («512 B», «2,4 KB», «1,5 MB») |
| capa_estructura_sass/src/plataforma/resumen-plataforma.tsx | M | bloque «Último respaldo» (fecha y hora · tamaño, o «Sin respaldos») y `Alerta` warning «Pasaron más de 48 horas sin un respaldo.»; solo si el resumen trae `respaldo` |
| capausuario_nicho_juridico/package.json · pnpm-lock.yaml | M | `@sentry/nextjs` `11.29.0` exacta (con `pnpm --filter … add --save-exact`, RO-26) |
| capausuario_nicho_juridico/lib/errores.ts | A | `reportarError` de servidor: apagado si `opcionesSentry` del entorno es `null`; `captureException(err, { tags })`; nunca lanza |
| capausuario_nicho_juridico/lib/errores-cliente.ts | A | `reportarErrorPantalla`: apagado sin DSN público o fuera de producción; `tags` `{ origen: "pantalla", ruta: rutaComoPatron }`; nunca lanza |
| capausuario_nicho_juridico/instrumentation.ts | A | `register()` (solo `NEXT_RUNTIME=nodejs`, opciones no nulas) y `onRequestError` (`origen: "pantalla"`, `metodo`, `routePath`) |
| capausuario_nicho_juridico/instrumentation-client.ts | A | `Sentry.init` del navegador con `NEXT_PUBLIC_SENTRY_*` y `rutaActual` = `location.pathname` |
| capausuario_nicho_juridico/next.config.ts | M | `env` con los tres `NEXT_PUBLIC_SENTRY_*` (`""` si faltan) y `conexiones: [origenSentry(SENTRY_DSN)]` solo si no es `null` |
| capausuario_nicho_juridico/lib/capabase.ts | M | `defineCapabase({ pack, reportarError, … })` |
| capausuario_nicho_juridico/app/global-error.tsx | A | `"use client"`, `./globals.css`, `<html lang="es">`, `ErrorGlobal` con `reset` y `avisar = (e) => reportarErrorPantalla(e, window.location.pathname)` |
| docs/brain/despliegue.md | M | fila `SENTRY_DSN` en «Variables por servicio» |

## Criterios → test que lo cubre
RF-48 (verde en local):
- C1–C14 → `capabase_core/test/registro-errores.test.ts` › «C1 · …» a «C14 · …» (14/14).
- C15–C18 → `capausuario_nicho_juridico/errores.test.ts` (4/4).
- C19 → `capa_estructura_sass/src/rutas/error-global.test.tsx` (1/1).
- C20 → `git diff -U0 -- 'package.json' '*/package.json'` → una sola línea `+    "@sentry/nextjs": "11.29.0",`, ninguna `-`.
- C21 → `grep -c SENTRY_DSN docs/brain/despliegue.md` → 1 (la fila de la tabla; nombra «solo queda el log», `dev`, `prd` y `RAILWAY_ENVIRONMENT_NAME`).
- C22 → `pnpm typecheck` salida 0 (4 paquetes) y `pnpm build` salida 0 (Next 15.5 compila `instrumentation*.ts` y `global-error.tsx`, sin avisos).
- C23 → `@capabase/core`: 81 archivos · 974/976 (las 2 rojas, abajo en «Tests que creo mal»); `@capabase/estructura` 51 · 276/276; jurídico 13 · 29/29; genérico 6 · 14/14. `api.test.ts` y `topes-cuerpo.test.ts` sin cambios.
- C24 → `git diff --name-only origin/dev...HEAD -- factory.config.json` → vacía.

RF-49:
- C1–C4, C6–C8, C11, C12 → `capabase_core/test/respaldo.test.ts` (verdes). **C5 roja por la prueba** (ver abajo).
- C9 → `avisos-catalogo.test.ts` › «RF-49 · C9 …»; C10 → `consola.test.ts` › «RF-49 · C10 …».
- C13–C15 → `restaurar-respaldo.test.ts` (3/3). C16 → `store-colecciones.test.ts` (los tres almacenes).
- C17, C18 → `capa_estructura_sass/src/plataforma/consola.test.tsx` (textos; 375 px lo mira el revisor-ui).
- Pruebas viejas ajustadas por el probador (RO-99): `tareas.test.ts`, `tareas-hora.test.ts`, `avisos-*.test.ts`, `planes.test.ts`, `integracion-bienvenida.test.ts` en verde.
- Comando de la etapa 2 sobre el núcleo: 130/131 (solo C5 roja).

Otros: `pnpm brain:check` salida 0 (ERRORES 0) · `node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → «SIN PLANTILLAS», salida 0 · `alcance.mjs verificar 64`: CE2 y CE3 OK; CE1 FALLA con la misma lista de bloques anteriores más `integracion-bienvenida.test.ts` (cambio del probador, ya anotado en `02-pruebas.md`). Ningún archivo de esta vuelta queda fuera de §4.

## Pendientes del aprobador
- No hay (vuelta 1).

## Desvíos
- `ResumenPlataforma.respaldo` es opcional y la pantalla solo dibuja «Último respaldo» si viene: C17 pide que un resumen sin `respaldo` no lo muestre, y `Consola` construida sin la opción (pruebas viejas) sigue igual.
- `restaurar-respaldo.ts` acepta el nombre con o sin `respaldos/` delante; un nombre que no es `respaldo-AAAA-MM-DD.json.gz` responde el texto de «No encontramos el respaldo …» (no se inventa otro texto). Un error inesperado (archivo dañado, base caída) va a `console.error` con prefijo `[capabase]`, como el resto del núcleo, y sale con 1. La carga no es transaccional: si una inserción falla a mitad, la base queda parcial y el comando se niega a repetir (lo resuelve la persona vaciando la base).
- `filtrarEvento` deja de `sdk` solo `name` y `version` (la spec permite la clave `sdk`; sus `integrations`/`packages` no aportan y así la lista blanca queda cerrada también por dentro).
- `instrumentation-client.ts` no exporta `onRouterTransitionStart`: es para trazas, que la spec deja fuera.
- `pnpm-lock.yaml`: además de `@sentry/nextjs` y sus dependencias, pnpm reescribe las claves de resolución de `next` y `vitest` en los otros paquetes (el par opcional `@opentelemetry/api` de Next ahora existe en el árbol). No cambia ninguna versión.
- El botón «Reintentar» de `ErrorGlobal` no tiene estado «en vuelo»: `reset` de Next es síncrono y vuelve a dibujar; no es una mutación (Regla D).

## Tests que creo mal (no los toqué: decide el aprobador)
1. `capabase_core/test/respaldo.test.ts` › «C5 · ninguna ruta de empresa entrega un respaldo» (candado). Registra al admin con el reloj en `2026-12-01T12:00Z` (`crear()`), luego `correr` mueve el reloj a `2026-12-11T15:00Z` y llama `GET folder` y `POST …/folder/import` con esa sesión: 10 días sin uso superan el cierre por inactividad de RF-52 (480 min por omisión) y las dos responden **401** `{"error":"Tu sesión se cerró por inactividad.","code":"sesion_inactiva"}`, no 400. Medido con una prueba temporal (ya borrada): la misma llamada a los 30 min de registrarse responde `400 {"error":"Ruta no permitida"}`. **Propuesta:** poner el reloj en `2026-12-11T15:00Z` antes de `registrar(m)` (o volver a entrar después de `correr`), así la sesión está viva cuando se mide la ruta.
2. `capabase_core/test/integracion-cuentas.test.ts:428` y `:436` (no está en el candado ni en §4): fija a mano `toHaveLength(22)` del catálogo y `toHaveLength(16)` de los no apagables; con `operador_respaldo_atrasado` son 23 y 17 → «C7 · catálogo, textos y preferencias dicen lo mismo» rojo en `pnpm --filter @capabase/core test` (C23). Es el caso de RO-99 que el probador no listó. No lo toqué porque está fuera de §4 (CE1) y es del probador. **Propuesta:** el probador-rojo lo deriva (p. ej. `toHaveLength(Object.keys(TEXTOS_AVISOS).length)` y los no apagables como `clavesCat.length - apagables.length`) y el director lo suma a §4 de `01-spec-RF-49.md`.
