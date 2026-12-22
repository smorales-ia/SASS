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
