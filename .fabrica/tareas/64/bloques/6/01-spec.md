# Spec · bloque 6/7 · errores y respaldo (tarea 64)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-48 · C1». -->

- **Bloque:** 6/7 · **RF:** RF-48, RF-49 · **Base:** no

---

<!-- 01-spec-RF-48.md -->
# Spec · tarea 64 · RF-48 · Registro de errores (tanda «cierre 2», bloque 6)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 6/7 «errores y respaldo» (con RF-49)
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, 22-dic-2026): la de esta RF es «RF-48 · P1». Va en S2 y
  en C16, C17, C21 y C24.

## 1. Objetivo
Cuando `SENTRY_DSN` está definida, los errores 500 de la API del núcleo, los de las tareas programadas y los de las pantallas
del nicho jurídico llegan a Sentry. Cada error lleva el ambiente, la versión y la ruta como patrón. Antes de salir se filtra,
así que nunca viajan cuerpos, documentos, nombres, correos, RUT ni cookies. Los dos ambientes de Railway (`dev` y
`production`) envían, y el nombre del ambiente los separa. Sin la variable, todo sigue como hoy (solo el log), y una falla de
Sentry nunca cambia lo que recibe el usuario. Sirve al responsable y a los operadores, que hoy solo tienen el log de Railway.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-48** (por el mapa: línea 162, sin ⚠). Con `SENTRY_DSN`, los errores 500 de la API, los de las tareas
  programadas y los de las pantallas van a Sentry con ambiente, versión y ruta. Nunca llevan cuerpos, documentos, nombres,
  correos, RUT ni cookies: se filtran antes de salir. Sin la variable queda solo el log actual. Si Sentry falla, la respuesta
  al usuario no cambia.
- Spec §1.11, párrafo inicial (líneas 153–155), y ADR-050 «Lo externo se construye apagado»: se prueba con respuestas
  simuladas, queda apagado sin su variable y se confirma con la cuenta real en la última etapa
  (`capa_estructura_sass/06-plan-cierre-tandas.md` §5 B: `SENTRY_DSN` en Doppler `sass-juridico`, `dev` y `prd`).
- **Respuesta RF-48 · P1** (`issue.md` §Respuestas): «los dos ambientes envían errores, separados por el nombre del
  ambiente. `factory.config.json` no se toca en esta tanda.»
- Spec RF-28 (tareas programadas, `capabase_core/src/tareas/tareas.ts`): una tarea que falla queda `error` en el resumen y
  va a `console.error`. El resumen nunca trae el mensaje.
- Spec §1.11 · RF-46 (mismo PR, bloque 1, `01-spec-RF-46.md`): `securityHeaders({ production })` del núcleo arma la CSP.
  Su §3 NO deja a esta RF agregar el origen de Sentry sobre esa misma función (líneas 74–75, comprobado el 22-dic-2026).
- `01-spec-RF-49.md` §3 NO (mismo bloque): el envío a Sentry del error de la tarea `respaldo` queda a esta RF.
- Skill `stack-app` §Sentry:
  - un ayudante único con origen fijo, método y **ruta como patrón**;
  - el aviso con `void`, nunca con `await`; primero `console.error` y después el aviso;
  - nunca cuerpo, payload, `process.env`, secreto ni id de un registro;
  - en el navegador, etiqueta fija y tipo de error, nunca el mensaje;
  - desarrollo no manda nada; el DSN no es secreto (`NEXT_PUBLIC_SENTRY_DSN`); los tests usan el ayudante simulado.
- Skill `stack-app` §Railway: `RAILWAY_GIT_COMMIT_SHA` es la versión de los errores. «Lo propio de este proyecto»: los
  ambientes son `dev` y `production` y solo se despliega el servicio `juridico`.
- Skill `reglas-proyecto` §Mensajes: el error sin detalle dice «Algo no salió bien. Inténtalo de nuevo.» y ningún texto
  técnico llega a la pantalla. §Estructura: lo que sirve a más de un nicho va al núcleo.
- `capa_estructura_sass/01-diseno-construccion.md` §15: las variables nuevas se documentan en `docs/brain/despliegue.md`.
  §16: «Fuga en logs o avisos a Sentry: nunca el cuerpo, el token ni el correo completo; la ruta como patrón».
- RO-99 (`docs/brain/reglas/tests.md`): un cambio que solo agrega no rompe pruebas viejas. RO-86: datos inventados.
- Issue #64 «Notas»:
  - Sentry se prueba con respuestas simuladas;
  - lo que se comprueba con la cuenta real va en una tabla «por confirmar», como `POR_CONFIRMAR_MP`;
  - **única dependencia nueva permitida: el SDK oficial de Sentry**.
- **Premisa medida (FA-48, 22-dic-2026):**
  - Nada de Sentry en el código: `Grep -i sentry` en `*.ts`, `*.tsx` y `*.json` de `capabase_core/`, `capa_estructura_sass/`
    y los dos nichos no encuentra archivos.
  - El 500 de la API sale de un solo `catch`. En `capabase_core/src/api/handler.ts:548` está
    `console.error("[capabase] error inesperado:", e)`, con el cuerpo `{"error":"Algo no salió bien. Inténtalo de nuevo en
    unos segundos."}`.
  - La ruta resuelta trae su patrón: `Ruta.patron` en `capabase_core/src/api/rutas.ts:11`, p. ej. `jobs/:id/files/:archivo`.
  - Las tareas fallan en `capabase_core/src/tareas/tareas.ts`: la línea 118 es el candado que no se toma y la 126 el cuerpo
    que lanza.
  - El nicho jurídico no tiene `instrumentation*.ts` ni `app/global-error.tsx`.
  - `capa_estructura_sass/package.json` exporta `./rutas/*` → `./src/rutas/*.tsx`.
  - `factory.config.json` → `riesgo.reglas_proyecto` marca `instrumentation*.ts` como riesgo medio, y `errores.ambientes` dice
    `qa` y `production`.

## 3. Alcance
**SÍ**
- Núcleo, `capabase_core/src/util/errores.ts`. Es puro, sin imports de Node ni de Next, y se exporta desde `@capabase/core`:
  - `POR_CONFIRMAR_SENTRY`: la tabla de lo que se confirma con la cuenta real.
    - `camposEvento`: la lista blanca de claves de primer nivel que salen (`event_id`, `timestamp`, `platform`, `level`,
      `environment`, `release`, `sdk`, `tags`, `exception`).
    - `etiquetas`: `origen`, `metodo` y `ruta`.
  - `filtrarEvento(evento, porOmision)` devuelve un evento nuevo:
    - solo con las claves de `camposEvento`;
    - de `tags`, solo las de `etiquetas` (las que falten se toman de `porOmision`);
    - de cada excepción, solo `type` y los marcos de la pila con `filename`, `function`, `module`, `lineno`, `colno` e
      `in_app` (sin `value`, `vars` ni líneas de código).
  - `rutaComoPatron(pathname)`: quita la consulta y el fragmento, y cambia por `[id]` todo segmento que no sea solo letras
    minúsculas a–z separadas por guiones.
  - `origenSentry(dsn)`: el origen `https://<host>` del DSN, sin la clave. Da `null` si el DSN falta o no es una URL `https:`.
  - `opcionesSentry({ dsn, nodeEnv, ambiente, version, origen, rutaActual? })`:
    - da `null` si no hay un DSN válido o si `nodeEnv` no es `production`;
    - si no, da las opciones de `init`: `environment` = `ambiente` (o `production` si falta), `release` = `version` (sin la
      clave si falta), `sendDefaultPii: false`, sin trazas ni repeticiones;
    - `beforeBreadcrumb` descarta todo;
    - `beforeSend` = `filtrarEvento`, con `origen` y la ruta actual como patrón.
  - `avisarError(reportar, error, contexto)`: llama a `reportar` si existe. Nunca lanza y absorbe una promesa rechazada.
  - Tipo `ReportarError = (error: unknown, contexto: { origen: "api" | "tarea" | "pantalla"; ruta: string; metodo?: string }) => unknown`.
- Núcleo: `CapabaseConfig.reportarError?: ReportarError`. El motor la entrega a la API y a `Tareas`.
- API (`handler.ts`), en el `catch` del 500, después del `console.error` de hoy: `avisarError` con `{ origen: "api", metodo,
  ruta }`.
  - `ruta` = `ruta.patron` de la ruta resuelta, o `desconocida`.
  - Los `HttpError` no se reportan: los 4xx y los demás que ya responden con su código.
  - El cuerpo y el código del 500 no cambian.
- Tareas (`tareas.ts`): cuando el candado no se toma o el cuerpo lanza, después del `console.error` de hoy, `avisarError` con
  `{ origen: "tarea", ruta: "tarea <nombre>" }`. Vale para toda tarea de `Tareas`, también la `respaldo` que agrega RF-49. El
  resumen no cambia.
