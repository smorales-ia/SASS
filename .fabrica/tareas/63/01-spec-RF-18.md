# Spec · tarea 63 · RF-18 · Proveedor de cobro: el plan que se pagó y el tope de la notificación (bloque 2)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Tanda:** bloque 2 «aplicar pagos, contratar y tope de notificación» (RF-18, RF-21) · esta spec cubre solo RF-18.

## 1. Objetivo
El pago confirmado por una pasarela activa el plan que corresponde a la suscripción que se pagó, no el último que se
pidió; un pago que no calza con nada queda registrado sin activar nada. La notificación pública de cobro rechaza con 413
un cuerpo mayor al tope sin leerlo entero y antes de mirar la firma. Lo notan los admins de cada empresa (plan y avisos)
y la plataforma, que deja de leer cuerpos sin tope en una ruta pública.

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-18** (mapa: def. línea 83, §1.6; citada en §1.10 ×3; sin ⚠): `ProveedorCobro`, eventos normalizados
  aplicados «en un solo lugar y una sola vez», «pago confirmado → cobro pagado, estado `activa`, período nuevo y aviso»,
  montos según RN-05 y la batería de contrato que todo adaptador pasa con `fetch` simulado.
- Spec §1.6 · RF-21 (Mercado Pago: `POST /preapproval` crea la suscripción con `transaction_amount` = precio del plan;
  el cobro autorizado pertenece a una suscripción) · RF-24 (el cambio de plan «rige desde el próximo período») · RF-20
  (pago manual que registra el operador). Spec §1.10 · RF-43, RF-44 («Pasa la batería de contrato de RF-18»).
- **Issue** `issue.md:19` (punto 1, «Plan equivocado»: comparar el monto pagado con el plan; se activa el plan de la
  suscripción pagada; un pago que no calza con ningún intento se registra, no activa nada y avisa a los operadores) ·
  `issue.md:21` (punto 3: el id externo de la suscripción pagada queda guardado) · `issue.md:28` (413 sin leer el cuerpo
  entero, también la notificación pública antes de validar la firma) · `issue.md:34` (`fetch` simulado, batería de
  contrato ampliada, `POR_CONFIRMAR_MP`, `payment.status`, `sumDecimals`/`equalDecimals`, sin dependencias nuevas, solo
  backend). Sin «Respuestas» (`issue.md:36` vacía).
- Recepción de la tanda, Duda 2: el 413 de la notificación pública va en este bloque; el de las demás rutas que reciben
  archivos o avisos, en el bloque 4 con RF-22. Duda 3: el texto del 413 sale del núcleo, no se inventa.
- RO-110 (`docs/brain/reglas/capa-servidor.md:13`: todo cuerpo de internet se acota antes de leerlo; el tope por
  `content-length` no cubre un envío por partes) · RO-118 (sesión y rol por ruta; aquí no hay rutas nuevas) · RO-106 ·
  RO-99 (`docs/brain/reglas/tests.md:5`: quien cambia un comportamiento lista las pruebas viejas que lo cuentan) ·
  RO-86 (datos inventados) · ADR-034 (módulo `cobro` propio, riesgo alto) · ADR-002 (el cambio va al núcleo).
- Spec hermana leída: la RF-18 de la tanda #22 (`01-spec-RF-18.md` de #22, construida; su §8 dejó «Comparar el monto
  pagado con el precio del plan: la Spec no lo pide», que este issue ahora pide con palabras). Con Grep `→ #63` y
  `→ RF-18` en las specs de las demás tareas no hay nada que otras specs dejen a esta. Las demás specs de la tanda #63 aún
  no existen.
