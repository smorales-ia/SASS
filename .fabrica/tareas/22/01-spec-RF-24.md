# Spec · tarea 22 · RF-24 · Cambiar, cancelar y reanudar (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22 (tanda, `· solo RF-24`)

## 1. Objetivo
El admin de una empresa con un plan en curso puede cambiar de plan (rige desde el próximo período, sin prorrateo y sin
bajar a un plan con menos miembros que los actuales), cancelar (deja de cobrar y conserva el acceso hasta el fin del
período pagado) y reanudar antes de que venza. Al llegar a `periodoFin`, la tarea diaria cierra la cancelación y la cuenta
queda `suspendida (cancelacion)`. Es lógica del núcleo con tres rutas nuevas; la pantalla Plan (RF-39) es de otra tanda.

## 2. Contexto (fuentes)
- **RF-24** (Spec §1.6): el requisito completo de esta spec (`POST account/change-plan { planId }`, `POST account/cancel`,
  `POST account/resume`, las llamadas a Mercado Pago y el mensaje «Quita personas antes de cambiar a este plan»). Sin ⚠ en el mapa.
- **RF-11** (Spec §1.4): estados `prueba`, `activa`, `pago_pendiente`, `suspendida` y el motivo `cancelacion`; `GET account`.
- **RF-12** (Spec §1.4): «miembros» = personas + invitaciones pendientes (`plataforma/limites.ts` · `miembrosDe`).
- **RF-13** (Spec §1.4) y **RN-02** (Spec §1.1): con la cuenta suspendida el plan sigue disponible; nada se borra.
- **RF-17** (Spec §1.5): la sesión de soporte es de solo lectura (`api/handler.ts:388` ya responde 403 a todo lo que no es GET).
- **RF-18** (Spec §1.6): `ProveedorCobro` (`cambiarPlan`, `cancelar`, `reanudar`), `pago_confirmado` → período nuevo, en un
  solo lugar; lo construye el bloque 1. **RF-21** (Spec §1.6): adaptador `mercadopago`, `MP_API_URL`, `Authorization: Bearer
  {MP_ACCESS_TOKEN}`; lo construye el bloque 2. **RF-23** (Spec §1.6): tarea diaria `cobros`; su spec
  (`01-spec-RF-23.md` §3 NO) deja a esta «Cancelar al final del período y `suspendida (cancelacion)`, y cerrar la
  cancelación en el proveedor».
- **RF-28** (Spec §1.7): la tarea `cobros` es diaria; el endpoint y el candado son de RF-28.
- **RF-39** (Spec §1.9): la pantalla Plan «según `v0/plan`»: muestra «Cambiar» y «Cancelar» con la cuenta `activa` o
  `pago_pendiente` y sin cancelación pendiente, y «Reanudar plan» con ella
  (`capa_estructura_sass/v0/plan/components/estructura/plan/plan-actual.tsx:62,76-77,134-139`).
- **RN-05** (Spec §1.1): montos CLP en texto canónico. **RN-07**: un plan sin precio se contrata solo con cobro manual.
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-010** (nada sin una persona).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §5 (campo
  `cancelarAlFinal` de `suscripciones`), §7.2, §9.1, §9.3 (filas Cambiar plan, Cancelar, Reanudar) y §9.8;
  `capa_estructura_sass/referencias/mercadopago-suscripciones.md` filas «Cambiar monto», «Pausar», «Reactivar», «Cancelar».
- Código medido (FA-48): `api/rutas.ts` no tiene `account/change-plan`, `account/cancel` ni `account/resume`;
  `Suscripcion` (`types.ts:580`) no tiene `cancelarAlFinal` ni un plan próximo; `Suscripciones.cambiarPlan`
  (`plataforma/suscripciones.ts:93`) es el del operador (RF-16) y rige desde ya; no existe `capabase_core/src/cobro/`.
  Nada de RF-24 está hecho.

## 3. Alcance
**SÍ**
- Tres rutas nuevas con sesión de empresa en `RUTAS`: `POST account/change-plan`, `POST account/cancel`,
  `POST account/resume`, con su caso en la matriz de aislamiento (RF-03). Las tres responden 200 `{"ok":true}` (S8).
