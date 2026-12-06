# Spec · tarea 27 · Tanda C · RF-40 · Avisos y franjas

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 (tanda, bloque 6 «avisos y franjas», RF-40)

## 1. Objetivo
Toda persona con sesión en un nicho ve en la barra la campana con su contador de avisos sin leer y una lista breve, puede
abrir el centro de avisos `/avisos` para marcar uno o todos como leídos, y ve arriba del contenido las franjas del estado
de su cuenta (prueba, pago pendiente, suspendida, correo sin verificar, sesión de soporte, cuota ≥ 80 %). Las piezas viven
en `@capabase/estructura`, adaptadas de `v0/avisos` y conectadas al SDK del núcleo: el servidor decide qué franjas van y la
interfaz las muestra.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-40** (campana con contador y lista breve, página de avisos con marcar leído y marcar todo, franjas de
  cuenta con los seis tipos, «según `v0/avisos`»). Leída por el mapa (fila RF-40 → línea 141, §1.9). Sin ⚠ en el mapa.
- Spec §1.7 · **RF-25** (canal app: `GET notifications` con contador de no leídos, `POST notifications/:id/read`,
  `POST notifications/read-all`). Spec §1.4 · **RF-11** (`GET account` entrega «las franjas que corresponde mostrar»),
  **RF-12** (trabajos del mes calendario de America/Santiago), **RF-13** (texto de la cuenta suspendida). Spec §1.5 ·
  **RF-17** (texto de la franja de soporte). Spec §1.3 · **RF-06** (`POST auth/verify/resend`, uno cada 60 s). Spec §1.4 ·
  **RF-10** (escribe «1.000» con punto de miles; siembra el plan `empresa` con 1.000 trabajos al mes).
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin «!» ni nombres de modelos o proveedores de IA). RN-02 (la
  cuenta suspendida conserva lectura).
- Spec §1.9 · RF-34 (primitivas con las 10 variables de tema; móvil a 375 px; sin lo simulado de v0) y RF-35 (montaje: los
  nichos ya importan `CampanaAvisos` y `FranjaCuenta` de `@capabase/estructura/marco` y re-exportan
  `@capabase/estructura/rutas/avisos` en `/avisos`). ADR-034 (pantallas comunes en el paquete) · ADR-045 (sin términos de rubro).
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §6 (franja «Confirma tu correo» con «Reenviar», máximo 1 cada
  60 s), §7.2 (franja por estado), §7.3 («uso y límites … para las franjas (80 % y 100 %)»), §10 (canal app: campana con
  contador y página), §13.2 (piezas del marco). No es la Spec: detalle donde la Spec delega.
- **Fuente visual** (Spec RF-40 «según `v0/avisos`»): `capa_estructura_sass/v0/avisos/components/estructura/avisos/`
  (`campana-avisos.tsx`, `pagina-avisos.tsx`, `franja-cuenta.tsx`, `use-abrir-aviso.ts`),
  `…/compartido/use-accion.ts` y `lib/formato.ts`. Los textos literales de los criterios salen de esos archivos, salvo
  donde se cita otra fuente.
- Specs hermanas de esta tanda: **RF-36** deja a RF-40 «la franja "Confirma tu correo" con "Reenviar" dentro de la app»
  (su §3 NO) y crea `api.resendVerification()` y `capa_estructura_sass/src/comun/use-accion.ts` (bloque 2); **RF-38** crea
  `api.account()` y las preferencias de avisos (bloque 4) y deja a RF-40 campana, centro de avisos y franjas (su §3 NO);
  **RF-39** deja a RF-40 `<FranjaCuenta/>` y la franja de pago pendiente (su §3 NO); **RF-35** fija los puntos de montaje
  (`src/marco/`, `src/rutas/avisos.tsx`, su S2). La spec RF-11 de la tanda #18 dejó fuera la franja `cuota` «sin texto en
  la Spec ni en el diseño» (su S8).
