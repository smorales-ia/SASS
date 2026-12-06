# Spec · tarea 22 · RF-24 · Cambiar, cancelar y reanudar (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22 (tanda, `· solo RF-24`)
- **Versión:** rehecha con las «Respuestas» de smorales-ia (`issue.md` §Respuestas, 06-12): RF-24 · P1–P6, y las que tocan
  a esta RF: RF-20 · P1 y P3, RF-21 · P2, RF-23 · P1, INT-1 · P2 y P3. Las seis preguntas que traía quedan respondidas y
  salen de §7; los criterios C1..C18 conservan su número (los cita `01-spec-INT-1.md`) y C19..C24 son nuevos.

## 1. Objetivo
El admin de una empresa con un plan en curso puede cambiar de plan (rige desde el próximo período, sin prorrateo y sin
bajar a un plan con menos miembros que los actuales), cancelar (deja de cobrar y conserva el acceso hasta el fin del
período pagado) y reanudar antes de que venza. Al llegar a `periodoFin`, la tarea diaria `cobros` cierra la cancelación,
la cuenta queda `suspendida (cancelacion)` y los admins reciben `cuenta_suspendida`. `GET account` muestra la cancelación
pendiente y el plan próximo. Es lógica del núcleo con tres rutas nuevas; la pantalla Plan (RF-39) es de otra tanda.

## 2. Contexto (fuentes)
- **RF-24** (Spec §1.6): el requisito de esta spec (`POST account/change-plan { planId }`, `POST account/cancel`,
  `POST account/resume`, las llamadas a Mercado Pago, el cierre por la tarea al llegar a `periodoFin` y el mensaje «Quita
  personas antes de cambiar a este plan»). Sin ⚠ en el mapa.
- **Respuestas** (`issue.md` §Respuestas, líneas 19-73): regla común (línea 21: «impago, cancelación y operador emiten
  `cuenta_suspendida` a los admins»); **RF-24 · P1** (solo admins, 403 antes de todo, línea 45); **RF-24 · P2** (textos de
  los 409, línea 46); **RF-24 · P3** (plan oculto, cancelación pendiente, plan sin precio con Mercado Pago y el orden de las
  comprobaciones, línea 47); **RF-24 · P4** (`cuenta_suspendida` «plan cancelado» al cerrar, línea 48); **RF-24 · P5**
  (`GET account` con `cancelarAlFinal` y `planProximo`, línea 49); **RF-24 · P6** (sin correo confirmado, línea 50);
  **RF-20 · P1** (`planProximo` y su paso en `aplicar` nacen en el bloque 1; la regla de miembros con su texto en un solo
  lugar, línea 31); **RF-20 · P3** (plan oculto → 400, línea 33); **RF-21 · P2** (falla de Mercado Pago → 500 con el
  mensaje genérico; corte a los 10 s, línea 35); **RF-23 · P1** (mismo `{enlace}`; responde también RF-24 · P4, línea 40);
  **INT-1 · P2** («exactamente 1 `PUT`»; el `fetch` simulado responde la búsqueda; no se guarda el id, manda RF-21, línea
  71); **INT-1 · P3** (`{plan}` de `pago_recibido` = el plan nuevo, línea 72).
- **RF-11** (Spec §1.4): estados `prueba`, `activa`, `pago_pendiente`, `suspendida` y el motivo `cancelacion`; `GET account`.
- **RF-12** (Spec §1.4): «miembros» = personas + invitaciones pendientes (`plataforma/limites.ts:34` · `miembrosDe`).
- **RF-13** (Spec §1.4) y **RN-02** (Spec §1.1): con la cuenta suspendida el plan sigue disponible; nada se borra.
- **RF-17** (Spec §1.5): la sesión de soporte es de solo lectura (`api/handler.ts:388` ya responde 403 a todo lo que no es GET).
- **RF-18** (Spec §1.6): `ProveedorCobro` (`cambiarPlan`, `cancelar`, `reanudar`), punto único `app.cobro.aplicar`,
  `Suscripcion.proveedor?` (`manual` si falta); lo construye el bloque 1 (`01-spec-RF-18.md` §3 SÍ, líneas 59-87).
  **RF-21** (Spec §1.6): adaptador `mercadopago`; su `cambiarPlan`, `cancelar` y `reanudar` ubican la preaprobación con
  `GET /preapproval/search?external_reference=<id de la empresa>` y hacen el `PUT` (`01-spec-RF-21.md` líneas 86-92); lo
  construye el bloque 2. **RF-23** (Spec §1.6): tarea diaria `cobros` en `cobro/morosidad.ts`; su spec deja a esta el
  cierre de la cancelación y su `cuenta_suspendida` (`01-spec-RF-23.md` §3 NO, líneas 104-106).
- **RF-28** (Spec §1.7): `cobros` es diaria; el endpoint y el candado son de RF-28.
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): `cuenta_suspendida` y `pago_recibido`; ya están en
  `avisos/catalogo.ts:50` y `avisos/textos.ts`.
