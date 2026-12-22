# Spec · bloque 2/6 · aplicar pagos, contratar y tope de notificación (tarea 63)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-18 · C1». -->

- **Bloque:** 2/6 · **RF:** RF-18, RF-21 · **Base:** no

---

<!-- 01-spec-RF-18.md -->
# Spec · tarea 63 · RF-18 · Proveedor de cobro: el plan que se pagó, el pago sin plan y el tope de la notificación (bloque 2)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Tanda:** bloque 2 «aplicar pagos, contratar y tope de notificación» (RF-18, RF-21) · esta spec cubre solo RF-18 y se
  compone con `01-spec-RF-21.md` en el `01-spec.md` del bloque.
- **Reescrita con las «Respuestas» del issue** (22-dic-2026): RF-18 · P1, P2 y P3 aplicadas; ninguna sigue en §7.

## 1. Objetivo
El punto único que aplica los pagos (`cobro/aplicar.ts`) activa el plan de la suscripción que se pagó, no el último que
se pidió. Un pago que no calza con ningún intento queda registrado, no activa nada y avisa a los operadores con el evento
nuevo `operador_pago_sin_plan`. La notificación pública de cobro rechaza con 413 un cuerpo mayor al tope sin leerlo
entero y antes de validar la firma. Lo notan los admins de cada empresa (plan y avisos), los operadores de la plataforma
(el aviso) y la plataforma, que deja de leer cuerpos sin tope en una ruta pública.

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-18** (mapa: def. línea 83, §1.6; citada en §1.10 ×3; sin ⚠): eventos normalizados aplicados «en un
  solo lugar y una sola vez» (`eventos_cobro`, clave `<proveedor>:<id externo>`); «pago confirmado → cobro pagado, estado
  `activa`, período nuevo y aviso»; montos según RN-05; batería de contrato que todo adaptador pasa con `fetch` simulado.
- Spec §1.6 · RF-20 (pago manual del operador como `pago_confirmado`) · RF-21 (Mercado Pago, `transaction_amount` = precio
  del plan) · RF-24 (el cambio de plan «rige desde el próximo período»). Spec §1.1 · RN-05 (comparar con `equalDecimals`) ·
  RN-06 (textos fijos). Spec §1.7 · RF-25 (clave evento + empresa + persona + período; reintentos de correo), RF-27 (los de
  cobro no se apagan), RF-29 (catálogo: destinatarios, canales, apagable, texto), RF-30 (tabla «Textos de avisos»).
- **Issue** `issue.md:19` (punto 1 «Plan equivocado») · `issue.md:20` (punto 2, de RF-21) · `issue.md:28` (413 sin leer
  el cuerpo entero, también la notificación pública antes de la firma) · `issue.md:34` (`fetch` simulado, batería
  ampliada, `equalDecimals`, sin dependencias nuevas, solo backend).
- **Respuestas** (`issue.md` §Respuestas, 22-dic-2026): **RF-18 · P1** evento `operador_pago_sin_plan` a operadores, solo
  correo, no se puede apagar, asunto «Pago sin plan asociado», cuerpo «{empresa} pagó {monto} y el pago no corresponde a
  ningún plan pedido. Revísalo en la consola: {enlace}.»; va a la tabla de textos del código y la fila de la Spec la
  agrega después una sesión aparte · **RF-18 · P2** se acepta S4: solo queda registrado, sin `pago_recibido` · **RF-18 ·
  P3** el punto 2 lo toma la spec de RF-21 en su SÍ con los intentos, y lo comprueba INT-1.
- **Nota para `<responsable>` (skill `reglas-proyecto` §Mensajes, «literales de la Spec o del núcleo»):** el texto de
  `operador_pago_sin_plan` no está en la tabla de RF-30; sale de la Respuesta RF-18 · P1, que manda ponerlo primero en el
  núcleo (`avisos/textos.ts`). No es un texto inventado; queda en §8 hasta que la Spec tenga su fila.
- RO-110 (`docs/brain/reglas/capa-servidor.md:13`: todo cuerpo de internet se acota antes de leerlo) · RO-99
  (`docs/brain/reglas/tests.md:5`: las pruebas viejas que cambian se listan) · RO-106 (sin colección nueva por empresa) ·
  RO-86 (datos inventados) · ADR-034 (módulo `cobro` de riesgo alto) · ADR-002 (el cambio va al núcleo) · ADR-048
  («mientras SASS no tenga su primer cliente»).
- **Specs hermanas leídas:** `01-spec-RF-21.md` (bloque 2): en su SÍ anota el intento al contratar
  (`Suscripcion.intentosCobro`, `IntentoCobro { proveedor, idExterno, planId, monto, creado, pagado?, anulado? }`),
  `InicioCobro` de `redirigir` con `idExterno`, `pago_confirmado.suscripcionExterna` en Mercado Pago, anula el intento sin
  pagar antes de crear otro, y el 413 de `cobro/mercadopago/notificacion`; en su NO deja a esta spec «usar el intento al
  aplicar un pago… marcar el intento `pagado: true`, guardar `Suscripcion.suscripcionExterna`, y el pago que no calza» y
  «ampliar la batería». `01-spec-RF-22.md` §NO y S3: el 413 de `POST cobro/:proveedor/notificacion` es del bloque 2.
  `01-spec-RF-23.md` (bloque 3) agrega después `operador_pago_devuelto` a los mismos archivos de avisos y un caso a la
  batería. `01-spec-INT-1.md` §6 pidió un solo nombre de campo para los intentos y que RF-18 marque `pagado`: esta spec
  usa los nombres de RF-21. Grep `→ #63` en specs de otras tareas: nada.
- **Código medido (FA-48), 22-dic-2026:** `cobro/aplicar.ts:80-99` pasa `planProximo` a `planId` sin mirar el monto ni la
  suscripción pagada (`plataforma/suscripciones.ts:140-143`): la premisa del punto 1 es cierta. `avisos/textos.ts:26-89` y
  `avisos/catalogo.ts:39-58` tienen 17 eventos; el único de operadores es `operador_pago_manual` (enlace
  `enlaceApp("/plataforma")`, `cobro/contratar.ts:52`). `avisos/avisos.ts:137`: un correo que falla no rechaza y queda
  `pendiente`; `avisos/preferencias.ts:20` saca de las preferencias los eventos de `operadores`. `api/handler.ts:182-191`:
  la notificación corta por `content-length` con **400** «La notificación es demasiado grande» (`TOPE_NOTIFICACION` = 64
  KiB, línea 75) y, sin esa cabecera, lee todo con `req.text()`. `cobro/contrato.test-kit.ts`: seis casos; ninguno exige
  la suscripción pagada. Pruebas viejas que fijan 17 eventos: `capabase_core/test/avisos-catalogo.test.ts:19-39,61-77` y
  `capabase_core/test/avisos-textos.test.ts:35-53,125-133`. Prueba vieja que paga en Mercado Pago sin intento y espera
  `activa`: `capabase_core/test/cobro-mercadopago.test.ts:481` («C14 · pago confirmado una sola vez…»).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- **Plan pagado** (`cobro/aplicar.ts`, `plataforma/suscripciones.ts`), para un `pago_confirmado` que trae
  `suscripcionExterna`, aplicado con el proveedor `X`:
  - **renovación**: si `suscripcionExterna` es igual a `Suscripcion.suscripcionExterna`, el pago renueva: si hay
    `planProximo` y el monto es igual (`equalDecimals`) al `precioMensual` de ese plan, `planId` = `planProximo` y se borra
    `planProximo`; si no, `planId` y `planProximo` no cambian (S2);
  - **intento**: si no, y la cuenta tiene un intento de `intentosCobro` con `proveedor` = `X`, `idExterno` =
    `suscripcionExterna` y `monto` igual (`equalDecimals`) al pagado —esté o no `anulado` (S1)—: `planId` = el `planId`
    del intento, se borra `planProximo`, `Suscripcion.suscripcionExterna` = la pagada y ese intento queda con
    `pagado: true` (los demás intentos no cambian);
  - en los dos casos sigue lo de hoy: cobro `pagado`, período nuevo, `proveedor`, estado, salida de la mora y avisos
    (`pago_recibido` con el plan que quedó; `cuenta_reactivada` al salir de `impago` o `cancelacion`). La regla y el cambio
    van en el mismo `update` de `suscripciones` (patrón de `suscripciones.ts:124`).
- **No calza** (ni renovación ni intento): el evento queda en `eventos_cobro` y como cobro `pagado` de la empresa; la
  suscripción no cambia en nada; no sale `pago_recibido` ni `cuenta_reactivada` (Respuesta RF-18 · P2).
- **Aviso del pago sin plan** (Respuesta RF-18 · P1): cuando no calza, `avisos.emitir("operador_pago_sin_plan", …)` con
  `empresa` = nombre de la empresa, `monto` = «$» + monto con separador de miles (como `pago_recibido`,
  `aplicar.ts:87-93`), `enlace` = `enlaceApp("/plataforma")` (como `operador_pago_manual`) y `periodo` = el registro del
  evento (`<proveedor>:<idExterno>`): un aviso por pago. Evento nuevo en `avisos/textos.ts` (asunto y cuerpo literales de la
  Respuesta) y en `avisos/catalogo.ts` (`destinatarios: "operadores"`, `canales: ["correo"]`, `apagable: false`). Un correo
  caído o la falta de operadores activos no hacen fallar la aplicación del pago.
- **Sin `suscripcionExterna`** en el evento (el pago manual del operador, RF-20, o un adaptador de prueba antiguo): como
  hoy, `planProximo` pasa a `planId` (S3).
