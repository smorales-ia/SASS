# Spec · tarea 27 · RF-42 · Página de precios (bloque 8 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 8/9 «precios» (depende del bloque 1: RF-34 y RF-35)

## 1. Objetivo
Una persona sin sesión abre `/precios` en cualquiera de los dos nichos y ve los planes visibles del catálogo: nombre,
descripción, precio mensual o «A convenir», límites y el botón «Crear cuenta» o «Contactar». Hoy la ruta solo existe como
punto de montaje (RF-35) y ninguna pantalla muestra `GET plans`, la única ruta pública del catálogo. La pantalla sale de
`v0/publico` adaptada al paquete `@capabase/estructura` y conectada al SDK del núcleo.

## 2. Contexto (fuentes)
- **Spec §1.9 · RF-42**: `/precios` pública con los planes visibles (precio o «A convenir», límites, botón «Crear cuenta»
  o «Contactar»), «según `v0/publico`». Leída por el mapa (fila RF-42 → línea 143). Sin ⚠ en el mapa.
- **Spec §1.9 · RF-34** (paquete, primitivas de `src/ui/`, contenedores que usan el SDK, se adapta `v0/` sin copiar lo
  simulado, móvil a 375 px, textos RN-06) y **RF-35** (los nichos re-exportan `/precios` desde
  `@capabase/estructura/rutas/precios`): bloque 1 de esta tanda.
- **Spec §1.4 · RF-10**: `GET plans` (pública) entrega los planes visibles ordenados, con `id`, `nombre`, `descripcion`,
  `precioMensual` (texto CLP o vacío), `limites { trabajosMes, miembros }`, `visible`, `orden`. Medido:
  `capabase_core/src/api/rutas.ts:35` (`pub("GET", "plans")`), `capabase_core/src/api/handler.ts:178`; `GET pack` también
  es pública (`rutas.ts:26`) y trae `branding.productName` (`capabase_core/src/types.ts:246`).
- **Spec §1.1 · RN-07** (planes, precios, límites y días de prueba son datos, no constantes; sin precio = «A convenir»; se
  contrata solo con cobro manual) · **RN-05** (montos CLP en texto canónico; skill `reglas-proyecto` «Montos») ·
  **RN-06** (textos sobrios, sin «!» ni nombres de modelos o proveedores de IA). **Spec §1.6 · RF-20** (cobro manual por
  `POST account/subscribe`, con sesión de una empresa).
- **ADR-034** (pantallas comunes en `@capabase/estructura`) · **ADR-045** (cero términos de rubro en el paquete).
  RO: ninguna aplica.
- Fuente visual (RF-42 «según `v0/publico`»): `capa_estructura_sass/v0/publico/components/estructura/publico/`:
  `pagina-precios.tsx` (orden y filtro `:48-51`, título `:66`, carga `:101-114`, vacío `:116-133`, error y reintento
  `:135-176`), `tarjeta-plan.tsx` (`:16-73`), `cabecera-publica.tsx` (`:12-38`), `preguntas-frecuentes.tsx` (`:5-49`),
  `pie-publico.tsx` (`:12-33`), `capa_estructura_sass/v0/publico/lib/formato.ts` (`formatoCLP`, `formatoNumero`) y el prompt
  del grupo en `capa_estructura_sass/04-prompts-v0.md` §8 (líneas 282-301, con los textos exactos de las preguntas). Los
  textos literales de los criterios salen de esos archivos.
- Diseño de referencia, no normativo: `capa_estructura_sass/01-diseno-construccion.md` §7.1 («Un plan sin precio …
  muestra "Contactar" y se activa con cobro manual»), §13.1 («errores del núcleo tal como vienen»), §13.2 (`/precios`
  pública) y la estructura `src/publico/` y `src/rutas/` (líneas 69-73).