- CSP: `securityHeaders` de RF-46 acepta `conexiones?: string[]`.
  - Con orígenes, la CSP trae `connect-src 'self' <orígenes>`.
  - Sin ellos, o con `[]`, el resultado es idéntico al de RF-46.
- Los dos ambientes de Railway envían, separados por el nombre del ambiente (**Respuesta RF-48 · P1**). En el servidor,
  `environment` = `RAILWAY_ENVIRONMENT_NAME`. En el navegador, `environment` = `NEXT_PUBLIC_SENTRY_AMBIENTE`, que se copia de
  esa misma variable al construir.
- Nicho jurídico, con el SDK oficial `@sentry/nextjs` como única dependencia nueva:
  - `lib/errores.ts`: `reportarError(error, contexto)` de servidor.
    - Si `opcionesSentry` del entorno es `null`, no hace nada.
    - Si no, llama a `Sentry.captureException(error, { tags: contexto })`.
    - Nunca lanza.
  - `instrumentation.ts`:
    - `register()` llama a `Sentry.init(opcionesSentry(...))` solo en `NEXT_RUNTIME=nodejs` y si las opciones no son `null`.
      Los valores son `dsn` = `SENTRY_DSN`, `ambiente` = `RAILWAY_ENVIRONMENT_NAME`, `version` = `RAILWAY_GIT_COMMIT_SHA` y
      `origen` = `api`.
    - `onRequestError` cubre los errores de render de una página en el servidor. Llama a `reportarError` con
      `{ origen: "pantalla", metodo, ruta: <routePath del contexto de Next> }`, sin cabeceras ni cookies.
  - `instrumentation-client.ts`: en el navegador, `Sentry.init(opcionesSentry(...))` con `NEXT_PUBLIC_SENTRY_DSN`,
    `NEXT_PUBLIC_SENTRY_AMBIENTE`, `NEXT_PUBLIC_SENTRY_VERSION`, `origen: "pantalla"` y `rutaActual` = `location.pathname`.
    No hace nada si las opciones son `null`.
  - `lib/errores-cliente.ts`: `reportarErrorPantalla(error, pathname)`.
    - Si no hay DSN público o `NODE_ENV` no es `production`, no hace nada.
    - Si no, llama a `Sentry.captureException(error, { tags: { origen: "pantalla", ruta: rutaComoPatron(pathname) } })`.
    - Nunca lanza.
  - `next.config.ts`:
    - `env` expone al navegador `NEXT_PUBLIC_SENTRY_DSN` (= `SENTRY_DSN`), `NEXT_PUBLIC_SENTRY_AMBIENTE`
      (= `RAILWAY_ENVIRONMENT_NAME`) y `NEXT_PUBLIC_SENTRY_VERSION` (= `RAILWAY_GIT_COMMIT_SHA`). Cada una vale `""` si falta.
    - `headers()` pasa `conexiones: [origenSentry(SENTRY_DSN)]` solo si no es `null`.
  - `lib/capabase.ts`: `defineCapabase({ …, reportarError })`, con el de `lib/errores.ts`.
  - `app/global-error.tsx`: `<html lang="es">` con los estilos del tema (`./globals.css`) y el componente común
    `ErrorGlobal`. Le pasa `reset` y `avisar = (e) => reportarErrorPantalla(e, window.location.pathname)`.
- Capa común, `capa_estructura_sass/src/rutas/error-global.tsx`: `ErrorGlobal({ error, reset, avisar })`, de cliente.
  - Al montarse llama una vez a `avisar(error)`, sin dejar que un fallo suyo rompa la pantalla.
  - Muestra «Algo no salió bien. Inténtalo de nuevo.» y el botón «Reintentar», que llama a `reset`.
  - Usa la primitiva `Button` de `src/ui/` y los colores del tema.
- `docs/brain/despliegue.md`, tabla «Variables por servicio»: una fila `SENTRY_DSN` con esta información:
  - sin la variable solo queda el log;
  - va en Doppler en `dev` y en `prd`;
  - el ambiente se distingue por su nombre (**Respuesta RF-48 · P1**).

