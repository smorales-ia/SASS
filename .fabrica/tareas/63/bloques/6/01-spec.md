# Spec · bloque 6/6 · integración (tarea 63)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 6/6 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 63 · INT-1 · Integración de la tanda «cierre 1 · cobro seguro y robustez del núcleo» (bloque 6)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core` y `scripts/nuevo-nicho.mjs`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63 (tanda, `· solo INT-1`)
- **Reescrita con las «Respuestas» del issue** (`issue.md` §Respuestas, 22-dic-2026) y con las specs de los bloques 1–5 ya
  rehechas. INT-1 · P1 (`issue.md:54`) y RF-21 · P1 (`issue.md:44`) cambian C5; RF-23 · P1 y P2 (`issue.md:45-46`) cambian
  C2 y C10; RF-18 · P1 y P2 (`issue.md:41-42`) entran en C11; RF-24 · P1 (`issue.md:49`) en C1 y C9; RF-23 · P3 (`issue.md:47`)
  en C9. Ninguna pregunta sigue abierta en §7.

## 1. Objetivo
Probar juntas, sobre un mismo motor con Mercado Pago simulado, las correcciones que los bloques 1 a 5 hacen por separado: el
pago activa el plan de la suscripción pagada; volver a contratar anula lo que no se pagó y, desde impago, también la pagada;
cambiar, cancelar y reanudar van a la suscripción pagada; la mora, la devolución, la cancelación hecha en Mercado Pago y la
reactivación siguen al pago real; y la revisión horaria del propio proceso corre la tarea `cobros` sin que nadie llame. Lo
notan los admins de cada empresa (estado y correos) y los operadores (avisos). No agrega comportamiento: une criterios ya
escritos y los mide de punta a punta.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, rehechas con las Respuestas y leídas completas): `01-spec-RF-28.md`
  (bloque 1), `01-spec-RF-18.md` y `01-spec-RF-21.md` (bloque 2), `01-spec-RF-23.md` y `01-spec-RF-24.md` (bloque 3),
  `01-spec-RF-22.md` (bloque 4), `01-spec-RF-14.md` y `01-spec-RF-35.md` (bloque 5). Cada criterio cita los que une
  («RF-xx · Cn»).
- **Spec §1.6** · RF-18 (eventos aplicados en un solo lugar y una vez, `eventos_cobro`) · RF-21 (Mercado Pago, firma, 401
  sin efectos) · RF-22 · RF-23 (mora, gracia de 10 días, reactivación, `suscripcion_cancelada`, tarea `cobros`) · RF-24
  (`paused`, `authorized`, `canceled`, acceso hasta `periodoFin`). **Spec §1.7** · RF-25, RF-28 (tareas y candado
  `tareas_corridas`), RF-29 y RF-30 (tabla «Textos de avisos»: `pago_recibido`, `pago_fallido`, `cuenta_suspendida`,
  `cuenta_reactivada`). **Spec §1.5** RF-14 · **Spec §1.9** RF-35. Sin ⚠ en el mapa para estos IDs.
- **Pedido** (`issue.md`, cuerpo literal): puntos 1–6 de cobro (líneas 19–24), tareas y salud (26), topes (28), nicho
  nuevo (30), alta de operador (32) y notas (34: `fetch` simulado, sin dependencias nuevas, «Solo backend y scripts; ninguna
  pantalla»). Sin adjuntos.
- **Respuestas** (`issue.md` §Respuestas): RF-18 · P1 (`operador_pago_sin_plan`, asunto «Pago sin plan asociado») · RF-18 ·
  P2 (el pago que no calza solo queda registrado, sin `pago_recibido`) · RF-18 · P3 (el punto 2 lo toma RF-21 «y lo
  comprueba INT-1») · RF-21 · P1 (desde `suspendida (impago)` también se anula la pagada; si falla, 502 con el mensaje de
  proveedor que ya existe y no se crea la nueva) · RF-23 · P1 (`operador_pago_devuelto`, asunto «Pago devuelto») · RF-23 ·
  P2 (`{motivo}` = «el pago fue devuelto o desconocido») · RF-23 · P3 (`sincronizar` recupera la cancelación de la pagada,
  una sola vez) · RF-23 · P4 (acceso hasta `periodoFin`) · RF-24 · P1 (cancelar un intento abandonado se registra y no
  cambia la cuenta) · RF-24 · P2 (409 sin suscripción pagada) · INT-1 · P1 («C5 cambia según la respuesta a RF-21 · P1»).
- **Lo que las hermanas dejan a esta:** `01-spec-RF-18.md` y `01-spec-RF-21.md` §6 (la marca `pagado` y la suscripción
  pagada que contratar no toca, «INT-1 lo une con RF-18»); `01-spec-RF-21.md` §6 (INT-1 · C9 mide que la anulación va tras el
  rol); `01-spec-RF-22.md` S2 (el 413 de la notificación, si el bloque 2 no lo deja, lo ve INT-1); `01-spec-RF-24.md` §6
  (INT-1 mide una sola declaración del campo); `01-spec-RF-35.md` §6 (INT-1 corre `scripts/nuevo-nicho.test.mjs`). Grep
  `→ #63` en specs de otras tareas: nada.