- Specs hermanas medidas: `01-spec-RF-35.md` (§3 SÍ y §4: crea `capa_estructura_sass/src/rutas/precios.tsx` con
  `notFound()` y `capausuario_nicho_{generico,juridico}/app/precios/page.tsx` que lo re-exporta; S2: cada bloque llena su
  módulo de `src/rutas/` sin tocar los archivos de página del nicho; C9 y C10: el `matcher` no intercepta `/precios`),
  `01-spec-RF-34.md` (22 primitivas, entre ellas `accordion`, `button`, `skeleton`; pruebas en entorno node con
  `renderToStaticMarkup`, S3; C13 prohíbe `\blegal` en `src/`), `01-spec-RF-36.md` (P1 sin páginas de términos ni de
  privacidad, P2 días de prueba sin endpoint público), `01-spec-RF-39.md` (agrega `api.plans()` al SDK; su NO deja
  `/precios` a RF-42). Grep `→ #27` en `.fabrica/tareas/`: sin resultados.
- **Código medido (FA-48), 06-dic-2026:** `capa_estructura_sass/src/` no existe (lo crea el bloque 1);
  `capabase_core/src/client.ts` tiene `api.pack()` (línea 82) y **no** tiene `api.plans()` (lo agrega RF-39, bloque 5);
  ningún nicho tiene páginas de términos, privacidad pública ni contacto (Glob `capausuario_nicho_*/app/**/page.tsx`); los
  dos nichos tienen portada en `app/page.tsx`; `CAPABASE_DIAS_PRUEBA` solo lo lee el servidor
  (`capabase_core/src/plataforma/suscripciones.ts:23-25`) y ninguna ruta pública lo entrega.

## 3. Alcance
**SÍ**
- SDK `@capabase/core/client`: `api.plans()` → `GET /plans`, resuelve con el arreglo `items`. Si un bloque anterior
  (RF-39) ya lo agregó con el mismo endpoint, se reutiliza sin cambios (FA-125).
- Componentes por props en `capa_estructura_sass/src/publico/`, adaptados de `v0/publico`: `CabeceraPublica`,
  `TarjetaPlan` y `TarjetaPlanSkeleton`, `PreguntasFrecuentes`, `PiePublico` y `PaginaPrecios` (con sus estados de carga,
  error con «Reintentar» y vacío). `PaginaPrecios` recibe además `reintentando?: boolean` para dibujar el reintento en vuelo
  (en v0 era estado interno; así la pantalla queda controlada por el contenedor y se prueba en el entorno node de RF-34).
- Precio con `formatoCLP` sobre el texto (`"49000"` → «$49.000», `""` → «A convenir»), sin convertirlo a número (RN-05);
  límites con `formatoNumero` (es-CL).
- Filtro y orden en la pantalla como en v0: solo `visible: true`, por `orden` ascendente (aunque `GET plans` ya lo hace).
- `cargarPrecios(sdk)`: lee `sdk.pack()` y `sdk.plans()` y devuelve `{ productName, planes }`; un error del SDK sale tal
  cual (diseño §13.1).
- `estadoPrecios(estado, accion)`: función pura con el estado de la pantalla (carga, error, reintento en vuelo, planes,
  nombre del producto), para el botón deshabilitado con gerundio y su reset (Regla D).
- El módulo de ruta `capa_estructura_sass/src/rutas/precios.tsx` deja de llamar a `notFound()`: es un componente cliente
  que al montarse llama a `cargarPrecios` con `api` de `@capabase/core/client`, guarda el estado con `estadoPrecios` y
  dibuja `PaginaPrecios` con `hrefInicio="/"`, `hrefEntrar="/entrar"`, `hrefCrearCuenta="/crear-cuenta"` y
  `hrefContacto="/crear-cuenta"` (S2). «Reintentar» vuelve a llamar a `cargarPrecios`.
- Preguntas frecuentes con los cuatro textos exactos del prompt §8.
- Textos según RN-06, sin términos de rubro (ADR-045) y sin anchos que desborden a 375 px (RF-34).

**NO**
- Montar la ruta: `capausuario_nicho_{generico,juridico}/app/precios/page.tsx`, `exports` `./rutas/*` del paquete y el
  `matcher` que deja `/precios` pública (RF-35, bloque 1 de esta tanda · Spec §1.9). Esos archivos no se tocan aquí; si el
  bloque 1 no los dejó, se anota como pendiente.
- Primitivas de `src/ui/`, `package.json`, `tsconfig.json`, configuración de pruebas del paquete, `src/index.ts` y
  dependencias (RF-34, bloque 1 de esta tanda · Spec §1.9). Si falta una primitiva (`Accordion`, `Button` con `asChild`
  y variantes `outline`/`ghost`, `Skeleton`), se anota como pendiente.
