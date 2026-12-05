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