- **Batería de contrato ampliada** (`cobro/contrato.test-kit.ts`): «contratar redirige» exige `idExterno` no vacío en el
  `redirigir`; «notificación válida…» exige que el `pago_confirmado` traiga `suscripcionExterna` igual a
  `arnes.pagoInformado.suscripcionExterna`; «sincronizar recupera un pago perdido», igual a
  `arnes.pagoPerdido.suscripcionExterna`. Mismos nombres y orden de los seis casos de hoy; los arneses «ensayo bueno» y
  «mercadopago» se completan con esos datos.
- **Tope de la notificación** (`api/handler.ts`, `POST cobro/:proveedor/notificacion`, todo proveedor): un cuerpo de más
  de `TOPE_NOTIFICACION` (65 536 bytes) responde **413** `{"error":"La notificación es demasiado grande"}` (texto que ya
  tiene el núcleo, `handler.ts:185`), con o sin `content-length`, sin leer más allá del trozo que pasa el tope y antes de
  llamar a `procesarNotificacion` (donde se valida la firma). Hasta el tope, el cuerpo llega entero como hoy.
- **Pruebas viejas que cambian (RO-99):** las listas de 17 eventos de `avisos-catalogo.test.ts` y `avisos-textos.test.ts`
  suman `operador_pago_sin_plan` (destinatario `operadores`, solo correo, no apagable, su texto); las de Mercado Pago que
  pagan sin intento siembran el intento, sin cambiar lo que miden.

**NO**
- Anotar el intento al contratar, que `iniciar` devuelva `idExterno`, que Mercado Pago ponga `suscripcionExterna` en sus
  `pago_confirmado`, declarar `IntentoCobro`, `intentosCobro` y `suscripcionExterna` en `types.ts` y `proveedor.ts`, y
  anular la suscripción anterior al volver a contratar (punto 2, `issue.md:20`) (→ #63 RF-21, bloque 2 · Spec §1.6 RF-21 ·
  Respuesta RF-18 · P3). Esta spec los usa; si faltara `pagado?` en `IntentoCobro`, se agrega (§4).
- Que cambiar, cancelar y reanudar actúen sobre `Suscripcion.suscripcionExterna` (punto 3, `issue.md:21`) (→ #63 RF-24,
  bloque 3 · Spec §1.6 RF-24).
- Devoluciones, contracargos, cancelación hecha en Mercado Pago, cuentas suspendidas en la tarea `cobros`, mora falsa y el
  aviso `operador_pago_devuelto` (puntos 4-6, `issue.md:22-24`) (→ #63 RF-23, bloque 3 · Spec §1.6 RF-23).
- El 413 de las demás rutas que reciben archivos (`exigirLargo`, `POST jobs/:id/files`) (→ #63 RF-22, bloque 4 · Spec
  §1.6 · `issue.md:28`).
- Agregar la fila de `operador_pago_sin_plan` a la tabla de RF-30 de la Spec (`docs/_md/`): la hace una sesión aparte
  (Respuesta RF-18 · P1).
- Cambiar el texto del 413, `POR_CONFIRMAR_MP`, la firma o `payment.status` de Mercado Pago; `cobro/manual.ts`,
  `POST plataforma/orgs/:id/payments`, `avisos/avisos.ts`, `avisos/correo.ts` (el botón del correo usa el texto por
  omisión), el SDK `client.ts`, pantallas, `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas, una
  colección nueva, una lista de pagos sin plan en la consola y refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/aplicar.ts` | modificar | renovación, intento y «no calza» con `equalDecimals`; aviso `operador_pago_sin_plan` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | el plan que deja el pago, `suscripcionExterna` e intento `pagado` dentro del mismo `update` |
| `capabase_core/src/types.ts` | modificar | solo si falta `pagado?: true` en `IntentoCobro` (lo declara RF-21) |
| `capabase_core/src/avisos/textos.ts` | modificar | evento `operador_pago_sin_plan` con su asunto y cuerpo |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `operador_pago_sin_plan`: operadores, solo correo, no apagable |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | los tres casos exigen `idExterno` y la suscripción pagada; `suscripcionExterna` en el arnés |
| `capabase_core/src/api/handler.ts` | modificar | 413 de la notificación con y sin `content-length`, antes de `procesarNotificacion` |
| `capabase_core/test/cobro-plan-pagado.test.ts` | crear | pruebas de C1–C10 y C13 |
| `capabase_core/test/cobro-notificacion-tope.test.ts` | crear | pruebas de C14–C17 |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | arnés «ensayo bueno» con `idExterno` y `suscripcionExterna`; pruebas de C11 y C12 |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | arnés de la batería con `suscripcionExterna`; la prueba de la línea 481 siembra el intento `pre-1` (RO-99) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | solo si un caso deja de calzar: se ajusta la preparación (intento o monto), no lo que mide (RO-99) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | 18 eventos: `operador_pago_sin_plan` en `EVENTOS`, `SOLO_CORREO` y destinatario `operadores` (RO-99) |
| `capabase_core/test/avisos-textos.test.ts` | modificar | 18 eventos: `operador_pago_sin_plan` en `EVENTOS` y su texto en `ESPERADO` (RO-99) |

`cobro/proveedor.ts`, `cobro/contratar.ts`, `cobro/mercadopago.ts` y el resto de `types.ts` son filas de
`01-spec-RF-21.md` en el mismo bloque. Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`
§revisor-codigo): gana sobre la regla de pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86): motor con `MemoryStore`, `Correo` simulado (`enviar` espía) y
`CAPABASE_APP_URL=https://app.ejemplo.test`; empresa A «Empresa Prueba» con un admin (`admin@prueba.test`, correo
confirmado); operadores `op1@ejemplo.test` activo y `op2@ejemplo.test` inactivo (como `cobro-manual.test.ts:128-130`);
planes `inicial` «Inicial» (`precioMensual: "49000"`) y `profesional` «Profesional» (`"99000"`); reloj fijo en
`2026-12-21T15:00:00.000Z`; «el simulado» = un `ProveedorCobro` con `id: "ensayo"` pasado como `CapabaseConfig.cobro`.
**I(s, plan, monto)** = `{ proveedor: "ensayo", idExterno: s, planId: plan, monto, creado: "2026-12-20T12:00:00.000Z" }`.
**«A pidió dos»** = A en `prueba` con `planId: "profesional"`, `planProximo: "profesional"` e `intentosCobro` = `[{
...I("sus-ext-1", "inicial", "49000"), anulado: true }, I("sus-ext-2", "profesional", "99000")]`, escrito directo en su
suscripción. **P(s, m, id)** = `{ tipo: "pago_confirmado", orgId: <A>, idExterno: id, monto: m, moneda: "CLP", fecha:
"2026-12-21", periodo: "2026-12", suscripcionExterna: s }`, aplicado con `app.cobro.aplicar("ensayo", [P(…)])`.

- **C1** · Dado «A pidió dos» · Cuando se aplica `P("sus-ext-1", "49000", "pago-1")` · Entonces la suscripción queda
  `activa` con `planId: "inicial"`, sin `planProximo`, `suscripcionExterna: "sus-ext-1"`, `periodoInicio:
  "2026-12-21T15:00:00.000Z"` y `periodoFin: "2027-01-21T15:00:00.000Z"`; en `intentosCobro` el de `sus-ext-1` tiene
  `pagado: true` y `anulado: true`, y el de `sus-ext-2` es igual (`toEqual`) al de antes; los cobros de A son exactamente
  uno (`pagado`, `idExterno: "pago-1"`); los 2 avisos `pago_recibido` del admin (app y correo) contienen «por el plan
  Inicial de Empresa Prueba» · **Pedido:** `issue.md:19`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C1 · pagar el primer enlace activa el plan barato»
