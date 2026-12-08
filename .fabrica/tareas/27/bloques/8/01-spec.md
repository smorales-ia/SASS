# Spec · bloque 8/9 · precios (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-42 · C1». -->

- **Bloque:** 8/9 · **RF:** RF-42 · **Base:** no

---

<!-- 01-spec-RF-42.md -->
# Spec · tarea 27 · RF-42 · Página de precios (bloque 8 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 8/9 «precios» (depende del bloque 1: RF-34 y RF-35, y del bloque 2: RF-36) · **Rehecha con:** `issue.md` §Respuestas (06-12)

## 1. Objetivo
Una persona sin sesión abre `/precios` en cualquiera de los dos nichos y ve los planes visibles del catálogo con su
nombre, su descripción, su precio mensual o «A convenir» y sus límites. Cada plan trae el botón «Crear cuenta» o «Contactar».
Arriba ve los días de prueba que entrega el núcleo. «Contactar» abre un correo al soporte del nicho, si lo tiene. Hoy la
ruta solo es un punto de montaje (RF-35) y ninguna pantalla muestra `GET plans`. La pantalla sale de `v0/publico`,
adaptada al paquete `@capabase/estructura` y conectada al SDK del núcleo.

## 2. Contexto (fuentes)
- **Spec §1.9 · RF-42**: `/precios` pública con los planes visibles (precio o «A convenir», límites, botón «Crear cuenta»
  o «Contactar»), «según `v0/publico`». Leída por el mapa (fila RF-42 → línea 143). Sin ⚠ en el mapa.
- **Spec §1.9 · RF-34** (paquete, primitivas de `src/ui/`, contenedores que usan el SDK, se adapta `v0/` sin copiar lo
  simulado, móvil a 375 px, textos RN-06) y **RF-35** (los nichos re-exportan `/precios` desde
  `@capabase/estructura/rutas/precios`): bloque 1 de esta tanda.
- **Spec §1.4 · RF-10**: `GET plans` (pública) entrega los planes visibles ordenados, con `id`, `nombre`, `descripcion`,
  `precioMensual` (texto CLP o vacío), `limites { trabajosMes, miembros }`, `visible` y `orden`. **RF-11**:
  `CAPABASE_DIAS_PRUEBA`. **Spec §1.6 · RF-20**: el cobro manual se pide con sesión de una empresa.
- **Spec §1.1 · RN-07** (planes, precios, límites y días de prueba son datos, no constantes; sin precio = «A convenir») ·
  **RN-05** (montos CLP en texto canónico; skill `reglas-proyecto` «Montos») · **RN-06** (textos sobrios, sin «!» ni
  nombres de modelos o proveedores de IA).
- **ADR-034** (pantallas comunes en `@capabase/estructura`) · **ADR-045** (cero términos de rubro en el paquete).
  RO: ninguna aplica.
- **Respuestas** (`issue.md` §Respuestas), que mandan sobre la spec anterior:
  - **RF-42 · P1**: «Contactar» abre `mailto:` a `branding.correoSoporte` (RF-36 · P3). Si el nicho no lo tiene, va a
    `/crear-cuenta`.
  - **RF-42 · P2**: sí a la línea de días de prueba, igual que RF-36 · P2, con `diasPrueba` de `GET plans`. Con 0 o sin el
    dato, no se muestra.
  - **RF-42 · P3**: sin enlaces de términos ni de privacidad por ahora (igual que RF-36 · P1).
  - **RF-36 · P2** y **RF-36 · P3**: el bloque 2 suma `diasPrueba` a `GET plans` y `correoSoporte` a `pack.branding`.
  - **INT-1 · P1**: el archivo de página del nicho importa su pantalla del paquete y la exporta, pasando solo valores del
    nicho.
  - **INT-1 · P2**: `jsdom` y Testing Library los suma el bloque 1; las pruebas de pantalla usan jsdom.
  - **INT-1 · P3**: `use-accion` y el botón con gerundio viven en `src/comun/` y los formatos en `src/lib/formato.ts`. El
    primer bloque que los necesita los crea y los siguientes los reutilizan.
  - **RF-34 · P1**: lista de variables de color permitidas.
  - Regla común de las respuestas: un dato nuevo del núcleo entra solo si es un campo o una ruta de lectura chica.
- Fuente visual (RF-42 «según `v0/publico`»), en `capa_estructura_sass/v0/publico/components/estructura/publico/`:
  - `pagina-precios.tsx`: filtro y orden `:48-51`, singular de «día» `:53`, título y línea de prueba `:66-69`, carga
    `:101-114`, vacío `:116-133`, error y reintento `:135-176`;
  - `tarjeta-plan.tsx` `:16-98`, `cabecera-publica.tsx` `:12-38`, `preguntas-frecuentes.tsx` `:5-49` y
    `pie-publico.tsx` `:12-33`.

  Además: `capa_estructura_sass/v0/publico/lib/formato.ts` (`formatoCLP`, `formatoNumero`) y el prompt del grupo,
  `capa_estructura_sass/04-prompts-v0.md` §8 (líneas 282-301). Los textos literales de los criterios salen de esos archivos.
