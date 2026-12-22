# Spec · tarea 64 · RF-48 · Registro de errores (tanda «cierre 2», bloque 6)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 6/7 «errores y respaldo» (con RF-49)

## 1. Objetivo
Con `SENTRY_DSN` definida, los errores 500 de la API del núcleo, los de las tareas programadas y los de las pantallas del
nicho jurídico llegan a Sentry con ambiente, versión y ruta (como patrón), filtrados antes de salir para que nunca viajen
cuerpos, documentos, nombres, correos, RUT ni cookies. Sin la variable todo queda como hoy (solo el log) y una falla de
Sentry nunca cambia lo que recibe el usuario. Es para el responsable y los operadores, que hoy solo tienen el log de Railway.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-48** (leída por el mapa: línea 162; sin ⚠): con `SENTRY_DSN`, errores 500 de la API, de las tareas
  programadas y de las pantallas a Sentry con ambiente, versión y ruta; nunca cuerpos, documentos, nombres, correos, RUT ni
  cookies (se filtran antes de salir); sin la variable, solo el log actual; si Sentry falla, la respuesta al usuario no cambia.
- Spec §1.11, párrafo inicial (líneas 153–155) y ADR-050 «Lo externo se construye apagado»: se prueba con respuestas
  simuladas, queda apagado sin su variable y se confirma con la cuenta real en la última etapa
  (`capa_estructura_sass/06-plan-cierre-tandas.md` §5 B: `SENTRY_DSN` en Doppler `sass-juridico`, `dev` y `prd`).
- Spec RF-28 (tareas programadas, `capabase_core/src/tareas/tareas.ts`): una tarea que falla queda `error` en el resumen y
  va a `console.error`; el resumen nunca trae el mensaje.
- Spec §1.11 · RF-46 (mismo PR, bloque 1, `01-spec-RF-46.md`): `securityHeaders({ production })` del núcleo arma la CSP;
  su §3 NO deja a esta RF agregar el origen de Sentry sobre la misma función.
- Skill `stack-app` §Sentry: ayudante único con origen fijo, método y **ruta como patrón**; aviso con `void`, nunca con
  `await`; primero `console.error` y después el aviso; nunca cuerpo, payload, `process.env`, secreto ni id de un registro;
  navegador con etiqueta fija y tipo de error, nunca el mensaje; desarrollo no manda nada; el DSN no es secreto
  (`NEXT_PUBLIC_SENTRY_DSN`); tests con el ayudante simulado. §Railway: `RAILWAY_GIT_COMMIT_SHA` es la versión de los errores.
  «Lo propio de este proyecto»: ambientes `dev` y `production`; solo se despliega el servicio `juridico`.
- Skill `reglas-proyecto` §Mensajes: error sin detalle «Algo no salió bien. Inténtalo de nuevo.»; ningún texto técnico en
  pantalla. §Estructura: lo que sirve a más de un nicho va al núcleo.
- `capa_estructura_sass/01-diseno-construccion.md` §15 (variables nuevas se documentan en `docs/brain/despliegue.md`) y
  §16 («Fuga en logs o avisos a Sentry: nunca el cuerpo, el token ni el correo completo; la ruta como patrón»).
- RO-99 (`docs/brain/reglas/tests.md`): un cambio que solo agrega no rompe pruebas viejas. RO-86: datos inventados.
- Issue #64 «Notas»: Sentry se prueba con respuestas simuladas; lo que se comprueba con la cuenta real va en una tabla «por
  confirmar», como `POR_CONFIRMAR_MP`; **única dependencia nueva permitida: el SDK oficial de Sentry**.
- **Premisa medida (FA-48):** no existe nada de Sentry en el código de la app: `Grep -i sentry` en `capabase_core/`,
  `capa_estructura_sass/src/` y `capausuario_nicho_*` no da resultados (solo docs, `plataformas/` y scripts de la fábrica).
  El 500 de la API sale de un solo `catch` (`capabase_core/src/api/handler.ts:546-550`: `console.error("[capabase] error
  inesperado:", e)` y cuerpo `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`); la ruta resuelta trae su
  patrón (`ruta.patron`, p. ej. `jobs/:id/files/:archivo`, `capabase_core/src/api/rutas.ts:97`). Las tareas fallan en
  `capabase_core/src/tareas/tareas.ts:117-129` (candado que no se toma y cuerpo que lanza). El nicho jurídico no tiene
  `instrumentation*.ts` ni `app/global-error.tsx` (Glob vacío) y su `package.json` no trae `@sentry/*`.