- **Código medido (FA-48), 22-dic-2026:**
  - `cobro/aplicar.ts:80-99`: el pago confirmado llama `suscripciones.pagoConfirmado`, que pasa `planProximo` a
    `planId` sin mirar el monto ni qué suscripción se pagó (`plataforma/suscripciones.ts:140-143`): la premisa del punto 1
    es cierta.
  - `cobro/contratar.ts:46-48`: tras `iniciar` solo se fija `planProximo`; no queda registro de qué suscripción externa
    se creó ni para qué plan. `InicioCobro` (`cobro/proveedor.ts:15`) no trae id externo; `EventoCobro.pago_confirmado`
    (`proveedor.ts:29`) tampoco trae la suscripción pagada.
  - `cobro/mercadopago.ts:200-210`: `iniciar` descarta el `id` de `POST /preapproval`; `eventosDeCobro` ya lee
    `preapproval_id` (`campoCobro.suscripcion`, línea 50) solo para hallar la empresa. `payment.status` **ya está hecho**
    (`POR_CONFIRMAR_MP.campoCobro`, líneas 44-52): no se toca.
  - `api/handler.ts:182-191`: la notificación corta por `content-length` con **400** «La notificación es demasiado
    grande» (`TOPE_NOTIFICACION` = 64 KiB, línea 75) y, sin esa cabecera, lee el cuerpo entero con `req.text()`.
  - `cobro/contrato.test-kit.ts`: seis casos; ninguno exige la suscripción pagada. Lo usan
    `capabase_core/test/cobro-contrato.test.ts:171` («ensayo bueno») y `capabase_core/test/cobro-mercadopago.test.ts:817`.
  - Pruebas viejas que aplican un pago de Mercado Pago sin contratar antes (RO-99): `cobro-mercadopago.test.ts` › «C14 ·
    pago confirmado una sola vez aunque llegue repetido» (línea 481) y las que notifican un pago con `rutasCobro`;
    `integracion-cobro.test.ts` contrata primero (`POST /preapproval` simulado responde `id: "pre-1"`, línea 128).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Interfaz (`cobro/proveedor.ts`): el resultado `{ tipo: "redirigir" }` de `iniciar` trae además `suscripcionExterna`
  (id de la suscripción que creó la pasarela) y `pago_confirmado` trae `suscripcionExterna?` (la suscripción a la que
  pertenece el pago). `manual` no cambia (`instrucciones`, sin suscripción externa).
- Intentos (`cobro/contratar.ts`, `plataforma/suscripciones.ts`, `types.ts`): cuando `iniciar` responde `redirigir` con
  `suscripcionExterna`, la suscripción de la empresa suma un intento `{ suscripcionExterna, planId, monto, proveedor }`
  (`monto` = `precioMensual` del plan tal como se mandó, texto), en el mismo registro de `suscripciones` (sin colección
  nueva), junto con el `planProximo` de hoy. La respuesta de `POST account/subscribe` no cambia: solo `tipo` y `url`.
- Plan pagado (`cobro/aplicar.ts`, `plataforma/suscripciones.ts`), para un `pago_confirmado` con `suscripcionExterna` de
  un proveedor que no es `manual`:
  - si es la suscripción ya pagada de la cuenta (`Suscripcion.suscripcionExterna`): renovación. Si hay `planProximo` y el
    monto es igual (`equalDecimals`) a su precio, pasa a `planId`; si no, y el monto es igual al precio del `planId`, el
    plan no cambia (y `planProximo` queda); si no es igual a ninguno, no calza;
  - si no, y es la de un intento de la cuenta cuyo `monto` es igual (`equalDecimals`) al pagado: `planId` = el plan del
    intento, sin `planProximo`, y `Suscripcion.suscripcionExterna` = la pagada;
  - en los dos casos sigue lo de hoy: cobro pagado, período nuevo, `proveedor`, estado y avisos (`pago_recibido` con el
    plan activado; `cuenta_reactivada` al salir de `impago` o `cancelacion`).
- No calza (`issue.md:19`): el pago queda en `eventos_cobro` y como cobro `pagado` de la empresa, y la suscripción no
  cambia en nada (plan, estado, período, `planProximo`, mora); no sale `pago_recibido` ni `cuenta_reactivada` (S4).
- Sin `suscripcionExterna` en el evento (manual, o un adaptador de prueba antiguo): como hoy (S3).
- Adaptador Mercado Pago, lo justo para la interfaz: `iniciar` devuelve `suscripcionExterna` = `id` de la respuesta de
  `POST /preapproval` (sin `id`, lanza y `contratar` no deja efectos); cada `pago_confirmado` (notificación y
  `sincronizar`) lleva `suscripcionExterna` = `preapproval_id` del cobro autorizado.