- Diseño de referencia, no normativo: `capa_estructura_sass/01-diseno-construccion.md` §7.1, §13.1 («errores del núcleo tal
  como vienen»), §13.2 (`/precios` pública) y la estructura `src/publico/` y `src/rutas/` (líneas 69-73).
- Specs hermanas medidas:
  - `01-spec-RF-35.md` crea `capa_estructura_sass/src/rutas/precios.tsx` con `notFound()` y
    `capausuario_nicho_{generico,juridico}/app/precios/page.tsx`. En la tabla de su C5, `/precios` no recibe valores del
    nicho («—»). El `matcher` no intercepta `/precios`.
  - `01-spec-RF-34.md`: 22 primitivas, entre ellas `Accordion`, `Button` y `Skeleton` (C6). Su S2: las pruebas de pantalla
    declaran `// @vitest-environment jsdom`. Sus C18–C21 recorren todo `src/`.
  - `01-spec-RF-36.md` §3 y §4:
    - `GET plans` responde `{ items, diasPrueba }` (C5);
    - `api.trialDays()` (C6);
    - `PackBranding.correoSoporte?` en `GET pack` (C7);
    - `src/comun/piezas.tsx` con `BotonAccion` y `src/comun/use-accion.ts` con `useAccion`.

    Su NO deja `api.plans()` a los bloques 5 y 8 y su S5 dice que RF-42 puede reutilizar `trialDays()`.
  - `01-spec-RF-39.md`: crea `api.plans()` si falta (C1) y suma `formatoCLP` y `formatoNumero` a `src/lib/formato.ts`.
    Su NO deja `/precios` a RF-42.
  - Grep `→ #27`: lo único que otras specs dejan a este bloque es `api.plans()` (RF-36 §3 NO) y las pantallas (RF-34 §3
    NO), y los dos están en el SÍ.
- **Código medido (FA-48), 07-dic-2026:**
  - `capa_estructura_sass/src/` no existe: lo crea el bloque 1.
  - `capabase_core/src/client.ts` tiene `api.pack()` (línea 82), pero no tiene `api.plans()` ni `api.trialDays()`.
  - `GET pack` y `GET plans` son públicas (`capabase_core/src/api/rutas.ts:26,35`).
  - `PackBranding` (`capabase_core/src/types.ts:245`) todavía no tiene `correoSoporte`: lo suma el bloque 2.
  - Ningún nicho tiene páginas de términos, privacidad pública ni contacto (Glob `capausuario_nicho_*/app/**/page.tsx`).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- SDK `@capabase/core/client`: `api.plans()` → `GET /plans`, resuelve con el arreglo `items`. Si el bloque 5 (RF-39) ya lo
  agregó con el mismo endpoint, se reutiliza sin cambios (FA-125). `api.pack()` y `api.trialDays()` (bloque 2) se
  reutilizan sin cambios.
- Componentes por props en `capa_estructura_sass/src/publico/`, adaptados de `v0/publico`: `CabeceraPublica`,
  `TarjetaPlan` y `TarjetaPlanSkeleton`, `PreguntasFrecuentes`, `PiePublico` y `PaginaPrecios`, con los estados de carga,
  error con «Reintentar» y vacío.
- `PaginaPrecios` recibe `productName`, `diasPrueba`, `planes`, `hrefInicio`, `hrefEntrar`, `hrefCrearCuenta`,
  `hrefContacto`, `cargando?`, `error?` y `onReintentar?`.
- Línea de días de prueba bajo el título «Planes» (Respuesta RF-42 · P2): «Empieza con {n} días de prueba con todas las
  funciones. No pedimos tarjeta.», con «día» si `n` es 1. Solo si `n > 0`.
- Precio con `formatoCLP` sobre el texto (`"49000"` → «$49.000», `""` → «A convenir»), sin convertirlo a número (RN-05).
  Límites con `formatoNumero` (es-CL). Los dos salen de `src/lib/formato.ts` (Respuesta INT-1 · P3).
- Filtro y orden en la pantalla como en v0: solo `visible: true`, por `orden` ascendente (aunque `GET plans` ya lo hace).
- «Reintentar» con `BotonAccion` de `src/comun/piezas.tsx` y el estado en vuelo con `useAccion` de
  `src/comun/use-accion.ts` (Respuesta INT-1 · P3; Regla D). En vuelo, el botón queda deshabilitado con «Reintentando…».
  Al terminar vuelve a «Reintentar». Si el reintento falla, el aviso muestra el mensaje nuevo tal cual.
