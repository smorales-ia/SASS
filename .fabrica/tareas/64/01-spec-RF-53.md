# Spec · tarea 64 · RF-53 · Página de venta (bloque 5 «página de venta, contacto y textos legales»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 5 de 7)

## 1. Objetivo
La portada pública `/` del nicho jurídico pasa de ser una pantalla de acceso a una página de venta: presenta el producto,
sus tres entregables, cómo funciona, la regla de la matriz y la aprobación, el resguardo de datos, los planes visibles,
preguntas frecuentes y los botones «Crear cuenta» y «Contactar». La ve quien todavía no tiene cuenta. Los textos viven
en el pack del nicho y la pantalla es común, así otro nicho puede tener la suya con sus propios textos.

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-53** (fila de la tabla, sin ⚠ en el mapa): portada pública del nicho jurídico con los tres entregables
  (escritura, cotejo del visto bueno e informe final), cómo funciona en pasos, la regla «la escritura sale de tu matriz;
  nada se envía sin tu aprobación», el resguardo de datos, los planes visibles (RF-42), preguntas frecuentes y los botones
  «Crear cuenta» y «Contactar». Los textos viven en el pack del nicho; sin cifras de ahorro no comprobadas ni testimonios
  inventados.
- Spec §1.9 · **RF-42**: planes visibles con precio o «A convenir», límites y botón «Crear cuenta» o «Contactar». Se
  reutiliza su tarjeta (`TarjetaPlan`) y sus textos de estado («Cargando planes», «No pudimos mostrar los planes»).
- Spec §1.12 · **RF-54** (misma tanda, bloque 5): `/contacto` es la página de contacto. Es el destino de «Contactar» (S2).
- Spec §1.9 · **RF-35**: los nichos montan las pantallas comunes por `@capabase/estructura/rutas/*`.
- ADR-002 (lo común va al paquete común; el nicho solo aporta su pack) · ADR-045 (ningún término de un rubro en las
  pantallas comunes) · RO-99 (lo que se agrega no rompe pruebas viejas; la que cambia se lista en §4).
- Skill `stack-app`: primitivas de `capa_estructura_sass/src/ui/`, colores solo por variables de tema, 375 px sin
  desborde. Skill `reglas-proyecto`: sin exclamaciones ni nombres de proveedores de IA; mensajes canónicos del SDK.
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Páginas y formularios nuevos con los componentes de `@capabase/estructura` y a 375 px sin desborde; no hay diseño de
  v0»; «No uses precios reales».
- Código medido (FA-48, 22-dic-2026):
  - `capausuario_nicho_juridico/app/page.tsx`: hoy es una portada de acceso `"use client"` con textos fijos en el
    archivo, enlaces «Entrar» y «Crear la cuenta de mi estudio» y `api.me()` → `router.replace("/inicio")` si hay sesión.
    No muestra planes, entregables ni preguntas.
  - `capausuario_nicho_juridico/montaje.test.ts:108-117` › «C16 · la portada enlaza a entrar y crear cuenta» fija esos
    textos (`Crear la cuenta de mi estudio`, `id="acceso"`): con RF-53 cambia (§4).
  - `capausuario_nicho_juridico/app/entrar/page.tsx`: patrón de montaje: página de servidor que lee `pack.branding` de
    `@/lib/pack` y pasa los valores a `@capabase/estructura/rutas/entrar`.
  - `capabase_core/src/types.ts:245-255` (`PackBranding`): `productName`, `tagline?`, `jobNoun`, `locale?`,
    `lineasAcceso?`, `correoSoporte?`; sin textos de venta. `packInfo()` (`capabase_core/src/engine/capabase.ts:354`)
    entrega `branding` entero en `GET pack`: un campo nuevo de `branding` sale sin tocar el motor.
  - `capa_estructura_sass/src/publico/`: `CabeceraPublica`, `PiePublico`, `TarjetaPlan` (el nombre del plan es un `h2`;
    sus enlaces llevan `aria-label` «Crear cuenta con el plan …» y «Contactar por el plan …»), `PreguntasFrecuentes`
    (4 preguntas fijas de precios, sin props), `PaginaPrecios` y su contenedor; `src/comun/estados-lista.tsx` trae
    `useCarga` y `ListaError` («Reintentar» / «Reintentando…»).
  - `capausuario_nicho_juridico/middleware.ts:25`: la portada `/` ya es pública.