- El selector de planes de `/configuracion/plan` y contratar desde la app (RF-39, bloque 5 de esta tanda · Spec §1.9).
- La bajada «Empieza con {diasPrueba} días de prueba con todas las funciones. No pedimos tarjeta.»
  (`pagina-precios.tsx:67-69`): los días de prueba son datos (RN-07) y ninguna ruta pública los entrega; una constante en el
  paquete viola RN-07. Ver §7 P2.
- Los enlaces «Términos de servicio» y «Política de privacidad» del pie (`pie-publico.tsx:17-30`): no hay páginas a las
  que enlazar (Glob) y la etiqueta «Información legal» choca con RF-34 C13. El pie queda con el nombre del producto. §7 P3.
- `hrefCrearCuentaPlan` de v0 (`/crear-cuenta?plan=<id>`): crear cuenta (RF-36) no lee ese parámetro.
- Cambios en `capabase_core/src/api/**`, `plataforma/**` o `engine/**`: `GET plans` y `GET pack` ya responden.
- Copiar `lib/mock.ts`, `app/demo/**`, `esperar`, temporizadores o el aviso «Planes cargados.» de la demo
  (`app/demo/publico/precios/error/page.tsx:26`).
- Enlazar `/precios` desde la portada o la navegación de un nicho (la Spec no lo pide): §8.
- `capabase_core/docs/CONTRATO-UI.md` (diseño §14, no la Spec).

## 4. Archivos a tocar
Las carpetas siguen al diseño (`src/publico/`, `src/rutas/`, líneas 69-73) y a RF-35 (`src/rutas/precios.tsx`).

| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | `api.plans()` solo si el bloque 5 no lo agregó; si existe, no se toca |
| `capabase_core/test/client-precios.test.ts` | crear | C1 (`fetch` simulado) |
| `capa_estructura_sass/src/lib/formato.ts` | crear | `formatoCLP`, `formatoNumero` desde v0; solo si un bloque anterior no lo creó (si existe, se reutiliza sin cambios) |
| `capa_estructura_sass/src/publico/cabecera-publica.tsx` | crear | `CabeceraPublica` (desde v0) |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | crear | `TarjetaPlan`, `TarjetaPlanSkeleton` (desde v0) |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | crear | `PreguntasFrecuentes` (desde v0) |
| `capa_estructura_sass/src/publico/pie-publico.tsx` | crear | `PiePublico` sin enlaces de términos ni privacidad |
| `capa_estructura_sass/src/publico/pagina-precios.tsx` | crear | `PaginaPrecios` con carga, error, reintento y vacío |
| `capa_estructura_sass/src/publico/cargar-precios.ts` | crear | `cargarPrecios(sdk)` |
| `capa_estructura_sass/src/publico/estado-precios.ts` | crear | `estadoPrecios` y su estado inicial |
| `capa_estructura_sass/src/publico/index.ts` | crear | exportaciones del grupo |
| `capa_estructura_sass/src/publico/precios.test.tsx` | crear | C2–C14 (`renderToStaticMarkup`, SDK simulado) |
| `capa_estructura_sass/src/rutas/precios.tsx` | modificar | (lo crea RF-35 con `notFound()`) contenedor cliente de `/precios` |
| `capa_estructura_sass/src/rutas/precios.test.tsx` | crear | C15 (`@capabase/core/client` simulado) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de prueba comunes** (inventados): `inicial` «Inicial» (`precioMensual: ""`, 30 trabajos, 3 miembros, `orden: 1`),
`profesional` «Profesional» (`"49000"`, 150, 10, `orden: 2`), `empresa` «Empresa» (`"190000"`, 1000, 50, `orden: 3`), los
tres `visible: true`, y `oculto` «Oculto» (`"9000"`, 5, 1, `orden: 0`, `visible: false`); cada `descripcion` es
«Descripción de prueba». Producto «Producto Prueba». Las pruebas de pantalla dibujan con `renderToStaticMarkup` de
`react-dom/server` (entorno node de RF-34, S3); «el texto» = la salida sin etiquetas HTML.