- Solo un admin: editor y lector → 403 «Tu rol no permite esta acción» sin cambios (S3).
- `change-plan { planId }`: plan inexistente o sin `planId` → 400 «El plan no existe»; plan con `limites.miembros` menor que
  los miembros actuales (RF-12) → 409 «Quita personas antes de cambiar a este plan»; si no, guarda el plan pedido como
  `planProximo` sin tocar `planId`, estado ni período: los límites y el plan de `GET account` siguen siendo los actuales.
- El plan próximo entra al abrir el período siguiente: el `pago_confirmado` aplicado por el punto único de RF-18 deja
  `planId` = `planProximo` y borra `planProximo` (S2).
- `cancel`: marca `cancelarAlFinal: true`; el estado y `periodoFin` no cambian (la cuenta sigue con acceso).
- `resume`: con `cancelarAlFinal: true` y `ahora < periodoFin`, borra `cancelarAlFinal`; si no, 409 «Tu plan no tiene una
  cancelación pendiente» (S4).
- Estados: `change-plan` y `cancel` valen con la cuenta `activa` o `pago_pendiente`; en `prueba` o `suspendida` → 409
  «Tu cuenta no tiene un plan en curso» (no 402). `cancel` con `cancelarAlFinal` ya en `true` → 409 «Tu plan ya está
  cancelado» (S4).
- Proveedor: con `manual`, ninguna llamada externa; con `mercadopago`, `change-plan` → `PUT /preapproval/{id}` con el nuevo
  `auto_recurring.transaction_amount`; `cancel` → `PUT /preapproval/{id}` con `status: "paused"`; `resume` → `PUT
  /preapproval/{id}` con `status: "authorized"`. Primero el proveedor y después el cambio local: si el proveedor falla, la
  suscripción queda igual (S6).
- Cierre al fin del período: la tarea diaria `cobros` (la función de RF-23) primero cierra cada suscripción `activa` o
  `pago_pendiente` con `cancelarAlFinal: true` y `periodoFin ≤ ahora`: con `mercadopago`, `PUT /preapproval/{id}` con
  `status: "canceled"`; después la deja `suspendida` con `suspendidaPor: "cancelacion"`, sin `cancelarAlFinal`,
  `planProximo` ni `morosaDesde`. Esa suscripción no entra en mora por período manual vencido. Un error del proveedor deja
  esa suscripción igual (se reintenta en la próxima corrida) y no detiene a las demás (S7).
- `cancelarAlFinal?: boolean` y `planProximo?: string` en el tipo `Suscripcion`.