## 3. Alcance
**SÍ**
- Núcleo, `capabase_core/src/util/errores.ts` (puro, sin imports de Node ni de Next, exportado desde `@capabase/core`):
  - `POR_CONFIRMAR_SENTRY`: la tabla de lo que se confirma con la cuenta real — `camposEvento` (lista blanca de claves de
    primer nivel que salen: `event_id`, `timestamp`, `platform`, `level`, `environment`, `release`, `sdk`, `tags`,
    `exception`) y `etiquetas` (`origen`, `metodo`, `ruta`).
  - `filtrarEvento(evento, porOmision)`: devuelve un evento nuevo solo con las claves de `camposEvento`; de `tags`, solo las
    de `etiquetas` (las que falten se toman de `porOmision`); de cada excepción, solo `type` y los marcos de la pila con
    `filename`, `function`, `module`, `lineno`, `colno`, `in_app` (sin `value`, `vars` ni líneas de código).
  - `rutaComoPatron(pathname)`: quita consulta y fragmento y reemplaza por `[id]` todo segmento que no sea solo letras
    minúsculas a–z separadas por guiones.
  - `origenSentry(dsn)`: el origen `https://<host>` del DSN, sin la clave; `null` si el DSN falta o no es una URL `https:`.
  - `opcionesSentry({ dsn, nodeEnv, ambiente, version, origen, rutaActual? })`: `null` si no hay DSN válido o `nodeEnv` no es
    `production`; si no, las opciones de `init` (ambiente, versión, `sendDefaultPii: false`, sin trazas ni repeticiones,
    `beforeBreadcrumb` que descarta todo y `beforeSend` = `filtrarEvento` con `origen` y la ruta actual como patrón).
  - `avisarError(reportar, error, contexto)`: llama a `reportar` si existe; nunca lanza y absorbe una promesa rechazada.
  - Tipo `ReportarError = (error: unknown, contexto: { origen: "api" | "tarea" | "pantalla"; ruta: string; metodo?: string }) => unknown`.
- Núcleo: `CapabaseConfig.reportarError?: ReportarError`; el motor la entrega a la API y a `Tareas`.
- API (`handler.ts`): en el `catch` del 500, después del `console.error` de hoy, `avisarError` con `{ origen: "api", metodo,
  ruta }` (`ruta` = `ruta.patron` de la ruta resuelta, o `desconocida`). Los `HttpError` (4xx y los demás que ya responden con
  su código) no se reportan. El cuerpo y el código del 500 no cambian.
- Tareas (`tareas.ts`): cuando el candado no se toma o el cuerpo lanza, después del `console.error` de hoy, `avisarError` con
  `{ origen: "tarea", ruta: "tarea <nombre>" }`. El resumen no cambia.
- CSP: `securityHeaders` de RF-46 acepta `conexiones?: string[]`; con orígenes, la CSP trae `connect-src 'self' <orígenes>`;
  sin ellos (o con `[]`), el resultado es idéntico al de RF-46.
- Nicho jurídico, con el SDK oficial `@sentry/nextjs` como única dependencia nueva:
  - `lib/errores.ts`: `reportarError(error, contexto)` de servidor: si `opcionesSentry` del entorno es `null` no hace nada; si
    no, `Sentry.captureException(error, { tags: contexto })`; nunca lanza.
  - `instrumentation.ts`: `register()` llama a `Sentry.init(opcionesSentry(...))` solo en `NEXT_RUNTIME=nodejs` y si las
    opciones no son `null` (`dsn` = `SENTRY_DSN`, `ambiente` = `RAILWAY_ENVIRONMENT_NAME`, `version` =
    `RAILWAY_GIT_COMMIT_SHA`, `origen` = `api`); `onRequestError` (errores de render de una página en el servidor) llama a
    `reportarError` con `{ origen: "pantalla", metodo, ruta: <routePath del contexto de Next> }`, sin cabeceras ni cookies.
  - `instrumentation-client.ts`: en el navegador, `Sentry.init(opcionesSentry(...))` con `NEXT_PUBLIC_SENTRY_DSN`,
    `NEXT_PUBLIC_SENTRY_AMBIENTE`, `NEXT_PUBLIC_SENTRY_VERSION`, `origen: "pantalla"` y `rutaActual` = `location.pathname`;
    nada si las opciones son `null`.
  - `lib/errores-cliente.ts`: `reportarErrorPantalla(error, pathname)`: si no hay DSN público o `NODE_ENV` no es
    `production`, nada; si no, `Sentry.captureException(error, { tags: { origen: "pantalla", ruta: rutaComoPatron(pathname) } })`;
    nunca lanza.
  - `next.config.ts`: `env` expone al navegador `NEXT_PUBLIC_SENTRY_DSN` (= `SENTRY_DSN`), `NEXT_PUBLIC_SENTRY_AMBIENTE`
    (= `RAILWAY_ENVIRONMENT_NAME`) y `NEXT_PUBLIC_SENTRY_VERSION` (= `RAILWAY_GIT_COMMIT_SHA`), cada una `""` si falta, y
    `headers()` pasa `conexiones: [origenSentry(SENTRY_DSN)]` solo si no es `null`.
  - `lib/capabase.ts`: `defineCapabase({ …, reportarError })` con el de `lib/errores.ts`.
  - `app/global-error.tsx`: `<html lang="es">` con los estilos del tema (`./globals.css`) y el componente común
    `ErrorGlobal`, al que pasa `reset` y `avisar = (e) => reportarErrorPantalla(e, window.location.pathname)`.