**SDK** (`capabase_core/test/client-precios.test.ts`, `fetch` simulado con `vi.stubGlobal`):
- **C1** · Dado `fetch` que a `GET /api/plans` responde 200 con `{ "items": [<plan profesional>] }` · Cuando se llama
  `api.plans()` · Entonces hace un solo `fetch` a `/api/plans` con método `GET` (o sin método) y `credentials:
  "same-origin"` y resuelve con el arreglo de `items`; y con una respuesta 500 `{"error":"Algo no salió bien. Inténtalo de
  nuevo."}` rechaza con `ApiError` de `status` 500 y ese `message` literal
  · **Verifica:** `capabase_core/test/client-precios.test.ts` › «C1 · lectura pública de planes»

**Carga y estado** (`capa_estructura_sass/src/publico/precios.test.tsx`):
- **C2** · Dado un `sdk` simulado cuyo `pack()` resuelve `{ branding: { productName: "Producto Prueba" } }` y cuyo
  `plans()` resuelve los cuatro planes · Cuando se llama `cargarPrecios(sdk)` · Entonces resuelve con `{ productName:
  "Producto Prueba", planes: <el mismo arreglo> }` y `pack` y `plans` se llamaron una vez cada uno
  · **Verifica:** test › «C2 · cargar precios»
- **C3** · Dado un `sdk` cuyo `plans()` rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e
  inténtalo de nuevo.")` · Cuando se llama `cargarPrecios(sdk)` · Entonces rechaza con un error cuyo `message` es ese texto
  literal
  · **Verifica:** test › «C3 · el error del SDK sale tal cual»
- **C4** · Dado el estado inicial de `estadoPrecios` · Cuando se aplican en orden `{ tipo: "fallo", mensaje: "M1" }`,
  `{ tipo: "reintentar" }`, `{ tipo: "fallo", mensaje: "M2" }`, `{ tipo: "reintentar" }` y `{ tipo: "cargado",
  productName: "Producto Prueba", planes: [<profesional>] }` · Entonces el estado inicial tiene `cargando: true`; tras el
  primer fallo, `cargando: false`, `reintentando: false`, `error: "M1"`; tras reintentar, `reintentando: true` y `error:
  "M1"`; tras el segundo fallo, `reintentando: false` y `error: "M2"`; al final, `reintentando: false`, `error` indefinido,
  `productName: "Producto Prueba"` y `planes` con un elemento (Regla D: en vuelo y reset)
  · **Verifica:** test › «C4 · estados de la carga y del reintento»

**Pantalla** (`capa_estructura_sass/src/publico/precios.test.tsx`; `PaginaPrecios` con `productName="Producto Prueba"`,
`hrefInicio="/"`, `hrefEntrar="/entrar"`, `hrefCrearCuenta="/crear-cuenta"`, `hrefContacto="/crear-cuenta"` salvo que el
criterio diga otra cosa):
- **C5** · Dado `planes` en el orden Empresa, Oculto, Profesional, Inicial · Cuando se dibuja `PaginaPrecios` · Entonces
  hay un `<h1` con «Planes», exactamente tres `<article`, en el texto «Inicial» aparece antes que «Profesional» y
  «Profesional» antes que «Empresa», y el texto no contiene «Oculto»
  · **Verifica:** test › «C5 · planes visibles por orden»
- **C6** · Dado los planes Profesional y Empresa · Cuando se dibuja `PaginaPrecios` · Entonces el texto contiene «$49.000»,
  «+ IVA», «Por mes», «150 trabajos al mes», «Hasta 10 miembros», «$190.000», «1.000 trabajos al mes» y «Hasta 50
  miembros»; y hay un enlace con `href="/crear-cuenta"`, `aria-label="Crear cuenta con el plan Profesional"` y texto
  «Crear cuenta»
  · **Verifica:** test › «C6 · plan con precio»
- **C7** · Dado `TarjetaPlan` con el plan Inicial (`precioMensual: ""`) y `hrefContacto="/crear-cuenta"` · Cuando se dibuja ·
  Entonces el texto contiene «A convenir» y «Precio según volumen y condiciones», no contiene «+ IVA» ni «Por mes», y hay un
  enlace con `href="/crear-cuenta"`, `aria-label="Contactar por el plan Inicial"` y texto «Contactar»; y con el plan Oculto
  (1 miembro) el texto contiene «Hasta 1 miembro» y no «miembros»
  · **Verifica:** test › «C7 · plan sin precio y singular»