- `cargarPrecios(sdk)` lee `sdk.pack()`, `sdk.plans()` y `sdk.trialDays()` y devuelve
  `{ productName, correoSoporte, planes, diasPrueba }`.
  - Un error de `pack` o de `plans` sale tal cual (diseño §13.1).
  - Si `trialDays` falla, `diasPrueba` es 0 y no hay error: sin el dato, la línea no se muestra (Respuesta RF-42 · P2).
- `destinoContacto(correoSoporte)` devuelve `mailto:<correo>` si el correo es un texto no vacío y, si no, `/crear-cuenta`
  (Respuesta RF-42 · P1). El resultado es el `hrefContacto` de la tarjeta sin precio y de la lista vacía.
- Contenedor cliente `PaginaPreciosConectada` en `src/publico/precios-conectada.tsx`.
  - Al montarse llama a `cargarPrecios(api)` y dibuja `PaginaPrecios` con `hrefInicio="/"`, `hrefEntrar="/entrar"`,
    `hrefCrearCuenta="/crear-cuenta"` y `hrefContacto = destinoContacto(correoSoporte)`.
  - «Reintentar» vuelve a llamar a `cargarPrecios(api)`.
- El módulo de ruta `capa_estructura_sass/src/rutas/precios.tsx` deja de llamar a `notFound()` y dibuja
  `PaginaPreciosConectada`. No recibe valores del nicho: la tabla de C5 de RF-35 no le asigna ninguno.
- Preguntas frecuentes con los cuatro textos exactos del prompt §8.
- Textos según RN-06 y sin términos de rubro (ADR-045). Sin anchos que desborden a 375 px (RF-34). Solo variables de color
  que existen en los dos nichos (Respuesta RF-34 · P1).

