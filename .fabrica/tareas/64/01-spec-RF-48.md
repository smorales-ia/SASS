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
