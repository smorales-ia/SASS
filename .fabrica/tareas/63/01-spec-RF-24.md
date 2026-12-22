# Spec · tarea 63 · RF-24 · Cambiar, cancelar y reanudar sobre la suscripción pagada (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63 (tanda, `· solo RF-24`, reescrita con «Respuestas»)

## 1. Objetivo
Con Mercado Pago, cambiar de plan, cancelar, reanudar y el cierre de la cancelación al fin del período hoy hacen su `PUT`
sobre la primera preaprobación no cancelada que devuelve la búsqueda por `external_reference`, que puede ser un intento de
contratar que el admin abandonó sin pagar. Tras este cambio las cuatro acciones actúan sobre la suscripción pagada (el id
que el bloque 2 deja guardado al aplicar su pago) y, si no hay ninguna suscripción pagada que ubicar, las rutas responden
409 sin tocar la cuenta. Afecta al admin de cada empresa que paga con Mercado Pago (todos los nichos).

## 2. Contexto (fuentes)
- **RF-24** (Spec §1.6): `change-plan` con `PUT /preapproval/{id}` y el nuevo `auto_recurring.transaction_amount`; `cancel`
  con `status: "paused"`; al llegar a `periodoFin` la tarea pone `status: "canceled"`; `resume` con `status: "authorized"`.
  Sin ⚠ en el mapa.
- **RF-18** (Spec §1.6): `ProveedorCobro`, eventos aplicados en un solo lugar (`cobro/aplicar.ts`) y la **batería de
  contrato** (`capabase_core/src/cobro/contrato.test-kit.ts`): «cambiar, cancelar y reanudar llaman a lo que corresponde».
- **RF-21** (Spec §1.6): adaptador `mercadopago`, `external_reference` = id de la empresa, búsqueda
  `GET /preapproval/search?external_reference=<id de la empresa>` y la tabla única de lo que se confirma en el entorno de
  prueba (`POR_CONFIRMAR_MP`).
- **Pedido** (`issue.md`, cuerpo): línea 21, punto 3 «Cancelación errada: cambiar, cancelar y reanudar actúan sobre la
  suscripción pagada (su id externo guardado), nunca sobre un intento abandonado (`cobro/mercadopago.ts`)»; línea 34: la
  nube no llega a Mercado Pago, `fetch` simulado, batería de contrato de RF-18 ampliada con estos casos, lo que dependa de
  confirmar un campo de la API en `POR_CONFIRMAR_MP`, sin dependencias nuevas, ninguna pantalla.
- **Respuestas** (`issue.md` §Respuestas, de smorales-ia, 22-dic-2026):
  - `RF-24 · P1` (línea 49): la cancelación que hace el cliente dentro de Mercado Pago y la de un intento abandonado quedan
    las dos en RF-23; «Que se cancele un intento abandonado se registra y no cambia la cuenta». → §3 NO.
  - `RF-24 · P2` (línea 50): sin suscripción pagada que ubicar, «409 "No encontramos una suscripción activa para cambiar.
    Vuelve a contratar un plan.", sin cambios en la cuenta». → C4 y C10 (antes 500 genérico).
  - `RF-21 · P1` (línea 44) y `RF-23 · P3` (línea 47) no cambian esta spec: anular la pagada al recontratar desde
    `suspendida (impago)` es de RF-21; leer en `sincronizar` el estado de la suscripción pagada es de RF-23.
- Referencia no normativa (manda la Spec): `capa_estructura_sass/referencias/mercadopago-suscripciones.md` línea 13
  (la suscripción pagada queda en estado `authorized`) y líneas 32-34 (Pausar, Reactivar, Cancelar).
- **ADR-034** (capa estructural propia, `cobro` de riesgo alto) · **ADR-002** (todo en el núcleo) · **RO-99** (un cambio
  que solo agrega no rompe pruebas viejas: aquí se cambia una expectativa vieja a propósito, §4) · **RO-86** (datos
  inventados).