**NO**
- Montar la ruta: `capausuario_nicho_{generico,juridico}/app/precios/page.tsx`, `exports` `./rutas/*` del paquete y el
  `matcher` que deja `/precios` pública (→ #27 bloque 1 · Spec §1.9 RF-35). Esos archivos no se tocan aquí. Si el bloque 1
  no los dejó, se anota como pendiente.
- Primitivas de `src/ui/`, `package.json`, `tsconfig.json`, configuración de pruebas del paquete (`jsdom`, Testing
  Library), `src/index.ts` y dependencias (→ #27 bloque 1 · Spec §1.9 RF-34 · Respuesta INT-1 · P2). Si falta una
  primitiva (`Accordion`, `Button` con `asChild` y variantes `outline`/`ghost`, `Skeleton`), se anota como pendiente.
- `diasPrueba` en `GET plans`, `correoSoporte` en `PackBranding`, `api.trialDays()` y las piezas de `src/comun/` (→ #27
  bloque 2 · Spec §1.9 RF-36 · Respuestas RF-36 · P2, P3 e INT-1 · P3). Aquí se reutilizan sin cambios. Si falta algo, se
  anota como pendiente.
- El selector de planes de `/configuracion/plan` y contratar desde la app (→ #27 bloque 5 · Spec §1.9 RF-39).
- Los enlaces «Términos de servicio» y «Política de privacidad» del pie (`pie-publico.tsx:17-30`). Entran con la RF de
  páginas legales (Respuesta RF-42 · P3). El pie queda con el nombre del producto y sin la etiqueta «Información legal»
  (choca con RF-34 C19).
- Que los nichos llenen `correoSoporte` en su `lib/pack.ts`: lo completa el responsable después (Respuesta RF-36 · P3).
- `hrefCrearCuentaPlan` de v0 (`/crear-cuenta?plan=<id>`): crear cuenta (RF-36) no lee ese parámetro.
- Cambios en `capabase_core/src/api/**`, `plataforma/**`, `engine/**` o `types.ts`: lo que hace falta del núcleo lo deja
  el bloque 2.
- Copiar `lib/mock.ts`, `app/demo/**`, `esperar`, temporizadores o el aviso «Planes cargados.» de la demo
  (`app/demo/publico/precios/error/page.tsx:26`).
- Un segundo `useAccion`, botón con gerundio, `formatoCLP` o `formatoNumero` fuera de `src/comun/` y `src/lib/formato.ts`
  (Respuesta INT-1 · P3).
- Enlazar `/precios` desde la portada o la navegación de un nicho (la Spec no lo pide): §8.
- `capabase_core/docs/CONTRATO-UI.md` (diseño §14, no la Spec).

## 4. Archivos a tocar
Las carpetas siguen al diseño (`src/publico/`, `src/rutas/`, líneas 69-73), a RF-35 (`src/rutas/precios.tsx`) y a la
Respuesta INT-1 · P3 (`src/lib/formato.ts`; `src/comun/` se reutiliza sin tocarlo).

| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | `api.plans()` solo si el bloque 5 no lo agregó; si existe, no se toca |
| `capabase_core/test/client-precios.test.ts` | crear | C1 (`fetch` simulado) |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | (lo crean los bloques 4 y 5) suma `formatoCLP` y `formatoNumero` de v0 solo si faltan; si no existe, se crea |
| `capa_estructura_sass/src/publico/cabecera-publica.tsx` | crear | `CabeceraPublica` (desde v0) |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | crear | `TarjetaPlan`, `TarjetaPlanSkeleton` (desde v0) |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | crear | `PreguntasFrecuentes` (desde v0) |
| `capa_estructura_sass/src/publico/pie-publico.tsx` | crear | `PiePublico` sin enlaces de términos ni privacidad |
| `capa_estructura_sass/src/publico/pagina-precios.tsx` | crear | `PaginaPrecios` con línea de prueba, carga, error, reintento y vacío |
| `capa_estructura_sass/src/publico/cargar-precios.ts` | crear | `cargarPrecios(sdk)` y `destinoContacto(correoSoporte)` |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | crear | `PaginaPreciosConectada`: contenedor cliente con el SDK |
| `capa_estructura_sass/src/publico/index.ts` | crear | exportaciones del grupo |
| `capa_estructura_sass/src/publico/precios.test.tsx` | crear | C2–C15 (jsdom, Testing Library) |
| `capa_estructura_sass/src/publico/precios-conectada.test.tsx` | crear | C16–C18 (jsdom; `@capabase/core/client` simulado) |
| `capa_estructura_sass/src/rutas/precios.tsx` | modificar | (lo crea RF-35 con `notFound()`) dibuja `PaginaPreciosConectada` |
| `capa_estructura_sass/src/rutas/precios.test.tsx` | crear | C19 (jsdom; `@capabase/core/client` simulado) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de prueba comunes** (todos inventados):
- Planes:
  - `inicial` «Inicial»: `precioMensual: ""`, 30 trabajos, 3 miembros, `orden: 1`;
  - `profesional` «Profesional»: `"49000"`, 150 trabajos, 10 miembros, `orden: 2`;
  - `empresa` «Empresa»: `"190000"`, 1000 trabajos, 50 miembros, `orden: 3`;
  - `oculto` «Oculto»: `"9000"`, 5 trabajos, 1 miembro, `orden: 0`, `visible: false`. Los otros tres son `visible: true`.

  Cada `descripcion` es «Descripción de prueba».
- Producto «Producto Prueba» y correo de soporte `soporte@prueba.test`.
- Mensaje de conexión: «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.».

Las pruebas del paquete son de pantalla: llevan `// @vitest-environment jsdom` en su primera línea y usan
`@testing-library/react` y `@testing-library/user-event` (RF-34 S2, Respuesta INT-1 · P2). Corren con
`pnpm --filter @capabase/estructura test`. «El texto» es el `textContent` del contenedor dibujado.

**SDK** (`capabase_core/test/client-precios.test.ts`, `fetch` simulado con `vi.stubGlobal`):
- **C1** · Dado `fetch` que a `GET /api/plans` responde 200 con `{ "items": [<plan profesional>], "diasPrueba": 14 }` ·
  Cuando se llama `api.plans()` · Entonces:
  - hace un solo `fetch` a `/api/plans`, con método `GET` (o sin método) y `credentials: "same-origin"`;
  - resuelve con el arreglo de `items` (un elemento, `id: "profesional"`).

  Con una respuesta 500 `{"error":"Algo no salió bien. Inténtalo de nuevo."}`, rechaza con `ApiError` de `status` 500 y
  ese `message` literal.
  · **Verifica:** `capabase_core/test/client-precios.test.ts` › «C1 · lectura pública de planes»

**Carga** (`capa_estructura_sass/src/publico/precios.test.tsx`):
- **C2** · Dado un `sdk` simulado en el que:
  - `pack()` resuelve `{ branding: { productName: "Producto Prueba", correoSoporte: "soporte@prueba.test" } }`;
  - `plans()` resuelve los cuatro planes;
  - `trialDays()` resuelve `14`.

  · Cuando se llama `cargarPrecios(sdk)` · Entonces resuelve con `{ productName: "Producto Prueba", correoSoporte:
  "soporte@prueba.test", planes: <el mismo arreglo>, diasPrueba: 14 }`, y `pack`, `plans` y `trialDays` se llamaron una
  vez cada uno.
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 y P2
  · **Verifica:** test › «C2 · cargar precios»
- **C3** · Dado el `sdk` de C2 con una sola variación por caso · Cuando se llama `cargarPrecios(sdk)` · Entonces:
  - si `plans()` rechaza con `ApiError(0, <mensaje de conexión>)`, rechaza con un error cuyo `message` es ese texto
    literal;
  - si `pack()` rechaza con `ApiError(500, "Algo no salió bien. Inténtalo de nuevo.")`, rechaza con ese `message` literal;
  - si `trialDays()` rechaza con `ApiError(0, <mensaje de conexión>)`, resuelve con `diasPrueba: 0` y los cuatro planes.
  · **Respuesta:** issue.md §Respuestas RF-42 · P2 («sin el dato, no se muestra»)
  · **Verifica:** test › «C3 · errores de la carga»
- **C4** · Dado `destinoContacto` · Cuando se llama con `"soporte@prueba.test"`, con `undefined` y con `""` · Entonces
  devuelve `"mailto:soporte@prueba.test"`, `"/crear-cuenta"` y `"/crear-cuenta"`.
  · **Respuesta:** issue.md §Respuestas RF-42 · P1
  · **Verifica:** test › «C4 · destino de Contactar»

**Pantalla** (`capa_estructura_sass/src/publico/precios.test.tsx`). Salvo que el criterio diga otra cosa, `PaginaPrecios` se
dibuja con `productName="Producto Prueba"`, `diasPrueba={14}`, `hrefInicio="/"`, `hrefEntrar="/entrar"`,
`hrefCrearCuenta="/crear-cuenta"` y `hrefContacto="mailto:soporte@prueba.test"`:
- **C5** · Dado `planes` en el orden Empresa, Oculto, Profesional, Inicial · Cuando se dibuja `PaginaPrecios` · Entonces:
  - hay un encabezado de nivel 1 «Planes» y exactamente tres `article`;
  - en el texto, «Inicial» aparece antes que «Profesional» y «Profesional» antes que «Empresa»;
  - el texto no contiene «Oculto».
  · **Verifica:** test › «C5 · planes visibles por orden»
- **C6** · Dado los planes Profesional y Empresa · Cuando se dibuja `PaginaPrecios` · Entonces:
  - el texto contiene «$49.000», «+ IVA», «Por mes», «150 trabajos al mes», «Hasta 10 miembros», «$190.000», «1.000 trabajos
    al mes» y «Hasta 50 miembros»;
  - hay un enlace con nombre accesible «Crear cuenta con el plan Profesional», `href="/crear-cuenta"` y texto «Crear cuenta».
  · **Verifica:** test › «C6 · plan con precio»
- **C7** · Dado `TarjetaPlan` con el plan Inicial (`precioMensual: ""`) y `hrefContacto="mailto:soporte@prueba.test"` ·
  Cuando se dibuja · Entonces:
  - el texto contiene «A convenir» y «Precio según volumen y condiciones», y no contiene «+ IVA» ni «Por mes»;
  - hay un enlace con nombre accesible «Contactar por el plan Inicial», `href="mailto:soporte@prueba.test"` y texto
    «Contactar».

  Con el mismo plan y `hrefContacto="/crear-cuenta"`, ese enlace tiene `href="/crear-cuenta"`. Con el plan Oculto
  (1 miembro), el texto contiene «Hasta 1 miembro» y no contiene «miembros».
  · **Respuesta:** issue.md §Respuestas RF-42 · P1
  · **Verifica:** test › «C7 · plan sin precio, contacto y singular»
- **C8** · Dado los tres planes visibles · Cuando se dibuja `PaginaPrecios` · Entonces:
  - hay un enlace con `href="/"` cuyo texto es «Producto Prueba»;
  - hay una navegación con nombre accesible «Cuenta» con un enlace «Entrar» (`href="/entrar"`) y uno «Crear cuenta»
    (`href="/crear-cuenta"`);
  - hay un `footer` que contiene «Producto Prueba»;
  - el texto no contiene «Términos» ni «Política de privacidad», y ningún elemento tiene un `aria-label` con «legal».
  · **Respuesta:** issue.md §Respuestas RF-42 · P3
  · **Verifica:** test › «C8 · cabecera y pie sin enlaces legales»
- **C9** · Dado los tres planes visibles · Cuando se dibuja `PaginaPrecios` y `userEvent` pulsa, uno por uno, los botones
  «¿Qué pasa al terminar la prueba?», «¿Puedo cambiar de plan?», «¿Cómo pago?» y «¿Puedo cancelar?» · Entonces:
  - antes de pulsar, el texto contiene «Preguntas frecuentes» y las cuatro preguntas;
  - después de pulsar, se ven los cuatro textos de respuesta (`04-prompts-v0.md` líneas 291-297):
    - «Tu cuenta queda en solo lectura: puedes ver y exportar todo. Nada se borra. Para seguir generando documentos,
      eliges un plan.»;
    - «Sí. El cambio rige desde tu próximo período y no se cobran diferencias.»;
    - «Con tarjeta, en la página segura de nuestro procesador de pagos, o por transferencia con factura. No guardamos datos
      de tu tarjeta.»;
    - «Sí, cuando quieras. Tu plan sigue activo hasta el final del período pagado.».
  · **Verifica:** test › «C9 · preguntas frecuentes»
- **C10** · Dado los tres planes visibles · Cuando se dibuja `PaginaPrecios` con `diasPrueba={14}`, con `diasPrueba={1}` y
  con `diasPrueba={0}` · Entonces:
  - con 14, el texto contiene «Empieza con 14 días de prueba con todas las funciones. No pedimos tarjeta.»;
  - con 1, contiene «Empieza con 1 día de prueba con todas las funciones. No pedimos tarjeta.»;
  - con 0, no contiene «de prueba con todas las funciones» ni «No pedimos tarjeta».
  · **Respuesta:** issue.md §Respuestas RF-42 · P2
  · **Verifica:** test › «C10 · línea de días de prueba»
- **C11** · Dado `cargando` verdadero · Cuando se dibuja `PaginaPrecios` · Entonces:
  - hay un elemento con `role="status"` y el texto «Cargando planes»;
  - la sección con nombre accesible «Planes disponibles» tiene `aria-busy="true"`;
  - no hay ningún `article` y el texto no contiene «No pudimos mostrar los planes».
  · **Verifica:** test › «C11 · cargando»
- **C12** · Dado `error=<mensaje de conexión>` y `onReintentar` · Cuando se dibuja `PaginaPrecios` · Entonces:
  - hay un elemento con `role="alert"` que contiene «No pudimos mostrar los planes» y el mensaje de conexión literal;
  - hay un botón «Reintentar» habilitado;
  - no hay ningún `article`.
  · **Verifica:** test › «C12 · error de lectura»
- **C13** · Dado `error=<mensaje de conexión>` y un `onReintentar` que devuelve una promesa controlada · Cuando `userEvent`
  pulsa «Reintentar» · Entonces:
  - mientras la promesa está pendiente, el botón está deshabilitado, tiene `aria-busy="true"` y dice «Reintentando…»;
  - un segundo clic no vuelve a llamar a `onReintentar`, que se llamó una vez;
  - si la promesa rechaza con `new Error("Sigue sin conexión.")`, el aviso muestra «Sigue sin conexión.» y el botón vuelve
    a decir «Reintentar», habilitado.
  · **Verifica:** test › «C13 · reintento en vuelo, error y reset» (Regla D)
- **C14** · Dado `planes` igual a `[<oculto>]` · Cuando se dibuja `PaginaPrecios` · Entonces:
  - el texto contiene «No hay planes publicados en este momento» y «Si necesitas una cotización para tu empresa,
    contáctanos y te respondemos por correo.»;
  - hay un enlace «Contactar» con `href="mailto:soporte@prueba.test"`;
  - no hay ningún `article`.
  · **Respuesta:** issue.md §Respuestas RF-42 · P1
  · **Verifica:** test › «C14 · sin planes visibles»
- **C15** · Dado dos `TarjetaPlan`, una con `precioMensual: "0049000"` y otra con `"  "` · Cuando se dibujan · Entonces la
  primera muestra «$49.000» y la segunda «A convenir»: el monto se trata como texto (RN-05).
  `grep -nE "Number\(|parseFloat|parseInt" capa_estructura_sass/src/publico/tarjeta-plan.tsx` no imprime nada.
  · **Verifica:** test › «C15 · precio como texto» y el comando, salida vacía

**Contenedor** (`capa_estructura_sass/src/publico/precios-conectada.test.tsx`, con `@capabase/core/client` simulado por
`vi.mock`):
- **C16** · Dado el SDK simulado así:
  - `api.pack` resuelve `{ branding: { productName: "Producto Prueba", correoSoporte: "soporte@prueba.test" } }`;
  - `api.plans` resuelve los cuatro planes en una promesa controlada;
  - `api.trialDays` resuelve `14`.

  · Cuando se dibuja `PaginaPreciosConectada` · Entonces:
  - mientras `api.plans` está pendiente, hay un `role="status"` con «Cargando planes» y ningún `article`;
  - al resolver, hay tres `article` y un enlace «Producto Prueba» con `href="/"`;
  - se ve «Empieza con 14 días de prueba con todas las funciones. No pedimos tarjeta.»;
  - el enlace «Contactar por el plan Inicial» tiene `href="mailto:soporte@prueba.test"`;
  - `api.pack`, `api.plans` y `api.trialDays` se llamaron una vez cada uno.
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 y P2
  · **Verifica:** test › «C16 · carga y muestra los planes»
- **C17** · Dado el SDK de C16 con `api.pack` que resuelve `{ branding: { productName: "Producto Prueba" } }` (sin
  `correoSoporte`) y `api.trialDays` que resuelve `0` · Cuando se dibuja `PaginaPreciosConectada` y la carga termina ·
  Entonces:
  - el enlace «Contactar por el plan Inicial» tiene `href="/crear-cuenta"`;
  - el texto no contiene «No pedimos tarjeta»;
  - hay tres `article`.
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 y P2
  · **Verifica:** test › «C17 · sin correo de soporte ni días de prueba»
- **C18** · Dado el SDK de C16 con `api.plans` que la primera vez rechaza con `ApiError(0, <mensaje de conexión>)` y la
  segunda resuelve los cuatro planes en una promesa controlada · Cuando se dibuja `PaginaPreciosConectada`, aparece el aviso
  y `userEvent` pulsa «Reintentar» · Entonces:
  - antes del clic, hay un `role="alert"` con «No pudimos mostrar los planes» y el mensaje de conexión literal;
  - en vuelo, el botón está deshabilitado y dice «Reintentando…»;
  - al resolver, no hay `role="alert"`, hay tres `article` y `api.plans` se llamó dos veces.
  · **Verifica:** test › «C18 · error y reintento con el SDK»

**Ruta** (`capa_estructura_sass/src/rutas/precios.test.tsx`, con `@capabase/core/client` simulado; `api.pack`, `api.plans` y
`api.trialDays` devuelven promesas pendientes):
- **C19** · Dado el módulo `capa_estructura_sass/src/rutas/precios.tsx` · Cuando se dibuja su `export default` en jsdom ·
  Entonces:
  - no lanza: ya no llama a `notFound()`;
  - el texto contiene «Planes», «Cargando planes», «Entrar» y «Crear cuenta»;
  - hay enlaces con `href="/entrar"` y `href="/crear-cuenta"`.

  Además, el archivo `src/rutas/precios.tsx` no contiene `notFound`, y la primera línea no vacía de
  `src/publico/precios-conectada.tsx` es `"use client"` o `'use client'` (con o sin `;`).
  · **Verifica:** `capa_estructura_sass/src/rutas/precios.test.tsx` › «C19 · la ruta /precios dibuja la página»

**Reutilización, textos, rubro, colores y comandos** (no son vitest porque miden archivos y el typecheck):
- **C20** · Dado el bloque construido · Cuando se corren estos tres comandos:
  - `grep -rnE "(function|const) (useAccion|BotonAccion|formatoCLP|formatoNumero)\b" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx`
  - `grep -nE "from ['\"]\.\./comun/" capa_estructura_sass/src/publico/pagina-precios.tsx`
  - `grep -nE "from ['\"]\.\./lib/formato['\"]" capa_estructura_sass/src/publico/tarjeta-plan.tsx`

  · Entonces:
  - el primero no imprime nada (código de salida 1);
  - el segundo imprime al menos una línea (importa `BotonAccion` o `useAccion` de `src/comun/`);
  - el tercero imprime una línea.
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** los tres comandos
- **C21** · Dado el bloque construido · Cuando se corren
  `grep -rnE --exclude='*.test.tsx' "¡|OpenAI|Anthropic|Claude|ChatGPT|GPT|Gemini|Mistral|DeepSeek|Copilot|lib/mock|esperar\(|setTimeout|setInterval|/demo" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx`
  y `grep -rniE "jur[ií]dic|\blegal|abogad|tribunal|demanda|notar[ií]|m[ée]dic|paciente|cl[ií]nic|inmobiliari|arriendo" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx`
  · Entonces ninguno imprime nada (código de salida 1)
  · **Verifica:** los dos comandos (RN-06, ADR-045, RF-34 «nunca se copia lo simulado»). Sobre
  `capa_estructura_sass/v0/publico/components/estructura/publico`, el segundo encuentra hoy `pie-publico.tsx:17`
  («Información legal»), que esta spec saca.
- **C22** · Dado el bloque construido · Cuando se corren
  `grep -rnE "(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3})\b|#[0-9a-fA-F]{3,8}\b|(oklch|rgba?|hsla?)\(|-(secondary|popover|accent)(-foreground)?\b|(destructive|warning|success)-foreground" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx`
  y `grep -rnE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx`
  · Entonces ninguno imprime nada. Los colores salen solo de las variables permitidas y ningún ancho fijo de 100 px o más
  desborda a 375 px.
  · **Respuesta:** issue.md §Respuestas RF-34 · P1
  · **Verifica:** los dos comandos, salida vacía. Sobre `v0/publico/components/estructura/publico` también dan vacío hoy
  (medido con Grep el 07-12).
- **C23** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter @capabase/estructura test` y `pnpm --filter @capabase/core test` · Entonces los tres terminan con código 0,
  incluidas las pruebas de todo `src/` de RF-34 (C18–C21) y la prueba del jurídico del núcleo (skill `reglas-proyecto`
  «revisor-codigo»)
  · **Verifica:** los tres comandos

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. La pantalla solo lee dos rutas públicas: `GET pack` una vez y `GET plans` dos veces. No
  escribe en la base ni llama a un orquestador. Las pruebas simulan el SDK y `fetch`. «Contactar» con `mailto:` solo abre
  el programa de correo de la persona; no envía nada.
- **Riesgo de seguridad:** página pública sin sesión, que no muestra nada de una empresa. `GET plans` pasa cada plan por
  `planPublico` (`capabase_core/src/plataforma/planes.ts`). `correoSoporte` es un dato público del pack que el nicho decide
  publicar (Respuesta RF-36 · P3). Ninguna ruta nueva del handler; nada de `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado del bloque: bajo**: componentes, lib pura, tests y `capabase_core/src/client.ts`, que no está en
  `riesgo.reglas_proyecto`. Sube a **medio** si el código pasa de 400 líneas (`frenos.limite_lineas_riesgo`; los tests no
  cuentan). Lo subiría a **alto** tocar `capabase_core/src/api/**`, `plataforma/**`, `engine/**`, cualquier
  `package.json`, el lockfile, `next.config.ts` o `middleware.ts`, que este bloque excluye. La tanda completa sale **alta**
  por el bloque 1 (RF-34 y RF-35) y nunca entra sola.
- **S1** · Lo que deja el bloque 1:
  - `src/rutas/precios.tsx` montado en los dos nichos (RF-35 C5);
  - las primitivas `Accordion`, `Button` (variantes `outline` y `ghost`, tamaño `sm`, `asChild`) y `Skeleton` en `src/ui/`
    (RF-34 C6);
  - `jsdom` y Testing Library en el paquete (RF-34 C3 y C8–C11, S2; Respuesta INT-1 · P2).
- **S2** · Lo que dejan los bloques 2, 4 y 5:
  - del bloque 2: `api.trialDays()` (RF-36 C6), `branding.correoSoporte` en `GET pack` (RF-36 C7), `BotonAccion` en
    `src/comun/piezas.tsx` y `useAccion` en `src/comun/use-accion.ts` (RF-36 §4);
  - de los bloques 4 y 5: `src/lib/formato.ts` con `formatoCLP` y `formatoNumero` (RF-39 §4) y quizá `api.plans()`
    (RF-39 C1).

  Si `useAccion` del bloque 2 tiene otra firma (por ejemplo, un argumento), se usa tal cual sin cambiarla. Si falta una
  pieza, se anota como pendiente del bloque que la debía.
- **S3** · `productName` y `correoSoporte` salen de `GET pack` dentro del contenedor, no de props del nicho. La tabla de
  C5 de RF-35 no asigna valores del nicho a `/precios` («—»), y esa prueba queda en un bloque cerrado. La Respuesta
  INT-1 · P1 («pasando solo valores del nicho») se cumple con cero valores. Es distinto de RF-36 S3, que recibe
  `productName` y `correoSoporte` por props porque su tabla sí se los asigna. Mientras carga, la cabecera muestra los
  botones y la marca vacía.
- **S4** · `cargarPrecios` pide `GET /plans` dos veces: `api.plans()` resuelve solo `items` (RF-39 C1, RF-36 S5) y
  `api.trialDays()` lee `diasPrueba`. Es el contrato del SDK que fijaron las specs hermanas; unirlo cambiaría la API del
  bloque 2 o del bloque 5. Si `trialDays` falla, la página sigue sin la línea, igual que Crear cuenta (RF-36 C14).
- **S5** · Con `diasPrueba` igual a 1 la línea dice «1 día» (`pagina-precios.tsx:53`, `textoDias`). La fuente visual de
  RF-42 ya lo resuelve, así que no es la pregunta abierta RF-36 · P1 de Crear cuenta, cuyo texto viene literal de la
  respuesta.
- **S6** · Los textos «trabajos al mes» y «miembros» de `v0/publico` se dejan tal cual. «Trabajo» es el nombre del núcleo
  (Spec §1.4 RF-12) y «miembros» es vocabulario neutro del prompt base (`04-prompts-v0.md` línea 54), no un término de
  rubro.
- **S7** · «+ IVA» y «Por mes» junto al precio salen del prompt del grupo (`04-prompts-v0.md` línea 289) y de
  `tarjeta-plan.tsx:36-39`.
- **S8** · La marca de la cabecera lleva a la portada `/` (diseño §13.2: la portada es la entrada pública). «Entrar» y
  «Crear cuenta» llevan a `/entrar` y `/crear-cuenta`, las rutas que monta RF-35.

## 7. Preguntas abiertas
Ninguna. Las tres de la spec anterior (RF-42 · P1, P2 y P3) están respondidas y aplicadas en C2–C4, C7, C8, C10, C14,
C16 y C17.

## 8. Fuera de la Spec
- Enlazar `/precios` desde la portada o la barra de un nicho: RF-42 y RF-35 no lo piden.
- Los enlaces de términos y privacidad del pie: entran con la RF de páginas legales (Respuesta RF-42 · P3).
- `hrefCrearCuentaPlan` (`/crear-cuenta?plan=<id>`) de v0: preseleccionar un plan al crear la cuenta no está en RF-36 ni
  en RF-42.
- Agregar `/precios` al contrato `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño §14, no la Spec.
