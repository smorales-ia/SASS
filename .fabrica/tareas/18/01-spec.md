# Spec · bloque 3/8 · avisos y correo (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-25 · C1». -->

- **Bloque:** 3/8 · **RF:** RF-25, RF-26, RF-27, RF-29, RF-30 · **Base:** no

---

<!-- 01-spec-RF-25.md -->
# Spec · tarea 18 · RF-25 · Avisos: registro, canal app y reintentos de correo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)
- **Reescrita con las Respuestas del issue** (`issue.md:18-49`, dos rondas): INT-1 · P1, P2, P6, P7 y P8; RF-25 · P2;
  RF-26 · P1 (segunda ronda); RF-14 · P2 (segunda ronda, para el NO); y «se acepta el supuesto» (`issue.md:35` y
  `issue.md:49`). La numeración C1…C23 de la versión anterior se conserva (INT-1 y otras specs la citan); C24 y C25 son
  nuevos.

## 1. Objetivo
El núcleo gana el registro de avisos: `avisos.emitir(evento, datos)` deja un aviso por destinatario y canal (app y
correo) sin duplicar y envía cada correo con su HTML, su botón y el nombre del producto; cada persona con sesión lista y
marca como leídos sus avisos de la app; un correo que no salió se reintenta con espera creciente hasta quedar
`fallido`, salvo los que llevan un enlace con token, que no se guardan ni se reintentan. Es la base de los correos de
verificación, recuperación, invitación y consola de esta tanda (solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-25** (fila del mapa: línea 95, sin ⚠).
- Spec §1.7 · **RF-26** («HTML mínimo: nombre del producto, párrafos y un botón con el enlace») y **RF-29**
  (`{producto}` = `pack.branding.productName`): por qué todo correo lleva el producto.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde 404 como si no existiera) · **RN-09** (sin proveedor de correo,
  los avisos quedan en la app y el sistema funciona igual).
- Spec §1.2 · **RF-01** («avisos» es colección por empresa: solo por `store.paraEmpresa(orgId)`; `01-spec-RF-01.md` NO la
  deja a esta RF) · **RF-02** (filtro de igualdad; `01-spec-RF-02.md` C11 y S5) · **RF-03** (a) matriz: toda ruta con
  sesión tiene su caso en `capabase_core/test/aislamiento/casos-*.ts`; (b) ninguna colección por empresa se abre con
  `store.collection` fuera de `capabase_core/src/datos/`. Las construye el bloque 1, que va antes.
- Spec §1.3 · **RF-09** (los tokens de verificación, recuperación, invitación y alta de operador: «se guarda solo su
  SHA-256»).
- Vecinas del mismo bloque (se construyen juntas): **RF-26** (`Correo.enviar`, `htmlCorreo(asunto, cuerpo, boton?,
  producto?)` y `botonCorreo(evento, enlace, producto)` en `capabase_core/src/avisos/correo.ts`, `app.correo`;
  `01-spec-RF-26.md` §3 NO deja a esta RF «llamar a `htmlCorreo` y a `botonCorreo` al enviar cada correo») · **RF-27**
  (preferencias; `emitir` las consulta) · **RF-29** (catálogo `catalogoAvisos`: destinatarios, canales, `apagable`,
  `producto`) · **RF-30** (textos). Spec §1.5 **RF-16** (consola de avisos, bloque 7) y Spec §1.7 **RF-28** (tarea
  horaria, no está en este issue).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §3
  (campos de la colección `avisos`), §10 (avisos: «espera creciente»), §14 (rutas `notifications`).
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados) · RO-45 (`.data/` no se sube).
- Skill `reglas-proyecto`: textos sobrios; la prueba del núcleo va en `capabase_core/test/` (gana sobre la regla de tests
  co-ubicados de la skill `spec-factory`; se reporta); `src/api/**` y `src/engine/**` son riesgo alto.
- `capabase_core/docs/PRIVACIDAD.md` §2 (qué se guarda) y §7 (baja): hoy no nombran la colección `avisos` (medido: la
  palabra solo sale en §2 como ajuste de la organización y «avisos de validación» de los trabajos).
- Premisa medida (FA-48): `capabase_core/src/avisos/`, `capabase_core/src/datos/`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/test/aislamiento/` no existen hoy; los crean este bloque y el bloque 1.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - INT-1 · P1 (`issue.md:22`): toda ruta con sesión de empresa necesita su caso en la matriz → C20, C21.
  - INT-1 · P2 (`issue.md:23`): RF-25 lleva `casos-notificaciones.ts` en su §4 → §4, C20, C21.
  - INT-1 · P6 (`issue.md:27`): RF-25 llama a `htmlCorreo` al enviar todo correo; botón `verificar_correo` «Confirmar mi
    correo», `recuperar_contrasena` «Crear contraseña nueva», `invitacion` «Aceptar invitación», otro evento con enlace
    «Abrir {producto}», sin enlace sin botón → C16, C24.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan; si
    fallan quedan `fallido` → C17, C18.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → C22.
  - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra también sus `avisos` (y sus `sesiones`, `tokens`,
    suscripción e invitaciones, cada uno en la RF que crea su colección) → C19, C23.
  - RF-26 · P1 (`issue.md:41`, segunda ronda): `htmlCorreo(asunto, cuerpo, boton?, producto?)`; `emitir` y `reintentar`
    de RF-25 lo llaman siempre con `pack.branding.productName`, así `pago_recibido` y `soporte_ingreso` llevan el nombre
    del producto; los textos del botón viven en `botonCorreo` de `avisos/correo.ts` y esta RF lo adopta → C7, C16, C22,
    C24, C25.
  - RF-14 · P2 (`issue.md:46`): el correo `alta_operador` no deja nada en `avisos` → se mantiene en el NO.
  - RF-05 · P1 (`issue.md:39`): RF-25 nombra `PRIVACIDAD.md` en su §4 → §4, C23 (ya estaba).
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): S1…S14 de esta spec.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `avisos.emitir(evento, datos)` crea un registro en la colección `avisos` por cada destinatario que el catálogo del
  evento da y por cada canal del evento (`app`, `correo`), con `orgId`, `uid` (si el destinatario tiene cuenta),
  `evento`, `canal`, `estado`, `intentos`, `asunto`, `cuerpo`, `clave` y `creado` (RF-25 · diseño §3).
- Clave de idempotencia evento + empresa + usuario + período: emitir de nuevo con la misma clave no crea registros ni
  vuelve a enviar el correo, también con dos llamadas simultáneas; otro período sí crea registros (RF-25).
- Primer envío del correo al emitir, por `app.correo` de RF-26: si sale, `estado: "enviado"`; si falla, queda
  `pendiente` con `error` y `emitir` no lanza (RF-25 · RN-09).
- Todo envío de correo (el primero en `emitir` y cada reintento de `reintentar`) lleva `html` armado con
  `htmlCorreo(asunto, cuerpo, boton, producto)` de RF-26, con `boton` = `botonCorreo(evento, enlace, producto)` de RF-26 y
  `producto` = el producto con que se armó el módulo: con enlace, un botón con el texto de su evento; sin enlace, sin
  botón; siempre el nombre del producto (Respuestas INT-1 · P6 y RF-26 · P1).
- Un reintento de un correo con enlace sin token lleva el mismo botón que el primer envío (Respuesta RF-26 · P1:
  `reintentar` llama a `htmlCorreo` igual que `emitir`; INT-1 · P6: todo correo con enlace lleva su botón).
- Los textos de los botones no se escriben en `avisos.ts`: vienen de `botonCorreo` (Respuesta RF-26 · P1).
- Correos con token (`verificar_correo`, `recuperar_contrasena`, `invitacion`): el registro del aviso no guarda el
  enlace ni el token; si el envío falla, queda `fallido` y no se reintenta (Respuesta INT-1 · P7 · RF-09).
- Reintentos de correo: `avisos.reintentar(ahora)` (`ahora` es un `Date`), que la tarea horaria llamará, reenvía cada
  correo `pendiente` de toda empresa cuya espera venció, con esperas de 1, 2, 4, 8 y 16 h entre intentos; tras el 5.º
  reintento fallido queda `fallido` y no se vuelve a intentar (RF-25).
- Canal app por HTTP, con sesión de cualquier rol: `GET notifications` (avisos de la app de la persona y contador de no
  leídos), `POST notifications/:id/read` y `POST notifications/read-all` (RF-25).
- Aviso de otra empresa o de otra persona: 404 y nada cambia (RN-01 · RF-01).
- Las tres rutas entran en `RUTAS` con `sesion: true` y tienen su caso en la matriz de aislamiento, en
  `capabase_core/test/aislamiento/casos-notificaciones.ts` (RF-03 · Respuestas INT-1 · P1 y P2).
- La colección `avisos` solo se abre por `store.paraEmpresa(orgId)`, nunca con `store.collection` fuera de
  `capabase_core/src/datos/` (RF-01 · RF-03 b); las búsquedas pasan el campo como filtro de igualdad (RF-02).
- Dar de baja la empresa (`DELETE org`) borra todos sus `avisos` y ninguno de otra empresa (Respuesta RF-25 · P2).
- `capabase_core/docs/PRIVACIDAD.md` nombra la colección `avisos` en §2 y su borrado en la baja en §7 (Respuestas
  RF-25 · P2 y RF-05 · P1).
- El motor expone el módulo como `app.avisos` (armado con su store, `app.correo`, el catálogo y
  `pack.branding.productName`); `capabase.ts` solo lo crea y delega (issue #18, «Notas» · Respuestas INT-1 · P8 y
  RF-26 · P1).

**NO**
- El adaptador de correo (`consola`, `brevo`, `webhook`), su log, el cuerpo de `htmlCorreo` (escape, sin imágenes) y los
  textos de `botonCorreo` (→ #18 RF-26 · Spec §1.7, mismo bloque 3; `01-spec-RF-26.md` §3 SÍ).
- Apagar un evento por correo, los eventos que no se apagan y las rutas `GET/PUT notifications/preferences` con su archivo
  de casos `casos-avisos.ts` (→ #18 RF-27 · Spec §1.7, mismo bloque 3).
- El contenido del catálogo (destinatarios, canales, `apagable` de cada evento) y los textos con sus variables (→ #18
  RF-29 y RF-30 · Spec §1.7, mismo bloque 3).
- El correo `alta_operador`: no pasa por `avisos.emitir` ni deja nada en `avisos`; lo envía RF-14 con `htmlCorreo` y
  `botonCorreo` (→ #18 RF-14 · Spec §1.5, bloque 6 · Respuestas RF-14 · P2 y RF-26 · P1).
- Emitir los avisos reales de verificación, recuperación, invitación, contraseña cambiada, soporte o pago, y armar sus
  enlaces y tokens: lo hace la RF que dispara cada evento (→ #18 RF-06…RF-09, RF-17, RF-30 · Spec §1.3, §1.5 y §1.7,
  otros bloques de esta tanda).
- Borrar en la baja las `sesiones` (→ #18 RF-04 · Spec §1.3, su C22), los `tokens` y las invitaciones (→ #18 RF-09 y
  RF-08 · Spec §1.3) y la suscripción (→ #18 RF-11 · Spec §1.4): Respuesta RF-25 · P2, cada una en su RF. Los `cobros`
  y la bitácora de plataforma no se borran (Respuesta RF-16 · P1, `issue.md:48`; → #18 RF-16 · Spec §1.5).
- La tarea horaria `avisos` y `POST plataforma/tareas` que la corre (Spec §1.7 RF-28: el issue #18 no la lista en
  «Requisitos»; tanda B sin número, recepción «Pedidos hermanos»). Aquí solo la función `avisos.reintentar(ahora)`.
- Ver los avisos `fallido` y reintentarlos a mano desde la consola (`GET plataforma/notifications`,
  `POST plataforma/notifications/:id/retry`) (→ #18 RF-16 · Spec §1.5, bloque 7; `01-spec-RF-16.md` §4 suma esa función a
  `avisos.ts`).
- Pantallas: campana, contador y página de avisos (issue #18 «Solo backend»; Spec §1.9, tanda C sin número).
- Métodos del SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md` y los avisos en `GET org/export` (§8).
- Purgar avisos viejos por retención (§8); refactor de `capabase.ts` o del enrutador; dependencias nuevas; editar
  `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/avisos.ts` | crear | el módulo: se arma con store, correo, catálogo y producto; `emitir` (registro, clave, primer envío con `htmlCorreo` y `botonCorreo` de RF-26, correos con token), `reintentar` (mismo armado del correo), listar y marcar leídos los avisos de la app, borrar los de una empresa; `avisos` solo por `paraEmpresa` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: expone `app.avisos` armado con lo real (`app.correo`, `catalogoAvisos`, `pack.branding.productName`) y `deleteOrg` llama a la función que borra los avisos de la empresa |
| `capabase_core/src/api/handler.ts` | modificar | `GET notifications`, `POST notifications/:id/read`, `POST notifications/read-all` |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03, bloque 1) las 3 rutas con `sesion: true` |
| `capabase_core/src/types.ts` | modificar | tipo `Aviso` (solo si no vive en `avisos.ts`) |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §2 fila de la colección `avisos`; §7 la baja borra los avisos |
| `capabase_core/test/avisos-registro.test.ts` | crear | pruebas de C1…C14, C16…C20 y C24 |
| `capabase_core/test/aislamiento/casos-notificaciones.ts` | crear | casos de la matriz de RF-03 para las 3 rutas (con `sembrar` y `fotoA` si la forma de `casos-base.ts` los pide) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Datos inventados. En C1–C8, C16–C18 y C24, `avisos` = el módulo de `capabase_core/src/avisos/avisos.ts`
armado en la prueba con el store indicado, `producto: "Producto Prueba"`, un doble de `Correo.enviar` (RF-26) que guarda
sus llamadas (`para`, `asunto`, `texto`, `html`) y un catálogo: en C1–C7, un catálogo de prueba con solo el «evento de
prueba», de la forma de RF-29 (destinatarios `admins`, canales `app` y `correo`, `apagable: true`, asunto «Asunto de
prueba» y cuerpo «Texto de prueba.», ninguno con `{enlace}` ni `{producto}`); en C8, `catalogoAvisos` de RF-29 más el
«evento de prueba»; en C16–C18 y C24, `catalogoAvisos`. La empresa «Empresa Prueba» (A) tiene las admins
`admin1@prueba.test` (uid U1) y `admin2@prueba.test` y un editor; «Otra Empresa» (B) tiene una admin; nadie tiene
preferencias guardadas. En C9–C14 se usa el handler (`createHandlers(app)`) con un `MemoryStore` y avisos sembrados
directo en la colección `avisos`. «Un `<a `» se cuenta como apariciones del texto `<a ` en el `html`.

- **C1** · Dado un `FileStore` en una carpeta temporal con A, y el doble de correo que responde bien · Cuando se llama
  `await avisos.emitir("<evento de prueba>", { orgId: A, periodo: "2026-12" })` · Entonces la colección `avisos` tiene
  exactamente 4 registros: por cada admin, uno con `canal: "app"` y uno con `canal: "correo"`, todos con `orgId` A, ese
  `evento`, una `clave` no vacía y `creado`; ninguno con el `uid` del editor; los 2 de correo con `estado: "enviado"` y
  el doble llamado 2 veces, una con `para: "admin1@prueba.test"` y otra con `para: "admin2@prueba.test"`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C1 · un registro por destinatario y canal»
- **C2** · Dado el estado final de C1 · Cuando se repite la misma llamada a `emitir` (mismo evento, empresa y
  `periodo: "2026-12"`) · Entonces la colección sigue con 4 registros y el doble de correo sigue en 2 llamadas
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C2 · la misma clave no duplica»
- **C3** · Dado una empresa con una admin y sin avisos, en un caso con `FileStore` y en otro con `PostgresStore` sobre
  PGlite · Cuando se llaman dos `emitir` iguales a la vez (`Promise.all`) · Entonces en cada store quedan 2 registros
  (app y correo), el doble de correo se llamó 1 vez y ninguna de las dos promesas rechaza
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C3 · dos emisiones simultáneas no duplican»
- **C4** · Dado el estado final de C1 · Cuando se emite el mismo evento con `periodo: "2027-01"` · Entonces la colección
  tiene 8 registros y el doble de correo suma 4 llamadas
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C4 · otro período crea avisos nuevos»
- **C5** · Dado una empresa con una admin y un doble de correo que lanza `Error("falla de prueba")` · Cuando se llama
  `await avisos.emitir("<evento de prueba>", { orgId, periodo: "2026-12" })` · Entonces la promesa se cumple sin lanzar,
  el registro de app existe y el de correo queda con `estado: "pendiente"`, `intentos: 1` y `error` no vacío
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C5 · un correo que falla no rompe la emisión»
- **C6** · Dado el reloj fijo en t0 = `2026-12-01T10:00:00Z` (`vi.setSystemTime`), una emisión del «evento de prueba» a
  una empresa con una admin hecha en t0 y un doble de correo que siempre lanza · Cuando se llama
  `avisos.reintentar(ahora)` con `ahora` = el `Date` de t0+59 min, t0+1 h, t0+2 h 59 min, t0+3 h, t0+7 h, t0+15 h,
  t0+31 h y t0+100 h, en ese orden (el reloj movido a cada `ahora` antes de la llamada) · Entonces el doble suma una
  llamada en t0+1 h, t0+3 h, t0+7 h, t0+15 h y t0+31 h y ninguna en las demás (6 llamadas contando la de la emisión); el
  registro de correo sigue `pendiente` hasta t0+15 h y desde t0+31 h queda `estado: "fallido"` con `intentos: 6`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C6 · reintentos a 1, 2, 4, 8 y 16 h y después fallido»