- Specs hermanas: de la tanda existen las de RF-45, RF-46, RF-47, RF-50, RF-51 y RF-52; ninguna nombra RF-53. Las de
  RF-54 y RF-55 (mismo bloque) aún no existen. Grep `→ #64` en `.fabrica/tareas/`: solo referencias entre RF-50, RF-51
  y RF-52; nada para esta spec.

## 3. Alcance
**SÍ**
- `PackBranding` suma un campo opcional `venta` (tipo `PackVenta`, exportado desde `capabase_core/src/types.ts`) con esta
  forma exacta:
  ```ts
  interface ItemVenta { titulo: string; texto: string }
  interface SeccionVenta { titulo: string; items: ItemVenta[] }
  interface PackVenta {
    titulo: string;            // título principal de la portada
    bajada: string;            // párrafo bajo el título
    entregables: SeccionVenta; // los tres entregables
    pasos: SeccionVenta;       // cómo funciona, en pasos
    regla: string;             // «la escritura sale de tu matriz; nada se envía sin tu aprobación»
    resguardo: SeccionVenta;   // resguardo de datos
    preguntas: { pregunta: string; respuesta: string }[];
  }
  ```
  `GET pack` lo entrega dentro de `branding` sin cambiar el motor.
- El pack jurídico (`lib/pack.ts`) llena `branding.venta` con textos propios: tres entregables (escritura, cotejo del
  visto bueno, informe final, en ese orden), al menos dos pasos, la regla de la Spec, al menos un punto de resguardo y al
  menos una pregunta frecuente; sin números, sin porcentajes, sin testimonios, sin exclamaciones y sin nombres de
  proveedores de IA (S3, S4).
- Pantalla común `PaginaVenta` (por props) en `capa_estructura_sass/src/publico/`, con `CabeceraPublica` y `PiePublico`:
  1. portada: un solo `h1` con `venta.titulo`, `venta.bajada` y los enlaces «Crear cuenta» → `/crear-cuenta` y
     «Contactar» → `/contacto`;
  2. entregables: `h2` con su título y cada ítem con su título y texto;
  3. cómo funciona: `h2` con su título y los pasos en una lista ordenada (`<ol>`);
  4. la regla (`venta.regla`);
  5. resguardo: `h2` con su título y cada ítem;
  6. planes: `h2` «Planes» y una `TarjetaPlan` por plan visible, por `orden` ascendente, con `hrefContacto="/contacto"`;
  7. preguntas frecuentes con `PreguntasFrecuentes` y las preguntas de `venta.preguntas`.
- Estados de la sección de planes: cargando («Cargando planes» con `role="status"`), error (`ListaError` con
  «No pudimos mostrar los planes», el mensaje tal como llega y «Reintentar») y sin planes visibles (la sección no se
  muestra). Las demás secciones se ven desde el inicio, porque sus textos llegan por props.
- Sin `venta` en el pack: `h1` con `productName`, `tagline` debajo si existe, los dos enlaces y los planes; sin las
  secciones 2 a 5 ni preguntas frecuentes.
- `PreguntasFrecuentes` acepta una prop opcional `preguntas`; sin ella muestra las cuatro de hoy (la página `/precios`
  no cambia).
- Contenedor `PaginaVentaConectada` (`"use client"`): lee los planes con `api.plans()` (vía `useCarga`), «Reintentar»
  los vuelve a pedir, y si `api.me()` responde con una sesión hace `router.replace(hrefConSesion)` (lo que la portada
  hace hoy, S1).
- Punto de montaje `capa_estructura_sass/src/rutas/venta.tsx` (default export, props `productName`, `tagline?`,
  `venta?`, `hrefConSesion`). La portada del jurídico (`app/page.tsx`) pasa a ser una página de servidor que lo monta con
  `pack.branding` y `hrefConSesion="/inicio"`, sin textos propios.