- **RF-39** (Spec §1.9): la pantalla Plan «según `v0/plan`»: «Cambiar» y «Cancelar» con la cuenta `activa` o
  `pago_pendiente` (`capa_estructura_sass/v0/plan/components/estructura/plan/plan-actual.tsx:62`).
- **RN-05** (Spec §1.1): montos CLP en texto canónico. **RN-07**: un plan sin precio se contrata solo con cobro manual.
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-010** (nada sin una persona).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §5 (campo
  `cancelarAlFinal`), §9.3 (filas Cambiar plan, Cancelar, Reanudar) y §9.8;
  `capa_estructura_sass/referencias/mercadopago-suscripciones.md` filas «Cambiar monto», «Pausar», «Reactivar», «Cancelar».
- Código medido (FA-48), 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob vacío: lo crean los bloques 1 y 2);
  `api/rutas.ts` solo tiene `emp("GET", "account")` (línea 38) y ninguna de las tres rutas; `Suscripcion`
  (`types.ts:580-590`) no tiene `cancelarAlFinal` ni `planProximo`; `Cuenta` (`types.ts:600-614`) no tiene
  `cancelarAlFinal` ni `planProximo`; `cuentaDe` (`plataforma/cuenta.ts:24-48`) arma `GET account`; el texto «Quita personas
  antes de cambiar a este plan» no aparece en `capabase_core` (Grep); un error no `HttpError` sale como 500 «Algo no salió
  bien. Inténtalo de nuevo en unos segundos.» (`api/handler.ts:395-398`). Nada de RF-24 está hecho.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tres rutas nuevas con sesión de empresa en `RUTAS`: `POST account/change-plan`, `POST account/cancel`,
  `POST account/resume`, con su caso en la matriz de aislamiento (RF-03). Las tres responden 200 `{"ok":true}` (S8).
- Solo un admin: editor, lector y sesión de soporte → 403 «Tu rol no permite esta acción» en las tres, antes de toda otra
  comprobación y sin llamar al proveedor. · Respuesta RF-24 · P1.
- Ninguna de las tres exige el correo confirmado. · Respuesta RF-24 · P6.
- `change-plan { planId }`, orden fijo de comprobaciones (Respuesta RF-24 · P3): rol (403) → plan (400 «El plan no
  existe»: sin `planId`, inexistente u oculto con `visible: false` y distinto del `planId` actual) → estado (409 «Tu cuenta
  no tiene un plan en curso» si la cuenta no está `activa` ni `pago_pendiente`) → cancelación pendiente (409 «Tu plan
  tiene una cancelación pendiente. Reanúdalo para cambiar de plan.» con `cancelarAlFinal: true`, con cualquier proveedor)
  → miembros (409 «Quita personas antes de cambiar a este plan» si `limites.miembros` del plan pedido < miembros actuales,
  RF-12) → plan sin precio (409 «Este plan es a convenir. Escríbenos para coordinar el cambio.» solo si el proveedor de la
  suscripción es `mercadopago` y el plan pedido tiene `precioMensual` vacío; con `manual` se permite) → proveedor →
  cambio local: guarda el plan pedido en `planProximo` sin tocar `planId`, estado ni período.
- La regla de miembros y su texto viven en un solo lugar, que usan `change-plan` y `POST account/subscribe`.
  · Respuesta RF-20 · P1.
- El plan próximo entra al abrir el período siguiente: el `pago_confirmado` aplicado por `app.cobro.aplicar` deja
  `planId` = `planProximo`, borra `planProximo` y el `{plan}` de `pago_recibido` es el plan nuevo. Nace en el bloque 1
  (Respuesta RF-20 · P1 e INT-1 · P3); aquí se comprueba unido a `change-plan` (C2) y solo se agrega si el bloque 1 no lo dejó.
- `cancel`: rol → estado (409 «Tu cuenta no tiene un plan en curso» fuera de `activa` y `pago_pendiente`) → 409 «Tu plan ya
  tiene una cancelación pendiente» si `cancelarAlFinal` ya es `true` → proveedor → marca `cancelarAlFinal: true`; el estado
  y `periodoFin` no cambian. · Respuesta RF-24 · P2.
- `resume`: rol → con `cancelarAlFinal: true` y `ahora < periodoFin` → proveedor → borra `cancelarAlFinal`; si no, 409
  «Tu plan no tiene una cancelación pendiente». · Respuesta RF-24 · P2.
- Proveedor = el de la suscripción (`Suscripcion.proveedor`, `manual` si falta, RF-18): con `manual`, ninguna llamada
  externa; con `mercadopago`, `cambiarPlan`, `cancelar` y `reanudar` del adaptador de RF-21 (un `PUT /preapproval/{id}` cada
  uno, con el nuevo `auto_recurring.transaction_amount`, `status: "paused"` y `status: "authorized"`). Primero el proveedor
  y después el cambio local: si el proveedor falla, la ruta responde 500 «Algo no salió bien. Inténtalo de nuevo en unos
  segundos.» y la suscripción queda igual. · Respuesta RF-21 · P2.