**NO**
- La CSP base y su `securityHeaders({ production })` (→ #64 RF-46, bloque 1 · Spec §1.11). Aquí solo se agrega el parámetro
  opcional `conexiones`. No cambia ninguna directiva que RF-46 ya fija ni sus pruebas.
- La tarea `respaldo` y su aviso de 48 horas (→ #64 RF-49, bloque 6 · Spec §1.11). Esta spec solo avisa a Sentry lo que
  `Tareas` ya marca `error`.
- Cambiar `factory.config.json` (ni `errores.ambientes` ni nada más) (**Respuesta RF-48 · P1**: «no se toca en esta tanda»).
- Reportar otros errores (S4), porque no son 500 de la API ni tareas en `error`:
  - los que una tarea atrapa por empresa y después sigue (`tareas/cuota.ts:57`, `tareas/prueba.ts:27`);
  - la vuelta de pago fallida (`handler.ts:201`, responde 303);
  - otros `console.error` del motor.
- Subir source maps, `withSentryConfig`, `SENTRY_AUTH_TOKEN`, trazas de rendimiento, repeticiones de sesión o el «túnel» de
  Sentry. Ninguna ruta nueva en el handler ni en `app/api/**`.
- El nicho genérico, que no se despliega (ADR-048 y skill `stack-app` «Lo propio de este proyecto»): ni su `package.json`
  ni sus `instrumentation*.ts` (S6).
- Cambiar `middleware.ts`, `railway.json`, el `package.json` raíz o los de `capabase_core` y `capa_estructura_sass` (el
  núcleo no depende del SDK). Agregar otra dependencia que no sea `@sentry/nextjs`.
- Cambiar el texto o el código del 500 de la API, los textos del log actual o el resumen de `POST plataforma/tareas`.
- `app/(app)/error.tsx` u otros límites de error por sección.
- Refactorizar `handler.ts`, `tareas.ts` o `capabase.ts` fuera de los puntos nombrados.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/errores.ts` | crear | `POR_CONFIRMAR_SENTRY`, `filtrarEvento`, `rutaComoPatron`, `origenSentry`, `opcionesSentry`, `avisarError`, tipo `ReportarError` |
| `capabase_core/src/index.ts` | modificar | exporta lo de `util/errores.ts` (entrada segura para el navegador) |
| `capabase_core/src/util/security-headers.ts` | modificar | parámetro opcional `conexiones` → `connect-src 'self' <orígenes>` (lo crea RF-46) |
| `capabase_core/src/engine/capabase.ts` | modificar | `CapabaseConfig.reportarError` y su entrega a la API y a `Tareas` |
| `capabase_core/src/api/handler.ts` | modificar | aviso del 500 después del `console.error` |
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
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64` y no se repiten abajo):
- CE1: el diff solo trae archivos de §4 y de la carpeta de la tarea.
- CE2: ninguna línea agregada trae un secreto.
- CE3: `brain:check` sin errores.
- CE4: no aplica, porque no toca plantillas copia de producción.

**Del cambio** (solo lo propio de esta RF). Datos inventados (RO-86):
- DSN de prueba `https://clavepublicaprueba@o0.ingest.sentry.io/0`;
- «Cliente Prueba», `cliente@ejemplo.cl`, `11.111.111-1` y el token `tok-prueba`.

- **C1** · Dado un evento con estos campos:
  - `event_id: "e1"`, `timestamp: 1`, `platform: "node"`, `level: "error"`, `environment: "dev"`, `release: "abc1234"` y
    `message: "Cliente Prueba"`;
  - `request` con `url` `https://app.ejemplo.cl/api/jobs/job_x1?token=tok-prueba`, `data` `{"nombre":"Cliente Prueba"}`,
    `cookies` `{ cb_session_juridico: "tok-prueba" }`, `headers` `{ cookie: "cb_session_juridico=tok-prueba", authorization:
    "Bearer tok-prueba" }` y `query_string` `token=tok-prueba`;
  - `user` `{ email: "cliente@ejemplo.cl", ip_address: "10.0.0.1" }`, `breadcrumbs` `[{ message: "cliente@ejemplo.cl" }]`,
    `extra` `{ rut: "11.111.111-1" }` y `contexts` `{ response: { data: "Cliente Prueba" } }`;
  - `tags` `{ origen: "api", metodo: "GET", ruta: "jobs/:id", correo: "cliente@ejemplo.cl" }`;
  - una excepción `{ type: "TypeError", value: "falló para cliente@ejemplo.cl 11.111.111-1 Cliente Prueba", stacktrace:
    { frames: [{ filename: "app.js", function: "f", lineno: 3, colno: 7, in_app: true, vars: { nombre: "Cliente Prueba" },
    context_line: "const x = 1" }] } }`.

  · Cuando se llama `filtrarEvento(evento, { origen: "api" })` · Entonces:
  - `JSON.stringify` del resultado no contiene ninguno de `Cliente Prueba`, `cliente@ejemplo.cl`, `11.111.111-1`,
    `tok-prueba`, `cb_session_juridico`, `10.0.0.1`, `job_x1` ni `const x = 1`;
  - cada clave de primer nivel del resultado está en `POR_CONFIRMAR_SENTRY.camposEvento`;
  - `tags` es exactamente `{ origen: "api", metodo: "GET", ruta: "jobs/:id" }`;
  - `environment` es `"dev"` y `release` es `"abc1234"`;
  - `exception.values` es exactamente `[{ type: "TypeError", stacktrace: { frames: [{ filename: "app.js", function: "f",
    lineno: 3, colno: 7, in_app: true }] } }]`.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C1 · el filtro deja salir solo la lista blanca»
- **C2** · Dado `POR_CONFIRMAR_SENTRY` importado de `@capabase/core` · Cuando el test lo lee · Entonces:
  - `camposEvento` es exactamente `["event_id", "timestamp", "platform", "level", "environment", "release", "sdk", "tags",
    "exception"]`, en ese orden;
  - `etiquetas` es exactamente `["origen", "metodo", "ruta"]`;
  - `filtrarEvento({ tags: {} }, { origen: "pantalla", ruta: "/operaciones/[id]" })` devuelve `tags` igual a
    `{ origen: "pantalla", ruta: "/operaciones/[id]" }`;
  - con `tags: { origen: "api", ruta: "plans" }` en el evento, devuelve esos dos valores del evento.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C2 · tabla por confirmar y etiquetas por omisión»
- **C3** · Dado `rutaComoPatron` · Cuando se llama con `/operaciones/m4k2a9f3c1d2e3f4/revision?tab=1#x`,
  `/acceso/invitacion/AbC-xyz_123`, `/configuracion/seguridad`, `/plataforma/empresas/org_1a2b` y `/` · Entonces devuelve,
  en ese orden, `/operaciones/[id]/revision`, `/acceso/invitacion/[id]`, `/configuracion/seguridad`,
  `/plataforma/empresas/[id]` y `/`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C3 · la ruta de una pantalla sale como patrón»
- **C4** · Dado `origenSentry` · Cuando se llama con `https://clavepublicaprueba@o0.ingest.sentry.io/0`, con `undefined`, con
  `""`, con `"no-es-url"` y con `http://clave@o0.ingest.sentry.io/0` · Entonces el primero devuelve
  `https://o0.ingest.sentry.io` (sin `clavepublicaprueba`) y los otros cuatro devuelven `null`
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C4 · origen del DSN sin la clave»
- **C5** · Dado `opcionesSentry` · Cuando se llama con estos cuatro argumentos:
  - `{ dsn: undefined, nodeEnv: "production", origen: "api" }`;
  - `{ dsn: "", nodeEnv: "production", origen: "api" }`;
  - el DSN de prueba con `nodeEnv: "development"`;
  - el DSN de prueba con `nodeEnv: "test"`.

  · Entonces devuelve `null` las cuatro veces
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C5 · apagado sin DSN y fuera de producción»
- **C6** · Dado `opcionesSentry({ dsn: <DSN de prueba>, nodeEnv: "production", ambiente: "dev", version: "abc1234", origen:
  "pantalla", rutaActual: () => "/operaciones/abc123" })` · Cuando el test lee el objeto · Entonces:
  - `dsn` es el DSN de prueba, `environment` es `"dev"`, `release` es `"abc1234"` y `sendDefaultPii` es `false`;
  - no tiene las claves `tracesSampleRate`, `tracesSampler`, `replaysSessionSampleRate` ni `replaysOnErrorSampleRate`;
  - `beforeBreadcrumb({ category: "console", message: "cliente@ejemplo.cl" })` devuelve `null`;
  - `beforeSend(e)`, con el evento de C1 sin `tags`, devuelve un evento cuyo `tags` es
    `{ origen: "pantalla", ruta: "/operaciones/[id]" }`;
  - sin `ambiente` ni `version`, `environment` es `"production"` y no hay clave `release`.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C6 · opciones con ambiente, versión y filtro»
- **C7** · Dado `avisarError` · Cuando se llama con tres valores de `reportar`:
  - `undefined`;
  - uno que lanza `Error("sentry caído")` de forma síncrona;
  - uno que devuelve `Promise.reject(new Error("sentry caído"))`.

  · Entonces ninguna de las tres llamadas lanza y, tras esperar un ciclo de eventos, no hubo ningún `unhandledRejection`
  (oyente de `process` en el test)
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C7 · un aviso que falla no se propaga»
- **C8** · Dado un `Capabase` con `MemoryStore`, `reportarError` = `vi.fn()` y `console.error` espiado. Ya terminado el
  arranque, su almacén lanza `Error("falla de prueba cliente@ejemplo.cl")` al leer la colección `planes` · Cuando se llama
  `GET /api/plans` · Entonces:
  - la respuesta es 500 con el cuerpo exacto `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`;
  - `console.error` recibió `"[capabase] error inesperado:"` y ese error;
  - `reportarError` se llamó una vez, con ese mismo error y `{ origen: "api", metodo: "GET", ruta: "plans" }`;
  - el `invocationCallOrder` de esa llamada a `console.error` es menor que el de `reportarError`.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C8 · un 500 de la API se avisa después del log»
- **C9** · Dado el motor de C8, con el almacén que lanza al leer la colección `tokens` · Cuando se llama
  `GET /api/auth/invitation/tok-prueba` · Entonces:
  - la respuesta es 500;
  - `reportarError` recibió `{ origen: "api", metodo: "GET", ruta: "auth/invitation/:token" }`;
  - `JSON.stringify` de su segundo argumento no contiene `tok-prueba`.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C9 · la ruta va como patrón, sin el token»
- **C10** · Dado el motor de C8 sin fallas en el almacén y la cuenta de demostración · Cuando se llama `POST /api/auth/login`
  con una contraseña errada · Entonces la respuesta es 401 y `reportarError` no se llamó
  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C10 · un error esperado no se avisa»
- **C11** · Dado el escenario de C8 tres veces:
  - con un `reportarError` que lanza `Error("sentry caído")`;
  - con uno que devuelve una promesa rechazada;
  - sin `reportarError` en la configuración.

  · Cuando se llama `GET /api/plans` · Entonces:
  - las tres respuestas son 500 con el mismo cuerpo exacto de C8;
  - `console.error` recibió `"[capabase] error inesperado:"` en las tres;
  - no hubo `unhandledRejection`.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C11 · sin variable o con Sentry caído la respuesta no cambia»
- **C12** · Dado `new Tareas({ store: new MemoryStore(), cuerpos, reportarError: vi.fn() })`, con el cuerpo `cuota` que
  lanza `Error("falla de prueba")` y los demás que resuelven · Cuando se llama `correr(new Date("2026-11-20T15:10:00Z"))` ·
  Entonces:
  - la entrada `cuota` del resumen es `{ tarea: "cuota", frecuencia: "diaria", estado: "error" }`;
  - todas las demás entradas están `corrida`;
  - `console.error` recibió `"[capabase] tarea cuota falló: falla de prueba"`;
  - `reportarError` se llamó una vez, con ese error y `{ origen: "tarea", ruta: "tarea cuota" }`;
  - repetido con un `reportarError` que lanza, el resumen es idéntico.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C12 · una tarea en error se avisa y el resumen no cambia»
- **C13** · Dado un `Capabase` con `reportarError` = `vi.fn()` y un `CAPABASE_CRON_SECRET` de prueba (`vi.stubEnv`). Su
  almacén, después del arranque, lanza al leer la colección `tareas_corridas` · Cuando se llama
  `POST /api/plataforma/tareas` con `Authorization: Bearer <secreto de prueba>` · Entonces:
  - la respuesta es 200;
  - la entrada `purga` del resumen tiene `estado: "error"`;
  - `reportarError` recibió una llamada con `{ origen: "tarea", ruta: "tarea purga" }`. Esto prueba que el motor entrega
    `reportarError` a `Tareas`.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C13 · el motor conecta el aviso de las tareas»
- **C14** · Dado `securityHeaders` de `@capabase/core` · Cuando se llama con estos tres argumentos:
  1. `{ production: true, conexiones: ["https://o0.ingest.sentry.io"] }`;
  2. `{ production: true, conexiones: [] }`;
  3. `{ production: true }`.

  · Entonces:
  - en la primera, la `Content-Security-Policy` trae la directiva `connect-src` con exactamente las fuentes `'self'` y
    `https://o0.ingest.sentry.io`, y sus demás directivas son iguales a las de la tercera;
  - la segunda es igual (`toEqual`) a la tercera.

  · **Verifica:** `capabase_core/test/registro-errores.test.ts` › «C14 · la CSP abre solo el origen de Sentry»
- **C15** · Dado `vi.mock("@sentry/nextjs")`, `NODE_ENV=production` y `SENTRY_DSN` = DSN de prueba (con `vi.stubEnv` y
  `vi.resetModules()`) · Cuando se llama `reportarError(err, { origen: "api", metodo: "GET", ruta: "plans" })` de
  `lib/errores.ts` · Entonces:
  - `Sentry.captureException` se llamó una vez con `(err, { tags: { origen: "api", metodo: "GET", ruta: "plans" } })`;
  - sin `SENTRY_DSN`, no se llamó;
  - con un `captureException` que lanza, `reportarError` no lanza.

  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C15 · ayudante de servidor apagado sin DSN»
- **C16** · Dado el mock de C15, `NODE_ENV=production`, `NEXT_RUNTIME=nodejs` y `RAILWAY_GIT_COMMIT_SHA=abc1234` · Cuando se
  llama `register()` de `instrumentation.ts` tres veces, con `vi.resetModules()` y `Sentry.init` limpio entre ellas:
  - (a) `SENTRY_DSN` = DSN de prueba y `RAILWAY_ENVIRONMENT_NAME=dev`;
  - (b) `SENTRY_DSN` = DSN de prueba y `RAILWAY_ENVIRONMENT_NAME=production`;
  - (c) sin `SENTRY_DSN`.

  · Entonces:
  - en (a), `Sentry.init` se llamó una vez con un objeto con `dsn` igual al de prueba, `environment: "dev"`,
    `release: "abc1234"` y `sendDefaultPii: false`;
  - en (b), se llamó una vez con el mismo `dsn` y `environment: "production"`. Los dos ambientes envían y se distinguen por
    el nombre;
  - en (c), no se llamó;
  - además, con DSN, `onRequestError(new Error("x"), { path: "/operaciones/abc123", method: "GET", headers: { cookie:
    "cb_session_juridico=tok-prueba" } }, { routerKind: "App Router", routePath: "/operaciones/[id]", routeType: "render" })`
    deja `captureException` llamado una vez con `tags` `{ origen: "pantalla", metodo: "GET", ruta: "/operaciones/[id]" }`;
  - `JSON.stringify` del segundo argumento de esa llamada no contiene `tok-prueba` ni `abc123`.

  · **Respuesta:** issue.md §Respuestas RF-48 · P1
  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C16 · arranque de servidor en dev y production y errores de render»
- **C17** · Dado el mock de C15 y `NODE_ENV=production` · Cuando:
  - se importa `instrumentation-client.ts` con `NEXT_PUBLIC_SENTRY_DSN` = DSN de prueba y
    `NEXT_PUBLIC_SENTRY_AMBIENTE=dev`;
  - en otra importación (`vi.resetModules()`), se importa sin `NEXT_PUBLIC_SENTRY_DSN`;
  - se llama `reportarErrorPantalla(err, "/operaciones/abc123/revision")` de `lib/errores-cliente.ts`, con y sin
    `NEXT_PUBLIC_SENTRY_DSN`.

  · Entonces:
  - en la primera importación, `Sentry.init` se llamó una vez, con `dsn` igual al de prueba y `environment: "dev"`;
  - en la segunda importación, no se llamó;
  - `captureException` se llamó una sola vez, con
    `(err, { tags: { origen: "pantalla", ruta: "/operaciones/[id]/revision" } })`, en la llamada con la variable.

  · **Respuesta:** issue.md §Respuestas RF-48 · P1
  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C17 · navegador apagado sin DSN, con ambiente y ruta como patrón»
- **C18** · Dado `NODE_ENV=production`, `SENTRY_DSN` = DSN de prueba, `RAILWAY_ENVIRONMENT_NAME=dev` y
  `RAILWAY_GIT_COMMIT_SHA=abc1234` · Cuando se importa `next.config.ts` y se llama `nextConfig.headers()` · Entonces:
  - `nextConfig.env` es igual a `{ NEXT_PUBLIC_SENTRY_DSN: <DSN de prueba>, NEXT_PUBLIC_SENTRY_AMBIENTE: "dev",
    NEXT_PUBLIC_SENTRY_VERSION: "abc1234" }`;
  - la `Content-Security-Policy` de la fuente `/:path*` trae `connect-src` con `https://o0.ingest.sentry.io`;
  - sin `SENTRY_DSN` ni las otras dos variables, las tres claves de `env` valen `""` y la CSP es igual a la de
    `securityHeaders({ production: true })`;
  - en el texto de `lib/capabase.ts`: importa `reportarError` desde `./errores` y lo pasa a `defineCapabase`;
  - en el texto de `app/global-error.tsx`: empieza con `"use client"`, importa `./globals.css`, importa el default de
    `@capabase/estructura/rutas/error-global` y nombra `reportarErrorPantalla`.

  · **Verifica:** `capausuario_nicho_juridico/errores.test.ts` › «C18 · configuración y montaje en el nicho». El nicho no tiene
  jsdom ni testing-library: el montaje de la pantalla se prueba en C19 y aquí se mira el texto del archivo, como en
  `capausuario_nicho_juridico/montaje.test.ts`.
- **C19** · Dado `ErrorGlobal` con `error = new Error("detalle-tecnico-prueba")`, `reset = vi.fn()` y `avisar = vi.fn()`
  (jsdom) · Cuando se monta y luego se hace clic en el botón «Reintentar» (`getByRole("button", { name: "Reintentar" })`) ·
  Entonces:
  - la pantalla muestra «Algo no salió bien. Inténtalo de nuevo.»;
  - `avisar` se llamó una vez, con ese error;
  - `reset` se llamó una vez;
  - `document.body.textContent` no contiene `detalle-tecnico-prueba`;
  - montado con un `avisar` que lanza `Error("sentry caído")`, la pantalla muestra igual ese texto y el botón.

  · **Verifica:** `capa_estructura_sass/src/rutas/error-global.test.tsx` › «C19 · pantalla de error global y su aviso»
- **C20** · Dado el cambio completo · Cuando se corre `git diff origin/dev...HEAD -U0 -- 'package.json' '*/package.json' ':(exclude).fabrica'`
  · Entonces:
  - la única línea de dependencia agregada es `"@sentry/nextjs": "<versión>"`, dentro de `"dependencies"` de
    `capausuario_nicho_juridico/package.json` (issue #64 «Notas»: única dependencia nueva permitida);
  - no hay líneas quitadas.

  · **Verifica:** ese comando; salida esperada: una sola línea `+` de dependencia, la de `@sentry/nextjs`
- **C21** · Dado el cambio completo · Cuando se corre `Grep "SENTRY_DSN" docs/brain/despliegue.md` · Entonces sale una sola
  línea de la tabla «Variables por servicio». Esa línea:
  - empieza con `` | `SENTRY_DSN` ``;
  - dice que sin ella solo queda el log;
  - nombra `dev` y `prd`;
  - nombra `RAILWAY_ENVIRONMENT_NAME` como lo que separa los ambientes.

  · **Respuesta:** issue.md §Respuestas RF-48 · P1
  · **Verifica:** ese Grep (es un documento: no hay test de vitest)
- **C22** · Dado el cambio completo · Cuando se corren `pnpm typecheck` y `pnpm build` en la raíz · Entonces ambos terminan
  con código 0. Eso prueba que `@sentry/nextjs`, `instrumentation*.ts` y `global-error.tsx` compilan con Next 15.5
  · **Verifica:** pasos `typecheck` y `build` del gate; salida esperada: código 0
- **C23** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/estructura test` y `pnpm --filter capausuario_nicho_juridico test` · Entonces:
  - los tres terminan con código 0, incluidas las pruebas de RF-28 y de RF-46;
  - las pruebas viejas del núcleo no cambian (RO-99).

  · **Verifica:** los tres comandos (código 0) y `git diff --name-only origin/dev...HEAD -- 'capabase_core/test/api.test.ts' 'capabase_core/test/topes-cuerpo.test.ts' ':(exclude).fabrica'`; salida esperada: vacía
- **C24** · Dado el cambio completo · Cuando se corre `git diff --name-only origin/dev...HEAD -- 'factory.config.json' ':(exclude).fabrica'`
  · Entonces no imprime nada: `errores.ambientes` sigue como está
  · **Respuesta:** issue.md §Respuestas RF-48 · P1
  · **Verifica:** ese comando; salida esperada: vacía

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Nunca auto-merge. Lo suben a alto:
  - `capabase_core/src/api/handler.ts` y `src/engine/capabase.ts` (skill `reglas-proyecto`: `src/api/**` y `src/engine/**`
    son riesgo alto);
  - `capausuario_nicho_juridico/package.json` y `pnpm-lock.yaml`, por la dependencia nueva;
  - `next.config.ts`, que es configuración del framework.

  `instrumentation*.ts` es riesgo medio por `factory.config.json` (`riesgo.reglas_proyecto`, ficha sentry). No hay escrituras
  en la base ni en el orquestador.
- **Riesgo de datos (irreversible):** un evento enviado a Sentry no se puede retirar. Por eso el filtro es una **lista
  blanca** (C1, C2) y no una lista de lo que se quita. Cualquier campo nuevo que mande el SDK queda fuera hasta que se agregue
  a `POR_CONFIRMAR_SENTRY`. Subiría el riesgo enviar el mensaje del error, usar `sendDefaultPii: true` o activar trazas o
  repeticiones. Con la Respuesta RF-48 · P1, `dev` también envía. Dev es público y usa la cuenta de demostración (skill
  `stack-app` «Lo propio de este proyecto»), así que sus eventos pasan por el mismo filtro.
- **Riesgo de funcionamiento:**
  - El envío desde el navegador necesita `connect-src` con el origen de ingesta del DSN (C14, C18). Si el DSN real usa otro
    host (p. ej. `oNNN.ingest.us.sentry.io`), `origenSentry` lo toma del propio DSN.
  - `NEXT_PUBLIC_SENTRY_*` y la CSP se fijan al construir. Cambiar `SENTRY_DSN` exige un despliegue nuevo (Doppler
    redespliega el servicio en cada cambio: `docs/brain/despliegue.md`, «Doppler y Railway»).
  - El recolector de la fábrica lee solo los ambientes de `factory.config.json` → `errores.ambientes` (`qa` y `production`).
    Los errores de `dev` llegan a Sentry, pero el recolector no abre pedidos por ellos. Así lo deja la Respuesta RF-48 · P1,
    que no toca ese archivo (C24).
- **Por confirmar con la cuenta real** (plan de cierre §5 B y C.3; issue #64 «Notas»). Queda en la tabla
  `POR_CONFIRMAR_SENTRY`:
  - que llega y se agrupa un evento con solo `POR_CONFIRMAR_SENTRY.camposEvento`;
  - el host de ingesta del DSN real;
  - que el panel muestra `environment` (`dev` y `production`, separados) y `release`.
- **S1** · No se envía el mensaje del error (`value`), solo su tipo y la pila. Es la única forma de garantizar que no viaje
  un nombre, porque ninguna expresión regular los reconoce. El mensaje completo sigue en `console.error` (el log de Railway).
  Fuente: RF-48 («nunca … nombres») y skill `stack-app` §Sentry («nunca el mensaje», «el log del hosting sigue siendo la
  primera pista»).
- **S2** · Los dos ambientes de Railway envían, y el nombre del ambiente los separa: `environment` = `RAILWAY_ENVIRONMENT_NAME`
  (`dev` o `production`). Fuente: **Respuesta RF-48 · P1**, aplicada en C16, C17 y C21.
  - «Desarrollo no manda nada» (skill `stack-app` §Sentry) se lee como `NODE_ENV` distinto de `production` (`next dev`,
    vitest). Los dos ambientes de Railway corren `next start`.
  - Si falta `RAILWAY_ENVIRONMENT_NAME`, el ambiente es `production`, el valor por omisión del SDK (C6). La Respuesta no
    cambia este punto.
- **S3** · La skill nombra `NEXT_PUBLIC_SENTRY_DSN` para el navegador y la Spec nombra `SENTRY_DSN`. No chocan:
  `next.config.ts` copia la segunda en la primera al construir, así queda una sola variable que mantener. Fuente: RF-48 y
  skill `stack-app` §Sentry.
- **S4** · «Los de las tareas programadas» son las tareas que `Tareas` deja en `error`: el candado que no se toma o el
  cuerpo que lanza. Los errores que una tarea atrapa por empresa y después sigue no dejan la tarea en error. Fuente: RF-28 y
  `tareas.ts:13-14`.
- **S5** · «Los de las pantallas» son tres clases de errores:
  - los errores sin manejar en el navegador (los toma el SDK al iniciar);
  - los errores de render que llegan a `app/global-error.tsx`;
  - los errores de render en el servidor (`onRequestError`).

  La pantalla de error global usa el mensaje canónico de `reglas-proyecto` y el botón «Reintentar». Es el mismo rótulo que ya
  usa la capa común (`capa_estructura_sass/src/comun/estados-lista.tsx:47`). Hoy Next muestra ahí su texto técnico en
  inglés.
- **S6** · El nicho genérico queda sin Sentry: no se despliega (ADR-048) y la única dependencia nueva va donde corre. Un
  nicho nuevo creado desde el genérico la agrega al desplegarse. Fuente: skill `stack-app` «Lo propio de este proyecto».
- **S7** · La ruta de la API es `ruta.patron` de `rutas.ts` (`jobs/:id`). Es la notación del núcleo, equivalente a `[id]` de
  la skill, y nunca lleva el id real. Sin ruta resuelta, la ruta es `desconocida`.
- **S8** · El núcleo no depende del SDK. Recibe `reportarError` por configuración y guarda la lógica común pura (filtro,
  patrón y opciones). El SDK lo pone el nicho que se despliega. Fuente: skill `reglas-proyecto` §Estructura y
  `capabase_core/src/api/handler.ts:1-8` (la API usa Request/Response estándar y se puede montar fuera de Next).

## 7. Preguntas abiertas
No hay. La única pregunta (P1, si `dev` envía) la contestó `issue.md` §Respuestas RF-48 · P1 y quedó aplicada en S2, C16,
C17, C21 y C24.
- Choque revisado, no bloquea. La skill `stack-app` §Sentry dice «Solo se reportan los ambientes que el proyecto liste».
  `factory.config.json` → `errores.ambientes` lista `qa` y `production`, sin `dev`. Pero la sección «Lo propio de este
  proyecto» de esa misma skill (que prevalece) lista `dev` y `production` como los ambientes del proyecto, y
  `errores.ambientes` es lo que lee el recolector. Por eso la Respuesta no choca con la skill: la app envía desde los dos y el
  recolector sigue leyendo lo suyo. Si `<responsable>` quiere que el recolector lea `dev`, es otro pedido.

## 8. Fuera de la Spec
- Subir source maps y `SENTRY_AUTH_TOKEN` (pila legible en el panel): la Spec no lo pide y el issue no lo nombra.
- Sentry en el nicho genérico (S6).
- Que el recolector de la fábrica lea los errores de `dev` (`factory.config.json` → `errores.ambientes`): la Respuesta
  RF-48 · P1 lo deja fuera de esta tanda.

---

<!-- 01-spec-RF-49.md -->
# Spec · tarea 64 · RF-49 · Respaldo diario (bloque 6 «errores y respaldo»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, `· solo RF-49`, bloque 6 de 7)
- **Vuelta de respuestas:** reescrita con `issue.md` §Respuestas RF-49 · P1, P2 y P3 (las tres aceptan lo que la spec
  suponía: textos de S7, semanas de S2 y aviso de S1). Numeración de criterios y de S3–S6 sin cambios: INT-1 los cita.

## 1. Objetivo
Una tarea diaria `respaldo` guarda todas las colecciones de la base, comprimidas, en `respaldos/` del almacenamiento de
archivos y aplica la retención (14 diarios y 8 semanales). Los operadores ven en el resumen de la consola la fecha y el
tamaño del último respaldo, con un aviso si pasan 48 horas sin uno, y reciben ese aviso por correo; un comando restaura un
respaldo solo sobre una base vacía. Hoy no existe ningún respaldo propio del servicio.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-49** (fila 163, leída por el mapa: `| RF-49 |` «Def.» 163 (§1.11); sin ⚠). Fuente de todo el SÍ.
- Spec §1.11, párrafo inicial (153-155): lo que depende de una cuenta externa se prueba con respuestas simuladas.
- Spec §1.7 · RF-28 (fila 92: tareas con candado en `tareas_corridas`, las diarias corren al arrancar) · RF-25 / RF-29 /
  RF-30 (avisos, catálogo y textos; destinatario `operadores` como `operador_pago_manual`, fila 115) · RF-15 / RF-41
  (resumen de la consola `GET plataforma/summary`, fila 136).
- **Respuestas:** `issue.md` §Respuestas (líneas 46-48):
  - RF-49 · P1: «se aceptan los textos de S7» → C9, C13, C14, C15, C17, C18.
  - RF-49 · P2: «se acepta S2: las 8 semanas más recientes, que pueden coincidir con los diarios» → C4.
  - RF-49 · P3: «correo a los operadores y aviso en el resumen de la consola (S1); no hace falta en la lista «Avisos»» →
    C6, C7, C18 y la línea del NO sobre «Avisos».
- Plan `capa_estructura_sass/06-plan-cierre-tandas.md` §5.E: «restaurar un respaldo en una base vacía» es un paso del
  responsable en la salida a producción (no de esta tarea).
- Código medido (FA-48, esta vuelta): no hay tarea ni archivo de respaldo (Grep «respald» en `capabase_core/src`: solo un
  comentario de `store/store.ts:3`, `plataforma/operadores.ts` y `client.ts`, ajenos a esta RF; `capabase_core/src/datos/`
  tiene solo `cobros-plataforma.ts` y `para-empresa.ts`).
  - `capabase_core/src/tareas/tareas.ts:22-34`: `NombreTarea` y `TAREAS` con 8 tareas; el motor conecta los cuerpos en
    `capabase_core/src/engine/capabase.ts`; el almacenamiento es `this.storage` (`LocalStorage` o `S3Storage` según
    `server.ts`), con `list()` que entrega `size` y `modifiedAt` (`storage/storage.ts`, `s3-storage.ts`).
  - `capabase_core/src/store/store.ts`: `Store` no sabe listar sus colecciones (Grep `colecciones`: 0); hay tres almacenes
    (`file-store.ts` `FileStore` y `MemoryStore`, `postgres-store.ts` `PostgresStore`, tabla única `capabase_entities` con
    columna `collection`).
  - `capabase_core/test/aislamiento.test.ts`: un `.collection(<variable>)` fuera de `capabase_core/src/datos/` es falla; la
    lectura y escritura de todas las colecciones tiene que vivir en `src/datos/`.
  - Rutas de empresa con ruta de archivo: `GET folder`, `GET jobs/:id/folder`, `POST jobs/:id/folder/import`
    (`api/handler.ts`), todas bajo `orgs/<orgId>/carpeta` y con `joinRel`, que responde 400 «Ruta no permitida» ante `..`.
  - Avisos: `Avisos.emitir` exige `orgId` y `periodo`, y la clave evento+empresa+destinatario+período evita repetir
    (`avisos/avisos.ts`); los eventos de operadores, `avisos/catalogo.ts` y `avisos/textos.ts`; enlace
    `enlaceApp("/plataforma")` (`cobro/contratar.ts`).
  - Consola: `plataforma/consola.ts` (`resumen`), tipo `ResumenPlataforma` en `types.ts`, pantalla
    `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx`; `capa_estructura_sass/src/lib/formato.ts` tiene
    `formatoFechaHora` y no tiene `formatoTamano`.
  - Variables de arranque que el comando repite: `server.ts` (`CAPABASE_DATA_DIR`, `DATABASE_URL`, `STORAGE_S3_BUCKET`);
    `tsx` está en `capausuario_nicho_juridico/package.json`.
- RO-106 (los tres almacenes, mismo contrato: `colecciones()` se prueba en los tres) · RO-118 (no hay ruta nueva) · RO-99
  (pruebas que cuentan tareas, eventos o comparan el resumen entero, listadas en §4) · RO-86 (datos inventados).
- ADR-002 (todo en el núcleo; el nicho no cambia) · ADR-010 (nada destructivo sin una persona: la restauración la corre
  una persona) · `capabase_core/docs/PRIVACIDAD.md` §8 («El anexo debe fijar el plazo en que esos respaldos vencen»).
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Única dependencia nueva permitida: el SDK oficial de Sentry» (aquí ninguna). Pedido: sin adjuntos.
- Skills: `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`; §Mensajes; `src/engine/**` riesgo alto) ·
  `stack-app` (primitivas y colores del tema; 375 px).
- Specs hermanas: `01-spec-RF-48.md` (mismo bloque) deja a esta, en su NO, «La tarea `respaldo` y su aviso de 48 horas
  (→ #64 RF-49, bloque 6 · Spec §1.11)»: está en el SÍ de abajo. RF-48 tiene en su SÍ el aviso a Sentry de toda tarea que
  `Tareas` deja en `error` (`{ origen: "tarea", ruta: "tarea <nombre>" }`), también `respaldo`. `01-spec-INT-1.md` cita
  RF-49 · C1, C6, C9, C10 y S3 (C8, C18, C20 de INT-1). Grep `→ #64` en las demás specs: nada más para RF-49.

## 3. Alcance
**SÍ**
- Tarea `respaldo` (diaria) agregada a `TAREAS` de RF-28, después de `limpieza`: corre con su candado
  `respaldo:<AAAA-MM-DD>`, al arrancar con las diarias y en la revisión de cada hora (RF-49 «diaria, RF-28»).
- El cuerpo guarda **todas** las colecciones con registros en un solo archivo `respaldos/respaldo-<AAAA-MM-DD>.json.gz`
  del almacenamiento de archivos del motor (`AAAA-MM-DD` = día de America/Santiago de `ahora`): JSON
  `{ "version": 1, "creado": <ISO>, "colecciones": { "<nombre>": [registros…] } }` comprimido con gzip de `node:zlib`
  (sin dependencia nueva). Un segundo respaldo del mismo día reemplaza el archivo.
- `Store` suma `colecciones(): Promise<string[]>` (nombres con al menos un registro) en `MemoryStore`, `FileStore` y
  `PostgresStore`, con la misma respuesta en los tres (RO-106). Leer y escribir todas las colecciones vive en
  `capabase_core/src/datos/` (aislamiento).
- Retención tras cada respaldo: entre los archivos `respaldos/respaldo-AAAA-MM-DD.json.gz` se conservan los 14 más
  recientes y el más reciente de cada una de las 8 semanas (lunes a domingo, por la fecha del nombre) más recientes que
  tienen respaldo, que pueden coincidir con los 14 diarios (Respuesta RF-49 · P2); los demás de ese patrón se borran.
  Otro archivo de `respaldos/` no se toca.
- Detalle de la tarea en el resumen de `POST plataforma/tareas`: `{ archivo, bytes, borrados }`.
- Ninguna ruta de empresa entrega un respaldo: no hay ruta nueva y las rutas de carpeta siguen rechazando `..` con 400.
- Consola: `GET plataforma/summary` suma `respaldo: { ultimo: { archivo, fecha, bytes } | null, atrasado }` (`ultimo` =
  el de fecha de nombre más reciente; `fecha` = su `modifiedAt` del almacenamiento; `atrasado` = sin respaldo o
  `ahora − fecha` > 48 h). La pantalla Resumen muestra «Último respaldo» con fecha y hora, tamaño, y el aviso «Pasaron
  más de 48 horas sin un respaldo.» cuando `atrasado` (Respuestas RF-49 · P1 y P3).
- Aviso por correo a los operadores (Respuesta RF-49 · P3): si al terminar el cuerpo de `respaldo` (salga bien o mal) el
  estado es `atrasado`, se emite el evento nuevo `operador_respaldo_atrasado` (destinatarios `operadores`, solo correo, no
  apagable) una vez por día de Santiago; si el respaldo falló, la tarea sigue quedando `error` (y se reintenta en la hora
  siguiente, RF-28).
- Comando de restauración (`capabase_core/src/tareas/restaurar-respaldo.ts`): toma el nombre del archivo, arma la base y
  el almacenamiento con las mismas variables que `server.ts` (sin arrancar el motor), se niega si `colecciones()` no está
  vacío y, si está vacía, inserta cada registro del respaldo en su colección. Se corre con
  `pnpm --filter capausuario_nicho_juridico exec tsx ../capabase_core/src/tareas/restaurar-respaldo.ts <archivo>`,
  escrito en `capabase_core/README.md`.
- `capabase_core/docs/PRIVACIDAD.md`: §4 suma la fila «Respaldos de la base» (hasta 14 días los diarios y 8 semanas los
  semanales) y §8 deja de pedir que el anexo fije ese plazo para los respaldos del servicio.
- `capa_estructura_sass/01-diseno-construccion.md`: fila `respaldo` en la tabla de tareas (junto a `limpieza`).

**NO**
- Enviar a Sentry el error de la tarea `respaldo` (→ #64 RF-48, bloque 6 · Spec §1.11 RF-48: «los de las tareas
  programadas»; `01-spec-RF-48.md` lo tiene en su SÍ). Aquí solo `console.error`, como hoy en `tareas.ts`.
- Respaldar los archivos del almacenamiento (documentos, carpetas, facturas): RF-49 dice «todas las colecciones».
- Cifrar el respaldo, mandarlo fuera del almacenamiento del motor o borrarlo desde la consola.
- Una ruta nueva (descargar, listar o restaurar desde la consola o desde una empresa) o una fila nueva en `RUTAS`.
- Una colección nueva para registrar los respaldos: el estado se lee del listado de `respaldos/`.
- Que la restauración corra desde el motor, al arrancar, o sobre una base con datos (ni con una opción de «forzar»).
- Cambiar `package.json`, el lockfile, `railway.json`, `capausuario_nicho_*/` o la configuración del despliegue.
- Mostrar el aviso de respaldo en la lista «Avisos» de la consola (Respuesta RF-49 · P3: «no hace falta») o reintentarlo
  en la tarea horaria `avisos` (S4).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/tareas/respaldo.ts` | crear | cuerpo `respaldar`, retención, `estadoRespaldo` (último y `atrasado`), aviso del día, `restaurar` |
| `capabase_core/src/tareas/restaurar-respaldo.ts` | crear | comando: `main(argv, env)` con código de salida y textos; arma base y almacenamiento como `server.ts` |
| `capabase_core/src/datos/todas-las-colecciones.ts` | crear | volcar todas las colecciones y cargarlas en una base vacía (único lugar con `.collection(<variable>)`) |
| `capabase_core/src/tareas/tareas.ts` | modificar | `respaldo` en `NombreTarea` y en `TAREAS` (diaria, después de `limpieza`); comentario de la lista |
| `capabase_core/src/store/store.ts` | modificar | `colecciones(): Promise<string[]>` en `Store` |
| `capabase_core/src/store/file-store.ts` | modificar | `colecciones()` en `FileStore` y `MemoryStore` |
| `capabase_core/src/store/postgres-store.ts` | modificar | `colecciones()` con `select distinct collection` |
| `capabase_core/src/engine/capabase.ts` | modificar | cuerpo `respaldo` en `Tareas`; `Consola` recibe el estado del respaldo |
| `capabase_core/src/plataforma/consola.ts` | modificar | `resumen` suma `respaldo` |
| `capabase_core/src/types.ts` | modificar | `ResumenPlataforma.respaldo` y su tipo |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `operador_respaldo_atrasado` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `operador_respaldo_atrasado` (operadores, solo correo, no apagable) |
| `capabase_core/README.md` | modificar | sección «Respaldo y restauración» con el comando |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §4 fila «Respaldos de la base»; §8 línea de respaldos |
| `capa_estructura_sass/01-diseno-construccion.md` | modificar | fila `respaldo` en la tabla de tareas |
| `capabase_core/test/respaldo.test.ts` | crear | C1–C8, C11, C12 |
| `capabase_core/test/restaurar-respaldo.test.ts` | crear | C13–C15 |
| `capabase_core/test/store-colecciones.test.ts` | crear | C16 (tres almacenes) |
| `capabase_core/test/tareas.test.ts` | modificar | lista `LISTA` y conteos de 8 tareas / 7 diarias, mejor derivados de `TAREAS` (RO-99) |
| `capabase_core/test/tareas-hora.test.ts` | modificar | `NOMBRES` y el conteo de tareas, RO-99 |
| `capabase_core/test/planes.test.ts` | modificar | el `Store` de prueba suma `colecciones` (typecheck) |
| `capabase_core/test/consola.test.ts` | modificar | C10; el resumen se compara por campos, RO-99 |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | C9; listas de eventos y de solo correo con `operador_respaldo_atrasado`, RO-99 |
| `capabase_core/test/avisos-textos.test.ts` | modificar | lista de eventos y texto del evento nuevo, RO-99 |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | conteo del catálogo +1, RO-99 |
| `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx` | modificar | fila «Último respaldo» y aviso de atraso |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | `formatoTamano(bytes)` («512 B», «2,4 KB», «1,5 MB») |
| `capa_estructura_sass/src/plataforma/consola.test.tsx` | modificar | C17, C18 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados (RO-86): empresa «Estudio Prueba» con `admin@prueba.test`; operadores
`op1@prueba.test` y `op2@prueba.test` activos y `op3@prueba.test` inactivo; correo doble (nunca red), `MemoryStore` y
`LocalStorage` en un directorio temporal salvo que el criterio diga otra cosa. «Santiago» = America/Santiago (UTC−3 en
diciembre).

- **C1** · Dado `TAREAS` de `capabase_core/src/tareas/tareas.ts` · Cuando se lee · Entonces
  `{ nombre: "respaldo", frecuencia: "diaria" }` aparece una sola vez, después de `limpieza`, y las 8 tareas de RF-28
  siguen en su orden; con `CAPABASE_CRON_SECRET` definido, `POST plataforma/tareas` con su Bearer en
  `2026-12-11T15:00:00Z` responde 200 con una entrada `tarea: "respaldo"`, `estado: "corrida"` y `detalle` con
  `archivo: "respaldo-2026-12-11.json.gz"`, `bytes` > 0 y `borrados` numérico; y `tareas_corridas` tiene el id
  `respaldo:2026-12-11`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C1 · respaldo es una tarea diaria de RF-28»
- **C2** · Dado un motor con «Estudio Prueba», su admin y un trabajo, y reloj en `2026-12-11T15:00:00Z` · Cuando corre la
  tarea `respaldo` · Entonces existe `respaldos/respaldo-2026-12-11.json.gz` en el almacenamiento; `gunzipSync` + `JSON.parse`
  da `version: 1`, `creado` ISO y `colecciones` con una clave por cada nombre de `store.colecciones()`, y
  `colecciones.users` contiene el registro de `admin@prueba.test` igual al de `store.collection("users").get(<id>)`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C2 · el archivo trae todas las colecciones comprimidas»
- **C3** · Dado C2 · Cuando la tarea vuelve a correr el mismo día de Santiago tras borrar su candado · Entonces sigue
  habiendo un solo archivo `respaldo-2026-12-11.json.gz` en `respaldos/` (reemplazado)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C3 · un día, un archivo»
- **C4** · Dado `respaldos/` con un archivo `respaldo-<día>.json.gz` por cada día de `2026-10-01` a `2026-12-10` (71) y
  además `respaldos/notas.txt` · Cuando corre la tarea con reloj `2026-12-11T15:00:00Z` · Entonces en `respaldos/` quedan
  exactamente `notas.txt` y estos 19: `respaldo-2026-10-25`, `-11-01`, `-11-08`, `-11-15`, `-11-22` y del `-11-28` al
  `-12-11` (todos `.json.gz`), y `detalle.borrados` es 53 (los semanales de las semanas del 7, del 30-nov y del 23-nov
  coinciden con diarios: `-12-11`, `-12-06` y `-11-29`)
  · **Respuesta:** issue.md §Respuestas RF-49 · P2 («las 8 semanas más recientes, que pueden coincidir con los diarios»)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C4 · retención de 14 diarios y 8 semanales»
- **C5** · Dado un respaldo guardado en `respaldos/respaldo-2026-12-11.json.gz` y la sesión de `admin@prueba.test` ·
  Cuando llama `GET folder?path=../../../respaldos` y `POST jobs/<su trabajo>/folder/import` con
  `{ "paths": ["../../../respaldos/respaldo-2026-12-11.json.gz"] }` · Entonces las dos responden 400 `{"error":"Ruta no
  permitida"}` y el trabajo no suma archivos; y el texto de `capabase_core/src/api/rutas.ts` no contiene «respald»
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C5 · ninguna ruta de empresa entrega un respaldo» (el texto
  de `rutas.ts`, con `fs.readFile` dentro de la prueba)
- **C6** · Dado `respaldos/respaldo-2026-12-09.json.gz` con fecha de modificación `2026-12-09T03:00:00Z`, un almacenamiento
  cuyo `put` rechaza toda ruta que empieza con `respaldos/` y reloj `2026-12-11T04:00:00Z` (49 h después) · Cuando corre la
  tarea `respaldo` · Entonces su entrada queda `estado: "error"`; el correo doble recibe exactamente 2 correos con asunto
  «Sin respaldo hace más de 48 horas», uno a `op1@prueba.test` y otro a `op2@prueba.test` (ninguno a `op3@prueba.test`), y
  su cuerpo contiene `/plataforma`
  · **Respuesta:** issue.md §Respuestas RF-49 · P3 («correo a los operadores»)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C6 · 48 horas sin respaldo avisa a los operadores»
- **C7** · Dado C6 · Cuando la tarea vuelve a correr a las `2026-12-11T05:00:00Z` (sigue fallando) y otra vez a las
  `2026-12-12T05:00:00Z` · Entonces la de las 05:00 del día 11 no suma correos con ese asunto y la del día 12 suma 2 más
  (uno por operador activo)
  · **Respuesta:** issue.md §Respuestas RF-49 · P3 («correo a los operadores»)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C7 · un aviso por día»
- **C8** · Dado el mismo almacenamiento que falla pero el último respaldo con fecha `2026-12-10T03:00:00Z` (25 h antes) ·
  Cuando corre la tarea a las `2026-12-11T04:00:00Z` · Entonces queda `estado: "error"` y el correo doble no recibe
  ningún correo con asunto «Sin respaldo hace más de 48 horas»; y con almacenamiento sano a la misma hora y el último de
  hace 49 h, la tarea queda `corrida` y tampoco hay ese correo
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C8 · sin atraso no hay aviso»
- **C9** · Dado el catálogo de avisos · Cuando se lee `operador_respaldo_atrasado` · Entonces es `{ destinatarios:
  "operadores", canales: ["correo"], apagable: false, asunto: "Sin respaldo hace más de 48 horas", cuerpo: "{producto}
  lleva más de 48 horas sin un respaldo nuevo. Último respaldo: {fecha}. Revisa la consola: {enlace}." }`
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7») y P3 (solo correo)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «RF-49 · C9 · operador_respaldo_atrasado»
- **C10** · Dado un operador con sesión y un respaldo hecho por la tarea a las `2026-12-11T15:00:00Z` · Cuando llama
  `GET plataforma/summary` · Entonces responde 200 con `respaldo.ultimo.archivo === "respaldo-2026-12-11.json.gz"`,
  `respaldo.ultimo.bytes` igual al `size` de ese archivo en `storage.list("respaldos")`, `respaldo.ultimo.fecha` texto ISO y
  `respaldo.atrasado === false`; tras borrar todo `respaldos/`, la misma llamada trae `respaldo: { ultimo: null, atrasado:
  true }`; los demás campos del resumen siguen iguales
  · **Verifica:** `capabase_core/test/consola.test.ts` › «RF-49 · C10 · el resumen trae el último respaldo»
- **C11** · Dado `respaldos/respaldo-2026-12-09.json.gz` con fecha de modificación `2026-12-09T03:00:00Z` y ningún otro ·
  Cuando se calcula el estado a las `2026-12-11T03:00:01Z` y a las `2026-12-11T02:59:59Z` · Entonces el primero da
  `atrasado: true` y el segundo `atrasado: false`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C11 · el límite de 48 horas»
- **C12** · Dado un respaldo hecho desde un `MemoryStore` A con 1 registro en `orgs`, 2 en `users` y 1 en `jobs`, y un
  `MemoryStore` B vacío · Cuando se llama `restaurar` sobre B con ese archivo · Entonces B tiene en `orgs`, `users` y `jobs`
  los mismos registros que A (`toEqual`, ordenados por id) y el resultado es `{ colecciones: 3, registros: 4 }`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C12 · restaurar sobre una base vacía»
- **C13** · Dado un directorio temporal como `CAPABASE_DATA_DIR`, sin `DATABASE_URL` ni `STORAGE_S3_BUCKET`, con
  `archivos/respaldos/respaldo-2026-12-11.json.gz` (de C12) y `db/` vacío · Cuando se llama
  `main(["respaldo-2026-12-11.json.gz"], env)` de `restaurar-respaldo.ts` · Entonces devuelve código 0, escribe en la salida
  «Restauramos 4 registros de 3 colecciones desde respaldos/respaldo-2026-12-11.json.gz.» y `db/users.json` trae los 2
  registros
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capabase_core/test/restaurar-respaldo.test.ts` › «C13 · el comando restaura en una base vacía»
- **C14** · Dado C13 pero con `db/planes.json` que ya trae 1 registro · Cuando se llama `main` con el mismo archivo ·
  Entonces devuelve código 1, escribe en la salida de error «La base tiene datos: la restauración solo corre sobre una
  base vacía. No se cambió nada.» y `db/` sigue con solo `planes.json`, con su mismo contenido
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capabase_core/test/restaurar-respaldo.test.ts` › «C14 · se niega si la base tiene datos»
- **C15** · Dado C13 · Cuando se llama `main([], env)` y `main(["respaldo-2020-01-01.json.gz"], env)` · Entonces las dos
  devuelven código 1; la primera escribe «Indica el archivo del respaldo, por ejemplo respaldo-2026-12-11.json.gz.» y la
  segunda «No encontramos el respaldo respaldos/respaldo-2020-01-01.json.gz.»; `db/` no cambia; y el texto de
  `capabase_core/README.md` contiene `restaurar-respaldo.ts`
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capabase_core/test/restaurar-respaldo.test.ts` › «C15 · sin archivo o archivo inexistente»
- **C16** · Dado cada almacén (`MemoryStore`, `FileStore` en un directorio temporal y `PostgresStore` sobre PGlite) ·
  Cuando está vacío y cuando se insertan 1 registro en `orgs` y 2 en `users` · Entonces `colecciones()` devuelve `[]` y
  luego, ordenado, `["orgs", "users"]` en los tres; tras borrar el registro de `orgs`, devuelve `["users"]` en los tres
  · **Verifica:** `capabase_core/test/store-colecciones.test.ts` › «C16 · colecciones() igual en los tres almacenes»
- **C17** · Dado Resumen de la consola con `api.plataforma.summary` que resuelve el resumen de C27 (de `consola.test.tsx`)
  más `respaldo: { ultimo: { archivo: "respaldo-2026-12-11.json.gz", fecha: "2026-12-11T15:00:00.000Z", bytes: 1572864 },
  atrasado: false }` · Cuando se dibuja · Entonces se ven «Último respaldo», el texto de
  `formatoFechaHora("2026-12-11T15:00:00.000Z")` y «1,5 MB», y no se ve «Pasaron más de 48 horas sin un respaldo.»; con
  `bytes: 2457` se ve «2,4 KB»; con un resumen sin `respaldo` (el de C27) no se ve «Último respaldo»
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «RF-49 · C17 · último respaldo en el resumen»
- **C18** · Dado Resumen con `respaldo: { ultimo: null, atrasado: true }` · Cuando se dibuja · Entonces se ven «Último
  respaldo», «Sin respaldos» y «Pasaron más de 48 horas sin un respaldo.»; a 375 px la fila no tiene desborde horizontal
  (lo miran el revisor-ui y las fotos del PR)
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 (textos de S7) y P3 («aviso en el resumen de la consola»)
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «RF-49 · C18 · sin respaldos y atrasado»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe y **borra** archivos en `respaldos/` del almacenamiento real (bucket en dev y producción):
  un error en la retención borra respaldos buenos sin vuelta atrás (C4 lo fija con fechas concretas). La restauración
  escribe en la base: solo sobre una vacía (C14) y la corre una persona (ADR-010; plan §5.E). El aviso manda correos
  reales a los operadores si hay proveedor de correo (en pruebas, doble). No hay orquestador.
- **Riesgo de seguridad:** el respaldo trae todo lo de la base (hashes de contraseñas, secretos TOTP cifrados, sesiones):
  queda solo en el almacenamiento privado del motor y ninguna ruta lo entrega (C5). No va cifrado aparte (NO). Los
  secretos cifrados se leen tras restaurar solo con el mismo `SESSION_SECRET`. El comando no imprime variables de entorno.
- **Nivel esperado: alto** — `capabase_core/src/engine/capabase.ts` (`src/engine/**`, alto por la skill `reglas-proyecto`).
  Lo subiría más tocar `package.json` (prohibido en NO) o la configuración del despliegue. En la tanda, el bloque 6 suma
  además lo alto de RF-48 (`package.json`, lockfile, `next.config.ts`).
- **Archivos compartidos con otros bloques de la tanda:** `avisos/catalogo.ts`, `avisos/textos.ts` y sus pruebas (RF-51,
  RF-54 suman eventos), `tareas.ts` y `capabase.ts` (RF-48), `tareas.test.ts` (RF-56). Por eso los conteos de tareas y de
  eventos se derivan de `TAREAS` y del catálogo (RO-99), no se fijan a mano.
- **Volumen:** el respaldo se arma en memoria (una base de pocos clientes, ADR-048); si crece, es otra tarea.
- **Resueltos por las Respuestas** (ya no son supuestos; sus números no se reusan): S1 (aviso por correo a los operadores
  activos y en el resumen de la consola, no en «Avisos»: RF-49 · P3 → C6, C7, C18), S2 (semana lunes a domingo por la
  fecha del nombre; 8 semanas más recientes con respaldo, que pueden coincidir con los diarios: RF-49 · P2 → C4) y S7
  (textos del correo, de la consola y del comando: RF-49 · P1 → C9, C13–C15, C17, C18).
- **S3** · Sin ningún respaldo cuenta como atrasado (consola y aviso) · RF-49 «si pasan 48 horas sin uno».
- **S4** · El aviso pasa por `avisos.emitir` con un id de empresa fijo de plataforma (p. ej. `plataforma`) y período = día
  de Santiago, para no repetirse en el día (C7); por eso no aparece en «Avisos» de la consola ni se reintenta en la tarea
  horaria, que recorren las empresas (`avisos/avisos.ts`). Coincide con Respuesta RF-49 · P3.
- **S5** · La revisión de las 48 h corre al final del cuerpo de `respaldo`: si el respaldo falla, la tarea se reintenta
  cada hora (RF-28) y revisa en cada intento; con el proceso caído no hay aviso posible · RF-28 (reintento).
- **S6** · «Base vacía» = `colecciones()` vacío. La restauración se corre antes de arrancar el servicio sobre esa base:
  el arranque del motor siembra planes y operadores y la base deja de estar vacía · RF-49 «se niega si tiene datos».

## 7. Preguntas abiertas
Ninguna. P1, P2 y P3 de la vuelta anterior las resolvió `issue.md` §Respuestas RF-49 y están aplicadas en C4, C6, C7,
C9, C13–C15, C17 y C18.

## 8. Fuera de la Spec
- Respaldo de los archivos del almacenamiento (documentos y carpetas) y cifrado propio del respaldo.
- Restaurar desde la consola, descargar un respaldo o restaurar sobre una base con datos.