- **C8** · Dado los tres planes visibles · Cuando se dibuja `PaginaPrecios` · Entonces hay un enlace con `href="/"` cuyo
  texto es «Producto Prueba», un `nav` con `aria-label="Cuenta"` que contiene un enlace «Entrar» con `href="/entrar"` y uno
  «Crear cuenta» con `href="/crear-cuenta"`, un `<footer` que contiene «Producto Prueba»; y el texto no contiene
  «Términos», «Política de privacidad», «legal», «días de prueba» ni «No pedimos tarjeta»
  · **Verifica:** test › «C8 · cabecera y pie»
- **C9** · Dado los tres planes visibles · Cuando se dibuja `PaginaPrecios` · Entonces el texto contiene «Preguntas
  frecuentes», «¿Qué pasa al terminar la prueba?», «¿Puedo cambiar de plan?», «¿Cómo pago?» y «¿Puedo cancelar?»; y el
  archivo `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx`, leído con `fs`, contiene literal «Tu cuenta queda en
  solo lectura: puedes ver y exportar todo. Nada se borra. Para seguir generando documentos, eliges un plan.», «Sí. El
  cambio rige desde tu próximo período y no se cobran diferencias.», «Con tarjeta, en la página segura de nuestro procesador
  de pagos, o por transferencia con factura. No guardamos datos de tu tarjeta.» y «Sí, cuando quieras. Tu plan sigue activo
  hasta el final del período pagado.» (las respuestas no salen en el HTML con el acordeón cerrado; textos de
  `04-prompts-v0.md` líneas 291-297)
  · **Verifica:** test › «C9 · preguntas frecuentes»
- **C10** · Dado `cargando` verdadero · Cuando se dibuja `PaginaPrecios` · Entonces hay un elemento `role="status"` con
  «Cargando planes», la sección de planes tiene `aria-busy="true"`, no hay ningún `<article` y el texto no contiene «No
  pudimos mostrar los planes»
  · **Verifica:** test › «C10 · cargando»
- **C11** · Dado `error="No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo."`, `onReintentar` y
  `reintentando` falso · Cuando se dibuja `PaginaPrecios` · Entonces hay un elemento `role="alert"` que contiene «No pudimos
  mostrar los planes» y ese texto literal, un `<button` con texto «Reintentar» sin el atributo `disabled`, y ningún
  `<article`
  · **Verifica:** test › «C11 · error de lectura»
- **C12** · Dado el mismo `error` y `reintentando` verdadero · Cuando se dibuja `PaginaPrecios` · Entonces el `<button` del
  aviso tiene el atributo `disabled` y el texto «Reintentando…», y el texto no contiene «Reintentar» como palabra entera
  · **Verifica:** test › «C12 · reintento en vuelo»
- **C13** · Dado `planes` igual a `[<oculto>]` · Cuando se dibuja `PaginaPrecios` · Entonces el texto contiene «No hay planes
  publicados en este momento» y «Si necesitas una cotización para tu empresa, contáctanos y te respondemos por correo.», hay
  un enlace «Contactar» con `href="/crear-cuenta"` y ningún `<article`
  · **Verifica:** test › «C13 · sin planes visibles»
- **C14** · Dado `TarjetaPlan` con `precioMensual: "0049000"` y otro con `"  "` · Cuando se dibujan · Entonces el primero
  muestra «$49.000» y el segundo «A convenir» (el monto se trata como texto), y
  `grep -nE "Number\(|parseFloat|parseInt" capa_estructura_sass/src/publico/tarjeta-plan.tsx` no imprime nada
  · **Verifica:** test › «C14 · precio como texto» y el comando, salida vacía (RN-05)

