# Spec · tarea 63 · RF-24 · Cambiar, cancelar y reanudar sobre la suscripción pagada (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63 (tanda, `· solo RF-24`)

## 1. Objetivo
Con Mercado Pago, cambiar de plan, cancelar, reanudar y el cierre de la cancelación al fin del período hoy hacen su `PUT`
sobre la primera preaprobación no cancelada que devuelve la búsqueda por `external_reference`, que puede ser un intento de
contratar que el admin abandonó sin pagar. Tras este cambio las cuatro acciones actúan sobre la suscripción pagada, cuyo
id queda guardado en la suscripción de la empresa cuando se aplica su pago. Afecta al admin de cada empresa que paga con
Mercado Pago (todos los nichos).

## 2. Contexto (fuentes)
- **RF-24** (Spec §1.6): `change-plan` con `PUT /preapproval/{id}` y el nuevo `auto_recurring.transaction_amount`; `cancel`
  con `status: "paused"`; al llegar a `periodoFin` la tarea pone `status: "canceled"`; `resume` con `status: "authorized"`.
  Sin ⚠ en el mapa.
- **RF-18** (Spec §1.6): `ProveedorCobro`, eventos normalizados aplicados en un solo lugar (`cobro/aplicar.ts`) y la
  **batería de contrato** (`capabase_core/src/cobro/contrato.test-kit.ts`): «cambiar, cancelar y reanudar llaman a lo que
  corresponde».
- **RF-21** (Spec §1.6): adaptador `mercadopago`, `external_reference` = id de la empresa, la búsqueda
  `GET /preapproval/search?external_reference=<id de la empresa>` y la tabla única de lo que se confirma en el entorno de
  prueba (`POR_CONFIRMAR_MP`).
- **Pedido** (`issue.md`, cuerpo): línea 21, punto 3 «Cancelación errada: cambiar, cancelar y reanudar actúan sobre la
  suscripción pagada (su id externo guardado), nunca sobre un intento abandonado (`cobro/mercadopago.ts`)»; línea 34: la
  nube no llega a Mercado Pago, pruebas con `fetch` simulado, batería de contrato de RF-18 ampliada con estos casos, lo
  que dependa de confirmar un campo de la API en `POR_CONFIRMAR_MP`, sin dependencias nuevas, ninguna pantalla.
- Referencia no normativa (manda la Spec): `capa_estructura_sass/referencias/mercadopago-suscripciones.md` línea 13
  (la suscripción pagada queda en estado `authorized`) y líneas 32-34 (Pausar, Reactivar, Cancelar).
- **ADR-034** (capa estructural propia, `cobro` de riesgo alto) · **ADR-002** (todo en el núcleo) · **RO-99** (un cambio
  que solo agrega no rompe pruebas viejas: aquí se cambia una expectativa vieja a propósito, §4) · **RO-86** (datos
  inventados).
- Código medido (FA-48), 22-dic-2026, rama de la tanda:
  - `capabase_core/src/cobro/mercadopago.ts:136-140`: `cambiar` toma
    `buscarSuscripciones(sus.orgId).find((p) => p.status !== "cancelled" && …)`; las líneas 213-217 lo usan para
    `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion`. Un intento `pending` que aparece primero recibe el `PUT`.
    La premisa del issue se cumple: RF-24 está construido y el defecto existe.
  - Nadie guarda el id de la preaprobación pagada (FA-51): `Suscripcion` (`types.ts:596-616`) no tiene ese campo, el
    evento `pago_confirmado` (`cobro/proveedor.ts:29`) no lo lleva y `Suscripciones.pagoConfirmado`
    (`plataforma/suscripciones.ts:132-153`) no lo escribe. La cuota de Mercado Pago sí lo trae (`preapproval_id`,
    `POR_CONFIRMAR_MP.campoCobro.suscripcion`, `mercadopago.ts:50`). Grep de `suscripcionExterna` en `capabase_core`: 0.
  - `cobro/cambios.ts` ya pasa la suscripción completa al adaptador (`proveedorDe(…)?.cambiarPlan(sus, plan)`, líneas
    85, 93, 102 y 113): no cambia.
  - Pruebas viejas que miden la búsqueda: `test/cobro-mercadopago.test.ts:610-629` («C21», sin id guardado: sigue igual
    por S3) y `test/integracion-cobro.test.ts:377` (el `PUT` va precedido del `GET` de búsqueda tras un pago real de
    `pre-1`: con el id guardado ya no hay búsqueda, §4).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Al aplicar un `pago_confirmado` que trae el id de la suscripción del proveedor, la suscripción de la empresa lo guarda en
  `Suscripcion.suscripcionExterna` (texto); un pago posterior de otra suscripción lo reemplaza; un evento sin ese id
  (cobro manual) no lo toca. El adaptador de Mercado Pago pone en el evento el `preapproval_id` de la cuota
  (`POR_CONFIRMAR_MP.campoCobro.suscripcion`), en la notificación y en `sincronizar`.