- `capausuario_nicho_juridico/montaje.test.ts` › «C16» se reescribe para la portada nueva (C14).

**NO**
- La página `/contacto`, su `POST contacto` y abrir `/contacto` en el `matcher` del middleware
  (→ #64 RF-54, bloque 5 · Spec §1.12). Aquí solo el enlace `href="/contacto"`.
- Los enlaces del pie a `/terminos` y `/privacidad` (→ #64 RF-55, bloque 5 · Spec §1.12): `PiePublico` no se toca aquí.
- Cambiar «trabajos al mes» de `TarjetaPlan` por el nombre del trabajo del nicho (→ #64 RF-56, bloque 4 · Spec §1.12)
  ni el texto «+ IVA» o el precio (→ #64 RF-57, bloque 4 · Spec §1.12): `TarjetaPlan` no se toca aquí.
- La semilla de planes (RF-10, RF-56) y cualquier precio: no se escriben cifras de planes en ningún texto.
- La portada del nicho genérico (`capausuario_nicho_generico/app/page.tsx`) y su `montaje.test.ts`.
- `PaginaPrecios`, `cargarPrecios`, `destinoContacto` y su destino `mailto:` en `/precios` (RF-54 lo cambia).
- Rutas o campos nuevos en el handler, el motor (`capabase_core/src/engine/**`) o el SDK (`client.ts`).
- Logo, conmutador de tema, imágenes o ilustraciones nuevas en la portada; metadatos de buscadores (`metadata`).
- Borrar componentes del nicho que la portada deja de usar (`components/app/brand.tsx`, `theme-toggle.tsx`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `ItemVenta`, `SeccionVenta`, `PackVenta` exportados y `PackBranding.venta?: PackVenta` |
| `capabase_core/test/pack-venta.test.ts` | crear | C1 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `branding.venta` con los textos de la portada |
| `capausuario_nicho_juridico/venta.test.ts` | crear | C2 y C3 |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | página de servidor que monta `@capabase/estructura/rutas/venta` con `pack.branding` y `hrefConSesion="/inicio"` |
| `capausuario_nicho_juridico/montaje.test.ts` | modificar | «C16 · la portada …» reescrito para la portada nueva (C14); los demás casos no cambian |
| `capa_estructura_sass/src/publico/pagina-venta.tsx` | crear | `PaginaVenta` por props |
| `capa_estructura_sass/src/publico/venta-conectada.tsx` | crear | `PaginaVentaConectada`: `api.plans()`, `api.me()` y `router.replace` |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | modificar | prop opcional `preguntas`; sin ella, las cuatro de hoy |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exporta `PaginaVenta`, `PaginaVentaConectada` y sus props |
| `capa_estructura_sass/src/rutas/venta.tsx` | crear | punto de montaje de la portada de venta |
| `capa_estructura_sass/src/publico/venta.test.tsx` | crear | C4 a C13 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; en los tests, el «`venta` de prueba» es: `titulo` «Título de prueba», `bajada`
«Bajada de prueba», `entregables` = { «Entregables de prueba», ítems «Entregable uno/dos/tres» con texto «Texto
uno/dos/tres» }, `pasos` = { «Pasos de prueba», ítems «Paso uno», «Paso dos» }, `regla` «Regla de prueba»,
`resguardo` = { «Resguardo de prueba», ítem «Punto uno» }, `preguntas` = [{ «¿Pregunta uno?», «Respuesta uno» }]; los
planes son `A` («Plan A», visible, `orden` 2, `precioMensual` «49000»), `B` («Plan B», visible, `orden` 1,
`precioMensual` «») y `C` («Plan C», `visible: false`, `orden` 0)):

- **C1** · Dado un pack de prueba cuyo `branding` trae el `venta` de prueba · Cuando se llama `GET /api/pack` sin sesión
  · Entonces responde 200 y `branding.venta` es igual (`toEqual`) al objeto dado; con el mismo pack sin `venta`,
  `"venta" in branding` es `false`
  · **Verifica:** `capabase_core/test/pack-venta.test.ts` › «C1 · GET pack entrega los textos de venta»
- **C2** · Dado el pack del nicho jurídico (`capausuario_nicho_juridico/lib/pack.ts`) · Cuando se lee `pack.branding.venta`
  · Entonces existe; `titulo` y `bajada` no están vacíos; `entregables.items` tiene exactamente 3 ítems y sus `titulo`,
  en minúsculas y en orden, contienen «escritura», «visto bueno» e «informe final»; `pasos.items` tiene 2 o más;
  `resguardo.items` 1 o más; `preguntas` 1 o más; ningún `titulo`, `texto`, `pregunta` ni `respuesta` está vacío; y
  `regla.toLocaleLowerCase("es-CL")` contiene «la escritura sale de tu matriz; nada se envía sin tu aprobación»
  · **Verifica:** `capausuario_nicho_juridico/venta.test.ts` › «C2 · textos de venta del pack»
- **C3** · Dado el mismo `pack.branding.venta` · Cuando se recorren todos sus textos · Entonces ninguno contiene un dígito
  (`/[0-9]/`), «%», «!» ni «¡», ni coincide con
  `/testimoni|openai|anthropic|claude|chatgpt|gpt|gemini|mistral|deepseek|copilot/i`
  · **Verifica:** `capausuario_nicho_juridico/venta.test.ts` › «C3 · sin cifras, testimonios ni proveedores»
- **C4** · Dado `PaginaVenta` con `productName` «Producto Prueba», el `venta` de prueba y los planes `A` y `B` · Cuando se
  dibuja · Entonces hay un solo `h1` y su texto es «Título de prueba»; «Bajada de prueba» se ve; dentro de `<main>` hay
  un enlace con nombre exacto «Crear cuenta» y `href="/crear-cuenta"` y otro con nombre exacto «Contactar» y
  `href="/contacto"`, ambos antes en el documento que el `h2` «Entregables de prueba»
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C4 · portada con título y botones»
- **C5** · Dado el mismo dibujo de C4 · Cuando se lee la página · Entonces hay `h2` con «Entregables de prueba», «Pasos de
  prueba», «Resguardo de prueba», «Planes» y «Preguntas frecuentes»; se ven «Entregable uno», «Texto uno», «Entregable
  dos», «Entregable tres», «Regla de prueba» y «Punto uno»; «Paso uno» y «Paso dos» son los dos `li` de un `<ol>`; y
  «¿Pregunta uno?» es un botón del acordeón que al hacer clic muestra «Respuesta uno»
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C5 · secciones de la portada»
- **C6** · Dado el mismo dibujo de C4 · Cuando se compara la posición en el documento (`compareDocumentPosition`) · Entonces
  el orden es: `h1` «Título de prueba» → `h2` «Entregables de prueba» → `h2` «Pasos de prueba» → «Regla de prueba» →
  `h2` «Resguardo de prueba» → `h2` «Planes» → `h2` «Preguntas frecuentes»
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C6 · orden de las secciones»
- **C7** · Dado `PaginaVenta` con el `venta` de prueba y los planes `A`, `B` y `C` · Cuando se dibuja · Entonces hay
  exactamente 2 `article`: el primero es «Plan B» con un enlace «Contactar por el plan Plan B» y `href="/contacto"`, y
  el segundo «Plan A» con un enlace «Crear cuenta con el plan Plan A» y `href="/crear-cuenta"`; «Plan C» no aparece
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C7 · planes visibles por orden»
- **C8** · Dado `PaginaVenta` con el `venta` de prueba y `planes` = [`C`] · Cuando se dibuja · Entonces no hay `h2`
  «Planes» ni ningún `article`, y siguen el `h1`, los dos enlaces de C4 y el `h2` «Preguntas frecuentes»
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C8 · sin planes visibles»
- **C9** · Dado `PaginaVenta` con el `venta` de prueba, `planes=[]` y `cargando` · Cuando se dibuja · Entonces hay un
  `h2` «Planes» y un elemento `role="status"` cuyo texto contiene «Cargando planes»; el `h1` «Título de prueba» y el
  `h2` «Preguntas frecuentes» ya se ven
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C9 · planes cargando»
- **C10** · Dado `PaginaVenta` con el `venta` de prueba, `planes=[]`, `error` «No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.» y un `onReintentar` que devuelve una promesa pendiente · Cuando se hace clic en
  «Reintentar» · Entonces antes del clic un `role="alert"` muestra «No pudimos mostrar los planes» y ese mensaje literal;
  tras el clic `onReintentar` se llamó 1 vez y el botón está deshabilitado con el texto «Reintentando…»; un segundo clic
  no lo llama otra vez
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C10 · error al leer los planes»
- **C11** · Dado `PaginaVenta` sin `venta`, con `productName` «Producto Prueba», `tagline` «Lema de prueba» y el plan `A`
  · Cuando se dibuja · Entonces el único `h1` es «Producto Prueba», «Lema de prueba» se ve, están los dos enlaces de C4
  dentro de `<main>`; los únicos `h2` son «Planes» y «Plan A» (el de la tarjeta): no hay «Preguntas frecuentes» ni
  secciones de entregables, pasos o resguardo
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C11 · pack sin textos de venta»
- **C12** · Dado `@capabase/core/client` simulado con `api.me` que rechaza con `ApiError(401, …)` y `api.plans` que
  primero rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")` y
  después resuelve [`A`], y `next/navigation` simulado · Cuando se dibuja la ruta `rutas/venta` (default export) con el
  `venta` de prueba y `hrefConSesion="/inicio"`, y se hace clic en «Reintentar» · Entonces primero se ve el mensaje de
  conexión literal; tras el clic `api.plans` lleva 2 llamadas y aparece el `article` «Plan A»; `router.replace` no se
  llamó
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C12 · contenedor lee y reintenta los planes»
- **C13** · Dado el mismo simulado con `api.me` que resuelve una sesión y `api.plans` que resuelve [] · Cuando se dibuja la
  ruta `rutas/venta` con `hrefConSesion="/inicio"` · Entonces `router.replace` se llama 1 vez con «/inicio»; y la
  primera línea no vacía de `capa_estructura_sass/src/publico/venta-conectada.tsx` es `"use client";`
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C13 · con sesión va al inicio»
- **C14** · Dado el nicho construido · Cuando se lee `capausuario_nicho_juridico/app/page.tsx` · Entonces tiene `export
  default`, importa de `@capabase/estructura/rutas/venta` y de `@/lib/pack`, contiene `pack.branding` y
  `hrefConSesion="/inicio"`, y no contiene `"use client"`, `useEffect`, `useState`, `@capabase/core`, `matriz` ni
  `Crear la cuenta de mi estudio`
  · **Verifica:** `capausuario_nicho_juridico/montaje.test.ts` › «C16 · la portada monta la página de venta» (reemplaza al
  caso C16 de hoy, de RF-35; los demás casos del archivo quedan iguales)
- **C15** · Dado el bloque construido · Cuando se corren
  `grep -rniE --exclude='*.test.tsx' "jur[ií]dic|\blegal|abogad|tribunal|demanda|notar[ií]|escritur|conservador|matriz|m[ée]dic|paciente|cl[ií]nic|inmobiliari|arriendo" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/venta.tsx`
  y `grep -rnE --exclude='*.test.tsx' "¡|OpenAI|Anthropic|Claude|ChatGPT|GPT|Gemini|Mistral|DeepSeek|Copilot|lib/mock|setTimeout|setInterval" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/venta.tsx`
  · Entonces ninguno imprime nada (código de salida 1): la pantalla común no trae términos del rubro ni la regla escrita
  a mano (ADR-045; los textos viven en el pack)
  · **Verifica:** los dos comandos. Sobre `capa_estructura_sass/src/publico` de hoy dan vacío (medido con Grep el
  22-12-2026).
- **C16** · Dado el bloque construido · Cuando se corren
  `grep -rnE "(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3})\b|#[0-9a-fA-F]{3,8}\b|(oklch|rgba?|hsla?)\(|-(secondary|popover|accent)(-foreground)?\b|(destructive|warning|success)-foreground" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/venta.tsx`
  y `grep -rnE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/venta.tsx`
  · Entonces ninguno imprime nada: colores solo por las variables de tema y ningún ancho fijo de 100 px o más que desborde
  a 375 px (skill `stack-app` §Móvil; Notas del issue #64)
  · **Verifica:** los dos comandos. Sobre `capa_estructura_sass/src/publico` de hoy dan vacío (medido con Grep el
  22-12-2026).
- **C17** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test` y `pnpm --filter capausuario_nicho_juridico typecheck` · Entonces los
  cinco terminan con código 0, incluidas las pruebas de RF-42 (`precios.test.tsx`, `precios-conectada.test.tsx`,
  `rutas/precios.test.tsx`), que no cambian
  · **Verifica:** los cinco comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. La portada solo lee dos rutas públicas ya existentes (`GET plans`, `GET auth/me`); no
  escribe en la base ni llama a un orquestador. Las pruebas simulan el SDK.
- **Riesgo de seguridad:** ninguno nuevo. `/` ya es pública en el middleware y `GET pack` ya es pública: los textos de
  venta son públicos por naturaleza. No hay ruta nueva (RO-118 no aplica).
- **Nivel esperado:** bajo para este RF (`capabase_core/src/types.ts` no está en `riesgo.reglas_proyecto`; el resto es
  pantalla común, el pack y pruebas). Lo subiría a alto tocar `capabase_core/src/engine/**`, `src/api/**`,
  `capausuario_nicho_juridico/middleware.ts` o `next.config.ts` (fuera de alcance). La tanda completa sale alta por
  otros RF (recepción §Riesgo previsible).
- **Riesgo de enlace:** «Contactar» lleva a `/contacto`, que crea RF-54 en el mismo bloque. Si RF-54 queda parcial o
  bloqueado, el enlace llega a una página inexistente (o, sin abrir el `matcher`, a `/entrar`): lo mira el bloque de
  integración (INT-1, navegación).
- **S1** · Quien ya tiene sesión y entra a `/` sigue yendo a `/inicio`, como hoy (`app/page.tsx:23-33`). RF-53 no lo
  cambia y es lo más simple (Notas del issue).
- **S2** · «Contactar» de la portada y de las tarjetas sin precio va a `/contacto`: es la página de contacto de RF-54,
  que además pide que el «Contactar» de `/precios` lleve allí (Spec §1.12 RF-54).
- **S3** · «Sin cifras de ahorro no comprobadas» se cumple con la regla más simple que se puede medir: los textos de
  venta no llevan ningún número ni porcentaje (C3). Los límites de cada plan los muestran las tarjetas desde el catálogo,
  no los textos.
- **S4** · El resguardo de datos solo afirma lo que ya describe `capabase_core/docs/PRIVACIDAD.md` (qué no se guarda,
  retención que elige el admin, exportación y baja); nada de certificaciones ni garantías que el producto no tenga. Lo
  revisa `revisor-ux`: no se puede medir con una prueba.
- **S5** · Orden de las secciones: el de la enumeración de RF-53 (C6). Títulos fijos de la pantalla común: solo «Planes»
  y «Preguntas frecuentes», ya usados en `/precios` (RF-42); los demás títulos vienen del pack.
- **S6** · Sin `venta` en el pack, la portada muestra solo lo genérico (C11): ningún texto inventado en la pantalla común.

## 7. Preguntas abiertas
- P1 · ¿La portada debe seguir llevando a `/inicio` a quien ya tiene sesión, o mostrarle también la página de venta? ·
  **Bloquea:** no · **Se resuelve con:** S1 (comportamiento actual de `app/page.tsx`); RF-53 no lo dice.

## 8. Fuera de la Spec
- Los textos exactos de venta (títulos, pasos, preguntas): la Spec fija los temas y la regla literal, no la redacción;
  los redacta el constructor dentro de C2 y C3 y los corrige `smorales-ia` en la revisión del PR.
- Logo, ilustración y conmutador de tema de la portada de hoy: RF-53 no los pide y no hay diseño de v0 (Notas del issue).