**NO**
- La interfaz `ProveedorCobro`, elegir el proveedor, `eventos_cobro` y qué hace `pago_confirmado` por dentro (cobro pagado,
  período nuevo, aviso) (→ #22 RF-18, bloque 1 · Spec §1.6 · pedido en `issue.md:14`; su spec aún no está escrita). Aquí solo
  se agrega el paso del plan próximo al punto único de RF-18.
- `POST /preapproval`, la firma de las notificaciones y el `sincronizar` de Mercado Pago (→ #22 RF-21, bloque 2 · Spec §1.6 ·
  `issue.md:14`).
- La mora, sus avisos y la suspensión por impago (→ #22 RF-23, bloque 3 · Spec §1.6 · `01-spec-RF-23.md` §3 SÍ).
- El endpoint `POST plataforma/tareas`, el candado en `tareas_corridas` y la corrida al arrancar (→ #22 RF-28, bloque 4 ·
  Spec §1.7 · `issue.md:14`).
- `POST plataforma/orgs/:id/change-plan` del operador (RF-16): sigue rigiendo desde ya; `Suscripciones.cambiarPlan` no cambia.
- Prorrateo o cobro de diferencias; comprobar `trabajosMes` al cambiar de plan (RF-24 solo nombra miembros).
- Rechazar `change-plan` con una cancelación pendiente, contratar un plan oculto y cambiar a un plan sin precio con
  `mercadopago` (P3): ningún criterio lo fija.
- Avisos (`cuenta_suspendida` al cerrar la cancelación: P4) y filas de bitácora de la empresa: RF-24 no los pide.
- Campos nuevos en `GET account` (`cancelarAlFinal`, plan próximo): P5, «Fuera de la Spec».
- Pantallas, el SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md`: la tanda es solo backend
  (`issue.md:16`); la pantalla Plan es RF-39 (Spec §1.9).
- Flow y Lemon Squeezy (RF-43, RF-44, Spec §1.10): fuera de esta tanda (`issue.md:16`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/cambios.ts` | crear | `change-plan`, `cancel` y `resume` de la empresa (rol, plan, miembros, estado, proveedor, cambio local) y el cierre de las cancelaciones vencidas |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Cambios de estado de RF-24 en un solo `update` cada uno (plan próximo, marcar y deshacer la cancelación, cerrarla con `suspendida (cancelacion)`) |
| `capabase_core/src/types.ts` | modificar | `cancelarAlFinal?: boolean` y `planProximo?: string` en `Suscripcion` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | (creado por RF-18) `pago_confirmado` pasa `planProximo` a `planId` |
| `capabase_core/src/cobro/morosidad.ts` | modificar | (creado por RF-23) la tarea `cobros` cierra primero las cancelaciones vencidas y no abre mora en una suscripción con `cancelarAlFinal` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | (creado por RF-18) método opcional de `ProveedorCobro` para cerrar la cancelación al fin del período (S7) |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | (creado por RF-21) `cambiarPlan`, `cancelar`, `reanudar` y el cierre con los `PUT /preapproval/{id}` de RF-24 |
| `capabase_core/src/cobro/manual.ts` | modificar | (creado por RF-20) `cambiarPlan`, `cancelar` y `reanudar` sin llamadas externas, solo si RF-18/RF-20 no los dejaron |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "account/change-plan")`, `emp("POST", "account/cancel")`, `emp("POST", "account/resume")` |
| `capabase_core/src/api/handler.ts` | modificar | los tres casos en `conSesion`, que llaman al motor |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar `cobro/cambios.ts` y exponer los tres métodos que usa el handler |
| `capabase_core/test/cobro-cambios.test.ts` | crear | pruebas de C1..C17 (store en archivo o PGlite en carpeta temporal, reloj fijo, `fetch` simulado, sin red) |
| `capabase_core/test/aislamiento/casos-cambios-plan.ts` | crear | casos de la matriz RF-03 para las tres rutas (C18) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea). Datos comunes de prueba (inventados): empresa A «Empresa Prueba» con tres
personas (admin `admin@prueba.test` con `correoVerificado: true`, editor y lector) y ninguna invitación pendiente; planes
`inicial` «Inicial» (`precioMensual: "29000"`, `limites { trabajosMes: 30, miembros: 3 }`) y `profesional` «Profesional»
(`"49000"`, `{ 150, 10 }`); suscripción de A `activa`, `planId: "profesional"`, `periodoInicio:
"2026-12-01T03:00:00.000Z"`, `periodoFin: "2027-01-01T03:00:00.000Z"`, proveedor `manual`; reloj en
`2026-12-10T12:00:00.000Z`; `fetch` global simulado (espía). «A con Mercado Pago» = la misma suscripción con proveedor
`mercadopago` ligada a la preaprobación `pre-123` (los campos que deja RF-21), `CAPABASE_COBRO=mercadopago`,
`MP_API_URL=https://mp.prueba.test`, `MP_ACCESS_TOKEN=token-de-prueba` y el `fetch` simulado responde 200 a todo `PUT`.

- **C1** · Dado A · Cuando el admin llama `POST account/change-plan` con `{ "planId": "inicial" }` · Entonces responde 200
  con `{"ok":true}`; la suscripción de A queda con `planId: "profesional"`, `planProximo: "inicial"`, `estado: "activa"` y
  el mismo `periodoFin`; `GET account` con la sesión del admin trae `plan.id` `"profesional"` y `limites` `{ trabajosMes: 150,
  miembros: 10 }`; el `fetch` simulado no recibe llamadas
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C1 · el cambio de plan queda para el próximo período»
- **C2** · Dado A como queda en C1 · Cuando se aplica por el punto único de RF-18 `{ tipo: "pago_confirmado", orgId: A,
  idExterno: "pago-30", monto: "29000", moneda: "CLP", fecha: "2027-01-01", periodo: "2027-01" }` · Entonces la suscripción
  queda con `planId: "inicial"` y sin `planProximo`, y `GET account` trae `plan.id` `"inicial"` y `limites` `{ trabajosMes:
  30, miembros: 3 }`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C2 · el plan próximo entra con el período nuevo»
- **C3** · Dado A con una invitación pendiente (3 personas + 1 = 4 miembros) · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` · Entonces responde 409 con `{"error":"Quita personas antes de cambiar a
  este plan"}` y la suscripción de A queda igual (sin `planProximo`, `planId: "profesional"`); sin la invitación (C1, 3
  miembros) el mismo pedido responde 200
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C3 · no se baja a un plan con menos miembros que los actuales»
- **C4** · Dado A con Mercado Pago · Cuando el admin llama `POST account/change-plan { "planId": "inicial" }` · Entonces el
  `fetch` simulado recibe exactamente 1 llamada: método `PUT`, URL `https://mp.prueba.test/preapproval/pre-123`, cabecera
  `Authorization` `Bearer token-de-prueba` y un cuerpo JSON cuyo `auto_recurring.transaction_amount` es `29000`; responde
  200 y la suscripción queda con `planProximo: "inicial"` y `planId: "profesional"`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C4 · Mercado Pago: cambiar plan actualiza el monto»
- **C5** · Dado A · Cuando el admin llama `POST account/cancel` · Entonces responde 200 con `{"ok":true}`; la suscripción
  queda con `cancelarAlFinal: true`, `estado: "activa"` y el mismo `periodoFin`; `GET account` trae `estado` `"activa"` y
  ninguna franja `suspendida`; el `fetch` simulado no recibe llamadas
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C5 · cancelar mantiene el acceso hasta el fin del período»
- **C6** · Dado A con Mercado Pago · Cuando el admin llama `POST account/cancel` y después `POST account/resume` · Entonces
  el `fetch` simulado recibe exactamente 2 llamadas `PUT` a `https://mp.prueba.test/preapproval/pre-123`: la primera con
  cuerpo `status` `"paused"` y la segunda con `status` `"authorized"`; las dos rutas responden 200 y al final la suscripción
  no tiene `cancelarAlFinal`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C6 · Mercado Pago: cancelar pausa y reanudar autoriza»
- **C7** · Dado A con `cancelarAlFinal: true` · Cuando el admin llama `POST account/resume` · Entonces responde 200 con
  `{"ok":true}`, la suscripción queda `activa` sin `cancelarAlFinal` y el `fetch` simulado no recibe llamadas
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C7 · reanudar deshace la cancelación antes de que venza»
- **C8** · Dado A con Mercado Pago y un `fetch` simulado que responde 500 a todo `PUT` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }`, después `POST account/cancel`, y (con la suscripción sembrada con
  `cancelarAlFinal: true`) `POST account/resume` · Entonces las tres responden con un código ≥ 500; tras la primera la
  suscripción no tiene `planProximo`, tras la segunda no tiene `cancelarAlFinal`, y tras la tercera sigue con
  `cancelarAlFinal: true`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C8 · si el proveedor falla, la suscripción queda igual»
- **C9** · Dado A con `cancelarAlFinal: true` y el reloj en `2027-01-02T12:00:00.000Z` (después de `periodoFin`, sin que
  haya corrido la tarea); y en otro caso A sin `cancelarAlFinal` con el reloj de siempre · Cuando el admin llama `POST
  account/resume` · Entonces las dos responden 409 con `{"error":"Tu plan no tiene una cancelación pendiente"}`, la
  suscripción queda igual y el `fetch` simulado no recibe llamadas
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C9 · no se reanuda una cancelación vencida ni inexistente»
- **C10** · Dado A con `cancelarAlFinal: true` · Cuando el admin llama `POST account/cancel` · Entonces responde 409 con
  `{"error":"Tu plan ya está cancelado"}` y la suscripción queda igual
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C10 · cancelar dos veces»
- **C11** · Dado A en `prueba` y, en otro caso, A `suspendida` con `suspendidaPor: "impago"` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` y `POST account/cancel` · Entonces las cuatro respuestas son 409 con
  `{"error":"Tu cuenta no tiene un plan en curso"}` (ninguna 402 `cuenta_suspendida`) y la suscripción queda igual
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C11 · sin plan en curso no se cambia ni se cancela»
- **C12** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-05T12:00:00.000Z"` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` y después `POST account/cancel` · Entonces las dos responden 200, la
  suscripción queda con `planProximo: "inicial"`, `cancelarAlFinal: true`, `estado: "pago_pendiente"` y el mismo `morosaDesde`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C12 · con pago pendiente se puede cambiar y cancelar»