- Skills de proyecto: `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`: gana sobre la regla de pruebas
  co-ubicadas de `spec-factory`, se reporta; un `HttpError` sale con su status y su texto, `api/handler.ts:482`).
- Código medido (FA-48), 22-dic-2026, rama de la tanda:
  - `capabase_core/src/cobro/mercadopago.ts:136-140`: `cambiar` toma
    `buscarSuscripciones(sus.orgId).find((p) => p.status !== "cancelled" && …)` y, si no halla nada, lanza un `Error`
    simple («Mercado Pago no tiene una suscripción vigente de esta empresa», que el handler vuelve 500); las líneas 213-217
    lo usan para `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion`. Un intento `pending` que aparece primero
    recibe el `PUT`. La premisa del issue se cumple: RF-24 está construido y el defecto existe.
  - El adaptador ya lanza `HttpError` (`mercadopago.ts:22, 177`); el handler responde `{"error":<texto>}` con su status
    (`api/handler.ts:482`).
  - `cobro/cambios.ts` llama al proveedor antes del cambio local (líneas 85, 93, 102 y 113): si el proveedor lanza, la
    suscripción queda igual. No cambia.
  - Pruebas viejas que miden la búsqueda: `test/cobro-mercadopago.test.ts:610-629` («C21», sin id guardado: sigue igual por
    S2), `test/cobro-cambios.test.ts:331-340` («C8», `PUT` que falla → 500: sigue igual) y
    `test/integracion-cobro.test.ts:377` (el `PUT` va precedido del `GET` de búsqueda tras el pago de `pre-1`: con el id
    guardado ya no hay búsqueda, §4).