- **C7** · Dado el escenario de C6 con un doble que lanza solo en la primera llamada · Cuando se llama
  `avisos.reintentar(<t0+1 h>)` y después `avisos.reintentar(<t0+5 h>)` · Entonces tras la primera el registro de correo
  tiene `estado: "enviado"` y la segunda no llama al doble (2 llamadas en total); la llamada del reintento lleva `para` =
  el correo de la admin y `asunto`, `texto` y `html` iguales a los de la primera llamada; ese `html` contiene «Producto
  Prueba» y ningún `<a `
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 (`reintentar` arma el HTML con el producto)
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C7 · un reintento que sale deja el correo enviado»
- **C8** · Dado, en t0 y con un doble que lanza, un `emitir` del «evento de prueba» en A (`periodo: "2026-12"`) y otro en
  B (cada uno deja sus correos `pendiente`) y un `emitir("verificar_correo", { orgId: A, uid: U1, nombre: "Persona
  Prueba", enlace: "https://app.prueba.test/acceso/verificar?t=tokfalso0", periodo: "v-0" })` (correo `fallido`, C18); y
  en A, con el doble respondiendo bien, otro `emitir` del «evento de prueba» con `periodo: "2027-01"` (correos `enviado` y
  avisos de app) · Cuando se pone el doble a responder bien, se vacía su lista de llamadas y se llama
  `avisos.reintentar(<t0+1 h>)` · Entonces el doble recibe exactamente 3 llamadas (los 2 correos pendientes de A y el de B)
  y los registros `enviado`, `fallido` y de app quedan iguales (`toEqual`) a los de antes
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C8 · reintentar solo toca correos pendientes, de toda empresa»
- **C9** · Dado en la colección `avisos`, para `admin1@prueba.test`: 3 avisos de app (uno con `estado: "leido"`) con
  `creado` distintos y 1 de correo; 1 aviso de app de `admin2@prueba.test`; 1 aviso de app de la admin de B · Cuando
  admin1 con sesión llama `GET /api/notifications` · Entonces responde 200 con `items` = los 3 avisos de app de admin1
  (cada uno con su `id`, `evento` y `estado`), del más nuevo al más viejo por `creado`, y `unread: 2`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C9 · GET notifications lista lo propio con no leídos»
- **C10** · Dado el estado de C9 · Cuando admin1 llama `POST /api/notifications/<id de uno suyo no leído>/read` ·
  Entonces responde 200 con `{ ok: true }` y un `GET /api/notifications` posterior trae ese aviso con `estado: "leido"`
  y `unread: 1`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C10 · marcar un aviso como leído»
- **C11** · Dado el estado de C9 · Cuando admin1 llama `POST /api/notifications/<id>/read` con el id del aviso de
  admin2 y después con el id del aviso de B · Entonces ambas responden 404 y los dos avisos conservan su `estado` en el
  store
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C11 · un aviso ajeno responde 404 y no cambia»
- **C12** · Dado el estado de C9 · Cuando admin1 llama `POST /api/notifications/read-all` · Entonces responde 200 con
  `{ ok: true }`, un `GET /api/notifications` posterior da `unread: 0` y los avisos de admin2 y de B conservan su `estado`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C12 · marcar todo como leído solo toca lo propio»
- **C13** · Dado ninguna cookie de sesión ni cabecera `Authorization` · Cuando se llama `GET /api/notifications`,
  `POST /api/notifications/<id>/read` y `POST /api/notifications/read-all` · Entonces las tres responden 401 con cuerpo
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C13 · sin sesión responde 401»
- **C14** · Dado una persona con rol `lector` y otra con rol `editor`, cada una con un aviso de app no leído · Cuando
  cada una llama `GET /api/notifications` y después `POST /api/notifications/read-all` · Entonces las cuatro llamadas
  responden 200 y un `GET /api/notifications` final de cada una da `unread: 0`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C14 · editor y lector usan sus avisos»
- **C15** · Dado el cambio construido · Cuando se corre, desde la raíz,
  `grep -rnE "collection(<[^>]*>)?\(\s*.avisos." capabase_core/src | grep -v "^capabase_core/src/datos/"` · Entonces la
  salida es vacía: fuera de `datos/` ninguna línea abre `avisos` pasando su nombre literal a `.collection(...)` (el módulo
  la abre por `paraEmpresa` con el nombre en una constante o por una función de `datos/`; RF-03 b la prueba además con su
  recorrido del código). Es grep y no vitest porque mide la forma del código. Hoy el mismo patrón con `orgs` encuentra
  `capabase_core/src/engine/capabase.ts:123` y con `avisos` no encuentra nada
  · **Verifica:** ese comando, salida vacía
- **C16** · Dado `catalogoAvisos`, el doble que responde bien y A sin avisos · Cuando se emiten, uno por uno,
  `verificar_correo` `{ orgId: A, uid: U1, nombre: "Persona Prueba", enlace: E1, periodo: "b-1" }`,
  `recuperar_contrasena` `{ orgId: A, uid: U1, enlace: E2, periodo: "b-2" }`, `invitacion` `{ orgId: A, email:
  "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace: E3, periodo:
  "b-3" }`, `prueba_terminada` `{ orgId: A, empresa: "Empresa Prueba", enlace: E4, periodo: "b-4" }`,
  `cuenta_reactivada` `{ orgId: A, empresa: "Empresa Prueba", periodo: "b-5" }` y `pago_recibido` `{ orgId: A, monto:
  "10000.00", plan: "Plan Prueba", empresa: "Empresa Prueba", periodo: "2026-12" }` (E1…E4 =
  `https://app.prueba.test/x1`… `https://app.prueba.test/x4`) · Entonces el `html` de cada llamada al doble contiene
  «Producto Prueba»; el de las llamadas de los cuatro primeros eventos tiene exactamente un `<a ` cuyo `href` es su enlace
  y cuyo texto es, en ese orden, «Confirmar mi correo», «Crear contraseña nueva», «Aceptar invitación» y «Abrir Producto
  Prueba»; y ningún `html` de `cuenta_reactivada` ni de `pago_recibido` contiene `<a `
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 y RF-26 · P1
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C16 · cada correo lleva el HTML con el botón de su evento y el producto»
- **C17** · Dado `catalogoAvisos`, el doble que responde bien y A sin avisos · Cuando se emite cada uno de
  `verificar_correo`, `recuperar_contrasena` e `invitacion` (datos como en C16, con enlace
  `https://app.prueba.test/acceso/verificar?t=tokfalso1`, `https://app.prueba.test/acceso/restablecer?t=tokfalso2` y
  `https://app.prueba.test/acceso/invitacion?t=tokfalso3`) · Entonces el doble recibe 3 llamadas y el `texto` de cada una
  contiene su enlace completo; la colección `avisos` tiene 3 registros, todos `canal: "correo"` y `estado: "enviado"`; y
  el `JSON.stringify` de la colección no contiene `tokfalso1`, `tokfalso2`, `tokfalso3` ni `?t=`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C17 · un correo con token no deja el enlace en avisos»
- **C18** · Dado el reloj en t0 (C6), `catalogoAvisos` y un doble que siempre lanza · Cuando se emite cada uno de
  `verificar_correo`, `recuperar_contrasena` e `invitacion` (datos de C17) y después se llama `avisos.reintentar` con
  `ahora` = t0+1 h, t0+31 h y t0+100 h · Entonces las tres emisiones se cumplen sin lanzar; los 3 registros de correo
  quedan con `estado: "fallido"`, `intentos: 1` y `error` no vacío desde la emisión; el doble suma exactamente 3 llamadas
  (las de la emisión) al terminar; y el `JSON.stringify` de la colección no contiene `tokfalso1`, `tokfalso2` ni
  `tokfalso3`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C18 · un correo con token que falla queda fallido y no se reintenta»