- Batería de contrato ampliada (`cobro/contrato.test-kit.ts`): «contratar redirige» exige `suscripcionExterna` no vacía;
  «notificación válida…» y «sincronizar recupera un pago perdido» exigen que el `pago_confirmado` traiga la
  `suscripcionExterna` que informó el simulador (el arnés suma ese dato a `pagoInformado` y `pagoPerdido`). Mismos seis
  casos, mismos nombres y orden. Los arneses de «ensayo bueno» y de Mercado Pago se completan.
- Tope de la notificación (`api/handler.ts`, `POST cobro/:proveedor/notificacion`): un cuerpo de más de
  `TOPE_NOTIFICACION` (65 536 bytes) responde **413** `{"error":"La notificación es demasiado grande"}` (texto que ya
  tiene el núcleo, `handler.ts:185`), con o sin `content-length`, sin leer más allá del trozo que supera el tope y antes
  de llamar a `procesarNotificacion` (es decir, antes de validar la firma). Un cuerpo de hasta el tope llega íntegro a
  `procesarNotificacion` como hoy.
- Pruebas viejas que cambian por esto (RO-99): las de Mercado Pago que aplican un pago sin intento contratan antes o
  siembran el intento, sin cambiar lo que miden.

**NO**
- Al volver a contratar en prueba o suspendida, anular la suscripción anterior sin pagar antes de crear otra (punto 2,
  «Doble cobro», `issue.md:20`) (→ RF-21 de esta tanda, bloque 2 · Spec §1.6 RF-21). Ver P3.
- Que cambiar, cancelar y reanudar actúen sobre `Suscripcion.suscripcionExterna` en vez de buscar por
  `external_reference` (punto 3, `issue.md:21`) (→ RF-24 de esta tanda, bloque 3 · Spec §1.6 RF-24). Aquí solo se guarda
  el id.
- Devoluciones, contracargos, cancelación hecha en Mercado Pago, cuentas suspendidas en la tarea `cobros` y mora falsa
  por un rechazo antiguo (puntos 4-6, `issue.md:22-24`) (→ RF-23 de esta tanda, bloque 3 · Spec §1.6 RF-23), y sus casos
  en la batería.
- El 413 de las demás rutas que reciben archivos o avisos (`exigirLargo`, `POST jobs/:id/files`) (→ RF-22 de esta tanda,
  bloque 4 · recepción, Duda 2).
- El aviso a los operadores de un pago que no calza: el catálogo de RF-29/RF-30 no tiene ese evento ni su texto (P1).
- Cambiar `POR_CONFIRMAR_MP`, la firma, el corte de 10 s o `payment.status` de Mercado Pago (ya hecho, §2).
- El cobro `manual` (`cobro/manual.ts`), `POST plataforma/orgs/:id/payments`, los textos y el catálogo de avisos
  (`avisos/textos.ts`, `avisos/catalogo.ts`), el SDK `capabase_core/src/client.ts`, pantallas,
  `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas, una colección nueva y refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/proveedor.ts` | modificar | `suscripcionExterna` en el `redirigir` de `InicioCobro` y en `pago_confirmado` |