- **Specs hermanas leídas** (`.fabrica/tareas/63/`): `01-spec-RF-18.md` (su SÍ «Plan pagado» guarda
  `Suscripcion.suscripcionExterna` al aplicar el pago, C2, C3 y C10; su NO deja a RF-24 que cambiar, cancelar y reanudar
  usen ese id), `01-spec-RF-21.md` (declara `Suscripcion.suscripcionExterna` en `types.ts` y pone `suscripcionExterna` en el
  `pago_confirmado`, C10; su NO deja lo mismo a RF-24), `01-spec-RF-23.md` (su SÍ toma la cancelación del cliente en la
  pasarela, con el intento abandonado que «solo queda registrado», C10, y el cierre sin `PUT` de una suscripción ya
  cancelada, C13 y C14) y `01-spec-INT-1.md` (§6 marca el choque entre la C2 anterior de esta spec y RF-23 · C13: resuelto
  aquí contando solo `PUT`). Grep `→ #63` / `RF-24 de esta tanda`: lo que otras specs dejan a esta está en el SÍ.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion` del adaptador de Mercado Pago, con
  `Suscripcion.suscripcionExterna` guardado: un solo `PUT /preapproval/<suscripcionExterna>` con el mismo cuerpo de hoy, sin
  `GET` de búsqueda (`issue.md:21`).
- Sin `suscripcionExterna` (suscripción pagada antes de este cambio): la búsqueda de hoy, pero el `PUT` va solo a una
  preaprobación con `status` `authorized` o `paused`, valores que viven en `POR_CONFIRMAR_MP`; nunca a una `pending` ni a una
  cancelada (S2).
- Sin `suscripcionExterna` y sin ninguna preaprobación `authorized` ni `paused`: `cambiarPlan`, `cancelar` y `reanudar`
  rechazan sin `PUT` con un error de status 409 y texto «No encontramos una suscripción activa para cambiar. Vuelve a
  contratar un plan.»; `POST account/change-plan`, `account/cancel` y `account/resume` responden ese 409 y la suscripción
  local queda igual (Respuesta `RF-24 · P2`). `cerrarCancelacion` en ese caso tampoco hace `PUT` a un intento.
- Batería de contrato: el caso «cambiar, cancelar y reanudar llaman al proveedor» exige además que ninguna petición de
  esas tres acciones use el intento abandonado que declara el arnés (`ArnesContrato.intentoAbandonado`, una parte de la
  URL). Los dos arneses lo declaran y el de ensayo de `cobro-contrato.test.ts` suma una variante con ese defecto
  (`issue.md:34`).

**NO**
- Guardar el id de la suscripción pagada: el campo `Suscripcion.suscripcionExterna` en `types.ts`, el `suscripcionExterna`
  del `pago_confirmado` (notificación y `sincronizar`) y escribirlo al aplicar el pago (→ #63 RF-18, bloque 2 · Spec §1.6
  RF-18 · `01-spec-RF-18.md` §3 SÍ «Plan pagado», C2, C3 y C10; el campo lo declara también `01-spec-RF-21.md` §3).
  Esta spec solo lo lee; `types.ts`, `proveedor.ts`, `aplicar.ts` y `plataforma/suscripciones.ts` no se tocan aquí.
- Qué plan activa un pago, el pago que no calza con ningún intento y los intentos (punto 1, `issue.md:19` → #63 RF-18 y
  RF-21, bloque 2 · Spec §1.6).
- Anular la suscripción anterior al volver a contratar, también la pagada desde `suspendida (impago)` (punto 2,
  `issue.md:20`, Respuesta `RF-21 · P1` → #63 RF-21, bloque 2 · Spec §1.6 RF-21 · `01-spec-RF-21.md` §3 SÍ).
- La cancelación hecha por el cliente dentro de Mercado Pago y la de un intento abandonado (se registra y no cambia la
  cuenta), devolución o contracargo, la tarea `cobros` con las suspendidas por impago, la mora falsa y el cierre sin `PUT`
  de una suscripción ya cancelada en el proveedor (puntos 4, 5 y 6, `issue.md:22-24`, Respuesta `RF-24 · P1` → #63 RF-23,
  bloque 3 · Spec §1.6 RF-23 · `01-spec-RF-23.md` §3 SÍ, C10, C13 y C14).
- Qué pasa con la cuenta cuando la tarea `cobros` no puede cerrar una cancelación sin suscripción pagada que ubicar: la
  Respuesta `RF-24 · P2` habla de la respuesta de las rutas; la tarea sigue como hoy (lo anota como error) salvo lo que
  RF-23 cambie.
- Las reglas, textos y orden de comprobaciones de `change-plan`, `cancel` y `resume`, el cierre por la tarea y su
  `cuenta_suspendida`: ya construidos (#22) y no cambian; `cobro/cambios.ts` no se toca (el 409 sale del adaptador como
  `HttpError`).
- Mostrar `suscripcionExterna` en `GET account` (RF-11 no lo lista) o en una pantalla; el SDK y `CONTRATO-UI.md`.
- El valor `"canceled"` del `PUT` de cierre y el `"cancelled"` que lee `eventosDeSuscripcion`: no cambian (los fija la
  Spec RF-24 y la referencia; S3).
- Topes 413, tareas cada hora, día en America/Santiago, `nuevo-nicho.mjs` y alta de operador (→ #63 bloques 1, 2, 4 y 5 ·
  `00-recepcion.md` §Bloques de la tanda).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `cambiar` usa `suscripcionExterna` y, sin él, solo una preaprobación `authorized` o `paused` (estados en `POR_CONFIRMAR_MP`); sin ninguna, `HttpError(409, …)` con el texto de la Respuesta `RF-24 · P2` |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | `ArnesContrato.intentoAbandonado` y la comprobación en el caso «cambiar, cancelar y reanudar llaman al proveedor» |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | casos C1 a C4 y C7; el arnés de la batería (línea 755 y siguientes) con `suscripcionExterna` e `intentoAbandonado` |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | el arnés de ensayo declara `intentoAbandonado`; variante con ese defecto (C8) |
| `capabase_core/test/cobro-cambios.test.ts` | modificar | casos C5, C6, C9 y C10 de punta a punta (rutas, notificación firmada y tarea `cobros`) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | línea 377: tras el pago de `pre-1` el `PUT` de `change-plan` ya no va precedido de la búsqueda (C11) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de
pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados: empresa `org_prueba` «Empresa Prueba» (en `cobro-cambios.test.ts`, la empresa A de sus
datos comunes, con `inicial` a `"29000"` y `profesional` a `"49000"`); `MP_API_URL=https://mp.prueba.test`,
`MP_ACCESS_TOKEN=token-de-prueba`, `MP_WEBHOOK_SECRET=secreto-falso-de-prueba`; `fetch` global simulado que anota cada
llamada, responde 200 a todo `PUT`, responde `GET /preapproval/<id>` de cada preaprobación nombrada con su `status` y el
`external_reference` de la empresa, y `{ results: [] }` a la búsqueda de cobros de una preaprobación sin cuotas. «La
búsqueda con intento» = `GET /preapproval/search?external_reference=<id de la empresa>` responde `{ results: [ { id:
"pre-abandonada", status: "pending" }, { id: "pre-pagada", status: "authorized" } ] }` (ambas con el `external_reference`
de la empresa; el intento abandonado va primero). «Texto 409» = `No encontramos una suscripción activa para cambiar.
Vuelve a contratar un plan.`