- Capa común: `capa_estructura_sass/src/rutas/error-global.tsx` (`ErrorGlobal({ error, reset, avisar })`, cliente): al montarse
  llama una vez a `avisar(error)` (sin dejar que un fallo suyo rompa la pantalla) y muestra «Algo no salió bien. Inténtalo de
  nuevo.» con el botón «Reintentar», que llama a `reset`; con la primitiva `Button` de `src/ui/` y colores del tema.
- `docs/brain/despliegue.md`, tabla «Variables por servicio»: una fila `SENTRY_DSN`.

**NO**
- La CSP base y su `securityHeaders({ production })` (→ #64 RF-46, bloque 1 · Spec §1.11): aquí solo el parámetro opcional
  `conexiones`; no se cambia ninguna directiva que RF-46 ya fija ni sus pruebas.
- La tarea `respaldo` y su aviso de 48 horas (→ #64 RF-49, bloque 6 · Spec §1.11): esta spec solo reporta lo que `Tareas` ya
  marca `error`, también para la tarea que RF-49 agregue.
- Reportar los errores que una tarea atrapa por empresa y sigue (`tareas/cuota.ts:57`, `tareas/prueba.ts:27`), la vuelta de pago
  fallida (`handler.ts:201`, responde 303) ni otros `console.error` del motor: no son 500 de la API ni tareas en `error` (S4).
- Subir source maps, `withSentryConfig`, `SENTRY_AUTH_TOKEN`, trazas de rendimiento, repeticiones de sesión o el «túnel» de
  Sentry; ninguna ruta nueva en el handler ni en `app/api/**`.
- El nicho genérico (no se despliega, ADR-048 y skill `stack-app` «Lo propio de este proyecto»): ni su `package.json` ni
  sus `instrumentation*.ts` (S6).
- Cambiar `middleware.ts`, `railway.json`, el `package.json` raíz o el de `capabase_core` y `capa_estructura_sass` (el núcleo no
  depende del SDK); agregar otra dependencia que no sea `@sentry/nextjs`.
- Cambiar el texto o el código del 500 de la API, los textos del log actual o el resumen de `POST plataforma/tareas`.
- `app/(app)/error.tsx` u otros límites de error por sección; refactor de `handler.ts`, `tareas.ts` o `capabase.ts` fuera de
  los puntos nombrados.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/errores.ts` | crear | `POR_CONFIRMAR_SENTRY`, `filtrarEvento`, `rutaComoPatron`, `origenSentry`, `opcionesSentry`, `avisarError`, tipo `ReportarError` |
| `capabase_core/src/index.ts` | modificar | exporta lo de `util/errores.ts` (entrada segura para navegador) |
| `capabase_core/src/util/security-headers.ts` | modificar | parámetro opcional `conexiones` → `connect-src 'self' <orígenes>` (archivo que crea RF-46) |
| `capabase_core/src/engine/capabase.ts` | modificar | `CapabaseConfig.reportarError` y su entrega a la API y a `Tareas` |
| `capabase_core/src/api/handler.ts` | modificar | aviso del 500 tras el `console.error` |
| `capabase_core/src/tareas/tareas.ts` | modificar | `DepsTareas.reportarError` y aviso de la tarea en `error` |
| `capabase_core/test/registro-errores.test.ts` | crear | tests de C1 a C14 |
| `capa_estructura_sass/src/rutas/error-global.tsx` | crear | `ErrorGlobal` |
| `capa_estructura_sass/src/rutas/error-global.test.tsx` | crear | test de C19 (jsdom) |
| `capausuario_nicho_juridico/package.json` | modificar | dependencia `@sentry/nextjs` |
| `pnpm-lock.yaml` | modificar | lockfile con `@sentry/nextjs` y sus dependencias |
| `capausuario_nicho_juridico/lib/errores.ts` | crear | `reportarError` de servidor |
| `capausuario_nicho_juridico/lib/errores-cliente.ts` | crear | `reportarErrorPantalla` |
| `capausuario_nicho_juridico/instrumentation.ts` | crear | `register()` y `onRequestError` |
| `capausuario_nicho_juridico/instrumentation-client.ts` | crear | `Sentry.init` del navegador |
| `capausuario_nicho_juridico/next.config.ts` | modificar | `env` con los tres `NEXT_PUBLIC_SENTRY_*` y `conexiones` de la CSP |
| `capausuario_nicho_juridico/lib/capabase.ts` | modificar | `reportarError` en `defineCapabase` |
| `capausuario_nicho_juridico/app/global-error.tsx` | crear | pantalla de error global con `ErrorGlobal` |
| `capausuario_nicho_juridico/errores.test.ts` | crear | tests de C15 a C18 (con `@sentry/nextjs` simulado) |
| `docs/brain/despliegue.md` | modificar | fila `SENTRY_DSN` en «Variables por servicio» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta RF). Datos inventados (RO-86): DSN de prueba `https://clavepublicaprueba@o0.ingest.sentry.io/0`,
«Cliente Prueba», `cliente@ejemplo.cl`, `11.111.111-1`, token `tok-prueba`.
- **C1** · Dado un evento con `event_id: "e1"`, `timestamp: 1`, `platform: "node"`, `level: "error"`, `environment: "dev"`,
  `release: "abc1234"`, `message: "Cliente Prueba"`, `request` con `url` `https://app.ejemplo.cl/api/jobs/job_x1?token=tok-prueba`,
  `data` `{"nombre":"Cliente Prueba"}`, `cookies` `{ cb_session_juridico: "tok-prueba" }`, `headers` `{ cookie: "cb_session_juridico=tok-prueba",
  authorization: "Bearer tok-prueba" }` y `query_string` `token=tok-prueba`; `user` `{ email: "cliente@ejemplo.cl", ip_address: "10.0.0.1" }`;
  `breadcrumbs` `[{ message: "cliente@ejemplo.cl" }]`; `extra` `{ rut: "11.111.111-1" }`; `contexts` `{ response: { data: "Cliente Prueba" } }`;
  `tags` `{ origen: "api", metodo: "GET", ruta: "jobs/:id", correo: "cliente@ejemplo.cl" }` y una excepción `{ type: "TypeError",
  value: "falló para cliente@ejemplo.cl 11.111.111-1 Cliente Prueba", stacktrace: { frames: [{ filename: "app.js", function: "f",
  lineno: 3, colno: 7, in_app: true, vars: { nombre: "Cliente Prueba" }, context_line: "const x = 1" }] } }`
  · Cuando se llama `filtrarEvento(evento, { origen: "api" })`
  · Entonces `JSON.stringify` del resultado no contiene ninguno de `Cliente Prueba`, `cliente@ejemplo.cl`, `11.111.111-1`,
  `tok-prueba`, `cb_session_juridico`, `10.0.0.1`, `job_x1`, `const x = 1`; cada clave de primer nivel del resultado está en
  `POR_CONFIRMAR_SENTRY.camposEvento`; `tags` es exactamente `{ origen: "api", metodo: "GET", ruta: "jobs/:id" }`;
  `environment` es `"dev"`, `release` `"abc1234"`; y `exception.values` es exactamente `[{ type: "TypeError", stacktrace:
  { frames: [{ filename: "app.js", function: "f", lineno: 3, colno: 7, in_app: true }] } }]`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C1 · el filtro deja salir solo la lista blanca»
- **C2** · Dado `POR_CONFIRMAR_SENTRY` importado de `@capabase/core` · Cuando el test lo lee · Entonces `camposEvento` es
  exactamente `["event_id", "timestamp", "platform", "level", "environment", "release", "sdk", "tags", "exception"]` (mismo
  orden) y `etiquetas` es exactamente `["origen", "metodo", "ruta"]`; y `filtrarEvento({ tags: {} }, { origen: "pantalla", ruta:
  "/operaciones/[id]" })` devuelve `tags` igual a `{ origen: "pantalla", ruta: "/operaciones/[id]" }`, mientras que con
  `tags: { origen: "api", ruta: "plans" }` en el evento devuelve esos dos valores del evento
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C2 · tabla por confirmar y etiquetas por omisión»
- **C3** · Dado `rutaComoPatron` · Cuando se llama con `/operaciones/m4k2a9f3c1d2e3f4/revision?tab=1#x`,
  `/acceso/invitacion/AbC-xyz_123`, `/configuracion/seguridad`, `/plataforma/empresas/org_1a2b` y `/` · Entonces devuelve,
  en ese orden, `/operaciones/[id]/revision`, `/acceso/invitacion/[id]`, `/configuracion/seguridad`, `/plataforma/empresas/[id]` y `/`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C3 · la ruta de una pantalla sale como patrón»
- **C4** · Dado `origenSentry` · Cuando se llama con `https://clavepublicaprueba@o0.ingest.sentry.io/0`, con `undefined`, con
  `""`, con `"no-es-url"` y con `http://clave@o0.ingest.sentry.io/0` · Entonces devuelve `https://o0.ingest.sentry.io` (sin
  `clavepublicaprueba`) en el primero y `null` en los otros cuatro
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C4 · origen del DSN sin la clave»
- **C5** · Dado `opcionesSentry` · Cuando se llama con `{ dsn: undefined, nodeEnv: "production", origen: "api" }`, con
  `{ dsn: "", nodeEnv: "production", origen: "api" }`, con el DSN de prueba y `nodeEnv: "development"`, y con el DSN de prueba y
  `nodeEnv: "test"` · Entonces devuelve `null` las cuatro veces
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C5 · apagado sin DSN y fuera de producción»
- **C6** · Dado `opcionesSentry({ dsn: <DSN de prueba>, nodeEnv: "production", ambiente: "dev", version: "abc1234", origen:
  "pantalla", rutaActual: () => "/operaciones/abc123" })` · Cuando el test lee el objeto · Entonces `dsn` es el DSN de prueba,
  `environment` `"dev"`, `release` `"abc1234"`, `sendDefaultPii` `false`; no tiene las claves `tracesSampleRate`,
  `tracesSampler`, `replaysSessionSampleRate` ni `replaysOnErrorSampleRate`; `beforeBreadcrumb({ category: "console", message:
  "cliente@ejemplo.cl" })` devuelve `null`; y `beforeSend(e)` con el evento de C1 sin `tags` devuelve un evento cuyo `tags` es
  `{ origen: "pantalla", ruta: "/operaciones/[id]" }`. Con `ambiente` y `version` ausentes, `environment` es `"production"` y no
  hay clave `release`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C6 · opciones con ambiente, versión y filtro»
- **C7** · Dado `avisarError` · Cuando se llama con `reportar` = `undefined`, con un `reportar` que lanza `Error("sentry caído")`
  de forma síncrona y con uno que devuelve `Promise.reject(new Error("sentry caído"))` · Entonces ninguna de las tres llamadas
  lanza, y tras esperar un ciclo de eventos no hubo ningún `unhandledRejection` (oyente de `process` en el test)
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C7 · un aviso que falla no se propaga»
- **C8** · Dado un `Capabase` con `MemoryStore` y `reportarError` = `vi.fn()`, cuyo almacén, ya terminado el arranque, lanza
  `Error("falla de prueba cliente@ejemplo.cl")` al leer la colección `planes`, y `console.error` espiado · Cuando se llama
  `GET /api/plans` · Entonces la respuesta es 500 con cuerpo exacto `{"error":"Algo no salió bien. Inténtalo de nuevo en unos
  segundos."}`; `console.error` recibió `"[capabase] error inesperado:"` y ese error; `reportarError` se llamó una vez con ese
  mismo error y `{ origen: "api", metodo: "GET", ruta: "plans" }`; y el `invocationCallOrder` de esa llamada a `console.error` es
  menor que el de `reportarError`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C8 · un 500 de la API se avisa después del log»
- **C9** · Dado el motor de C8, con el almacén que lanza al leer la colección `tokens` · Cuando se llama
  `GET /api/auth/invitation/tok-prueba` · Entonces la respuesta es 500 y `reportarError` recibió `{ origen: "api", metodo: "GET",
  ruta: "auth/invitation/:token" }`, y `JSON.stringify` de su segundo argumento no contiene `tok-prueba`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C9 · la ruta va como patrón, sin el token»
- **C10** · Dado el motor de C8 sin fallas en el almacén y la cuenta de demostración · Cuando se llama `POST /api/auth/login` con
  una contraseña errada · Entonces la respuesta es 401 y `reportarError` no se llamó
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C10 · un error esperado no se avisa»
- **C11** · Dado el escenario de C8 tres veces: con `reportarError` que lanza `Error("sentry caído")`, con uno que devuelve una
  promesa rechazada y sin `reportarError` en la configuración · Cuando se llama `GET /api/plans` · Entonces las tres respuestas
  son 500 con el mismo cuerpo exacto de C8, `console.error` recibió `"[capabase] error inesperado:"` en las tres y no hubo
  `unhandledRejection`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C11 · sin variable o con Sentry caído la respuesta no cambia»
- **C12** · Dado `new Tareas({ store: new MemoryStore(), cuerpos, reportarError: vi.fn() })` con el cuerpo `cuota` que lanza
  `Error("falla de prueba")` y los demás que resuelven · Cuando se llama `correr(new Date("2026-11-20T15:10:00Z"))` · Entonces
  la entrada `cuota` del resumen es `{ tarea: "cuota", frecuencia: "diaria", estado: "error" }`, todas las demás están
  `corrida`, `console.error` recibió `"[capabase] tarea cuota falló: falla de prueba"`, y `reportarError` se llamó una vez con
  ese error y `{ origen: "tarea", ruta: "tarea cuota" }`; repetido con un `reportarError` que lanza, el resumen es idéntico
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C12 · una tarea en error se avisa y el resumen no cambia»
- **C13** · Dado un `Capabase` con `reportarError` = `vi.fn()`, `CAPABASE_CRON_SECRET` de prueba (`vi.stubEnv`) y un almacén que,
  tras el arranque, lanza al leer la colección `tareas_corridas` · Cuando se llama `POST /api/plataforma/tareas` con
  `Authorization: Bearer <secreto de prueba>` · Entonces la respuesta es 200, la entrada `purga` del resumen tiene
  `estado: "error"` y `reportarError` recibió una llamada con `{ origen: "tarea", ruta: "tarea purga" }` (prueba que el motor
  entrega `reportarError` a `Tareas`)
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C13 · el motor conecta el aviso de las tareas»
- **C14** · Dado `securityHeaders` de `@capabase/core` · Cuando se llama con `{ production: true, conexiones:
  ["https://o0.ingest.sentry.io"] }`, con `{ production: true, conexiones: [] }` y con `{ production: true }` · Entonces en la
  primera la `Content-Security-Policy` trae la directiva `connect-src` con exactamente las fuentes `'self'` y
  `https://o0.ingest.sentry.io`, y sus demás directivas son iguales a las de la tercera; la segunda es igual (`toEqual`) a la tercera
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C14 · la CSP abre solo el origen de Sentry»
- **C15** · Dado `vi.mock("@sentry/nextjs")`, `NODE_ENV=production` y `SENTRY_DSN` = DSN de prueba (`vi.stubEnv`, `vi.resetModules()`)
  · Cuando se llama `reportarError(err, { origen: "api", metodo: "GET", ruta: "plans" })` de `lib/errores.ts` · Entonces
  `Sentry.captureException` se llamó una vez con `(err, { tags: { origen: "api", metodo: "GET", ruta: "plans" } })`; sin
  `SENTRY_DSN` no se llamó; y con un `captureException` que lanza, `reportarError` no lanza
  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C15 · ayudante de servidor apagado sin DSN»
- **C16** · Dado el mock de C15, `NODE_ENV=production`, `NEXT_RUNTIME=nodejs`, `RAILWAY_ENVIRONMENT_NAME=dev` y
  `RAILWAY_GIT_COMMIT_SHA=abc1234` · Cuando se llama `register()` de `instrumentation.ts` con `SENTRY_DSN` = DSN de prueba y,
  aparte, sin `SENTRY_DSN` · Entonces en el primer caso `Sentry.init` se llamó una vez con un objeto con `dsn` igual al de prueba,
  `environment: "dev"`, `release: "abc1234"` y `sendDefaultPii: false`, y en el segundo no se llamó; además, con DSN,
  `onRequestError(new Error("x"), { path: "/operaciones/abc123", method: "GET", headers: { cookie: "cb_session_juridico=tok-prueba" } },
  { routerKind: "App Router", routePath: "/operaciones/[id]", routeType: "render" })` deja `captureException` llamado una vez
  con `tags` `{ origen: "pantalla", metodo: "GET", ruta: "/operaciones/[id]" }` y `JSON.stringify` de su segundo argumento no
  contiene `tok-prueba` ni `abc123`
  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C16 · arranque de servidor y errores de render»
- **C17** · Dado el mock de C15 y `NODE_ENV=production` · Cuando se importa `instrumentation-client.ts` con
  `NEXT_PUBLIC_SENTRY_DSN` = DSN de prueba y, en otra importación (`vi.resetModules()`), sin esa variable; y se llama
  `reportarErrorPantalla(err, "/operaciones/abc123/revision")` de `lib/errores-cliente.ts` con y sin `NEXT_PUBLIC_SENTRY_DSN`
  · Entonces `Sentry.init` se llamó una vez, con `dsn` igual al de prueba, en la primera importación y ninguna en la segunda;
  y `captureException` se llamó una sola vez, con `(err, { tags: { origen: "pantalla", ruta: "/operaciones/[id]/revision" } })`,
  en la llamada con la variable
  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C17 · navegador apagado sin DSN y ruta como patrón»
- **C18** · Dado `NODE_ENV=production`, `SENTRY_DSN` = DSN de prueba, `RAILWAY_ENVIRONMENT_NAME=dev` y `RAILWAY_GIT_COMMIT_SHA=abc1234`
  · Cuando se importa `next.config.ts` y se llama `nextConfig.headers()` · Entonces `nextConfig.env` es igual a
  `{ NEXT_PUBLIC_SENTRY_DSN: <DSN de prueba>, NEXT_PUBLIC_SENTRY_AMBIENTE: "dev", NEXT_PUBLIC_SENTRY_VERSION: "abc1234" }` y la
  `Content-Security-Policy` de la fuente `/:path*` trae `connect-src` con `https://o0.ingest.sentry.io`; sin `SENTRY_DSN` (y sin
  las otras dos), las tres claves de `env` valen `""` y la CSP es igual a la de `securityHeaders({ production: true })`.
  Además, leyendo el texto de los archivos: `lib/capabase.ts` importa `reportarError` desde `./errores` y lo pasa a
  `defineCapabase`; `app/global-error.tsx` empieza con `"use client"`, importa `./globals.css`, importa el default de
  `@capabase/estructura/rutas/error-global` y nombra `reportarErrorPantalla`
  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C18 · configuración y montaje en el nicho» (el nicho no tiene
  jsdom ni testing-library: el montaje de la pantalla se prueba en C19 y aquí se mira el texto del archivo, como en
  `capausuario_nicho_juridico/montaje.test.ts`)
- **C19** · Dado `ErrorGlobal` con `error = new Error("detalle-tecnico-prueba")`, `reset = vi.fn()` y `avisar = vi.fn()` (jsdom)
  · Cuando se monta y luego se hace clic en el botón «Reintentar» (`getByRole("button", { name: "Reintentar" })`) · Entonces la
  pantalla muestra «Algo no salió bien. Inténtalo de nuevo.», `avisar` se llamó una vez con ese error, `reset` una vez, y
  `document.body.textContent` no contiene `detalle-tecnico-prueba`; montado con un `avisar` que lanza `Error("sentry caído")`,
  la pantalla muestra igual ese texto y el botón
  · **Verifica:** `capa_estructura_sass/src/rutas/error-global.test.tsx` › «C19 · pantalla de error global y su aviso»
- **C20** · Dado el cambio completo · Cuando se corre `git diff origin/dev...HEAD -U0 -- 'package.json' '*/package.json' ':(exclude).fabrica'`
  · Entonces la única línea de dependencia agregada es `"@sentry/nextjs": "<versión>"` dentro de `"dependencies"` de
  `capausuario_nicho_juridico/package.json` (issue #64 «Notas»: única dependencia nueva permitida) y no hay líneas quitadas
  · **Verifica:** ese comando; salida esperada: una sola línea `+` de dependencia, la de `@sentry/nextjs`
- **C21** · Dado el cambio completo · Cuando se corre `Grep "SENTRY_DSN" docs/brain/despliegue.md` · Entonces sale una línea de
  la tabla «Variables por servicio» que empieza con `` | `SENTRY_DSN` `` y dice que sin ella solo queda el log
  · **Verifica:** ese Grep (documento: no hay test de vitest)
- **C22** · Dado el cambio completo · Cuando se corren `pnpm typecheck` y `pnpm build` en la raíz · Entonces ambos terminan con
  código 0 (prueba que `@sentry/nextjs`, `instrumentation*.ts` y `global-error.tsx` compilan con Next 15.5)
  · **Verifica:** pasos `typecheck` y `build` del gate; salida esperada: código 0
- **C23** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/estructura test`
  y `pnpm --filter capausuario_nicho_juridico test` · Entonces los tres terminan con código 0 (incluidas las pruebas de RF-28 y de
  RF-46) y las pruebas viejas del núcleo no cambian (RO-99)
  · **Verifica:** los tres comandos (código 0) y `git diff --name-only origin/dev...HEAD -- 'capabase_core/test/api.test.ts' 'capabase_core/test/topes-cuerpo.test.ts' ':(exclude).fabrica'`; salida esperada: vacía

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capabase_core/src/api/handler.ts` y `src/engine/capabase.ts` (skill `reglas-proyecto`:
  `src/api/**` y `src/engine/**` son alto), `capausuario_nicho_juridico/package.json` y `pnpm-lock.yaml` (dependencia nueva) y
  `next.config.ts` (configuración del framework): nunca auto-merge. `instrumentation*.ts` son medio por
  `factory.config.json` (`riesgo.reglas_proyecto`, ficha sentry). No hay escritura en la base ni en el orquestador.
- **Riesgo de datos (irreversible):** un evento enviado a Sentry no se puede retirar. Por eso el filtro es una **lista blanca**
  (C1, C2) y no una lista de lo que se quita; cualquier campo nuevo que mande el SDK queda fuera hasta que se agregue a
  `POR_CONFIRMAR_SENTRY`. Lo que subiría el riesgo: enviar el mensaje del error, `sendDefaultPii: true`, trazas o repeticiones.
- **Riesgo de funcionamiento:** el envío del navegador necesita `connect-src` con el origen de ingesta del DSN (C14, C18); si el
  DSN real usa otro host (p. ej. `oNNN.ingest.us.sentry.io`), `origenSentry` lo toma del propio DSN. `NEXT_PUBLIC_SENTRY_*` y la CSP
  se fijan al construir: cambiar `SENTRY_DSN` exige un nuevo despliegue (Doppler redespliega el servicio en cada cambio,
  `docs/brain/despliegue.md` «Doppler y Railway»).
- **Por confirmar con la cuenta real** (plan de cierre §5 B y C.3; issue #64 «Notas»): que un evento con solo
  `POR_CONFIRMAR_SENTRY.camposEvento` llega y se agrupa; el host de ingesta del DSN real; que `environment` y `release` se ven
  en el panel. Queda en la tabla `POR_CONFIRMAR_SENTRY`.
- **S1** · No se envía el mensaje del error (`value`), solo su tipo y la pila: es la única forma de garantizar que no viaje un
  nombre, que ninguna expresión regular reconoce. El mensaje completo sigue en `console.error` (el log de Railway).
  Fuente: RF-48 «nunca … nombres» y skill `stack-app` §Sentry («nunca el mensaje», «el log del hosting sigue siendo la primera pista»).
- **S2** · «Desarrollo no manda nada» (skill `stack-app` §Sentry) se lee como `NODE_ENV` distinto de `production` (`next dev`,
  vitest). Los dos ambientes de Railway corren `next start` y mandan si su config de Doppler trae `SENTRY_DSN` (plan §5 B lo pone
  en `dev` y `prd`). Ambiente = `RAILWAY_ENVIRONMENT_NAME` (`dev` o `production`), o `production` si falta.
- **S3** · La skill nombra `NEXT_PUBLIC_SENTRY_DSN` para el navegador y la Spec `SENTRY_DSN`: no chocan, `next.config.ts` copia
  la segunda en la primera al construir, así hay una sola variable que mantener. Fuente: RF-48 y skill `stack-app` §Sentry.
- **S4** · «Los de las tareas programadas» = las que `Tareas` deja en `error` (candado que no se toma o cuerpo que lanza);
  los errores que una tarea atrapa por empresa y sigue no dejan la tarea en error. Fuente: RF-28 y `tareas.ts:13-14`.
- **S5** · «Los de las pantallas» = errores sin manejar en el navegador (los toma el SDK al iniciar), errores de render que
  llegan a `app/global-error.tsx` y errores de render en el servidor (`onRequestError`). La pantalla de error global usa el
  mensaje canónico de `reglas-proyecto` y el botón «Reintentar», el mismo rótulo que ya usa la capa común
  (`capa_estructura_sass/src/comun/estados-lista.tsx:47`). Hoy Next muestra en su lugar su texto técnico en inglés.
- **S6** · El nicho genérico queda sin Sentry: no se despliega (ADR-048) y la única dependencia nueva va donde corre. Un nicho
  nuevo creado desde el genérico lo agrega al desplegarse. Fuente: skill `stack-app` «Lo propio de este proyecto».
- **S7** · La ruta de la API es `ruta.patron` de `rutas.ts` (`jobs/:id`), la notación del núcleo, equivalente a `[id]` de la
  skill: nunca lleva el id real. Sin ruta resuelta, `desconocida`.
- **S8** · El núcleo no depende del SDK: recibe `reportarError` por configuración y guarda la lógica común pura (filtro,
  patrón, opciones); el nicho que se despliega pone el SDK. Fuente: skill `reglas-proyecto` §Estructura y `capabase_core/src/api/handler.ts:1-8`
  (API con Request/Response estándar, montable fuera de Next).

## 7. Preguntas abiertas
- P1 · ¿El ambiente `dev` de Railway debe mandar errores a Sentry o solo `production`? · **Bloquea:** no · **Se resuelve con:**
  poner o no `SENTRY_DSN` en la config `dev` de Doppler (plan de cierre §5 B lo pone en las dos); el recolector de la fábrica
  solo lee los ambientes de `factory.config.json` (`errores.ambientes`), hoy `qa` y `production`.

## 8. Fuera de la Spec
- Subir source maps y `SENTRY_AUTH_TOKEN` (pila legible en el panel): la Spec no lo pide; el issue no lo nombra.
- Sentry en el nicho genérico (S6).