- **C2** · Dado «A pidió dos» · Cuando se aplica `P("sus-ext-2", "99000", "pago-2")` · Entonces la suscripción queda
  `activa` con `planId: "profesional"`, sin `planProximo` y con `suscripcionExterna: "sus-ext-2"`; el intento de
  `sus-ext-2` tiene `pagado: true` y el de `sus-ext-1` no tiene `pagado`; los `pago_recibido` contienen «por el plan
  Profesional de Empresa Prueba»
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C2 · pagar el segundo enlace activa el plan caro»
- **C3** · Dado «A pidió dos», en tres casos aparte · Cuando se aplica (a) `P("sus-ext-9", "49000", "pago-9")`
  (suscripción sin intento), (b) `P("sus-ext-1", "99000", "pago-8")` (monto distinto del intento) y (c) `P("sus-ext-1",
  "49000", "pago-7")` sobre otra empresa A2 en `prueba` sin `intentosCobro` ni `suscripcionExterna` · Entonces en los tres
  la suscripción es igual (`toEqual`) a la de antes de aplicar; los cobros de la empresa son exactamente uno, con
  `estado: "pagado"`, `proveedor: "ensayo"` y el `idExterno` del caso; `eventos_cobro` tiene `ensayo:<idExterno>`; los
  avisos de la empresa no tienen `pago_recibido` ni `cuenta_reactivada`; `app.cobro.aplicar` devuelve 1
  · **Respuesta:** issue.md §Respuestas RF-18 · P2
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C3 · un pago que no calza se registra y no activa nada»
- **C4** · Dado el caso C3 (a) · Cuando se aplica `P("sus-ext-9", "49000", "pago-9")` y después, otra vez, el mismo
  evento · Entonces `enviar` del `Correo` se llamó exactamente una vez, con `para: "op1@ejemplo.test"`, `asunto: "Pago sin
  plan asociado"` y un `texto` que empieza con «Empresa Prueba pagó $49.000 y el pago no corresponde a ningún plan pedido.
  Revísalo en la consola: https://app.ejemplo.test/plataforma» y termina en «.»; los avisos de A con `evento:
  "operador_pago_sin_plan"` son exactamente uno, con `canal: "correo"`, `operadorId` = el de op1, sin `uid`, y su
  `JSON.stringify` no contiene `op1@ejemplo.test`; ningún aviso de ese evento tiene `canal: "app"`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C4 · el pago sin plan avisa a los operadores activos»
- **C5** · Dado el núcleo construido · Cuando se leen `catalogoAvisos.operador_pago_sin_plan` y `textoAviso(
  "operador_pago_sin_plan", { empresa: "Empresa Prueba", monto: "$49.000", enlace: "https://app.prueba.test/x" })`, y el
  admin de A hace `GET /api/notifications/preferences` · Entonces la entrada es igual (`toEqual`) a `{ destinatarios:
  "operadores", canales: ["correo"], apagable: false, asunto: "Pago sin plan asociado", cuerpo: "{empresa} pagó {monto} y el
  pago no corresponde a ningún plan pedido. Revísalo en la consola: {enlace}." }`; el texto armado es `{ asunto: "Pago sin
  plan asociado", cuerpo: "Empresa Prueba pagó $49.000 y el pago no corresponde a ningún plan pedido. Revísalo en la
  consola: https://app.prueba.test/x." }`; y la respuesta de preferencias no nombra `operador_pago_sin_plan`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C5 · el evento operador_pago_sin_plan en el catálogo»
- **C6** · Dado el caso C3 (a) en dos variantes: (i) `enviar` del `Correo` rechaza con `new Error("correo caído")`; (ii)
  op1 también inactivo · Cuando se aplica `P("sus-ext-9", "49000", "pago-9")` · Entonces en las dos `app.cobro.aplicar`
  resuelve con 1 y los cobros de A son exactamente uno; en (i) el aviso `operador_pago_sin_plan` de op1 existe con
  `estado: "pendiente"`; en (ii) no hay avisos `operador_pago_sin_plan` y `enviar` no se llamó
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C6 · sin correo o sin operadores el pago igual se registra»
- **C7** · Dado «A pidió dos» con el intento de `sus-ext-1` cambiado a `monto: "49000.0"` · Cuando se aplica
  `P("sus-ext-1", "49000", "pago-1")` · Entonces la suscripción queda `activa` con `planId: "inicial"` (se compara con
  `equalDecimals`, no como texto)
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C7 · el monto se compara con equalDecimals»
- **C8** · Dado A `activa` con `planId: "inicial"`, `suscripcionExterna: "sus-ext-1"`, sin `planProximo` e
  `intentosCobro` = `[{ ...I("sus-ext-1", "inicial", "49000"), pagado: true }]` y, en otro caso, lo mismo con A `suspendida`
  y `suspendidaPor: "impago"` · Cuando se aplica `P("sus-ext-1", "49000", "pago-3")` · Entonces en los dos la suscripción
  queda `activa`, `planId: "inicial"`, `periodoInicio: "2026-12-21T15:00:00.000Z"` y `periodoFin:
  "2027-01-21T15:00:00.000Z"`, con `intentosCobro` igual al de antes; en el segundo, los avisos de A tienen además 2
  `cuenta_reactivada` del admin; en ninguno hay aviso `operador_pago_sin_plan`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C8 · la renovación de la suscripción pagada mantiene el plan»
- **C9** · Dado A como en el primer caso de C8 pero con `planProximo: "profesional"`, en tres casos aparte · Cuando se
  aplica `P("sus-ext-1", "99000", "pago-4")`, `P("sus-ext-1", "49000", "pago-5")` y `P("sus-ext-1", "12345", "pago-6")` ·
  Entonces en el primero queda `planId: "profesional"` sin `planProximo`; en el segundo y el tercero queda `planId:
  "inicial"` con `planProximo: "profesional"`; en los tres, `activa` con `periodoInicio: "2026-12-21T15:00:00.000Z"` y sin
  aviso `operador_pago_sin_plan`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C9 · el cambio de plan rige cuando se cobra su precio»
- **C10** · Dado A en `prueba` con `planId: "profesional"`, `planProximo: "inicial"` y sin `intentosCobro` · Cuando se
  aplica un `pago_confirmado` sin `suscripcionExterna` (`idExterno: "pago-11"`, `monto: "49000"`), una vez con `"ensayo"`
  y, en otra A igual, con `"manual"` · Entonces en los dos queda `activa` con `planId: "inicial"` y sin `planProximo`, y
  no hay aviso `operador_pago_sin_plan`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C10 · un evento sin suscripción externa sigue como antes»
- **C11** · Dado el «ensayo bueno» de `capabase_core/test/cobro-contrato.test.ts` con un solo defecto por variante ·
  Cuando se corre el caso indicado de `casosContrato` · Entonces su `correr()` rechaza: (i) `iniciar` responde `redirigir`
  sin `idExterno` → «contratar redirige»; (ii) la notificación válida devuelve el `pago_confirmado` sin
  `suscripcionExterna` → «notificación válida se confirma consultando y se aplica una vez»; (iii) lo devuelve con
  `suscripcionExterna: "otra"` → el mismo caso; (iv) `sincronizar` devuelve el pago perdido sin `suscripcionExterna` →
  «sincronizar recupera un pago perdido»; y sin el defecto, cada uno de esos casos resuelve
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C11 · la batería exige el id y la suscripción pagada»
- **C12** · Dado el arnés «ensayo bueno» y el de Mercado Pago completados con `idExterno` y `suscripcionExterna` ·
  Cuando corre `pnpm --filter @capabase/core exec vitest run cobro-contrato cobro-mercadopago` · Entonces sale con código 0
  y la salida lista, bajo «ensayo bueno» y bajo «mercadopago», los seis casos de hoy con sus nombres de siempre
  (`NOMBRES` de `cobro-contrato.test.ts:34-41`)
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C12 · la batería ampliada pasa con los dos arneses» y ese comando
- **C13** · Dado «A pidió dos» con el intento de `sus-ext-1` cambiado a `proveedor: "mercadopago"` · Cuando se aplica
  `P("sus-ext-1", "49000", "pago-12")` con `"ensayo"` · Entonces la suscripción es igual (`toEqual`) a la de antes y los
  avisos de A tienen exactamente un `operador_pago_sin_plan` (el intento de otro proveedor no calza)
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C13 · el intento de otro proveedor no calza»
- **C14** · Dado un motor con el simulado (espía en `procesarNotificacion`) y A en `prueba` · Cuando se hace `POST
  /api/cobro/ensayo/notificacion` con un cuerpo de 65 537 bytes y `content-length: 65537` puesto a mano en la petición ·
  Entonces responde 413 con `{"error":"La notificación es demasiado grande"}`; `procesarNotificacion` no se llamó;
  `eventos_cobro` sigue vacía · **Pedido:** `issue.md:28`
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C14 · un cuerpo mayor al tope responde 413»
- **C15** · Dado el motor de C14 y un cuerpo `ReadableStream` sin `content-length` (`duplex: "half"`) que entrega 13
  trozos de 16 384 bytes, uno por cada `pull`, y cuenta los `pull` · Cuando se hace el mismo `POST` · Entonces responde 413
  con `{"error":"La notificación es demasiado grande"}`, `procesarNotificacion` no se llamó y el contador de `pull` es 8
  o menos (de 13) · **Pedido:** `issue.md:28`
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C15 · sin content-length corta sin leer todo»
- **C16** · Dado el motor de C14 con `procesarNotificacion` que devuelve `[]` · Cuando se hace el `POST` con un cuerpo de
  exactamente 65 536 bytes con `content-length: 65536` y, aparte, con un `ReadableStream` sin `content-length` de 3 trozos
  de 16 384 bytes · Entonces los dos responden 200 y `procesarNotificacion` recibió en cada uno un `cuerpo` igual (largo y
  texto) al enviado
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C16 · hasta el tope el cuerpo llega entero»
- **C17** · Dado un motor con Mercado Pago (`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `CAPABASE_APP_URL` con valores
  inventados de prueba) y `globalThis.fetch` cambiado por un espía · Cuando se hace `POST
  /api/cobro/mercadopago/notificacion?data.id=PAGO-1&type=subscription_authorized_payment` con `x-signature:
  ts=1,v1=00` (inválida) y un cuerpo de 70 000 bytes, una vez con `content-length: 70000` y otra como `ReadableStream` sin
  él · Entonces las dos responden 413 (no 401) con `{"error":"La notificación es demasiado grande"}` y el espía de `fetch`
  no se llamó · **Pedido:** `issue.md:28`
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C17 · el tope va antes de la firma»
- **C18** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces los tres salen con código 0 (incluidas
  `avisos-catalogo.test.ts` y `avisos-textos.test.ts` con 18 eventos, `avisos-preferencias.test.ts` sin cambios,
  `cobro-proveedor.test.ts`, `cobro-manual.test.ts`, `cobro-morosidad.test.ts`, `cobro-cambios.test.ts` y
  `aislamiento.test.ts`)
  · **Verifica:** esos tres comandos y su código de salida

Regla D (botón en vuelo, gerundio) y mensajes de pantalla: no aplican, la tanda no trae pantallas (`issue.md:34`, «Solo
backend y scripts; ninguna pantalla»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** `aplicar` escribe en `cobros`, `suscripciones`, `eventos_cobro` y `avisos`; un error activa un plan
  que no se pagó o deja sin activar uno pagado, y un correo enviado a los operadores no se deshace. Las pruebas usan
  `MemoryStore`, `Correo` simulado y `fetch` simulado; nunca la base ni Mercado Pago reales. Un pago que no calza queda
  como cobro `pagado` sin plan y el operador lo sabe por el correo (C4).
- **Riesgo de migración:** una suscripción de Mercado Pago creada antes de este cambio no tiene intento ni
  `suscripcionExterna`: su cobro mensual no calzaría (C3 c), avisaría a los operadores y la cuenta no se renovaría. Hoy no
  pesa: SASS no tiene su primer cliente (ADR-048) y dev nunca lleva datos reales (skill `stack-app`). Ver P1.
- **Riesgo de seguridad:** la notificación es pública; el 413 por flujo evita leer en memoria un cuerpo sin tope antes de
  la firma (RO-110). Ninguna ruta nueva. El aviso a operadores guarda su id, nunca su correo (C4).
- **Riesgo de regresión:** cambia lo que activa un pago con `suscripcionExterna`; las pruebas viejas que lo cuentan van en
  §4 (RO-99). Un adaptador nuevo (RF-43, RF-44) tendrá que informar el id y la suscripción pagada: lo exige la batería.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/cobro/**` y
  `capabase_core/src/plataforma/**` (ADR-034, `factory.config.json` → `riesgo.reglas_proyecto`, skill `reglas-proyecto`
  §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · «Intento» = una entrada de `intentosCobro` (la anota RF-21 al contratar). Un intento que RF-21 anuló sigue
  contando: si igual llega su pago, se activa su plan, como pide el ejemplo de `issue.md:19` (pide el barato, después el
  caro, paga el primer enlace → plan barato). Fuente: `issue.md:19` y `01-spec-RF-21.md` §3 (el intento anulado no se borra
  «RF-18 lo necesita para el punto 1»).
- **S2** · «Comparar el monto pagado con el plan» (`issue.md:19`) = `equalDecimals` (RN-05) contra el `monto` del intento
  (el precio que se mandó a la pasarela). En una renovación de la suscripción ya pagada el plan es el suyo; solo cambia a
  `planProximo` cuando se cobra el precio de ese plan (RF-24: el cambio rige desde el próximo período, cuando la pasarela
  cobra el precio nuevo). Una renovación con otro monto (p. ej. tras editar el precio en el catálogo) no deja la cuenta
  sin renovar. Fuente: Spec RF-24 y `suscripciones.ts:140-143`.
- **S3** · Un `pago_confirmado` sin `suscripcionExterna` sigue como hoy: así llegan los del operador (`manual`, RF-20) y
  los de las pruebas viejas del simulado (RO-99). Todo adaptador de pasarela la informa: lo exige la batería (C11).
- **S4** · `{monto}` del aviso nuevo se escribe como en `pago_recibido` («$» y separador de miles, `aplicar.ts:87-93`) y
  `{enlace}` es la consola como en `operador_pago_manual` (`contratar.ts:52`); la Respuesta RF-18 · P1 fija el texto, no el
  formato de sus variables.
- **S5** · El texto del 413 es el que el núcleo ya tiene para este caso (`handler.ts:185`); solo cambia el código, que
  `issue.md:28` fija en 413. Coincide con `01-spec-RF-21.md` S5.
- **S6** · Los nombres de campo (`intentosCobro`, `IntentoCobro.idExterno`, `pagado`, `anulado`, `InicioCobro.idExterno`,
  `pago_confirmado.suscripcionExterna`, `Suscripcion.suscripcionExterna`) son los de `01-spec-RF-21.md` §3, el contrato del
  bloque 2. Si la spec rehecha de RF-21 fija otros, el constructor usa los suyos en todo el bloque y lo informa.

## 7. Preguntas abiertas
- P1 · ¿Hay en producción alguna suscripción de Mercado Pago creada antes de este cambio (sin intento guardado)? Si la
  hay, su cobro mensual no calzaría y la cuenta no se renovaría; habría que sembrar su intento a mano antes de desplegar ·
  **Bloquea:** no (ADR-048: sin primer cliente) · **Se resuelve con:** `smorales-ia`, mirando el panel de Mercado Pago.

## 8. Fuera de la Spec
- El evento `operador_pago_sin_plan` y su texto no están en la tabla de RF-30 (Spec §1.7): salen de la Respuesta RF-18 ·
  P1, que deja la fila de la Spec para una sesión aparte. Esta tanda no toca `docs/_md/`.
- El intento de cobro (`intentosCobro`, `pagado`, `anulado`) y `suscripcionExterna` no están en la Spec (RF-18, RF-21,
  RF-24): salen de `issue.md:19-21`.
- Mostrar en la consola una lista propia de los pagos sin plan: ni el issue ni la Spec lo piden.

---

<!-- 01-spec-RF-21.md -->
# Spec · tarea 63 · RF-21 · Mercado Pago: el intento de cobro, la suscripción pagada y anular lo anterior al volver a contratar

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Tanda:** bloque 2 «aplicar pagos, contratar y tope de notificación» (RF-18, RF-21), sobre el bloque base 1 (RF-28).
  Esta spec cubre la parte de RF-21. Se compone con `01-spec-RF-18.md` en el `01-spec.md` del bloque.
- **Reescrita con las «Respuestas» del issue** (`issue.md:36-54`, DF-047). Cambian esta spec RF-21 · P1 (`issue.md:44`) y
  RF-18 · P3 (`issue.md:43`). INT-1 · P1 (`issue.md:54`) es de la spec de integración. Esta versión también toma en su SÍ lo
  que la `01-spec-RF-18.md` rehecha le deja (§3 NO, primera línea, `→ #63 RF-21`). La versión anterior se lo devolvía a
  RF-18, y `01-spec-INT-1.md` §6 marcó ese cruce: ninguna de las dos specs lo tenía en su SÍ.

## 1. Objetivo
Cuando un admin contrata con Mercado Pago, la suscripción creada queda anotada como **intento** de la empresa, con su id,
plan, monto y proveedor. Los pagos de Mercado Pago informan a qué suscripción pertenecen, y con eso RF-18 activa el plan
pagado. Al volver a contratar en `prueba` o `suspendida`, antes de crear otra suscripción se anulan los intentos sin pagar
y, si la cuenta está `suspendida (impago)`, también la suscripción pagada. Así nadie queda con dos cobros vivos. Si una
anulación falla, no se crea la nueva y el admin recibe un 502 del proveedor de cobro. La notificación pública rechaza con
413 un cuerpo mayor al tope, antes de la firma.

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-21** (mapa: línea 86, sin ⚠):
  - `POST account/subscribe { planId }` crea la suscripción con `POST /preapproval` y responde `{ tipo: "redirigir", url }`;
  - la vuelta y las notificaciones consultan `GET /preapproval/{id}` o el cobro autorizado;
  - las llamadas van a `MP_API_URL` con `Authorization: Bearer`;
  - la notificación sin firma válida da «401 sin efectos»;
  - lo que se confirma en el entorno de prueba queda «en una sola tabla del adaptador»;
  - «pasa la batería de contrato de RF-18».
- Spec §1.6, otras RF:
  - **RF-18** (línea 83): los eventos (`pago_confirmado`, `pago_rechazado`, `suscripcion_cancelada`) se aplican en un solo lugar.
  - **RF-20** (línea 85): contratar deja el plan pedido.
  - **RF-23** (línea 88): `suspendida (impago)`, y «el admin debe volver a contratar».
  - **RF-24** (línea 89): para terminar una suscripción de Mercado Pago se envía `status: "canceled"`.
- Pedido (issue #63, cuerpo literal):
  - punto 1: «Quien pide el plan barato, después el caro, y paga el primer enlace no puede recibir el caro» (`issue.md:19`);
  - punto 2: «volver a contratar en prueba o suspendida (`cobro/contratar.ts`) deja anulada la suscripción anterior sin
    pagar antes de crear otra» (`issue.md:20`);
  - punto 3: las acciones van sobre «la suscripción pagada (su id externo guardado)» (`issue.md:21`);
  - topes: «rechaza con 413 un cuerpo mayor al tope sin leerlo entero, también la notificación pública de cobro antes de
    validar la firma» (`issue.md:28`);
  - notas: «pruebas con `fetch` simulado», la tabla `POR_CONFIRMAR_MP`, «Sin dependencias nuevas. Solo backend y scripts;
    ninguna pantalla» (`issue.md:34`).

  Sin adjuntos.
- **Respuestas** (`issue.md` §Respuestas):
  - RF-21 · P1 (`issue.md:44`): «Al volver a contratar desde `suspendida (impago)` también se anula la suscripción anterior
    pagada, antes de crear la nueva. Si esa anulación falla, no se crea la nueva: 502 con el mensaje de proveedor que ya
    existe». Ese mensaje es `PROVEEDOR_CAIDO` (`capabase_core/src/cobro/morosidad.ts:44`). Es el único 502 de proveedor de
    cobro del núcleo: Grep `HttpError\(5` en `capabase_core/src` da `morosidad.ts:134` y `plataforma/operadores.ts:308`, y
    este último es de correo.
  - RF-18 · P3 (`issue.md:43`): el punto 2 «lo toma la spec de RF-21 en su SÍ, con los intentos de S1, y lo comprueba INT-1».
- **Contrato de nombres del bloque 2.** `01-spec-RF-18.md` S6 manda usar en todo el bloque los nombres de esta spec, y
  `01-spec-INT-1.md` C16 los mide con grep:
  - `Suscripcion.intentos?: IntentoCobro[]`, con `IntentoCobro = { suscripcionExterna, planId, monto, proveedor, creado,
    anulado?, pagado? }`;
  - `Suscripcion.suscripcionExterna?` (la suscripción pagada);
  - `InicioCobro` de `redirigir` con `idExterno?`;
  - `pago_confirmado.suscripcionExterna?`.

  RF-18 escribe `intentosCobro`, `IntentoCobro.idExterno`, `pagado` y `Suscripcion.suscripcionExterna` (su §3 y sus
  criterios). En el código, `intentosCobro` pasa a `intentos` e `IntentoCobro.idExterno` pasa a `suscripcionExterna`.
  `pagado` y `Suscripcion.suscripcionExterna` quedan iguales.
- Otras fuentes:
  - RO-110 (`docs/brain/reglas/capa-servidor.md`): todo cuerpo de internet se acota antes de leerlo.
  - RO-99 (`docs/brain/reglas/tests.md`): las pruebas viejas que cambian se listan.
  - RO-86: datos inventados.
  - ADR-034: `cobro`, `plataforma` y `api` son de riesgo alto.
  - ADR-002: el cambio va al núcleo.
- Skills de proyecto:
  - `reglas-proyecto`: las pruebas del núcleo van en `capabase_core/test/`. Eso **gana** sobre las pruebas co-ubicadas de
    `spec-factory` (se reporta). Los mensajes son literales del núcleo.
  - `stack-app` §Sentry: un error de Mercado Pago dice solo el status, nunca el token ni el cuerpo.
- Código medido el 22-12-2026 (FA-48). Las premisas de los puntos 1 y 2 son ciertas:
  - `contratar` (`cobro/contratar.ts:46-48`) llama `proveedor.iniciar` y `fijarPlanProximo` sin anotar nada ni mirar
    suscripciones anteriores, y devuelve tal cual lo que da `iniciar` (`:57`).
  - `InicioCobro` (`cobro/proveedor.ts:15`) no trae id, y `pago_confirmado` (`:29`) no trae suscripción.
  - `ProveedorCobro` (`:33-54`) no tiene un miembro para anular.
  - En el adaptador, `iniciar` (`cobro/mercadopago.ts:196-211`) descarta el `id` de la respuesta de `POST /preapproval`, y
    `eventosDeCobro` (`:147-163`) no pone la suscripción de la cuota en el `pago_confirmado`. Ya existe `suscripcion(id)`
    (`:131`, `GET /preapproval/{id}`), y `POR_CONFIRMAR_MP.estadoSuscripcionCancelada` (`:61`) vale `"cancelled"`.
  - `Suscripcion` (`capabase_core/src/types.ts:596-616`) no tiene ni `intentos` ni `suscripcionExterna`. Grep
    `intentosCobro|^\s+intentos\?:|^\s+suscripcionExterna\?:` en `capabase_core/src` da 0.
  - Contratar es posible en `prueba` y en `suspendida` con cualquier motivo: solo rechaza `activa` y `pago_pendiente`
    (`contratar.ts:41`).
  - El motor ya pasa la clase `Suscripciones` entera a `contratar` (`engine/capabase.ts:474`), así que el motor no cambia.
  - El handler convierte un `HttpError` en `{ error, code }` con su status (`api/handler.ts:482`). Otro error da 500 «Algo
    no salió bien. Inténtalo de nuevo en unos segundos.» (`:484`).
  - El tope de la notificación (`handler.ts:75`, `:185`) responde **400** «La notificación es demasiado grande», y solo si
    viene `content-length`.
  - Pruebas viejas que fijan la forma de hoy:
    - `capabase_core/test/cobro-mercadopago.test.ts:293` («C1», `iniciar` igual a `{ tipo, url }`);
    - `:572` («C20b», el `pago_confirmado` de `sincronizar` sin suscripción).
- Specs hermanas leídas (todas rehechas con las Respuestas):
  - `01-spec-RF-18.md`. Su §3 NO, primera línea, deja a esta spec: anotar el intento al contratar, que `iniciar` devuelva
    `idExterno`, que Mercado Pago ponga `suscripcionExterna` en sus `pago_confirmado`, declarar los tipos en `types.ts` y
    `proveedor.ts`, y anular. Su SÍ marca `pagado` y guarda `Suscripcion.suscripcionExterna` al aplicar el pago. También
    tiene el 413 de la notificación (C14–C17).
  - `01-spec-RF-23.md` §3: una `suscripcion_cancelada` con la cuenta `suspendida`, o de un intento abandonado, «solo queda
    registrada». Su §6 (2) avisa que anular una pagada ya cancelada puede fallar; aquí se resuelve con el `GET` previo (C4).
  - `01-spec-RF-24.md`: cambiar, cancelar y reanudar van sobre `suscripcionExterna`.
  - `01-spec-INT-1.md`: C1, C5–C8 y C12 recorren lo de aquí; C16 fija los nombres.
  - Grep `→ #63` en `.fabrica/tareas/` (solo hay líneas de esta tanda). Lo que otras specs dejan a esta, y está en el SÍ:
    - `01-spec-RF-18.md:101`: intento, ids y anular;
    - `01-spec-RF-23.md:121` y `01-spec-RF-24.md:89`: anular;
    - `01-spec-RF-28.md:82`: el 413 de la notificación antes de la firma;
    - `01-spec-RF-28.md:86`: el doble cobro.

## 3. Alcance
**SÍ**
- **Tipos** (`types.ts`, `cobro/proveedor.ts`):
  - `IntentoCobro = { suscripcionExterna: string; planId: string; monto: string; proveedor: string; creado: string;
    anulado?: true; pagado?: true }`, declarado en `types.ts`. `suscripcionExterna` es obligatorio en el intento.
  - `Suscripcion.intentos?: IntentoCobro[]` y `Suscripcion.suscripcionExterna?: string`.
  - En `proveedor.ts`, `InicioCobro` de `redirigir` gana `idExterno?: string`, y el `pago_confirmado` de `EventoCobro` gana
    `suscripcionExterna?: string`. Los dos son opcionales: `manual` y los dobles de prueba viejos no los traen (RO-99).
  - `ProveedorCobro` gana el miembro opcional `anular?(suscripcionExterna: string): Promise<void>`. `manual` no lo tiene.
- **Adaptador de Mercado Pago** (`cobro/mercadopago.ts`):
  - `iniciar` devuelve además `idExterno` = el `id` (texto no vacío) de la respuesta de `POST /preapproval`. Sin ese `id`,
    rechaza con un `Error`, como hoy cuando falta el enlace.
  - Cada `pago_confirmado` lleva `suscripcionExterna`:
    - en la notificación, = el `preapproval_id` de la cuota (`POR_CONFIRMAR_MP.campoCobro.suscripcion`);
    - en `sincronizar`, = el id de la suscripción cuyas cuotas se leen.
  - `anular(id)`:
    - hace `GET /preapproval/{id}`;
    - si su `status` es `POR_CONFIRMAR_MP.estadoSuscripcionCancelada`, termina sin `PUT`;
    - si no, hace `PUT /preapproval/{id}` con `{ "status": POR_CONFIRMAR_MP.estadoAnulacion }`. Es una entrada nueva de la
      tabla, con valor `"canceled"` (Spec RF-24; queda por confirmar en el entorno de prueba, `issue.md:34`).

    Usa el mismo `llamar` de hoy (token, corte a 10 s). Un status no 2xx, un error de red o un corte rechaza con un `Error`
    que dice solo el status o el corte.
- **Anotar el intento** (`cobro/contratar.ts`, `plataforma/suscripciones.ts`): después de que `iniciar` responde
  `redirigir` con `idExterno` no vacío, la suscripción suma a `intentos` el elemento `{ suscripcionExterna: idExterno,
  planId: plan.id, monto: plan.precioMensual, proveedor: proveedor.id, creado: <instante ISO de ahora> }`. Se escribe
  dentro de un `update` de `suscripciones.ts`, como los demás métodos. `planProximo` queda como hoy. La respuesta HTTP no
  cambia: sigue siendo `{ tipo: "redirigir", url }`, sin `idExterno` (`issue.md:19`, Respuesta RF-18 · P3).
- **Anular al volver a contratar** (`cobro/contratar.ts`). Pasa con un proveedor que tiene `anular`, después de todas las
  comprobaciones de hoy (rol, correo, plan, datos de facturación, 409 «plan ya contratado», miembros) y antes de `iniciar`.
  Se anula:
  - **cada intento sin pagar** de ese proveedor: un elemento de `intentos` con `proveedor` igual al id del proveedor, sin
    `anulado`, sin `pagado`, y cuya `suscripcionExterna` no es la `Suscripcion.suscripcionExterna` (`issue.md:20`);
  - **la suscripción pagada**, solo si se cumplen todas estas condiciones:
    - la cuenta está `suspendida` con `suspendidaPor: "impago"`;
    - tiene `suscripcionExterna`;
    - su `proveedor` es el de esta contratación;
    - su intento, si lo hay, no tiene `anulado`.

    Se anula aunque no tenga intento anotado (una pagada antes de este cambio).
    · **Respuesta:** issue.md §Respuestas RF-21 · P1
- **Marcar lo anulado:** cada intento anulado queda con `anulado: true` en `intentos`, dentro de un `update` de
  `suscripciones.ts`. No se borra: RF-18 S1 lo sigue usando si llega su pago. Anular no cambia
  `Suscripcion.suscripcionExterna`, `estado`, `suspendidaPor`, `morosaDesde`, `planId`, `planProximo` ni `periodoFin`.
- **Si una anulación falla**, `POST account/subscribe` responde **502** con `{"error":"No pudimos consultar al proveedor de
  cobro. Vuelve a intentar en unos minutos."}` (`PROVEEDOR_CAIDO`, importado sin cambiarlo) y no crea la nueva:
  - no hay `POST /preapproval`, ni intento nuevo, ni cambio de `planProximo`;
  - los intentos anulados con éxito antes del fallo quedan con `anulado: true`;
  - el `Error` va a `console.error` sin el token.

  · **Respuesta:** issue.md §Respuestas RF-21 · P1 (S1 extiende el mismo 502 al fallo de un intento sin pagar)
- **Sin nada que anular**, `contratar` hace lo de hoy, más el intento anotado. El adaptador sigue pasando la batería de
  contrato, que RF-18 amplía, y las pruebas viejas de RF-21 de #22. Las dos de §2 se ajustan a la forma nueva (RO-99).
- **Tope de la notificación:** `POST cobro/mercadopago/notificacion` con un cuerpo de más de `TOPE_NOTIFICACION` (65 536
  bytes, `handler.ts:75`) responde **413** `{"error":"La notificación es demasiado grande"}`.
  - Vale con o sin `content-length`.
  - Va antes de validar la firma: no llama a `fetch` ni escribe en `eventos_cobro`.

  Es lo que `01-spec-RF-28.md:82` deja a esta spec, y el mismo cambio de `handler.ts` que tiene `01-spec-RF-18.md` §3 SÍ.
  Se construye una sola vez para el bloque (`issue.md:28`, RO-110).

**NO**
- Usar el intento al aplicar un pago: el plan que se activa, la marca `pagado`, guardar `Suscripcion.suscripcionExterna`,
  el pago que no calza, el aviso `operador_pago_sin_plan` y ampliar la batería de contrato (→ #63 RF-18 · Spec §1.6 RF-18 ·
  `01-spec-RF-18.md` §3 SÍ, C1–C13).
- El 413 de las demás rutas que reciben archivos o avisos (→ #63 RF-22 · Spec §1.6 · `01-spec-RF-22.md` §3 SÍ).
- Cambiar, cancelar y reanudar sobre `suscripcionExterna` (→ #63 RF-24 · Spec §1.6 RF-24 · `01-spec-RF-24.md` §3 SÍ).
- Aplicar o ignorar la `suscripcion_cancelada` que Mercado Pago informe de lo anulado aquí (→ #63 RF-23 · Spec §1.6 RF-23 ·
  `01-spec-RF-23.md` §3 SÍ, «solo queda registrado»).
- Anular la suscripción pagada fuera de `suspendida (impago)`: en `prueba`, ni en `suspendida` por `fin_prueba`,
  `cancelacion` u `operador`. La Respuesta solo nombra impago.
- Anular un intento con `pagado: true` que ya no es la suscripción pagada, cuando el plan pedido va por `manual` (plan sin
  precio), o los intentos de otro proveedor (S2, S3, P1).
- Cambiar `PROVEEDOR_CAIDO` o `cobro/morosidad.ts`. Tampoco se tocan `cobro/aplicar.ts`, `cobro/cambios.ts`,
  `cobro/contrato.test-kit.ts`, `engine/capabase.ts`, `api/rutas.ts` ni el SDK.
- Cambiar el texto del 413 o del 401 de firma, pantallas, textos o catálogo de avisos.
- Agregar dependencias o una colección nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `IntentoCobro`; `Suscripcion.intentos?` y `Suscripcion.suscripcionExterna?` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | `idExterno?` en `redirigir`; `suscripcionExterna?` en `pago_confirmado`; miembro opcional `anular?` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `iniciar` con `idExterno`; `suscripcionExterna` en los `pago_confirmado`; `anular`; `estadoAnulacion: "canceled"` en `POR_CONFIRMAR_MP` |
| `capabase_core/src/cobro/contratar.ts` | modificar | anular antes de `iniciar`; 502 `PROVEEDOR_CAIDO` si falla; anotar el intento; responder sin `idExterno` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | sumar el intento y marcar `anulado: true`, cada uno dentro de un `update` |
| `capabase_core/src/api/handler.ts` | modificar | 413 de la notificación con y sin `content-length`, antes de `procesarNotificacion` (el mismo cambio de RF-18) |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | pruebas de C1–C14; ajustar las viejas de las líneas 293 y 572 (RO-99) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`). Eso gana sobre las pruebas co-ubicadas de
`spec-factory` y se reporta.

C15 se mide con `capabase_core/test/cobro-notificacion-tope.test.ts`, que crea RF-18 en este bloque (fila de su §4).
`contratar.ts` importa `PROVEEDOR_CAIDO` de `cobro/morosidad.ts` sin cambiarlo. Si el constructor necesita tocar
`engine/capabase.ts`, lo avisa antes (FA-128): el bloque 1 ya lo cambia por RF-28.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Se usan los ayudantes que ya tiene `capabase_core/test/cobro-mercadopago.test.ts` (líneas 67-269), con
valores inventados (RO-86):
- **Motor MP y A:** `mundo()` es el motor con Mercado Pago. La empresa A «Empresa Prueba» tiene a Ana como admin
  (`admin@prueba.test`, correo confirmado, perfil de facturación) y su suscripción en `planId: "inicial"`. Los planes son
  `inicial` (19900), `profesional` (29900) y `empresa` (sin precio).
- **Ayudantes:**
  - `simular()` es el doble de `fetch`, con base `https://mp.ejemplo.test` («MP»). Lo que no está en sus rutas responde 404.
  - También se usan `adaptador()`, `firmar()`, `subscribe()`, `subDe()` y `silenciar()`.
  - El reloj está en `2026-12-05T15:00:00.000Z` («T»).
- **Intento X de P** = `{ suscripcionExterna: X, planId: P, monto: <precio de P>, proveedor: "mercadopago", creado:
  "2026-12-01T12:00:00.000Z" }`. Se escribe directo en `intentos` de la suscripción de A antes de medir.
- **Respuestas simuladas de Mercado Pago:**
  - «X pendiente» / «X autorizada» / «X cancelada»: `GET MP/preapproval/X` responde 200
    `{ id: X, status: "pending" | "authorized" | "cancelled", external_reference: <A> }`.
  - «PUT X ok»: `PUT MP/preapproval/X` responde 200 `{}`.
  - «POST nuevo Y»: `POST MP/preapproval` responde 201 `{ id: Y, init_point: "https://mp.ejemplo.test/pagar/Y" }`.
- **Nombres de prueba:** cada uno empieza con «#63 RF-21 · Cn ·», para no chocar con los C1..C27 de #22.

*Intento y suscripción pagada*
- **C1** · Dado `adaptador()` con «POST nuevo pre-1» y, en otro caso, con `POST MP/preapproval` que responde 201
  `{ init_point: "https://mp.ejemplo.test/pagar/pre-1" }` (sin `id`) · Cuando se llama `iniciar(ORG, PROFESIONAL)` ·
  Entonces:
  - en el primero devuelve un valor igual (`toEqual`) a `{ tipo: "redirigir", url: "https://mp.ejemplo.test/pagar/pre-1",
    idExterno: "pre-1" }`;
  - en el segundo rechaza con un `Error` cuyo mensaje no contiene `token-falso-de-prueba`.

  Además, la prueba vieja «C1 · contratar crea la suscripción con pago pendiente» (línea 293) espera ese mismo valor con
  `idExterno: "pre-1"` y no cambia nada más (RO-99).
  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C1 · iniciar informa el id de la suscripción creada»
- **C2** · Dado `adaptador()`, en dos casos:
  - (a) una notificación de la cuota `PAGO-1` (`type=subscription_authorized_payment`) con firma válida de `firmar()`.
    Su consulta (`POR_CONFIRMAR_MP.consultaCobro`) responde la cuota con `payment.status: "approved"` y
    `preapproval_id: "pre-7"`, y está «pre-7 autorizada» con `external_reference: "org_prueba"`;
  - (b) `sincronizar(SUS)` con la búsqueda de suscripciones que devuelve `pre-1` y una cuota aprobada `6114264375` de 19900.

  Cuando se llama `procesarNotificacion` en (a) y `sincronizar` en (b) · Entonces:
  - (a) devuelve un solo `pago_confirmado`, con `orgId: "org_prueba"`, `idExterno: "PAGO-1"` y `suscripcionExterna: "pre-7"`;
  - (b) devuelve, igual (`toEqual`), `[{ tipo: "pago_confirmado", orgId: "org_prueba", idExterno: "6114264375", monto:
    "19900", moneda: "CLP", fecha: "2026-12-08", periodo: "2026-12", suscripcionExterna: "pre-1" }]`. Esa es la prueba vieja
    de la línea 572, que suma `suscripcionExterna: "pre-1"` (RO-99).

  · **Pedido:** `issue.md:19` y `issue.md:21`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C2 · el pago confirmado dice de qué suscripción es»
- **C3** · Dado el Motor MP con A en `prueba` sin `intentos` y «POST nuevo pre-B» · Cuando Ana hace
  `POST /api/account/subscribe { "planId": "profesional" }` · Entonces:
  - responde 200 con cuerpo igual (`toEqual`) a `{ "tipo": "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-B" }`
    (sin `idExterno`);
  - la única llamada a `fetch` es `POST MP/preapproval`;
  - `intentos` tiene exactamente un elemento, igual a `{ suscripcionExterna: "pre-B", planId: "profesional", monto: "29900",
    proveedor: "mercadopago", creado: "2026-12-05T15:00:00.000Z" }`;
  - la suscripción tiene `planProximo: "profesional"` y no tiene `suscripcionExterna`.

  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C3 · contratar anota el intento y responde sin su id»

*Anular*
- **C4** · Dado `adaptador()` en dos casos: con «pre-A pendiente» y «PUT pre-A ok», y con «pre-A cancelada» · Cuando se
  llama `anular("pre-A")` · Entonces:
  - en los dos casos la promesa se cumple;
  - en el primero, las llamadas a `fetch` son exactamente `GET MP/preapproval/pre-A` y `PUT MP/preapproval/pre-A` con
    cuerpo `{ "status": "canceled" }`, las dos con `Authorization: Bearer token-falso-de-prueba`;
  - en el segundo, la única llamada es el `GET`;
  - `POR_CONFIRMAR_MP.estadoAnulacion` vale `"canceled"`;
  - `cobroManual().anular` es `undefined`.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C4 · anular cancela la pendiente y no toca la ya cancelada»
- **C5** · Dado `adaptador()` con «pre-A pendiente», en tres casos:
  - `PUT MP/preapproval/pre-A` responde 500;
  - ese `PUT` rechaza con `new DOMException("corte", "TimeoutError")`;
  - `GET MP/preapproval/pre-A` responde 404.

  Cuando se llama `anular("pre-A")` · Entonces en los tres rechaza con un `Error` cuyo mensaje no contiene
  `token-falso-de-prueba` ni `secreto-falso-de-prueba`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C5 · anular falla sin mostrar secretos»
- **C6** · Dado el Motor MP con A en `prueba`, el intento `pre-A` de `inicial`, «pre-A pendiente», «PUT pre-A ok» y «POST
  nuevo pre-B» · Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces:
  - responde 200 con cuerpo igual (`toEqual`) a `{ "tipo": "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-B" }`;
  - las llamadas a `fetch` son, en este orden, `GET MP/preapproval/pre-A`, `PUT MP/preapproval/pre-A` con
    `{ "status": "canceled" }` y `POST MP/preapproval`;
  - `intentos` tiene exactamente 2 elementos: `pre-A` con `anulado: true` y `pre-B` sin `anulado`.

  · **Pedido:** `issue.md:20`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C6 · volver a contratar en prueba anula el intento sin pagar»
- **C7** · Dado C6, pero con A en `suspendida` y `suspendidaPor: "fin_prueba"` · Cuando Ana hace el mismo `subscribe` ·
  Entonces responde 200, y el `PUT MP/preapproval/pre-A` con `{ "status": "canceled" }` va antes del `POST MP/preapproval`
  · **Pedido:** `issue.md:20`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C7 · volver a contratar en suspendida anula el intento sin pagar»
- **C8** · Dado el Motor MP con A en `suspendida`, con:
  - `suspendidaPor: "impago"`, `morosaDesde: "2026-11-20T12:00:00.000Z"`, `proveedor: "mercadopago"` y
    `suscripcionExterna: "pre-P"`;
  - los intentos `pre-P` de `inicial` con `pagado: true` (la pagada) y `pre-A` de `profesional`;
  - Mercado Pago responde «pre-P autorizada», «pre-A pendiente», «PUT pre-P ok», «PUT pre-A ok» y «POST nuevo pre-B».

  Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces:
  - responde 200 con `{ "tipo": "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-B" }`;
  - hay exactamente 2 `PUT`, `PUT MP/preapproval/pre-P` y `PUT MP/preapproval/pre-A`, los dos con
    `{ "status": "canceled" }`, y la última llamada es el único `POST MP/preapproval`;
  - en `intentos`, `pre-P` tiene `anulado: true` y `pagado: true`, `pre-A` tiene `anulado: true`, y `pre-B` no tiene
    `anulado`;
  - la suscripción sigue `suspendida`, con `suspendidaPor: "impago"`, `morosaDesde: "2026-11-20T12:00:00.000Z"` y
    `suscripcionExterna: "pre-P"`.

  · **Respuesta:** issue.md §Respuestas RF-21 · P1
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C8 · desde impago se anula también la suscripción pagada»
- **C9** · Dado el Motor MP con A en `suspendida` con `suspendidaPor: "impago"`, `proveedor: "mercadopago"`,
  `suscripcionExterna: "pre-P"` y **sin** `intentos` (pagada antes de este cambio). Mercado Pago responde «pre-P
  autorizada», «PUT pre-P ok» y «POST nuevo pre-B» · Cuando Ana hace el mismo `subscribe` · Entonces:
  - responde 200;
  - las llamadas a `fetch` son, en este orden, `GET MP/preapproval/pre-P`, `PUT MP/preapproval/pre-P` con
    `{ "status": "canceled" }` y `POST MP/preapproval`;
  - `intentos` tiene un solo elemento, el de `pre-B`.

  · **Respuesta:** issue.md §Respuestas RF-21 · P1
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C9 · la pagada sin intento anotado también se anula»
- **C10** · Dado C9, en dos casos: `PUT MP/preapproval/pre-P` responde 500, y ese `PUT` rechaza con
  `new DOMException("corte", "TimeoutError")`. Hay `silenciar()` activo y una copia de la suscripción de A tomada antes ·
  Cuando Ana hace el mismo `subscribe` · Entonces, en los dos casos:
  - responde 502 con cuerpo igual (`toEqual`) a
    `{ "error": "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos." }`;
  - no hay ninguna llamada `POST MP/preapproval`;
  - la suscripción de A es igual (`toEqual`) a la copia;
  - ningún argumento de `console.error` contiene `token-falso-de-prueba`.

  · **Respuesta:** issue.md §Respuestas RF-21 · P1
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C10 · si no se puede anular la pagada, 502 y no se crea otra»
- **C11** · Dado el Motor MP con A en `prueba` y:
  - los intentos `pre-A` de `inicial` y `pre-C` de `profesional`;
  - «pre-A pendiente», «pre-C pendiente» y «PUT pre-A ok»;
  - `PUT MP/preapproval/pre-C` que responde 500.

  Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces:
  - responde 502 con `{ "error": "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos." }`;
  - no hay ninguna llamada `POST MP/preapproval`;
  - `intentos` tiene exactamente 2 elementos: `pre-A` con `anulado: true` y `pre-C` sin `anulado`;
  - la suscripción no tiene `planProximo`, igual que antes.

  · **Respuesta:** issue.md §Respuestas RF-21 · P1 (extendida por S1)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C11 · si falla anular un intento sin pagar, 502 y lo ya anulado queda marcado»
- **C12** · Dado C6, pero con «pre-A cancelada» · Cuando Ana hace el mismo `subscribe` · Entonces:
  - responde 200;
  - no hay ninguna llamada `PUT`;
  - las llamadas son `GET MP/preapproval/pre-A` y `POST MP/preapproval`;
  - `pre-A` queda con `anulado: true`.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C12 · una suscripción ya cancelada se marca sin PUT»
- **C13** · Dado el Motor MP con «POST nuevo pre-B», en cuatro casos aparte:
  - (a) A en `prueba`, con el intento `pre-A` de `inicial` ya `anulado: true`;
  - (b) A en `suspendida`, con `suspendidaPor: "cancelacion"`, `proveedor: "mercadopago"`, `suscripcionExterna: "pre-P"`
    y el intento `pre-P` de `inicial` con `pagado: true`;
  - (c) A en `prueba`, con un intento `{ suscripcionExterna: "ens-1", planId: "inicial", monto: "19900", proveedor:
    "ensayo", creado: "2026-12-01T12:00:00.000Z" }`;
  - (d) A como en (b), más el intento `pre-O` de `inicial` con `pagado: true` (pagado antes y ya reemplazado).

  Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces en los cuatro casos:
  - responde 200;
  - la única llamada a `fetch` es `POST MP/preapproval`;
  - los intentos que ya estaban son iguales (`toEqual`) a los de antes.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C13 · no se anula lo ya anulado, lo pagado fuera de impago ni lo de otro proveedor»
- **C14** · Dado el Motor MP con A en `prueba` y el intento `pre-A` de `inicial` sin anular · Cuando Ana hace
  `POST /api/account/subscribe`, en tres casos aparte:
  - (a) con `{ "planId": "no-existe" }`;
  - (b) con `{ "planId": "profesional" }`, con A cambiada a `activa`;
  - (c) con `{ "planId": "empresa" }` (sin precio, va por `manual`).

  Entonces:
  - (a) responde 400 con `error` «El plan no existe»;
  - (b) responde 409 con `error` «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.»;
  - (c) responde 200 con `tipo: "instrucciones"`;
  - en los tres, `fetch` no recibió ninguna llamada, y `intentos` sigue siendo solo `pre-A`, sin `anulado`.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C14 · sin anular ni anotar si una comprobación falla o el plan va a mano»

*Tope y conjunto*
- **C15** · Dado un motor con Mercado Pago (variables inventadas de prueba) y `globalThis.fetch` cambiado por un espía ·
  Cuando llega `POST /api/cobro/mercadopago/notificacion?data.id=PAGO-1&type=subscription_authorized_payment` con
  `x-signature: ts=1,v1=00` (inválida) y un cuerpo de 70 000 bytes, una vez con `content-length` y otra como
  `ReadableStream` sin esa cabecera · Entonces:
  - las dos responden 413 (no 401) con `{"error":"La notificación es demasiado grande"}`;
  - el espía de `fetch` no se llamó.

  · **Pedido:** `issue.md:28`
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C17 · el tope va antes de la firma». Es la misma
  prueba de `01-spec-RF-18.md` C17: un caso del bloque, sin duplicarlo.
- **C16** · Dado el bloque construido, en la nube, después de `test -d node_modules || pnpm install --frozen-lockfile`
  (FA-138) · Cuando se corren desde la raíz:
  - `pnpm --filter @capabase/core exec vitest run cobro-mercadopago integracion-cobro cobro-contrato cobro-notificacion-tope`;
  - `pnpm --filter @capabase/core test`;
  - `pnpm --filter @capabase/core typecheck`;
  - `pnpm --filter capausuario_nicho_juridico test`;
  - `grep -rl "No pudimos consultar al proveedor de cobro" capabase_core/src`;
  - `grep -rn "intentosCobro" capabase_core/src`;
  - `grep -cE "^\s+intentos\?:" capabase_core/src/types.ts`;
  - `grep -cE "^\s+suscripcionExterna\?:" capabase_core/src/types.ts`.

  Entonces:
  - los cuatro `pnpm` salen con código 0: la batería «mercadopago» y los C1..C27 de #22 siguen en verde;
  - el primer `grep` imprime solo `capabase_core/src/cobro/morosidad.ts` (el texto no se copia);
  - el segundo no imprime nada;
  - el tercero y el cuarto imprimen `1` (hoy `0` y `0`).

  · **Verifica:** esos ocho comandos y su salida. No es vitest porque mide la suite entera y el código.

Regla D (botón en vuelo, gerundio) y textos de pantalla no aplican: el pedido es «Solo backend y scripts; ninguna
pantalla» (`issue.md:34`). Los textos de error son los que ya tiene el núcleo:
- `morosidad.ts:44`;
- `contratar.ts:39` y `:41`;
- `handler.ts:185`.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible, fuera del repo):** con `fetch` real, anular hace `PUT /preapproval/{id}`
  `{ status: "canceled" }`, y eso en Mercado Pago no se deshace.
  - Desde impago, la Respuesta RF-21 · P1 pide cancelar a propósito la suscripción que el cliente pagó. Si el admin
    abandona el nuevo enlace, la cuenta queda sin ninguna suscripción viva y sigue `suspendida (impago)` hasta que pague la
    nueva.
  - Fuera de impago, si `Suscripcion.suscripcionExterna` no quedara guardada al aplicar un pago (RF-18), la pagada se vería
    como intento sin pagar. La protege la marca `pagado` (C13 b y d); INT-1 lo une con RF-18.
  - Las pruebas simulan `fetch` siempre: la nube no llega a Mercado Pago (`issue.md:34`). La prueba real la hace
    `smorales-ia` con credenciales de prueba.
- **Riesgo de datos (base):** `contratar` escribe ahora en `intentos` de `suscripciones` (un elemento por contratación con
  Mercado Pago, y la marca `anulado`). Es la colección por empresa que borra la baja con `borrarDeEmpresa`. La lista crece
  sin tope (§8).
- **Riesgo de que la cuenta quede trabada:** si Mercado Pago responde 404 al `GET` de un id que él mismo dio, o rechaza
  siempre el `PUT`, cada `subscribe` responde 502 y el admin no puede volver a contratar. Lo destraba el operador
  (`POST plataforma/orgs/:id/sync` o un pago manual). Queda a la vista en el log.
- **Riesgo de carrera:** dos `subscribe` simultáneos de la misma empresa pueden anular el mismo intento dos veces (el
  segundo `GET` lo ve `cancelled` y no hace `PUT`) y crear dos suscripciones nuevas. En la pantalla lo evita la Regla D
  (botón deshabilitado en vuelo). Esta tanda no trae un candado en el servidor.
- **Riesgo de regresión:** `iniciar` y el `pago_confirmado` de Mercado Pago cambian de forma. Las dos pruebas viejas que la
  fijan están en §2 y se ajustan (C1, C2; RO-99). Los dobles de prueba de otros archivos devuelven `redirigir` sin
  `idExterno` y siguen igual: el campo es opcional y sin él no se anota intento.
- **Coordinación con el bloque 3:**
  - `01-spec-RF-23.md` §6 (2): una pagada ya cancelada en el proveedor no recibe `PUT`, porque `anular` mira antes su
    estado (C4, C12). Por eso no hace falta `suscripcionExternaCancelada`.
  - RF-23 y RF-24 vuelven a tocar `types.ts`, `proveedor.ts`, `mercadopago.ts` y `suscripciones.ts` sobre lo que deja este
    bloque.
- **Riesgo de seguridad:**
  - Sin rutas nuevas.
  - La anulación va después de la comprobación del rol (`requireRole(s, "admin")` en el motor): un editor nunca dispara un
    `PUT`. Lo mide INT-1 · C12.
  - El id de la suscripción de Mercado Pago no sale en la respuesta (C3).
  - El 413 corta antes de la firma (C15).
  - Ningún secreto en errores ni logs (C1, C5, C10).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y
  `capabase_core/src/api/**` (`factory.config.json` → `riesgo.reglas_proyecto`, ADR-034, skill `reglas-proyecto`
  §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · El 502 con `PROVEEDOR_CAIDO` vale también cuando falla anular un intento **sin pagar** (C11), no solo la pagada.
  Es el mismo paso («anular antes de crear la nueva») y el mismo proveedor. Responder 500 a uno y 502 al otro daría dos
  respuestas para una sola falla. Fuente: Respuesta RF-21 · P1 (`issue.md:44`) y el 502 de proveedor caído de
  `cobro/morosidad.ts:134`. Ver P2.
- **S2** · Se anula con el proveedor de esta contratación, y solo sus intentos (`proveedor` igual a su id). Un plan sin
  precio va por `manual` (`proveedorPara`, RN-07): no crea nada en Mercado Pago, ni anula ni anota (C14 c). Fuente: «antes
  de crear otra» (`issue.md:20`) y `cobro/proveedor.ts:74-76`. Ver P1.
- **S3** · «Sin pagar» es un intento sin `anulado` ni `pagado` cuya `suscripcionExterna` no es la
  `Suscripcion.suscripcionExterna`. La marca `pagado` la escribe RF-18 (`01-spec-RF-18.md` §3 «intento»). Un intento
  pagado que ya no es la suscripción vigente no se anula: no es «sin pagar» (`issue.md:20`), y la Respuesta RF-21 · P1 solo
  autoriza la pagada desde impago (C13 d). Fuente: Respuesta RF-18 · P3.
- **S4** · Anular no cambia `Suscripcion.suscripcionExterna`: la reemplaza el pago de la nueva (RF-18). La
  `suscripcion_cancelada` que Mercado Pago informe de la pagada anulada, con la cuenta `suspendida`, solo queda registrada
  (`01-spec-RF-23.md` §3). INT-1 · C5 lo comprueba.
- **S5** · Que `PUT /preapproval/{id}` con `status: "canceled"` acepte una suscripción `pending` o `authorized` se confirma
  en el entorno de prueba. Por eso va a `POR_CONFIRMAR_MP.estadoAnulacion` (`issue.md:34`; Spec RF-21, «una sola tabla»).
  El `id` de la respuesta de `POST /preapproval` ya lo usa el adaptador al leer suscripciones (`texto(pre.id)`,
  `mercadopago.ts:237`).
- **S6** · El corte de 10 s de cada llamada (`mercadopago.ts:67-68`) vale también para el `GET` y el `PUT` de anular. Un
  corte cuenta como falla (C5, C10).
- **S7** · El tope es el de hoy, 65 536 bytes, y el texto del 413 es el que el núcleo ya tiene para ese caso
  (`handler.ts:75` y `:185`; recepción, Duda 3). Solo cambia el código de 400 a 413, que fija `issue.md:28`.
- **S8** · `creado` es el instante de la contratación en ISO UTC, como las demás fechas de `Suscripcion`
  (`types.ts:595`). `01-spec-RF-18.md` lo usa en sus intentos de prueba y ninguna regla lo lee.

## 7. Preguntas abiertas
- P1 · Si el admin tiene un intento de Mercado Pago sin pagar y vuelve a contratar un plan sin precio (cobro `manual`),
  ¿se anula también ese intento? Hoy no se anula: el enlace viejo queda vivo y, si se paga, RF-18 activa su plan.
  · **Bloquea:** no (S2; C14 c) · **Se resuelve con:** respuesta de `smorales-ia` en el issue. Si es «sí», `contratar`
  necesita además el proveedor elegido (`engine/capabase.ts:474`).
- P2 · Si falla anular un intento **sin pagar**, ¿se responde el mismo 502 «No pudimos consultar al proveedor de cobro.
  Vuelve a intentar en unos minutos.» que para la pagada (S1, C11), o el 500 genérico «Algo no salió bien. Inténtalo de
  nuevo en unos segundos.»?
  · **Bloquea:** no (S1) · **Se resuelve con:** respuesta de `smorales-ia` en el issue. `issue.md:44` lo fija solo para la
  pagada.

## 8. Fuera de la Spec
- La Spec (RF-18, RF-20, RF-21, RF-23, RF-24) no tiene ninguna de estas piezas:
  - el intento de cobro y sus marcas `anulado` y `pagado`;
  - el id de la suscripción en `InicioCobro` y en el `pago_confirmado`;
  - anular al volver a contratar, incluida la pagada desde impago;
  - el 502 al fallar.

  Salen del pedido (`issue.md:19-21`) y de las Respuestas RF-18 · P3 y RF-21 · P1 (`issue.md:43-44`). El 413 de la
  notificación sale de `issue.md:28` y RO-110. Si se quiere que la Spec lo diga, va en RF-21 por un PR a la Spec; esta tanda
  no toca `docs/_md/`.
- Purgar intentos viejos de `intentos`, y un candado en el servidor contra dos `subscribe` simultáneos.