- Cierre al fin del período, dentro de la tarea diaria `cobros` (`cobro/morosidad.ts` de RF-23) y antes de la mora manual
  y del `sincronizar`: cada suscripción `activa` o `pago_pendiente` con `cancelarAlFinal: true` y `periodoFin ≤ ahora`; con
  `mercadopago`, un `PUT /preapproval/{id}` con `status: "canceled"` (método opcional del proveedor, S7); después queda
  `suspendida` con `suspendidaPor: "cancelacion"`, sin `cancelarAlFinal`, `planProximo` ni `morosaDesde`, y se emite
  `cuenta_suspendida` a los admins con `{motivo}` «plan cancelado», `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`
  y período = el `periodoFin` cerrado. Un error del proveedor deja esa suscripción igual y sin aviso (se reintenta en la
  próxima corrida) y no detiene a las demás. · Respuesta RF-24 · P4.
- `GET account`, para cualquier rol: `cancelarAlFinal` (booleano, siempre presente) y `planProximo` (el plan, con la misma
  forma que `plan`, solo si la suscripción lo tiene). · Respuesta RF-24 · P5.
- Tipos: `Suscripcion.cancelarAlFinal?: boolean`; `Cuenta.cancelarAlFinal: boolean` y `Cuenta.planProximo?: Plan`
  (`Suscripcion.planProximo?` lo deja el bloque 1, RF-20 · P1).

