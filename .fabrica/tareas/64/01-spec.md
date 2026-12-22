# Spec · bloque 5/7 · página de venta, contacto y textos legales (tarea 64)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-53 · C1». -->

- **Bloque:** 5/7 · **RF:** RF-53, RF-54, RF-55 · **Base:** no

---

<!-- 01-spec-RF-53.md -->
# Spec · tarea 64 · RF-53 · Página de venta (bloque 5 «página de venta, contacto y textos legales»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 5 de 7)
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, 22-dic-2026): RF-53 · P1 aplicada en C13; INT-1 · P1,
  INT-1 · P3 y RF-55 · P4 aplicadas en §3 y §6.

## 1. Objetivo
La portada pública `/` del nicho jurídico deja de ser una pantalla de acceso y pasa a ser una página de venta. Presenta el
producto, sus tres entregables, cómo funciona, la regla de la matriz y la aprobación, el resguardo de datos, los planes
visibles, preguntas frecuentes y los botones «Crear cuenta» y «Contactar». La ve quien todavía no tiene cuenta. Los textos
viven en el pack del nicho y la pantalla es común, así otro nicho puede tener la suya con sus propios textos.

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-53** (fila de la tabla, sin ⚠ en el mapa): portada pública del nicho jurídico con los tres entregables
  (escritura, cotejo del visto bueno e informe final), cómo funciona en pasos, la regla «la escritura sale de tu matriz;
  nada se envía sin tu aprobación», el resguardo de datos, los planes visibles (RF-42), preguntas frecuentes y los botones
  «Crear cuenta» y «Contactar». Los textos viven en el pack del nicho; sin cifras de ahorro no comprobadas ni testimonios
  inventados.
- Spec §1.9 · **RF-42**: planes visibles con precio o «A convenir», límites y botón «Crear cuenta» o «Contactar». Se
  reutiliza su tarjeta (`TarjetaPlan`) y sus textos de estado («Cargando planes», «No pudimos mostrar los planes»).
- Spec §1.12 · **RF-56**: «Los textos de RF-12, RF-30 y de las pantallas dicen `pack.branding.jobNoun` («operaciones»)».
  Las tarjetas de plan de la portada son una de esas pantallas (C18, C19).
- Spec §1.12 · **RF-57**: «Las pantallas muestran «{precio} + IVA»». `TarjetaPlan` ya lo muestra
  (`tarjeta-plan.tsx:35`); la portada lo hereda sin tocar la tarjeta (C18).
- Spec §1.12 · **RF-54** (misma tanda, bloque 5): `/contacto` es la página de contacto. Es el destino de «Contactar» (S1).
- Spec §1.9 · **RF-35**: los nichos montan las pantallas comunes por `@capabase/estructura/rutas/*`
  (`capa_estructura_sass/package.json:12`, `"./rutas/*": "./src/rutas/*.tsx"`).
- ADR-002 (lo común va al paquete común; el nicho solo aporta su pack) · ADR-045 (ningún término de un rubro en las
  pantallas comunes) · RO-99 (lo que se agrega no rompe pruebas viejas; la que cambia se lista en §4).
- Skill `stack-app`: primitivas de `capa_estructura_sass/src/ui/`, colores solo por variables de tema, 375 px sin
  desborde. Skill `reglas-proyecto`: sin exclamaciones ni nombres de proveedores de IA; mensajes canónicos del SDK.
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Páginas y formularios nuevos con los componentes de `@capabase/estructura` y a 375 px sin desborde; no hay diseño de
  v0»; «No uses precios reales».
- **Respuestas** (`issue.md` §Respuestas):
  - RF-53 · P1: «se acepta S1: quien ya tiene sesión sigue yendo a `/inicio`» (C13).
  - INT-1 · P3: `rutas/venta.tsx`, `publico/pagina-venta.tsx`, `rutas/contacto.tsx` y `publico/pagina-contacto.tsx` entran
    al §4 de RF-55, que pasa los enlaces legales al pie (§3 NO).
  - INT-1 · P1: RF-46 · C9 se reescribe para medir por nombre los casos que protege, sin exigir un `git diff` vacío; ya no
    choca con el cambio de `montaje.test.ts` de esta spec (§6).
  - RF-55 · P4: lo que dependa de un bloque parcial pasa a INT-1 (§6, dependencia de RF-56).
- Código medido (FA-48, 22-dic-2026; ningún bloque de la tanda construido todavía):
  - `capausuario_nicho_juridico/app/page.tsx`: hoy es una portada de acceso `"use client"` con textos fijos en el
    archivo, enlaces «Entrar» y «Crear la cuenta de mi estudio» y `api.me()` → `router.replace("/inicio")` si hay sesión
    (líneas 23-33). No muestra planes, entregables ni preguntas.
  - `capausuario_nicho_juridico/montaje.test.ts:108-117` › «C16 · la portada enlaza a entrar y crear cuenta» fija esos
    textos (`Crear la cuenta de mi estudio`, `id="acceso"`): con RF-53 cambia (§4).
  - `capausuario_nicho_juridico/app/entrar/page.tsx`: patrón de montaje: página de servidor que lee `pack.branding` de
    `@/lib/pack` y pasa los valores a `@capabase/estructura/rutas/entrar`.
  - `capabase_core/src/types.ts:245-255` (`PackBranding`): `productName`, `tagline?`, `jobNoun: { singular, plural }`,
    `locale?`, `lineasAcceso?`, `correoSoporte?`; sin textos de venta. `packInfo()`
    (`capabase_core/src/engine/capabase.ts:354`) entrega `branding` entero en `GET pack`: un campo nuevo de `branding`
    sale sin tocar el motor.
  - `capausuario_nicho_juridico/lib/pack.ts:302-305`: `branding.jobNoun` es `{ singular: "operación", plural: "operaciones" }`.
  - `capa_estructura_sass/src/publico/`: `CabeceraPublica` (ya trae «Entrar» y «Crear cuenta»), `PiePublico` (solo
    `productName`), `TarjetaPlan` (el nombre del plan es un `h2`; muestra «+ IVA» con precio; sus enlaces llevan
    `aria-label` «Crear cuenta con el plan …» y «Contactar por el plan …»; «trabajos al mes» fijo en `:44`),
    `PreguntasFrecuentes` (4 preguntas fijas de precios, sin props), `PaginaPrecios` y su contenedor;
    `src/comun/estados-lista.tsx` trae `useCarga` y `ListaError` («Reintentar» / «Reintentando…»).
  - `capausuario_nicho_juridico/middleware.ts:25`: la portada `/` ya es pública.
