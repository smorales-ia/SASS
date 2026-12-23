# Spec · tarea 64 · RF-46 · Cabeceras de seguridad (tanda «cierre 2», bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 1/7 «archivos y cabeceras» (con RF-45)
- **Rehecha con las Respuestas del issue** (`issue.md` §Respuestas: «RF-46 · P1» e «INT-1 · P1»), 22-dic-2026.

## 1. Objetivo
Cada nicho (el jurídico, que se despliega, y el genérico, que es la base de `scripts/nuevo-nicho.mjs`) responde en todas
sus rutas con las cabeceras de seguridad de RF-46. Se arman en un solo lugar del núcleo. Así el navegador no ejecuta código
de orígenes ajenos ni deja incrustar la app en sitios de terceros, y el visor de documentos y el paso a pago siguen andando.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-46** (leída por el mapa: fila en la línea 160; sin ⚠). Pide `Content-Security-Policy` sin orígenes
  ajenos salvo los que la app usa, con `frame-ancestors 'self'`; `X-Content-Type-Options`;
  `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` sin cámara, micrófono ni ubicación; y
  `Strict-Transport-Security` solo en producción. El visor de documentos y el paso a la página de pago siguen funcionando.
- Spec §1.11 · RF-45 (mismo bloque, spec propia `01-spec-RF-45.md`): la CSP propia de las respuestas con archivo.
- **Respuestas** (`issue.md` §Respuestas):
  - «RF-46 · P1: no». HSTS queda sin `includeSubDomains` ni `preload`, porque la app vive en un subdominio y no debe
    obligar a los demás sitios del dominio. Se aplica en C1.
  - «INT-1 · P1: sí». C9 mide por nombre los casos que protege y no exige un diff vacío. Se aplica en C9.