- **C1** · Dado el adaptador de Mercado Pago, la suscripción `SUS` de `org_prueba` con `suscripcionExterna: "pre-pagada"`
  y la búsqueda con intento · Cuando se llama `cambiarPlan(SUS, plan con precioMensual "49900")`, después `cancelar(SUS)` y
  después `reanudar(SUS)` · Entonces el `fetch` simulado recibe exactamente 3 `PUT`, los tres a
  `https://mp.prueba.test/preapproval/pre-pagada`, con cuerpos `{ auto_recurring: { transaction_amount: 49900,
  currency_id: "CLP" } }`, `{ status: "paused" }` y `{ status: "authorized" }`, en ese orden; ninguna llamada es a
  `/preapproval/search` ni contiene `pre-abandonada`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C1 · con el id guardado se actúa sobre la suscripción pagada»
- **C2** · Dado lo mismo que C1 (`GET /preapproval/pre-pagada` responde `status: "authorized"`) · Cuando se llama
  `cerrarCancelacion(SUS)` · Entonces el `fetch` simulado recibe exactamente 1 `PUT`: a
  `https://mp.prueba.test/preapproval/pre-pagada` con cuerpo `{ status: "canceled" }`; ninguna llamada es a
  `/preapproval/search` ni contiene `pre-abandonada` (una consulta previa `GET /preapproval/pre-pagada` está permitida:
  la usa RF-23 · C13)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C2 · el cierre de la cancelación va a la suscripción pagada»