- Código medido (FA-48): el núcleo ya responde `GET account` (`capabase_core/src/api/handler.ts:207`) y las tres rutas de
  avisos (`handler.ts:235-237`; `capabase_core/src/avisos/avisos.ts:305-325` devuelve `{ items, unread }` con
  `id, evento, estado, asunto, cuerpo, creado`, sin enlace). `capabase_core/src/plataforma/cuenta.ts:44-50` arma las
  franjas `prueba`, `pago_pendiente`, `suspendida`, `correo_sin_verificar` (sin acción) y `soporte`, **pero no `cuota`**, y
  `Franja["tipo"]` (`capabase_core/src/types.ts:615-619`) no la incluye. El SDK (`capabase_core/src/client.ts:79-193`) no
  tiene métodos de avisos. Reenviar con menos de 60 s responde 429 «Demasiados intentos. Espera unos minutos y vuelve a
  intentar.» (`capabase_core/src/cuentas/verificacion.ts:17,68`). Una sesión de soporte responde 403 «Tu rol no permite
  esta acción» a todo lo que no es GET (`handler.ts:471`).
- RO: ninguna RO del brain aplica a este requisito.

## 3. Alcance
**SÍ**
- **Núcleo · franja `cuota`:** `GET account` agrega la franja `cuota` cuando el plan tiene límite de trabajos y
  `uso.trabajosMes × 100 ≥ limites.trabajosMes × 80`, en cualquier estado de la cuenta, con el texto de S1 y la acción
  «Ver planes» → `/configuracion/plan`. Va después de la franja del estado (`prueba`, `pago_pendiente` o `suspendida`) y
  antes de `correo_sin_verificar` y `soporte`. `Franja["tipo"]` suma `"cuota"`.
- **SDK** (`capabase_core/src/client.ts`): `notifications()` → `GET /notifications` (`{ items, unread }`),
  `readNotification(id)` → `POST /notifications/<id con encodeURIComponent>/read`, `readAllNotifications()` →
  `POST /notifications/read-all`; el tipo del aviso de la app exportado por `client-types`. `account()` y
  `resendVerification()` se reutilizan de los bloques 4 y 2; si al construir faltan, se agregan aquí una sola vez.
- **Componentes por props** en `capa_estructura_sass/src/avisos/`, adaptados de `v0/avisos` (mismos textos, primitivas de
  `src/ui/`): `CampanaAvisos` (insignia con «9+» sobre 9, panel con los 5 más recientes, «Marcar todo como leído», «Ver
  todos»), `PaginaAvisos` (resumen, filtro «Todos» / «Sin leer», grupos por día, marcar leído y marcar todo) y
  `FranjaCuenta` (una fila por franja; la de soporte fija arriba; acción como enlace cuando la franja trae `accion`).
- **Contenedores** que llaman al SDK, en los puntos de montaje de RF-35 y sin props: `src/marco/campana-avisos.tsx`
  (carga los avisos al montar y otra vez al abrir el panel), `src/marco/franja-cuenta.tsx` (carga `GET account` al montar)
  y `src/rutas/avisos.tsx` (página `/avisos`). El aviso del núcleo se muestra con `asunto` como título, `cuerpo` como texto,
  `creado` como fecha y leído = `estado === "leido"`.
- **Franja de correo sin verificar con «Reenviar»** (dejada por RF-36): botón que llama a `api.resendVerification()`, con
  «Reenviando…» en vuelo y el resultado en la misma franja.
- Errores del núcleo tal como vienen (`ApiError.message`) con `role="alert"`; botón deshabilitado con gerundio mientras
  la acción está en vuelo y vuelta al texto inicial al terminar (Regla D).
- Las piezas de RF-40 cumplen las reglas de RF-34: solo las 10 variables de tema, ningún ancho mayor a 375 px fuera de un
  punto de quiebre, sin temporizadores de demostración.

**NO**
- Montar las piezas en los nichos, los archivos de página de `/avisos`, el `matcher` y `@capabase/estructura/marco`
  (→ RF-35, bloque 1 de esta tanda · Spec §1.9 RF-35). Este bloque solo cambia el cuerpo de los tres módulos, sin cambiar su
  ruta de archivo ni su nombre exportado.