- ADR-002 y skill `reglas-proyecto` §Estructura: «un cambio que sirve a más de un nicho va al núcleo, nunca copiado en una app».
- ADR-050 y `capa_estructura_sass/06-plan-cierre-tandas.md` §1 (tanda 2 = issue #64).
- RO-99 (`docs/brain/reglas/tests.md`): un cambio que solo agrega no rompe pruebas viejas.
- Skill `stack-app` §Railway y «Lo propio de este proyecto»: `next.config.ts` es configuración del framework (riesgo alto).
  Los ambientes son `dev` y `production`, los dos servidos por HTTPS en Railway.
- Premisa medida (FA-48, 22-dic-2026): ninguna cabecera de RF-46 existe hoy.
  - `Grep "Content-Security-Policy|nosniff|frame-ancestors|Strict-Transport|securityHeaders"` fuera de `docs/_md/` y
    `.fabrica/` no da resultados.
  - `capausuario_nicho_juridico/next.config.ts` y `capausuario_nicho_generico/next.config.ts` son idénticos (11 líneas) y
    no tienen `headers()`.
  - `capabase_core/src/util/` solo tiene `misc.ts`, `text.ts` y `chile.ts`.
- Orígenes que la app usa hoy, medidos:
  - `Grep "https?://"` en `capa_estructura_sass/src`, `capausuario_nicho_juridico/{app,components,lib}` y
    `capabase_core/src/client.ts` solo encuentra URL de ejemplo dentro de pruebas.
  - El SDK usa `BASE = "/api"` (`capabase_core/src/client.ts:57`).
  - El visor (`capausuario_nicho_juridico/components/review/source-viewer.tsx`) pide el texto con `fetch` al mismo origen.
  - Las descargas usan `URL.createObjectURL` (`blob:`) (`capa_estructura_sass/src/contenedores/configuracion-plan.tsx:48`).
  - El paso a pago navega con `window.location.assign(inicio.url)` (`configuracion-plan.tsx:142` y
    `src/componentes/plan/dialogo-contratar.tsx:91`).
  - Hay estilos en línea (`style={…}`, p. ej. `capa_estructura_sass/src/ui/progress.tsx:26`).
  - No hay `next/font`, `next/script`, `dangerouslySetInnerHTML` ni `eval(` en las dos apps ni en el paquete común.
- Herramienta de prueba medida: `unstable_getResponseFromNextConfig` existe en `next/experimental/testing/server` de la
  versión instalada (Next 15.5.29, `dist/experimental/testing/server/config-testing-utils.d.ts:26`).
- Specs hermanas que tocan lo mismo:
  - `01-spec-RF-48.md` (bloque 6) agrega a `securityHeaders` el parámetro opcional `conexiones` y modifica el
    `next.config.ts` del jurídico (`env` y orígenes de Sentry). Sin `SENTRY_DSN`, su CSP es igual a la de esta spec (su C18).
  - `01-spec-RF-53.md` reescribe `montaje.test.ts` › «C16» del jurídico.
  - `01-spec-RF-57.md` cambia el contenido de «C8» de `configuracion-plan.test.tsx`.
  - Ninguna de las tres renombra los casos que mide C9 (Grep en esas specs, 22-dic-2026).
  - `01-spec-INT-1.md` · C22 mide los mismos casos.
  - Grep `→ #64` en las specs de la tanda: solo `01-spec-RF-48.md` deja algo a esta RF, que es la CSP base y
    `securityHeaders({ production })`. Está en el SÍ.

## 3. Alcance
**SÍ**
- Una función pura del núcleo, `securityHeaders({ production })`, exportada desde `@capabase/core`. Devuelve la lista de
  cabeceras de RF-46 (`{ key, value }[]`). `Strict-Transport-Security` sale solo con `production: true` y vale
  `max-age=31536000`, sin `includeSubDomains` ni `preload` (Respuesta RF-46 · P1).
- La `Content-Security-Policy` de esa función:
  - trae `default-src 'self'` y `frame-ancestors 'self'`;
  - no trae ningún origen ajeno: ni host, ni `*`, ni esquema `http:`, `https:`, `ws:` o `wss:`;
  - no bloquea el `fetch` al mismo origen del visor ni la navegación de nivel superior hacia la página de pago.
- El `next.config.ts` del nicho jurídico y el del genérico agregan `headers()` con fuente `/:path*`. Esa fuente entrega las
  cabeceras en toda ruta: páginas públicas, app, consola `/plataforma` y `/api/**`. Usa
  `production` = `process.env.NODE_ENV === "production"`.
- Lo que ya traen los dos `next.config.ts` (`transpilePackages`, `serverExternalPackages`, `experimental`) queda igual.

**NO**
- La cabecera propia de las respuestas con archivo (`GET jobs/:id/files/:archivo` y las otras 4) (→ #64 RF-45, bloque 1 ·
  Spec §1.11; está en el SÍ de `01-spec-RF-45.md`). Es el tipo por extensión y contenido, `nosniff` y una CSP que no ejecuta
  código. Esta spec no toca `capabase_core/src/api/**`.
- Agregar a la CSP el origen de Sentry (→ #64 RF-48, bloque 6 · Spec §1.11; está en el SÍ de `01-spec-RF-48.md` como
  parámetro `conexiones`).
- Agregar orígenes de Google a la CSP. RF-50 (bloque 3) entra por redirección de nivel superior, que esta CSP no restringe (S3).
- CSP con `nonce` por solicitud (S2). Exige tocar `middleware.ts` (riesgo alto) y render dinámico de todas las páginas.
- Cambiar `middleware.ts`, su `matcher`, `railway.json`, `package.json` o el lockfile; agregar dependencias.
- Cabeceras que RF-46 no nombra (`X-Frame-Options`, `Cross-Origin-*`, `X-XSS-Protection`).
- Refactor de los demás campos de `next.config.ts` o unificar los dos archivos en uno.
- Cambiar los casos viejos de `montaje.test.ts`, `middleware.test.ts` o `configuracion-plan.test.tsx`.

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
  devuelve exactamente 5 cabeceras, cada `key` una sola vez:
  - `Content-Security-Policy`;
  - `X-Content-Type-Options` con valor `nosniff`;
  - `Referrer-Policy` con valor `strict-origin-when-cross-origin`;
  - `Permissions-Policy` con valor `camera=(), microphone=(), geolocation=()`;
  - `Strict-Transport-Security` con valor exacto `max-age=31536000`, sin `includeSubDomains` ni `preload`.

  · **Respuesta:** issue.md §Respuestas RF-46 · P1
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C1 · cabeceras en producción»
- **C2** · Dado `securityHeaders` · Cuando se llama con `{ production: false }` · Entonces devuelve exactamente 4 cabeceras:
  las de C1 sin `Strict-Transport-Security`. `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy` tienen los
  mismos valores de C1
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C2 · sin HSTS fuera de producción»
- **C3** · Dado el valor de `Content-Security-Policy` de `securityHeaders({ production: true })`, separado en directivas por
  `;` y en fuentes por espacios · Cuando el test lo recorre · Entonces:
  - trae la directiva `default-src 'self'`;
  - trae la directiva `frame-ancestors 'self'`, con `'self'` como única fuente;
  - toda fuente de toda directiva es `'self'`, `'none'`, `'unsafe-inline'`, `data:` o `blob:` (ningún host, ningún `*`,
    ningún `http:`, `https:`, `ws:` ni `wss:`);
  - el texto no contiene `'unsafe-eval'`.

  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C3 · CSP sin orígenes ajenos»
- **C4** · Dado el mismo valor de C3 · Cuando el test busca las directivas que tocan el visor y el paso a pago · Entonces
  no hay directiva `form-action` ni `navigate-to`, y la directiva que rige `fetch` incluye `'self'`. Esa directiva es
  `connect-src` si existe; si no, `default-src`
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C4 · visor y paso a pago no quedan bloqueados»
- **C5** · Dado `NODE_ENV=production` y `SENTRY_DSN` vacío, con el `next.config` del nicho jurídico recién importado
  (`vi.stubEnv("NODE_ENV", "production")`, `vi.stubEnv("SENTRY_DSN", "")`, `vi.resetModules()` y `import("./next.config")`)
  · Cuando se pasa cada URL `http://localhost/`, `http://localhost/entrar`, `http://localhost/inicio`,
  `http://localhost/configuracion/plan?pago=confirmando`, `http://localhost/plataforma` y `http://localhost/api/health` por
  `unstable_getResponseFromNextConfig` (de `next/experimental/testing/server`) con ese `nextConfig` · Entonces cada
  respuesta trae las 5 cabeceras con los valores exactos de `securityHeaders({ production: true })`
  · **Verifica:** `capausuario_nicho_juridico/cabeceras.test.ts` › «C5 · jurídico en producción: cabeceras en toda ruta»
- **C6** · Dado `NODE_ENV=test` (el valor de vitest) y el `next.config` del nicho jurídico · Cuando se pasan las URL
  `http://localhost/` y `http://localhost/api/health` por `unstable_getResponseFromNextConfig` · Entonces ninguna respuesta
  trae `Strict-Transport-Security`, y las dos traen:
  - `Content-Security-Policy`;
  - `X-Content-Type-Options: nosniff`;
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

  · **Verifica:** `capausuario_nicho_juridico/cabeceras.test.ts` › «C6 · jurídico fuera de producción: sin HSTS»
- **C7** · Dado el `next.config` del nicho genérico · Cuando se repiten C5 y C6 sobre él · Entonces se cumplen los mismos
  resultados de C5 y C6:
  - C5 con `NODE_ENV=production`, `SENTRY_DSN` vacío y las URL `http://localhost/`, `http://localhost/entrar`,
    `http://localhost/inicio` y `http://localhost/api/health`;
  - C6 con `NODE_ENV=test` y la URL `http://localhost/`.

  · **Verifica:** `capausuario_nicho_generico/cabeceras.test.ts` › «C7 · genérico: mismas cabeceras que el jurídico»
- **C8** · Dado el cambio completo · Cuando se corre `pnpm build` en la raíz · Entonces termina con código 0. Eso prueba que
  cada `next.config.ts` carga `@capabase/core` también fuera de vitest
  · **Verifica:** comando `pnpm build` (paso `build` del gate); salida esperada: código 0
- **C9** · Dado el cambio completo (y, en la tanda, lo que los otros bloques cambien en esos archivos) · Cuando se corren
  estos tres comandos:
  - `pnpm --filter capausuario_nicho_juridico exec vitest run montaje.test.ts middleware.test.ts`
  - `pnpm --filter capausuario_nicho_generico exec vitest run montaje.test.ts middleware.test.ts`
  - `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx`

  y estas seis búsquedas por nombre de caso:
  - `grep -c -F 'it("C2 · transpilePackages"' capausuario_nicho_juridico/montaje.test.ts`
  - `grep -c -F 'it("C2 · transpilePackages"' capausuario_nicho_generico/montaje.test.ts`
  - `grep -c -F 'it("C10 · matcher del jurídico"' capausuario_nicho_juridico/middleware.test.ts`
  - `grep -c -F 'it("C9 · matcher del genérico"' capausuario_nicho_generico/middleware.test.ts`
  - `grep -c -F 'it("C8 · contratar con redirección"' capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`
  - `grep -c -F 'it("C24 · vuelta de la página de pago"' capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`

  · Entonces los tres comandos terminan con código 0 y cada búsqueda imprime `1` (hoy las seis imprimen `1`). Así se prueba
  que siguen en verde, con su nombre, los casos que protegen tres cosas (RO-99):
  - los campos de siempre de `next.config.ts`;
  - el `matcher` del middleware;
  - la redirección a la página de pago y la vuelta desde ella.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** los tres comandos (código 0) y las seis búsquedas (salida `1` cada una)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capausuario_nicho_*/next.config.ts` es configuración del framework (tabla de
  `scripts/fabrica/riesgo.mjs` y skill `stack-app`): nunca auto-merge. `capabase_core/src/index.ts` es núcleo pero no
  `src/api|auth|engine`, así que no sube más. No hay escrituras a la base ni al orquestador.
- **Riesgo de funcionamiento:** una CSP más estricta que lo que la app hace rompe pantallas solo en el navegador real. Los
  tests de C5 a C7 miran cabeceras y no ejecutan la página. Lo mitigan C3, C4 y las fotos del robot del PR. Si aparece un
  bloqueo en `dev`, se ajusta la función, no cada nicho.
- **Riesgo con RF-45 (mismo bloque):** `/:path*` también cubre `GET /api/jobs/:id/files/:archivo`. Si RF-45 pone su propia
  CSP en esa respuesta, el navegador aplica las dos y gana la más estricta. Que el original siga abriéndose lo prueba la
  spec de integración (INT-1), no esta.
- **Riesgo de build:** `next.config.ts` importa por primera vez un paquete del monorepo escrito en TypeScript. Lo cubre C8:
  Next 15.5 compila con SWC los `.ts` que importa el config (`next/dist/build/next-config-ts/require-hook.js`). Si el build
  no lo carga, el constructor lo reporta como pendiente y no copia la función en cada nicho.
- **Riesgo con RF-48 (bloque 6):** RF-48 cambia la firma de `securityHeaders` (un parámetro opcional) y el `next.config.ts`
  del jurídico. C1 a C7 siguen valiendo, porque sin `conexiones` y sin `SENTRY_DSN` el resultado es el de esta spec
  (`01-spec-RF-48.md` §3 y C18). Por eso C5 y C7 fijan `SENTRY_DSN` vacío.
- **S1** · «En producción» = `process.env.NODE_ENV === "production"`, que es lo que dejan `next build` y `next start`.
  Cubre también el ambiente `dev` de Railway, que se sirve por HTTPS (skill `stack-app`). En `http://localhost` el
  navegador ignora HSTS. Fuente: RF-46 no define «producción»; issue #64 «Notas»: «Lo que la Spec no dice se resuelve con
  el supuesto más simple».
- **S2** · `script-src` y `style-src` admiten `'unsafe-inline'`, porque Next 15 inserta scripts en línea para hidratar y la
  app usa `style={…}` (§2). Una CSP con `nonce` queda fuera (§3 NO). Fuera de producción, `script-src` puede agregar
  `'unsafe-eval'`, que lo pide el modo de desarrollo de Next; C3 lo prohíbe solo en producción. Fuente: el código medido en
  §2 y el issue #64 «Notas».
- **S3** · La CSP no lleva `form-action` ni `navigate-to`. La página de pago (Mercado Pago) y, más adelante, Google (RF-50)
  se alcanzan por navegación o redirección de nivel superior, que la CSP no bloquea salvo con esas directivas. Además,
  `form-action` bloquea en Chrome la redirección que sigue a enviar un formulario. Fuente: RF-46 «el paso a la página de
  pago sigue funcionando».
- **S4** · `Permissions-Policy: camera=(), microphone=(), geolocation=()` y `max-age=31536000` de HSTS son valores que
  RF-46 no fija; salen del supuesto más simple (issue #64 «Notas»). Que HSTS no lleve `includeSubDomains` ni `preload` ya
  no es supuesto: es la Respuesta RF-46 · P1 (C1).
- **S5** · Las cabeceras se ponen con `headers()` de `next.config.ts` y no en `middleware.ts`, porque el `matcher` del
  middleware excluye la API, las públicas y los estáticos (`capausuario_nicho_juridico/middleware.ts:24-26`). Fuente:
  código medido.
- **S6** · El nicho genérico también se cambia aunque no se despliega (ADR-048): RF-46 dice «los nichos» y
  `scripts/nuevo-nicho.mjs:22` copia el genérico para crear un nicho nuevo.

## 7. Preguntas abiertas
- Ninguna. La P1 anterior (HSTS con `includeSubDomains` y `preload`) la contestó la Respuesta RF-46 · P1, aplicada en C1.

## 8. Fuera de la Spec
- Ninguno: el issue #64 no pide para RF-46 nada distinto de lo que dice la Spec.