- **C3** · Dado `SUS` sin `suscripcionExterna` y la búsqueda con intento; y en otro caso la misma búsqueda con `pre-pagada`
  en `status: "paused"` · Cuando se llama `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion` en cada caso ·
  Entonces cada uno de los 8 llamados hace exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-pagada`, y
  ningún `PUT` va a `/preapproval/pre-abandonada`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C3 · sin id guardado nunca se elige un intento pendiente»
- **C4** · Dado `SUS` sin `suscripcionExterna` y una búsqueda que responde solo `pre-abandonada` (`pending`) y
  `pre-vieja` (`cancelled`) · Cuando se llama `cambiarPlan`, `cancelar`, `reanudar` y, aparte, `cerrarCancelacion` ·
  Entonces los tres primeros rechazan con un error cuyo `status` es 409 y cuyo `message` es el Texto 409; y en los cuatro
  llamados el `fetch` simulado no recibe ningún `PUT`
  · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C4 · sin suscripción pagada no se toca ningún intento»
- **C5** · Dado la empresa A con Mercado Pago, en `prueba` (sin `suscripcionExterna`), admin con correo confirmado y datos
  de facturación completos; `POST /preapproval` simulado que responde `pre-abandonada` al primer `POST account/subscribe
  { "planId": "inicial" }` y `pre-pagada` al segundo; la cuota `cuota-1` (`preapproval_id: "pre-pagada"`,
  `payment.status: "approved"`, `transaction_amount: 29000`) y la búsqueda con intento · Cuando, después de los dos
  `subscribe` y de la notificación firmada
  `POST cobro/mercadopago/notificacion?type=subscription_authorized_payment&data.id=cuota-1`, el admin llama
  `POST account/change-plan { "planId": "profesional" }`, `POST account/cancel` y `POST account/resume` · Entonces antes de
  `change-plan` la suscripción de A tiene `suscripcionExterna: "pre-pagada"` (lo escribe el bloque 2, RF-18 · C3); las tres
  rutas responden 200 con `{"ok":true}`; desde la llamada a `change-plan` hasta el final el `fetch` simulado recibe
  exactamente 3 `PUT`, los tres a `https://mp.prueba.test/preapproval/pre-pagada`, y ninguna llamada a
  `/preapproval/search` ni a `/preapproval/pre-abandonada`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C5 · el intento abandonado no recibe el cambio, la cancelación ni la reanudación»
- **C6** · Dado A con Mercado Pago `suspendida` con `suspendidaPor: "cancelacion"`, datos de facturación completos y
  `suscripcionExterna: "pre-pagada"`; `POST /preapproval` simulado que responde `pre-nueva`; la cuota `cuota-2`
  (`preapproval_id: "pre-nueva"`, aprobada, `transaction_amount: 29000`) · Cuando el admin llama `POST account/subscribe
  { "planId": "inicial" }`, llega la notificación firmada de `cuota-2` y el admin llama `POST account/cancel` · Entonces
  `cancel` responde 200 con `{"ok":true}`, la suscripción tiene `suscripcionExterna: "pre-nueva"` y el único `PUT` desde la
  llamada a `cancel` es a `https://mp.prueba.test/preapproval/pre-nueva` con `{ status: "paused" }`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C6 · al volver a contratar y pagar manda la suscripción nueva»
- **C7** · Dado el módulo `capabase_core/src/cobro/mercadopago.ts` · Cuando se lee `POR_CONFIRMAR_MP` · Entonces
  `JSON.stringify(POR_CONFIRMAR_MP)` contiene `"authorized"` y `"paused"` (los estados de una suscripción pagada que acepta
  la búsqueda sin id guardado, `issue.md:34`); y con la búsqueda que lista primero `{ id: "pre-x", status: "pending" }` y
  después `{ id: "pre-y", status: "paused" }`, `cancelar(SUS)` sin `suscripcionExterna` hace su único `PUT` a
  `https://mp.prueba.test/preapproval/pre-y`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C7 · los estados de la suscripción pagada están en la tabla por confirmar»
- **C8** · Dado el arnés de ensayo de `cobro-contrato.test.ts` con `intentoAbandonado` declarado y una variante del adaptador
  cuyo `cambiarPlan`, `cancelar` y `reanudar` piden una URL que contiene ese `intentoAbandonado` · Cuando se corre
  `casosContrato` con el adaptador bueno y con esa variante · Entonces el bueno pasa todos los casos de la batería y la
  variante rechaza solo «cambiar, cancelar y reanudar llaman al proveedor», con un mensaje que contiene «intento
  abandonado»; y el arnés de Mercado Pago (`probarContrato("mercadopago", …)` de `cobro-mercadopago.test.ts`, con
  `suscripcionExterna: "pre-1"`, la búsqueda que lista primero `pre-abandonada` en `pending` con su búsqueda de cobros en
  `{ results: [] }`, e `intentoAbandonado: "/preapproval/pre-abandonada"`) sigue pasando todos los casos
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «RF-24 · C8 · la batería rechaza actuar sobre un intento abandonado» y
  `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-mercadopago.test.ts` termina con código 0