- Specs hermanas leídas (todas existen; 22-dic-2026):
  - `01-spec-RF-54.md` §3 SÍ: página `/contacto`, `POST contacto`, el `matcher` y «Contactar» de `/precios`; su §3 NO deja
    a esta spec el «Contactar» de la portada (→ #64 RF-53), que está en el SÍ de abajo.
  - `01-spec-RF-55.md` §3 SÍ: los enlaces «Términos de servicio» y «Política de privacidad» en el pie de la portada; con
    la Respuesta INT-1 · P3 su §4 suma `rutas/venta.tsx` y `pagina-venta.tsx`.
  - `01-spec-RF-56.md` §3 SÍ y §4: `TarjetaPlan` recibe la prop `jobNounPlural` (por omisión «trabajos») y `/precios` la
    pasa; su SÍ no nombra la portada (lo anota `01-spec-INT-1.md` §2). Por eso pasarla en la portada va al SÍ de esta spec.
  - `01-spec-RF-57.md` §3 NO: `tarjeta-plan.tsx` «ya muestra «+ IVA» y no se toca».
  - `01-spec-INT-1.md` §4: filas «solo si falta» sobre `rutas/venta.tsx`, `pagina-venta.tsx`, `venta-conectada.tsx` y
    `app/page.tsx` (enlaces legales y `jobNounPlural`); C11 y C16 usan el `venta` de prueba de §5 de esta spec.
  - Grep `→ #64` en `.fabrica/tareas/64/`: lo único dejado a RF-53 es el «Contactar» de la portada (`01-spec-RF-54.md:83`).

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
  proveedores de IA (S2, S3).
- Pantalla común `PaginaVenta` (por props) en `capa_estructura_sass/src/publico/`, con `CabeceraPublica` y `PiePublico`:
  1. portada: un solo `h1` con `venta.titulo`, `venta.bajada` y los enlaces «Crear cuenta» → `/crear-cuenta` y
     «Contactar» → `/contacto`;
  2. entregables: `h2` con su título y cada ítem con su título y texto;
  3. cómo funciona: `h2` con su título y los pasos en una lista ordenada (`<ol>`);
  4. la regla (`venta.regla`);
  5. resguardo: `h2` con su título y cada ítem;
  6. planes: `h2` «Planes» y una `TarjetaPlan` por plan visible, por `orden` ascendente, con `hrefContacto="/contacto"`;
  7. preguntas frecuentes con `PreguntasFrecuentes` y las preguntas de `venta.preguntas`.
- Unidad del pack en las tarjetas de la portada: `PaginaVenta` recibe la prop opcional `jobNounPlural` y la pasa a cada
  `TarjetaPlan` (la prop que crea RF-56 en el bloque 4); sin ella, la tarjeta usa su valor por omisión («trabajos»,
  `01-spec-RF-56.md` §4). El precio y «+ IVA» salen de la tarjeta tal como está (Spec RF-56 y RF-57; C18).
- Estados de la sección de planes: cargando («Cargando planes» con `role="status"`), error (`ListaError` con
  «No pudimos mostrar los planes», el mensaje tal como llega y «Reintentar») y sin planes visibles (la sección no se
  muestra). Las demás secciones se ven desde el inicio, porque sus textos llegan por props.
- Sin `venta` en el pack: `h1` con `productName`, `tagline` debajo si existe, los dos enlaces y los planes; sin las
  secciones 2 a 5 ni preguntas frecuentes (S5).
- `PreguntasFrecuentes` acepta una prop opcional `preguntas`; sin ella muestra las cuatro de hoy (la página `/precios`
  no cambia).
- Contenedor `PaginaVentaConectada` (`"use client"`): lee los planes con `api.plans()` (vía `useCarga`), «Reintentar»
  los vuelve a pedir, y si `api.me()` responde con una sesión hace `router.replace(hrefConSesion)`: quien ya tiene sesión
  sigue yendo a `/inicio`, como hoy (Respuesta RF-53 · P1).
- Punto de montaje `capa_estructura_sass/src/rutas/venta.tsx` (default export, props `productName`, `tagline?`,
  `venta?`, `hrefConSesion`, `jobNounPlural?`). La portada del jurídico (`app/page.tsx`) pasa a ser una página de servidor
  que lo monta con `pack.branding`, `hrefConSesion="/inicio"` y `jobNounPlural={pack.branding.jobNoun.plural}`, sin textos
  propios.
- `capausuario_nicho_juridico/montaje.test.ts` › «C16» se reescribe para la portada nueva (C14).

**NO**
- La página `/contacto`, su `POST contacto` y abrir `/contacto` en el `matcher` del middleware
  (→ #64 RF-54 · Spec §1.12 RF-54; `01-spec-RF-54.md` §3 SÍ). Aquí solo el enlace `href="/contacto"`.
- Los enlaces del pie a `/terminos` y `/privacidad`, y las props `hrefTerminos` y `hrefPrivacidad` de `rutas/venta.tsx`,
  `pagina-venta.tsx`, `venta-conectada.tsx` y `app/page.tsx` (→ #64 RF-55 · Spec §1.12 RF-55; `01-spec-RF-55.md` §3 SÍ y
  Respuesta INT-1 · P3). `PiePublico` no se toca aquí.
- Cambiar `TarjetaPlan` (`tarjeta-plan.tsx`): su prop `jobNounPlural` es de RF-56 (→ #64 RF-56 · Spec §1.12 RF-56;
  `01-spec-RF-56.md` §4) y su «+ IVA» ya existe (`01-spec-RF-57.md` §3 NO: «no se toca»).
- La semilla de planes (RF-10, RF-56) y cualquier precio: no se escriben cifras de planes en ningún texto.
- La portada del nicho genérico (`capausuario_nicho_generico/app/page.tsx`) y su `montaje.test.ts`.
- `PaginaPrecios`, `cargarPrecios`, `PaginaPreciosConectada`, `destinoContacto` y `rutas/precios.tsx` (los cambian
  RF-54, RF-55 y RF-56 en sus §4).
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
| `capausuario_nicho_juridico/app/page.tsx` | modificar | página de servidor que monta `@capabase/estructura/rutas/venta` con `pack.branding`, `hrefConSesion="/inicio"` y `jobNounPlural={pack.branding.jobNoun.plural}` |
| `capausuario_nicho_juridico/montaje.test.ts` | modificar | «C16 · la portada …» reescrito para la portada nueva (C14); los demás casos no cambian |
| `capa_estructura_sass/src/publico/pagina-venta.tsx` | crear | `PaginaVenta` por props, con `jobNounPlural?` hacia `TarjetaPlan` |
| `capa_estructura_sass/src/publico/venta-conectada.tsx` | crear | `PaginaVentaConectada`: `api.plans()`, `api.me()`, `router.replace` y `jobNounPlural?` hacia `PaginaVenta` |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | modificar | prop opcional `preguntas`; sin ella, las cuatro de hoy |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exporta `PaginaVenta`, `PaginaVentaConectada` y sus props |
| `capa_estructura_sass/src/rutas/venta.tsx` | crear | punto de montaje de la portada de venta |
| `capa_estructura_sass/src/publico/venta.test.tsx` | crear | C4 a C13, C18 y C19 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; en los tests, el «`venta` de prueba» es: `titulo` «Título de prueba», `bajada`
«Bajada de prueba», `entregables` = { «Entregables de prueba», ítems «Entregable uno/dos/tres» con texto «Texto
uno/dos/tres» }, `pasos` = { «Pasos de prueba», ítems «Paso uno», «Paso dos» }, `regla` «Regla de prueba»,
`resguardo` = { «Resguardo de prueba», ítem «Punto uno» }, `preguntas` = [{ «¿Pregunta uno?», «Respuesta uno» }]; los
planes son `A` («Plan A», visible, `orden` 2, `precioMensual` «49000», `limites` { `trabajosMes` 30, `miembros` 3 }),
`B` («Plan B», visible, `orden` 1, `precioMensual` «», `limites` { `trabajosMes` 10, `miembros` 1 }) y `C` («Plan C»,
`visible: false`, `orden` 0)):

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
  · **Respuesta:** issue.md §Respuestas RF-53 · P1 (quien ya tiene sesión sigue yendo a `/inicio`)
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C13 · con sesión va al inicio»
- **C14** · Dado el nicho construido · Cuando se lee `capausuario_nicho_juridico/app/page.tsx` · Entonces tiene `export
  default`, importa de `@capabase/estructura/rutas/venta` y de `@/lib/pack`, contiene `pack.branding`,
  `hrefConSesion="/inicio"`, `jobNounPlural=` y `jobNoun.plural`, y no contiene `"use client"`, `useEffect`, `useState`,
  `@capabase/core`, `matriz` ni `Crear la cuenta de mi estudio`
  · **Verifica:** `capausuario_nicho_juridico/montaje.test.ts` › «C16 · la portada monta la página de venta» (reemplaza al
  caso C16 de hoy, de RF-35; los demás casos del archivo quedan iguales)
- **C15** · Dado el bloque construido · Cuando se corren
  `grep -niE "jur[ií]dic|abogad|tribunal|demanda|notar[ií]|escritur|conservador|matriz|m[ée]dic|paciente|cl[ií]nic|inmobiliari|arriendo" capa_estructura_sass/src/publico/pagina-venta.tsx capa_estructura_sass/src/publico/venta-conectada.tsx capa_estructura_sass/src/publico/preguntas-frecuentes.tsx capa_estructura_sass/src/rutas/venta.tsx`
  y `grep -nE "¡|OpenAI|Anthropic|Claude|ChatGPT|GPT|Gemini|Mistral|DeepSeek|Copilot|lib/mock|setTimeout|setInterval" capa_estructura_sass/src/publico/pagina-venta.tsx capa_estructura_sass/src/publico/venta-conectada.tsx capa_estructura_sass/src/publico/preguntas-frecuentes.tsx capa_estructura_sass/src/rutas/venta.tsx`
  · Entonces ninguno imprime nada (código de salida 1): la pantalla común no trae términos del rubro ni la regla escrita
  a mano (ADR-045; los textos viven en el pack)
  · **Verifica:** los dos comandos. Sobre `preguntas-frecuentes.tsx` de hoy dan vacío (medido con Grep el 22-12-2026).
  Solo nombra los archivos de esta spec: los que crean RF-54 y RF-55 en `publico/` (contacto, textos legales) no entran
- **C16** · Dado el bloque construido · Cuando se corren
  `grep -nE "(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3})\b|#[0-9a-fA-F]{3,8}\b|(oklch|rgba?|hsla?)\(|-(secondary|popover|accent)(-foreground)?\b|(destructive|warning|success)-foreground" capa_estructura_sass/src/publico/pagina-venta.tsx capa_estructura_sass/src/publico/venta-conectada.tsx capa_estructura_sass/src/publico/preguntas-frecuentes.tsx capa_estructura_sass/src/rutas/venta.tsx`
  y `grep -nE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/publico/pagina-venta.tsx capa_estructura_sass/src/publico/venta-conectada.tsx capa_estructura_sass/src/publico/preguntas-frecuentes.tsx capa_estructura_sass/src/rutas/venta.tsx`
  · Entonces ninguno imprime nada: colores solo por las variables de tema y ningún ancho fijo de 100 px o más que desborde
  a 375 px (skill `stack-app` §Móvil; Notas del issue #64)
  · **Verifica:** los dos comandos. Sobre `preguntas-frecuentes.tsx` de hoy dan vacío (medido con Grep el 22-12-2026).
- **C17** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test` y `pnpm --filter capausuario_nicho_juridico typecheck` · Entonces los
  cinco terminan con código 0, incluidas las pruebas de RF-42 (`precios.test.tsx`, `precios-conectada.test.tsx`,
  `rutas/precios.test.tsx`)
  · **Verifica:** los cinco comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`)
- **C18** · Dado `PaginaVenta` con el `venta` de prueba, los planes `A` y `B` y `jobNounPlural="operaciones"` · Cuando se
  dibuja · Entonces el `article` «Plan A» contiene «30 operaciones al mes» y un elemento con el texto exacto «+ IVA»; el
  `article` «Plan B» contiene «10 operaciones al mes» y «A convenir», y no contiene «+ IVA»; dibujado otra vez sin
  `jobNounPlural`, el `article` «Plan A» contiene «30 trabajos al mes»
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C18 · tarjetas con la unidad del pack y + IVA»
- **C19** · Dado el simulado de C12 con `api.me` que rechaza con `ApiError(401, …)` y `api.plans` que resuelve [`A`] ·
  Cuando se dibuja la ruta `rutas/venta` (default export) con el `venta` de prueba, `hrefConSesion="/inicio"` y
  `jobNounPlural="operaciones"` · Entonces el `article` «Plan A» contiene «30 operaciones al mes»
  · **Verifica:** `capa_estructura_sass/src/publico/venta.test.tsx` › «C19 · la ruta pasa la unidad del pack»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. La portada solo lee dos rutas públicas que ya existen (`GET plans`, `GET auth/me`); no
  escribe en la base ni llama a un orquestador. Las pruebas simulan el SDK.
- **Riesgo de seguridad:** ninguno nuevo. `/` ya es pública en el middleware y `GET pack` ya es pública: los textos de
  venta son públicos por naturaleza. No hay ruta nueva (RO-118 no aplica).
- **Nivel esperado:** bajo para esta RF (`capabase_core/src/types.ts` no está en `riesgo.reglas_proyecto`; el resto es
  pantalla común, el pack y pruebas). Lo subiría a alto tocar `capabase_core/src/engine/**`, `src/api/**`,
  `capausuario_nicho_juridico/middleware.ts` o `next.config.ts` (fuera de alcance). La tanda completa sale alta por
  otras RF (recepción §Riesgo previsible).
- **Dependencia de bloques anteriores:** C18, C19 y el typecheck de C17 necesitan la prop `jobNounPlural` de
  `TarjetaPlan`, que crea RF-56 en el bloque 4 (`01-spec-RF-56.md` §4). Si el bloque 4 queda PARCIAL sin esa prop, lo que
  depende de ella pasa a INT-1 (Respuesta RF-55 · P4; `01-spec-INT-1.md` §4, fila «solo si falta» de `pagina-venta.tsx`).
- **Mismo bloque 5:** RF-55 toca `rutas/venta.tsx`, `pagina-venta.tsx` y `app/page.tsx` para el pie legal (Respuesta
  INT-1 · P3) y RF-54 crea `/contacto`; los tres archivos se comparten dentro del bloque y el constructor junta los cambios.
  Si RF-54 queda parcial o bloqueada, «Contactar» llega a una página inexistente (o, sin abrir el `matcher`, a
  `/entrar`): lo mira INT-1 (C11, navegación).
- **Prueba vieja que cambia:** el caso «C16 · la portada enlaza a entrar y crear cuenta» de `montaje.test.ts` cambia de
  nombre y de contenido (RO-99, §4). RF-46 · C9 ya no pide ese archivo sin cambios (Respuesta INT-1 · P1).
- **S1** · «Contactar» de la portada y de las tarjetas sin precio va a `/contacto`: es la página de contacto de RF-54,
  que además pide que el «Contactar» de `/precios` lleve allí (Spec §1.12 RF-54).
- **S2** · «Sin cifras de ahorro no comprobadas» se cumple con la regla más simple que se puede medir: los textos de
  venta no llevan ningún número ni porcentaje (C3). Los límites de cada plan los muestran las tarjetas desde el catálogo,
  no los textos.
- **S3** · El resguardo de datos solo afirma lo que ya describe `capabase_core/docs/PRIVACIDAD.md` (qué no se guarda,
  retención que elige el admin, exportación y baja); nada de certificaciones ni garantías que el producto no tenga. Lo
  revisa `revisor-ux`: no se puede medir con una prueba.
- **S4** · Orden de las secciones: el de la enumeración de RF-53 (C6). Títulos fijos de la pantalla común: solo «Planes»
  y «Preguntas frecuentes», ya usados en `/precios` (RF-42); los demás títulos vienen del pack.
- **S5** · Sin `venta` en el pack, la portada muestra solo lo genérico (C11): ningún texto inventado en la pantalla común.

## 7. Preguntas abiertas
Ninguna. La única de la versión anterior (RF-53 · P1, la portada con sesión) quedó contestada en `issue.md` §Respuestas y
está aplicada en C13.

## 8. Fuera de la Spec
- Los textos exactos de venta (títulos, pasos, preguntas): la Spec fija los temas y la regla literal, no la redacción;
  los redacta el constructor dentro de C2 y C3 y los corrige `smorales-ia` en la revisión del PR.
- Logo, ilustración y conmutador de tema de la portada de hoy: RF-53 no los pide y no hay diseño de v0 (Notas del issue).

---

<!-- 01-spec-RF-54.md -->
# Spec · tarea 64 · RF-54 · Contacto (tanda «cierre 2», bloque 5 «página de venta, contacto y textos legales»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 5/7 (con RF-53 y RF-55)
- **Vuelta con respuestas** (`issue.md` §Respuestas, 22-dic-2026): spec reescrita entera. Aplica RF-54 · P1, P2, P3 y P4
  (líneas 37–40) e INT-1 · P1, P2 y P3 (líneas 49–51). Ninguna pregunta queda abierta.

## 1. Objetivo
Un visitante sin cuenta puede escribir a quien opera el producto desde `/contacto`: deja nombre, correo, empresa,
teléfono opcional y mensaje. El núcleo guarda el mensaje, avisa por correo a los operadores, frena los envíos en masa
(5 por hora por IP y un campo trampa) y lo borra a los 12 meses. Los operadores ven los mensajes en la consola y los
marcan respondidos. El botón «Contactar» de `/precios` lleva a esta página. Lo común va al núcleo y a
`@capabase/estructura`, y cada nicho solo monta la página (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-54**: es la fuente del requisito y el mapa no la marca con ⚠. Se leyó por el mapa, línea 173.
- Spec §1.3 · **RF-05**: el texto literal «Demasiados intentos. Espera unos minutos y vuelve a intentar.» y la colección
  `intentos`. El 429 de contacto usa ese texto (Respuesta RF-54 · P4).
- Spec §1.11 · **RF-47**: el conteo por IP en `intentos`, con la IP resumida en SHA-256. `01-spec-RF-47.md` (bloque 2,
  se construye antes) lo expone como `pedidoPorIp(tipo, ip)` y su S10 dice que RF-54 agrega su tipo sobre ese método.
- Spec §1.7 · **RF-28**: la tarea diaria `limpieza`. Spec §1.9 · **RF-41** (consola del operador, con sus secciones)
  y **RF-42** (`/precios`, con su botón «Contactar»). RN-06: textos fijos, sobrios y sin exclamaciones.
- La respuesta RF-42 · P1 de la tarea #27 (`capa_estructura_sass/src/publico/cargar-precios.ts:23`, `destinoContacto`)
  mandaba «Contactar» a un `mailto:` o a `/crear-cuenta` porque no existía una página de contacto. RF-54 la reemplaza:
  ahora el botón va a `/contacto`.
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
  También pide páginas con los componentes de `@capabase/estructura` y sin desborde a 375 px.
- **Respuestas del responsable** (`issue.md` §Respuestas):
  - RF-54 · P1 (línea 37): los enlaces a `/terminos` y `/privacidad` desde contacto los toma la spec de RF-55 en su SÍ
    (§3 NO).
  - RF-54 · P2 (línea 38) e INT-1 · P2 (línea 50): RF-50 y RF-51 suman sus rutas públicas a las listas exactas de
    `integracion-cobro.test.ts` e `integracion-cuentas.test.ts`; esta spec suma solo `POST contacto` (C13).
  - RF-54 · P3 (línea 39): se aceptan los textos de S3, S4 y S10 (C2, C4, C8, C14, C15, C19).
  - RF-54 · P4 (línea 40): el 429 usa el texto de RF-05 (C6, C15).
  - INT-1 · P1 (línea 49): C21 mide por nombre los casos que protege, sin exigir un `git diff` vacío.
  - INT-1 · P3 (línea 51): `rutas/contacto.tsx` y `pagina-contacto.tsx` entran también al §4 de RF-55, para sus enlaces.
- RO-118: cada ruta nueva tiene su fila en `RUTAS` y su caso de aislamiento, y una pública que escribe en la base pasa
  por la comprobación CSRF. RO-110: el cuerpo se acota antes de leerlo. RO-106: los tres almacenes cumplen el mismo
  contrato. RO-99: las pruebas que fijan la lista de rutas públicas se listan en §4. RO-86: solo datos inventados.
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto) y
  `stack-app` (§Innegociables, §Móvil).
- Código medido (FA-48, 22-dic-2026). Nada de RF-54 existe todavía:
  - `Grep -i contact capabase_core/src` solo encuentra textos de `ai/gateway.ts` y `cobro/manual.ts`: no hay
    `POST contacto`, colección `contactos` ni rutas de contactos en la consola.
  - En `capa_estructura_sass/src/publico/precios-conectada.tsx:27` se arma `hrefContacto={destinoContacto(datos?.correoSoporte)}`.
  - En `capausuario_nicho_juridico/middleware.ts:25` el `matcher` deja fuera solo
    `entrar|crear-cuenta|acceso|precios|plataforma`, así que hoy `/contacto` sin sesión redirige a `/entrar`. El matcher
    del genérico (`capausuario_nicho_generico/middleware.ts`) es una lista de rutas protegidas y no intercepta
    `/contacto`.
  - Ninguno de los dos nichos tiene `app/contacto/page.tsx` (Glob `capausuario_nicho_*/app/contacto/**` vacío). Los dos
    montan `/precios` común, por eso la página se monta en ambos.
  - `Avisos.emitir` exige un `orgId` (`capabase_core/src/avisos/avisos.ts:142`) y un mensaje de contacto no tiene
    empresa. Ya existe un correo a operadores que no pasa por `avisos`: el de `TEXTO_ALTA_OPERADOR`
    (`capabase_core/src/plataforma/operadores.ts:168-170`).
  - Pruebas que fijan a mano las rutas públicas (RO-99):
    - `capabase_core/test/aislamiento.test.ts:344` (`PUBLICAS_PERMITIDAS`);
    - `capabase_core/test/integracion-cobro.test.ts:612` › «C8 · RUTAS final y rutas de máquina» (lista exacta);
    - `capabase_core/test/integracion-cuentas.test.ts:500` › «C10 · RUTAS trae las rutas de toda la tanda con su marca»
      (lista exacta).
  - Pruebas que fijan «Contactar» de `/precios`: `capa_estructura_sass/src/publico/precios-conectada.test.tsx:48`
    › «C16 · carga y muestra los planes» (`mailto:`) y `:68` › «C17 · sin correo de soporte ni días de prueba»
    (`/crear-cuenta`).
  - `capabase_core/test/tareas.test.ts` › «C23 · limpieza de tokens, sesiones e intentos» compara el detalle de
    `limpieza` con `toEqual({ tokens, sesiones, intentos })`. Por eso el borrado de contactos no agrega una clave a ese
    detalle (S8).
  - `capausuario_nicho_juridico/middleware.test.ts:16` › «C10 · matcher del jurídico» y
    `capausuario_nicho_generico/middleware.test.ts:16` › «C9 · matcher del genérico» no nombran `/contacto`: siguen en
    verde con el `matcher` nuevo.
- Specs hermanas (leídas el 22-dic-2026):
  - `01-spec-RF-47.md` (bloque 2): `pedidoPorIp`, S1 y S3 (ventana fija; qué cuenta), C14 (casos por nombre).
  - `01-spec-RF-50.md` y `01-spec-RF-51.md` (bloque 3): suman sus rutas a las dos listas exactas en su §4.
  - `01-spec-RF-53.md` (bloque 5): su «Contactar» de la portada va a `/contacto` (S2) y su NO deja `/contacto` a esta RF.
  - `01-spec-RF-55.md` (bloque 5): su §3 SÍ pide los enlaces legales «en `/contacto`» y su §4 modifica
    `capausuario_nicho_juridico/app/contacto/page.tsx`.
  - `01-spec-INT-1.md`: une C1, C2, C9, C13, C14 y C18 de esta spec; su C22 y C23 miden lo mismo que C21.
  - Grep `→ #64` en las specs de la tanda: ninguna deja algo a RF-54 fuera de lo que este SÍ ya trae.

## 3. Alcance
**SÍ**
- `POST contacto` (pública) recibe `{ nombre, correo, empresa, telefono?, mensaje, sitio? }`. Si todo está bien, guarda
  un registro en la colección global `contactos` y responde 200 `{ "mensaje": "Recibimos tu mensaje. Te respondemos por
  correo." }`.
- Validación en el servidor: nombre, correo válido, empresa y mensaje son obligatorios y el teléfono es opcional. Ante
  un error responde 400 con el texto del campo (S3) y no guarda nada.
- Aviso a los operadores: un correo a cada operador activo, con el asunto y el cuerpo de S4 y el enlace a la consola. No
  lleva el mensaje, el correo ni el teléfono de quien escribe. Si el correo falla, la respuesta al visitante no cambia.
- Límite de 5 envíos por hora por IP, con `pedidoPorIp("contacto", ip)` de RF-47: el conteo vive en `intentos` con la IP
  en SHA-256. El envío 6.º responde 429 con el texto de RF-05.
- Campo trampa `sitio`: si trae texto, el envío se descarta en silencio. Responde el mismo 200 y no guarda ni avisa.
- La ruta pasa por la comprobación CSRF (RO-118) y tiene un tope de cuerpo de 16 KB (RO-110).
- Consola: `GET plataforma/contacts` lista los mensajes, del más nuevo al más viejo, y
  `POST plataforma/contacts/:id/answered` marca uno como respondido. Las dos rutas exigen la sesión de operador.
- La tarea diaria `limpieza` borra los contactos con más de 12 meses.
- SDK: `api.contact(input)`, `api.plataforma.contacts()` y `api.plataforma.markContactAnswered(id)`.
- Página `/contacto` en `@capabase/estructura`, con `CabeceraPublica` y `PiePublico`, el formulario, la Regla D y la
  confirmación. Se monta en los dos nichos, y el middleware del jurídico la deja pública.
- «Contactar» de `/precios` lleva a `/contacto`: en la tarjeta del plan sin precio y en la lista vacía, haya o no correo
  de soporte.
- Sección «Contactos» de la consola: la lista y el botón «Marcar respondido».
- `capabase_core/docs/PRIVACIDAD.md` (qué se guarda y su plazo) y `capabase_core/docs/CONTRATO-UI.md` (la ruta pública).
- Sumar `POST contacto` a las tres listas de rutas públicas de las pruebas del núcleo (RO-99). Las rutas de RF-50 y
  RF-51 ya las suman sus specs (Respuesta RF-54 · P2).

**NO**
- Enlaces «Términos de servicio» y «Política de privacidad» en `/contacto`, aunque estén en archivos que esta spec crea
  (`pagina-contacto.tsx`, `rutas/contacto.tsx`, las dos `app/contacto/page.tsx`): los agrega RF-55 sobre lo que esta RF
  construye (→ #64 RF-55, bloque 5 · Spec §1.12 RF-55 · Respuestas RF-54 · P1 e INT-1 · P3). Comprobado en
  `01-spec-RF-55.md` §3 SÍ («en el pie de la portada `/` y en `/contacto`»).
- El botón «Contactar» de la portada de venta (→ #64 RF-53, bloque 5 · Spec §1.12 RF-53). Comprobado en
  `01-spec-RF-53.md` §2 y S2.
- Borrar o cambiar `destinoContacto` y sus pruebas (`precios.test.tsx`, `integracion/navegacion.test.tsx`). Queda sin
  uso en `/precios`, y quitarlo sería un refactor (S9).
- Mandar el aviso por la colección `avisos` o agregar un evento al catálogo de RF-29 o RF-30. Pide `orgId` y cambiaría
  las pruebas que cuentan eventos.
- Responder el mensaje desde la consola, guardar la IP, registrar «marcar respondido» en la bitácora de plataforma o
  pedir confirmación para marcar (S7).
- Cambiar `capausuario_nicho_juridico/middleware.test.ts`, `capausuario_nicho_generico/middleware.test.ts`,
  `capausuario_nicho_*/montaje.test.ts`, `capabase_core/test/tareas.test.ts` o `capausuario_nicho_generico/middleware.ts`:
  esta RF no los necesita (C21 mide sus casos por nombre).
- Sumar las rutas públicas de RF-50 o RF-51 a las listas exactas (→ #64 RF-50 y RF-51, bloque 3 · Spec §1.11 ·
  Respuesta INT-1 · P2). Comprobado en `01-spec-RF-50.md` §4 y `01-spec-RF-51.md` §4.
- Cambiar `pedidoPorIp` o los conteos de RF-47 más allá de agregar el tipo `"contacto"`.
- Dependencias nuevas, captcha o servicios externos.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/contactos.ts` | crear | clase `Contactos`: recibir (validación, trampa, guardar y avisar a los operadores), listar, marcar respondido, borrar los de más de 12 meses; tipo `Contacto` |
| `capabase_core/src/auth/intentos.ts` | modificar | tipo `"contacto"` en `pedidoPorIp` (de RF-47): 5 por hora por IP, en `intentos`, con la IP en SHA-256 |
| `capabase_core/src/avisos/textos.ts` | modificar | `TEXTO_CONTACTO_OPERADOR` (asunto y cuerpo de S4), fuera de `TEXTOS_AVISOS` |
| `capabase_core/src/engine/capabase.ts` | modificar | crear `contactos`; el cuerpo de `limpieza` llama además a `contactos.borrarViejos(ahora)` sin cambiar el detalle |
| `capabase_core/src/api/rutas.ts` | modificar | `pub("POST","contacto")`, `opr("GET","plataforma/contacts",true)`, `opr("POST","plataforma/contacts/:id/answered",true)` |
| `capabase_core/src/api/handler.ts` | modificar | las 3 acciones; en `POST contacto`: mismo origen, tope de 16 KB, `pedidoPorIp("contacto", ip)` y luego `contactos.recibir` |
| `capabase_core/src/client.ts` | modificar | `api.contact`, `api.plataforma.contacts`, `api.plataforma.markContactAnswered` |
| `capabase_core/src/client-types.ts` | modificar | exportar el tipo `Contacto` |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | fila «Contactos» en §2 y plazo de 12 meses en §4 |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila `POST contacto` en §3 |
| `capabase_core/test/contacto.test.ts` | crear | C1–C13 |
| `capabase_core/test/aislamiento.test.ts` | modificar | `POST contacto` en `PUBLICAS_PERMITIDAS` (RO-99, RO-118) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | «C8 · RUTAS final y rutas de máquina»: suma `POST contacto` a la lista de públicas (RO-99) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | «C10 · RUTAS trae las rutas de toda la tanda con su marca»: suma `POST contacto` a la lista de públicas (RO-99) |
| `capa_estructura_sass/src/publico/form-contacto.tsx` | crear | formulario por props (campos, trampa, errores, Regla D, confirmación) |
| `capa_estructura_sass/src/publico/pagina-contacto.tsx` | crear | `CabeceraPublica` + título + formulario + `PiePublico` |
| `capa_estructura_sass/src/publico/contacto-conectada.tsx` | crear | contenedor: `api.pack()` para el nombre del producto y `api.contact` |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exportar lo nuevo |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | modificar | `hrefContacto="/contacto"` |
| `capa_estructura_sass/src/publico/precios-conectada.test.tsx` | modificar | «C16 · carga y muestra los planes» y «C17 · sin correo de soporte ni días de prueba» esperan `/contacto` (C17 de esta spec) |
| `capa_estructura_sass/src/publico/contacto.test.tsx` | crear | C14–C16 |
| `capa_estructura_sass/src/rutas/contacto.tsx` | crear | punto de montaje de `/contacto` (`export default`) |
| `capa_estructura_sass/src/plataforma/secciones.ts` | modificar | sección y pantalla `contactos` («Contactos», al final del menú) |
| `capa_estructura_sass/src/plataforma/controlador.ts` | modificar | `cargarContactos()` y `marcarContactoRespondido(id)` |
| `capa_estructura_sass/src/plataforma/lista-contactos.tsx` | crear | lista responsiva con «Marcar respondido» |
| `capa_estructura_sass/src/plataforma/contenedor.tsx` | modificar | `SeccionContactos` |
| `capa_estructura_sass/src/plataforma/index.ts` | modificar | exportar `ListaContactos` |
| `capa_estructura_sass/src/plataforma/contactos.test.tsx` | crear | C19 |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | crear | monta `@capabase/estructura/rutas/contacto` |
| `capausuario_nicho_generico/app/contacto/page.tsx` | crear | monta `@capabase/estructura/rutas/contacto` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | agregar `contacto` a las públicas del `matcher` |
| `capausuario_nicho_juridico/contacto.test.ts` | crear | C18 (matcher y montaje del jurídico) |
| `capausuario_nicho_generico/contacto.test.ts` | crear | C18 (montaje del genérico; `/contacto` no interceptada) |

## 5. Criterios de aceptación
**Estándar.** Toda tarea los cumple y los mide `node scripts/fabrica/alcance.mjs verificar 64`, así que no se repiten
abajo:
- CE1: el diff solo trae archivos de §4 y de la carpeta de la tarea.
- CE2: ninguna línea agregada trae un secreto.
- CE3: `brain:check` termina sin errores.
- CE4: no aplica, porque la tarea no toca plantillas.

**Datos de las pruebas.** Son inventados (RO-86):
- Mensaje de prueba (`B`): `{ nombre: "Persona Prueba", correo: "persona@prueba.cl", empresa: "Estudio Prueba",
  telefono: "+56 9 0000 0000", mensaje: "Quiero una demostración." }`.
- IP `203.0.113.7`, otra IP `198.51.100.9`.
- Operadores: `olga@prueba.test` y `pablo@prueba.test` activos, `pedro@prueba.test` inactivo.
- Reloj falso de vitest con `T0 = 2026-12-01T12:00:00Z`.
- Correo simulado (`correo.enviar` es un espía) y `FileStore` en un directorio temporal. C7 corre además sobre
  `PostgresStore` (PGlite).
- `M` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.» y `OK` = «Recibimos tu mensaje. Te respondemos
  por correo.».

**Del cambio**
- **C1** · Dado `createHandlers(app)` y la colección `contactos` vacía · Cuando llega `POST /api/contacto` con `B` y
  `x-real-ip: 203.0.113.7` · Entonces responde 200 con `{"mensaje": OK}`. `contactos` tiene 1 registro con `nombre`,
  `correo`, `empresa`, `telefono` y `mensaje` iguales a `B`, un `id` y un `creado` ISO, y sin `respondido`.
  `JSON.stringify` del registro no contiene `203.0.113.7`. Con `B` sin `telefono` también responde 200 y el registro
  queda sin teléfono.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C1 · guarda el mensaje»
- **C2** · Dado los tres operadores de los datos y `productName` «Producto Prueba» · Cuando llega el `POST /api/contacto`
  de C1 · Entonces `correo.enviar` se llamó 2 veces, una con `para` `olga@prueba.test` y otra con `pablo@prueba.test`, y
  nunca con `pedro@prueba.test`. Cada llamada tiene `asunto` «Nuevo mensaje de contacto», y su `texto` contiene
  «Llegó un mensaje de contacto de Estudio Prueba en Producto Prueba. Revísalo en la consola:» y
  `/plataforma/contactos`, pero no contiene «Quiero una demostración.», `persona@prueba.cl` ni `+56 9 0000 0000`.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C2 · avisa a los operadores activos»
- **C3** · Dado `correo.enviar` que lanza un error · Cuando llega el `POST /api/contacto` de C1 · Entonces la respuesta
  sigue siendo 200 con `{"mensaje": OK}` y el registro queda guardado. Lo escrito con `console.error` no contiene
  `persona@prueba.cl` ni «Quiero una demostración.».
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C3 · el correo que falla no cambia la respuesta»
- **C4** · Dado `B` con un campo cambiado en cinco corridas · Cuando llega cada `POST /api/contacto` · Entonces responde
  400 con este `error`:
  - `nombre: "  "` → «Escribe tu nombre.»;
  - `correo: ""` → «Escribe tu correo.»;
  - `correo: "persona@"` → «Escribe un correo válido, por ejemplo nombre@empresa.cl.»;
  - `empresa: ""` → «Escribe el nombre de tu empresa.»;
  - `mensaje: ""` → «Escribe tu mensaje.».

  En las cinco corridas `contactos` sigue vacía y `correo.enviar` no se llamó.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C4 · campos obligatorios»
- **C5** · Dado `B` con `sitio: "https://spam.example"` · Cuando llega `POST /api/contacto` · Entonces responde 200 con
  `{"mensaje": OK}`, `contactos` sigue vacía y `correo.enviar` no se llamó. Con `sitio: ""` se guarda como en C1.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C5 · el campo trampa descarta sin avisar»
- **C6** · Dado 5 `POST /api/contacto` con `B` desde `203.0.113.7` entre T0 y T0+30 min, todos 200 · Cuando en T0+40 min
  llega el 6.º desde esa IP · Entonces responde 429 con `error` = `M`, `contactos` tiene 5 registros y
  `correo.enviar` no se llamó por el 6.º. El mismo envío desde `198.51.100.9` responde 200. En T0+60 min + 1 s, uno más
  desde `203.0.113.7` responde 200.
  · **Respuesta:** issue.md §Respuestas RF-54 · P4
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C6 · 5 por hora por IP»
- **C7** · Dado 2 `POST /api/contacto` desde `203.0.113.7` sobre `FileStore` y, en otra corrida, sobre `PostgresStore`
  · Cuando se lee `store.collection("intentos")` · Entonces hay al menos un registro, cada `id` cumple
  `/^[0-9a-f]{64}$/` y `JSON.stringify` de la colección no contiene `203.0.113.7`.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C7 · el conteo guarda la IP solo como huella»
- **C8** · Dado `POST /api/contacto` con `B` en dos corridas · Cuando la primera trae `origin: https://otro.example` con
  otro host, y la segunda trae `content-length: 20000` y un cuerpo de 20 000 bytes · Entonces la primera responde 403
  con `error` «Origen no permitido» y la segunda responde 413 con `error` «El mensaje es demasiado largo. Acórtalo y
  vuelve a enviarlo.». En ninguna de las dos se guarda nada ni se llama `correo.enviar`.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C8 · origen y tope del cuerpo»
- **C9** · Dado 2 contactos guardados, en T0 y en T0+1 h · Cuando se llama `GET /api/plataforma/contacts` con la cookie
  de operador de `olga@prueba.test`, luego sin cookie y luego con la cookie de sesión de una persona de una empresa ·
  Entonces la primera responde 200 con `items` de largo 2: primero el de T0+1 h, y cada ítem trae `id`, `nombre`,
  `correo`, `empresa`, `telefono`, `mensaje` y `creado`. La segunda y la tercera responden 401.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C9 · la consola lista los contactos»
- **C10** · Dado un contacto pendiente `c1` · Cuando el operador Olga llama `POST /api/plataforma/contacts/c1/answered`
  en T0+2 h y otra vez en T0+3 h · Entonces las dos responden 200. El registro queda con `respondido` igual a T0+2 h en
  ISO y `respondidoPor` igual al id de Olga, y la segunda llamada no cambia la fecha. Con `:id` = `no-existe` responde
  404 con `error` «No encontramos lo que buscas».
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C10 · marcar respondido»
- **C11** · Dado contactos con `creado` `2025-11-19T12:00:00Z` (A) y `2025-11-21T12:00:00Z` (B) · Cuando se corre
  `app.tareas.correr(new Date("2026-11-20T15:00:00Z"))` · Entonces `contactos` tiene solo B. El `detalle` de la entrada
  `limpieza` sigue con exactamente las claves `tokens`, `sesiones` e `intentos` (S8).
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C11 · se borran a los 12 meses»
- **C12** · Dado `fetch` simulado · Cuando se llaman `api.contact(B)`, `api.plataforma.contacts()` y
  `api.plataforma.markContactAnswered("a/b")` · Entonces las llamadas son `POST /api/contacto`, con cuerpo JSON igual a
  `B`, `GET /api/plataforma/contacts` y `POST /api/plataforma/contacts/a%2Fb/answered`. `contacts()` resuelve con el
  arreglo `items`.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C12 · SDK»
- **C13** · Dado `RUTAS` · Cuando se buscan las 3 rutas · Entonces:
  - `POST contacto` tiene `sesion: false` y no tiene `operador`;
  - `GET plataforma/contacts` y `POST plataforma/contacts/:id/answered` tienen `operador: true` y `sesion: true`.

  Además, `PUBLICAS_PERMITIDAS` de `aislamiento.test.ts`, la lista de «C8 · RUTAS final y rutas de máquina» de
  `integracion-cobro.test.ts` y la de «C10 · RUTAS trae las rutas de toda la tanda con su marca» de
  `integracion-cuentas.test.ts` traen `POST contacto` (cada `grep -c -F '"POST contacto"'` sobre esos tres archivos
  imprime un número ≥ 1; hoy imprimen 0), y `pnpm --filter @capabase/core test` termina con código 0.
  · **Respuesta:** issue.md §Respuestas RF-54 · P2
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C13 · rutas en la tabla», los tres `grep` y el comando
  `pnpm --filter @capabase/core test`
- **C14** · Dado `PaginaContacto` con `onEnviar` simulado · Cuando se dibuja y se pulsa «Enviar» con todo vacío ·
  Entonces se ve:
  - el título (`h1`) «Contacto»;
  - campos con etiqueta «Nombre», «Correo», «Empresa», «Teléfono (opcional)» y «Mensaje»;
  - los errores «Escribe tu nombre.», «Escribe tu correo.», «Escribe el nombre de tu empresa.» y «Escribe tu mensaje.»;
  - y `onEnviar` no se llamó.

  Con correo «persona@», el error es «Escribe un correo válido, por ejemplo nombre@empresa.cl.». El `textarea` de
  «Mensaje» tiene `maxLength` 4000 (S5).
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capa_estructura_sass/src/publico/contacto.test.tsx` › «C14 · campos y errores del formulario»
- **C15** · Dado el formulario lleno con `B` y `api.contact` simulado con una promesa controlada · Cuando se pulsa
  «Enviar» · Entonces:
  - mientras está en vuelo, el botón está deshabilitado y dice «Enviando…»;
  - al resolver, el formulario se reemplaza por el texto OK;
  - si la llamada falla con `ApiError(429, M)` o sin red, con «No hay conexión con el servidor. Revisa tu conexión e
    inténtalo de nuevo.», ese texto aparece junto al formulario, el botón vuelve a «Enviar» habilitado y los campos
    conservan lo escrito (Regla D).
  · **Respuesta:** issue.md §Respuestas RF-54 · P3 y P4
  · **Verifica:** `capa_estructura_sass/src/publico/contacto.test.tsx` › «C15 · enviar con feedback»
- **C16** · Dado el formulario dibujado · Cuando se busca `input[name="sitio"]` · Entonces existe dentro de un
  contenedor con la clase `hidden` y con `tabindex="-1"` y `autocomplete="off"`. Al enviar `B`, `api.contact` recibe
  `sitio: ""`.
  · **Verifica:** `capa_estructura_sass/src/publico/contacto.test.tsx` › «C16 · campo trampa oculto»
- **C17** · Dado `PaginaPreciosConectada` con `correoSoporte` «soporte@prueba.test» y, en otra corrida, sin correo de
  soporte · Cuando cargan los planes · Entonces el enlace «Contactar por el plan Inicial» tiene `href="/contacto"` en las
  dos corridas.
  · **Verifica:** `capa_estructura_sass/src/publico/precios-conectada.test.tsx` › «C16 · carga y muestra los planes» y
  › «C17 · sin correo de soporte ni días de prueba», con la expectativa de `href` cambiada a `/contacto`
- **C18** · Dado `capa_estructura_sass/src/rutas/contacto.tsx` y las dos páginas `app/contacto/page.tsx` · Cuando se
  leen y se consulta el `config` del middleware de cada nicho · Entonces:
  - `rutas/contacto.tsx` tiene `export default`;
  - cada `page.tsx` tiene `export default`, importa de `@capabase/estructura/rutas/contacto` y no contiene
    `"use client"` ni `@capabase/core`;
  - `unstable_doesMiddlewareMatch` del jurídico da `false` para `/contacto` y sigue dando `true` para `/avisos`;
  - `unstable_doesMiddlewareMatch` del genérico da `false` para `/contacto`.
  · **Verifica:** `capausuario_nicho_juridico/contacto.test.ts` › «C18 · contacto montado y público» y
  `capausuario_nicho_generico/contacto.test.ts` › «C18 · contacto montado y público»
- **C19** · Dado `ContenedorPlataforma` con `api.plataforma` simulado, el operador Olga y dos contactos (uno pendiente,
  uno con `respondido`) · Cuando se dibuja la pantalla `{ tipo: "contactos" }` · Entonces:
  - el menú tiene el enlace «Contactos» a `/plataforma/contactos`, después de «Operadores» y con
    `aria-current="page"`;
  - la sección tiene el encabezado «Contactos» y la descripción «Mensajes recibidos desde la página de contacto.»;
  - la lista muestra nombre, correo, empresa, teléfono, mensaje y fecha de cada uno, con «Pendiente» y «Respondido»;
  - solo el pendiente tiene «Marcar respondido».

  Al pulsarlo, el botón queda deshabilitado con «Marcando…», se llama `markContactAnswered(<id>)`, aparece el aviso
  «Mensaje marcado como respondido.» y la lista se vuelve a leer. Si la llamada falla sin red, «No hay conexión con el
  servidor. Revisa tu conexión e inténtalo de nuevo.» aparece junto al botón y este vuelve a «Marcar respondido»
  habilitado. Con la lista vacía se ven «Todavía no hay mensajes de contacto» y «Los mensajes que lleguen desde la
  página de contacto aparecerán aquí.». `resolverPantalla(["contactos"])` da `{ tipo: "contactos" }` y
  `hrefPlataforma({ tipo: "contactos" })` da `/plataforma/contactos`.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capa_estructura_sass/src/plataforma/contactos.test.tsx` › «C19 · sección Contactos de la consola»
- **C20** · Dado la rama terminada · Cuando se corren estos tres comandos:
  - `grep -c -F 'Contactos' capabase_core/docs/PRIVACIDAD.md`;
  - `grep -c -F '12 meses' capabase_core/docs/PRIVACIDAD.md`;
  - `grep -c -F 'POST contacto' capabase_core/docs/CONTRATO-UI.md`.

  Entonces cada uno imprime un número ≥ 1. Hoy los tres imprimen 0. Son archivos `.md`, por eso se usa `grep` y no
  vitest.
  · **Verifica:** los tres comandos y su salida.
- **C21** · Dado la rama terminada (y, en la tanda, lo que los otros bloques cambien en esos archivos) · Cuando se corren
  estos tres comandos:
  - `pnpm --filter @capabase/core exec vitest run test/tareas.test.ts`
  - `pnpm --filter capausuario_nicho_juridico exec vitest run middleware.test.ts`
  - `pnpm --filter capausuario_nicho_generico exec vitest run middleware.test.ts`

  y estas tres búsquedas por nombre de caso:
  - `grep -c -F 'it("C23 · limpieza de tokens, sesiones e intentos"' capabase_core/test/tareas.test.ts`
  - `grep -c -F 'it("C10 · matcher del jurídico"' capausuario_nicho_juridico/middleware.test.ts`
  - `grep -c -F 'it("C9 · matcher del genérico"' capausuario_nicho_generico/middleware.test.ts`

  · Entonces los tres comandos terminan con código 0 y cada búsqueda imprime `1` (hoy las tres imprimen `1`). Así se
  prueba que siguen en verde, con su nombre, los casos que protegen el detalle de `limpieza` (S8) y el `matcher` de los
  dos nichos con `/contacto` agregado, sin exigir un `git diff` vacío (RO-99; RF-46 · C9, RF-47 · C14).
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** los tres comandos (código 0) y las tres búsquedas (salida `1` cada una).

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - Se escriben dos colecciones globales: `contactos`, que es nueva, e `intentos`, que ya existe.
  - El borrado a los 12 meses no se puede deshacer, pero lo pide RF-54.
  - Quien escribe deja datos personales (nombre, correo, teléfono). No se guarda su IP, y el correo a los operadores no
    lleva esos datos (S4).
  - No hay orquestador. Las pruebas usan almacenes temporales y correo simulado, nunca la base de `dev` ni la de
    producción. Con código real, cada envío válido manda un correo a cada operador activo.
- **Riesgo de seguridad:**
  - Es una ruta pública que escribe. La protegen el mismo origen (C8), el tope de 16 KB (C8), los 5 envíos por hora por
    IP (C6) y el campo trampa (C5).
  - Un 429 puede frenar a una oficina entera detrás de una misma IP: es lo que pide RF-54.
  - Las rutas de la consola exigen la sesión de operador y la lista de IP de RF-14 (C9).
- **Riesgo de pruebas (RO-99):** las listas exactas de `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` las
  tocan también RF-50 y RF-51 (bloque 3, antes que este). El constructor suma `POST contacto` a lo que ya traigan, sin
  quitar sus rutas. `precios-conectada.tsx` lo modifica también RF-55 en este mismo bloque (enlaces legales).
- **Nivel esperado: alto.** Lo suben:
  - `capabase_core/src/api/handler.ts` y `rutas.ts` (`src/api/**`);
  - `capabase_core/src/auth/intentos.ts` (`src/auth/**`);
  - `capabase_core/src/engine/capabase.ts` (`src/engine/**`), todos por la skill `reglas-proyecto`;
  - `capausuario_nicho_juridico/middleware.ts`, el middleware de autenticación del contrato de riesgo.

  Nunca hay auto-merge.
- **S1** · `POST contacto` es la ruta de la Spec. Las de la consola usan inglés, como las demás de `plataforma/`
  (`plataforma/contacts`, `plataforma/contacts/:id/answered`) · Fuente: Spec RF-54 · `capabase_core/src/api/rutas.ts`.
- **S2** · Orden de la ruta: primero mismo origen (403) y tope de 16 KB (413). Después el límite por IP: cuenta todo
  envío que pasa esos dos, también los que terminan en 400 o los que caen en la trampa, y un 429 no suma. Al final van
  la trampa (200 sin efectos) y la validación (400). La ventana es fija desde el primer envío · Fuente: `issue.md:16` ·
  `01-spec-RF-47.md` S1 y S3.
- **S3** · Textos del servidor y del formulario (aceptados por el responsable). Los reutilizados de
  `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx`: «Escribe tu nombre.», «Escribe tu correo.», «Escribe un
  correo válido, por ejemplo nombre@empresa.cl.» y «Escribe el nombre de tu empresa.». Los nuevos: «Escribe tu
  mensaje.», «El mensaje es demasiado largo. Acórtalo y vuelve a enviarlo.», el título «Contacto», las etiquetas
  «Nombre», «Correo», «Empresa», «Teléfono (opcional)» y «Mensaje», y los botones «Enviar» y «Enviando…» · Fuente:
  Spec RF-54 (nombra los campos) · Respuesta RF-54 · P3.
- **S4** · El aviso es un correo directo a cada operador activo, como `alta_operador`. Asunto «Nuevo mensaje de
  contacto». Cuerpo «Llegó un mensaje de contacto de {empresa} en {producto}. Revísalo en la consola: {enlace}.», con
  `{enlace}` = `enlaceApp("/plataforma/contactos")`. El botón por omisión es «Abrir {producto}»
  (`capabase_core/src/avisos/correo.ts:118`). El correo no lleva el mensaje ni otros datos de contacto (minimización) ·
  Fuente: `capabase_core/src/plataforma/operadores.ts:168-170` · Respuesta RF-54 · P3.
- **S5** · El tope de cuerpo es de 16 KB y el `textarea` tiene `maxLength` 4000 · Fuente: RO-110.
- **S6** · El campo trampa se llama `sitio`. Va en un contenedor `hidden`, que no se ve ni recibe foco, así que no rompe
  la regla de etiqueta en cada campo visible de la skill `stack-app` §Móvil · Fuente: Spec RF-54 «campo trampa».
- **S7** · Marcar respondido guarda la fecha y el id del operador, se puede repetir sin cambiar la primera fecha, no pide
  confirmación porque no borra nada y no va a la bitácora de plataforma, que es de acciones sobre empresas, planes,
  cobros y operadores · Fuente: Spec RF-54 · `capabase_core/src/plataforma/bitacora.ts:1-8`.
- **S8** · «Se borran a los 12 meses» se mide en 12 meses de calendario desde `creado`, en UTC. El borrado corre en la
  tarea `limpieza` de RF-28. El detalle de esa tarea no suma la clave `contactos`, para que `tareas.test.ts` › «C23 ·
  limpieza de tokens, sesiones e intentos» siga en verde sin cambios (C21, RF-47 · C14) · Fuente: Spec RF-28 ·
  `capabase_core/test/tareas.test.ts`.
- **S9** · `destinoContacto` queda exportado y con sus pruebas, pero `/precios` ya no lo usa · Fuente: RO-99 (las
  pruebas viejas no se rompen) · §3 NO.
- **S10** · La sección «Contactos» va al final del menú de la consola, para no cambiar el orden de las otras siete que
  fija `consola.test.tsx` › «C25». Sus textos (aceptados por el responsable) están en C19 · Fuente: Spec RF-41 y RF-54
  · Respuesta RF-54 · P3.
- **S11** · Para no desbordar a 375 px se usan `TablaResponsiva`, que pasa a tarjetas, y el mismo marco que `/precios`.
  Lo revisa el robot de capturas del PR · Fuente: skill `stack-app` §Móvil.
- **S12** · `PaginaContacto` dibuja el `PiePublico` común. RF-55, en el mismo bloque, le agrega los enlaces legales
  (§3 NO); si RF-54 se construye primero, la página sale sin ellos y RF-55 los suma · Fuente: Respuestas RF-54 · P1 e
  INT-1 · P3 · `01-spec-RF-55.md` §3 SÍ.

## 7. Preguntas abiertas
- Ninguna. Las cuatro de la vuelta anterior las respondió el responsable: P1 en §3 NO y S12, P2 en C13, P3 en C2, C4,
  C8, C14, C15 y C19 (S3, S4, S10), y P4 en C6 y C15. La pregunta INT-1 · P1 que nombraba C21 está aplicada en C21.

## 8. Fuera de la Spec
- Nada: el issue no pide para RF-54 nada fuera de su fila de la Spec. Los textos de S3, S4 y S10 no están en la Spec y
  los fijó la Respuesta RF-54 · P3 (aprendizaje para la Spec).

---

<!-- 01-spec-RF-55.md -->
# Spec · tarea 64 · RF-55 · Términos y privacidad públicos (tanda «cierre 2», bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 5/7 (con RF-53 y RF-54)
- **Respuestas aplicadas** (`issue.md` §Respuestas, 22-dic-2026): RF-55 · P1, P2, P3 y P4; RF-50 · P2; RF-54 · P1;
  INT-1 · P1 e INT-1 · P3. La spec se rehízo entera con ellas; ninguna sigue abierta en §7.

## 1. Objetivo
Cualquier visitante del nicho jurídico puede leer los términos de servicio y la política de privacidad en `/terminos` y
`/privacidad`, con su versión y fecha, y con el aviso «Versión preliminar» mientras el responsable no los apruebe. Los
enlaza el pie de las páginas públicas (portada, precios y contacto). Quien crea una cuenta o acepta una invitación tiene
que aceptarlos (se guardan versión y fecha), y cuando la versión cambia, cada persona la acepta al volver a entrar. El
mecanismo vive en el núcleo y en `@capabase/estructura`; los textos, en el nicho (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-55** (fuente del requisito; sin ⚠ en el mapa). Leída por el mapa, línea 174: «`/terminos` y
  `/privacidad` muestran los textos del nicho, con versión y fecha, enlazados desde el pie, crear cuenta y contacto. Crear
  cuenta exige aceptarlos y guarda versión y fecha; cuando cambia la versión, cada persona la acepta al volver a entrar».
- Spec §1.12 RF-53 (portada) y RF-54 (`/contacto`): mismo bloque 5; sus páginas llevan el pie con los enlaces.
- Spec §1.11 RF-50 (ingreso con Google) y RF-51 (segundo factor), bloque 3. Spec §1.3 RF-04 (sesión de 14 días), RF-08
  (invitaciones) y RF-36 (pantallas de acceso). Spec §1.9 RF-42 (`/precios` y su pie).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-55 · P1: se aceptan los textos nuevos (formato de versión, texto del paso, «Aceptar y continuar» / «Aceptando…»);
    la fecha del borrador es 22 de diciembre de 2026 (C27).
  - RF-55 · P2: aceptar una invitación, con contraseña o con Google, muestra la misma casilla y guarda versión y fecha;
    sin aceptar, 400 y la invitación no se gasta (C10, C11, C24, C25).
  - RF-55 · P3: orden credenciales → términos → segundo factor → sesión (S4); lo une INT-1.
  - RF-55 · P4: lo que dependa de un bloque parcial pasa a INT-1 (S7).
  - RF-50 · P2: la casilla al crear cuenta con Google la toma esta spec (C8, C23).
  - RF-54 · P1: los enlaces de `/contacto` los toma esta spec (C17).
  - INT-1 · P3: `rutas/venta.tsx`, `publico/pagina-venta.tsx`, `rutas/contacto.tsx` y `publico/pagina-contacto.tsx` entran
    a §4 (C16, C17).
  - INT-1 · P1: el caso que protegía un `git diff` vacío se mide por nombre (C15).
- Specs hermanas leídas (22-dic-2026): `01-spec-RF-50.md` (§3 NO, 2.ª línea, «→ #64 RF-55»: casilla y `aceptaTerminos`
  en el alta con Google; C15 invitación con Google; S12 pack sin `legal`), `01-spec-RF-51.md` (S4: invitación y crear
  cuenta abren sesión como hoy), `01-spec-RF-52.md` (§3 NO: el paso de términos al entrar «→ #64 RF-55»),
  `01-spec-RF-53.md` (§3 NO: los enlaces del pie «→ #64 RF-55»; §4 crea `pagina-venta.tsx`, `venta-conectada.tsx` y
  `rutas/venta.tsx`), `01-spec-RF-54.md` (§3 NO: enlaces desde `/contacto` «→ #64 RF-55»; §4 crea `pagina-contacto.tsx`,
  `contacto-conectada.tsx` y `rutas/contacto.tsx`) y `01-spec-INT-1.md` (§3 SÍ «Estados» C3 y C4, «Navegación» C11–C13).
  Grep `→ #64 RF-55`: lo que dejan RF-50, RF-52, RF-53 y RF-54 está en el SÍ de abajo.
- Fuente visual (se adapta, no se copia lo simulado): `capa_estructura_sass/v0/acceso/components/estructura/acceso/form-crear-cuenta.tsx:54,103-123`
  (casilla y su error) y `capa_estructura_sass/v0/publico/components/estructura/publico/pie-publico.tsx:17-30` (enlaces del pie).
- Código medido (FA-48, 22-dic-2026; ningún bloque construido):
  - Nada de términos existe: Grep `terminos|aceptaTerminos` sin resultados en `capabase_core/src`, `capa_estructura_sass/src`
    y el nicho jurídico.
  - `POST auth/invitation/:token/accept` (`capabase_core/src/api/handler.ts:236-239`) llama a `Invitaciones.aceptar`
    (`capabase_core/src/cuentas/invitaciones.ts:97-109`), que gasta el token solo tras validar contraseña y correo.
    Invitar (`POST team`) exige el correo de quien invita confirmado (`capabase_core/src/engine/capabase.ts:554`).
  - `api.acceptInvitation(token, { name, password })` (`capabase_core/src/client.ts:138`); `TarjetaInvitacion`
    (`capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx`) y `PaginaInvitacion` (`src/acceso/paginas.tsx:163-203`).
  - **Guarda de rubro:** `capa_estructura_sass/src/paquete.test.ts:122-131` › «C19 · cero términos de rubro en el
    paquete» falla si un `.ts`/`.tsx` de `src/` que no es prueba contiene `\blegal` (sin distinguir mayúsculas). Por eso los
    archivos y textos del paquete no usan esa palabra (S9); la etiqueta «Información legal» del pie de v0 ya chocó en la
    tanda C (`01-spec-RF-42.md` de #27).
  - `capausuario_nicho_juridico/middleware.ts:25`: el `matcher` deja fuera `entrar|crear-cuenta|acceso|precios|plataforma`.
- RO-99 (lo que solo agrega no rompe pruebas viejas) · RO-86 (sin datos reales) · RO-106 (sin colección nueva: el dato va
  en el registro de la persona, que los tres almacenes guardan entero) · RO-118 (ninguna ruta nueva en `RUTAS`).
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto; las
  pruebas del núcleo van en `capabase_core/test/`) y `stack-app` (§Innegociables, §Móvil; el `middleware.ts` del nicho
  es riesgo alto). `plataforma-datos` y `plataforma-automatizacion` no tienen contenido para este proyecto.

## 3. Alcance
**SÍ**
- `Pack.legal` (opcional) en el núcleo: `version`, `fecha` (AAAA-MM-DD), `preliminar` y las secciones (título y
  párrafos) de `terminos` y de `privacidad`. Sin `pack.legal`, nada de esta RF se activa (el nicho genérico no cambia).
- Textos de partida del nicho jurídico en el pack: borrador con fecha 2026-12-22, `preliminar: true`, datos legales de la
  empresa en `______`.
- `/terminos` y `/privacidad` públicas en el nicho jurídico (el middleware no las intercepta): título, «Versión {version}
  · {fecha larga}», el aviso «Versión preliminar» solo con `preliminar: true`, y las secciones.
- Enlaces «Términos de servicio» y «Política de privacidad» en el pie público (`PiePublico`) de `/precios`, de la portada
  `/` y de `/contacto`, solo cuando el nicho pasa sus rutas (Respuestas RF-54 · P1 e INT-1 · P3).
- Crear cuenta (formulario y `POST auth/register`) y crear cuenta con Google (pantalla de empresa y
  `POST auth/google/cuenta`) exigen aceptar: casilla en la pantalla y `aceptaTerminos: true` en el cuerpo; se guarda
  `terminos: { version, fecha }` en la persona (Respuesta RF-50 · P2).
- Aceptar una invitación con contraseña (`TarjetaInvitacion` y `POST auth/invitation/:token/accept`) exige la misma
  casilla y `aceptaTerminos: true`; sin ella responde 400 y la invitación no se gasta (Respuesta RF-55 · P2).
- Aceptar una invitación con Google: el enlace «Continuar con Google» de la invitación solo sigue con la casilla marcada
  y lleva `terminos=1`; `GET auth/google` con `invitacion` y sin `terminos=1` responde 400 sin ir a Google; la vuelta
  que crea a la persona invitada guarda la versión (Respuesta RF-55 · P2).
- Al entrar con contraseña, si la versión guardada no es la del pack (o no hay ninguna), `POST auth/login` no abre sesión
  y responde `{ terminosPendientes: true }`; repetirlo con `aceptaTerminos: true` guarda la versión y sigue como siempre.
- Al entrar con Google en el mismo caso, la vuelta lleva a `/entrar?terminos=pendiente&volver=…`; aceptar ahí repite el
  ingreso con Google con `terminos=1`, y la vuelta guarda la versión y abre la sesión.
- Pantalla Entrar: el paso «Actualizamos los términos…» con «Aceptar y continuar» (Regla D en el camino de contraseña).
- SDK: `api.register`, `api.googleSignup` y `api.acceptInvitation` llevan `aceptaTerminos`; `api.login` acepta
  `{ aceptaTerminos }` y devuelve la sesión o `{ terminosPendientes: true }`.

**NO**
- Aprobar los textos (quitar «Versión preliminar», llenar los `______`): lo hace el responsable cambiando el pack, con un
  abogado si quiere (`capa_estructura_sass/06-plan-cierre-tandas.md` §5 A). La fábrica no redacta textos definitivos.
- Rehacer la portada `/`, sus planes o su contenedor (→ #64 RF-53, bloque 5 · Spec §1.12; `01-spec-RF-53.md` §3 SÍ): esta
  spec solo agrega los dos `href` opcionales y los pasa al pie.
- Construir `/contacto`, su formulario y `POST contacto` (→ #64 RF-54, bloque 5 · Spec §1.12; `01-spec-RF-54.md` §3 SÍ):
  esta spec solo agrega los dos `href` opcionales y los pasa al pie.
- Unir el paso de términos con el paso del segundo factor de RF-51 y con la vuelta de Google que pide el código (→ #64
  INT-1, bloque 7 · Spec §1.11 RF-51; `01-spec-INT-1.md` §3 SÍ «Estados», C3 y C4 · Respuesta RF-55 · P3). Esta spec solo
  fija el orden (S4).
- Cerrar las sesiones abiertas cuando cambia la versión: la Spec dice «al volver a entrar».
- Textos para el nicho genérico; cambiar `GET pack` / `PackInfo`; rutas nuevas en `RUTAS`; colecciones nuevas; una fila
  de bitácora por la aceptación; mostrar en la consola o en Configuración qué versión aceptó cada persona.
- Pedir la casilla en «Continuar con Google» de Entrar o de Crear cuenta: si el correo no tiene cuenta la pide la
  pantalla de empresa (C23); si la tiene, es un ingreso y pasa por el paso de C9.
- Dependencias nuevas; colores o componentes fuera de `capa_estructura_sass/src/ui/` (skill `stack-app`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `SeccionLegal`, `PackLegal`, `Pack.legal?`, `User.terminos?: { version, fecha }` |
| `capabase_core/src/engine/capabase.ts` | modificar | guardar la versión al crear cuenta (también con Google) y al aceptar una invitación; `login` con `aceptaTerminos` y el caso pendiente |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | guardar `terminos` en la persona que nace al aceptar (con contraseña o con Google) |
| `capabase_core/src/api/handler.ts` | modificar | exigir la aceptación en `auth/register`, `auth/google/cuenta` y `auth/invitation/:token/accept`; `aceptaTerminos` en `auth/login`; `terminos=1` en `auth/google` (obligatorio con `invitacion`) y su vuelta |
| `capabase_core/src/auth/google.ts` | modificar | llevar `terminos` en la cookie firmada del inicio (la crea RF-50, bloque 3) |
| `capabase_core/src/client.ts` | modificar | `register`, `googleSignup` y `acceptInvitation` con `aceptaTerminos`; `login` con opciones y respuesta pendiente |
| `capabase_core/test/terminos.test.ts` | crear | C1–C12 |
| `capa_estructura_sass/src/publico/pagina-condiciones.tsx` | crear | `PaginaCondiciones`: cabecera, título, versión y fecha, «Versión preliminar», secciones, pie |
| `capa_estructura_sass/src/publico/pie-publico.tsx` | modificar | `hrefTerminos?` y `hrefPrivacidad?`: con ambos, la navegación con los dos enlaces |
| `capa_estructura_sass/src/publico/pagina-precios.tsx` | modificar | pasar los dos `href` opcionales al pie |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales |
| `capa_estructura_sass/src/publico/pagina-venta.tsx` | modificar | pasar los dos `href` opcionales al pie (la crea RF-53 en este bloque) |
| `capa_estructura_sass/src/publico/venta-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales (la crea RF-53 en este bloque) |
| `capa_estructura_sass/src/publico/pagina-contacto.tsx` | modificar | pasar los dos `href` opcionales al pie (la crea RF-54 en este bloque) |
| `capa_estructura_sass/src/publico/contacto-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales (la crea RF-54 en este bloque) |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exportar `PaginaCondiciones` |
| `capa_estructura_sass/src/rutas/condiciones.tsx` | crear | punto de montaje de `/terminos` y `/privacidad` (`documento`, `productName`, `textos`) |
| `capa_estructura_sass/src/rutas/precios.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` |
| `capa_estructura_sass/src/rutas/venta.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` (la crea RF-53 en este bloque) |
| `capa_estructura_sass/src/rutas/contacto.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` (la crea RF-54 en este bloque) |
| `capa_estructura_sass/src/acceso/casilla-terminos.tsx` | crear | casilla «Acepto los términos y la política de privacidad» con sus enlaces y su error |
| `capa_estructura_sass/src/acceso/paso-terminos.tsx` | crear | paso de Entrar cuando la versión cambió |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | modificar | casilla solo con los dos `href`; `aceptaTerminos: true` en los datos |
| `capa_estructura_sass/src/acceso/form-empresa-google.tsx` | modificar | casilla solo con los dos `href` (la crea RF-50, bloque 3) |
| `capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx` | modificar | casilla solo con los dos `href`; `aceptaTerminos` en los datos; el enlace de Google exige la casilla y suma `terminos=1` |
| `capa_estructura_sass/src/acceso/boton-google.tsx` | modificar | solo si hace falta una prop `onClick` para frenar el enlace sin la casilla (lo crea RF-50, bloque 3) |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `ValoresAcceso` con los dos `href` opcionales; paso de términos en `PaginaEntrar`; `aceptaTerminos` en crear cuenta, Google e invitación |
| `capa_estructura_sass/src/acceso/index.ts` | modificar | exportar lo nuevo |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | leer `terminos=pendiente` de la consulta |
| `capa_estructura_sass/src/rutas/acceso.tsx` | modificar | solo si los tramos `google` e `invitacion` no reciben ya los dos `href` por `ValoresAcceso` |
| `capa_estructura_sass/src/publico/condiciones.test.tsx` | crear | C13–C17 |
| `capa_estructura_sass/src/acceso/terminos.test.tsx` | crear | C18–C25 |
| `capausuario_nicho_juridico/lib/legal.ts` | crear | textos de partida (borrador) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `legal` en el pack |
| `capausuario_nicho_juridico/app/terminos/page.tsx` | crear | monta `rutas/condiciones` con `documento="terminos"` |
| `capausuario_nicho_juridico/app/privacidad/page.tsx` | crear | monta `rutas/condiciones` con `documento="privacidad"` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `terminos` y `privacidad` fuera del `matcher` |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/precios/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` a la portada (la reescribe RF-53 en este bloque) |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` (la crea RF-54 en este bloque) |
| `capausuario_nicho_juridico/legal.test.ts` | crear | C27–C29 |

C26 se mide con un comando sobre `capa_estructura_sass/src/paquete.test.ts`, que no cambia.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos de las pruebas** (inventados, RO-86): pack de prueba con `legal = { version: "0.2", fecha: "2026-12-01",
preliminar: true, terminos: [{ titulo: "Uso del servicio", parrafos: ["Texto de prueba de términos."] }], privacidad:
[{ titulo: "Datos que guardamos", parrafos: ["Texto de prueba de privacidad."] }] }` (y otro igual sin `legal`); persona
`persona@prueba.cl`, contraseña `clave-prueba-1`, empresa «Empresa Prueba», `productName` «Producto Prueba»; invitada
`beto@prueba.cl` con rol `editor`: la invita Persona (admin) con `POST /api/team` después de confirmar su correo con
`POST /api/auth/verify` (invitar lo exige), y los dos tokens salen de los enlaces que anota el doble de correo; reloj fijo
en `2026-12-22T12:00:00.000Z`; `MemoryStore` o `FileStore` temporal; Google simulado con `fetch` reemplazado, como en
`01-spec-RF-50.md` §5 (variables `GOOGLE_CLIENT_ID=cliente-prueba`, `GOOGLE_CLIENT_SECRET=secreto-prueba`,
`CAPABASE_APP_URL=https://app.prueba.cl`; «vuelta válida» = `GET /api/auth/google/vuelta?code=codigo-prueba&state=<state del
inicio>` con la cookie del inicio). `ACEPTAR` = «Para crear la cuenta debes aceptar los términos y la política de
privacidad.».

**Del cambio**
*Núcleo* (`capabase_core/test/terminos.test.ts`)
- **C1** · Dado el pack con `legal` · Cuando se llama `POST /api/auth/register` con empresa, nombre, correo y contraseña
  válidos, una vez sin `aceptaTerminos` y otra con `aceptaTerminos: false` · Entonces las dos responden 400
  `{"error": ACEPTAR}`, sin `Set-Cookie`, y la colección `users` no tiene `persona@prueba.cl` ni `orgs` una empresa nueva
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C1 · crear cuenta sin aceptar»
- **C2** · Dado el pack con `legal` · Cuando se llama `POST /api/auth/register` con los mismos datos y
  `aceptaTerminos: true` · Entonces responde 201 con la cookie de sesión y la persona guardada tiene
  `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C2 · crear cuenta guarda versión y fecha»
- **C3** · Dado el pack sin `legal` · Cuando se llama `POST /api/auth/register` sin `aceptaTerminos` y, con la sesión de
  Persona y su correo confirmado, se invita a `beto@prueba.cl` y se llama `POST /api/auth/invitation/<token>/accept` con
  `{"name":"Beto Prueba","password":"clave-prueba-2"}` · Entonces las dos responden 201 con la cookie de sesión y ninguna
  de las dos personas tiene la clave `terminos`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C3 · sin textos del pack no cambia nada»
- **C4** · Dado `persona@prueba.cl` con `terminos.version` `"0.1"` (y, en otra corrida, sin la clave `terminos`) y el
  pack en `"0.2"` · Cuando se llama `POST /api/auth/login` con la contraseña correcta y sin `aceptaTerminos` · Entonces
  responde 200 con el cuerpo exacto `{"terminosPendientes":true}`, sin `Set-Cookie`; la colección `sesiones` no suma
  registros; `lastLoginAt` y `terminos` de la persona no cambian
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C4 · versión cambiada no abre sesión»
- **C5** · Dado C4 · Cuando se llama `POST /api/auth/login` con la contraseña correcta y `aceptaTerminos: true` · Entonces
  responde 200 con la sesión y la cookie de sesión (`Max-Age=1209600`); la persona queda con `terminos`
  `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`; y un `POST /api/auth/login` siguiente sin `aceptaTerminos`
  responde 200 con la cookie de sesión
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C5 · aceptar al volver a entrar»
- **C6** · Dado C4 · Cuando se llama `POST /api/auth/login` con la contraseña `otra-clave-1` y `aceptaTerminos: true` ·
  Entonces responde 401 `{"error":"El correo o la contraseña no coinciden"}` y `terminos.version` sigue en `"0.1"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C6 · contraseña errada no acepta»
- **C7** · Dado `persona@prueba.cl` con `terminos` `{ "version": "0.2", "fecha": "2026-12-05T10:00:00.000Z" }` · Cuando
  se llama `POST /api/auth/login` con la contraseña correcta y sin `aceptaTerminos` · Entonces responde 200 con la cookie
  de sesión y `terminos.fecha` sigue en `"2026-12-05T10:00:00.000Z"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C7 · misma versión entra sin pedir nada»
- **C8** · Dado el pack con `legal`, el ingreso con Google activo y un alta pendiente de Google para `persona@prueba.cl`
  (`01-spec-RF-50.md` C10) · Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa Prueba"}` · Entonces
  responde 400 `{"error": ACEPTAR}` y no crea persona ni empresa; y con `{"orgName":"Empresa Prueba","aceptaTerminos":true}`
  responde 201 con la cookie de sesión y la persona tiene `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`
  · **Respuesta:** issue.md §Respuestas RF-50 · P2
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C8 · crear cuenta con Google exige aceptar»
- **C9** · Dado el ingreso con Google activo y `persona@prueba.cl` con el correo confirmado y `terminos.version` `"0.1"` ·
  Cuando la vuelta válida llega tras `GET /api/auth/google?volver=%2Foperaciones%2Fabc` · Entonces responde 303 con
  `Location` de ruta `/entrar` y consulta `terminos=pendiente` y `volver=/operaciones/abc`, sin cookie de sesión y con
  `terminos` sin cambio; y cuando la vuelta llega tras `GET /api/auth/google?terminos=1&volver=%2Foperaciones%2Fabc`,
  responde 303 a `/operaciones/abc` con la cookie de sesión y la persona queda con `terminos.version` `"0.2"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C9 · entrar con Google con versión cambiada»
- **C10** · Dado el pack con `legal` y la invitación vigente de `beto@prueba.cl` · Cuando se llama
  `POST /api/auth/invitation/<token>/accept` con `{"name":"Beto Prueba","password":"clave-prueba-2"}` (y, en otra
  corrida, con `"aceptaTerminos":false`) y después con `{"name":"Beto Prueba","password":"clave-prueba-2","aceptaTerminos":true}`
  · Entonces:
  - las llamadas sin aceptar responden 400 `{"error": ACEPTAR}`, sin `Set-Cookie`; `users` no tiene `beto@prueba.cl` y
    `GET /api/auth/invitation/<token>` sigue respondiendo 200;
  - la llamada con `aceptaTerminos: true` responde 201 con la cookie de sesión; Beto queda con rol `editor` y `terminos`
    `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`; y `GET /api/auth/invitation/<token>` responde 410.

  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C10 · aceptar una invitación exige los términos»
- **C11** · Dado el pack con `legal`, el ingreso con Google activo, la invitación vigente de `beto@prueba.cl` y el token
  del ID de Google con `email` `beto@prueba.cl` y `sub` `sub-b` · Cuando se llama
  `GET /api/auth/google?invitacion=<token>&volver=%2Finicio` y después
  `GET /api/auth/google?invitacion=<token>&terminos=1&volver=%2Finicio` seguido de su vuelta válida · Entonces:
  - la primera responde 400 `{"error": ACEPTAR}`, sin `Location` ni `Set-Cookie`; `fetch` no se llamó y
    `GET /api/auth/invitation/<token>` sigue respondiendo 200;
  - la segunda responde 302 o 303 a la autorización de Google, y su vuelta responde 303 a `/inicio` con la cookie de
    sesión; Beto queda con rol `editor`, `googleSub` `sub-b` y `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`;
    y `GET /api/auth/invitation/<token>` responde 410.

  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C11 · invitación con Google exige los términos»
- **C12** · Dado `fetch` simulado · Cuando se llaman `api.login("persona@prueba.cl", "clave-prueba-1")`,
  `api.login("persona@prueba.cl", "clave-prueba-1", { aceptaTerminos: true })`, `api.register({ orgName: "Empresa
  Prueba", name: "Persona Prueba", email: "persona@prueba.cl", password: "clave-prueba-1", aceptaTerminos: true })`,
  `api.googleSignup("Empresa Prueba", true)` y `api.acceptInvitation("tok-inv", { name: "Beto Prueba", password:
  "clave-prueba-2", aceptaTerminos: true })` · Entonces los cuerpos enviados son, en orden,
  `{"email":"persona@prueba.cl","password":"clave-prueba-1"}`, el mismo con `"aceptaTerminos":true`, el de registro con
  `"aceptaTerminos":true`, `{"orgName":"Empresa Prueba","aceptaTerminos":true}` y
  `{"name":"Beto Prueba","password":"clave-prueba-2","aceptaTerminos":true}` (este último a
  `/api/auth/invitation/tok-inv/accept`); y `api.login` resuelve con `{ terminosPendientes: true }` cuando la respuesta
  trae ese cuerpo
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C12 · SDK con aceptaTerminos»

*Páginas públicas* (`capa_estructura_sass/src/publico/condiciones.test.tsx`)
- **C13** · Dado la ruta `capa_estructura_sass/src/rutas/condiciones.tsx` con `productName` «Producto Prueba» y el `legal`
  de prueba en `textos` · Cuando se dibuja con `documento="terminos"` y luego con `documento="privacidad"` · Entonces la
  primera muestra un encabezado de nivel 1 «Términos de servicio», el texto «Versión 0.2 · 1 de diciembre de 2026», el
  texto «Versión preliminar», un encabezado «Uso del servicio» y «Texto de prueba de términos.»; la segunda, el
  encabezado de nivel 1 «Política de privacidad», «Datos que guardamos» y «Texto de prueba de privacidad.»; y con
  `preliminar: false` ninguna muestra «Versión preliminar»
  · **Respuesta:** issue.md §Respuestas RF-55 · P1 (formato de la versión)
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C13 · página de términos o privacidad»
- **C14** · Dado `PiePublico` con `productName` «Producto Prueba», `hrefTerminos="/terminos"` y
  `hrefPrivacidad="/privacidad"` · Cuando se dibuja · Entonces dentro de una navegación con nombre accesible «Términos y
  privacidad» hay un enlace «Términos de servicio» a `/terminos` y uno «Política de privacidad» a `/privacidad`; y sin los
  dos `href`, el pie no contiene «Términos» ni «Política de privacidad» y no tiene ninguna navegación
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C14 · pie con los dos enlaces»
- **C15** · Dado la ruta `Precios` con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` y el SDK simulado ·
  Cuando se dibuja · Entonces el `footer` tiene los dos enlaces de C14; y, sobre el código construido,
  `pnpm --filter @capabase/estructura exec vitest run src/publico/precios.test.tsx src/acceso/paginas.test.tsx` termina con
  código 0 y cada uno de estos tres `grep -c -F` imprime `1` (hoy los tres imprimen `1`):
  - `'it("C8 · cabecera y pie sin enlaces legales"' capa_estructura_sass/src/publico/precios.test.tsx`;
  - `'it("C13 · crear cuenta con cuatro campos y sin casilla"' capa_estructura_sass/src/acceso/paginas.test.tsx`;
  - `'it("C29 · aceptar la invitación abre la sesión"' capa_estructura_sass/src/acceso/paginas.test.tsx`.

  Así se mide que, sin los dos `href`, `/precios`, crear cuenta y la invitación siguen como hoy (RO-99), aunque otros
  bloques cambien `paginas.test.tsx`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C15 · precios pasa los enlaces al pie», el
  `vitest` y los tres `grep` citados
- **C16** · Dado la ruta `@capabase/estructura/rutas/venta` (default export) con `productName` «Producto Prueba», el
  `venta` de prueba de `01-spec-RF-53.md` §5, `hrefConSesion="/inicio"`, `api.me` que rechaza con `ApiError(401, …)` y
  `api.plans` que resuelve `[]` · Cuando se dibuja con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"`, y otra
  vez sin ellos · Entonces la primera tiene en el `footer` la navegación «Términos y privacidad» con los dos enlaces de
  C14; la segunda tiene `footer` y no contiene «Términos» ni «Política de privacidad» en él
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C16 · la portada enlaza los dos textos»
- **C17** · Dado la ruta `@capabase/estructura/rutas/contacto` (default export) con `api.pack` simulado («Producto
  Prueba») · Cuando se dibuja con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"`, y otra vez sin ellos ·
  Entonces la primera muestra el `h1` «Contacto» y, en el `footer`, la navegación «Términos y privacidad» con los dos
  enlaces de C14; la segunda muestra el `h1` «Contacto» y su `footer` no contiene «Términos» ni «Política de privacidad»
  · **Respuesta:** issue.md §Respuestas RF-54 · P1 e INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C17 · contacto enlaza los dos textos»

*Acceso* (`capa_estructura_sass/src/acceso/terminos.test.tsx`)
- **C18** · Dado `PaginaCrearCuenta` con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` · Cuando se llenan
  los cuatro campos con datos válidos, la casilla queda sin marcar y se pulsa «Crear cuenta» · Entonces aparece una
  casilla (`role="checkbox"`) con la etiqueta «Acepto los términos y la política de privacidad», cuyo «términos» enlaza a
  `/terminos` y «política de privacidad» a `/privacidad`; bajo ella se muestra ACEPTAR; y `api.register` no se llamó
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C18 · crear cuenta pide la casilla»
- **C19** · Dado C18 con la casilla marcada · Cuando se pulsa «Crear cuenta» · Entonces se llama `api.register` con
  `{ orgName, name, email, password, aceptaTerminos: true }`; mientras no resuelve, el botón está deshabilitado y dice
  «Creando cuenta…»; si rechaza con `ApiError(400, ACEPTAR)`, ese texto aparece junto al formulario y el botón vuelve a
  «Crear cuenta» habilitado; y sin los dos `href`, la pantalla no muestra casilla y `api.register` se llama sin la clave
  `aceptaTerminos`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C19 · crear cuenta envía la aceptación»
- **C20** · Dado `PaginaEntrar` con los dos `href` y `api.login` que resuelve `{ terminosPendientes: true }` · Cuando la
  persona escribe correo y contraseña y pulsa «Entrar» · Entonces se muestra «Actualizamos los términos de servicio y la
  política de privacidad. Para continuar, revísalos y acéptalos.», con enlaces a `/terminos` y `/privacidad`, y el botón
  «Aceptar y continuar»; `router.replace` no se llamó
  · **Respuesta:** issue.md §Respuestas RF-55 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C20 · paso de términos al entrar»
- **C21** · Dado C20 · Cuando se pulsa «Aceptar y continuar» · Entonces se llama `api.login` con el mismo correo, la misma
  contraseña y `{ aceptaTerminos: true }`; mientras no resuelve, el botón está deshabilitado y dice «Aceptando…», y sigue
  así tras resolver con una sesión hasta `router.replace` con el destino de siempre; si rechaza sin red, se muestra «No
  hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» y el botón vuelve a «Aceptar y continuar»
  habilitado (Regla D)
  · **Respuesta:** issue.md §Respuestas RF-55 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C21 · aceptar y entrar con feedback»
- **C22** · Dado la ruta `Entrar` con el ingreso con Google activo, los dos `href` y la consulta
  `terminos=pendiente&volver=/operaciones/abc` · Cuando se dibuja · Entonces muestra el texto de C20 y un enlace
  «Aceptar y continuar» cuyo `href` tiene ruta `/api/auth/google` y consulta `terminos=1` y `volver=/operaciones/abc`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C22 · paso de términos tras Google»
- **C23** · Dado la pantalla de empresa de Google (tramo `google` de la ruta `Acceso`) con los dos `href` y «Empresa
  Prueba» escrito · Cuando se pulsa «Crear cuenta» con la casilla sin marcar y luego marcada · Entonces la primera vez
  muestra ACEPTAR sin llamar a `api.googleSignup`, y la segunda llama `api.googleSignup("Empresa Prueba", true)`
  · **Respuesta:** issue.md §Respuestas RF-50 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C23 · empresa con Google pide la casilla»
- **C24** · Dado `PaginaInvitacion` con `token="tok-inv"`, los dos `href`, `api.invitation` que resuelve la invitación
  vigente de `beto@prueba.cl` y «Beto Prueba» y `clave-prueba-2` escritos · Cuando se pulsa «Aceptar invitación» con la
  casilla sin marcar y después marcada · Entonces:
  - la primera vez se ve la casilla «Acepto los términos y la política de privacidad» con sus enlaces a `/terminos` y
    `/privacidad`, bajo ella ACEPTAR, y `api.acceptInvitation` no se llamó;
  - la segunda llama `api.acceptInvitation("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2", aceptaTerminos: true })`;
    mientras no resuelve, el botón está deshabilitado y dice «Aceptando…»; si rechaza con `ApiError(400, ACEPTAR)`, ese
    texto aparece junto al formulario y el botón vuelve a «Aceptar invitación» habilitado (Regla D).

  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C24 · aceptar la invitación pide la casilla»
- **C25** · Dado `TarjetaInvitacion` vigente con `hrefGoogle="/api/auth/google?invitacion=tok-inv&volver=%2Finicio"` y
  los dos `href` · Cuando se hace clic en el enlace «Continuar con Google» con la casilla sin marcar, y después se marca
  la casilla · Entonces el primer clic queda sin navegar (`fireEvent.click` devuelve `false`) y se ve ACEPTAR; con la
  casilla marcada, el `href` del enlace tiene ruta `/api/auth/google` y consulta `invitacion=tok-inv`, `volver=/inicio` y
  `terminos=1`, y un clic no se frena; y sin los dos `href`, no hay casilla y el `href` es exactamente el `hrefGoogle` dado
  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C25 · invitación con Google pide la casilla»

*Paquete sin términos de rubro*
- **C26** · Dado el bloque construido · Cuando se corren
  `pnpm --filter @capabase/estructura exec vitest run src/paquete.test.ts` y
  `grep -rliE --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' '\blegal' capa_estructura_sass/src`
  · Entonces el `vitest` termina con código 0 («C19 · cero términos de rubro en el paquete» pasa) y el `grep` no imprime
  nada (hoy no imprime nada): los archivos nuevos del paquete no usan esa palabra (S9, ADR-045)
  · **Verifica:** los dos comandos citados

*Nicho jurídico* (`capausuario_nicho_juridico/legal.test.ts`)
- **C27** · Dado `pack.legal` de `capausuario_nicho_juridico/lib/pack.ts` · Cuando se lee · Entonces `preliminar` es
  `true`; `version` no está vacía; `fecha` es exactamente `"2026-12-22"`; `terminos` y `privacidad` tienen al menos una
  sección cada uno; el texto unido de cada uno contiene «Razón social: ______», «RUT: ______» y «Domicilio: ______»; y
  ninguno contiene «!», «¡» ni coincide con `/\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Llama|Copilot|DeepSeek)\b/i`
  · **Respuesta:** issue.md §Respuestas RF-55 · P1 (fecha del borrador)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C27 · textos de partida en borrador»
- **C28** · Dado el `config` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueba con
  `unstable_doesMiddlewareMatch` · Entonces `/terminos` y `/privacidad` no se interceptan y `/inicio` sí
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C28 · páginas de términos y privacidad públicas»
- **C29** · Dado el nicho jurídico · Cuando se leen sus páginas · Entonces `app/terminos/page.tsx` y
  `app/privacidad/page.tsx` importan `@capabase/estructura/rutas/condiciones` y contienen `pack.legal`; y
  `app/crear-cuenta/page.tsx`, `app/entrar/page.tsx`, `app/acceso/[...ruta]/page.tsx`, `app/precios/page.tsx`,
  `app/page.tsx` y `app/contacto/page.tsx` contienen `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` (hoy los
  cinco archivos que existen dan 0 coincidencias)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C29 · enlaces desde el pie, crear cuenta, invitación y contacto»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe `terminos` en el registro de la persona (`users`) al crear cuenta, al aceptar una
  invitación y al aceptar al entrar; es un campo nuevo y opcional, sin migración. Tras el despliegue, toda persona de `dev`
  (también el usuario de demostración) tendrá que aceptar en su próximo ingreso, porque nadie tiene versión guardada.
  Ninguna escritura al orquestador (no hay). Pruebas con almacén temporal y Google simulado; nunca la base de `dev` ni de
  producción.
- **Riesgo de seguridad:** la aceptación solo se guarda con la contraseña correcta (C6), con un token de invitación
  vigente (C10) o tras una vuelta de Google válida (C9, C11); `terminos=1` viaja en la cookie firmada del inicio de RF-50,
  no en la vuelta. La exigencia vive en las rutas (`POST auth/register`, `auth/google/cuenta`, `auth/invitation/:token/accept`
  y `GET auth/google` con invitación) y se mide antes de gastar el token (C10, C11).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` (`src/api/**`), `capabase_core/src/auth/google.ts`
  (`src/auth/**`), `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`) y
  `capausuario_nicho_juridico/middleware.ts` (middleware de autenticación). Nunca auto-merge.
- **Choques con otras specs de la tanda (técnicos, se reportan; esta spec no las edita):**
  - `01-spec-INT-1.md` C11 y C12 buscan la navegación «Información legal»; aquí se llama «Términos y privacidad» (S9).
    La reescritura de INT-1 con las respuestas debe usar ese nombre.
  - `01-spec-INT-1.md` §5 «Datos comunes» hace entrar a Beto y a Lía «por invitación aceptada con contraseña» con el pack
    con `legal`: con la Respuesta RF-55 · P2 esa llamada necesita `aceptaTerminos: true` (C10).
  - `01-spec-INT-1.md` §4 lista como «solo si falta» `rutas/venta.tsx`, `pagina-venta.tsx`, `venta-conectada.tsx`,
    `rutas/contacto.tsx`, `pagina-contacto.tsx`, `contacto-conectada.tsx`, `app/page.tsx` y `app/contacto/page.tsx` para los
    enlaces del pie: con la Respuesta INT-1 · P3 los hace esta spec (C16, C17, C29).
- **S1** · Una sola versión y fecha para los dos textos: la Spec dice «con versión y fecha» y «cuando cambia la versión»,
  en singular. Aprobar = el responsable cambia `preliminar` a `false` en el pack (Spec RF-55, «hasta que el responsable
  los apruebe»; `capa_estructura_sass/06-plan-cierre-tandas.md` §5 A).
- **S2** · Los «datos legales de la empresa» son razón social, RUT y domicilio (C27); el resto del borrador lo redacta el
  constructor a partir de lo que el producto hace (`capabase_core/docs/PRIVACIDAD.md`), sin datos reales (RO-86) y sin
  nombres de modelos ni proveedores de IA (skill `reglas-proyecto`).
- **S3** · Literales: «Términos de servicio», «Política de privacidad», la casilla y ACEPTAR salen de la fuente visual v0
  (§2); «Versión preliminar», de la Spec; «Creando cuenta…», «Aceptar invitación», «Aceptando…» (de la invitación) y el
  mensaje sin red, del código y del SDK. El formato «Versión {version} · {fecha}» (con `formatoFechaLarga` de
  `capa_estructura_sass/src/lib/formato.ts`), el texto del paso de C20, «Aceptar y continuar» y «Aceptando…» los aceptó
  la Respuesta RF-55 · P1. ACEPTAR vale también para la invitación: «ahí nace la cuenta de esa persona» (Respuesta RF-55 · P2).
- **S4** · Orden al entrar, con contraseña o con Google: credenciales → términos → segundo factor (RF-51) → sesión; con
  términos pendientes no se emite el `challenge`. Lo une INT-1 (Respuesta RF-55 · P3; `01-spec-INT-1.md` C3 y C4).
- **S5** · Con invitación y Google, `terminos=1` es obligatorio en el inicio aunque el correo de Google ya tenga cuenta
  (entonces la vuelta es un ingreso y guarda la versión, como C9); el inicio no sabe el correo todavía. Fuente: Respuesta
  RF-55 · P2 («con contraseña o con Google»); `01-spec-RF-50.md` S6.
- **S6** · Sin `pack.legal` (nicho genérico y paquetes de prueba del núcleo) no se exige ni se guarda nada (C3, C19, C25):
  las pruebas viejas que llaman `register`, `login` o `acceptInvitation` siguen igual (RO-99), también `google.test.ts` de
  RF-50 (su S12). Las del nicho jurídico que llaman `app.register` directo (`tests/flujo-escritura.test.ts`,
  `tests/informe-final.test.ts`, `tests/muestra.test.ts`) no pasan por la ruta: la exigencia vive en las rutas, no en el
  motor.
- **S7** · Los bloques 3 (RF-50, RF-51) y las páginas de RF-53 y RF-54 se construyen antes que esta RF o en su mismo
  bloque; `auth/google.ts`, `form-empresa-google.tsx`, `boton-google.tsx`, `pagina-venta.tsx`, `pagina-contacto.tsx`, sus
  contenedores y rutas, y `app/contacto/page.tsx` ya existen al construir. Si alguno queda parcial, los criterios que
  dependen de él (C8, C9, C11, C16, C17, C22, C23, C25 y la parte de C29) pasan a INT-1 (Respuesta RF-55 · P4).
- **S8** · 375 px sin desborde: la página de términos o privacidad usa el mismo ancho y cabecera/pie de `/precios`, y la
  navegación del pie envuelve sus enlaces (`flex-wrap`, como v0); lo mira el robot de capturas del PR (skill `stack-app`
  §Móvil).
- **S9** · En `capa_estructura_sass/src/` (fuera de las pruebas) no se escribe la palabra «legal»: la guarda de rubro de
  `src/paquete.test.ts` (C19, ADR-045) la rechaza. Por eso el componente y la ruta se llaman `PaginaCondiciones` y
  `rutas/condiciones`, la prop es `textos` y la navegación del pie se llama «Términos y privacidad» en vez de «Información
  legal» de v0. El núcleo (`Pack.legal`, `PackLegal`) y el nicho no tienen esa guarda.

## 7. Preguntas abiertas
Sin preguntas abiertas: RF-55 · P1–P4, RF-50 · P2, RF-54 · P1, INT-1 · P1 e INT-1 · P3 quedaron respondidas en
`issue.md` §Respuestas y aplicadas en §3, §4, C8, C10, C11, C13, C15–C17, C20, C21, C23–C25 y C27, y en S4 y S7.

## 8. Fuera de la Spec
- Ver o exportar qué versión aceptó cada persona (consola, Configuración o `org/export`).
- Un flujo de aprobación de los textos desde la consola (hoy se aprueba cambiando el pack).
- Textos de términos y privacidad del nicho genérico.
- Avisar por correo a las personas cuando cambia la versión.
- La casilla al aceptar una invitación no está en la Spec (dice «crear cuenta»): viene de la Respuesta RF-55 · P2, que
  manda sobre esta spec; el responsable puede llevarla a la Spec (RF-55) cuando la versione.