| `capabase_core/src/cobro/contratar.ts` | modificar | registrar el intento tras `iniciar`; responder solo `tipo` y `url` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | plan pagado, renovación y «no calza» con `equalDecimals` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | intentos, `suscripcionExterna` y el plan que pasa el pago, dentro del mismo `update` |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.intentos?` y `Suscripcion.suscripcionExterna?` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `suscripcionExterna` en `iniciar`, en la notificación y en `sincronizar` |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | los tres casos exigen la suscripción pagada; arnés con `suscripcionExterna` |
| `capabase_core/src/api/handler.ts` | modificar | 413 de la notificación con y sin `content-length`, antes de `procesarNotificacion` |
| `capabase_core/test/cobro-plan-pagado.test.ts` | crear | pruebas de C1–C9 |
| `capabase_core/test/cobro-notificacion-tope.test.ts` | crear | pruebas de C14–C17 |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | arnés «ensayo bueno» con `suscripcionExterna`; pruebas de C12 y C13 |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | pruebas de C10 y C11; arnés de la batería; los casos que pagan sin intento contratan o siembran el intento (RO-99) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | solo si un caso deja de calzar (monto o intento): se ajusta la preparación, no lo que mide (RO-99) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de
pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86): empresa A «Empresa Prueba» con un admin (`admin@prueba.test`, correo
confirmado) y un editor, perfil de facturación completo; planes `inicial` «Inicial» (`precioMensual: "49000"`) y
`profesional` «Profesional» (`precioMensual: "99000"`); reloj fijo en `2026-12-21T15:00:00.000Z`; `Correo` simulado; «el
simulado» = un `ProveedorCobro` con `id: "ensayo"` pasado como `CapabaseConfig.cobro`, cuyo `iniciar` responde en la
llamada n.º k `{ tipo: "redirigir", url: "https://pago.prueba.test/k", suscripcionExterna: "sus-ext-k" }`.
**P(s, m, id)** = `{ tipo: "pago_confirmado", orgId: <A>, idExterno: id, monto: m, moneda: "CLP", fecha: "2026-12-21",
periodo: "2026-12", suscripcionExterna: s }`. «Contratar inicial y luego profesional» = el admin hace `POST
/api/account/subscribe` con `{ "planId": "inicial" }` y después con `{ "planId": "profesional" }`, con A en `prueba`.

- **C1** · Dado A en `prueba` sin intentos · Cuando el admin contrata inicial y luego profesional · Entonces las dos
  respuestas son 200 con cuerpo igual (`toEqual`) a `{ tipo: "redirigir", url: "https://pago.prueba.test/1" }` y
  `{ tipo: "redirigir", url: "https://pago.prueba.test/2" }`; la suscripción de A sigue `prueba`, con `planProximo:
  "profesional"` e `intentos` igual a `[{ suscripcionExterna: "sus-ext-1", planId: "inicial", monto: "49000", proveedor:
  "ensayo" }, { suscripcionExterna: "sus-ext-2", planId: "profesional", monto: "99000", proveedor: "ensayo" }]`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C1 · contratar deja el intento y no lo muestra»
- **C2** · Dado A tras contratar inicial y luego profesional · Cuando se llama `app.cobro.aplicar("ensayo",
  [P("sus-ext-1", "49000", "pago-1")])` · Entonces la suscripción queda `activa` con `planId: "inicial"`, sin
  `planProximo`, con `suscripcionExterna: "sus-ext-1"`, `periodoInicio: "2026-12-21T15:00:00.000Z"` y `periodoFin:
  "2027-01-21T15:00:00.000Z"`; los cobros de A son exactamente uno (`pagado`, `idExterno: "pago-1"`); los 2 avisos
  `pago_recibido` del admin tienen un cuerpo que contiene «por el plan Inicial de Empresa Prueba»
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C2 · pagar el primer enlace activa el plan barato»
- **C3** · Dado A tras contratar inicial y luego profesional · Cuando se aplica `P("sus-ext-2", "99000", "pago-2")` con
  el simulado · Entonces la suscripción queda `activa` con `planId: "profesional"`, sin `planProximo` y con
  `suscripcionExterna: "sus-ext-2"`; los `pago_recibido` contienen «por el plan Profesional de Empresa Prueba»
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C3 · pagar el segundo enlace activa el plan caro»
- **C4** · Dado A tras contratar inicial y luego profesional, en tres casos aparte · Cuando se aplica, con el simulado,
  (a) `P("sus-ext-9", "49000", "pago-9")` (suscripción sin intento), (b) `P("sus-ext-1", "99000", "pago-8")` (monto que no
  es el del intento) y (c) `P("sus-ext-1", "49000", "pago-7")` en otra A en `prueba` que nunca contrató · Entonces en los
  tres la suscripción de A es igual (`toEqual`) a la de antes de aplicar; los cobros de A son exactamente uno, con
  `estado: "pagado"`, `proveedor: "ensayo"` y el `idExterno` del caso; `eventos_cobro` tiene `ensayo:<idExterno>`; los
  avisos de A no tienen `pago_recibido` ni `cuenta_reactivada`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C4 · un pago que no calza se registra y no activa nada»
- **C5** · Dado A en `prueba` con el plan `inicial` cambiado a `precioMensual: "49000.00"` antes de contratar inicial ·
  Cuando se aplica `P("sus-ext-1", "49000", "pago-1")` con el simulado · Entonces la suscripción queda `activa` con
  `planId: "inicial"` (el monto se compara con `equalDecimals`, no como texto)
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C5 · el monto se compara con equalDecimals»
- **C6** · Dado A `activa` con `planId: "inicial"`, `suscripcionExterna: "sus-ext-1"` y sin `planProximo` y, en otro
  caso, A `suspendida` con `suspendidaPor: "impago"` y lo mismo · Cuando se aplica `P("sus-ext-1", "49000", "pago-3")`
  con el simulado · Entonces en los dos la suscripción queda `activa`, `planId: "inicial"`, `periodoInicio:
  "2026-12-21T15:00:00.000Z"` y `periodoFin: "2027-01-21T15:00:00.000Z"`; en el segundo, los avisos de A tienen además 2
  `cuenta_reactivada` del admin
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C6 · la renovación de la suscripción pagada mantiene el plan»
- **C7** · Dado A `activa` con `planId: "inicial"`, `suscripcionExterna: "sus-ext-1"` y `planProximo: "profesional"` ·
  Cuando se aplica `P("sus-ext-1", "99000", "pago-4")` y, en otro caso igual, `P("sus-ext-1", "49000", "pago-5")` ·
  Entonces en el primero queda `planId: "profesional"` sin `planProximo`; en el segundo queda `planId: "inicial"` con
  `planProximo: "profesional"`; en los dos, `activa` con `periodoInicio: "2026-12-21T15:00:00.000Z"`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C7 · el cambio de plan rige cuando se cobra su precio»
- **C8** · Dado A en `prueba` con `planProximo: "inicial"` y sin intentos · Cuando se aplica un `pago_confirmado` sin
  `suscripcionExterna` (`P` sin ese campo, `idExterno: "pago-6"`), una vez con `"ensayo"` y, en otra A igual, con
  `"manual"` · Entonces en los dos queda `activa` con `planId: "inicial"` y sin `planProximo`, como antes del cambio
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C8 · un evento sin suscripción externa sigue como antes»
- **C9** · Dado A en `prueba` y el simulado cuyo `iniciar` responde `{ tipo: "instrucciones", texto: "x" }` · Cuando el
  admin hace `POST /api/account/subscribe` con `{ "planId": "inicial" }` · Entonces responde 200 y la suscripción de A no
  tiene `intentos`
  · **Verifica:** `capabase_core/test/cobro-plan-pagado.test.ts` › «C9 · sin suscripción externa no hay intento»
- **C10** · Dado el adaptador Mercado Pago con `fetch` simulado donde `POST /preapproval` responde `{ id: "pre-1",
  init_point: "https://www.mercadopago.cl/pagar/pre-1" }` y el cobro autorizado `PAGO-ABC` trae `preapproval_id: "pre-1"`
  y `payment.status: "approved"` · Cuando se llama `iniciar`, `procesarNotificacion` con una notificación firmada de
  `PAGO-ABC` y `sincronizar` · Entonces `iniciar` devuelve `suscripcionExterna: "pre-1"` y los dos `pago_confirmado`
  traen `suscripcionExterna: "pre-1"`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C10 · Mercado Pago informa la suscripción pagada»
- **C11** · Dado un motor con Mercado Pago y `fetch` simulado donde `POST /preapproval` responde solo `{ init_point:
  "https://www.mercadopago.cl/pagar/x" }` (sin `id`), A en `prueba` · Cuando el admin hace `POST /api/account/subscribe`
  con `{ "planId": "inicial" }` · Entonces responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos
  segundos."}` y la suscripción de A es igual (`toEqual`) a la de antes (sin `planProximo` ni `intentos`)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C11 · sin id de suscripción no se contrata»