- **C9** · Dado A con Mercado Pago, `activa`, `cancelarAlFinal: true`, `periodoFin: "2027-01-01T03:00:00.000Z"`,
  `suscripcionExterna: "pre-pagada"` (`GET /preapproval/pre-pagada` responde `status: "paused"`) y la búsqueda con intento ·
  Cuando se corre la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z` · Entonces el `fetch` simulado recibe
  exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-pagada` con `{ status: "canceled" }`, y A queda
  `suspendida` con `suspendidaPor: "cancelacion"`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C9 · la tarea cierra la suscripción pagada»
- **C10** · Dado A con Mercado Pago, `activa`, `planId: "profesional"`, sin `suscripcionExterna` y una búsqueda que responde
  solo `pre-abandonada` (`pending`); y en otro caso la misma A con `cancelarAlFinal: true` y `periodoFin:
  "2027-01-01T03:00:00.000Z"` (reloj en `2026-12-10T12:00:00.000Z`) · Cuando en el primero el admin llama
  `POST account/change-plan { "planId": "inicial" }` y `POST account/cancel`, y en el segundo `POST account/resume` ·
  Entonces las tres responden 409 con cuerpo exactamente `{"error":"No encontramos una suscripción activa para cambiar.
  Vuelve a contratar un plan."}`; el `fetch` simulado no recibe ningún `PUT`; y la suscripción de A es igual (`toEqual`) a
  la de antes de cada llamada (sin `planProximo` en el primero; con `cancelarAlFinal: true` en el segundo)
  · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C10 · sin suscripción pagada la ruta responde 409 sin efectos»
- **C11** · Dado la rama del bloque 3 construida · Cuando se corre `pnpm --filter @capabase/core test` · Entonces termina
  con código 0, incluidos `cobro-cambios.test.ts` C1 a C24 de #22 (sin id guardado: la búsqueda responde `pre-123`
  `authorized`; su C8 con `PUT` en 500 sigue en 500), `cobro-mercadopago.test.ts` «C21 · cambiar, cancelar y reanudar en
  Mercado Pago» y `integracion-cobro.test.ts` «C3 · cambio de plan, mora por tareas, suspensión por impago y
  reactivación» con su línea 377 cambiada a: entre la llamada a `change-plan` y su `PUT` a `${MP}/preapproval/pre-1` no hay
  `GET` a `/preapproval/search`
  · **Verifica:** el comando y su salida sin `FAIL` (en la nube, antes: `test -d node_modules || pnpm install --frozen-lockfile`, FA-138);
  `git diff origin/dev...HEAD -- 'capabase_core/test/integracion-cobro.test.ts' ':(exclude).fabrica'` cambia, de lo que
  toca este bloque, solo esa expectativa de C3

Comando del bloque: `pnpm --filter @capabase/core exec vitest run test/cobro-mercadopago.test.ts test/cobro-cambios.test.ts test/cobro-contrato.test.ts test/integracion-cobro.test.ts`.

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (`issue.md:34`, «ninguna pantalla»). El camino de
error lo fijan C4 y C10 (409 con el texto de la Respuesta) y, para un `PUT` que falla, la prueba C8 de #22 (500 genérico,
sin cambios).

## 6. Riesgos y supuestos
- **Riesgo de datos:** con Mercado Pago real, un `PUT` a la preaprobación equivocada deja de cobrar o cancela otra cosa;
  `status: "canceled"` no se deshace en el proveedor (irreversible). Es justo lo que este cambio corrige: se usa el id de la
  suscripción pagada y, sin él, solo una preaprobación `authorized` o `paused`; si no hay ninguna, no hay `PUT` (C4, C10).
  Este bloque no escribe en la base: solo lee `Suscripcion.suscripcionExterna`. Todas las pruebas usan `fetch` simulado,
  reloj fijo, `MemoryStore` y datos inventados; nunca Mercado Pago, el correo ni la base reales.
