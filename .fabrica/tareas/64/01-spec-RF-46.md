# Spec · tarea 64 · RF-46 · Cabeceras de seguridad (tanda «cierre 2», bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 1/7 «archivos y cabeceras» (con RF-45)

## 1. Objetivo
Cada nicho (jurídico y genérico, que es la base de `scripts/nuevo-nicho.mjs`) responde en todas sus rutas con las
cabeceras de seguridad que fija RF-46, armadas en un solo lugar del núcleo. Así el navegador no ejecuta código de
orígenes ajenos ni deja incrustar la app en sitios de terceros, sin romper el visor de documentos ni el paso a pago.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-46** (leída por el mapa: línea 160; sin ⚠): `Content-Security-Policy` sin orígenes ajenos salvo los
  que la app usa y con `frame-ancestors 'self'`; `X-Content-Type-Options`; `Referrer-Policy: strict-origin-when-cross-origin`;
  `Permissions-Policy` sin cámara, micrófono ni ubicación; `Strict-Transport-Security` solo en producción; el visor de
  documentos y el paso a la página de pago siguen funcionando.
- Spec §1.11 · RF-45 (mismo bloque, spec propia `01-spec-RF-45.md`): la cabecera de las respuestas con archivo.
- ADR-002 y skill `reglas-proyecto` §Estructura: «un cambio que sirve a más de un nicho va al núcleo, nunca copiado en una app».
- ADR-050 y `capa_estructura_sass/06-plan-cierre-tandas.md` §1 (tanda 2 = issue #64).
- RO-99 (`docs/brain/reglas/tests.md`): un cambio que solo agrega no rompe pruebas viejas.
- Skill `stack-app` §Railway / «Lo propio de este proyecto»: `next.config.ts` es configuración del framework (riesgo alto);
  ambientes `dev` y `production`, ambos servidos por HTTPS en Railway.
- Premisa medida (FA-48): hoy no existe ninguna cabecera de RF-46. `Grep "Content-Security-Policy|nosniff|frame-ancestors|Strict-Transport"`
  fuera de `docs/_md/` y `.fabrica/` no da resultados; `capausuario_nicho_juridico/next.config.ts` y
  `capausuario_nicho_generico/next.config.ts` son idénticos y no tienen `headers()`.
- Orígenes que la app usa hoy, medidos: `Grep "https?://"` en `capa_estructura_sass/src`, `capausuario_nicho_juridico/{app,components,lib}`
  (sin tests) no da ninguno; el SDK usa `BASE = "/api"` (`capabase_core/src/client.ts:57`), el visor
  (`capausuario_nicho_juridico/components/review/source-viewer.tsx`) pide el texto con `fetch` al mismo origen y abre el
  original con un enlace al mismo origen, y el paso a pago navega con `window.location.assign(inicio.url)`
  (`capa_estructura_sass/src/contenedores/configuracion-plan.tsx:142` y `src/componentes/plan/dialogo-contratar.tsx:91`).
  Hay estilos en línea (`style={…}`, p. ej. `capa_estructura_sass/src/ui/progress.tsx:26`).

## 3. Alcance
**SÍ**
- Una función pura del núcleo, `securityHeaders({ production })`, exportada desde `@capabase/core`, que devuelve la lista
  de cabeceras de RF-46 (`{ key, value }[]`); `Strict-Transport-Security` solo con `production: true`.
- La `Content-Security-Policy` de esa función: `default-src 'self'`, `frame-ancestors 'self'`, ningún origen ajeno
  (ni host, ni `*`, ni esquema `http:`/`https:`), y nada que impida el `fetch` al mismo origen del visor ni la navegación
  de nivel superior hacia la página de pago.
- `next.config.ts` del nicho jurídico y del genérico agrega `headers()` con fuente `/:path*` que entrega esas cabeceras en
  toda ruta (páginas públicas, app, consola `/plataforma` y `/api/**`), con `production` = `process.env.NODE_ENV === "production"`.
- Lo que ya traen ambos `next.config.ts` (`transpilePackages`, `serverExternalPackages`, `experimental`) queda igual.

**NO**
- La cabecera propia de las respuestas con archivo (`GET jobs/:id/files/:archivo`: tipo por extensión y contenido, `nosniff`
  y CSP que no ejecuta código) es RF-45, mismo bloque, en `01-spec-RF-45.md`; esta spec no toca `capabase_core/src/api/**`.
- Agregar a la CSP el origen de Sentry para los errores de pantalla: lo agrega RF-48 (bloque 6 de esta tanda), sobre la
  misma función `securityHeaders`, si su forma de envío lo necesita.
- Agregar orígenes de Google a la CSP: RF-50 (bloque 3) ingresa por redirección de nivel superior, que la CSP no restringe
  (S3); si su spec necesita un origen, lo agrega sobre la misma función.
- CSP con `nonce` por solicitud (exige tocar `middleware.ts`, riesgo alto, y render dinámico de todas las páginas): fuera (S2).
- Cambiar `middleware.ts`, su `matcher`, `railway.json`, `package.json` o el lockfile; agregar dependencias.
- Cabeceras que RF-46 no nombra (`X-Frame-Options`, `Cross-Origin-*`, `X-XSS-Protection`).
- Refactor de los demás campos de `next.config.ts` o unificar los dos archivos en uno.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/security-headers.ts` | crear | `securityHeaders({ production })` pura, sin imports de Node ni de Next |
| `capabase_core/src/index.ts` | modificar | exporta `securityHeaders` (entrada «segura para navegador»: utilidades puras) |
| `capabase_core/test/cabeceras-seguridad.test.ts` | crear | tests de C1 a C4 |
| `capausuario_nicho_juridico/next.config.ts` | modificar | `headers()` con fuente `/:path*` y `securityHeaders` |
| `capausuario_nicho_juridico/cabeceras.test.ts` | crear | tests de C5 y C6 |
| `capausuario_nicho_generico/next.config.ts` | modificar | lo mismo que el jurídico (base de `nuevo-nicho.mjs`) |
| `capausuario_nicho_generico/cabeceras.test.ts` | crear | test de C7 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta RF):
- **C1** · Dado `securityHeaders` importada de `@capabase/core` · Cuando se llama con `{ production: true }` · Entonces
  devuelve exactamente 5 cabeceras, cada `key` una sola vez: `Content-Security-Policy`, `X-Content-Type-Options` con valor
  `nosniff`, `Referrer-Policy` con valor `strict-origin-when-cross-origin`, `Permissions-Policy` con valor
  `camera=(), microphone=(), geolocation=()` y `Strict-Transport-Security` con valor `max-age=31536000`
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C1 · cabeceras en producción»
- **C2** · Dado `securityHeaders` · Cuando se llama con `{ production: false }` · Entonces devuelve exactamente 4 cabeceras:
  las de C1 sin `Strict-Transport-Security`, y `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy` con los
  mismos valores de C1
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C2 · sin HSTS fuera de producción»
- **C3** · Dado el valor de `Content-Security-Policy` de `securityHeaders({ production: true })`, separado en directivas por
  `;` y en fuentes por espacios · Cuando el test lo recorre · Entonces trae la directiva `default-src 'self'` y la directiva
  `frame-ancestors 'self'` (esta con `'self'` como única fuente); toda fuente de toda directiva pertenece a
  `'self'`, `'none'`, `'unsafe-inline'`, `data:` o `blob:` (ningún host, ningún `*`, ningún `http:`/`https:`/`ws:`/`wss:`),
  y el texto no contiene `'unsafe-eval'`
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C3 · CSP sin orígenes ajenos»
- **C4** · Dado el mismo valor de C3 · Cuando el test busca las directivas que tocan el visor y el paso a pago · Entonces
  no hay directiva `form-action` ni `navigate-to`, y la directiva que rige `fetch` (`connect-src` si existe; si no,
  `default-src`) incluye `'self'`
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C4 · visor y paso a pago no quedan bloqueados»
- **C5** · Dado `NODE_ENV=production` (`vi.stubEnv("NODE_ENV", "production")`, `vi.resetModules()` y `import("./next.config")`
  del nicho jurídico) · Cuando se pasa cada URL `http://localhost/`, `/entrar`, `/inicio`, `/configuracion/plan?pago=confirmando`,
  `/plataforma` y `/api/health` por `unstable_getResponseFromNextConfig` (de `next/experimental/testing/server`) con ese
  `nextConfig` · Entonces cada respuesta trae las 5 cabeceras con los valores exactos de `securityHeaders({ production: true })`
  · **Verifica:** `capausuario_nicho_juridico/cabeceras.test.ts` › «C5 · jurídico en producción: cabeceras en toda ruta»
- **C6** · Dado `NODE_ENV=test` (valor de vitest) y el `next.config` del nicho jurídico · Cuando se pasan las URL `/` y
  `/api/health` por `unstable_getResponseFromNextConfig` · Entonces ninguna respuesta trae `Strict-Transport-Security` y
  ambas traen `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
  y `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  · **Verifica:** `capausuario_nicho_juridico/cabeceras.test.ts` › «C6 · jurídico fuera de producción: sin HSTS»
- **C7** · Dado el `next.config` del nicho genérico · Cuando se repiten C5 (con `NODE_ENV=production`, URLs `/`, `/entrar`,
  `/inicio` y `/api/health`) y C6 (con `NODE_ENV=test`, URL `/`) · Entonces se cumplen los mismos resultados de C5 y C6
  · **Verifica:** `capausuario_nicho_generico/cabeceras.test.ts` › «C7 · genérico: mismas cabeceras que el jurídico»
- **C8** · Dado el cambio completo · Cuando se corre `pnpm build` en la raíz · Entonces termina con código 0 (prueba que cada
  `next.config.ts` carga `@capabase/core` también fuera de vitest)
  · **Verifica:** comando `pnpm build` (paso `build` del gate); salida esperada: código 0
- **C9** · Dado el cambio completo · Cuando se corren las pruebas que ya existían del montaje, del middleware y del paso a pago
  · Entonces pasan sin cambios (RO-99): `pnpm --filter capausuario_nicho_juridico exec vitest run montaje.test.ts middleware.test.ts`,
  `pnpm --filter capausuario_nicho_generico exec vitest run montaje.test.ts middleware.test.ts` y
  `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx` terminan con código 0, y
  `git diff origin/dev...HEAD --name-only -- '*montaje.test.ts' '*middleware.test.ts' '*configuracion-plan.test.tsx' ':(exclude).fabrica'`
  no imprime ninguna línea
  · **Verifica:** los tres comandos de vitest y el diff de nombres de este mismo criterio, con su salida esperada (código 0 y salida vacía)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capausuario_nicho_*/next.config.ts` es configuración del framework (tabla de
  `scripts/fabrica/riesgo.mjs` y skill `stack-app`): nunca auto-merge. `capabase_core/src/index.ts` es núcleo pero no
  `src/api|auth|engine`; no sube más. Sin escrituras a la base ni al orquestador.
- **Riesgo de funcionamiento:** una CSP más estricta que lo que la app hace rompe pantallas solo en el navegador real (los
  tests de C5 a C7 miran cabeceras, no ejecutan la página). Lo mitigan C3/C4 y las fotos del robot del PR; si aparece un
  bloqueo en `dev`, se ajusta la función, no cada nicho.
- **Riesgo con RF-45 (mismo bloque):** `/:path*` también cubre `GET /api/jobs/:id/files/:archivo`; si RF-45 pone su propia
  CSP en esa respuesta, el navegador aplica ambas (la más estricta gana). Que el original siga abriéndose lo prueba la spec
  de integración (INT-1), no esta.
- **Riesgo de build:** `next.config.ts` importa por primera vez un paquete del monorepo en TypeScript; lo cubre C8. Si el
  build no lo carga, el constructor lo reporta como pendiente; no copia la función en cada nicho.
- **S1** · «En producción» = `process.env.NODE_ENV === "production"` (lo que deja `next build`/`next start`). Cubre también el
  ambiente `dev` de Railway, que se sirve por HTTPS (skill `stack-app`); en `http://localhost` el navegador ignora HSTS.
  Fuente: RF-46 no define «producción»; issue #64 «Notas»: «Lo que la Spec no dice se resuelve con el supuesto más simple».
- **S2** · `script-src` y `style-src` admiten `'unsafe-inline'`: Next 15 inserta scripts en línea para hidratar y la app usa
  `style={…}` (§2). Una CSP con `nonce` queda fuera (§3 NO). Fuera de producción, `script-src` puede agregar `'unsafe-eval'`
  (lo pide el modo de desarrollo de Next); C3 lo prohíbe solo en producción. Fuente: el código medido en §2 y el issue #64 «Notas».
- **S3** · La CSP no lleva `form-action` ni `navigate-to`: la página de pago (Mercado Pago) y, más adelante, Google (RF-50)
  se alcanzan por navegación o redirección de nivel superior, que la CSP no bloquea salvo con esas directivas; `form-action`
  además bloquea en Chrome la redirección que sigue a enviar un formulario. Fuente: RF-46 «el paso a la página de pago sigue funcionando».
- **S4** · Valores no fijados por RF-46, tomados del supuesto más simple (issue #64 «Notas»): `Permissions-Policy:
  camera=(), microphone=(), geolocation=()`; `Strict-Transport-Security: max-age=31536000` sin `includeSubDomains` ni
  `preload` (no afecta otros subdominios del dominio propio de producción).
- **S5** · Las cabeceras se ponen con `headers()` de `next.config.ts` y no en `middleware.ts`, cuyo `matcher` excluye la API,
  las públicas y los estáticos (`capausuario_nicho_juridico/middleware.ts:24-26`). Fuente: código medido.
- **S6** · El nicho genérico también se cambia aunque no se despliega (ADR-048): RF-46 dice «los nichos» y
  `scripts/nuevo-nicho.mjs:22` copia el genérico para crear un nicho nuevo.

## 7. Preguntas abiertas
- P1 · ¿HSTS debe llevar `includeSubDomains` y `preload` cuando exista el dominio propio de producción? · **Bloquea:** no
  · **Se resuelve con:** decisión del responsable al configurar el dominio (plan de cierre §5 E); hoy S4.

## 8. Fuera de la Spec
- Ninguno: el issue #64 no pide para RF-46 nada distinto de lo que dice la Spec.