- `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion` del adaptador de Mercado Pago, con `suscripcionExterna`
  guardado: un solo `PUT /preapproval/<suscripcionExterna>` con el mismo cuerpo de hoy, sin `GET` de búsqueda.
- Sin `suscripcionExterna` (suscripción pagada antes de este cambio): la búsqueda de hoy, pero el `PUT` va solo a una
  preaprobación con `status` `authorized` o `paused` (los dos valores en `POR_CONFIRMAR_MP`); nunca a una `pending` ni a
  una cancelada. Si no hay ninguna, el error de hoy «Mercado Pago no tiene una suscripción vigente de esta empresa», sin
  `PUT`; la ruta responde el 500 genérico y la suscripción local queda igual (orden de hoy en `cobro/cambios.ts`).
- Batería de contrato: el caso «cambiar, cancelar y reanudar llaman al proveedor» exige además que ninguna petición de
  esas tres acciones use el intento abandonado que declara el arnés (`intentoAbandonado`, una parte de la URL). Los dos
  arneses lo declaran y el de ensayo de `cobro-contrato.test.ts` suma una variante con ese defecto.

**NO**
- Qué plan se activa con el pago de una suscripción, el pago que no calza con ningún intento y el registro de los
  intentos (punto 1, `issue.md:19` → #63 RF-18 y RF-21, bloque 2 · Spec §1.6 · `00-recepcion.md` §Bloques de la tanda).
  Si el bloque 2 ya guarda el id de la suscripción pagada, se usa su campo (S1).
- Anular la suscripción anterior sin pagar al volver a contratar (punto 2, `issue.md:20` → #63 RF-21, bloque 2 ·
  Spec §1.6 RF-21).
- Devolución o contracargo → `pago_pendiente`; la cancelación hecha por el cliente dentro de Mercado Pago aplicada como
  `suscripcion_cancelada`; la tarea `cobros` con las suspendidas por impago; la mora falsa por un rechazo antiguo
  (puntos 4, 5 y 6, `issue.md:22-24` → #63 RF-23, bloque 3 · Spec §1.6 RF-23, que es la que dice cómo «se aplica
  `suscripcion_cancelada`» y que «la tarea diaria `cobros` corre `sincronizar`»). Ver P1.
- Las reglas, textos y orden de comprobaciones de `change-plan`, `cancel` y `resume`, el cierre por la tarea y su
  `cuenta_suspendida`: ya construidos (#22) y no cambian; `cobro/cambios.ts` no se toca.
- Guardar el id de la suscripción en `iniciar` (`POST account/subscribe`): el id que vale es el de la suscripción pagada,
  no el del intento.
- Mostrar `suscripcionExterna` en `GET account` (RF-11 no lo lista) o en una pantalla; el SDK y `CONTRATO-UI.md`.
- El valor `"canceled"` del `PUT` de cierre y el `"cancelled"` que lee `eventosDeSuscripcion`: no cambian (los fija la
  Spec RF-24 y la referencia; S4).
- Topes 413, tareas cada hora, día en America/Santiago, `nuevo-nicho.mjs` y alta de operador (→ #63 bloques 1, 2, 4 y 5 ·
  `00-recepcion.md` §Bloques de la tanda).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `Suscripcion.suscripcionExterna?: string` (id de la suscripción pagada en el proveedor) |
| `capabase_core/src/cobro/proveedor.ts` | modificar | `pago_confirmado` con `suscripcionExterna?: string` opcional |
| `capabase_core/src/cobro/aplicar.ts` | modificar | pasa `suscripcionExterna` del evento a `Suscripciones.pagoConfirmado` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | `pagoConfirmado` guarda `suscripcionExterna` cuando viene, dentro del mismo `update` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | el evento lleva el `preapproval_id`; `cambiar` usa el id guardado y, sin él, solo una preaprobación `authorized` o `paused`; esos dos estados en `POR_CONFIRMAR_MP` |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | `ArnesContrato.intentoAbandonado` y la comprobación en el caso «cambiar, cancelar y reanudar llaman al proveedor» |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | casos C1 a C4 y C7; el arnés de la batería (línea 755 y siguientes) con `suscripcionExterna` e `intentoAbandonado` |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | el arnés de ensayo declara `intentoAbandonado`; variante con ese defecto (C8) |
| `capabase_core/test/cobro-cambios.test.ts` | modificar | casos C5, C6, C9 y C10 de punta a punta (rutas, notificación firmada y tarea `cobros`) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | línea 377: tras el pago de `pre-1` el `PUT` de `change-plan` ya no va precedido de la búsqueda (C11) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados: empresa `org_prueba` «Empresa Prueba» (en `cobro-cambios.test.ts`, la empresa A de sus
datos comunes); `MP_API_URL=https://mp.prueba.test`, `MP_ACCESS_TOKEN=token-de-prueba`,
`MP_WEBHOOK_SECRET=secreto-falso-de-prueba`; `fetch` global simulado que anota cada llamada, responde 200 a todo `PUT`,
responde `GET /preapproval/<id>` de cada preaprobación nombrada con su `status` y el `external_reference` de la empresa, y
`{ results: [] }` a la búsqueda de cobros de una preaprobación sin cuotas. «La búsqueda con intento» =
`GET /preapproval/search?external_reference=<id de la empresa>` responde `{ results: [ { id: "pre-abandonada",
status: "pending" }, { id: "pre-pagada", status: "authorized" } ] }` (ambas con el `external_reference` de la empresa; el
intento abandonado va primero).

- **C1** · Dado el adaptador de Mercado Pago, la suscripción `SUS` de `org_prueba` con `suscripcionExterna: "pre-pagada"`
  y la búsqueda con intento · Cuando se llama `cambiarPlan(SUS, plan con precioMensual "49900")`, después `cancelar(SUS)` y
  después `reanudar(SUS)` · Entonces el `fetch` simulado recibe exactamente 3 llamadas, las tres `PUT
  https://mp.prueba.test/preapproval/pre-pagada`, con cuerpos `{ auto_recurring: { transaction_amount: 49900,
  currency_id: "CLP" } }`, `{ status: "paused" }` y `{ status: "authorized" }`; ninguna llamada es a `/preapproval/search`
  ni contiene `pre-abandonada`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C1 · con el id guardado se actúa sobre la suscripción pagada»
- **C2** · Dado lo mismo que C1 · Cuando se llama `cerrarCancelacion(SUS)` · Entonces el `fetch` simulado recibe
  exactamente 1 llamada: `PUT https://mp.prueba.test/preapproval/pre-pagada` con cuerpo `{ status: "canceled" }`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C2 · el cierre de la cancelación va a la suscripción pagada»
- **C3** · Dado `SUS` sin `suscripcionExterna` y la búsqueda con intento; y en otro caso la misma búsqueda con `pre-pagada`
  en `status: "paused"` · Cuando se llama `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion` en cada caso ·
  Entonces cada uno de los 8 llamados hace exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-pagada`, y
  ningún `PUT` va a `/preapproval/pre-abandonada`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C3 · sin id guardado nunca se elige un intento pendiente»
- **C4** · Dado `SUS` sin `suscripcionExterna` y una búsqueda que responde solo `pre-abandonada` (`pending`) y
  `pre-vieja` (`cancelled`) · Cuando se llama `cambiarPlan`, `cancelar`, `reanudar` y `cerrarCancelacion` · Entonces los
  cuatro rechazan con un `Error` cuyo mensaje es «Mercado Pago no tiene una suscripción vigente de esta empresa» y el
  `fetch` simulado no recibe ningún `PUT`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C4 · sin suscripción pagada no se toca ningún intento»
- **C5** · Dado la empresa A con Mercado Pago, en `prueba`, admin con correo confirmado y datos de facturación completos;
  `POST /preapproval` simulado que responde `pre-abandonada` al primer `POST account/subscribe { "planId": "inicial" }` y
  `pre-pagada` al segundo; la cuota `cuota-1` (`preapproval_id: "pre-pagada"`, `payment.status: "approved"`,
  `transaction_amount: 29000`) y la búsqueda con intento · Cuando, después de los dos `subscribe` y de la notificación
  firmada `POST cobro/mercadopago/notificacion?type=subscription_authorized_payment&data.id=cuota-1`, el admin llama
  `POST account/change-plan { "planId": "profesional" }`, `POST account/cancel` y `POST account/resume` · Entonces la
  suscripción de A guarda `suscripcionExterna: "pre-pagada"`; las tres rutas responden 200 con `{"ok":true}`; desde la
  llamada a `change-plan` hasta el final el `fetch` simulado recibe exactamente 3 `PUT`, los tres a
  `https://mp.prueba.test/preapproval/pre-pagada`, y ninguna llamada a `/preapproval/search` ni a
  `/preapproval/pre-abandonada`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C5 · el intento abandonado no recibe el cambio, la cancelación ni la reanudación»
- **C6** · Dado A con Mercado Pago `suspendida` con `suspendidaPor: "cancelacion"`, datos de facturación completos y
  `suscripcionExterna: "pre-pagada"`; `POST /preapproval` simulado que responde `pre-nueva`; la cuota `cuota-2`
  (`preapproval_id: "pre-nueva"`, aprobada, `transaction_amount: 29000`) · Cuando el admin llama `POST account/subscribe
  { "planId": "inicial" }`, llega la notificación firmada de `cuota-2` y el admin llama `POST account/cancel` · Entonces la
  suscripción guarda `suscripcionExterna: "pre-nueva"` y el único `PUT` desde la llamada a `cancel` es a
  `https://mp.prueba.test/preapproval/pre-nueva` con `{ status: "paused" }`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C6 · al volver a contratar y pagar manda la suscripción nueva»
- **C7** · Dado el adaptador de Mercado Pago y la cuota `cuota-1` de C5 · Cuando se llama `procesarNotificacion` con la
  notificación firmada de `cuota-1` y, aparte, `sincronizar(SUS)` con la búsqueda con intento y la búsqueda de cobros de
  `pre-pagada` que devuelve `cuota-1` · Entonces cada `pago_confirmado` devuelto trae `suscripcionExterna: "pre-pagada"`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C7 · el pago confirmado trae su suscripción»
- **C8** · Dado el arnés de ensayo de `cobro-contrato.test.ts` con `intentoAbandonado` declarado y una variante del adaptador
  cuyo `cambiarPlan`, `cancelar` y `reanudar` piden una URL que contiene ese `intentoAbandonado` · Cuando se corre
  `casosContrato` con el adaptador bueno y con esa variante · Entonces el bueno pasa los seis casos y la variante rechaza
  solo «cambiar, cancelar y reanudar llaman al proveedor», con un mensaje que contiene «intento abandonado»; y el arnés de
  Mercado Pago (`probarContrato("mercadopago", …)` de `cobro-mercadopago.test.ts`, con `suscripcionExterna: "pre-1"`, la
  búsqueda que lista primero `pre-abandonada` en `pending` con su búsqueda de cobros en `{ results: [] }`, e
  `intentoAbandonado: "/preapproval/pre-abandonada"`) sigue pasando los seis
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «RF-24 · C8 · la batería rechaza actuar sobre un intento abandonado» y
  `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-mercadopago.test.ts` termina con código 0
- **C9** · Dado A con Mercado Pago, `activa`, `cancelarAlFinal: true`, `periodoFin: "2027-01-01T03:00:00.000Z"`,
  `suscripcionExterna: "pre-pagada"` y la búsqueda con intento · Cuando se corre la tarea `cobros` con
  `ahora = 2027-01-02T12:00:00.000Z` · Entonces el `fetch` simulado recibe exactamente 1 `PUT`, a
  `https://mp.prueba.test/preapproval/pre-pagada` con `{ status: "canceled" }`, y A queda `suspendida` con
  `suspendidaPor: "cancelacion"`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C9 · la tarea cierra la suscripción pagada»
- **C10** · Dado A con Mercado Pago, `activa`, sin `suscripcionExterna` y una búsqueda que responde solo `pre-abandonada`
  (`pending`) · Cuando el admin llama `POST account/change-plan { "planId": "inicial" }` y `POST account/cancel` ·
  Entonces las dos responden 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`, el `fetch`
  simulado no recibe ningún `PUT` y la suscripción de A queda igual (sin `planProximo` ni `cancelarAlFinal`)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C10 · sin suscripción pagada la ruta falla sin efectos»
- **C11** · Dado la rama del bloque 3 construida · Cuando se corre `pnpm --filter @capabase/core test` · Entonces termina
  con código 0, incluidos `cobro-cambios.test.ts` C1 a C24 de #22 (sin id guardado: la búsqueda responde `pre-123`
  `authorized`), `cobro-mercadopago.test.ts` «C21 · cambiar, cancelar y reanudar en Mercado Pago» y
  `integracion-cobro.test.ts` «C3 · cambio de plan, mora por tareas, suspensión por impago y reactivación» con su línea
  377 cambiada a: entre la llamada a `change-plan` y su `PUT` a `${MP}/preapproval/pre-1` no hay `GET` a
  `/preapproval/search`
  · **Verifica:** el comando y su salida sin `FAIL` (en la nube, antes: `test -d node_modules || pnpm install --frozen-lockfile`, FA-138);
  `git diff origin/dev...HEAD -- 'capabase_core/test/integracion-cobro.test.ts' ':(exclude).fabrica'` cambia solo esa expectativa de C3

Comando del bloque: `pnpm --filter @capabase/core exec vitest run test/cobro-mercadopago.test.ts test/cobro-cambios.test.ts test/cobro-contrato.test.ts test/integracion-cobro.test.ts`.

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (`issue.md:34`, «ninguna pantalla»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** con Mercado Pago real, un `PUT` a la preaprobación equivocada deja de cobrar o cancela otra cosa;
  `status: "canceled"` no se deshace en el proveedor (irreversible). Es justo lo que este cambio corrige: el id guardado
  sale del pago confirmado y, sin él, solo se elige una preaprobación `authorized` o `paused`. Escribe en `suscripciones`
  un campo nuevo dentro del `update` de `pagoConfirmado` (nada se borra, RN-02). Todas las pruebas usan `fetch` simulado,
  reloj fijo, `MemoryStore` y datos inventados; nunca Mercado Pago, el correo ni la base reales.
- **Riesgo de seguridad:** ninguna ruta nueva ni cambio de rol. `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` llevan valores
  inventados en las pruebas; los errores siguen diciendo solo el status o el texto fijo (`mercadopago.ts:117-121`). El id
  de la preaprobación no es secreto y no sale en `GET account`.
- **Mismo archivo que el bloque 2:** RF-18 y RF-21 de esta tanda (puntos 1 y 2) también cambian `mercadopago.ts`,
  `aplicar.ts`, `suscripciones.ts`, `proveedor.ts`, `types.ts` y la batería. El bloque 3 se construye después, sobre lo
  que el bloque 2 dejó (S1). Si el bloque 2 anula el intento sin pagar al volver a contratar (punto 2), sus `PUT` ocurren
  antes de la ventana que miden C5 y C6.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`; ADR-034). Sin auto-merge: lo revisa smorales-ia. Nada de `.claude/`,
  `.github/` ni `*.check.mjs`.
- **S1** · Nombre y dueño del dato: el bloque 2 (punto 1, «se activa el plan que corresponde a la suscripción pagada»,
  `issue.md:19`) puede dejar ya guardado el id de la suscripción pagada. Si lo dejó con otro nombre, el constructor de este
  bloque usa ese campo, no crea `suscripcionExterna`, y la fila de §4 y los criterios se leen con ese nombre; si no lo
  dejó, lo crea este bloque. Fuente: `00-recepcion.md` §Bloques de la tanda (orden 2 → 3) y el patrón de #22
  (`.fabrica/tareas/22/01-spec-RF-24.md` §6 S1).
- **S2** · «Su id externo guardado» (`issue.md:21`) = el `preapproval_id` de la cuota cuyo pago se confirmó
  (`POR_CONFIRMAR_MP.campoCobro.suscripcion`), guardado al aplicar ese `pago_confirmado`; el de `POST /preapproval` es solo
  un intento hasta que se paga. Fuente: RF-21 (el pago lo confirma la notificación, nunca la vuelta) y `issue.md:21`.
- **S3** · Sin id guardado se conserva la búsqueda con un filtro por estado (`authorized` o `paused`), para las
  suscripciones pagadas antes de este cambio, que no tienen el campo hasta su próximo pago. Fuente: RF-24 (los estados
  que el propio sistema escribe: `paused` al cancelar, `authorized` al reanudar), la referencia (línea 13: la suscripción
  pagada queda `authorized`) y RO-99 (las pruebas de #22 sin id guardado siguen en verde).
- **S4** · El `PUT` de cierre sigue con `status: "canceled"` (Spec RF-24 y referencia línea 34), aunque
  `POR_CONFIRMAR_MP.estadoSuscripcionCancelada` lee `"cancelled"`; con S3 el filtro ya no depende de ese valor.

## 7. Preguntas abiertas
- P1 · La segunda frase del punto 4 («Una cancelación hecha por el cliente dentro de Mercado Pago se aplica como
  `suscripcion_cancelada`», `issue.md:22`) y la cancelación que Mercado Pago informa de un intento abandonado quedan para
  la spec de RF-23 de esta tanda (mismo bloque 3), que todavía no existe: si `01-spec-RF-23.md` no las toma en su SÍ,
  vuelven a esta spec antes de construir el bloque · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-23.md` de #63
  (Spec §1.6 RF-23) o `01-spec-INT-1.md`.
- P2 · ¿Una cuenta sin id guardado y sin preaprobación `authorized` ni `paused` debe responder algo distinto del 500
  genérico (por ejemplo un 409 con texto propio)? Hoy responde el 500 (C10, como `.fabrica/tareas/22/01-spec-RF-24.md`
  C8) · **Bloquea:** no · **Se resuelve con:** respuesta de smorales-ia en el issue.

## 8. Fuera de la Spec
- El campo `Suscripcion.suscripcionExterna`: la Spec no nombra dónde se guarda el id de la suscripción del proveedor; lo
  pide el issue (`issue.md:21`) y es un dato técnico del núcleo, sin efecto en pantalla.
- El filtro por `authorized` o `paused` sin id guardado (S3): la Spec no lo dice; es la forma de cumplir «nunca sobre un
  intento abandonado» para las suscripciones pagadas antes del cambio.