- **C13** · Dado A y tres sesiones de A: editor, lector y una sesión de soporte (RF-17) · Cuando cada una llama `POST
  account/change-plan { "planId": "inicial" }`, `POST account/cancel` y `POST account/resume` · Entonces las nueve
  respuestas son 403 con `{"error":"Tu rol no permite esta acción"}`, la suscripción queda igual y el `fetch` simulado no
  recibe llamadas
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C13 · solo un admin cambia, cancela o reanuda»
- **C14** · Dado A · Cuando el admin llama `POST account/change-plan` con `{ "planId": "no_existe" }` y luego con `{}` ·
  Entonces las dos responden 400 con `{"error":"El plan no existe"}` y la suscripción queda igual
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C14 · plan inexistente»
- **C15** · Dado A `activa` con `cancelarAlFinal: true` y `planProximo: "inicial"`, y la empresa B «Otra Empresa» `activa`,
  manual, con `cancelarAlFinal: true` y `periodoFin: "2027-02-01T03:00:00.000Z"` · Cuando se corre la tarea `cobros` con
  `ahora = 2027-01-02T12:00:00.000Z`, dos veces · Entonces A queda `suspendida` con `suspendidaPor: "cancelacion"`, sin
  `cancelarAlFinal`, `planProximo` ni `morosaDesde`, y sin registros `pago_fallido` en sus avisos; `GET account` del admin
  de A responde 200 con `estado` `"suspendida"` y `motivoSuspension` `"cancelacion"`; B no cambia
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C15 · al fin del período la cancelación suspende la cuenta»
- **C16** · Dado A con Mercado Pago, `cancelarAlFinal: true` y `periodoFin: "2027-01-01T03:00:00.000Z"` · Cuando se corre
  la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z`, dos veces · Entonces entre las dos corridas el `fetch` simulado
  recibe exactamente 1 `PUT` a `https://mp.prueba.test/preapproval/pre-123` con cuerpo `status` `"canceled"`, y A queda
  `suspendida` con `suspendidaPor: "cancelacion"`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C16 · Mercado Pago: la tarea cancela la preaprobación»