- Preferencias de avisos en `/configuracion/avisos` (→ RF-38, bloque 4 de esta tanda · Spec §1.9 RF-38).
- La pantalla Plan, a la que llevan «Elegir plan», «Actualizar medio de pago» y «Ver planes» (→ RF-39, bloque 5 de esta
  tanda · Spec §1.9 RF-39) y la pantalla `/acceso/verificar` (→ RF-36, bloque 2 de esta tanda · Spec §1.9 RF-36).
- El registro de avisos de la consola `/plataforma` (→ RF-41, bloque 7 de esta tanda · Spec §1.9 RF-41, que nombra
  «avisos» entre sus pantallas; su spec aún no está escrita).
- Cambiar los textos ni las acciones de las franjas que el núcleo ya arma (`prueba`, `pago_pendiente`, `suspendida`,
  `correo_sin_verificar`, `soporte`), ni agregarles acciones que el servidor no manda (los textos de `v0/avisos/lib/mock.ts`
  son de muestra).
- Enlace por aviso para navegar a su pantalla: `GET notifications` no lo entrega (§7 P2).
- Refresco periódico del contador, avisos emergentes de `sonner` de las demos y cualquier `setTimeout`/`setInterval`.
- Cambiar `capabase_core/src/avisos/**`, `src/api/**`, `src/engine/**`, `src/auth/**`, `src/cuentas/**` u otro archivo de
  `src/plataforma/` que no sea `cuenta.ts`.