- **Código medido (FA-48), 22-dic-2026, antes de construir:** `cobro/contratar.ts:46-48` llama `iniciar` y
  `fijarPlanProximo` sin anotar nada; `cobro/proveedor.ts:15` (`InicioCobro` sin id); Grep
  `intentosCobro|^\s+intentos\?:|^\s+suscripcionExterna\?:` en `capabase_core/src`: 0 (ni el campo ni el tipo existen);
  `api/handler.ts:83` y `:185` responden 400 por tamaño; `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` da 7
  archivos; `PROVEEDOR_CAIDO` en `cobro/morosidad.ts:44`; firma inválida «La notificación no trae una firma válida»
  (`cobro/mercadopago.ts:75`); `NO_AUTORIZADO` «No autorizado» (`tareas/tareas.ts:35`); textos de `avisos/textos.ts:59-74`.
- **Arnés de referencia:** `capabase_core/test/integracion-cobro.test.ts` (INT-1 de la tanda anterior: `llamar`, `firma`,
  `notificar`, `sesion`, `avisosDe`, `subDe`, `cobrosDe`, `eventosCobro`, `tareas`, `entrarOp`). Se copia el patrón; el
  archivo no se edita aquí.
- **Skills:** `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`: **gana** sobre las pruebas co-ubicadas de
  `spec-factory`, se reporta; textos literales del núcleo; la prueba del jurídico sigue en verde) · `stack-app` §Doppler
  (sin `.env*`) · `plataforma-datos` está vacía para este proyecto: el rastro de cada paso es `eventos_cobro` (RF-18),
  `tareas_corridas` (RF-28) y `avisos` (RF-25), no una tabla de auditoría (se reporta).
- ADR-034 (`cobro`, `tareas`, `plataforma`, `api` de riesgo alto) · ADR-002 · RO-99 · RO-110 · RO-118 · RO-86.

## 3. Alcance
**SÍ**
- Un archivo de prueba de integración que recorre, con un solo motor por caso, `MemoryStore`, Mercado Pago simulado por
  `fetch` y un doble de `Correo`, el camino de la suscripción de una empresa por las acciones de los bloques 1–4.
- **Estados:** contratar dos veces anula el intento sin pagar, el pago de la nueva activa su plan y la cancelación que
  Mercado Pago informa del intento anulado no toca la cuenta (C1); cancelar y reanudar van a la pagada y su devolución abre
  la mora con su motivo (C2); un rechazo antiguo que trae la revisión horaria no abre mora (C3); mora → `suspendida
  (impago)` → pago recuperado por la revisión horaria → `activa` (C4); volver a contratar desde impago anula también la
  pagada y la cancelación que Mercado Pago informa de ella no cambia el estado (C5); el pago de la nueva reactiva la cuenta
  y cancelar va a la nueva (C6); si no se puede anular la pagada, 502 y no se crea otra (C7); pagar el primer enlace tras
  anularlo activa su plan (C8); la cancelación hecha por el cliente en Mercado Pago cierra la cuenta al fin del período sin
  `PUT`, aunque también la traiga la tarea (C9).
- **Documentos:** los correos de cobro del recorrido nombran el plan pagado y la devolución avisa a los operadores (C10);
  un pago que no calza con ningún intento queda registrado y avisa a los operadores (C11).
- **Permisos:** solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol (C12); las rutas sin sesión
  o de máquina responden lo de cada bloque, y la notificación corta por tamaño antes de la firma (C13).
- **Coherencia del código entre bloques:** topes 413 en el mismo `handler.ts` (C14), día de Santiago en un solo lugar tras
  los bloques 2–3 (C15), un solo nombre para los intentos (C16), suites completas y `nuevo-nicho` sin rastro (C17).
- **Lo que RF-18 y RF-21 se dejan uno al otro** (cada spec lo manda a la otra en su NO y ninguna lo tiene en su SÍ:
  `01-spec-RF-18.md` §3 NO, primera línea; `01-spec-RF-21.md` §3 NO, primera línea, y §2 «los agrega RF-18»). Si al llegar
  a este bloque el bloque 2 no lo construyó y por eso C1, C5, C6 u C8 quedan en rojo, se construye aquí lo mínimo:
  - anotar el intento (`{ suscripcionExterna, planId, monto, proveedor }`) en `intentos` de la suscripción después de
    `iniciar` (`issue.md:19-20`);
  - que `iniciar` de Mercado Pago informe el id de la preaprobación creada sin que salga en la respuesta de
    `POST account/subscribe` (sigue `{ tipo, url }`, `01-spec-RF-21.md` §3);
  - que el `pago_confirmado` de Mercado Pago traiga `suscripcionExterna` = el `preapproval_id` de la cuota;
  - declarar en `types.ts` y `proveedor.ts` los campos que falten (`Suscripcion.intentos?`, `Suscripcion.suscripcionExterna?`).

**NO**
- Rehacer un bloque o volver a probar sus criterios uno por uno: cada bloque los cumple en su propio archivo de prueba. Un
  criterio de un bloque que no se cumple es de ese bloque, salvo lo de la última línea del SÍ.
- Fallar al anular un intento **sin pagar** (502 o 500): es la P2 abierta de `01-spec-RF-21.md`; aquí solo se mide la
  pagada (C7), que fija la Respuesta RF-21 · P1.
- `POST account/resume` sobre una suscripción ya cancelada en Mercado Pago (P1 abierta de `01-spec-RF-23.md`) y anular un
  intento al contratar un plan `manual` (P1 abierta de `01-spec-RF-21.md`): ningún criterio de aquí los toca.