**Ruta** (`capa_estructura_sass/src/rutas/precios.test.tsx`, con `@capabase/core/client` simulado: `api.pack` y `api.plans`
devuelven promesas pendientes):
- **C15** · Dado el módulo `capa_estructura_sass/src/rutas/precios.tsx` · Cuando se dibuja su `export default` con
  `renderToStaticMarkup` · Entonces no lanza (ya no llama a `notFound()`), el texto contiene «Cargando planes», «Planes»,
  «Entrar» y «Crear cuenta», y la salida contiene `href="/entrar"` y `href="/crear-cuenta"`; además la primera línea no
  vacía del archivo es `"use client"` o `'use client'` (con o sin `;`) y el archivo no contiene `notFound`
  · **Verifica:** `capa_estructura_sass/src/rutas/precios.test.tsx` › «C15 · la ruta /precios dibuja la página»

**Textos, rubro, colores y comandos** (no son vitest porque miden archivos y el typecheck):
- **C16** · Dado el bloque construido · Cuando se corren
  `grep -rnE --exclude-dir=.fabrica "¡|OpenAI|Anthropic|Claude|ChatGPT|GPT|Gemini|Mistral|DeepSeek|Copilot|lib/mock|esperar\(|setTimeout|setInterval|/demo" --exclude='*.test.tsx' capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx` y
  `grep -rniE --exclude-dir=.fabrica "jur[ií]dic|\blegal|abogad|tribunal|demanda|notar[ií]|m[ée]dic|paciente|cl[ií]nic|inmobiliari|arriendo" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx` ·
  Entonces ninguno imprime nada (código de salida 1)
  · **Verifica:** los dos comandos (RN-06, ADR-045, RF-34 «nunca se copia lo simulado»); sobre
  `capa_estructura_sass/v0/publico/components/estructura/publico` el segundo encuentra hoy `pie-publico.tsx:17`
  («Información legal»), que esta spec saca
- **C17** · Dado el bloque construido · Cuando se corren
  `grep -rnE --exclude-dir=.fabrica "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|\b(bg|text|border|ring|fill|stroke)-(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3})\b" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx` y
  `grep -rnE --exclude-dir=.fabrica "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/publico capa_estructura_sass/src/rutas/precios.tsx` ·
  Entonces ninguno imprime nada (colores solo por variables de tema; ningún ancho fijo de 100 px o más que desborde a
  375 px)
  · **Verifica:** los dos comandos, salida vacía (sobre `v0/publico/components/estructura/publico` también dan vacío hoy)
- **C18** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter @capabase/estructura test` y `pnpm --filter @capabase/core test` · Entonces los tres terminan con código
  0 (incluida la prueba del jurídico del núcleo, skill `reglas-proyecto` «revisor-codigo»)
  · **Verifica:** los tres comandos

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. La pantalla solo lee dos rutas públicas (`GET pack`, `GET plans`); no escribe en la base
  ni llama a un orquestador. Las pruebas simulan el SDK y `fetch`.
- **Riesgo de seguridad:** página pública sin sesión: no muestra nada de una empresa. `GET plans` pasa cada plan por
  `planPublico` (siete campos, `capabase_core/src/plataforma/planes.ts`); la pantalla no pide ni guarda datos de la
  persona. Ninguna ruta nueva del handler; nada de `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado del bloque: bajo** (componentes, lib pura, tests y `capabase_core/src/client.ts`, que no está en
  `riesgo.reglas_proyecto`); **medio** si el código pasa de 400 líneas (`frenos.limite_lineas_riesgo`; los tests no
  cuentan). Lo subiría a **alto** tocar `capabase_core/src/api/**`, `plataforma/**`, `engine/**`, cualquier
  `package.json`, el lockfile, `next.config.ts` o `middleware.ts`, que este bloque excluye. La tanda completa sale **alta**
  por el bloque 1 (RF-34 y RF-35) y nunca entra sola.
- **S1** · El bloque 1 deja `src/rutas/precios.tsx` montado en los dos nichos (RF-35 C5), las primitivas `Accordion`,
  `Button` (variantes `outline` y `ghost`, tamaño `sm`, `asChild`) y `Skeleton` en `src/ui/` (RF-34 C5), y
  `pnpm --filter @capabase/estructura test` corriendo `*.test.tsx` en entorno node (RF-34 S3). Por eso los criterios de
  pantalla usan `renderToStaticMarkup` y no clics: el paso «al montarse llama a `cargarPrecios`» lo cubren C2–C4 y C15 por
  partes, y lo miran el revisor de UI y las capturas del PR. Si el bloque 1 dejó Testing Library con jsdom, los criterios
  siguen valiendo igual.