- **C12** · Dado el arnés «ensayo bueno» completado con `suscripcionExterna` y el de Mercado Pago · Cuando corre
  `pnpm --filter @capabase/core exec vitest run cobro-contrato cobro-mercadopago` · Entonces termina con 0 fallos y la
  salida lista bajo «ensayo bueno» y bajo «mercadopago» los seis casos de la batería con sus nombres de siempre
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C12 · la batería ampliada pasa con los dos arneses» y ese comando
- **C13** · Dado el «ensayo bueno» con un solo defecto por variante · Cuando se corre el caso indicado de `casosContrato`
  · Entonces el `correr()` rechaza: (a) `iniciar` responde `redirigir` sin `suscripcionExterna` → «contratar redirige»;
  (b) la notificación válida devuelve el `pago_confirmado` sin `suscripcionExterna` → «notificación válida se confirma
  consultando y se aplica una vez»; (c) la devuelve con `suscripcionExterna: "otra"` → el mismo caso; (d) `sincronizar`
  devuelve el pago perdido sin `suscripcionExterna` → «sincronizar recupera un pago perdido»
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C13 · la batería exige la suscripción pagada»
- **C14** · Dado un motor con el simulado (espía en `procesarNotificacion`) y A en `prueba` · Cuando se hace `POST
  /api/cobro/ensayo/notificacion` con un cuerpo de 65 537 bytes y su `content-length` · Entonces responde 413 con
  `{"error":"La notificación es demasiado grande"}`; `procesarNotificacion` no se llamó; `eventos_cobro` sigue vacía
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C14 · un cuerpo mayor al tope responde 413»
- **C15** · Dado el motor de C14 y un cuerpo `ReadableStream` sin `content-length` (`duplex: "half"`) que entrega 13
  trozos de 16 384 bytes, uno por cada `pull`, y cuenta los `pull` · Cuando se hace el mismo `POST` · Entonces responde 413
  con `{"error":"La notificación es demasiado grande"}`, `procesarNotificacion` no se llamó y el contador de `pull` es 8
  o menos (de 13)
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C15 · sin content-length corta sin leer todo»
- **C16** · Dado el motor de C14 con `procesarNotificacion` que devuelve `[]` · Cuando se hace el `POST` con un cuerpo de
  exactamente 65 536 bytes con su `content-length` y, aparte, con un `ReadableStream` sin `content-length` de 3 trozos de
  16 384 bytes · Entonces los dos responden 200 y `procesarNotificacion` recibió en cada uno un `cuerpo` igual (largo y
  texto) al enviado
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C16 · hasta el tope el cuerpo llega entero»
- **C17** · Dado un motor con Mercado Pago (variables `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `CAPABASE_APP_URL` con
  valores inventados de prueba) y `globalThis.fetch` cambiado por un espía · Cuando se hace `POST
  /api/cobro/mercadopago/notificacion?data.id=PAGO-1&type=subscription_authorized_payment` con `x-signature:
  ts=1,v1=00` (inválida) y un cuerpo de 70 000 bytes, una vez con `content-length` y otra como `ReadableStream` sin él ·
  Entonces las dos responden 413 (no 401) con `{"error":"La notificación es demasiado grande"}` y el espía de `fetch` no
  se llamó
  · **Verifica:** `capabase_core/test/cobro-notificacion-tope.test.ts` › «C17 · el tope va antes de la firma»
- **C18** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando corren `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck` y `pnpm --filter
  capausuario_nicho_juridico test` desde la raíz · Entonces los tres salen con código 0 (incluidas
  `cobro-proveedor.test.ts` sin cambios, `cobro-morosidad.test.ts`, `cobro-cambios.test.ts` y `aislamiento.test.ts`)
  · **Verifica:** esos tres comandos y su código de salida

Regla D (botón en vuelo, gerundio) y mensajes de pantalla: no aplican, la tanda no trae pantallas (`issue.md:34`, «Solo
backend y scripts; ninguna pantalla»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** `aplicar` escribe en `cobros`, `suscripciones`, `eventos_cobro` y `avisos`, y `contratar` en
  `suscripciones`; un error activa un plan que no se pagó o deja sin activar uno pagado, y un correo enviado no se
  deshace. Las pruebas usan stores en memoria o temporales, `Correo` simulado y `fetch` simulado; nunca la base ni
  Mercado Pago reales. Un pago que no calza queda como cobro `pagado` sin plan: el operador lo ve en la consola (S4).
- **Riesgo de seguridad:** la notificación es pública; el 413 por flujo evita leer en memoria un cuerpo sin tope antes
  de la firma (RO-110). Ninguna ruta nueva. `suscripcionExterna` no sale en la respuesta de `account/subscribe` (C1).
- **Riesgo de regresión:** cambia lo que activa un pago de Mercado Pago: pruebas viejas que pagan sin contratar se
  ajustan (§4, RO-99). Un adaptador nuevo (RF-43, RF-44) tendrá que informar la suscripción pagada: lo exige la batería.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/cobro/**` y
  `capabase_core/src/plataforma/**` (ADR-034, `factory.config.json` → `riesgo.reglas_proyecto`, skill `reglas-proyecto`
  §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · «Intento» (`issue.md:19`) = cada `iniciar` que respondió `redirigir` con una suscripción externa; se guarda en
  el registro de `suscripciones` de la empresa para no abrir una colección por empresa nueva (RO-106, `aislamiento.test.ts`
  `POR_EMPRESA`). Un intento que RF-21 anule (punto 2) sigue contando: si igual llega su pago, se activa su plan, como
  pide el ejemplo de `issue.md:19`.
- **S2** · «Comparar el monto pagado con el plan» = `equalDecimals` entre el monto del evento y el precio que se mandó
  al proveedor (el del intento) o, en una renovación, el de `planProximo` y el de `planId` (RF-24: el cambio rige desde el
  próximo período, cuando la pasarela cobra el precio nuevo).
- **S3** · Un `pago_confirmado` sin `suscripcionExterna` sigue como hoy: así llegan los del operador (`manual`, RF-20) y
  los de las pruebas viejas del simulado (RO-99). Todo adaptador de pasarela la informa: lo exige la batería (C13).
- **S4** · «Se registra» (`issue.md:19`) = un cobro `pagado` en la empresa más su registro en `eventos_cobro`; no sale
  `pago_recibido` porque el plan del aviso no se sabe y el issue dice «no activa nada». Ver P2.
- **S5** · Sin `id` en la respuesta de `POST /preapproval` no se contrata (C11): mandar a pagar algo que después no
  puede calzar dejaría al cliente pagando sin plan. El mensaje es el 500 genérico del núcleo (`handler.ts:484`).
- **S6** · El texto del 413 es el que el núcleo ya tiene para este caso (`handler.ts:185`); solo cambia el código, que
  `issue.md:28` fija en 413 (recepción, Duda 3).

## 7. Preguntas abiertas
- P1 · ¿Qué aviso reciben los operadores cuando llega un pago que no calza con ningún intento (`issue.md:19`)? El
  catálogo de RF-29/RF-30 no tiene ese evento. Propuesta: evento `operador_pago_sin_plan`, a operadores, solo correo,
  asunto «Pago sin plan asociado», cuerpo «{empresa} pagó {monto} y el pago no corresponde a ningún plan pedido. Revísalo
  en la consola: {enlace}.». Hasta la respuesta no se construye (no se inventa un texto) · **Bloquea:** no (el resto de
  RF-18 se construye; el aviso entra al reescribir la spec con la respuesta) · **Se resuelve con:** Spec §1.7 RF-29 y
  RF-30, respuesta de smorales-ia.
- P2 · Un pago que no calza, ¿manda igual `pago_recibido` a los admins (con qué plan) o solo queda registrado (S4)? ·
  **Bloquea:** no (S4) · **Se resuelve con:** `issue.md:19`, respuesta de smorales-ia.
- P3 · El punto 2 (`issue.md:20`) queda para la spec de RF-21 de esta tanda (`01-spec-RF-21.md`), que aún no existe: al
  escribirla tiene que tomarlo en su SÍ, usando los intentos de S1, o queda sin dueño · **Bloquea:** no (para RF-18) ·
  **Se resuelve con:** la spec de RF-21 y la de integración (INT-1).

## 8. Fuera de la Spec
- El aviso a los operadores de un pago que no calza: el issue lo pide (`issue.md:19`) y la Spec no tiene el evento ni
  su texto (P1).
- Mostrar al operador los pagos que no calzan en una lista propia de la consola: ni el issue ni la Spec lo piden.