- **C17** · Dado A con Mercado Pago, `cancelarAlFinal: true` y `periodoFin` vencido, un `fetch` simulado que responde 500
  a todo `PUT`, y la empresa D manual `activa` con `cancelarAlFinal: true` y `periodoFin: "2027-01-01T03:00:00.000Z"` ·
  Cuando se corre la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z` · Entonces la tarea termina sin lanzar; A sigue
  `activa` con `cancelarAlFinal: true`; D queda `suspendida` con `suspendidaPor: "cancelacion"`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C17 · un error del proveedor no suspende ni detiene a las demás»
- **C18** · Dado `RUTAS` con las tres rutas nuevas y `capabase_core/test/aislamiento/casos-cambios-plan.ts` con un caso por
  cada una · Cuando se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` · Entonces termina con
  código 0 (casos C4 «ninguna ruta con sesión sin caso» y C5 «toda ruta con sesión pide sesión» en verde), `RUTAS` tiene
  `{ metodo: "POST", patron: "account/change-plan", sesion: true }`, lo mismo con `account/cancel` y `account/resume`, sin
  `operador`, y cada una sin cookie responde 401 con `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** el comando (salida sin `FAIL`) y `git diff origin/dev...HEAD -- 'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'`
  muestra las tres líneas agregadas `emp("POST", "account/change-plan"),`, `emp("POST", "account/cancel"),` y
  `emp("POST", "account/resume"),`

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-cambios` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `cobro-morosidad.test.ts` de RF-23 y `consola-acciones.test.ts`
(el `change-plan` del operador sigue rigiendo desde ya).

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** las tres rutas y la tarea escriben en `suscripciones`; la tarea suspende cuentas. Con Mercado Pago
  en un ambiente real, `PUT /preapproval/{id}` con `paused` o `canceled` deja de cobrar al cliente y `canceled` no se
  deshace (irreversible en el proveedor). Mitigación: primero el proveedor y después el cambio local (C8, C17); todas las
  pruebas usan `fetch` simulado, reloj fijo, datos inventados y la base en archivo o PGlite; nunca Mercado Pago ni la base
  reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** tres rutas nuevas con sesión de empresa: el revisor-seguridad mira rol admin (C13), soporte de
  solo lectura (C13) y aislamiento (C18). `MP_ACCESS_TOKEN` es secreto: en las pruebas va un valor inventado y nunca se
  escribe en un log ni en una respuesta.