- **Riesgo de seguridad:** ninguna ruta nueva ni cambio de rol (las tres rutas siguen solo para admin). `MP_ACCESS_TOKEN`
  y `MP_WEBHOOK_SECRET` llevan valores inventados en las pruebas; los errores siguen diciendo solo el status o un texto fijo
  (`mercadopago.ts:117-121`). El 409 no dice ningún id de Mercado Pago.
- **Dependencia del bloque 2:** el id lo guarda RF-18 (bloque 2) y el campo lo declaran RF-18 y RF-21. Si el bloque 2
  queda PARCIAL sin guardarlo, C5 y C6 fallan en su precondición y el bloque 3 no lo rodea creando otro campo: es un
  hallazgo de integración (INT-1 · C13 mide que exista una sola declaración).
- **Mismo archivo que otros bloques:** `mercadopago.ts` y la batería también los cambian RF-18 y RF-21 (bloque 2) y RF-23
  (bloque 3, séptimo caso de la batería y `cerrarCancelacion` sin `PUT` sobre una suscripción ya cancelada). Los criterios
  de aquí cuentan solo `PUT` y búsquedas, para no chocar con la consulta previa de RF-23 · C13; C8 dice «todos los casos»
  porque RF-23 agrega uno.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/cobro/**` (`riesgo.reglas_proyecto` de `factory.config.json`;
  ADR-034). Sin auto-merge: lo revisa smorales-ia. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · «Su id externo guardado» (`issue.md:21`) = `Suscripcion.suscripcionExterna`, el `preapproval_id` de la cuota
  cuyo pago se confirmó, que guarda RF-18 al aplicar ese pago (`01-spec-RF-18.md` §3); el id de `POST /preapproval` es solo
  un intento hasta que se paga. Fuente: RF-21 (el pago lo confirma la notificación, nunca la vuelta), `issue.md:21` y la
  spec de RF-18.
- **S2** · Sin id guardado se conserva la búsqueda con un filtro por estado (`authorized` o `paused`), para las
  suscripciones pagadas antes de este cambio, que no tienen el campo hasta su próximo pago. Fuente: RF-24 (los estados
  que el propio sistema escribe: `paused` al cancelar, `authorized` al reanudar), la referencia (línea 13: la suscripción
  pagada queda `authorized`) y RO-99 (las pruebas de #22 sin id guardado siguen en verde).
- **S3** · El `PUT` de cierre sigue con `status: "canceled"` (Spec RF-24 y referencia línea 34), aunque
  `POR_CONFIRMAR_MP.estadoSuscripcionCancelada` lee `"cancelled"`; con S2 el filtro ya no depende de ese valor.
- **S4** · El Texto 409 dice «para cambiar» también en `cancel` y `resume`: es el literal de la Respuesta `RF-24 · P2`, que
  no distingue rutas, y se usa tal cual en las tres (no se inventan variantes).

## 7. Preguntas abiertas
Ninguna. Las dos de la versión anterior las contestó smorales-ia (`issue.md` §Respuestas, `RF-24 · P1` y `RF-24 · P2`) y
quedan aplicadas en §3 NO, C4 y C10.

## 8. Fuera de la Spec
- El Texto 409 y el status 409 cuando no hay suscripción pagada que ubicar: los fija la Respuesta `RF-24 · P2`; la Spec
  (RF-24, RN-06) no los trae. Agregarlos a la Spec es de una sesión aparte, no de esta tanda.
- El filtro por `authorized` o `paused` sin id guardado (S2): la Spec no lo dice; es la forma de cumplir «nunca sobre un
  intento abandonado» para las suscripciones pagadas antes del cambio.
- Dónde se guarda el id de la suscripción del proveedor (`Suscripcion.suscripcionExterna`): la Spec no lo nombra; lo pide
  el issue (`issue.md:21`) y lo construye RF-18 de esta tanda.