- **S2** · «Contactar» (tarjeta sin precio y lista vacía) lleva a `/crear-cuenta`. Fuente: RN-07 («se contrata solo con
  cobro manual»), diseño §7.1 («muestra "Contactar" y se activa con cobro manual») y RF-20 (`POST account/subscribe` exige
  sesión de una empresa: el cobro manual se pide desde Plan, RF-39). No hay página de contacto ni correo de soporte en
  `PackBranding` (`capabase_core/src/types.ts:245-251`; `01-spec-RF-36.md` S4). Pregunta P1.
- **S3** · `productName` sale de `GET pack` (`branding.productName`) porque el archivo de página del nicho solo re-exporta
  el módulo del paquete (RF-35 S2) y no le pasa props; así lo hace también RF-39 con `api.pack()`. Mientras carga, la
  cabecera muestra los botones y la marca vacía.
- **S4** · Los textos «trabajos al mes» y «miembros» de `v0/publico` se dejan tal cual: «trabajo» es el nombre del núcleo
  (Spec §1.4 RF-12) y «miembros» es vocabulario neutro del prompt base (`04-prompts-v0.md` línea 54), no un término de
  rubro. En `/configuracion/plan` v0 dice «personas» (RF-39 C7): cada pantalla sigue a su grupo de v0.
- **S5** · «+ IVA» y «Por mes» junto al precio salen del prompt del grupo (`04-prompts-v0.md` línea 289) y de
  `tarjeta-plan.tsx:36-39`.
- **Aviso a la integración (INT-1):** las specs hermanas no comparten carpetas: RF-36 escribe en
  `capausuario_nicho_*/app/acceso/{verificar,olvide,restablecer,invitacion}/page.tsx` mientras RF-35 monta
  `app/acceso/[...ruta]/page.tsx` (dos archivos para el mismo camino); RF-36 usa `src/comun/` y RF-39
  `src/componentes/comun/` y supone jsdom, y RF-34 fija entorno node. Esta spec no depende de esas piezas comunes (solo de
  `src/ui/` y, si existe, `src/lib/formato.ts`). Los enlaces `/entrar` y `/crear-cuenta` de esta página llegan a las
  pantallas de RF-36.

## 7. Preguntas abiertas
- P1 · ¿A dónde lleva «Contactar» en `/precios` para un plan sin precio (y en la lista vacía)? La spec lo manda a
  `/crear-cuenta` (S2) · **Bloquea:** no · **Se resuelve con:** Spec RF-42 (no dice el destino), RN-07 y diseño §7.1;
  respuesta de smorales-ia (una página o un correo de contacto sería un dato nuevo del pack o una RF).
- P2 · ¿`/precios` muestra «Empieza con {n} días de prueba con todas las funciones. No pedimos tarjeta.»? Exige que una ruta
  pública entregue los días de prueba (RN-07 prohíbe la constante; misma pregunta que `01-spec-RF-36.md` P2) ·
  **Bloquea:** no (la spec la deja fuera) · **Se resuelve con:** Spec RF-10/RF-11 (`GET plans` o `GET pack` con los días de
  prueba); respuesta de smorales-ia.
- P3 · ¿El pie lleva enlaces a «Términos de servicio» y «Política de privacidad»? No hay páginas públicas a las que
  enlazar (misma pregunta que `01-spec-RF-36.md` P1) · **Bloquea:** no (la spec los deja fuera) · **Se resuelve con:** una
  RF de páginas legales si se quiere.

## 8. Fuera de la Spec
- Enlazar `/precios` desde la portada o la barra de un nicho: RF-42 y RF-35 no lo piden.
- La bajada con los días de prueba y los enlaces de términos y privacidad del pie (P2, P3).
- `hrefCrearCuentaPlan` (`/crear-cuenta?plan=<id>`) de v0: preseleccionar un plan al crear la cuenta no está en RF-36 ni
  en RF-42.
- Agregar `/precios` al contrato `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño §14, no la Spec.