- Copiar `lib/mock.ts`, `app/demo/**`, `use-avisos-demo.ts` o la marca de demostración de v0.
- Actualizar `capabase_core/docs/CONTRATO-UI.md` con los métodos nuevos (§8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/cuenta.ts` | modificar | franja `cuota` (S1), en el orden de §3 |
| `capabase_core/src/types.ts` | modificar | `"cuota"` en `Franja["tipo"]` |
| `capabase_core/src/client.ts` | modificar | `notifications`, `readNotification`, `readAllNotifications`; `account` y `resendVerification` solo si faltan |
| `capabase_core/src/client-types.ts` | modificar | exporta el tipo del aviso de la app (`AvisoApp`) |
| `capabase_core/test/cuenta-cuota.test.ts` | crear | C1–C3 |
| `capabase_core/test/client-avisos.test.ts` | crear | C4 (con `fetch` simulado) |
| `capa_estructura_sass/src/avisos/campana-avisos.tsx` | crear | `CampanaAvisos` por props (de v0) |
| `capa_estructura_sass/src/avisos/pagina-avisos.tsx` | crear | `PaginaAvisos` por props (de v0) |
| `capa_estructura_sass/src/avisos/franja-cuenta.tsx` | crear | `FranjaCuenta` por props (de v0) con el botón «Reenviar» |
| `capa_estructura_sass/src/avisos/use-abrir-aviso.ts` | crear | marcar leído al abrir un aviso (de v0, sin navegación por enlace) |
| `capa_estructura_sass/src/avisos/aviso-de-api.ts` | crear | aviso del núcleo → aviso de pantalla (§3) |
| `capa_estructura_sass/src/avisos/estilo.test.ts` | crear | C21 |
| `capa_estructura_sass/src/comun/use-accion.ts` | crear o modificar | lo crea RF-36 (bloque 2): se reutiliza y solo se suma lo que falte (`limpiarError`, `mensajeDeError`), sin cambiar lo existente |
| `capa_estructura_sass/src/lib/formato.ts` | crear o modificar | `formatoFechaRelativa`, `formatoHora`, `claveDia`, `etiquetaDia` (de v0) si un bloque anterior no los dejó |
| `capa_estructura_sass/src/marco/campana-avisos.tsx` | modificar | contenedor de la campana |
| `capa_estructura_sass/src/marco/franja-cuenta.tsx` | modificar | contenedor de las franjas |
| `capa_estructura_sass/src/rutas/avisos.tsx` | modificar | contenedor de la página `/avisos` |
| `capa_estructura_sass/src/marco/campana-avisos.test.tsx` | crear | C5–C11 |
| `capa_estructura_sass/src/rutas/avisos.test.tsx` | crear | C12–C16 |
| `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` | crear | C17–C20 |
| `capa_estructura_sass/package.json` | modificar | solo si faltan: `jsdom` y `@testing-library/react` en `devDependencies` (S4) |
| `pnpm-lock.yaml` | modificar | solo si cambia `capa_estructura_sass/package.json` (lo regenera `pnpm install`) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (RF-40; con varias RF en el bloque se citan «RF-40 · Cn»). Las pruebas del núcleo corren con
`pnpm --filter @capabase/core test`; las del paquete, con `pnpm --filter @capabase/estructura test`, en entorno jsdom
(comentario `// @vitest-environment jsdom` por archivo o la configuración que dejó el bloque 1), con
`@capabase/core/client` y `next/navigation` simulados y datos inventados. RN-06 y los términos de rubro de estos archivos
ya los miden RF-34 · C12 y C13, que recorren todo `capa_estructura_sass/src/`.

- **C1** · Dado una empresa en estado `activa` con el plan `inicial` (límite 30 trabajos), el correo de la persona
  verificado, sin sesión de soporte, 24 trabajos creados en diciembre de 2026 y el reloj en `2026-12-15T15:00:00Z` ·
  Cuando la persona pide `GET /api/account` · Entonces responde 200 y `franjas` es exactamente
  `[{ "tipo": "cuota", "texto": "Usaste 24 de 30 trabajos de este mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de enero.", "accion": { "etiqueta": "Ver planes", "href": "/configuracion/plan" } }]`
  · **Verifica:** `capabase_core/test/cuenta-cuota.test.ts` › «C1 · franja de cuota al 80 %»
- **C2** · Dado el caso de C1 con cuatro variantes: (a) 23 trabajos; (b) 30 trabajos; (c) plan `empresa` (límite 1000) y
  800 trabajos; (d) un `planId` que ya no está en el catálogo (`limites: null`) · Cuando la persona pide `GET /api/account`
  en cada variante · Entonces en (a) no hay franja `cuota`; en (b) su texto empieza con «Usaste 30 de 30 trabajos de este
  mes.»; en (c) empieza con «Usaste 800 de 1.000 trabajos de este mes.»; y en (d) no hay franja `cuota`
  · **Verifica:** `capabase_core/test/cuenta-cuota.test.ts` › «C2 · bordes de la franja de cuota»
- **C3** · Dado una empresa en `prueba` (plan `profesional`, límite 150) con 120 trabajos del mes, la persona con
  `correoVerificado: false` y el reloj en `2026-12-15T15:00:00Z` · Cuando pide `GET /api/account` · Entonces los `tipo` de
  `franjas`, en orden, son `["prueba", "cuota", "correo_sin_verificar"]`, y la franja `prueba` sigue con el mismo texto y
  la misma acción que antes del cambio
  · **Verifica:** `capabase_core/test/cuenta-cuota.test.ts` › «C3 · orden de las franjas»
- **C4** · Dado `fetch` simulado que responde 200 con `{"items":[],"unread":0}` o `{"ok":true}` · Cuando se llaman
  `api.notifications()`, `api.readNotification("a/1")` y `api.readAllNotifications()` · Entonces `fetch` recibe, en ese
  orden, `GET /api/notifications`, `POST /api/notifications/a%2F1/read` y `POST /api/notifications/read-all`, los tres con
  `credentials: "same-origin"`; con `fetch` que responde 403 `{"error":"Tu rol no permite esta acción"}`,
  `api.readAllNotifications()` rechaza con un `ApiError` de `status` 403 y ese `message` literal; y el texto de
  `capabase_core/src/client.ts` contiene una sola vez cada uno de `"/notifications"`, `"/notifications/read-all"`,
  `"/account"` y `"/auth/verify/resend"` (sin métodos duplicados entre bloques)
  · **Verifica:** `capabase_core/test/client-avisos.test.ts` › «C4 · métodos de avisos del SDK»
- **C5** · Dado `api.notifications` que resuelve `unread: 12` (12 avisos sin leer), `unread: 3` o `unread: 0` · Cuando se
  monta `<CampanaAvisos />` de `@capabase/estructura/marco` · Entonces el botón tiene `aria-label` «Avisos, 12 sin leer» y
  la insignia dice «9+»; con 3, «Avisos, 3 sin leer» y la insignia dice «3»; con 0, «Avisos, 0 sin leer» y no hay insignia
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C5 · contador de la campana»
- **C6** · Dado `api.notifications` con 7 avisos de asunto «Aviso 1» … «Aviso 7» (`creado` creciente, el 7 el más
  nuevo), con «Aviso 7» y «Aviso 6» en estado `enviado` y el resto `leido` · Cuando la persona hace clic en la campana ·
  Entonces el panel muestra el título «Avisos», exactamente 5 avisos en el orden «Aviso 7», «Aviso 6», «Aviso 5», «Aviso 4»,
  «Aviso 3», cada uno con su `cuerpo`; solo los dos primeros llevan el texto «(sin leer)»; hay un enlace «Ver todos» con
  `href="/avisos"`; y `api.notifications` se llamó dos veces (al montar y al abrir)
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C6 · lista breve de los 5 más recientes»
- **C7** · Dado `api.notifications` que resuelve `{ items: [], unread: 0 }` · Cuando abre el panel · Entonces se ve «No
  tienes avisos» y «Aquí verás cuando termine un trabajo o cambie algo en tu empresa.», y el botón «Marcar todo como
  leído» está deshabilitado
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C7 · campana sin avisos»
- **C8** · Dado el panel abierto con `unread: 2` y `api.readAllNotifications` pendiente · Cuando hace clic en «Marcar todo
  como leído» · Entonces mientras la promesa está pendiente el botón dice «Marcando…» y está deshabilitado;
  `api.readAllNotifications` se llamó una vez; al resolver no hay insignia, el `aria-label` es «Avisos, 0 sin leer», ningún
  aviso lleva «(sin leer)» y el botón vuelve a decir «Marcar todo como leído», deshabilitado
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C8 · marcar todo desde la campana»
- **C9** · Dado el panel de C8 y `api.readAllNotifications` que rechaza `ApiError(403, "Tu rol no permite esta acción")`
  · Cuando hace clic en «Marcar todo como leído» · Entonces un elemento `role="alert"` del panel muestra «Tu rol no permite
  esta acción», la insignia sigue en «2» y el botón vuelve a «Marcar todo como leído» habilitado
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C9 · error al marcar todo»
- **C10** · Dado el panel de C6 · Cuando hace clic en «Aviso 7» (sin leer) · Entonces `api.readNotification` se llamó una
  vez con el `id` de «Aviso 7»; al resolver, «Aviso 7» ya no lleva «(sin leer)» y el `aria-label` pasa a «Avisos, 1 sin
  leer»; con `api.readNotification` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e
  inténtalo de nuevo.")`, bajo «Aviso 7» aparece un `role="alert"` con ese texto literal y el contador sigue en 2
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C10 · marcar leído un aviso»
- **C11** · Dado `api.notifications` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e
  inténtalo de nuevo.")` · Cuando abre el panel y hace clic en «Reintentar» con la siguiente llamada pendiente · Entonces
  antes del clic el panel muestra ese texto literal con `role="alert"` y el botón «Reintentar»; en vuelo el botón dice
  «Reintentando…» y está deshabilitado; al resolver con un aviso «Aviso 1» la lista lo muestra
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C11 · error al cargar y reintentar»
- **C12** · Dado el reloj en `2026-12-06T15:00:00Z` y `api.notifications` con 3 avisos: «Aviso A» (`enviado`, creado
  `2026-12-06T13:00:00Z`), «Aviso B» (`enviado`, `2026-12-06T12:00:00Z`) y «Aviso C» (`leido`, `2026-12-05T15:00:00Z`) ·
  Cuando se monta el `default` de `@capabase/estructura/rutas/avisos` · Entonces mientras la carga está pendiente se ve
  «Cargando tus avisos…» y un elemento con `aria-busy="true"`; al resolver se ve el `h1` «Avisos», «Tienes 2 avisos sin
  leer.», las opciones «Todos» y «Sin leer (2)», el encabezado «Hoy» sobre A y B y el encabezado «Ayer» sobre C
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C12 · página de avisos con datos»
- **C13** · Dado la página de C12 · Cuando hace clic en «Sin leer (2)» · Entonces se ven A y B y no C; y con los 3 avisos
  en `leido`, al elegir «Sin leer» se ven «No tienes avisos sin leer», «Ya revisaste todo. Puedes ver los avisos anteriores
  en Todos.» y un botón «Ver todos» que, al pulsarlo, vuelve a mostrar los 3
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C13 · filtro sin leer»
- **C14** · Dado la página de C12 · Cuando hace clic en «Aviso A» · Entonces `api.readNotification` se llamó una vez con
  su `id` y al resolver se ve «Tienes 1 aviso sin leer.»; al marcar también «Aviso B», «Estás al día.»; con
  `api.readNotification` que rechaza `ApiError(403, "Tu rol no permite esta acción")`, bajo «Aviso A» aparece un
  `role="alert"` con ese texto y sigue «Tienes 2 avisos sin leer.»
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C14 · marcar leído en la página»
- **C15** · Dado la página de C12 y `api.readAllNotifications` pendiente · Cuando hace clic en «Marcar todo como leído» ·
  Entonces en vuelo el botón dice «Marcando…» y está deshabilitado; al resolver se ve «Estás al día.» y el botón vuelve a
  «Marcar todo como leído», deshabilitado; con `api.readAllNotifications` que rechaza `ApiError(403, "Tu rol no permite
  esta acción")`, un `role="alert"` muestra ese texto y el botón queda habilitado
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C15 · marcar todo en la página»
- **C16** · Dado `api.notifications` que resuelve `{ items: [], unread: 0 }` · Cuando se monta la página · Entonces se ven
  «No tienes avisos» y «Aquí verás cuando termine un trabajo, se una un miembro o cambie algo en tu cuenta.»; y con
  `api.notifications` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de
  nuevo.")`, se ven «No pudimos cargar tus avisos», ese texto literal con `role="alert"` y el botón «Reintentar», que al
  pulsarlo llama otra vez a `api.notifications`
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C16 · página vacía y error de carga»
- **C17** · Dado `api.account` que resuelve `franjas` con, en este orden: `prueba` «Te quedan 9 días de prueba» (acción
  «Elegir plan» → `/configuracion/plan`), `pago_pendiente` «No pudimos cobrar tu plan» (acción «Actualizar medio de pago» →
  `/configuracion/plan`), `suspendida` con el texto de RF-13 (sin acción) y `cuota` «Usaste 24 de 30 trabajos de este mes.
  Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de enero.» (acción «Ver planes» →
  `/configuracion/plan`) · Cuando se monta `<FranjaCuenta />` de `@capabase/estructura/marco` · Entonces dentro de una
  sección con `aria-label` «Estado de tu cuenta» se ven los cuatro textos en ese orden; hay enlaces «Elegir plan»,
  «Actualizar medio de pago» y «Ver planes», cada uno con `href="/configuracion/plan"`; la franja suspendida no tiene
  enlace; y solo las franjas `pago_pendiente` y `suspendida` llevan el texto oculto «Importante: »
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C17 · franjas de estado de cuenta»
- **C18** · Dado `api.account` con `franjas` = `[soporte «Sesión de soporte de Operador Prueba · solo lectura · termina a
  las 15:30», prueba «Te quedan 9 días de prueba»]` · Cuando se monta `<FranjaCuenta />` · Entonces la franja de soporte
  queda fuera de la sección «Estado de tu cuenta», tiene `role="status"`, las clases `sticky` y `top-0`, y muestra su texto
  literal; la de prueba queda dentro de la sección
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C18 · franja de sesión de soporte»
- **C19** · Dado `api.account` que resuelve `franjas: []`, o que rechaza `ApiError(0, "No hay conexión con el servidor.
  Revisa tu conexión e inténtalo de nuevo.")` · Cuando se monta `<FranjaCuenta />` · Entonces el contenedor del render queda
  sin texto y sin ninguna `section`, enlace ni botón (la página sigue y nada se rompe)
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C19 · sin franjas o sin cuenta no se dibuja nada»
- **C20** · Dado `api.account` con la franja `correo_sin_verificar` «Confirma tu correo» (sin `accion`) y
  `api.resendVerification` pendiente · Cuando hace clic en el botón «Reenviar» de esa franja · Entonces en vuelo el botón
  dice «Reenviando…» y está deshabilitado; `api.resendVerification` se llamó una vez; al resolver aparece un
  `role="status"` con «Te enviamos un enlace nuevo. Revisa también la carpeta de spam.»; con `api.resendVerification` que
  rechaza `ApiError(429, "Demasiados intentos. Espera unos minutos y vuelve a intentar.")`, un `role="alert"` muestra ese
  texto literal y el botón vuelve a «Reenviar» habilitado
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C20 · reenviar el enlace de confirmación»
- **C21** · Dado los archivos `*.ts` y `*.tsx` de `capa_estructura_sass/src/avisos/` más `src/marco/campana-avisos.tsx`,
  `src/marco/franja-cuenta.tsx` y `src/rutas/avisos.tsx`, sin los `*.test.*` · Cuando la prueba los recorre · Entonces
  ninguno tiene (a) un color literal, una utilidad de color de la paleta de Tailwind ni una variable fuera de las 10 de
  RF-34, con las mismas reglas (a), (b) y (c) de RF-34 · C9 (por ejemplo, ningún `text-muted-foreground`,
  `text-primary-foreground`, `text-destructive-foreground` ni `ring-ring`); (b) un ancho sin punto de quiebre mayor a
  375 px, con la regla de RF-34 · C11; ni (c) `setTimeout(` o `setInterval(`
  · **Verifica:** `capa_estructura_sass/src/avisos/estilo.test.ts` › «C21 · avisos y franjas usan el tema, caben en 375 px y no simulan tiempos»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura nueva en el núcleo: `cuenta.ts` solo lee (cuenta trabajos y arma la franja). Desde la
  interfaz, «marcar leído» y «marcar todo» cambian `estado` a `leido` en `avisos` por las rutas que ya existen (RF-25);
  no hay forma de volver a «sin leer» desde la app, sin efecto en correos ni cobros. Las pruebas usan el `fetch` y el SDK
  simulados; ningún envío real ni base de producción.
- **Riesgo de seguridad:** ninguna ruta nueva del handler. Una sesión de soporte (solo lectura) recibe 403 al marcar
  leído: la interfaz lo muestra (C9, C14, C15). El aviso del núcleo no trae enlace ni token. Nada de `.data/`, `.env*` ni
  `idea_base/`.
- **Nivel esperado: alto** (nunca auto-merge). Lo sube `capabase_core/src/plataforma/cuenta.ts` (`riesgo.reglas_proyecto`
  de `factory.config.json`: «estado de cuenta de todos los SaaS») y, si se tocan, `capa_estructura_sass/package.json` y
  `pnpm-lock.yaml` (tabla de `scripts/fabrica/riesgo.mjs`). El código del bloque pasa de 400 líneas (medio), sin cambiar el
  máximo. La tanda ya sale alta por RF-35.
- **S1** · Texto de la franja `cuota` (no está en la Spec ni en el diseño): «Usaste {usados} de {limite} trabajos de este
  mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de {mes}.», con {mes} = el mes siguiente al mes
  calendario de America/Santiago, en minúscula, y los números con punto de miles («1.000», como RF-10); acción «Ver
  planes» → `/configuracion/plan`. Fuente: Spec RF-40 «según `v0/avisos`» y `v0/avisos/lib/mock.ts:50-54` (texto y acción
  de la franja de ejemplo, con los números y el mes como variables); destino igual al de las demás franjas
  (`cuenta.ts:18`). Ver §7 P1.
- **S2** · La franja `cuota` sale en cualquier estado y también al 100 %: RF-40 dice «cuota ≥ 80 %» sin excepciones y el
  diseño §7.3 nombra 80 % y 100 % como franjas. Ver §7 P1.
- **S3** · El botón «Reenviar» (diseño §6), «Reenviando…» (`v0/configuracion/…/seccion-perfil.tsx:135`) y el mensaje «Te
  enviamos un enlace nuevo. Revisa también la carpeta de spam.» (`v0/acceso/…/estado-verificacion.tsx:59`, el mismo que usa
  RF-36 · C16) son los textos de la franja de correo; el texto «Confirma tu correo» sigue siendo el del servidor.
- **S4** · Las pruebas del paquete con clics necesitan DOM (jsdom y Testing Library). RF-34 (bloque 1) fija el entorno node
  sin jsdom (su S3), mientras RF-37, RF-38 y RF-39 suponen jsdom y Testing Library dejados por el bloque 1 y RF-36 excluye
  el `package.json`. Si al construir este bloque faltan, se suman aquí como `devDependencies` del paquete (§4); si ya están,
  no se toca el `package.json`. Aviso para INT-1: nadie en la tanda tiene hoy esa suma en su SÍ.
- **S5** · `use-accion.ts`: RF-36 lo crea en `src/comun/` y RF-39 lo nombra en `src/componentes/comun/`. Este bloque usa
  el que exista en `src/comun/` (el que crea el primer bloque) y no crea un segundo.
- **S6** · Si `GET account` falla, `<FranjaCuenta />` no dibuja nada (C19): las franjas acompañan a la página y la vista v0
  no tiene estado de error. La campana y la página sí muestran el error (C11, C16).
- **S7** · El panel de la campana muestra los 5 más recientes (`v0/avisos/…/campana-avisos.tsx:34`) y el contador sale de
  `unread` de `GET notifications` (RF-25), no de contar la lista.

## 7. Preguntas abiertas
- P1 · ¿La franja de cuota dice «Usaste {usados} de {limite} trabajos de este mes. Al llegar al límite no podrás iniciar
  trabajos nuevos hasta el 1 de {mes}.» con «Ver planes», y sale igual al 100 % y en una cuenta suspendida? · **Bloquea:**
  no · **Se resuelve con:** Spec RF-40 (sin texto) y `v0/avisos/lib/mock.ts:50-54`; la spec RF-11 de la tanda #18 la dejó
  fuera por no tener texto (su S8). Esta spec toma S1 y S2; otra respuesta cambia solo el texto de C1, C2 y C17.
- P2 · ¿Cada aviso debe llevar a su pantalla al pulsarlo? RF-30 dice que «los enlaces llevan a la pantalla indicada», pero
  `GET notifications` no entrega el enlace (`capabase_core/src/avisos/avisos.ts:48`). · **Bloquea:** no · **Se resuelve
  con:** Spec RF-25 (lo que entrega el canal app). Esta spec solo marca leído al pulsar; sumar el enlace cambia RF-25 en el
  núcleo y sería otra tarea.

## 8. Fuera de la Spec
- Navegar desde un aviso a su pantalla (el componente de v0 lo admite con `href`): el núcleo no lo entrega (§7 P2).
- Actualizar el contador sin recargar la página (sondeo cada cierto tiempo): v0 lo simula con temporizadores; la Spec no
  lo pide. La campana recarga al abrir el panel.
- Las acciones de muestra de `v0/avisos/lib/mock.ts` («Pagar saldo» en la suspendida, «Reenviar enlace» como enlace) y sus
  textos largos con datos de ejemplo: las franjas muestran lo que manda el servidor.
- Documentar los métodos nuevos en `capabase_core/docs/CONTRATO-UI.md` (diseño §14): ningún requisito lo pide en RF-40.