- El alta de operador con correo real y el nicho nuevo sin `.env*`: no comparten datos con el cobro; los miden
  `01-spec-RF-14.md` C1–C5 y `01-spec-RF-35.md` C1–C4, y aquí solo corren en la suite de C17. La comprobación a mano con
  Brevo real (→ #68 · Spec §1.5 RF-14 · Respuesta RF-14 · P1, `issue.md:52`).
- Editar `capabase_core/test/integracion-cobro.test.ts` u otra prueba de un bloque; pantallas, el SDK, textos o catálogo de
  avisos, la Spec (`docs/_md/`), `package.json`, `.github/` y dependencias nuevas (`issue.md:34`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cobro-seguro.test.ts` | crear | pruebas de C1–C13 (un motor por caso, `MemoryStore`, carpeta temporal, `fetch` y `Correo` simulados, sin red) |
| `capabase_core/src/cobro/contratar.ts` | modificar | **solo si** falta tras el bloque 2: anotar el intento tras `iniciar` y responder sin su id (SÍ, última línea) |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | **solo si** falta: escribir el intento nuevo en `intentos` dentro de un `update` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | **solo si** falta: el id en `InicioCobro` de `redirigir` y `suscripcionExterna?` en `pago_confirmado` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | **solo si** falta: `iniciar` informa el id de la preaprobación; el `pago_confirmado` lleva su `preapproval_id` |
| `capabase_core/src/types.ts` | modificar | **solo si** C16 o el typecheck quedan en rojo: un solo nombre (`intentos`) y los campos que falten |

C14–C17 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes, todos inventados (RO-86), con el patrón de `integracion-cobro.test.ts`:
- Variables (`vi.stubEnv`): `CAPABASE_APP_URL=https://app.prueba.test`, `CAPABASE_COBRO=mercadopago`,
  `MP_API_URL=https://mp.prueba.test` («MP»), `MP_ACCESS_TOKEN=token-falso-de-prueba`,
  `MP_WEBHOOK_SECRET=secreto-falso-de-prueba`, `CAPABASE_CRON_SECRET=cron-prueba-0000-0000`; vacías
  `CAPABASE_DIAS_GRACIA`, `CAPABASE_DIAS_PRUEBA`, `CAPABASE_PLAN_PRUEBA` (prueba en `profesional`),
  `CAPABASE_COBRO_INSTRUCCIONES` y `CAPABASE_OPERADOR_IPS`.
- Motor: pack `demo` «Producto Prueba», `MemoryStore`, `LocalStorage` en carpeta temporal, `LocalGateway`, `secret: "s"` y
  `correo` = doble `{ proveedor: "brevo", enviar }` que anota `{ para, asunto, texto, html }`. Planes `inicial` «Inicial»
  `precioMensual: "19900"` y `profesional` «Profesional» `"29900"`.
- Empresa A «Empresa Prueba» creada por `POST auth/register` a las `T0 = 2026-12-01T12:00:00.000Z` (queda en `prueba`):
  Ana admin (`ana@prueba.test`, correo confirmado, datos de facturación completos), Beto `editor` (`beto@prueba.test`) y
  Lía `lector` (`lia@prueba.test`). Un operador activo creado con `entrarComoOperador(app, h, { email:
  "operador@prueba.test", nombre: "Operador Prueba" })` (`capabase_core/test/ayudantes/operador.ts`).
- Mercado Pago simulado: `POST MP/preapproval` responde 201 `{ id: "pre-N", init_point: "MP/pagar/pre-N" }` con N = 1, 2,
  3… en orden de llamada; `GET MP/preapproval/pre-N` responde `{ id, status, external_reference: <A> }` con `status`
  `pending` al crearse, `cancelled` tras un `PUT` con `{ status: "canceled" }` o cuando el caso lo fija, `paused` tras un
  `PUT` con `{ status: "paused" }`, y `authorized` tras un `PUT` con `{ status: "authorized" }` o tras aplicarse un pago
  suyo; `GET MP/preapproval/search?external_reference=<A>` lista todas las `pre-N` con su `status`; la consulta y la
  búsqueda de cuotas (`POR_CONFIRMAR_MP.consultaCobro` y `.busquedaCobros`) responden las cuotas registradas con la forma de
  `/authorized_payments` (`status: "processed"`, `preapproval_id`, `transaction_amount`, `debit_date`, `payment.status`).
  «Cuota X de pre-N por M, E, D» = cuota `X` de esa suscripción, importe `M`, `payment.status` `E` y `debit_date` `D`. Todo
  `PUT` responde 200 `{}` salvo donde el caso dice otra cosa; cada llamada a `fetch` queda anotada (método, URL, cuerpo).
- «Notificación de X» = `POST /api/cobro/mercadopago/notificacion?data.id=X&type=subscription_authorized_payment` sin
  cookie, con firma válida calculada con el reloj del momento; «notificación de suscripción de pre-N» = lo mismo con
  `type=subscription_preapproval` y `data.id=pre-N`.
- «Intentos de A» = el campo `intentos` de la suscripción de A, con los nombres de `01-spec-RF-21.md` §3 (cada uno
  `{ suscripcionExterna, planId, monto, proveedor, anulado?, pagado? }`), que `01-spec-RF-18.md` S6 manda usar en todo el
  bloque 2. «El intento pre-N» = el que tiene `suscripcionExterna: "pre-N"`.
- **Base** (la comparten C1–C12): reloj en `T0`; Ana `POST account/subscribe { "planId": "inicial" }`; Ana `POST
  account/subscribe { "planId": "profesional" }`; reloj en `T1 = 2026-12-05T15:00:00.000Z`; cuota `PAGO-2` de `pre-2` por
  29900, `approved`, `2026-12-05T15:00:00Z`; notificación de `PAGO-2`.
- Reloj: `vi.useFakeTimers({ toFake: ["Date"] })` salvo en C3 y C4, que simulan además `setTimeout`, `clearTimeout`,
  `setInterval` y `clearInterval` **antes** de crear el motor (patrón de `01-spec-RF-28.md` C5). «Revisión en t» =
  `vi.setSystemTime(t)` y después `await vi.advanceTimersByTimeAsync(3_600_000)`; ningún caso de C3 y C4 llama
  `POST plataforma/tareas`. «Avisos de A» = la colección `avisos` de A (2 registros por evento para Ana: `app` y `correo`).
  «Correos» = los mensajes anotados por el doble de `Correo`.

*Estados (el servidor decide; rastro en `eventos_cobro`, `tareas_corridas` y `avisos`)*
- **C1** · Dado el motor y la empresa A en `prueba` · Cuando se corre la Base y después la notificación de suscripción de
  `pre-1` · Entonces:
  - los dos `subscribe` responden 200 con cuerpo igual (`toEqual`) a `{ tipo: "redirigir", url:
    "https://mp.prueba.test/pagar/pre-1" }` y `{ tipo: "redirigir", url: "https://mp.prueba.test/pagar/pre-2" }` (sin id);
  - las llamadas a `fetch` antes de la notificación de `PAGO-2` son, en orden, `POST MP/preapproval`,
    `GET MP/preapproval/pre-1`, `PUT MP/preapproval/pre-1` con cuerpo `{ "status": "canceled" }` y `POST MP/preapproval`;
  - tras la notificación de `PAGO-2`, A queda `activa`, `planId: "profesional"`, sin `planProximo`, `suscripcionExterna:
    "pre-2"`, `periodoInicio: "2026-12-05T15:00:00.000Z"` y `periodoFin: "2027-01-05T15:00:00.000Z"`; los intentos de A son
    exactamente dos: `pre-1` (`planId: "inicial"`, `anulado: true`, sin `pagado`) y `pre-2` (`planId: "profesional"`,
    `pagado: true`, sin `anulado`); A tiene un solo cobro (`pagado`, `monto: "29900"`, `idExterno: "PAGO-2"`);
  - la notificación de suscripción de `pre-1` (ya `cancelled`) responde 200; la suscripción de A es igual (`toEqual`) a la
    de antes de esa notificación (sin `cancelarAlFinal` ni `suscripcionExternaCancelada`); los avisos de A no cambian; y
    los ids de `eventos_cobro` ordenados son `["mercadopago:PAGO-2", "mercadopago:pre-1:cancelada"]`.

  · **Respuesta:** issue.md §Respuestas RF-18 · P3 y RF-24 · P1
  · **Integración:** estados — une RF-21 · C3 con RF-18 · C2 y C11, RF-23 · C10 y C12
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C1 · contratar dos veces, pagar la suscripción nueva y la anulada no corta la cuenta»
- **C2** · Dado la Base y el registro de `fetch` vaciado, con el reloj en `2026-12-05T16:00:00.000Z` · Cuando Ana hace
  `POST account/cancel`, después `POST account/resume`, y con el reloj en `2026-12-10T12:00:00.000Z` la cuota `PAGO-2`
  pasa a `payment.status: "refunded"` y llega la notificación de `PAGO-2` · Entonces:
  - `cancel` y `resume` responden 200 con `{"ok":true}`; antes de la notificación hay exactamente 2 `PUT`,
    `PUT MP/preapproval/pre-2` con `{ "status": "paused" }` y `PUT MP/preapproval/pre-2` con `{ "status": "authorized" }`,
    y ninguna URL contiene `/preapproval/search` ni `pre-1`;
  - tras la notificación A queda `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora` «el pago
    fue devuelto o desconocido», sin `cancelarAlFinal`; `eventos_cobro` tiene `mercadopago:PAGO-2:devuelto`;
  - los avisos de A tienen exactamente 2 `pago_fallido` y exactamente 1 `operador_pago_devuelto` (`canal: "correo"`).

  · **Respuesta:** issue.md §Respuestas RF-23 · P1 y P2
  · **Integración:** estados — une RF-24 · C1 y C5 con RF-23 · C4, C5 y C6 y RF-18 · C2
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C2 · cancelar y reanudar van a la suscripción pagada y su devolución abre la mora»
- **C3** · Dado el motor creado con los temporizadores simulados, la Base y, en la búsqueda de cuotas de `pre-2`, además de
  `PAGO-2`, la cuota `PAGO-0` de `pre-2` por 29900, `rejected`, `2026-12-02T15:00:00Z` · Cuando se hace la revisión en
  `2026-12-06T16:00:00.000Z` · Entonces `tareas_corridas` tiene `cobros:2026-12-06`; `eventos_cobro` tiene
  `mercadopago:PAGO-0:rechazado`; A sigue `activa`, sin `morosaDesde` ni `motivoMora`; y los avisos de A no tienen
  `pago_fallido`
  · **Integración:** estados — une RF-28 · C5 y C6 con RF-23 · C1 y C4
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C3 · la revisión horaria trae un rechazo antiguo y no abre la mora»
- **C4** · Dado el motor creado con los temporizadores simulados, la Base y, con el reloj en `2027-01-05T16:00:00.000Z`,
  la cuota `PAGO-3` de `pre-2` por 29900, `rejected`, `2027-01-05T16:00:00Z` y su notificación (A queda `pago_pendiente`) ·
  Cuando se hace la revisión en `2027-01-15T16:00:00.000Z`, después se registra la cuota `PAGO-4` de `pre-2` por 29900,
  `approved`, `2027-01-16T10:00:00Z` **sin** notificación, y se hace la revisión en `2027-01-16T16:00:00.000Z` · Entonces
  tras la primera revisión A queda `suspendida` con `suspendidaPor: "impago"` y los avisos de A tienen exactamente 2
  `cuenta_suspendida` cuyo cuerpo contiene «quedó suspendida (falta de pago)»; tras la segunda, `tareas_corridas` tiene
  `cobros:2027-01-16`, `eventos_cobro` tiene `mercadopago:PAGO-4`, A queda `activa` con `planId: "profesional"`, sin
  `suspendidaPor` ni `morosaDesde` y con `suscripcionExterna: "pre-2"`, y los avisos de A tienen exactamente 2
  `cuenta_reactivada` con asunto «Tu cuenta está activa»
  · **Integración:** estados — une RF-28 · C6 con RF-23 · C2 y C18, RF-18 · C8
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C4 · suspendida por impago se reactiva con el pago que trae la revisión horaria»
- **C5** · Dado la Base, el reloj en `2027-01-08T12:00:00.000Z`, la suscripción de A cambiada en el almacén a `estado:
  "suspendida"`, `suspendidaPor: "impago"` y `morosaDesde: "2027-01-05T16:00:00.000Z"`, y el registro de `fetch` vaciado ·
  Cuando Ana hace `POST account/subscribe { "planId": "inicial" }` y después llega la notificación de suscripción de
  `pre-2` · Entonces:
  - `subscribe` responde 200 con cuerpo igual (`toEqual`) a `{ tipo: "redirigir", url: "https://mp.prueba.test/pagar/pre-3" }`;
  - las llamadas a `fetch` de `subscribe` son, en orden, `GET MP/preapproval/pre-2`, `PUT MP/preapproval/pre-2` con
    `{ "status": "canceled" }` y `POST MP/preapproval`, y ninguna URL contiene `pre-1`;
  - tras `subscribe`, A sigue `suspendida` con `suspendidaPor: "impago"`, `morosaDesde: "2027-01-05T16:00:00.000Z"` y
    `suscripcionExterna: "pre-2"`; el intento `pre-2` tiene `anulado: true` y `pagado: true`; el intento `pre-3` existe con
    `planId: "inicial"`, `proveedor: "mercadopago"`, `monto` igual (`equalDecimals`) a `"19900"` y sin `anulado`;
  - la notificación de suscripción de `pre-2` responde 200; la suscripción de A es igual (`toEqual`) a la de tras
    `subscribe` más `suscripcionExternaCancelada: "pre-2"` (mismo `estado`, `suspendidaPor` y `morosaDesde`, sin
    `cancelarAlFinal`); los avisos de A no cambian.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RF-21 · P1
  · **Integración:** estados — une RF-18 · C1 (la pagada queda guardada) con RF-21 · C5 y RF-23 · C13 (c)
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C5 · volver a contratar desde impago anula también la suscripción pagada»
- **C6** · Dado C5 corrido sobre el mismo motor, con el reloj en `2027-01-10T12:00:00.000Z` · Cuando se registra la cuota
  `PAGO-5` de `pre-3` por 19900, `approved`, `2027-01-10T12:00:00Z`, llega su notificación, se vacía el registro de `fetch`
  y Ana hace `POST account/cancel` · Entonces:
  - la notificación responde 200; A queda `activa` con `planId: "inicial"`, `suscripcionExterna: "pre-3"`,
    `periodoInicio: "2027-01-10T12:00:00.000Z"`, sin `suspendidaPor` ni `morosaDesde`; el intento `pre-3` tiene
    `pagado: true`;
  - los avisos de A suman exactamente 2 `cuenta_reactivada` y 2 `pago_recibido` cuyo cuerpo es «Recibimos el pago de
    $19.900 por el plan Inicial de Empresa Prueba, período enero de 2027. Gracias.»;
  - `cancel` responde 200 con `{"ok":true}` y el único `PUT` de `fetch` es `PUT MP/preapproval/pre-3` con
    `{ "status": "paused" }`; ninguna URL contiene `pre-2` ni `/preapproval/search`.

  · **Integración:** estados — une RF-18 · C1 y C8 con RF-21 · C5, RF-23 · C13 y RF-24 · C6
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C6 · el pago de la nueva reactiva la cuenta y cancelar va a la nueva»
- **C7** · Dado lo mismo que C5 pero con `PUT MP/preapproval/pre-2` que responde 500, `console.error` silenciado y una
  copia de la suscripción de A tomada antes · Cuando Ana hace `POST account/subscribe { "planId": "inicial" }` · Entonces
  responde 502 con cuerpo igual (`toEqual`) a `{ "error": "No pudimos consultar al proveedor de cobro. Vuelve a intentar en
  unos minutos." }`; no hay ninguna llamada `POST MP/preapproval`; la suscripción de A es igual (`toEqual`) a la copia; y
  ningún argumento de `console.error` contiene `token-falso-de-prueba`
  · **Respuesta:** issue.md §Respuestas RF-21 · P1
  · **Integración:** estados — une RF-21 · C7 con el manejo de `HttpError` de `api/handler.ts` y la suscripción de RF-18 · C1
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C7 · si no se puede anular la pagada, 502 y no se crea otra»
- **C8** · Dado la Base hasta el segundo `subscribe` (sin la cuota `PAGO-2`) y el reloj en `T1` · Cuando se registra la
  cuota `PAGO-1` de `pre-1` por 19900, `approved`, `2026-12-05T15:00:00Z` y llega su notificación · Entonces responde 200;
  A queda `activa` con `planId: "inicial"`, sin `planProximo` y con `suscripcionExterna: "pre-1"`; el intento `pre-1` tiene
  `pagado: true` y `anulado: true` y el intento `pre-2` no tiene `pagado`; y los avisos de A tienen exactamente 2
  `pago_recibido`, los dos con cuerpo «Recibimos el pago de $19.900 por el plan Inicial de Empresa Prueba, período diciembre
  de 2026. Gracias.» · **Pedido:** `issue.md:19` (pide el barato, después el caro y paga el primer enlace)
  · **Integración:** estados — une RF-18 · C1 (con su S1: un intento anulado sigue contando) con RF-21 · C3
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C8 · pagar el primer enlace tras anularlo activa el plan barato»
- **C9** · Dado la Base, el reloj en `2026-12-20T12:00:00.000Z` y `pre-2` en `status: "cancelled"` · Cuando llega la
  notificación de suscripción de `pre-2` y, con el reloj en `2027-01-05T15:00:00.000Z`, se hace `POST
  /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` · Entonces la notificación responde 200 y A
  queda `activa` con `cancelarAlFinal: true`, `suscripcionExternaCancelada: "pre-2"` y `periodoFin:
  "2027-01-05T15:00:00.000Z"`; la tarea responde 200 con la entrada `cobros` en `estado: "corrida"`; A queda `suspendida`
  con `suspendidaPor: "cancelacion"`; `eventos_cobro` tiene exactamente un registro `mercadopago:pre-2:cancelada`; desde la
  notificación no hubo ningún `PUT` a `fetch`; y los avisos de A tienen exactamente 2 `cuenta_suspendida` cuyo cuerpo
  contiene «quedó suspendida (plan cancelado)»
  · **Respuesta:** issue.md §Respuestas RF-23 · P3 y P4
  · **Integración:** estados — une RF-23 · C11, C14, C16 y C17 con RF-24 · C9 y RF-28 · C8
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C9 · la cancelación del cliente en Mercado Pago cierra la cuenta al fin del período»

*Documentos*
- **C10** · Dado la Base y C2 corridos sobre el mismo motor · Cuando se leen los correos · Entonces:
  - a `ana@prueba.test` hay exactamente 1 con asunto «Recibimos tu pago» y texto que contiene «Recibimos el pago de $29.900
    por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.», y exactamente 1 con asunto «No pudimos
    cobrar tu plan» y texto que contiene «No pudimos cobrar el plan Profesional de Empresa Prueba: el pago fue devuelto o
    desconocido.»;
  - a `operador@prueba.test` hay exactamente 1 con asunto «Pago devuelto» y texto que contiene «El pago de $29.900 de
    Empresa Prueba fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en la consola:
    https://app.prueba.test/plataforma.»;
  - ningún correo contiene «plan Inicial»; ninguno va a `beto@prueba.test` ni a `lia@prueba.test`; y toda URL anotada en
    `fetch` empieza con `https://mp.prueba.test/` (ningún envío real).

  · **Respuesta:** issue.md §Respuestas RF-23 · P1 y P2
  · **Integración:** documentos — une RF-18 · C2 y C2 de esta spec con RF-23 · C5, C6 y C8 y los textos de Spec RF-30
  (`pago_recibido`, `pago_fallido`)
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C10 · los correos de cobro nombran el plan pagado y la devolución avisa a los operadores»
- **C11** · Dado la Base hasta el segundo `subscribe` (sin la cuota `PAGO-2`), el reloj en `T1` y una copia de la
  suscripción de A · Cuando se registra la cuota `PAGO-9` de `pre-1` por 29900 (monto distinto del intento `pre-1`, de
  19900), `approved`, `2026-12-05T15:00:00Z`, y llega su notificación · Entonces responde 200; la suscripción de A es igual
  (`toEqual`) a la copia (sigue `prueba`); A tiene exactamente un cobro (`pagado`, `monto: "29900"`, `idExterno:
  "PAGO-9"`); `eventos_cobro` tiene `mercadopago:PAGO-9`; los avisos de A no tienen `pago_recibido`; y entre los correos hay
  exactamente 1 a `operador@prueba.test` con asunto «Pago sin plan asociado» y texto que contiene «Empresa Prueba pagó
  $29.900 y el pago no corresponde a ningún plan pedido. Revísalo en la consola: https://app.prueba.test/plataforma.», y
  ninguno con asunto «Recibimos tu pago»
  · **Respuesta:** issue.md §Respuestas RF-18 · P1 y P2
  · **Integración:** documentos — une RF-18 · C3, C4 y C5 con el `pago_confirmado` de Mercado Pago (RF-18 · C11) y RF-21 · C3
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C11 · un pago que no calza se registra y avisa a los operadores»

*Permisos*
- **C12** · Dado la Base hasta el primer `subscribe` (intento `pre-1` sin pagar), la suscripción de A guardada y el
  registro de `fetch` vaciado · Cuando Beto y, aparte, Lía, cada uno con su sesión, hacen `POST account/subscribe {
  "planId": "profesional" }`, `POST account/change-plan { "planId": "profesional" }` y `POST account/cancel`, y las mismas
  tres peticiones llegan sin cookie · Entonces las seis de Beto y Lía responden 403 con `error` «Tu rol no permite esta
  acción»; las tres sin cookie responden 401 con `error` «Tu sesión terminó. Vuelve a entrar.»; `fetch` no recibió ninguna
  llamada (ni `GET` ni `PUT` a `pre-1`); y la suscripción de A es igual (`toEqual`) a la guardada
  · **Integración:** permisos — une RF-21 · C3 (la anulación va después del rol, `01-spec-RF-21.md` §6) con RF-24 · C10
  y la regla de admin de `engine/capabase.ts:472-498`
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C12 · solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol»
- **C13** · Dado la Base · Cuando llegan, sin cookie: (a) `GET /api/health`; (b) `POST /api/plataforma/tareas` sin
  `Authorization`; (c) `POST /api/cobro/mercadopago/notificacion?data.id=PAGO-2&type=subscription_authorized_payment` con
  `x-signature: ts=1,v1=00`, `x-request-id: req-1` y cuerpo `{}`; (d) la misma (c) con un cuerpo `ReadableStream`
  (`duplex: "half"`) sin `content-length` de 5 trozos de 14 000 bytes; (e) `POST /api/jobs/job-x/files` con un cuerpo
  `ReadableStream` sin `content-length` de 64 trozos de 65 536 bytes; con el registro de `fetch` vaciado antes de (c) ·
  Entonces (a) responde 200 con `ok: true`; (b) 401 con `{"error":"No autorizado"}`; (c) 401 con `error` «La notificación
  no trae una firma válida»; (d) 413 con `error` «La notificación es demasiado grande»; (e) 401 con `error` «Tu sesión
  terminó. Vuelve a entrar.» y `req.bodyUsed` es `false`; `fetch` no recibió ninguna llamada desde (c); y `eventos_cobro`
  sigue con solo `mercadopago:PAGO-2`
  · **Integración:** permisos — une RF-28 · C8 y C11 con RF-21 (401 de la firma), RF-18 · C17 y RF-21 · C12 (tope antes
  de la firma) y RF-22 · C5 (sesión antes del tope)
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C13 · rutas sin sesión: salud, tareas, notificación y archivos»

*Coherencia entre bloques (comandos; no son vitest porque miden el código o corren varias suites juntas)*
- **C14** · Dado los bloques 2 y 4 construidos sobre el mismo `capabase_core/src/api/handler.ts` · Cuando se busca la
  respuesta 400 por tamaño y se corren juntas sus pruebas de tope · Entonces
  `grep -nE 'HttpError\(400, (textoTope|"La notificación es demasiado grande")' capabase_core/src/api/handler.ts` no imprime
  nada (hoy 2 líneas, `:83` y `:185`) y `pnpm --filter @capabase/core exec vitest run test/cobro-notificacion-tope.test.ts
  test/topes-cuerpo.test.ts test/cobro-mercadopago.test.ts test/consola-catalogo.test.ts` termina con código 0
  · **Integración:** permisos — une RF-18 · C14–C17 y RF-21 · C12 con RF-22 · C1–C7
  · **Verifica:** los dos comandos de arriba
- **C15** · Dado los bloques 1, 2 y 3 construidos (los tres tocan `capabase_core/src/cobro/mercadopago.ts` y el 3 agrega la
  `fecha` del rechazo) · Cuando se buscan formateadores de zona horaria · Entonces
  `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` imprime exactamente una línea,
  `capabase_core/src/util/chile.ts` (hoy 7 archivos), y `grep -rnE "function (diaEnSantiago|enSantiago)\b" capabase_core/src`
  no imprime nada
  · **Integración:** estados — une RF-28 · C3 con RF-23 (`fecha` del rechazo con `santiagoDay`) y RF-21 · C3
  · **Verifica:** los dos `grep` de arriba
- **C16** · Dado los bloques 2 y 3 construidos · Cuando se buscan los nombres de los intentos y de la suscripción pagada ·
  Entonces `grep -rn "intentosCobro" capabase_core/src` no imprime nada; `grep -cE "^\s+intentos\?:" capabase_core/src/types.ts`
  imprime `1`; y `grep -cE "^\s+suscripcionExterna\?:" capabase_core/src/types.ts` imprime `1` (hoy `0`, `0` y `0`)
  · **Integración:** estados — une RF-18 §3 y S6 (`intentosCobro`, «usa los de RF-21») con RF-21 §3 (`intentos`),
  RF-23 S4 y RF-24 S1 (`Suscripcion.suscripcionExterna`)
  · **Verifica:** los tres `grep` de arriba
- **C17** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter capausuario_nicho_juridico test` y `node --test scripts/nuevo-nicho.test.mjs` · Entonces los cuatro
  terminan con código 0 (incluidos `integracion-cobro.test.ts`, `integracion-cobro-seguro.test.ts`, `tareas.test.ts`,
  `tareas-hora.test.ts`, `operadores-correo-real.test.ts` y, en el último, `# fail 0`), y después
  `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv ':(exclude).fabrica'`
  no imprime nada
  · **Integración:** documentos — une RF-14 · C1–C5 (correo de alta) y RF-35 · C1–C3 con las suites de los bloques 1–4
  · **Verifica:** los cuatro comandos y su código de salida; diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- 'capabase_core/test/integracion-cobro-seguro.test.ts' 'capabase_core/src/cobro/contratar.ts' 'capabase_core/src/plataforma/suscripciones.ts' 'capabase_core/src/cobro/proveedor.ts' 'capabase_core/src/cobro/mercadopago.ts' 'capabase_core/src/types.ts' ':(exclude).fabrica'`

No aplica: navegación — la tanda no tiene pantallas ni enlaces entre pantallas: «Solo backend y scripts; ninguna
pantalla» · `issue.md:34`. Por lo mismo no aplican la Regla D ni textos de pantalla.

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-cobro-seguro.test.ts`.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible fuera del repo):** con código real, lo que estos casos protegen no se deshace: un `PUT`
  `canceled` a la suscripción que el cliente paga (C5 lo hace a propósito desde impago, Respuesta RF-21 · P1; C1 y C12
  fijan que fuera de eso no ocurre), un plan activado que no se pagó (C8, C11), una cuenta en mora sin deuda (C3) y correos
  a admins y operadores (C10, C11). Las pruebas usan `MemoryStore`, carpeta temporal, `fetch` simulado (solo
  `https://mp.prueba.test`), un doble de `Correo` y datos inventados; nunca la base, Mercado Pago ni el correo reales.
- **Riesgo de seguridad:** C12–C13 fijan que la anulación no corre para un rol distinto de admin y que la notificación
  pública corta por tamaño antes de la firma. Sin rutas nuevas. Ningún secreto en logs (C7).
- **Nivel esperado: alto** para la tanda (`capabase_core/src/{api,engine,cobro,plataforma,tareas,avisos}/**`,
  `riesgo.reglas_proyecto` de `factory.config.json`, ADR-034, skill `reglas-proyecto` §revisor-riesgo). Este bloque solo con
  la prueba sería bajo; lo sube a alto tocar cualquiera de los cinco archivos de `src` de §4. Nada de `.claude/`, `.github/`
  ni `*.check.mjs`. Sin auto-merge.
- **Choques entre las specs del bloque 2, medidos al reescribir (técnicos, no de producto):**
  - **Alcance cruzado:** `01-spec-RF-18.md` §3 NO manda a RF-21 «anotar el intento al contratar, que `iniciar` devuelva
    `idExterno`, que Mercado Pago ponga `suscripcionExterna` en sus `pago_confirmado`, declarar … en `types.ts` y
    `proveedor.ts`»; `01-spec-RF-21.md` §3 NO manda lo mismo a RF-18 («Anotar el intento tras `iniciar`, la
    `suscripcionExterna` de `iniciar` y de `pago_confirmado`») y su §2 dice que los campos «los agrega RF-18». Ningún SÍ lo
    tiene. Los criterios del bloque 2 lo exigen solo en parte (RF-18 · C11 y C12, la batería); RF-24 · C5 y C6 (bloque 3) y
    C1, C5, C6 y C8 de aquí lo exigen entero. La última línea del SÍ lo deja como red de este bloque; lo sano es que el
    bloque 2 lo construya (se informa al director).
  - **Nombres cruzados:** la versión rehecha de RF-18 usa `intentosCobro` e `IntentoCobro.idExterno` (los de la RF-21
    anterior) y la de RF-21 usa `intentos` con `suscripcionExterna` (los de la RF-18 anterior). `01-spec-RF-18.md` S6 manda
    usar los de RF-21 en todo el bloque: esta spec los usa y C16 lo mide.
  - **Id en la respuesta:** RF-18 · C11 pide el id en el `redirigir` de `iniciar` y RF-21 · C3 fija la respuesta HTTP en
    `{ tipo, url }` con `toEqual`: el id se usa dentro del núcleo y no sale (C1, C5 lo miden).
- **S1** · La Base con el plan de prueba `profesional` hace que pagar `pre-1` (C8) solo active `inicial` si se usa el
  intento: sin el arreglo del punto 1 la cuenta quedaría en `profesional`. Fuente: `issue.md:19` y
  `plataforma/suscripciones.ts:140-143,208`.
- **S2** · «Cuota devuelta» = `payment.status: "refunded"` (por confirmar en `POR_CONFIRMAR_MP`, `01-spec-RF-23.md` S6); su
  `fecha` es la del cobro pagado, así que la regla de la mora falsa la deja pasar (mismo día, `01-spec-RF-23.md` S1).
- **S3** · El rastro de auditoría de cada paso son `eventos_cobro`, `tareas_corridas` y `avisos`: la skill
  `plataforma-datos` no define otro para este proyecto.
- **S4** · En C5, el intento `pre-2` queda con `pagado: true` (RF-18) y `anulado: true` (RF-21 · C5 marca también la pagada);
  `Suscripcion.suscripcionExterna` no cambia al anular (`01-spec-RF-21.md` S4) y la reemplaza el pago de `pre-3` (C6).
  Fuente: `01-spec-RF-21.md` §3 y C5, `01-spec-RF-18.md` §3.

## 7. Preguntas abiertas
Ninguna. INT-1 · P1 la contestó `issue.md:54` y queda aplicada en C5 (con RF-21 · P1). Las preguntas que siguen abiertas en
las specs de los bloques (`01-spec-RF-21.md` P1 y P2, `01-spec-RF-23.md` P1, `01-spec-RF-18.md` P1) no cambian ningún
criterio de aquí (§3 NO).

## 8. Fuera de la Spec
- El intento de cobro, su anulación, la marca `pagado` y `suscripcionExterna` no están en la Spec (RF-18, RF-21, RF-24):
  salen de `issue.md:19-21` y de las Respuestas RF-18 · P3 y RF-21 · P1; la devolución como causa de mora, de `issue.md:22`
  y RF-23 · P1–P2; el 413, de `issue.md:28` y RO-110. Las specs de los bloques ya lo anotan; esta tarea no toca `docs/_md/`.
- Los eventos `operador_pago_sin_plan` y `operador_pago_devuelto` y sus textos no están en la tabla de RF-30: salen de las
  Respuestas RF-18 · P1 y RF-23 · P1, que dejan la fila de la Spec a una sesión aparte.