- **Choque con RF-23 (mismo bloque):** su C12 manda a mora toda suscripción manual `activa` con `periodoFin` vencido; esta
  spec saca de esa regla a las que tienen `cancelarAlFinal: true` (C15). Se construyen juntas en el bloque 3.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**` y `capabase_core/src/engine/**` (skill `reglas-proyecto`
  §revisor-riesgo; `factory.config.json` `riesgo.reglas_proyecto`) y `capabase_core/src/cobro/**` y
  `capabase_core/src/plataforma/**` (mismo listado). Sin auto-merge: lo revisa smorales-ia. Nada de `.claude/`, `.github/`
  ni `*.check.mjs`.
- **S1** · Los bloques 1 y 2 dejan: el punto único de eventos en `capabase_core/src/cobro/aplicar.ts`, la interfaz en
  `capabase_core/src/cobro/proveedor.ts`, el adaptador manual en `cobro/manual.ts` (RF-20 §4) y el de Mercado Pago en
  `cobro/mercadopago.ts`, un campo de proveedor en la suscripción (`manual` si falta, RN-09) y el id de la preaprobación
  (diseño §5: `idExternoSuscripcion`); RF-23 deja la tarea `cobros` en `cobro/morosidad.ts` (`01-spec-RF-23.md` §4). Fuente:
  RF-18, RF-21, diseño §5 y §9.1. Si un bloque anterior eligió otro archivo, se corrige la fila de §4 antes de construir
  este bloque.
- **S2** · «Rige desde el próximo período» = el plan pedido se guarda en `planProximo` y pasa a `planId` cuando el
  `pago_confirmado` abre el período nuevo (RF-18: «pago confirmado → … período nuevo»). Con Mercado Pago el monto nuevo
  se cobra en ese mismo cobro (`PUT` de C4). Fuente: RF-24, RF-18 y diseño §9.3 («Rige desde el próximo cobro»).
- **S3** · Solo un admin cambia, cancela o reanuda. Fuente: RF-19 («Solo admins» en los datos de facturación, que la fila
  liga a contratar) y la convención del motor (`engine/capabase.ts:480-481`: ajustes de la empresa con
  `requireRole(s, "admin")`). RF-24 no nombra el rol: P1. No se exige correo confirmado (RF-06 lo pide para «contratar» e
  «invitar», no para cambiar o cancelar): P6.
- **S4** · Estados: `change-plan` y `cancel` en `activa` o `pago_pendiente`; `resume` con `cancelarAlFinal: true` y
  `ahora < periodoFin`. Fuente: RF-39 «según `v0/plan`» (`plan-actual.tsx:62`: `enCurso = activa || pago_pendiente`;
  líneas 76-77 y 134-139) y RF-24 («antes de que venza»). Los textos de los 409 («Tu cuenta no tiene un plan en curso»,
  «Tu plan ya está cancelado», «Tu plan no tiene una cancelación pendiente») son técnicos y siguen el patrón 409 del núcleo
  (`plataforma/suscripciones.ts:77,86`): la Spec no los fija (P2). «El plan no existe» es el texto que ya usa el núcleo
  (`plataforma/acciones.ts:75`). El 409 de miembros lleva el literal de RF-24; su código HTTP no lo fija la Spec.
- **S5** · Miembros actuales = personas + invitaciones pendientes, como RF-12 (`miembrosDe`, `plataforma/limites.ts:34`); la
  comparación es «`limites.miembros` del plan nuevo < miembros actuales» (3 miembros y plan de 3 → se permite, C3).
- **S6** · Orden: rol (403) → plan (400) → estado (409) → miembros (409) → proveedor → cambio local. Un error del proveedor
  no se atrapa en la ruta: lo responde el manejador general del handler con un código ≥ 500 (`api/handler.ts:396-398`), y el
  adaptador lo arma como diga RF-21.
- **S7** · El cierre de la cancelación lo hace la tarea diaria `cobros` (RF-28 la lista como diaria; RF-24 dice «la
  tarea»), antes de la regla de mora de RF-23. `ProveedorCobro` (RF-18) no trae un método para el cierre: se agrega uno
  **opcional** (con `mercadopago` hace el `PUT` con `canceled`; `manual`, Flow y Lemon Squeezy no lo necesitan, porque
  cancelan al final del período por sí solos: RF-43 `at_period_end=1`, RF-44 «vence al final del período»), así la
  batería de contrato y los adaptadores futuros no cambian. Un error del proveedor deja la suscripción sin cerrar para la
  corrida siguiente.
- **S8** · Las tres rutas responden `{"ok":true}`, como las demás mutaciones sin cuerpo propio del handler
  (`api/handler.ts:161,170,183`); la Spec no fija la respuesta.

## 7. Preguntas abiertas
- P1 · ¿Cambiar, cancelar y reanudar el plan son solo para admins (S3)? · **Bloquea:** no · **Se resuelve con:** Spec RF-24
  (agregar «Solo admins» o el rol que corresponda), respuesta de smorales-ia.
- P2 · ¿Qué textos llevan los 409 de RF-24 («Tu cuenta no tiene un plan en curso», «Tu plan ya está cancelado», «Tu plan no
  tiene una cancelación pendiente»)? · **Bloquea:** no (S4) · **Se resuelve con:** Spec RF-24 (hoy solo fija «Quita personas
  antes de cambiar a este plan»).
- P3 · Con `mercadopago`, ¿qué pasa al cambiar a un plan sin precio (RN-07: «se contrata solo con cobro manual»), a un plan
  oculto, o al pedir un cambio con la cancelación pendiente? · **Bloquea:** no (ningún criterio lo fija; §3 NO) · **Se
  resuelve con:** Spec RF-24, RN-07 y RF-10, respuesta de smorales-ia.
- P4 · Al cerrar la cancelación (`suspendida (cancelacion)`), ¿se emite `cuenta_suspendida` a los admins y con qué
  `{motivo}`? · **Bloquea:** no (no se emite; RF-24 no lo nombra) · **Se resuelve con:** RF-24 y RF-30 (fila
  `cuenta_suspendida`); misma pregunta que `01-spec-RF-23.md` P1 para impago.
- P5 · ¿`GET account` entrega `cancelarAlFinal` (y el plan próximo) para que la pantalla Plan muestre «Reanudar plan» y la
  fecha de término, como hace `v0/plan` (`plan-actual.tsx:32,63`)? · **Bloquea:** no (para esta tanda solo backend) · **Se
  resuelve con:** Spec RF-11 (lista de campos de `GET account`) y RF-39.
- P6 · ¿Cambiar de plan exige el correo confirmado, como contratar (RF-06)? · **Bloquea:** no (S3) · **Se resuelve con:**
  Spec RF-06 y RF-24.

## 8. Fuera de la Spec
- `cancelarAlFinal` y el plan próximo en la respuesta de `GET account`: los usa el v0 de la pantalla Plan
  (`capa_estructura_sass/v0/plan/components/estructura/plan/plan-actual.tsx:32,63,76-77`), pero RF-11 no los lista (P5).
- El texto «El cambio rige desde tu próximo período (…). No se cobran diferencias.» del v0
  (`dialogo-cambiar-plan.tsx:80-82`) es de la pantalla (RF-39), no de esta tanda.