- **C19** · Dado un `Capabase` con `MemoryStore`, sin `CORREO_PROVEEDOR`, la empresa «Empresa Prueba» creada con
  `POST /api/auth/register` (su admin con sesión) y otra empresa también registrada, y en cada una
  `await app.avisos.emitir("cuenta_reactivada", { orgId, empresa: <su nombre>, periodo: "2026-12" })` (cada empresa
  queda con al menos 2 avisos: app y correo de su admin) · Cuando la admin de «Empresa Prueba» llama `DELETE /api/org`
  con `{ "confirmacion": "Empresa Prueba" }` · Entonces responde 200; `app.store.collection("avisos").find()` no trae
  ningún registro con el `orgId` de «Empresa Prueba»; y los avisos de la otra empresa (2 o más) son iguales (`toEqual`) a
  los que tenía antes de la baja
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C19 · la baja de la empresa borra sus avisos»
- **C20** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` y los casos que exporta
  `capabase_core/test/aislamiento/casos-notificaciones.ts` · Cuando la prueba los importa · Entonces `RUTAS` trae
  `{ metodo: "GET", patron: "notifications", sesion: true }`, `{ metodo: "POST", patron: "notifications/:id/read",
  sesion: true }` y `{ metodo: "POST", patron: "notifications/read-all", sesion: true }`, ninguna con `operador: true`; y
  las claves `"<METODO> <patron>"` de los casos de `casos-notificaciones.ts` son exactamente esas 3
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P2
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C20 · las rutas de avisos están en RUTAS y en la matriz»
- **C21** · Dado el bloque 3 construido, con avisos de app sembrados en A y en B por los casos de `casos-notificaciones.ts`
  · Cuando se corre `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` desde la raíz (antes,
  `test -d node_modules || pnpm install --frozen-lockfile`) · Entonces sale con código 0 con `FileStore` y con
  `PostgresStore`: la completitud de la matriz no encuentra ruta con sesión sin caso; en esos casos la sesión de B recibe
  404 en `POST notifications/<id de un aviso de A>/read`, su `GET notifications` no contiene ningún `id` de aviso de A, y
  tras su `POST notifications/read-all` los avisos de A siguen iguales en la foto de A
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P2
  · **Verifica:** ese comando, código 0
- **C22** · Dado el cambio construido · Cuando se corre, desde la raíz,
  `grep -cE "htmlCorreo|botonCorreo|Confirmar mi correo|Crear contraseña nueva|Aceptar invitación|\.reintentar\(" capabase_core/src/engine/capabase.ts`
  · Entonces imprime `0` (hoy también `0`, medido): el armado del correo, los textos del botón y los reintentos no viven
  en `capabase.ts`, que solo crea el módulo y delega (grep porque mide dónde vive la lógica)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 y RF-26 · P1
  · **Verifica:** ese comando, salida `0`
- **C23** · Dado el cambio construido · Cuando se lee `capabase_core/docs/PRIVACIDAD.md` · Entonces §2 nombra la colección
  `avisos` y §7 (baja) dice que se borran los avisos (hoy ninguno de los dos)
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Verifica:** `git grep -n "colección .avisos." -- capabase_core/docs/PRIVACIDAD.md` con al menos una línea, y
  `awk '/^## 7\./,/^## 8\./' capabase_core/docs/PRIVACIDAD.md | grep -c avisos` imprime 1 o más (un `.md`: no se prueba
  con vitest)
- **C24** · Dado el reloj en t0 (C6), `catalogoAvisos`, A sin avisos y un doble que lanza en sus 2 primeras llamadas y
  responde bien después · Cuando se llama `await avisos.emitir("prueba_terminada", { orgId: A, empresa: "Empresa
  Prueba", enlace: "https://app.prueba.test/configuracion/plan", periodo: "2026-12" })` y después
  `avisos.reintentar(<t0+1 h>)` · Entonces la emisión deja los 2 registros de correo `pendiente`; el reintento hace
  exactamente 2 llamadas nuevas al doble, una a `admin1@prueba.test` y otra a `admin2@prueba.test`; el `html` de cada
  una es igual al de la llamada de la emisión al mismo `para`, contiene «Producto Prueba» y tiene exactamente un `<a `
  con `href="https://app.prueba.test/configuracion/plan"` y texto «Abrir Producto Prueba»; y los 2 registros quedan
  `estado: "enviado"`
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 e INT-1 · P6
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C24 · un reintento conserva el botón y el producto»
- **C25** · Dado el cambio construido · Cuando se corren, desde la raíz,
  `grep -cE "Confirmar mi correo|Crear contraseña nueva|Aceptar invitación|Crear mi acceso" capabase_core/src/avisos/avisos.ts`
  y `grep -cE "botonCorreo|htmlCorreo" capabase_core/src/avisos/avisos.ts` · Entonces el primero imprime `0` y el
  segundo un número de 2 o más: los textos del botón viven solo en `botonCorreo` de `capabase_core/src/avisos/correo.ts`
  (RF-26) y `avisos.ts` usa sus dos funciones (grep porque mide dónde vive el texto; hoy `avisos.ts` no existe)
  · **Respuesta:** issue.md §Respuestas RF-26 · P1
  · **Verifica:** esos dos comandos, salidas `0` y `2` o más

Camino de error y Regla D: los caminos de error son el 404 de C11 y C21, el 401 de C13 con su mensaje de hoy y el correo
que falla de C5, C6, C18 y C24 (no rompe la emisión). No hay pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de `factory.config.json`: `api/**` y `engine/**` son
  alto; la skill `reglas-proyecto` dice lo mismo). `capabase_core/src/avisos/**`, `capabase_core/docs/PRIVACIDAD.md` y
  los tests no están en esa lista; el nivel ya es el máximo. Nunca auto-merge.
- **Riesgo de datos:** escribe en la base (colección `avisos`: inserciones y cambios de `estado`), reversible. Irreversible:
  la baja de la empresa ahora **borra** sus avisos (como el resto de la baja; C19 prueba que no toca los de otra empresa)
  y un correo enviado. Las pruebas usan solo el doble de `Correo.enviar` o el adaptador `consola` (sin
  `CORREO_PROVEEDOR`, RF-26), nunca Brevo ni un webhook real; en `dev`, sin `CORREO_PROVEEDOR`, no se envía nada. Sin
  escrituras al orquestador.
- **Riesgo de seguridad:** un enlace con token guardado en `avisos` quedaría legible en la base y en la consola (RF-16);
  lo cubren C17 y C18. El enlace sin token que se conserve para el botón del reintento (S10) no da acceso por sí solo: es
  una pantalla de la app que pide sesión. `asunto` y `cuerpo` guardan nombres de personas y empresas: lo documenta
  `PRIVACIDAD.md` (C23).
- **Coordinación en la tanda:** `01-spec-RF-07.md`, `01-spec-RF-08.md` y `01-spec-RF-09.md` dejan a esta RF que un correo
  con token no se guarde ni se reintente (está en el SÍ: C17, C18) y sus §4 tocan `avisos.ts` solo si falta.
  `01-spec-RF-15.md` C18 repite el grep de C15: C15 no cambia para que ambos sigan valiendo. `01-spec-RF-16.md` §4 suma a
  `avisos.ts` el reintento manual de un aviso: conviene que use la misma función de envío que `reintentar` (S15).
  `01-spec-INT-1.md` C4 y C6 citan C5, C6, C7, C16, C17 y C18 de esta spec, con su numeración, que se conserva.
- **S1** · La forma del registro sigue el diseño §3: `id, orgId, uid?, evento, canal (app·correo), estado
  (pendiente·enviado·fallido·leido), intentos, asunto, cuerpo, clave, creado, enviado?, error?`. Un aviso de app nace
  con un estado distinto de `leido`; «no leído» = canal `app` y `estado` ≠ `leido`. Fuente: diseño §3, `issue.md:35`.
- **S2** · El primer intento de correo ocurre al emitir y `await emitir(...)` se cumple cuando ese intento terminó: RF-25
  habla de «reintentos de correo fallido», que presupone un primer envío (diseño §10). Fuente: `issue.md:35`.
- **S3** · «1, 2, 4, 8 y 16 h» son las esperas entre un intento y el siguiente (diseño §10: «espera creciente»): los
  reintentos vencen en t0+1, +3, +7, +15 y +31 h. `intentos` cuenta también el primer envío (6 al quedar `fallido`; 1 en
  un correo con token que falla). Fuente: `issue.md:35`.
- **S4** · `periodo` lo pone quien emite, dentro de `datos` (RF-25 lo nombra en la clave sin decir quién lo calcula); un
  evento sin período natural pasa un valor propio de cada ocurrencia. En `pago_recibido`, la variable de texto
  `{periodo}` (RF-30) y el período de la clave son el mismo dato. Fuente: `issue.md:35`.
- **S5** · Respuesta de `GET notifications`: `{ items, unread }` (claves en inglés, como `{ items, total }` de
  `GET audit`); `read` y `read-all` responden `{ ok: true }`, como las demás acciones de `handler.ts`. Fuente: `issue.md:35`.
- **S6** · Un aviso de app es de su destinatario: el de otra persona de la misma empresa responde 404 igual que uno de
  otra empresa (RF-25 «un registro por destinatario»; RN-01 por analogía). Fuente: `issue.md:35`.
- **S7** · Un destinatario sin cuenta (`invitado` de RF-29) solo tiene registro de correo, sin `uid`; su dirección sale de
  `datos.email` al emitir. Como `invitacion` lleva token, nunca se reintenta (Respuesta INT-1 · P7), así que ningún
  reintento necesita guardar un correo sin `uid` (`01-spec-RF-29.md` S6).
- **S8** · `reintentar` es de plataforma y recorre todas las empresas: itera `orgs` y usa `paraEmpresa` en cada una con el
  filtro de igualdad de RF-02 (`canal`, `estado`), sin abrir `avisos` fuera de `datos/`. Para reenviar toma la dirección
  del `uid` del registro en `users` y el `asunto` y `cuerpo` guardados. Fuente: `issue.md:35`.
- **S9** · El módulo se puede armar con un store, un correo, un catálogo y un producto dados (así lo arma la prueba);
  `app.avisos` es ese mismo módulo armado con `app.correo` (RF-26), `catalogoAvisos` (RF-29) y
  `pack.branding.productName` (Respuesta RF-26 · P1). Cómo recibe esas piezas lo decide el constructor con RF-26, RF-27 y
  RF-29.
- **S10** · «Correo con token» = los eventos del catálogo cuyo `{enlace}` lleva un token de RF-09: `verificar_correo`,
  `recuperar_contrasena` e `invitacion` (Respuesta INT-1 · P7; `alta_operador` no pasa por `emitir`). Qué guarda en su
  lugar el registro (el cuerpo sin el enlace o con `{enlace}` sin reemplazar) lo decide el constructor; C17 mide que no
  quede el token ni `?t=`. Para que el reintento de un correo **sin** token lleve su botón (C24), el registro de correo
  conserva el enlace de ese evento (en un campo propio o dentro del `cuerpo` guardado); la forma la decide el constructor
  y C24 mide el HTML. Fuente: Respuestas RF-26 · P1 e INT-1 · P6; `issue.md:49`.
- **S11** · La firma es la de la Respuesta RF-26 · P1: `htmlCorreo(asunto, cuerpo, boton?, producto?)` y
  `botonCorreo(evento, enlace, producto)` (devuelve `undefined` sin enlace), exportadas por
  `capabase_core/src/avisos/correo.ts` (`01-spec-RF-26.md` §3 y C15, C16). Esta RF siempre pasa `producto`; C16, C24 y C7
  miden el HTML que recibe el correo, no la llamada. Los textos del botón viven solo en `botonCorreo` (C25).
- **S12** · La forma de `casos-notificaciones.ts` (nombre de la exportación, `sembrar`, `fotoA`) es la que fije
  `casos-base.ts` del bloque 1 (`01-spec-RF-03.md` §3). Sus avisos se siembran directo en la colección desde la prueba.
- **S13** · `PRIVACIDAD.md` describe lo que el núcleo guarda y lo que borra la baja; con `avisos` nueva y su borrado
  (Respuesta RF-25 · P2) quedaría desactualizado. Como hace `01-spec-RF-04.md` con `sesiones`, se actualizan §2 y §7; el
  plazo de §4 no se toca (§8).
- **S14** · `GET notifications` entrega todos los avisos de app de la persona, sin paginar ni limitar, del más nuevo al más
  viejo. Fuente: `issue.md:35`.
- **S15** · La Respuesta RF-26 · P1 pide el producto también en «el reintento desde la consola de RF-16»: ese reintento
  lo construye RF-16 (bloque 7) en `avisos.ts`; esta RF deja el envío de un registro (armar `htmlCorreo` con
  `botonCorreo` y el producto) en una sola función del módulo que `emitir` y `reintentar` comparten y que RF-16 puede
  reutilizar. No tiene criterio aquí: lo mide `01-spec-RF-16.md` C21. Fuente: `issue.md:41`, `issue.md:49`.

## 7. Preguntas abiertas
Ninguna. Las de la versión anterior quedaron resueltas (INT-1 · P7 → C17, C18; RF-25 · P2 → C19, C23; sin paginar → S14)
y la segunda ronda fija el HTML con producto y el dueño de los textos del botón (RF-26 · P1 → C7, C16, C22, C24, C25).

## 8. Fuera de la Spec
- Un plazo de retención para los avisos y su purga: la Spec §1.7 no lo fija y la Respuesta RF-25 · P2 solo cubre la baja.
- Los avisos dentro de `GET org/export`: ni la Spec ni las Respuestas lo piden.
- Un método tipado del SDK por endpoint y las rutas nuevas en `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño
  §14, no la Spec (la tanda C los necesitará); la forma `Aviso { titulo, texto, leido, href }` de
  `capa_estructura_sass/04-prompts-v0.md` línea 76 es de esa interfaz.
- El formato del contador en pantalla («9+») y los textos de la campana: `capa_estructura_sass/04-prompts-v0.md`, de la
  interfaz (tanda C).
- Que los correos con token no se guarden ni se reintenten, que la baja borre los avisos y que todo correo lleve el nombre
  del producto aunque su texto no lo traiga salen de las Respuestas del issue, no de la Spec §1.7: conviene subirlos a
  RF-25 (lo hace `<responsable>`; esta tarea no toca `docs/_md/`).

---

<!-- 01-spec-RF-26.md -->
# Spec · tarea 18 · RF-26 · Adaptador de correo (consola, Brevo, webhook) y HTML mínimo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas (primera y segunda ronda)

## 1. Objetivo
El núcleo gana un adaptador de correo `Correo.enviar({ para, asunto, texto, html })` que se elige por variables de
entorno (`consola` por omisión, `brevo` o `webhook`), el armador del HTML mínimo
`htmlCorreo(asunto, cuerpo, boton?, producto?)` y `botonCorreo`, dueño del texto del botón de cada evento. Es el canal
por el que RF-25, RF-14 y RF-16 envían todo correo de esta tanda; sin proveedor configurado el sistema sigue funcionando
(solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-26** (fila del mapa: línea 96, sin ⚠): adaptador, tres proveedores y «HTML mínimo: nombre del producto,
  párrafos y un botón con el enlace; sin imágenes remotas ni seguimiento».
- Spec §1.1 · **RN-09** (sin proveedor de correo configurado, el sistema funciona igual) · **RN-06** (textos fijos en
  español sobrio, sin signos de exclamación).
- Vecinas del mismo bloque (se construyen juntas): **RF-25** (`avisos.emitir` y `reintentar` llaman a `Correo.enviar` con
  `htmlCorreo`; su §3 NO deja a esta RF «el adaptador de correo (`consola`, `brevo`, `webhook`), su log y el cuerpo de
  `htmlCorreo`») · **RF-29** (`{producto}` = `pack.branding.productName`) · **RF-30** (asunto y cuerpo de cada evento; su
  §3 NO deja aquí «el HTML del correo, su botón con el enlace y el escape de caracteres», con `botonCorreo` y `htmlCorreo`).
- Otras specs que usan este adaptador: `01-spec-RF-14.md` (correo `alta_operador` con `htmlCorreo`; con `consola`, el
  enlace va en la respuesta) · `01-spec-RF-16.md` (reintento de un `fallido` desde la consola con `htmlCorreo`).
- Spec §1.6 · RF-18 (analogía: «sin sus variables se usa `manual`»), citada solo para S2.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  (canal correo: los tres adaptadores, «elegido por variables como el almacenamiento») y su tabla de variables
  (`CORREO_PROVEEDOR`, `BREVO_API_KEY`, `CORREO_REMITENTE`, `CORREO_WEBHOOK_URL`, `CORREO_WEBHOOK_SECRETO`).
- Código que se reutiliza como patrón (FA-125): `capabase_core/src/storage/storage-env.ts` (`s3StorageFromEnv`),
  `capabase_core/src/ai/gateway.ts` (`gatewayFromEnv`) y `capabase_core/src/storage/s3-storage.ts` (`fetch` sin
  dependencias, credenciales no enumerables, error sin credenciales). Medido el 05-12 (FA-48): `capabase_core/src/avisos/`
  no existe y `capabase.ts` no tiene nada de correo (`CapabaseConfig` en la línea 58, `whenReady()` en la 161).
- Issue #18, «Notas»: «Sin dependencias nuevas: node:crypto y fetch» · «Correo y Brevo con fetch simulado».
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados en las pruebas).
- Skill `stack-app` §Doppler (un secreto nunca se imprime ni va a un log) y §Sentry (un servicio caído se informa con su
  status; nunca el cuerpo de la respuesta). Skill `reglas-proyecto`: la prueba del núcleo va en `capabase_core/test/`
  (gana sobre la regla de tests co-ubicados de la skill `spec-factory`; se reporta).
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - RF-26 · P1, segunda ronda (`issue.md:41`): se confirma `htmlCorreo(asunto, cuerpo, boton?, producto?)`: conserva los
    tres parámetros de INT-1 · P6 y suma un 4.º opcional, `producto`, que sale escapado en todo HTML; quien llama lo pasa
    siempre con `pack.branding.productName` (`emitir` y `reintentar` de RF-25, el reintento desde la consola de RF-16 y el
    correo `alta_operador` de RF-14); así `pago_recibido` y `soporte_ingreso` llevan el nombre del producto (C11). Los
    textos del botón viven en `botonCorreo` de `avisos/correo.ts`: RF-26 es la dueña → C11, C13, C15, C16, C17.
  - INT-1 · P6 (`issue.md:27`): RF-26 exporta `htmlCorreo` y RF-25 lo llama al enviar todo correo. Texto del botón:
    `verificar_correo` «Confirmar mi correo»; `recuperar_contrasena` «Crear contraseña nueva»; `invitacion` «Aceptar
    invitación»; `alta_operador` «Crear mi acceso»; todo otro evento con enlace «Abrir {producto}»; sin enlace, sin botón
    → C11, C12, C15, C16.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan (es
    de RF-25; aquí refuerza que el log de `consola` no lleve el enlace, C4).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado.
  - RF-14 · P2 (`issue.md:46`): si `Correo.enviar` lanza, `POST plataforma/operators` responde 502. Lo construye RF-14;
    aquí fija que `enviar` rechaza cuando el envío falla (C6, C7, C9).
  - RF-14 · P3 (`issue.md:47`): con el proveedor `consola`, `POST plataforma/operators` devuelve el enlace en el cuerpo.
    Lo construye RF-14; aquí fija que el adaptador del motor dice cuál quedó (`proveedor`, C1, C2, C3, C14).
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): RF-26 · P2 de la primera ronda → S2 (proveedor incompleto
    cae en `consola`, C3).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tipo `Correo` con `proveedor` (`"consola"`, `"brevo"` o `"webhook"`) y `enviar({ para, asunto, texto, html })`, que se
  cumple si el envío salió y rechaza con un `Error` si no (contrato que usan RF-25 y RF-14) (RF-26 · respuesta RF-14 · P2).
- `correoFromEnv(env)`: con `CORREO_PROVEEDOR` sin definir o vacío devuelve `consola`; con `brevo` y sus variables, el de
  Brevo; con `webhook` y sus variables, el de webhook; con un proveedor al que le faltan variables o un valor desconocido,
  `consola` sin lanzar (RF-26 «por omisión» · RN-09 · S2, aceptado en `issue.md:35`).
- `consola`: no envía (no llama a `fetch`), se cumple y deja una sola línea en el log sin el token, sin el enlace y sin la
  dirección completa del destinatario (RF-26).
- `brevo`: `POST https://api.brevo.com/v3/smtp/email` con cabecera `api-key` = `BREVO_API_KEY` y remitente
  `CORREO_REMITENTE` (RF-26).
- `webhook`: `POST` JSON a `CORREO_WEBHOOK_URL` con cabecera `X-Capabase-Firma` = HMAC-SHA256 del cuerpo con
  `CORREO_WEBHOOK_SECRETO` (RF-26).
- Un envío que falla (respuesta no 2xx o error de red) rechaza con un mensaje que dice el status y no trae la clave, el
  secreto, el destinatario ni el cuerpo de la respuesta (RF-26 · skill `stack-app` §Doppler y §Sentry).
- La clave de Brevo y el secreto del webhook no aparecen al serializar o imprimir el adaptador (skill `stack-app`
  §Doppler, mismo cuidado que `S3Storage`).
- `htmlCorreo(asunto, cuerpo, boton?, producto?)` exportada desde `capabase_core/src/avisos/correo.ts`: HTML mínimo con el
  nombre del producto, el asunto, un `<p>` por cada línea no vacía del cuerpo y, si llega `boton = { texto, enlace }`, un
  solo `<a>` con ese enlace y ese texto; sin `boton`, ningún `<a>`; sin imágenes remotas, recursos externos ni
  seguimiento; todo texto recibido, `producto` incluido, se escapa (RF-26 · respuestas INT-1 · P6 y RF-26 · P1).
- `botonCorreo(evento, enlace, producto)` exportada desde el mismo archivo, único lugar de los textos del botón: devuelve
  `{ texto, enlace }` con el texto de la respuesta INT-1 · P6 para cada evento («Abrir {producto}» con `{producto}`
  reemplazado, para todo evento fuera de los cuatro nombrados), o `undefined` si el enlace falta o es vacío (respuestas
  INT-1 · P6 y RF-26 · P1 · RN-06).
- El motor tiene un correo: `CapabaseConfig.correo` manda; sin él, `correoFromEnv(process.env)`; queda en `app.correo`
  (con su `proveedor`) para que RF-25, RF-14 y RF-16 lo usen. Sin variables de correo, el motor arranca igual (RN-09). En
  `capabase.ts` solo cableado (respuesta INT-1 · P8).

**NO**
- Llamar a `htmlCorreo` y a `botonCorreo` al emitir y al reintentar cada aviso, pasando siempre `producto` =
  `pack.branding.productName` (→ #18 RF-25 · Spec §1.7, mismo bloque 3; su SÍ: «Todo correo sale con `html` armado por
  `htmlCorreo` de RF-26» y el módulo «armado con … el producto reales»; respuesta RF-26 · P1, `issue.md:41`).
- Asunto, cuerpo, envío, error 502 y enlace en la respuesta del correo `alta_operador`, con `htmlCorreo` y `producto`
  (→ #18 RF-14 · Spec §1.5, bloque 6; respuestas RF-14 · P2 y P3, `issue.md:46-47`); aquí solo su texto de botón.
- Ver y reintentar los correos `fallido` desde la consola, con `htmlCorreo` (→ #18 RF-16 · Spec §1.5, bloque 7; respuesta
  RF-26 · P1, `issue.md:41`).
- Registrar el aviso, el primer envío desde `emitir`, el estado `enviado`/`pendiente`/`fallido`, los reintentos y no
  guardar el enlace de los correos con token (→ #18 RF-25 · Spec §1.7, mismo bloque 3; respuesta INT-1 · P7): este
  adaptador no escribe en la base.
- Armar el asunto y el cuerpo de cada evento y decidir a quién va (→ #18 RF-29 y RF-30 · Spec §1.7, mismo bloque); aquí
  solo el armador genérico del HTML y el texto del botón.
- Preferencias de cada persona (→ #18 RF-27 · Spec §1.7, mismo bloque).
- Armar los enlaces con `CAPABASE_APP_URL` y los tokens (→ #18 RF-09 · Spec §1.3, bloque 4 de esta tanda).
- Pantallas y cambios a `capabase_core/docs/CONTRATO-UI.md` o al SDK `capabase_core/src/client.ts` (issue #18: «Solo
  backend»).
- Exportar el adaptador desde `capabase_core/src/server.ts` o `index.ts`, otros proveedores (SMTP, Resend…), adjuntos,
  copia oculta, plantillas de Brevo (`templateId`), reintentos dentro del adaptador y dependencias nuevas (issue #18,
  «Notas»).
- Textos del botón en `avisos/textos.ts` o en otro archivo que no sea `avisos/correo.ts` (respuesta RF-26 · P1).
- Lógica de correo en `capabase.ts` o refactor fuera de las líneas que agregan el correo (respuesta INT-1 · P8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/correo.ts` | crear | tipo `Correo`, adaptadores `consola`, `brevo` y `webhook`, `correoFromEnv(env)`, `htmlCorreo(asunto, cuerpo, boton?, producto?)` y `botonCorreo(evento, enlace, producto)` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: `CapabaseConfig.correo?: Correo` y `readonly correo` = `cfg.correo ?? correoFromEnv(process.env)`; nada más (la parte de `app.avisos` es de RF-25) |
| `capabase_core/test/correo.test.ts` | crear | pruebas de C1..C16, con `fetch` simulado (C17 es un grep) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (datos inventados: destinatario `persona.prueba@ejemplo.test`, remitente `avisos@ejemplo.test`, clave de
Brevo `clave-falsa-de-prueba`, secreto del webhook `firma-falsa-de-prueba`, URL del webhook
`https://webhook.ejemplo.test/correo`, enlace `https://app.ejemplo.test/verificar?token=zzfalso`; «el mensaje de
prueba» = `{ para: "persona.prueba@ejemplo.test", asunto: "Confirma tu correo", texto: "Usa este enlace: <enlace>",
html: "<p>Usa este enlace: <enlace></p>" }`; `fetch` es un doble puesto en `globalThis.fetch` que guarda sus llamadas;
nunca hay red):

- **C1** · Dado `env = {}` y, en un segundo caso, `env = { CORREO_PROVEEDOR: "" }` · Cuando se llama `correoFromEnv(env)` ·
  Entonces devuelve un adaptador con `proveedor === "consola"` en ambos casos
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C1 · sin proveedor, consola por omisión»
- **C2** · Dado `env = { CORREO_PROVEEDOR: "brevo", BREVO_API_KEY: "clave-falsa-de-prueba", CORREO_REMITENTE:
  "avisos@ejemplo.test" }` y, en un segundo caso, `env = { CORREO_PROVEEDOR: "webhook", CORREO_WEBHOOK_URL:
  "https://webhook.ejemplo.test/correo", CORREO_WEBHOOK_SECRETO: "firma-falsa-de-prueba" }` · Cuando se llama
  `correoFromEnv(env)` · Entonces el primero devuelve `proveedor === "brevo"` y el segundo `proveedor === "webhook"`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C2 · elige brevo o webhook por variables»
- **C3** · Dado cuatro entornos: `brevo` sin `BREVO_API_KEY`; `brevo` sin `CORREO_REMITENTE`; `webhook` sin
  `CORREO_WEBHOOK_SECRETO`; `CORREO_PROVEEDOR: "otro"` · Cuando se llama `correoFromEnv(env)` con cada uno · Entonces
  ninguna llamada lanza y las cuatro devuelven `proveedor === "consola"`
  · **Respuesta:** `issue.md` §Respuestas, línea 35 (RF-26 · P2 de la primera ronda: se acepta S2)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C3 · proveedor incompleto o desconocido cae en consola»
- **C4** · Dado el adaptador `consola` y espías en `console.log`, `console.info`, `console.warn` y `console.error` ·
  Cuando se llama `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple, el doble de `fetch` no
  se llamó, la suma de llamadas de los cuatro espías es exactamente 1 y el texto de esa llamada (sus argumentos unidos)
  no contiene `persona.prueba@ejemplo.test`, ni `zzfalso`, ni `https://app.ejemplo.test/verificar`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C4 · consola no envía y deja una línea sin datos sensibles»
- **C5** · Dado el adaptador `brevo` del primer entorno de C2 y el doble de `fetch` que responde 201 · Cuando se llama
  `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple y el doble recibió una sola llamada:
  URL `https://api.brevo.com/v3/smtp/email`, método `POST`, cabecera `api-key` = `clave-falsa-de-prueba`, cabecera
  `content-type` que empieza con `application/json`, y un cuerpo JSON con `sender.email` = `avisos@ejemplo.test`,
  `to` = `[{ email: "persona.prueba@ejemplo.test" }]` (puede traer más campos por elemento), `subject` =
  `Confirma tu correo`, `textContent` = el `texto` y `htmlContent` = el `html` del mensaje
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C5 · brevo llama a la API de Brevo con clave y remitente»
- **C6** · Dado el adaptador `brevo` de C5 y el doble de `fetch` que responde 400 con cuerpo `{"message":"detalle-del-proveedor"}` ·
  Cuando se llama `correo.enviar(<el mensaje de prueba>)` · Entonces la promesa rechaza con un `Error` cuyo mensaje
  contiene `respondió 400` y no contiene `clave-falsa-de-prueba`, `persona.prueba@ejemplo.test` ni
  `detalle-del-proveedor`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C6 · brevo con error rechaza con el status y sin datos»
- **C7** · Dado el adaptador `brevo` de C5 y el doble de `fetch` que rechaza con `TypeError("fetch failed")` · Cuando se
  llama `correo.enviar(<el mensaje de prueba>)` · Entonces la promesa rechaza con un `Error` cuyo mensaje no contiene
  `clave-falsa-de-prueba` ni `persona.prueba@ejemplo.test`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C7 · brevo sin red rechaza sin la clave»
- **C8** · Dado el adaptador `webhook` del segundo entorno de C2 y el doble de `fetch` que responde 200 · Cuando se llama
  `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple y el doble recibió una sola llamada: URL
  `https://webhook.ejemplo.test/correo`, método `POST`, `content-type` que empieza con `application/json`, un cuerpo que
  al parsearlo da `{ para, asunto, texto, html }` iguales a los del mensaje, y cabecera `X-Capabase-Firma` igual a
  `createHmac("sha256", "firma-falsa-de-prueba").update(<el cuerpo exacto enviado>).digest("hex")`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C8 · webhook envía JSON firmado con HMAC-SHA256»
- **C9** · Dado el adaptador `webhook` de C8 y el doble de `fetch` que responde 500 · Cuando se llama
  `correo.enviar(<el mensaje de prueba>)` · Entonces la promesa rechaza con un `Error` cuyo mensaje contiene
  `respondió 500` y no contiene `firma-falsa-de-prueba` ni `persona.prueba@ejemplo.test`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C9 · webhook con error rechaza con el status y sin el secreto»
- **C10** · Dado los adaptadores `brevo` y `webhook` de C2 · Cuando se calcula `JSON.stringify(correo)` y
  `inspect(correo)` (de `node:util`) de cada uno · Entonces ninguno de los cuatro textos contiene `clave-falsa-de-prueba`
  ni `firma-falsa-de-prueba`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C10 · imprimir el adaptador no muestra la clave ni el secreto»
- **C11** · Dado `asunto = "Confirma tu correo"`, `cuerpo = "Hola Persona Prueba.\nVence en 24 horas."`, `boton = { texto:
  "Confirmar mi correo", enlace: "https://app.ejemplo.test/acceso/verificar?t=zzfalso&origen=correo" }` y `producto =
  "Producto Prueba"` · Cuando se llama `htmlCorreo(asunto, cuerpo, boton, producto)` · Entonces el resultado es un
  `string` que contiene `Producto Prueba`, `Confirma tu correo`, `<p>Hola Persona Prueba.</p>` y
  `<p>Vence en 24 horas.</p>`, y tiene exactamente un `<a ` con
  `href="https://app.ejemplo.test/acceso/verificar?t=zzfalso&amp;origen=correo"` cuyo texto es `Confirmar mi correo`
  · **Respuesta:** `issue.md` §Respuestas RF-26 · P1 (`htmlCorreo(asunto, cuerpo, boton?, producto?)`) e INT-1 · P6
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C11 · HTML con producto, asunto, párrafos y un botón»
- **C12** · Dado el resultado de C11 y el de `htmlCorreo("Tu contraseña cambió", "Sin enlace.", undefined, "Producto
  Prueba")` · Cuando se buscan en ellos (sin distinguir mayúsculas) `<img`, `<script`, `<link`, `<iframe`, `url(` y
  `src=`, y se extraen todas las URL que empiezan con `http://` o `https://` · Entonces ninguna de esas seis cadenas
  aparece; en el primero toda URL extraída empieza con `https://app.ejemplo.test/acceso/verificar`; en el segundo no hay
  ninguna URL ni ningún `<a `
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P6 («sin enlace, sin botón»)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C12 · sin imágenes remotas, recursos externos ni seguimiento»
- **C13** · Dado `asunto = "Asunto <marca-a>"`, `cuerpo = "Empresa <img src=\"https://x.ejemplo.test/p.png\"> & Cía"`,
  `boton = { texto: "Abrir <marca-b>", enlace: "https://app.ejemplo.test/inicio" }` y `producto = "Producto <marca-c>"`,
  y en un segundo caso los mismos `asunto`, `cuerpo` y `producto` sin `boton` · Cuando se llama
  `htmlCorreo(asunto, cuerpo, boton, producto)` y `htmlCorreo(asunto, cuerpo, undefined, producto)` · Entonces el
  primero contiene `Asunto &lt;marca-a&gt;`, `&lt;img`, `&amp; Cía`, `Abrir &lt;marca-b&gt;` y
  `Producto &lt;marca-c&gt;`; el segundo contiene `Producto &lt;marca-c&gt;`; y ninguno de los dos contiene `<img` ni
  `<marca-`
  · **Respuesta:** `issue.md` §Respuestas RF-26 · P1 («`producto`, que sale escapado en todo HTML»)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C13 · el texto recibido y el producto se escapan»
- **C14** · Dado `CORREO_PROVEEDOR` vacío en el entorno (`vi.stubEnv`), un pack de prueba y una carpeta temporal ·
  Cuando se crea `new Capabase({ pack, dataDir })` sin `correo` y se espera `whenReady()`, y en un segundo caso
  `new Capabase({ pack, dataDir, correo: doble })` · Entonces en el primero `whenReady()` se cumple y
  `app.correo.proveedor === "consola"`, y en el segundo `app.correo === doble`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C14 · el motor arranca sin proveedor de correo y acepta uno inyectado»
- **C15** · Dado `enlace = "https://app.ejemplo.test/x"` y `producto = "Producto Prueba"` · Cuando se llama
  `botonCorreo(evento, enlace, producto)` con cada evento de esta lista · Entonces devuelve `{ texto, enlace }` con
  `enlace` = el dado y `texto` exactamente: `verificar_correo` → `Confirmar mi correo`; `recuperar_contrasena` →
  `Crear contraseña nueva`; `invitacion` → `Aceptar invitación`; `alta_operador` → `Crear mi acceso`;
  `prueba_terminada` → `Abrir Producto Prueba`; `pago_fallido` → `Abrir Producto Prueba`; y ningún `texto` contiene `!`
  ni `¡`
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P6 (texto del botón por evento) y RF-26 · P1 (`botonCorreo` en
  `avisos/correo.ts`)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C15 · texto del botón de cada evento»
- **C16** · Dado `producto = "Producto Prueba"` · Cuando se llama `botonCorreo("contrasena_cambiada", undefined,
  producto)`, `botonCorreo("verificar_correo", "", producto)` y `botonCorreo("pago_recibido", undefined, producto)`, y
  se pasa cada resultado como `boton` a `htmlCorreo("Asunto Prueba", "Cuerpo Prueba.", <resultado>, producto)` ·
  Entonces las tres llamadas a `botonCorreo` devuelven `undefined`, ninguno de los tres HTML contiene `<a ` y los tres
  contienen `Producto Prueba`
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P6 («sin enlace, sin botón») y RF-26 · P1 («así `pago_recibido` y
  `soporte_ingreso` llevan el nombre del producto»)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C16 · sin enlace no hay botón y sí el producto»
- **C17** · Dado el repositorio con el cambio · Cuando se corre en bash, desde la raíz,
  `` grep -rlE "[\"'\`](Confirmar mi correo|Crear contraseña nueva|Aceptar invitación|Crear mi acceso)[\"'\`]" capabase_core/src ``
  (los cuatro textos como literal de cadena entre comillas dobles, simples o invertidas; un comentario sin comillas no
  cuenta) · Entonces la salida es exactamente una línea: `capabase_core/src/avisos/correo.ts`
  · **Respuesta:** `issue.md` §Respuestas RF-26 · P1 («los textos del botón viven en `botonCorreo` de
  `avisos/correo.ts`»)
  · **Verifica:** el comando de arriba (es un grep porque mide dónde vive un texto en el código, no un comportamiento que
  vitest observe). Medido el 05-12 con la búsqueda de los cuatro textos, sin comillas, en `capabase_core/src`: hoy no hay
  ninguna coincidencia (salida vacía)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`engine/**` es alto en
  `riesgo.reglas_proyecto` de `factory.config.json` y en la skill `reglas-proyecto`). `capabase_core/src/avisos/**` no
  está en esa lista. En la tanda ya es alto por `api/**`, `auth/**` y las carpetas nuevas de los otros bloques.
- **Riesgo de datos (irreversible):** un correo enviado no se recupera. Las pruebas solo usan el doble de `fetch` (nunca
  Brevo ni un webhook real). En `dev` no hay aún `BREVO_API_KEY` (llega a Doppler después de la tanda A, diseño
  «pendientes del responsable»): sin `CORREO_PROVEEDOR` el adaptador es `consola` y no envía nada. Si un día `dev` recibe
  `CORREO_PROVEEDOR=brevo`, los correos de las pruebas manuales en `dev` salen de verdad. Este adaptador no escribe en la
  base ni en un orquestador.
- **Riesgo de seguridad:** la clave de Brevo y el secreto del webhook solo por Doppler (skill `stack-app`); el log y los
  errores sin destinatario completo, token ni cuerpo (C4, C6, C7, C9, C10). El `href` del botón lleva el token de los
  correos de seguridad: va solo en el `html` que se entrega a `enviar`, nunca al log (C4). El seguimiento de aperturas y
  clics de Brevo se configura en la cuenta de Brevo, fuera del código: el HTML no lo agrega (C12), pero la cuenta podría.
  `producto` viene del pack, pero se escapa igual (C13).
- **Riesgo de disponibilidad:** un `fetch` que no responde deja esperando a `emitir` (RF-25) y a `POST
  plataforma/operators`, que espera el envío (respuesta RF-14 · P2). La Spec no fija un tiempo máximo; el constructor puede
  usar `AbortSignal.timeout` como `S3Storage` (sin criterio propio).
- **Dependencia del contrato:** RF-25, RF-14 y RF-16 llaman a `htmlCorreo` con los cuatro parámetros y a `botonCorreo`;
  si una de sus specs aún nombra la firma de tres parámetros, manda la respuesta RF-26 · P1 (`issue.md:41`), que obliga a
  quien llama a pasar `producto`.
- **S1** · «guarda» en la línea de `consola` de RF-26 es el registro del aviso que hace RF-25 (con `asunto` y `cuerpo`,
  y sin el enlace en los correos con token, respuesta INT-1 · P7); el adaptador no escribe en la base (diseño §10).
- **S2** · Un proveedor elegido al que le faltan sus variables, o un valor desconocido de `CORREO_PROVEEDOR`, cuenta como
  «sin proveedor configurado» y cae en `consola` sin impedir el arranque (RN-09; misma salida que RF-18 da al cobro sin
  sus variables). Aceptado por `smorales-ia` (`issue.md:35`). El constructor puede dejar un aviso en el log al elegir,
  sin valores de variables.
- **S3** · El adaptador expone `proveedor` para saber cuál quedó (como `S3Storage.kind` y `gateway.provider`); RF-14 lo lee
  para decidir si devuelve el enlace (respuesta RF-14 · P3, `issue.md:47`).
- **S4** · Cuerpo a Brevo con los campos de su API de correo transaccional (`sender`, `to`, `subject`, `textContent`,
  `htmlContent`); `CORREO_REMITENTE` es una dirección simple. El nombre visible del remitente no lo fija la Spec y no
  tiene criterio.
- **S5** · El webhook recibe `{ para, asunto, texto, html }` (la misma forma que `enviar`, diseño §10) y la firma va en
  hexadecimal, como la de Mercado Pago en RF-21; el cuerpo firmado es exactamente el texto enviado.
- **S6** · El éxito es una respuesta 2xx (Brevo responde 201); el adaptador no reintenta: los reintentos son de RF-25.
- **S7** · `boton` es `{ texto, enlace }`: las respuestas INT-1 · P6 y RF-26 · P1 nombran el parámetro sin su forma; es la
  mínima que lleva el texto y el enlace del botón que pide RF-26.
- **S8** · En el HTML, el asunto va como título y cada línea no vacía de `cuerpo` es un `<p>` («párrafos», RF-26). Los
  cuerpos de la tabla de RF-30 son de una línea: dan un solo `<p>`. Estilos en línea permitidos en el `<a>`; ningún
  recurso externo (C12).
- **S9** · Sin `producto` (el 4.º parámetro es opcional), el HTML sale sin la línea del producto y sin lanzar. Ningún
  llamador de esta tanda lo omite (respuesta RF-26 · P1: «quien llama lo pasa siempre»), así que no tiene criterio.

## 7. Preguntas abiertas
Ninguna. La P1 de la versión anterior (producto en el HTML) la respondió `smorales-ia` en `issue.md:41` (RF-26 · P1) y
quedó en C11, C13, C16 y C17; la P2 de la primera ronda quedó en S2 (`issue.md:35`).

## 8. Fuera de la Spec
- Un tiempo máximo por envío y un aviso a Sentry cuando un correo falla: la Spec no los pide (ver §6).
- Las variables nuevas en la ficha de Doppler y en la config del proyecto (skill `stack-app` §Doppler: «un secreto nuevo:
  su nombre en la ficha de la herramienta que lo usa y en la config del proyecto»): lo hace `<responsable>` al cargar
  `BREVO_API_KEY` y `CORREO_REMITENTE` después de la tanda A.
- Los textos de los botones y el 4.º parámetro `producto` salen de las respuestas INT-1 · P6 y RF-26 · P1, no de la Spec:
  conviene sumar los textos a la tabla «Textos de avisos (RF-30)» de Spec §1.7 (lo hace `<responsable>`; esta tarea no
  toca `docs/_md/`).

---

<!-- 01-spec-RF-27.md -->
# Spec · tarea 18 · RF-27 · Preferencias de avisos por correo (tanda A, bloque 3)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3/8 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas (primera y segunda ronda)

## 1. Objetivo
Cada persona con sesión (admin, editor o lector) puede ver y cambiar qué eventos recibe por correo con
`GET/PUT notifications/preferences`, y `avisos.emitir` deja de crear el correo de un evento que esa persona apagó. Los
avisos de seguridad y de cobro no se pueden apagar, y nadie ve las preferencias de otro en `GET team`. Solo API y motor
del núcleo, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-27** (fila del mapa: línea 97, sin ⚠): `GET/PUT notifications/preferences`; cada persona elige qué
  eventos recibe por correo; los de seguridad (verificar correo, recuperar contraseña, contraseña cambiada, invitación)
  y los de cobro no se pueden apagar.
- Spec §1.7 · **RF-25** (`avisos.emitir` crea un registro por destinatario y canal) · **RF-29** (cada evento del
  catálogo tiene destinatarios, canales y «si se puede apagar») · **RF-30** (tabla «Textos de avisos»: los 17 eventos y
  su columna «A quién»). Las tres son del mismo bloque 3.
- Spec §1.6 · **RF-18** (pago confirmado → aviso; rechazo → aviso): `pago_recibido` y `pago_fallido` son de cobro.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde como si no existiera) · **RN-09** (sin proveedor de correo
  los avisos quedan en la app).
- Spec §1.2 · **RF-03** (matriz de aislamiento; `RUTAS` de `capabase_core/src/api/rutas.ts` y los archivos
  `capabase_core/test/aislamiento/casos-*.ts` con `casos`, `sembrar` y `fotoA`, que la matriz junta todos: los crea el
  bloque 1, según `01-spec-RF-03.md` §3).
- Spec §1.3 · **RF-08** (`GET team`): en el bloque 4 cambia a `{ miembros, invitaciones }` y también omite
  `preferenciasAvisos` (`01-spec-RF-08.md` §3 SÍ); esta RF lo omite desde el bloque 3, donde nace el campo.
- Specs hermanas leídas: `01-spec-RF-25.md` §3 NO deja a esta RF las rutas de preferencias, apagar un evento y su archivo
  de casos (lo llama `casos-avisos.ts`; aquí es `casos-preferencias.ts`, ver §6); `01-spec-RF-29.md` §3 NO deja a esta RF
  rechazar el apagado y saltar el correo apagado, y su C4 fija los mismos valores `apagable` que §3 de aquí;
  `01-spec-RF-13.md` C4 y `01-spec-RF-17.md` §3 SÍ usan el `PUT` de esta RF (S6).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §3
  (`users` gana `preferenciasAvisos`), §10 («Preferencias») y §14 (rutas `GET/PUT notifications/preferences` con sesión
  de usuario); `capa_estructura_sass/04-prompts-v0.md` línea 77 (`PreferenciaAviso { evento, …, correo, bloqueado }`).
- Código medido (FA-48, esta vuelta): `capabase_core/src/avisos/` y `capabase_core/src/api/rutas.ts` no existen aún (los
  crean RF-25/RF-29 en este bloque y RF-03 en el bloque 1); `publicUser` de `capabase_core/src/engine/capabase.ts`
  (línea 233) quita solo `passwordHash` y lo usan `team` (línea 318), `session`, login, registro y la exportación (línea
  1326); `PublicUser` = `Omit<User, "passwordHash">` (`capabase_core/src/types.ts` línea 480); el 401 sin sesión del
  handler es «Tu sesión terminó. Vuelve a entrar.» (`capabase_core/src/api/handler.ts` línea 83); hoy ningún `.ts` de
  `capabase_core/src/` contiene `apagable`. Nada de esta RF está hecho.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/api/**` y `src/engine/**` son riesgo alto.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - RF-27 · P1, segunda ronda (`issue.md:42`): regla única en `catalogo.ts`. `apagable: true` solo en `bienvenida`,
    `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`; `apagable: false` en
    `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`, `pago_fallido`,
    `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y `operador_pago_manual`.
    `operador_pago_manual` no entra en `GET notifications/preferences` y su `false` solo deja constancia de que siempre
    sale. Completa INT-1 · P9 → C1, C4, C5, C7, C8, C14, C15. Reemplaza el S1 y la P1 de la versión anterior.
  - INT-1 · P9 (`issue.md:30`): no se pueden apagar los cuatro de seguridad ni los de cobro; sí `prueba_por_terminar`,
    `cuota_80`, `cuota_100` y `trabajo_listo` → C1, C4, C7, C8.
  - RF-27 · P3 (`issue.md:33`): `GET team` no devuelve `preferenciasAvisos` de nadie; cada persona ve las suyas en su
    propio endpoint → C13.
  - INT-1 · P1 (`issue.md:22`): toda ruta con sesión de empresa necesita su caso en la matriz → C12.
  - INT-1 · P2 (`issue.md:23`): RF-25 lleva `casos-notificaciones.ts` en su §4; esta RF lleva el suyo para sus dos rutas.
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan `operador: true`; las de esta RF no → C11.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4, C15.
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): RF-27 · P2 → un `PUT` inválido se ignora y responde 200
    (C5); RF-27 · P4 → S3 (todo rol ve todos los eventos de la lista, C9); S2, S4…S7 de esta spec.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `GET notifications/preferences` con sesión de cualquier rol: responde 200 con `{ items }`, una entrada
  `{ evento, correo, bloqueado }` por cada evento de `catalogoAvisos` (RF-29) que tiene `"correo"` en `canales` y
  `destinatarios` distinto de `"operadores"`, en el orden del catálogo (16 eventos; `operador_pago_manual` no entra).
  `correo` = la persona lo recibe por correo; `bloqueado` = `!apagable`.
- `PUT notifications/preferences` con sesión de cualquier rol, cuerpo `{ correo: { <evento>: boolean } }`: guarda
  solo para la persona de la sesión los eventos nombrados; los no nombrados quedan como estaban. Responde 200 con el
  mismo cuerpo que el `GET` posterior.
- Lo que se guarda vive en el registro de la persona en `users`, campo `preferenciasAvisos` (`Record<string, boolean>`,
  diseño §3). Sin nada guardado, cada evento se recibe por correo (`correo: true`).
- El valor `apagable` de cada evento en `capabase_core/src/avisos/catalogo.ts` es la regla única (respuesta RF-27 · P1):
  `true` en `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`;
  `false` en `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`,
  `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y
  `operador_pago_manual`. Las rutas y `emitir` leen ese valor; ni `capabase.ts` ni `handler.ts` lo leen o repiten.
- Un `PUT` que intenta apagar un evento con `apagable: false` no cambia nada y la respuesta lo trae con `correo: true` y
  `bloqueado: true`.
- Un `PUT` con un evento que no está en la lista del `GET` (incluido `operador_pago_manual`), con un valor que no es
  booleano o sin el objeto `correo` se ignora en esa parte (no se guarda) y responde 200 (supuesto aceptado de
  RF-27 · P2).
- `avisos.emitir` (RF-25) no crea el registro de canal `correo` (ni llama a `Correo.enviar`) para una persona que
  apagó ese evento; el registro de canal `app` se crea igual. Para un evento con `apagable: false`, el correo sale
  aunque en `preferenciasAvisos` hubiera un `false` guardado.
- `GET team` no trae la clave `preferenciasAvisos` de ninguna persona, tampoco la de quien llama (respuesta RF-27 · P3).
- Sin sesión, las dos rutas responden 401 «Tu sesión terminó. Vuelve a entrar.».
- Las dos rutas entran en `RUTAS` con `sesion: true` (sin `operador`) y tienen su caso en la matriz de aislamiento
  (`capabase_core/test/aislamiento/casos-preferencias.ts`): el `PUT` de la sesión de B no cambia las preferencias de
  nadie de A y el `GET` de B no trae nada de A (RF-03 · RN-01; respuesta INT-1 · P1).

**NO**
- Crear el registro de avisos, la clave de idempotencia, los reintentos, las rutas `notifications`,
  `notifications/:id/read` y `notifications/read-all` y sus casos de matriz en `casos-notificaciones.ts` (→ #18 RF-25 ·
  Spec §1.7, mismo bloque 3; respuesta INT-1 · P2).
- El adaptador `Correo.enviar` y `htmlCorreo` (→ #18 RF-26 · Spec §1.7, mismo bloque 3).
- Crear el catálogo y el resto de sus datos: destinatarios, canales y textos de cada evento (→ #18 RF-29 y RF-30 ·
  Spec §1.7, mismo bloque 3). Esta RF solo comprueba el valor `apagable` y lo hace cumplir.
- Apagar el canal `app` de un evento: RF-27 habla solo del correo.
- El ajuste de empresa `notifyByEmail` de `trabajo_listo` (`OrgSettings`): no cambia ni se mezcla con la preferencia
  de la persona aquí.
- La forma nueva `{ miembros, invitaciones }` de `GET team` (→ #18 RF-08 · Spec §1.3, bloque 4): aquí solo se omite el
  campo, con la forma de hoy.
- Quitar `preferenciasAvisos` de las demás respuestas que arman `publicUser` (`GET auth/me`, login, registro,
  `GET org/export`): la respuesta RF-27 · P3 nombra solo `GET team`; esta RF ni lo exige ni lo prohíbe (S7).
- Rótulos y descripciones visibles de cada evento (`etiqueta`, `descripcion` de `04-prompts-v0.md`): ver §8.
- Pantalla «Avisos» de Configuración (Spec §1.9 RF-38, tanda C sin número: el issue #18 pide «Solo backend»).
- Métodos del SDK `capabase_core/src/client.ts` y cambios a `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Preferencias de los operadores (`operador_pago_manual`, `alta_operador`): RF-27 habla de «cada persona» de la app y
  la respuesta RF-27 · P1 deja `operador_pago_manual` fuera del `GET`.
- La regla de solo lectura de la cuenta suspendida (→ #18 RF-13 · Spec §1.4, bloque 5) y de la sesión de soporte
  (→ #18 RF-17 · Spec §1.5, bloque 7) sobre el `PUT`.
- Dependencias nuevas; refactor de `capabase.ts` o del enrutador; lógica propia en `capabase.ts` (respuesta INT-1 · P8).
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`) o las pruebas existentes de
  `capabase_core/test/` (`api`, `core`, `privacidad`, `plantillas`, `postgres-store`, `s3-storage`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/preferencias.ts` | crear | leer y guardar `preferenciasAvisos` de la persona; lista para el `GET`; «recibe por correo» para `emitir`, con `apagable` del catálogo |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) `emitir` consulta la preferencia antes de crear el registro de correo |
| `capabase_core/src/avisos/catalogo.ts` | modificar | (lo crea RF-29 en este bloque) solo si hace falta: valor `apagable` de cada evento según §3 |
| `capabase_core/src/api/handler.ts` | modificar | `GET notifications/preferences` y `PUT notifications/preferences` en la zona con sesión, delegando en el módulo |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03, bloque 1) dos entradas con `sesion: true` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado de las preferencias en `app.avisos`; `publicUser` omite `preferenciasAvisos` (o `team` lo omite), sin crecer con lógica propia |
| `capabase_core/src/types.ts` | modificar | `User.preferenciasAvisos?: Record<string, boolean>`; `PublicUser` sin ese campo si `publicUser` lo omite |
| `capabase_core/test/avisos-preferencias.test.ts` | crear | pruebas de C1…C11, C13 y C14 |
| `capabase_core/test/aislamiento/casos-preferencias.ts` | crear | casos, `sembrar` y `fotoA` de la matriz para las dos rutas de esta RF (C12) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos inventados. En `capabase_core/test/avisos-preferencias.test.ts`: un `Capabase` con `MemoryStore`
y `createHandlers`; «Empresa Prueba» (A) creada con `POST /api/auth/register` por `admin1@prueba.test`;
`admin2@prueba.test` (admin), `editor@prueba.test` (editor) y `lector@prueba.test` (lector) insertados directo en
`users` de esa empresa con `hashPassword("secreta123")`; «Otra Empresa» creada con `POST /api/auth/register` por
`otro@prueba.test`; cada sesión por `POST /api/auth/login`. «Catálogo» = `catalogoAvisos` de
`capabase_core/src/avisos/catalogo.ts`. En C7 y C8, `avisos` = el módulo de `capabase_core/src/avisos/avisos.ts`
armado en la prueba con un `MemoryStore`, el catálogo real, `producto: "Producto Prueba"` y un doble de `Correo.enviar`
(RF-26) que responde bien y guarda sus llamadas; la empresa A tiene `admin1@prueba.test` y `admin2@prueba.test`
(admins) en `users`.

- **C1** · Dado `admin1@prueba.test` con sesión y sin `preferenciasAvisos` en su registro de `users` · Cuando llama
  `GET /api/notifications/preferences` · Entonces responde 200; `items.map(i => i.evento)` es igual (`toEqual`) a
  `Object.keys(catalogoAvisos)` filtrado por `"correo"` en `canales` y `destinatarios !== "operadores"`, y ese conjunto
  son exactamente estos 16: `bienvenida`, `verificar_correo`, `invitacion`, `recuperar_contrasena`,
  `contrasena_cambiada`, `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `pago_recibido`,
  `pago_fallido`, `cuenta_suspendida`, `cuenta_reactivada`, `cuota_80`, `cuota_100`, `trabajo_listo`,
  `soporte_ingreso`; todas las entradas traen `correo: true`; traen `bloqueado: true` `verificar_correo`,
  `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`, `pago_fallido`, `prueba_terminada`,
  `cuenta_suspendida`, `cuenta_reactivada` y `soporte_ingreso` (10), y `bloqueado: false` `bienvenida`,
  `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo` (6); en cada entrada
  `bloqueado === !catalogoAvisos[evento].apagable`; ninguna tiene `evento: "operador_pago_manual"`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda) e INT-1 · P9
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C1 · GET lista los eventos con lo que se puede apagar»
- **C2** · Dado el estado de C1 · Cuando admin1 llama `PUT /api/notifications/preferences` con
  `{ "correo": { "trabajo_listo": false } }` · Entonces responde 200 con `trabajo_listo` en `correo: false`, un
  `GET /api/notifications/preferences` posterior trae el mismo `items` y el registro de admin1 en `users` tiene
  `preferenciasAvisos.trabajo_listo === false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C2 · apagar un evento por correo»
- **C3** · Dado el estado de C2 · Cuando admin1 llama `PUT` con `{ "correo": { "cuota_80": false } }` y después con
  `{ "correo": { "trabajo_listo": true } }` · Entonces tras el primero `trabajo_listo` y `cuota_80` están en
  `correo: false`; tras el segundo `trabajo_listo` vuelve a `correo: true` y `cuota_80` sigue en `correo: false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C3 · un PUT solo cambia los eventos que nombra»
- **C4** · Dado admin1 sin preferencias guardadas · Cuando llama `PUT` con `{ "correo": { "verificar_correo": false,
  "recuperar_contrasena": false, "contrasena_cambiada": false, "invitacion": false, "pago_recibido": false,
  "pago_fallido": false, "prueba_terminada": false, "cuenta_suspendida": false, "cuenta_reactivada": false,
  "soporte_ingreso": false } }` · Entonces responde 200, esos 10 eventos vienen con `correo: true` y `bloqueado: true`,
  y `preferenciasAvisos` de admin1 en `users` no tiene ninguno de ellos en `false`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda: `pago_recibido` es de cobro y no se apaga) e INT-1 · P9
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C4 · los de seguridad y cobro no se apagan»
- **C5** · Dado admin1 sin preferencias guardadas · Cuando llama `PUT` con
  `{ "correo": { "evento_inexistente": false, "trabajo_listo": "no", "operador_pago_manual": false } }`, después con
  `{}` y después con `{ "correo": "nada" }` · Entonces las tres responden 200, el `items` de cada respuesta es igual
  (`toEqual`) al del `GET` de C1 y `preferenciasAvisos` de admin1 no tiene la clave `evento_inexistente`, ni
  `trabajo_listo`, ni `operador_pago_manual`
  · **Respuesta:** issue.md §Respuestas, supuesto aceptado de RF-27 · P2; RF-27 · P1 (segunda ronda: `operador_pago_manual`
  no entra en las preferencias)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C5 · lo que no es un evento de la lista ni un booleano se ignora»
- **C6** · Dado admin1 con `trabajo_listo` apagado (C2) · Cuando `admin2@prueba.test` y `otro@prueba.test` llaman
  `GET /api/notifications/preferences` · Entonces ambos reciben `trabajo_listo` con `correo: true` y sus registros de
  `users` no cambiaron (`toEqual` con los de antes)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C6 · la preferencia es de cada persona»
- **C7** · Dado `avisos` sin registros, admin1 con `preferenciasAvisos: { cuota_80: false }` en `users` y admin2 sin
  preferencias · Cuando se llama `await avisos.emitir("cuota_80", { orgId: <A>, periodo: "2026-12", empresa: "Empresa
  Prueba", usados: "24", limite: "30", plan: "Inicial", porcentaje: "80", enlace: "https://app.prueba.test/cuenta" })` ·
  Entonces la colección `avisos` tiene exactamente 3 registros: `canal: "app"` de admin1, `canal: "app"` de admin2 y
  `canal: "correo"` de admin2; ninguno `canal: "correo"` con el `uid` de admin1; el doble de correo se llamó 1 vez, con
  `para: "admin2@prueba.test"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P9 y RF-27 · P1 (segunda ronda: `cuota_80` se puede apagar)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C7 · emitir no crea el correo que la persona apagó»
- **C8** · Dado `avisos` sin registros y `preferenciasAvisos: { pago_fallido: false }` de admin1 escrito directo en
  `users` · Cuando se llama `await avisos.emitir("pago_fallido", { orgId: <A>, periodo: "2026-12", empresa: "Empresa
  Prueba", plan: "Inicial", motivo: "tarjeta rechazada", fecha: "10-12-2026", enlace: "https://app.prueba.test/cuenta" })`
  · Entonces la colección `avisos` tiene exactamente 4 registros (`app` y `correo` de admin1 y de admin2) y el doble de
  correo se llamó 2 veces, una con `para: "admin1@prueba.test"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P9 y RF-27 · P1 (segunda ronda: `pago_fallido` no se puede apagar)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C8 · un evento que no se apaga sale igual por correo»
- **C9** · Dado `editor@prueba.test` y `lector@prueba.test` con sesión · Cuando cada uno llama `GET` y después `PUT` con
  `{ "correo": { "trabajo_listo": false } }` · Entonces las cuatro respuestas son 200, cada `GET` trae los mismos 16
  eventos de C1 y cada uno termina con `trabajo_listo` en `correo: false`
  · **Respuesta:** issue.md §Respuestas, supuesto S3 aceptado de RF-27 · P4
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C9 · editor y lector eligen sus avisos»
- **C10** · Dado ninguna cookie de sesión ni cabecera `Authorization` · Cuando se llama
  `GET /api/notifications/preferences` y `PUT /api/notifications/preferences` con `{ "correo": { "trabajo_listo": false } }`
  · Entonces ambas responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.» en el cuerpo JSON (como las demás
  401 del handler) y ningún registro de `users` cambió
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C10 · sin sesión responde 401»
- **C11** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces trae
  `{ metodo: "GET", patron: "notifications/preferences", sesion: true }` y
  `{ metodo: "PUT", patron: "notifications/preferences", sesion: true }`, ninguna de las dos con `operador: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C11 · las rutas de preferencias están en RUTAS con sesión»
- **C12** · Dado las empresas A y B de la matriz de aislamiento y una persona de A con `trabajo_listo` apagado (sembrada
  por `sembrar` de `capabase_core/test/aislamiento/casos-preferencias.ts`) · Cuando la sesión de B corre los casos de
  ese archivo (`GET` y `PUT` de `notifications/preferences`, el `PUT` con
  `{ "correo": { "trabajo_listo": true, "cuota_80": false } }`) · Entonces la respuesta del `GET` de B no contiene los
  marcadores de A de la matriz, los registros de `users` de A son iguales (`toEqual`, vía `fotoA`) a los de antes, y
  `rutasSinCaso` no devuelve ninguna de las dos rutas de esta RF
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › los casos de «notifications/preferences» con «FileStore» y
  con «PostgresStore» en su título (`pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`, código 0)
- **C13** · Dado admin1 con `trabajo_listo` apagado (C2) y `editor@prueba.test` con `cuota_80` apagado, ambos con
  sesión · Cuando cada uno llama `GET /api/team` · Entonces las dos responden 200 y `JSON.stringify` del cuerpo de cada
  una no contiene el texto `preferenciasAvisos` (vale igual para la lista de hoy y para `{ miembros, invitaciones }` de
  RF-08)
  · **Respuesta:** issue.md §Respuestas RF-27 · P3
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C13 · GET team no muestra las preferencias de nadie»
- **C14** · Dado el catálogo · Cuando la prueba lee `apagable` de sus 17 eventos · Entonces es `true` en exactamente
  `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`, y `false`
  en los otros 11: `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`,
  `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y
  `operador_pago_manual`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C14 · apagable de cada evento según la regla única»
- **C15** · Dado la rama del bloque 3 construida · Cuando se corre `grep -rlE "apagable" capabase_core/src --include=*.ts`
  · Entonces cada ruta que imprime empieza con `capabase_core/src/avisos/` (ni `capabase_core/src/engine/capabase.ts` ni
  `capabase_core/src/api/handler.ts` aparecen): la regla vive en el catálogo y en lo que lo lee dentro de `avisos/`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda: «regla única en `catalogo.ts`») e INT-1 · P8
  · **Verifica:** el comando de «Cuando», sin vitest porque mide dónde vive el código y no un comportamiento; salida
  esperada: una o más rutas, todas bajo `capabase_core/src/avisos/` (hoy, sin construir, no imprime nada)

Camino de error y Regla D: el camino de error es el 401 de C10 con su mensaje de hoy; un cuerpo inválido no da error
(C5, supuesto aceptado de P2). No hay pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de `factory.config.json` y la skill
  `reglas-proyecto`: `api/**` y `engine/**` son alto). Ya es el máximo; nada lo baja. Nunca auto-merge.
- **Riesgo de datos:** escribe en la base solo el campo `preferenciasAvisos` del registro de la persona en `users`
  (reversible con otro `PUT`). Las personas que ya existen al desplegar no tienen el campo: reciben todo por correo (S2).
  Nada irreversible: no envía correos (el doble de `Correo.enviar` en las pruebas; en `dev` sin `CORREO_PROVEEDOR` el
  adaptador es `consola`, RF-26). Pruebas con `MemoryStore`, carpeta temporal y PGlite, datos inventados (RO-86, RO-45).
  Sin escrituras al orquestador.
- **Riesgo de seguridad:** un evento de seguridad apagado por error dejaría a una persona sin el enlace de recuperar o
  verificar; lo cubren C4 (el `PUT` no lo apaga) y C8 (`emitir` no obedece un `false` guardado). Las preferencias de
  una persona no salen en `GET team` (C13). El `PUT` es una mutación con cookie: pasa por la comprobación de origen que
  el handler ya hace para toda ruta no `GET`.
- **Coordinación en el bloque:** `01-spec-RF-29.md` crea `catalogo.ts` y su C4 fija los mismos valores `apagable` que
  C14 de aquí (respuesta RF-27 · P1); `01-spec-INT-1.md` C7 (`bloqueado === !apagable`) une ambas. `01-spec-RF-25.md`
  §3 NO llama `casos-avisos.ts` al archivo de casos de esta RF; aquí es
  `capabase_core/test/aislamiento/casos-preferencias.ts`: la matriz de RF-03 junta todo `casos-*.ts`, así que el nombre
  no cambia lo que se prueba.
- **C15 y los comentarios:** si alguien nombra `apagable` en un comentario de `capabase.ts` o `handler.ts`, C15 falla;
  basta con no nombrarlo ahí (el cableado de INT-1 · P8 no lo necesita).
- **S1** · Ya no es supuesto: `pago_recibido` no se apaga y `operador_pago_manual` queda fuera del `GET` por la respuesta
  RF-27 · P1 de la segunda ronda (`issue.md:42`). El número se conserva para no mover las citas de otras specs.
- **S2** · Sin nada guardado, la persona recibe por correo cada evento (`correo: true`): RF-27 dice que cada persona
  «elige qué eventos recibe», sin un valor de partida; el diseño §10 tampoco lo fija (supuesto aceptado, `issue.md:35`).
- **S3** · La lista del `GET` muestra a todo rol los 16 eventos (también los que solo van a admins), en el orden del
  catálogo (supuesto aceptado de RF-27 · P4, `issue.md:35`).
- **S4** · Forma del `GET`: `{ items: [{ evento, correo, bloqueado }] }`, como `{ items, unread }` de `GET notifications`
  (`01-spec-RF-25.md`) y `PreferenciaAviso` de `04-prompts-v0.md` línea 77 sin `etiqueta` ni `descripcion` (§8).
  Forma del `PUT`: `{ correo: { <evento>: boolean } }`, parcial (`04-prompts-v0.md` línea 179 pide «guardado
  inmediato» por interruptor). Supuesto aceptado (`issue.md:35`).
- **S5** · `preferenciasAvisos` va en `users` (diseño §3): es colección global, no por empresa, así que no cae en la
  lista blanca de RF-03 (b). La persona solo puede tocar su propio registro (el `uid` de la sesión).
- **S6** · Con la cuenta suspendida (RF-13, bloque 5) las preferencias siguen editables: RF-13 deja disponibles
  «ajustes» (`01-spec-RF-13.md` C4 lo mide). En una sesión de soporte (RF-17, bloque 7) el `PUT` responde como lo fije
  ese bloque (`01-spec-RF-17.md` §3 SÍ: 403 «Tu rol no permite esta acción»).
- **S7** · Si el constructor omite el campo en `publicUser`, también deja de salir en `GET auth/me`, login, registro y la
  exportación: es coherente con «cada persona ve las suyas en su propio endpoint» (respuesta RF-27 · P3), y ningún
  criterio de esta RF lo pide ahí.

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior (`pago_recibido`) la respondió `issue.md:42` (RF-27 · P1, segunda ronda) y está
  aplicada en C1, C4, C5, C14 y C15.

## 8. Fuera de la Spec
- Rótulo y descripción visibles de cada evento en la lista de preferencias (`etiqueta`, `descripcion` de
  `capa_estructura_sass/04-prompts-v0.md` línea 77) y el texto «Siempre se envía: es de seguridad o de cobro» (línea
  178): la Spec no trae esos textos; son de la pantalla de la tanda C (Spec §1.9 RF-38).
- Un método tipado del SDK por endpoint y las rutas nuevas en `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño
  §14, no la Spec.
- Las columnas «Canales» y «Se apaga» en la tabla «Textos de avisos» de Spec §1.7: hoy la regla vive en las respuestas
  del issue (INT-1 · P9 y RF-27 · P1), no en la Spec.

---

<!-- 01-spec-RF-29.md -->
# Spec · tarea 18 · RF-29 · Catálogo de eventos de aviso

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)
- **Reescrita con las Respuestas del issue** (`issue.md:18-49`, dos rondas): INT-1 · P4, P7, P8 y P9; RF-27 · P1
  (segunda ronda, responde también RF-29 · P1); RF-26 · P1 (segunda ronda); RF-14 · P2 y P3 (segunda ronda, para el NO);
  y «se acepta el supuesto» (`issue.md:35` y `issue.md:49`). La numeración C1…C11 de la versión anterior se conserva
  (`01-spec-INT-1.md` la cita); C12 es nuevo.

## 1. Objetivo
El núcleo gana un catálogo cerrado de eventos de aviso: por cada evento de la tabla «Textos de avisos», a quién va,
por qué canales (app, correo), si la persona lo puede apagar y su texto fijo (el de RF-30), con `{producto}` tomado del
pack del nicho. `avisos.emitir` (RF-25) lo usa para saber a quién y por dónde avisar, y RF-27 lee de él qué se puede
apagar; las RF que emiten (verificación, recuperación, invitación, soporte) solo nombran el evento. Solo API y motor,
sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-29** (fila del mapa: línea 99, sin ⚠).
- Spec §1.7 · tabla «Textos de avisos (RF-30)»: los 16 renglones (17 eventos: `cuota_80` · `cuota_100` comparten uno) y
  su columna «A quién», de donde salen los destinatarios.
- Spec §1.7 · **RF-25** (un registro «por destinatario y canal (app, correo)») · **RF-27** (no se apagan los de
  seguridad: verificar correo, recuperar contraseña, contraseña cambiada, invitación; ni los de cobro) · **RF-30**.
- Spec §1.6 · **RF-18** (pago confirmado → aviso) · **RF-20** (avisa a los operadores): `pago_recibido` es de cobro;
  `operador_pago_manual` va a los operadores (los confirma la Respuesta RF-27 · P1).
- Spec §1.3 · **RF-09** (de un token se guarda solo su SHA-256): los eventos con enlace de token no van por la app (S2).
- Spec §1.5 · **RF-14** (operadores separados de los usuarios) · **RF-17** (ingreso de soporte).
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores
  de IA) · **RN-01** (un dato de otra empresa no existe para quien no es de ella).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  («Catálogo de eventos (`avisos/catalogo.ts`): por cada evento, a quién va (usuario, admins, todos), canales (app,
  correo), si se puede apagar y su texto fijo»).
- Specs hermanas del mismo bloque: `01-spec-RF-25.md` (deja a RF-29 «el contenido del catálogo (destinatarios, canales,
  `apagable` de cada evento)»; S9: arma el módulo con store, correo, catálogo y producto); `01-spec-RF-30.md` (crea
  `TEXTOS_AVISOS` y `textoAviso(evento, vars)` en `capabase_core/src/avisos/textos.ts`, y deja a RF-29 «la forma del
  catálogo (destinatarios, canales, si se apaga) y el relleno de `{producto}` desde `pack.branding.productName`»);
  `01-spec-RF-27.md` (usa `apagable` del catálogo); `01-spec-RF-26.md` (deja a RF-29 y RF-30 «decidir a quién va»).
  Otras specs de la tanda que dejan algo aquí (Grep `→ #18 RF-29`): `01-spec-RF-17.md` §3 NO («que `soporte_ingreso` no
  se pueda apagar»), `01-spec-RF-07.md` §3 NO (el catálogo con canales y destinatarios). `01-spec-INT-1.md` C7 une
  RF-29 C1, C3, C4 y C5.
- Código medido (FA-48): `capabase_core/src/avisos/` no existe; `branding.productName` está en
  `capabase_core/src/types.ts:246`; `MemoryStore` en `capabase_core/src/store/file-store.ts:122`; Grep de `apagable` en
  `capabase_core`: sin resultados.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`), cada una manda sobre lo que traía la spec anterior:
  - RF-27 · P1 (`issue.md:42`, segunda ronda; «Responde también RF-29 · P1»): regla única en `catalogo.ts`;
    `apagable: true` solo en `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y
    `trabajo_listo`; `apagable: false` en `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`,
    `pago_recibido`, `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y
    `operador_pago_manual`; el `false` de `operador_pago_manual` solo deja constancia de que siempre sale → C4, C12. El
    antiguo S3 sale de §6 y la antigua P1 de §7.
  - INT-1 · P9 (`issue.md:30`, responde RF-29 · P1, P2 y P3 de la primera versión): la misma lista para los de seguridad
    y cobro; la completa RF-27 · P1 → C4.
  - RF-26 · P1 (`issue.md:41`, segunda ronda): quien arma el correo pasa siempre `pack.branding.productName`; aquí, el
    `producto` con que se arma el módulo de avisos es ese mismo valor → C8, C11.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan
    (es de RF-25; aquí refuerza S2: esos eventos no van por la app).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4.
  - INT-1 · P4 (`issue.md:25`): los cuerpos completos de los avisos viven solo en `avisos/textos.ts` → C5 (el catálogo
    los toma de ahí, no los copia).
  - RF-14 (`issue.md:21`) y RF-14 · P2 (`issue.md:46`): el correo `alta_operador` existe, pero no pasa por `avisos` ni
    deja nada ahí; `01-spec-RF-14.md` §3 NO lo deja fuera del catálogo y de `TEXTOS_AVISOS` → C1 sigue en 17 eventos.
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): S1 y S2 (canales, C3), S4 (`trabajo_listo` por app y
    correo; la condición `notifyByEmail` es de quien lo emita) y S5…S7.
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta); textos sin signos de exclamación; `src/engine/**` es riesgo alto.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Un catálogo `catalogoAvisos` en `capabase_core/src/avisos/catalogo.ts` con exactamente los 17 eventos de la tabla de
  RF-30, y por cada uno: `destinatarios`, `canales`, `apagable`, `asunto` y `cuerpo` (RF-29).
- `destinatarios` de cada evento según la columna «A quién» de la tabla de RF-30: `usuario` (una persona dada),
  `admins` (los admins de la empresa), `invitado` (un correo sin cuenta) u `operadores` (RF-29 · RF-30 · RF-14).
- `canales` de cada evento: `app` y `correo`, salvo los eventos con enlace de token (`verificar_correo`,
  `recuperar_contrasena`, `invitacion`) y el de operadores (`operador_pago_manual`), que van solo por `correo`
  (RF-25 · RF-09 · RF-14; S1, S2, aceptados en `issue.md:35`).
- `apagable` de cada evento: `true` solo en `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`,
  `cuota_100` y `trabajo_listo`; `false` en los otros 11 (RF-27 · Respuestas RF-27 · P1 e INT-1 · P9).
- El valor `apagable` de cada evento se escribe solo en `capabase_core/src/avisos/catalogo.ts`: ningún otro archivo de
  `capabase_core/src` le asigna un valor (Respuesta RF-27 · P1, «regla única en `catalogo.ts`»).
- `asunto` y `cuerpo` de cada evento son los de `TEXTOS_AVISOS` de RF-30, sin armar (con sus `{variables}`), tomados de
  ese módulo y no copiados (RF-29 «el texto fijo de RF-30» · Respuesta INT-1 · P4).
- Ningún `asunto` ni `cuerpo` del catálogo vacío, con `!` o `¡`, ni con nombres de modelos o proveedores de IA (RN-06).
- El módulo de avisos se arma con un `producto` y lo usa como `{producto}` al armar el texto de cada registro, por encima
  de un `producto` que traiga `datos`; el motor lo arma con `pack.branding.productName` (RF-29 · Respuesta RF-26 · P1).
- `avisos.emitir` resuelve cada clase de destinatario del catálogo: `admins` (ya en RF-25), `usuario` = `datos.uid`
  si es una persona de `datos.orgId`, `invitado` = `datos.email` (registro de correo sin `uid`); y solo crea registros
  por los `canales` del evento (RF-29 · RF-25).
- `avisos.emitir` con un evento que no está en el catálogo, o con un `datos.uid` que no es de `datos.orgId`, no crea
  registros ni llama al correo (RF-29 · RN-01).

**NO**
- Los textos literales de cada `asunto` y `cuerpo`, el reemplazo de las demás variables (`{nombre}`, `{empresa}`,
  `{enlace}`, `{dias}`…), `______` para una variable ausente y a qué pantalla lleva cada enlace (→ #18 RF-30 · Spec §1.7,
  mismo bloque 3; `01-spec-RF-30.md` §3 SÍ). Aquí solo que el catálogo use esos textos y que `{producto}` sea el del pack.
- Las preferencias por persona (`GET/PUT notifications/preferences`), rechazar que se apague un evento con
  `apagable: false`, dejar `operador_pago_manual` fuera de esa lista y saltar el correo de un evento apagado (→ #18 RF-27
  · Spec §1.7, mismo bloque 3; `01-spec-RF-27.md` §3 SÍ). Aquí solo el dato `apagable` de cada evento.
- El registro, la idempotencia, el primer envío, los reintentos, no guardar el enlace ni reintentar los correos con
  token, el canal app por HTTP y pasar el producto a `htmlCorreo` (→ #18 RF-25 · Spec §1.7, mismo bloque 3; Respuestas
  INT-1 · P7 y RF-26 · P1).
- El adaptador `Correo.enviar`, `htmlCorreo` y `botonCorreo` con el texto del botón de cada evento (→ #18 RF-26 · Spec
  §1.7, mismo bloque 3; Respuestas INT-1 · P6 y RF-26 · P1).
- El correo `alta_operador` y su texto (→ #18 RF-14 · Spec §1.5, bloque 6; `01-spec-RF-14.md` §3 NO lo deja fuera del
  catálogo · Respuestas RF-14 y RF-14 · P2).
- Resolver `operadores` a correos concretos: la colección `operadores` nace con RF-14 (Spec §1.5, bloque 6 de esta
  tanda) y el único evento que la usa, `operador_pago_manual`, lo emite RF-20 (Spec §1.6), que el issue #18 no lista
  en «Requisitos» (`issue.md:14`; tanda B sin número, recepción «Pedidos hermanos»). Aquí solo su entrada en el catálogo.
- Emitir cada evento desde su flujo: `contrasena_cambiada` (→ #18 RF-30), verificación, recuperación e invitación
  (→ #18 RF-06, RF-07, RF-08 · Spec §1.3, bloque 4), `cuenta_suspendida` y `cuenta_reactivada` por el operador y
  `soporte_ingreso` (→ #18 RF-16 y RF-17 · Spec §1.5, bloque 7); bienvenida, prueba, cuota y cobro son de la tanda B sin
  número (Spec §1.6 y §1.8; recepción «Pedidos hermanos»); y la condición `notifyByEmail` de `trabajo_listo` (S4).
- Pantallas (campana, página de avisos, sección de preferencias): el issue pide «Solo backend» (`issue.md:16`; Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md`; lógica de avisos en
  `capabase.ts` (Respuesta INT-1 · P8); dependencias nuevas; una segunda función `textoAviso` (ya la crea RF-30 en
  `avisos/textos.ts`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/catalogo.ts` | crear | `catalogoAvisos`: 17 eventos con `destinatarios`, `canales`, `apagable` (único lugar donde se fija), y `asunto`/`cuerpo` tomados de `TEXTOS_AVISOS` (`avisos/textos.ts`, de RF-30) |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) se arma con `producto`; resuelve `usuario` e `invitado`; crea registros solo por los `canales` del evento; rechaza eventos fuera del catálogo y un `uid` de otra empresa |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: arma `app.avisos` con `this.pack.branding.productName` (Respuestas INT-1 · P8 y RF-26 · P1) |
| `capabase_core/test/avisos-catalogo.test.ts` | crear | pruebas de C1..C11 (C12 es grep) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Datos inventados. «Catálogo» = `catalogoAvisos` de `capabase_core/src/avisos/catalogo.ts`. En C7–C10,
`avisos` = el módulo de `capabase_core/src/avisos/avisos.ts` armado en la prueba con un `MemoryStore`, el catálogo
real, `producto: "Producto Prueba"` y un doble de `Correo.enviar` (RF-26) que guarda cada llamada; la empresa
«Empresa Prueba» (`orgId` A) tiene una admin `admin1@prueba.test` y un editor `editor1@prueba.test` (uid E), y otra
empresa B tiene un editor (uid F).

- **C1** · Dado el catálogo · Cuando se leen sus claves con `Object.keys(...).sort()` · Entonces son exactamente
  `bienvenida`, `bienvenida_recordatorio`, `contrasena_cambiada`, `cuenta_reactivada`, `cuenta_suspendida`,
  `cuota_100`, `cuota_80`, `invitacion`, `operador_pago_manual`, `pago_fallido`, `pago_recibido`,
  `prueba_por_terminar`, `prueba_terminada`, `recuperar_contrasena`, `soporte_ingreso`, `trabajo_listo`,
  `verificar_correo` (17; sin `alta_operador`)
  · **Respuesta:** issue.md §Respuestas RF-14 · P2 (`alta_operador` no deja nada en `avisos`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C1 · el catálogo trae los 17 eventos de RF-30»
- **C2** · Dado el catálogo · Cuando se lee `destinatarios` de cada evento · Entonces es `usuario` en `bienvenida`,
  `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada` y `trabajo_listo`; `invitado` en `invitacion`;
  `operadores` en `operador_pago_manual`; y `admins` en los otros 10
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C2 · destinatarios según la columna A quién»
- **C3** · Dado el catálogo · Cuando se lee `canales` de cada evento · Entonces es `["correo"]` en `verificar_correo`,
  `recuperar_contrasena`, `invitacion` y `operador_pago_manual`, y `["app", "correo"]` en los otros 13
  · **Respuesta:** issue.md §Respuestas, línea 35 (se aceptan S1 y S2)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C3 · canales de cada evento»
- **C4** · Dado el catálogo · Cuando se lee `apagable` de cada evento · Entonces es `true` exactamente en `bienvenida`,
  `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo` (6), y `false` en
  `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`, `pago_fallido`,
  `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y `operador_pago_manual` (11); en los
  17 el valor es un booleano (`typeof === "boolean"`)
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (responde también RF-29 · P1) e INT-1 · P9
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C4 · seguridad y cobro no se apagan»
- **C5** · Dado el catálogo y `TEXTOS_AVISOS` de `capabase_core/src/avisos/textos.ts` (RF-30) · Cuando se comparan
  evento por evento · Entonces los dos tienen las mismas 17 claves y, para cada evento `e`,
  `catalogoAvisos[e].asunto === TEXTOS_AVISOS[e].asunto` y `catalogoAvisos[e].cuerpo === TEXTOS_AVISOS[e].cuerpo`
  · **Respuesta:** issue.md §Respuestas INT-1 · P4 (los cuerpos completos viven solo en `avisos/textos.ts`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C5 · el texto de cada evento es el de RF-30»
- **C6** · Dado el catálogo · Cuando se revisan `asunto` y `cuerpo` de los 17 eventos · Entonces ninguno es vacío,
  ninguno contiene `!` ni `¡` y ninguno coincide con `/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C6 · textos sobrios según RN-06»
- **C7** · Dado el módulo de prueba sin avisos · Cuando se llama
  `await avisos.emitir("evento_inexistente", { orgId: A, periodo: "2026-12" })` · Entonces la promesa rechaza, la
  colección `avisos` queda sin registros y el doble de correo tiene 0 llamadas
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C7 · un evento fuera del catálogo no emite nada»
- **C8** · Dado el módulo de prueba sin avisos · Cuando se llama `await avisos.emitir("contrasena_cambiada", { orgId: A,
  uid: E, fecha: "1 de diciembre de 2026", periodo: "2026-12-01T10:00", producto: "Otro Producto" })` · Entonces la
  colección `avisos` tiene exactamente 2 registros, uno con `canal: "app"` y otro con `canal: "correo"`, ambos con `uid`
  E y `evento: "contrasena_cambiada"`, y el `cuerpo` de ambos contiene «Producto Prueba» y no contiene «Otro Producto» ni
  `{producto}`; el doble de correo tiene 1 llamada con `para: "editor1@prueba.test"`; ningún registro tiene el `uid` de
  la admin
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 (el producto es siempre el del pack, no uno que traiga quien emite)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C8 · usuario: la persona dada, por app y correo, con el producto del módulo»
- **C9** · Dado el módulo de prueba sin avisos · Cuando se llama `await avisos.emitir("invitacion", { orgId: A, email:
  "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace:
  "https://app.prueba.test/x", periodo: "inv-1" })` · Entonces la colección `avisos` tiene exactamente 1 registro, con
  `canal: "correo"` y sin `uid`, y el doble de correo tiene 1 llamada con `para: "invitada@prueba.test"`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C9 · invitado: solo correo, sin uid»
- **C10** · Dado el módulo de prueba sin avisos · Cuando se llama `avisos.emitir("contrasena_cambiada", { orgId: A,
  uid: F, fecha: "1 de diciembre de 2026", periodo: "p-1" })` (F es de la empresa B) · Entonces la colección `avisos`
  queda sin registros (de A ni de B) y el doble de correo tiene 0 llamadas (la promesa puede cumplirse o rechazar)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C10 · un uid de otra empresa no recibe el aviso»
- **C11** · Dado un `Capabase` armado con un `MemoryStore`, sin `CORREO_PROVEEDOR` y con un pack cuyo
  `branding.productName` es «Producto Prueba», y una empresa con una admin · Cuando se llama
  `await app.avisos.emitir("cuenta_reactivada", { orgId, empresa: "Empresa Prueba", periodo: "2026-12" })` · Entonces la
  colección `avisos` tiene 2 registros (app y correo) de la admin y el `cuerpo` de ambos contiene «Producto Prueba» y no
  contiene `{producto}`
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 (el motor arma con `pack.branding.productName`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C11 · el motor usa el nombre de producto del pack»
- **C12** · Dado el cambio construido · Cuando se corre, desde la raíz,
  `grep -rnE "apagable\s*(:\s*(true|false)|=[^=])" capabase_core/src | grep -v "^capabase_core/src/avisos/catalogo.ts:"`
  · Entonces la salida es vacía: fuera de `catalogo.ts` ninguna línea de `capabase_core/src` asigna un valor a
  `apagable` (leerlo, `!apagable` o compararlo con `===` sí se puede). Es grep y no vitest porque mide dónde vive la
  regla; hoy el mismo comando también da salida vacía (Grep de `apagable` en `capabase_core`: sin resultados)
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 («regla única en `catalogo.ts`»)
  · **Verifica:** ese comando, salida vacía

Camino de error: C7 (evento desconocido) y C10 (persona de otra empresa). Esta RF no tiene pantalla ni mensaje visible
nuevo: el feedback de progreso y los mensajes canónicos no aplican.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`: `engine/**` es alto; la skill `reglas-proyecto` dice lo mismo). `capabase_core/src/avisos/**`
  no está en esa lista; ya no puede subir más. Nunca auto-merge.
- **Riesgo de datos:** esta RF no escribe en la base por sí misma (el catálogo es código); las pruebas escriben en un
  `MemoryStore`. Lo irreversible sería un correo enviado: las pruebas usan el doble de `Correo.enviar` y, en C11, el
  adaptador `consola` de RF-26 (sin `CORREO_PROVEEDOR`), que no envía nada. Sin escrituras al orquestador.
- **Riesgo de seguridad:** un evento con enlace de token por el canal app dejaría el token legible en
  `GET notifications` para cualquier sesión de esa persona; por eso S2 (C3). Un `uid` de otra empresa que recibiera el
  aviso filtraría datos de A (C10, RN-01). Un evento de seguridad o cobro con `apagable: true` dejaría a una persona sin
  ese correo: lo cubren C4 y C12 (un solo lugar que fija el valor).
- **Coordinación en el bloque:** `catalogo.ts` lo crea esta RF; `01-spec-RF-27.md` §4 lo nombra «solo si hace falta»
  para `apagable`: con la Respuesta RF-27 · P1 sus valores son los de C4 y no hace falta otro cambio; RF-27 lee el valor
  sin asignarlo (C12). `avisos.ts` lo crea RF-25 y lo modifican esta RF y RF-27; `catalogo.ts` importa de
  `avisos/textos.ts` (RF-30), que debe existir antes. `01-spec-RF-30.md` §6 (versión anterior) menciona un
  `textoAviso(evento, variables, producto)` propio de `catalogo.ts`: esta spec no lo crea; `avisos.ts` arma el texto con
  `textoAviso` de `textos.ts` pasando `producto` (S6). `01-spec-INT-1.md` C7 compara catálogo, textos y preferencias.
- **S1** · Canales: RF-25 dice «un registro por destinatario y canal (app, correo)» y el diseño §10 «canales (app,
  correo)»; se leen como «los dos» por omisión. Un `invitado` no tiene cuenta y los `operadores` no son usuarios (RF-14):
  no tienen bandeja de la app, así que van solo por correo. Aceptado en `issue.md:35`.
- **S2** · `verificar_correo`, `recuperar_contrasena` e `invitacion` llevan en `{enlace}` un token de un solo uso
  (RF-09: «se guarda solo su SHA-256»): van solo por correo para que el token no quede legible en la app. Aceptado en
  `issue.md:35` y coherente con la Respuesta INT-1 · P7.
- **S3** · (retirado en esta versión: `apagable` de `pago_recibido`, `operador_pago_manual`, `bienvenida` y
  `bienvenida_recordatorio` lo fija la Respuesta RF-27 · P1, `issue.md:42`; C4).
- **S4** · `trabajo_listo` va por `app` y `correo`; la condición `notifyByEmail` la aplica quien lo emita (ninguna RF de
  este issue lo emite). Aceptado en `issue.md:35`.
- **S5** · Nombres del código que fijan las pruebas: `catalogoAvisos`, los campos `destinatarios`, `canales`,
  `apagable`, `asunto`, `cuerpo`, y los valores `usuario`, `admins`, `invitado`, `operadores` (el diseño §10 dice
  «usuario, admins, todos»; `todos` no lo usa ningún evento de la tabla de RF-30 y no entra). En español, como
  `avisos.emitir` y `paraEmpresa` de la Spec, aunque la skill `reglas-proyecto` pide código en inglés: mandan los
  nombres que fija la Spec y su vecindario; se reporta. Aceptado en `issue.md:35`.
- **S6** · El módulo de avisos se arma también con `producto` (`01-spec-RF-25.md` S9 deja al constructor cómo recibe sus
  piezas); el texto de cada registro se arma con `textoAviso` de RF-30 pasando `producto` del módulo; `datos.uid` y
  `datos.email` son las claves con que quien emite nombra a la persona o al invitado, como `datos.periodo` en RF-25 S4.
  Aceptado en `issue.md:35`.
- **S7** · La dirección del correo de un `invitado` se toma de `datos.email` para el envío (C9); como `invitacion` lleva
  token, no se reintenta (Respuesta INT-1 · P7), así que no hace falta guardarla para un reintento
  (`01-spec-RF-25.md` S7 dice lo mismo).

## 7. Preguntas abiertas
Ninguna. La única de la versión anterior (P1: si `pago_recibido` y `operador_pago_manual` se pueden apagar) quedó
respondida por RF-27 · P1 (`issue.md:42`) y aplicada en C4 y C12.

## 8. Fuera de la Spec
- El valor `todos` de destinatarios que nombra el diseño §10: ningún evento de la Spec lo usa.
- Textos de la sección de preferencias («Siempre se envía: es de seguridad o de cobro»,
  `capa_estructura_sass/04-prompts-v0.md` §5): son de la interfaz (tanda C).
- Las columnas «Canales» y «Se apaga» en la tabla «Textos de avisos» de Spec §1.7: hoy salen de RF-25, RF-09 y de las
  Respuestas INT-1 · P9 y RF-27 · P1, no de la tabla. Subirlas a la Spec lo hace `<responsable>` (esta tarea no toca
  `docs/_md/`).

---

<!-- 01-spec-RF-30.md -->
# Spec · tarea 18 · RF-30 · Textos fijos de los avisos y aviso de contraseña cambiada

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas (primera y segunda ronda)

## 1. Objetivo
El núcleo gana los textos fijos de los 17 eventos de aviso (asunto y cuerpo de la tabla «Textos de avisos» de la Spec),
en un solo archivo y armados con sus variables, sin IA y sin signos de exclamación. Además, cambiar la propia contraseña
con sesión emite el aviso `contrasena_cambiada` con ese texto, que el bloque 2 (RF-04) dejó a esta spec. Solo motor y
pruebas del núcleo; sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-30** y su tabla «Textos de avisos» (filas `bienvenida` … `operador_pago_manual`; `cuota_80` y
  `cuota_100` comparten fila). Fila del mapa: línea 100, sin ⚠.
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores de
  IA) · **RN-09** (sin proveedor de correo el sistema funciona igual).
- Spec §1.7 · **RF-29** (cada evento del catálogo lleva el texto fijo de RF-30, con `{producto}` =
  `pack.branding.productName`) · **RF-25** (`avisos.emitir(evento, datos)`, clave evento + empresa + usuario + período) ·
  **RF-26** (adaptador de correo, `htmlCorreo`) · **RF-27** («contraseña cambiada» no se puede apagar). Mismo bloque 3.
- Spec §1.3 · **RF-04** (`POST auth/password { current, next }`; cambiar la contraseña revoca las demás sesiones).
  `01-spec-RF-04.md` §3 NO (líneas 97–98) deja a esta spec emitir `contrasena_cambiada` con la llamada en `capabase.ts`
  tras `updateProfile` y `POST auth/password`; su §4 (línea 118) pone el cambio de `POST auth/password` en `capabase.ts`,
  que delega la revocación en `capabase_core/src/auth/sesiones.ts`. Bloque 2: está construido cuando corre este.
- Specs hermanas leídas (Grep `→ #18` y `RF-30` en `01-spec-*.md`):
  - `01-spec-RF-29.md`: `catalogo.ts` toma `asunto` y `cuerpo` de `TEXTOS_AVISOS` sin copiarlos (C5); su NO (línea 99)
    descarta «una segunda función `textoAviso` (ya la crea RF-30)» y su S6 arma el texto de cada registro con el
    `textoAviso` de esta spec pasando `producto` del módulo; C8: `contrasena_cambiada` va a `usuario` por app y correo.
  - `01-spec-RF-25.md`: S4 (`periodo` lo pone quien emite; un evento sin período natural pasa un valor propio de cada
    ocurrencia) y su SÍ (un correo que falla queda `pendiente` y `emitir` no lanza; `app.avisos` lo arma el motor).
  - `01-spec-RF-26.md`: C14 (`new Capabase({ …, correo: doble })`); los textos de los botones viven en `botonCorreo` de
    `avisos/correo.ts` y su NO (línea 109) prohíbe ponerlos en `avisos/textos.ts`.
  - `01-spec-RF-14.md` (S12, §4 línea 132): el texto de `alta_operador` va en `textos.ts`, fuera de `TEXTOS_AVISOS`.
  - `01-spec-RF-06.md`, `01-spec-RF-07.md`, `01-spec-RF-08.md`, `01-spec-RF-16.md`, `01-spec-RF-17.md`: emiten los eventos
    que el NO de aquí les deja (cada uno lo tiene en su SÍ o en su §4).
  - `01-spec-INT-1.md`: C7 compara `catalogoAvisos[e]` con `TEXTOS_AVISOS[e]` y cita RF-30 C1, C2, C8, C11, C12 y C13
    con esta numeración, que se conserva.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`), cada una manda sobre lo que traía la spec anterior:
  - INT-1 · P4 (`issue.md:25`): la búsqueda de unicidad mide solo cuerpos completos de los avisos; los mensajes de error y
    las franjas pueden repetir frases cortas fuera de `avisos/textos.ts` → C12.
  - INT-1 · P6 (`issue.md:27`) y RF-26 · P1 (`issue.md:41`): los textos del botón viven en `botonCorreo` de
    `avisos/correo.ts` (RF-26 es la dueña) y `htmlCorreo` recibe `producto` → NO.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan enlace ni token → `contrasena_cambiada` no lleva enlace;
    lo demás es de RF-25 (NO).
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → la emisión vive en `avisos/contrasena.ts` (§4), C13.
  - RF-14 (`issue.md:21`): asunto y cuerpo de `alta_operador` → los agrega RF-14 fuera de `TEXTOS_AVISOS` (NO); C1 sigue
    en 17 eventos.
  - RF-27 · P1 (`issue.md:42`): `contrasena_cambiada` lleva `apagable: false` en `catalogo.ts` → nadie lo apaga; C8 no
    depende de preferencias (el dato es de RF-27 y RF-29, NO).
  - RF-05 · P1 (`issue.md:39`): `PRIVACIDAD.md` lo tocan RF-04, RF-05 y RF-25 → esta spec no lo toca (NO).
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): S1 (formato de `{fecha}`) → C8; S2 (un período por
    cambio) → C9; S6 (los enlaces los arma quien emite), S7 (`trabajo_listo` no se emite en esta tanda) y los avisos del
    operador emitidos por RF-16 y RF-17 → NO; RF-04 · P2 (esta spec conecta el aviso) → C8–C11.
- ADR-034 (avisos con textos fijos, app y correo) · ADR-010 y skill `reglas-proyecto` («datos ausentes salen `______`») ·
  ADR-002 (el cambio va en `capabase_core`).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto, `issue.md:16`): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (`avisos/`: «catálogo de eventos, plantillas fijas») y §10 (texto fijo con variables).
- Código medido (FA-48, 5-dic-2026): no existe `capabase_core/src/avisos/` (Glob); `updateProfile` cambia la contraseña en
  `capabase_core/src/engine/capabase.ts:299-314` con los mensajes de las líneas 304–305; `formatDateLong` en
  `capabase_core/src/util/chile.ts:264` («2026-01-23» → «23 de enero de 2026»); Grep de `contrasena_cambiada` en
  `capabase_core/src`: sin resultados; Grep de las tres oraciones de C12 en `capabase_core`: sin resultados.
- RO-26 (pnpm desde la raíz) · RO-86 (datos inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: la prueba del núcleo va en `capabase_core/test/` (gana sobre los tests co-ubicados de la
  skill `spec-factory`; se reporta).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Un módulo de textos con el asunto y el cuerpo de cada uno de los 17 eventos de la tabla de RF-30, literales, y una
  función que los arma reemplazando cada `{variable}` por su valor (RF-30 · RF-29).
- Una variable sin valor (ausente, `null` o cadena vacía) sale `______` (skill `reglas-proyecto` · ADR-010).
- Los valores se insertan una sola vez: un valor que trae `{…}` queda literal y no se vuelve a reemplazar (RF-30 «texto
  fijo» · RN-06).
- Ningún texto del módulo tiene `!` ni `¡` ni nombres de modelos o proveedores de IA (RN-06).
- Un evento que no está en la tabla hace lanzar un `Error` que nombra el evento (no se inventa un texto: ADR-010).
- Los cuerpos completos de los avisos viven en un solo archivo de `capabase_core/src`, `avisos/textos.ts`; el catálogo
  de RF-29 los toma de ahí (RF-29 «el texto fijo de RF-30» · Respuesta INT-1 · P4).
- `POST auth/password` y `PATCH auth/profile` con `password`, cuando cambian la contraseña, emiten `contrasena_cambiada`
  para la persona, con `{fecha}` = el día del cambio en America/Santiago escrito «4 de diciembre de 2026» (RF-30 fila
  `contrasena_cambiada` · RF-04 · S1, aceptado en `issue.md:35`).
- Cada cambio de contraseña da su propio aviso: dos cambios seguidos dan dos (RF-25 clave con período · S2).
- Un cambio rechazado (contraseña actual errada o nueva de menos de 8 caracteres) no emite el aviso; un correo que falla
  no hace fallar el cambio (RN-09).
- La emisión (evento, `fecha`, `periodo`, captura del error) vive en `capabase_core/src/avisos/contrasena.ts`;
  `capabase.ts` solo la llama tras cada cambio (Respuesta INT-1 · P8).

**NO**
- La forma del catálogo (destinatarios, canales, `apagable`) y el relleno de `{producto}` desde
  `pack.branding.productName` (→ #18 RF-29 · Spec §1.7, mismo bloque 3; está en su SÍ). El valor `apagable: false` de
  `contrasena_cambiada` y las preferencias (→ #18 RF-27 · Spec §1.7, mismo bloque 3 · Respuesta RF-27 · P1).
- El HTML del correo, su botón con el enlace, el texto de cada botón («Confirmar mi correo», «Abrir {producto}»…),
  `botonCorreo`, el parámetro `producto` de `htmlCorreo` y el escape de caracteres (→ #18 RF-26 · Spec §1.7, mismo
  bloque 3; en su SÍ · Respuestas INT-1 · P6 y RF-26 · P1). Ningún texto de botón entra en `avisos/textos.ts`.
- El registro, la idempotencia, los reintentos y no guardar enlace ni token de los correos con token (→ #18 RF-25 ·
  Spec §1.7, mismo bloque 3; en su SÍ · Respuesta INT-1 · P7).
- El asunto y el cuerpo de `alta_operador` (→ #18 RF-14 · Spec §1.5, bloque 6: su §4 los agrega a
  `capabase_core/src/avisos/textos.ts` en una exportación propia, fuera de `TEXTOS_AVISOS` · Respuesta RF-14).
- Emitir `verificar_correo` (→ #18 RF-06 · Spec §1.3), `recuperar_contrasena` y `contrasena_cambiada` tras
  `POST auth/reset` (→ #18 RF-07 · Spec §1.3) e `invitacion` (→ #18 RF-08 · Spec §1.3): bloque 4, en el SÍ de cada spec.
- Emitir `cuenta_suspendida` y `cuenta_reactivada` por acción del operador (→ #18 RF-16 · Spec §1.5) y `soporte_ingreso`
  (→ #18 RF-17 · Spec §1.5): bloque 7, en el SÍ de cada spec.
- Emitir `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `cuota_80`, `cuota_100`,
  `pago_recibido`, `pago_fallido`, `operador_pago_manual` y los de morosidad: tanda B sin número (Spec §1.6 RF-18, RF-20,
  RF-23 · §1.7 RF-28 · §1.8 RF-31…RF-33; recepción «Pedidos hermanos»).
- Emitir `trabajo_listo` desde el flujo del trabajo: la Spec no dice en qué paso (S7).
- Elegir a qué pantalla lleva cada `{enlace}`: lo arma la RF que emite (S6).
- Formatear montos, períodos, porcentajes o roles dentro de los textos: llegan ya escritos en las variables (S4).
- `capabase_core/docs/PRIVACIDAD.md` (→ #18 RF-04 y RF-25 · Spec §1.3 y §1.7; en su §4 · Respuesta RF-05 · P1).
- Pantallas, SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/src/api/handler.ts`,
  textos por nicho, dependencias nuevas y refactor de `capabase.ts` fuera de las dos llamadas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/textos.ts` | crear | `TEXTOS_AVISOS` (evento → `{ asunto, cuerpo }` sin armar, los 17 de la tabla) y `textoAviso(evento, vars)` → `{ asunto, cuerpo }` |
| `capabase_core/src/avisos/contrasena.ts` | crear | función que emite `contrasena_cambiada` con `app.avisos`: `uid`, `orgId`, `fecha` (America/Santiago, `formatDateLong`), un `periodo` propio de cada cambio; captura y registra con `console.error` un error al emitir |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: una llamada a la función de `avisos/contrasena.ts` tras el cambio de `updateProfile` y tras el de `POST auth/password` (RF-04) |
| `capabase_core/test/avisos-textos.test.ts` | crear | pruebas de C1..C11 (C12 y C13 son grep) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (datos inventados). «V» = `{ producto: "Producto Prueba", nombre: "Persona Prueba", empresa: "Empresa
Prueba", enlace: "https://app.prueba.test/x", dias: "3", invitador: "Admin Prueba", rol: "editor", fecha: "5 de diciembre
de 2026", plan: "Profesional", monto: "12.000", periodo: "diciembre de 2026", motivo: "Motivo Prueba", porcentaje: "80",
usados: "24", limite: "30", trabajo: "Trabajo Prueba", operador: "Operador Prueba" }`. «Escenario E» = un `Capabase` con
`MemoryStore`, un pack de prueba con `branding.productName: "Producto Prueba"`, sin `CORREO_PROVEEDOR`, el reloj fijado
con `vi.setSystemTime` en `2026-12-05T02:30:00Z` (aún 4 de diciembre en America/Santiago), una empresa con
`persona1@prueba.test` (registrada con `POST /api/auth/register`, contraseña `clave-vieja-1`, con su cookie de sesión) y
`persona2@prueba.test` insertada en la misma empresa directo en el store (no por `POST team`, que cambia en el bloque 4).

- **C1** · Dado el módulo `capabase_core/src/avisos/textos.ts` · Cuando se leen las claves de `TEXTOS_AVISOS` con
  `Object.keys(...).sort()` · Entonces son exactamente, sin otras: `bienvenida`, `bienvenida_recordatorio`,
  `contrasena_cambiada`, `cuenta_reactivada`, `cuenta_suspendida`, `cuota_100`, `cuota_80`, `invitacion`,
  `operador_pago_manual`, `pago_fallido`, `pago_recibido`, `prueba_por_terminar`, `prueba_terminada`,
  `recuperar_contrasena`, `soporte_ingreso`, `trabajo_listo`, `verificar_correo` (17; sin `alta_operador`)
  · **Respuesta:** issue.md §Respuestas RF-14 (`alta_operador` fuera de `TEXTOS_AVISOS`)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C1 · los 17 eventos de la tabla»
- **C2** · Dado V · Cuando se llama `textoAviso(evento, V)` para cada uno de los 17 eventos · Entonces `asunto` y `cuerpo`
  son, carácter por carácter, el Asunto y el Cuerpo de la fila de ese evento en la tabla «Textos de avisos» de Spec §1.7
  con cada `{variable}` reemplazada por su valor en V (para `cuota_80` y `cuota_100`, la fila compartida); por ejemplo
  `textoAviso("contrasena_cambiada", V)` da asunto «Tu contraseña cambió» y cuerpo «La contraseña de tu cuenta en
  Producto Prueba cambió el 5 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo
  este correo.», y `textoAviso("invitacion", V)` da asunto «Admin Prueba te invitó a Empresa Prueba»
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C2 · cada texto es el de la tabla con sus variables» (una
  expectativa literal por evento)
- **C3** · Dado V · Cuando se arma cada uno de los 17 eventos con `textoAviso` · Entonces ningún `asunto` ni `cuerpo`
  contiene `{` ni `}`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C3 · sin variables sin reemplazar»
- **C4** · Dado `{ producto: "Producto Prueba", enlace: "https://app.prueba.test/v" }` (sin `nombre`) y, en un segundo
  caso, el mismo objeto con `nombre: ""` · Cuando se llama `textoAviso("verificar_correo", …)` · Entonces en ambos casos
  el cuerpo es «Hola ______. Para confirmar tu correo en Producto Prueba, usa este enlace: https://app.prueba.test/v.
  Vence en 24 horas.»
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C4 · una variable sin valor sale ______»
- **C5** · Dado V con `nombre: "{empresa}"` · Cuando se llama `textoAviso("bienvenida", …)` · Entonces el cuerpo empieza
  con «Hola {empresa}. Creaste la cuenta de Empresa Prueba.» (el valor no se vuelve a reemplazar)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C5 · un valor con llaves queda literal»
- **C6** · Dado `TEXTOS_AVISOS` · Cuando se recorren el asunto y el cuerpo sin armar de los 17 eventos · Entonces ninguno
  es vacío, ninguno contiene `!` ni `¡` y ninguno coincide con `/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C6 · RN-06 sin exclamaciones ni proveedores de IA»
- **C7** · Dado V · Cuando se llama `textoAviso("evento_inexistente", V)` · Entonces lanza un `Error` cuyo mensaje
  contiene `evento_inexistente`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C7 · un evento sin texto lanza»
- **C8** · Dado el escenario E · Cuando persona1 llama `POST /api/auth/password` con `{ current: "clave-vieja-1", next:
  "clave-nueva-1" }` y, en un segundo caso con un escenario E nuevo, `PATCH /api/auth/profile` con `{ currentPassword:
  "clave-vieja-1", password: "clave-nueva-1" }` · Entonces en cada caso la llamada responde 200 y la colección `avisos`
  tiene exactamente un registro con `evento: "contrasena_cambiada"` y `canal: "correo"`, con el `uid` de persona1,
  `asunto` «Tu contraseña cambió» y `cuerpo` «La contraseña de tu cuenta en Producto Prueba cambió el 4 de diciembre de
  2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.»; ningún registro
  `contrasena_cambiada` tiene el `uid` de persona2
  · **Respuesta:** issue.md §Respuestas, línea 35 (se acepta S1: fecha en America/Santiago con `formatDateLong`) y
  RF-04 · P2 (esta spec conecta el aviso)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C8 · cambiar la contraseña emite contrasena_cambiada»
- **C9** · Dado el escenario E · Cuando persona1 llama `POST /api/auth/password` con `{ current: "clave-vieja-1", next:
  "clave-nueva-1" }`, el reloj pasa a `2026-12-05T02:30:01Z` y llama otra vez con `{ current: "clave-nueva-1", next:
  "clave-nueva-2" }` · Entonces ambas responden 200 y la colección `avisos` tiene exactamente 2 registros con `evento:
  "contrasena_cambiada"`, `canal: "correo"` y el `uid` de persona1, con `clave` distinta
  · **Respuesta:** issue.md §Respuestas, línea 35 (se acepta S2: un período propio de cada cambio)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C9 · dos cambios dan dos avisos»
- **C10** · Dado el escenario E · Cuando persona1 llama `POST /api/auth/password` con `{ current: "otra-clave-1", next:
  "clave-nueva-1" }`, después `PATCH /api/auth/profile` con `{ currentPassword: "otra-clave-1", password:
  "clave-nueva-1" }` y después `POST /api/auth/password` con `{ current: "clave-vieja-1", next: "corta" }` · Entonces las
  dos primeras responden 400 con `{"error":"La contraseña actual no coincide"}`, la tercera 400 con
  `{"error":"La contraseña debe tener al menos 8 caracteres"}`, y la colección `avisos` no tiene ningún registro
  `contrasena_cambiada`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C10 · un cambio rechazado no emite aviso»
- **C11** · Dado el escenario E armado con `new Capabase({ …, correo: doble })`, donde `doble.enviar` rechaza con
  `Error("falla de prueba")` · Cuando persona1 llama `POST /api/auth/password` con `{ current: "clave-vieja-1", next:
  "clave-nueva-1" }` · Entonces responde 200, un `POST /api/auth/login` con `persona1@prueba.test` y `clave-nueva-1`
  responde 200, y la colección `avisos` tiene el registro `contrasena_cambiada` de canal `correo` de persona1 con
  `estado: "pendiente"`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C11 · un correo que falla no frena el cambio»
- **C12** · Dado el código del cambio · Cuando se corre desde la raíz
  `grep -rlF -e "Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo." -e "Si no lo pediste, ignora este correo." -e "Coordina el pago y regístralo en la consola" capabase_core/src`
  · Entonces la salida es exactamente la línea `capabase_core/src/avisos/textos.ts`: los cuerpos completos de los avisos
  viven en un solo archivo y el catálogo los importa (grep porque mide la forma del código; las frases cortas de errores,
  franjas y botones no entran al patrón; hoy la misma búsqueda sobre `capabase_core` no da coincidencias)
  · **Respuesta:** issue.md §Respuestas INT-1 · P4
  · **Verifica:** ese comando, salida de una sola línea
- **C13** · Dado el código del cambio · Cuando se corre desde la raíz
  `grep -n -e "contrasena_cambiada" -e "formatDateLong" capabase_core/src/engine/capabase.ts` · Entonces la salida es
  vacía: el evento, la fecha y el período se arman en `capabase_core/src/avisos/contrasena.ts` y `capabase.ts` solo llama
  (grep porque mide la forma del código; hoy la salida es vacía)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8
  · **Verifica:** ese comando, salida vacía

Camino de error: C7 (evento sin texto), C10 (cambio rechazado, con los mensajes literales de hoy, `capabase.ts:304-305`)
y C11 (correo que falla). Sin pantalla ni mutación desde la UI en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json` y skill `reglas-proyecto`: `engine/**` es alto). `capabase_core/src/avisos/**` no está en esa
  lista; ya no puede subir más. Nunca auto-merge.
- **Riesgo de datos:** inserta registros en la colección `avisos` (por RF-25), reversible. Lo irreversible es un correo
  enviado: las pruebas usan `MemoryStore` y el adaptador `consola` o un doble, nunca Brevo ni un webhook real; en `dev`,
  sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no envía nada. Ninguna escritura al orquestador.
- **Riesgo de seguridad:** `contrasena_cambiada` no lleva enlace ni token; un aviso que no llega deja a la persona sin
  saber que su contraseña cambió: C9 impide que la clave de idempotencia trague un segundo cambio. El `console.error` de
  `avisos/contrasena.ts` no lleva la contraseña ni el correo completo.
- **Choque aparente con la skill `reglas-proyecto`** («nada se envía sin confirmación humana», ADR-010): ADR-010 trata de
  los documentos que genera un trabajo; los avisos automáticos con texto fijo los decide ADR-034 (vigente, posterior) y
  Spec §1.7. Esta spec no envía documentos. Se reporta; no bloquea.
- **Nombres en español** (`TEXTOS_AVISOS`, `textoAviso`, `avisos/contrasena.ts`) aunque la skill `reglas-proyecto` pide
  código en inglés: mandan los nombres que fija la Spec (`avisos.emitir`, `paraEmpresa`) y los que ya usan las specs
  hermanas del bloque (`01-spec-RF-29.md` S5, `01-spec-INT-1.md` C7). Se reporta.
- **Coordinación en el bloque:** `textos.ts` debe existir antes de `catalogo.ts` (RF-29 lo importa) y es el único
  `textoAviso` del núcleo: `01-spec-RF-29.md` (NO línea 99, S6) lo usa pasando `producto` del módulo de avisos, que manda
  sobre un `producto` que traiga `datos` (su SÍ). RF-14 (bloque 6) suma a `textos.ts` una exportación propia para
  `alta_operador`, sin tocar `TEXTOS_AVISOS`. RF-07 (bloque 4) emite `contrasena_cambiada` tras `POST auth/reset` desde
  `cuentas/recuperacion.ts` (su §4) y puede reutilizar `avisos/contrasena.ts`.
- **S1** · `{fecha}` de `contrasena_cambiada` = fecha del cambio en America/Santiago escrita con `formatDateLong` de
  `capabase_core/src/util/chile.ts` («4 de diciembre de 2026»). Fuente: la util existente; aceptado en `issue.md:35` y
  citado por `01-spec-RF-17.md` S4 y `01-spec-INT-1.md`.
- **S2** · `periodo` de la clave de idempotencia (RF-25) para `contrasena_cambiada`: un valor propio de cada cambio (p. ej.
  el instante en ISO con milisegundos), para que dos cambios den dos avisos (`01-spec-RF-25.md` S4 · aceptado en
  `issue.md:35`).
- **S3** · Los canales y destinatarios de `contrasena_cambiada` salen del catálogo de RF-29 (`usuario`, app y correo);
  C8 solo exige el registro de correo de la persona, porque el cuerpo dice «respondiendo este correo». Aceptado en
  `issue.md:35`.
- **S4** · `{porcentaje}`, `{monto}`, `{periodo}`, `{rol}` y `{enlace}` llegan ya escritos en las variables; el módulo no los
  formatea (RN-05 y la RF que emite deciden su forma). Aceptado en `issue.md:35`.
- **S5** · Una variable vale como ausente si es `undefined`, `null` o `""`. Aceptado en `issue.md:35`.
- **S6** · Esta spec no arma enlaces: cada RF que emite un evento con `{enlace}` lo pasa armado (RF-06, RF-07, RF-08 ya
  fijan sus rutas `…/acceso/verificar?t=…`, `…/acceso/restablecer?t=…`). Aceptado en `issue.md:35`.
- **S7** · `trabajo_listo` tiene su texto en `TEXTOS_AVISOS`, pero ninguna RF de esta tanda lo emite. Aceptado en
  `issue.md:35`.
- **S8** · Tras el bloque 2, el cambio de contraseña de `POST auth/password` es un método de `capabase.ts` que delega la
  revocación en `auth/sesiones.ts` (`01-spec-RF-04.md` §4, línea 118, y su NO, líneas 97–98, que pone la llamada en
  `capabase.ts`); por eso `handler.ts` no está en §4. Si el bloque 2 lo dejara en otro archivo, el constructor lo avisa
  antes de tocarlo (FA-128).

## 7. Preguntas abiertas
Ninguna. Las de la spec original quedaron respondidas en `issue.md` §Respuestas (línea 35, primera ronda; línea 49,
segunda) y aplicadas en S1–S7, C8, C9 y el NO; esta spec no dejó preguntas en la segunda ronda.

## 8. Fuera de la Spec
- Textos por nicho (que un pack cambie el asunto o el cuerpo): el diseño §11 lo permite solo para los pasos de la
  bienvenida; la Spec no lo pide para los avisos.
- Traducciones a otro idioma: la Spec fija español (RN-06).
- El texto de `alta_operador` (Respuesta RF-14) y los textos de los botones (Respuestas INT-1 · P6 y RF-26 · P1) no están
  en la tabla de Spec §1.7: subirlos a la Spec lo hace `<responsable>` (RF-14 y RF-26 los construyen; esta tarea no toca
  `docs/_md/`).