**NO**
- La interfaz `ProveedorCobro`, el selector de proveedor, `eventos_cobro`, el cobro pagado, el período nuevo y el aviso
  `pago_recibido` de un `pago_confirmado` (→ #22 RF-18, bloque 1 · Spec §1.6 · `01-spec-RF-18.md` §3 SÍ, líneas 59-87).
- `POST account/subscribe`, su orden de comprobaciones y su uso de la regla de miembros (→ #22 RF-20, bloque 1 · Spec §1.6
  · `issue.md:30-31`, RF-19 · P5 y RF-20 · P1). Aquí solo se deja la regla en un solo lugar (C24).
- `cambiarPlan`, `cancelar`, `reanudar` y `sincronizar` del adaptador de Mercado Pago, la búsqueda por `external_reference`,
  el corte a los 10 s y `POR_CONFIRMAR_MP` (→ #22 RF-21, bloque 2 · Spec §1.6 · `01-spec-RF-21.md` líneas 86-92). Aquí solo
  se agrega el cierre con `status: "canceled"`.
- La mora, sus avisos, la suspensión por impago, el `sincronizar` de la tarea `cobros`, `cuenta_reactivada` al pagar desde
  `suspendida (cancelacion)` y `POST plataforma/orgs/:id/sync` (→ #22 RF-23, bloque 3 · Spec §1.6 · `01-spec-RF-23.md` §3 SÍ,
  líneas 55-94).
- El endpoint `POST plataforma/tareas`, el candado en `tareas_corridas` y la corrida al arrancar (→ #22 RF-28, bloque 4 ·
  Spec §1.7 · `01-spec-RF-28.md` §3 SÍ).
- `POST plataforma/orgs/:id/change-plan` del operador (RF-16): sigue rigiendo desde ya; `Suscripciones.cambiarPlan` no cambia.
- Prorrateo o cobro de diferencias; comprobar `trabajosMes` al cambiar de plan (RF-24 solo nombra miembros).
- `change-plan` con el `planId` actual: ningún criterio lo fija (S9, P1).
- Filas de bitácora de la empresa por cambiar, cancelar o reanudar: RF-24 no las pide.
- Guardar el id de la preaprobación de Mercado Pago en `suscripciones` (Respuesta INT-1 · P2: manda RF-21).
- Pantallas, el SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md`: la tanda es solo backend
  (`issue.md:17`); la pantalla Plan es RF-39 (Spec §1.9).
- Flow y Lemon Squeezy (RF-43, RF-44, Spec §1.10): fuera de esta tanda (`issue.md:17`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/cambios.ts` | crear | `change-plan`, `cancel` y `resume` de la empresa (rol, plan, estado, cancelación pendiente, miembros, plan sin precio, proveedor, cambio local) y el cierre de una cancelación vencida con su `cuenta_suspendida` |
| `capabase_core/src/cobro/morosidad.ts` | modificar | (creado por RF-23) la tarea `cobros` llama primero al cierre de las cancelaciones vencidas de `cambios.ts` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | (creado por RF-18) miembro opcional `cerrarCancelacion?` de `ProveedorCobro` (S7) |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | (creado por RF-21) `cerrarCancelacion`: ubica la preaprobación como sus otros métodos y hace `PUT /preapproval/{id}` con `status: "canceled"` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | (creado por RF-18) solo si el bloque 1 no dejó el paso `planProximo` → `planId` (RF-20 · P1) |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Cambios de RF-24 en un solo `update` cada uno (plan próximo, marcar y deshacer la cancelación, cerrarla con `suspendida (cancelacion)`) |
| `capabase_core/src/plataforma/limites.ts` | modificar | La regla de miembros para un plan pedido con su texto, junto a `miembrosDe`; solo si el bloque 1 no la dejó en otro archivo (si la dejó, `cambios.ts` la importa de ahí) |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | `cuentaDe` entrega `cancelarAlFinal` y `planProximo` |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.cancelarAlFinal?: boolean`; `Cuenta.cancelarAlFinal: boolean` y `Cuenta.planProximo?: Plan` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "account/change-plan")`, `emp("POST", "account/cancel")`, `emp("POST", "account/resume")` |
| `capabase_core/src/api/handler.ts` | modificar | los tres casos en `conSesion`, que llaman al motor |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar `cobro/cambios.ts` y exponer los tres métodos que usa el handler |
| `capabase_core/test/cobro-cambios.test.ts` | crear | pruebas de C1..C17 y C19..C23 (store en archivo o en memoria en carpeta temporal, reloj fijo, `fetch` simulado, sin red) |
| `capabase_core/test/aislamiento/casos-cambios-plan.ts` | crear | casos de la matriz RF-03 para las tres rutas (C18) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes de prueba (inventados): empresa A «Empresa Prueba» con tres personas (admin
`admin@prueba.test` con `correoVerificado: true`, editor y lector) y ninguna invitación pendiente; empresa B «Otra Empresa»
con su admin; planes `inicial` «Inicial» (`precioMensual: "29000"`, `limites { trabajosMes: 30, miembros: 3 }`, visible),
`profesional` «Profesional» (`"49000"`, `{ 150, 10 }`, visible), `oculto` «Plan Oculto» (`"19000"`, `{ 150, 10 }`,
`visible: false`) y `convenio` «Convenio» (`precioMensual: ""`, `{ 1000, 3 }`, visible); suscripción de A `activa`,
`planId: "profesional"`, `periodoInicio: "2026-12-01T03:00:00.000Z"`, `periodoFin: "2027-01-01T03:00:00.000Z"`,
`proveedor: "manual"`; reloj en `2026-12-10T12:00:00.000Z`; `CAPABASE_APP_URL=https://app.prueba.test`; `fetch` global
simulado (espía). «A con Mercado Pago» = la misma suscripción con `proveedor: "mercadopago"`, `CAPABASE_COBRO=mercadopago`,
`MP_API_URL=https://mp.prueba.test`, las dos variables de RF-21 con valores inventados (`MP_ACCESS_TOKEN` =
`token-de-prueba`), y el `fetch` simulado que responde 200 a `GET https://mp.prueba.test/preapproval/search?external_reference=<id
de A>` con la preaprobación `pre-123` no cancelada (en la forma que lee el adaptador de RF-21) y 200 a todo `PUT`.
«Avisos de A» = la colección `avisos` de A (`store.paraEmpresa(A)`).

- **C1** · Dado A · Cuando el admin llama `POST account/change-plan` con `{ "planId": "inicial" }` · Entonces responde 200
  con `{"ok":true}`; la suscripción de A queda con `planId: "profesional"`, `planProximo: "inicial"`, `estado: "activa"` y
  el mismo `periodoFin`; `GET account` con la sesión del admin y con la del lector trae `plan.id` `"profesional"`,
  `limites` `{ trabajosMes: 150, miembros: 10 }`, `planProximo.id` `"inicial"`, `planProximo.nombre` `"Inicial"` y
  `cancelarAlFinal: false` (antes del cambio, `cancelarAlFinal: false` y sin la clave `planProximo`); el `fetch` simulado no
  recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P5
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C1 · el cambio de plan queda para el próximo período»
- **C2** · Dado A como queda en C1 · Cuando se llama `app.cobro.aplicar("manual", [{ tipo: "pago_confirmado", orgId: A,
  idExterno: "pago-30", monto: "29000", moneda: "CLP", fecha: "2027-01-01", periodo: "2027-01" }])` · Entonces la
  suscripción queda con `planId: "inicial"` y sin `planProximo`; `GET account` trae `plan.id` `"inicial"`, `limites`
  `{ trabajosMes: 30, miembros: 3 }` y no trae la clave `planProximo`; los avisos de A tienen `pago_recibido` cuyo cuerpo
  contiene «por el plan Inicial de Empresa Prueba, período enero de 2027» y ninguno contiene «Profesional»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 e INT-1 · P3
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C2 · el plan próximo entra con el período nuevo»
- **C3** · Dado A con una invitación pendiente (3 personas + 1 = 4 miembros) · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` · Entonces responde 409 con `{"error":"Quita personas antes de cambiar a
  este plan"}` y la suscripción de A queda igual (sin `planProximo`, `planId: "profesional"`); sin la invitación (3
  miembros, como C1) el mismo pedido responde 200
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C3 · no se baja a un plan con menos miembros que los actuales»
- **C4** · Dado A con Mercado Pago · Cuando el admin llama `POST account/change-plan { "planId": "inicial" }` · Entonces el
  `fetch` simulado recibe exactamente 1 `PUT`: URL `https://mp.prueba.test/preapproval/pre-123`, cabecera `Authorization`
  `Bearer token-de-prueba` y un cuerpo JSON cuyo `auto_recurring.transaction_amount` es `29000`; responde 200 y la
  suscripción queda con `planProximo: "inicial"` y `planId: "profesional"` · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C4 · Mercado Pago: cambiar plan actualiza el monto»
- **C5** · Dado A · Cuando el admin llama `POST account/cancel` · Entonces responde 200 con `{"ok":true}`; la suscripción
  queda con `cancelarAlFinal: true`, `estado: "activa"` y el mismo `periodoFin`; `GET account` trae `estado` `"activa"`,
  `cancelarAlFinal: true` y ninguna franja `suspendida`; el `fetch` simulado no recibe llamadas
  · **Respuesta:** issue.md §Respuestas RF-24 · P5
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C5 · cancelar mantiene el acceso hasta el fin del período»
- **C6** · Dado A con Mercado Pago · Cuando el admin llama `POST account/cancel` y después `POST account/resume` · Entonces
  el `fetch` simulado recibe exactamente 2 `PUT` a `https://mp.prueba.test/preapproval/pre-123`: el primero con cuerpo
  `status` `"paused"` y el segundo con `status` `"authorized"`; las dos rutas responden 200 y al final la suscripción no
  tiene `cancelarAlFinal` · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C6 · Mercado Pago: cancelar pausa y reanudar autoriza»
- **C7** · Dado A con `cancelarAlFinal: true` · Cuando el admin llama `POST account/resume` · Entonces responde 200 con
  `{"ok":true}`, la suscripción queda `activa` sin `cancelarAlFinal`, `GET account` trae `cancelarAlFinal: false` y el
  `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P5
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C7 · reanudar deshace la cancelación antes de que venza»
- **C8** · Dado A con Mercado Pago y un `fetch` simulado que responde 200 a la búsqueda y 500 a todo `PUT` · Cuando el
  admin llama `POST account/change-plan { "planId": "inicial" }`, después `POST account/cancel`, y (con la suscripción
  sembrada con `cancelarAlFinal: true`) `POST account/resume` · Entonces las tres responden 500 con `{"error":"Algo no salió
  bien. Inténtalo de nuevo en unos segundos."}`; tras la primera la suscripción no tiene `planProximo`, tras la segunda no
  tiene `cancelarAlFinal`, y tras la tercera sigue con `cancelarAlFinal: true`
  · **Respuesta:** issue.md §Respuestas RF-21 · P2 e INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C8 · si el proveedor falla, la suscripción queda igual»
- **C9** · Dado A con `cancelarAlFinal: true` y el reloj en `2027-01-02T12:00:00.000Z` (después de `periodoFin`, sin que
  haya corrido la tarea); y en otro caso A sin `cancelarAlFinal` con el reloj de siempre · Cuando el admin llama `POST
  account/resume` · Entonces las dos responden 409 con `{"error":"Tu plan no tiene una cancelación pendiente"}`, la
  suscripción queda igual y el `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C9 · no se reanuda una cancelación vencida ni inexistente»
- **C10** · Dado A con `cancelarAlFinal: true` · Cuando el admin llama `POST account/cancel` · Entonces responde 409 con
  `{"error":"Tu plan ya tiene una cancelación pendiente"}`, la suscripción queda igual y el `fetch` simulado no recibe
  llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C10 · cancelar dos veces»
- **C11** · Dado A en `prueba` y, en otro caso, A `suspendida` con `suspendidaPor: "impago"` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` y `POST account/cancel` · Entonces las cuatro respuestas son 409 con
  `{"error":"Tu cuenta no tiene un plan en curso"}` (ninguna 402 `cuenta_suspendida`) y la suscripción queda igual
  · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C11 · sin plan en curso no se cambia ni se cancela»
- **C12** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-05T12:00:00.000Z"` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` y después `POST account/cancel` · Entonces las dos responden 200, la
  suscripción queda con `planProximo: "inicial"`, `cancelarAlFinal: true`, `estado: "pago_pendiente"` y el mismo `morosaDesde`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C12 · con pago pendiente se puede cambiar y cancelar»
- **C13** · Dado A con Mercado Pago y tres sesiones de A: editor, lector y una sesión de soporte (RF-17) · Cuando cada una
  llama `POST account/change-plan { "planId": "inicial" }`, `POST account/cancel` y `POST account/resume` · Entonces las
  nueve respuestas son 403 con `{"error":"Tu rol no permite esta acción"}`, la suscripción queda igual y el `fetch` simulado
  no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P1
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C13 · solo un admin cambia, cancela o reanuda»
- **C14** · Dado A · Cuando el admin llama `POST account/change-plan` con `{ "planId": "no_existe" }` y luego con `{}` ·
  Entonces las dos responden 400 con `{"error":"El plan no existe"}` y la suscripción queda igual
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C14 · plan inexistente»
- **C15** · Dado A `activa` con `cancelarAlFinal: true` y `planProximo: "inicial"`, y B `activa`, manual, con
  `cancelarAlFinal: true` y `periodoFin: "2027-02-01T03:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora =
  2027-01-02T12:00:00.000Z`, dos veces · Entonces A queda `suspendida` con `suspendidaPor: "cancelacion"`, sin
  `cancelarAlFinal`, `planProximo` ni `morosaDesde`; los avisos de A tienen 0 `pago_fallido` y exactamente 2
  `cuenta_suspendida` del admin (canal `app` y `correo`; siguen 2 tras la segunda corrida) con asunto «Tu cuenta quedó
  suspendida» y un cuerpo que contiene «quedó suspendida (plan cancelado)» y «https://app.prueba.test/configuracion/plan»;
  `GET account` del admin de A responde 200 con `estado` `"suspendida"`, `motivoSuspension` `"cancelacion"` y
  `cancelarAlFinal: false`; B no cambia y sus avisos no tienen `cuenta_suspendida` · **Respuesta:** issue.md §Respuestas
  RF-24 · P4
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C15 · al fin del período la cancelación suspende la cuenta y avisa»
- **C16** · Dado A con Mercado Pago, `cancelarAlFinal: true` y `periodoFin: "2027-01-01T03:00:00.000Z"` · Cuando se corre
  la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z`, dos veces · Entonces entre las dos corridas el `fetch` simulado
  recibe exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-123` con cuerpo `status` `"canceled"`; A queda
  `suspendida` con `suspendidaPor: "cancelacion"` y sus avisos tienen exactamente 2 `cuenta_suspendida`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2 y RF-24 · P4
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C16 · Mercado Pago: la tarea cancela la preaprobación»
- **C17** · Dado A con Mercado Pago, `cancelarAlFinal: true` y `periodoFin` vencido, un `fetch` simulado que responde 200 a
  la búsqueda y 500 a todo `PUT`, y la empresa D manual `activa` con `cancelarAlFinal: true` y `periodoFin:
  "2027-01-01T03:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z` · Entonces la tarea
  termina sin lanzar; A sigue `activa` con `cancelarAlFinal: true` y 0 `cuenta_suspendida` en sus avisos; D queda
  `suspendida` con `suspendidaPor: "cancelacion"` y 2 `cuenta_suspendida` · **Respuesta:** issue.md §Respuestas RF-24 · P4
  («solo si el cierre se completa»)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C17 · un error del proveedor no suspende, no avisa ni detiene a las demás»
- **C18** · Dado `RUTAS` con las tres rutas nuevas y `capabase_core/test/aislamiento/casos-cambios-plan.ts` con un caso por
  cada una · Cuando se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` · Entonces termina con
  código 0 («C4 · una ruta con sesión sin caso hace fallar la matriz», «C5 · toda ruta con sesión pide sesión» y «C8 · A
  queda igual después de la matriz» en verde), `RUTAS` tiene `{ metodo: "POST", patron: "account/change-plan", sesion:
  true }`, lo mismo con `account/cancel` y `account/resume`, sin `operador`, y cada una sin cookie responde 401 con
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** el comando (salida sin `FAIL`) y `git diff origin/dev...HEAD -- 'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'`
  muestra las tres líneas agregadas `emp("POST", "account/change-plan"),`, `emp("POST", "account/cancel"),` y
  `emp("POST", "account/resume"),`
- **C19** · Dado A con Mercado Pago · Cuando el admin llama `POST account/change-plan { "planId": "oculto" }` · Entonces
  responde 400 con `{"error":"El plan no existe"}`, la suscripción queda igual y el `fetch` simulado no recibe llamadas
  · **Respuesta:** issue.md §Respuestas RF-24 · P3 (a) y RF-20 · P3
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C19 · no se cambia a un plan oculto»
- **C20** · Dado A con `cancelarAlFinal: true` y, en otro caso, A con Mercado Pago y `cancelarAlFinal: true` · Cuando el
  admin llama `POST account/change-plan { "planId": "inicial" }` · Entonces las dos responden 409 con `{"error":"Tu plan
  tiene una cancelación pendiente. Reanúdalo para cambiar de plan."}`, la suscripción queda igual (sin `planProximo`, con
  `cancelarAlFinal: true`) y el `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P3 (b)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C20 · con una cancelación pendiente no se cambia de plan»
- **C21** · Dado A con Mercado Pago y, en otro caso, A (manual) · Cuando el admin llama `POST account/change-plan
  { "planId": "convenio" }` · Entonces con Mercado Pago responde 409 con `{"error":"Este plan es a convenir. Escríbenos
  para coordinar el cambio."}`, la suscripción queda igual y el `fetch` simulado no recibe llamadas; con `manual` responde
  200, la suscripción queda con `planProximo: "convenio"` y `planId: "profesional"`, y el `fetch` simulado no recibe
  llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P3 (c)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C21 · un plan a convenir no se cambia con Mercado Pago»
- **C22** · Dado cinco casos: (a) A, sesión del editor, `{ "planId": "no_existe" }`; (b) A en `prueba`, admin,
  `{ "planId": "oculto" }`; (c) A en `prueba` con una invitación pendiente (4 miembros), admin, `{ "planId": "inicial" }`;
  (d) A con Mercado Pago, `cancelarAlFinal: true` y una invitación pendiente, admin, `{ "planId": "inicial" }`; (e) A con
  Mercado Pago y una invitación pendiente, admin, `{ "planId": "convenio" }` · Cuando cada uno llama `POST
  account/change-plan` · Entonces responden (a) 403 «Tu rol no permite esta acción», (b) 400 «El plan no existe», (c) 409
  «Tu cuenta no tiene un plan en curso», (d) 409 «Tu plan tiene una cancelación pendiente. Reanúdalo para cambiar de
  plan.» y (e) 409 «Quita personas antes de cambiar a este plan» (en `{"error": …}`); en los cinco la suscripción queda
  igual y el `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P3 (orden) y P1
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C22 · orden de las comprobaciones al cambiar de plan»
- **C23** · Dado A cuyo admin tiene `correoVerificado: false` · Cuando el admin llama `POST account/change-plan
  { "planId": "inicial" }`, después `POST account/cancel` y después `POST account/resume` · Entonces las tres responden 200
  con `{"ok":true}` y la suscripción queda con `planProximo: "inicial"` y sin `cancelarAlFinal`
  · **Respuesta:** issue.md §Respuestas RF-24 · P6
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C23 · cambiar, cancelar y reanudar no exigen correo confirmado»
- **C24** · Dado la rama del bloque 3 construida · Cuando se corre `grep -rn "Quita personas antes de cambiar a este plan"
  capabase_core/src | wc -l` · Entonces imprime `1` (el texto está en un solo lugar del código, que usan `change-plan` y
  `POST account/subscribe`) · **Respuesta:** issue.md §Respuestas RF-20 · P1 («texto en un solo lugar»)
  · **Verifica:** el comando y su salida `1` (no es un caso de vitest: mide el código fuente, no un comportamiento)

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-cambios` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `cobro-morosidad.test.ts` de RF-23 (C15 y C16: la mora manual y el
`sincronizar` no cambian para las suscripciones sin `cancelarAlFinal`), `cobro-mercadopago.test.ts` de RF-21 y
`consola-acciones.test.ts` (el `change-plan` del operador sigue rigiendo desde ya).

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** las tres rutas y la tarea escriben en `suscripciones`; la tarea suspende cuentas y manda
  `cuenta_suspendida` por correo a los admins. Con Mercado Pago en un ambiente real, `PUT /preapproval/{id}` con `paused` o
  `canceled` deja de cobrar al cliente y `canceled` no se deshace (irreversible en el proveedor). Mitigación: primero el
  proveedor y después el cambio local (C8, C17); el aviso sale solo si el cierre se completa (C17); todas las pruebas usan
  `fetch` simulado, reloj fijo, datos inventados, correo `consola` y la base en archivo o en memoria; nunca Mercado Pago, el
  correo ni la base reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** tres rutas nuevas con sesión de empresa: el revisor-seguridad mira rol admin y soporte de solo
  lectura (C13, C22 a) y aislamiento (C18). `MP_ACCESS_TOKEN` es secreto: en las pruebas va un valor inventado y nunca se
  escribe en un log, un error ni una respuesta (el 500 lleva el mensaje genérico, C8).
- **Mismo bloque que RF-23:** su tarea `cobros` abre la mora de un período manual vencido (`01-spec-RF-23.md` C15); el
  cierre de esta spec corre antes dentro de la misma tarea, así una suscripción con la cancelación vencida queda
  `suspendida (cancelacion)` y no entra en mora (C15: 0 `pago_fallido`). Se construyen juntas en el bloque 3.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**`,
  `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto` §revisor-riesgo). Sin auto-merge: lo revisa smorales-ia. Nada de `.claude/`, `.github/` ni
  `*.check.mjs`.
- **S1** · Los bloques 1 y 2 dejan: `app.cobro.aplicar` en `capabase_core/src/cobro/aplicar.ts` con el paso
  `planProximo` → `planId`, `Suscripcion.planProximo?` y `Suscripcion.proveedor?` (RF-18, RF-20 · P1); la interfaz en
  `cobro/proveedor.ts` (RF-21 · P1); el adaptador `manual` en `cobro/manual.ts` con `cambiarPlan`, `cancelar` y `reanudar`
  sin llamadas (`01-spec-RF-18.md` líneas 71-73), y el de Mercado Pago en `cobro/mercadopago.ts`, que ubica la preaprobación
  por `external_reference` sin guardar su id (`01-spec-RF-21.md` líneas 86-89 · Respuesta INT-1 · P2). RF-23 deja la tarea
  `cobros` en `cobro/morosidad.ts` (`01-spec-RF-23.md` §4). Si un bloque anterior eligió otro archivo, se corrige la fila de
  §4 antes de construir este bloque.
- **S2** · «Rige desde el próximo período» = el plan pedido se guarda en `planProximo` y pasa a `planId` cuando el
  `pago_confirmado` abre el período nuevo. Con Mercado Pago el monto nuevo se cobra en ese mismo cobro (`PUT` de C4).
  Fuente: RF-24, RF-18, Respuesta RF-20 · P1 y diseño §9.3 («Rige desde el próximo cobro»).
- **S3** · Solo un admin, sin exigir correo confirmado. Fuente: Respuestas RF-24 · P1 y P6; convención del motor
  (`engine/capabase.ts:422` y siguientes: ajustes de la empresa con `requireRole(s, "admin")`).
- **S4** · Estados: `change-plan` y `cancel` en `activa` o `pago_pendiente`; `resume` con `cancelarAlFinal: true` y
  `ahora < periodoFin`. Fuente: RF-39 «según `v0/plan`» (`plan-actual.tsx:62`) y RF-24 («antes de que venza»); textos de
  Respuesta RF-24 · P2. «El plan no existe» es el texto que ya usa el núcleo (`plataforma/acciones.ts:75`).
- **S5** · Miembros actuales = personas + invitaciones pendientes, como RF-12 (`miembrosDe`, `plataforma/limites.ts:34`); la
  comparación es «`limites.miembros` del plan pedido < miembros actuales» (3 miembros y plan de 3 → se permite, C3 y C21).
- **S6** · Orden de `change-plan`: rol → plan → estado → cancelación pendiente → miembros → plan sin precio → proveedor →
  cambio local (Respuesta RF-24 · P3). Un error del proveedor no se atrapa en la ruta: lo responde el manejador general del
  handler con 500 y el mensaje genérico (`api/handler.ts:395-398`), como pide Respuesta RF-21 · P2.
- **S7** · El cierre de la cancelación lo hace la tarea diaria `cobros` (RF-28 la lista como diaria; RF-24 dice «la
  tarea»), antes de la mora manual y del `sincronizar` de RF-23. `ProveedorCobro` (RF-18) no trae un método para el cierre:
  se agrega uno **opcional** (`cerrarCancelacion?`; con `mercadopago` hace el `PUT` con `canceled`; `manual`, Flow y Lemon
  Squeezy no lo necesitan: RF-43 `at_period_end=1`, RF-44 «vence al final del período»), así la batería de contrato y los
  adaptadores futuros no cambian. Es un paso propio de la tarea, aparte de la función por empresa que comparte con
  `POST plataforma/orgs/:id/sync` (`01-spec-RF-23.md` líneas 86-93): sincronizar desde la consola no cierra cancelaciones.
- **S8** · Las tres rutas responden `{"ok":true}`, como las demás mutaciones sin cuerpo propio del handler
  (`api/handler.ts:161,170,183`); la Spec no fija la respuesta.
- **S9** · `change-plan` con el `planId` actual (visible u oculto) pasa la comprobación de plan, como contratar (Respuesta
  RF-20 · P3: «salvo que sea el `planId` actual»), y deja la suscripción sin `planProximo`, como contratar el plan actual
  (Respuesta RF-20 · P1: «si es el `planId` actual, sin `planProximo`»). Ningún criterio lo fija (P1).

## 7. Preguntas abiertas
- P1 · `change-plan` con el `planId` actual cuando hay un `planProximo` pendiente, ¿borra el plan próximo (vuelve al plan
  actual) y, con Mercado Pago, hace el `PUT` con el monto del plan actual (S9)? · **Bloquea:** no (S9; ningún criterio lo
  fija) · **Se resuelve con:** Spec RF-24 y Respuestas RF-20 · P1 y P3, respuesta de smorales-ia.

## 8. Fuera de la Spec
- `cancelarAlFinal` y `planProximo` en `GET account`: RF-11 no los lista; entran al SÍ solo por Respuesta RF-24 · P5
  (`issue.md:49`). Los usa el v0 de la pantalla Plan (`plan-actual.tsx:32,63`).
- Los textos de los 409 de RF-24 (salvo «Quita personas antes de cambiar a este plan») y el `cuenta_suspendida` «plan
  cancelado» al cerrar: la Spec no los fija; salen de Respuestas RF-24 · P2, P3 y P4.
- El texto «El cambio rige desde tu próximo período (…). No se cobran diferencias.» del v0
  (`dialogo-cambiar-plan.tsx:80-82`) es de la pantalla (RF-39), no de esta tanda.
