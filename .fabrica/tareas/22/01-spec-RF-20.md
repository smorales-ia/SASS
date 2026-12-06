# Spec · tarea 22 · RF-20 · Cobro manual (bloque 1 · proveedor, contrato y facturación)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-20.
- **Rehecha con las respuestas del issue** (`issue.md` §Respuestas, 06-12): RF-20 · P1, P2, P3; RF-19 · P5 (orden de
  contratar); RF-21 · P4 (doble suscripción); RF-18 · P2 e INT-1 · P3 (texto de `pago_recibido`).

## 1. Objetivo
El admin de una empresa contrata un plan con `POST account/subscribe { planId }`: el plan pedido queda guardado como
`planProximo` y, con el proveedor `manual` (el de omisión), recibe las instrucciones de pago y los operadores activos
reciben el correo «Pedido de plan con pago manual» (reintentable). Cuando un operador registra el pago desde la consola
(RF-16), ese pago se aplica como `pago_confirmado`: la cuenta queda `activa` con el plan pedido. Sin esto no hay forma de
vender un plan sin pasarela (RN-09). Solo backend (issue «Notas»).

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-20** (mapa: línea 85, sin ⚠): respuesta `{ tipo: "instrucciones", texto }`,
  `CAPABASE_COBRO_INSTRUCCIONES` o «Te contactaremos para coordinar el pago.», aviso a los operadores, pago del operador
  (RF-16) aplicado como `pago_confirmado`.
- Spec §1.6 · RF-18 (proveedor `manual` de omisión; un plan sin precio usa siempre `manual`; `pago_confirmado` aplicado en
  un solo lugar y una sola vez, clave `<proveedor>:<id externo>` en `eventos_cobro`). RF-19 («Solo admins»; 400 «Completa
  los datos de facturación de tu empresa» al contratar). RF-24 (regla de miembros, «Quita personas antes de cambiar a este
  plan»). RF-21 (con otro proveedor, `POST account/subscribe` responde lo que da su `iniciar`).
- Spec §1.3 · RF-06 (sin correo confirmado no se contrata: 403 «Confirma tu correo para continuar»). §1.4 · RF-10
  (`visible`, `precioMensual`), RF-12 (miembros = personas + invitaciones pendientes), RF-13 (con la cuenta suspendida
  el plan sigue disponible). §1.5 · RF-14 (operadores `activo`, consola en `/plataforma`), RF-16 (`POST
  plataforma/orgs/:id/payments`, `POST plataforma/notifications/:id/retry`), RF-17 (sesión de soporte = lector).
- Spec §1.7 · RF-25 (un aviso por destinatario y canal; el correo que falla se reintenta), RF-30 (textos de
  `operador_pago_manual` y `pago_recibido`). RN-05 (montos texto CLP), RN-07 (plan sin precio → manual), RN-09.
- **Respuestas** (`issue.md` §Respuestas): RF-20 · P1 (`planProximo` al contratar, `aplicar` lo pasa a `planId`, regla de
  miembros con texto en un solo lugar; nacen en el bloque 1 y RF-24 los reutiliza) · RF-20 · P2 (correos a operadores
  reintentables, registro con `operadorId`, «El operador ya no está activo») · RF-20 · P3 (plan oculto → 400 salvo el
  actual) · RF-19 · P5 (orden fijo de contratar; esta spec crea la ruta y su caso de aislamiento) · RF-21 · P4 (409 «Tu
  cuenta ya tiene un plan contratado…» desde `activa` o `pago_pendiente`) · RF-18 · P2 (`{monto}` «$45.000», `{periodo}`
  con el nombre del mes) · INT-1 · P3 (`{plan}` de `pago_recibido` = el plan pagado, el nuevo).
- ADR-034 (capa estructural; módulo `cobro` en `capabase_core`) · ADR-002 (el cambio va al núcleo) · ADR-010 (el pago lo
  registra una persona).
- Specs hermanas leídas: `01-spec-RF-18.md` (crea `cobro/proveedor.ts`, `cobro/manual.ts` salvo `iniciar`,
  `cobro/aplicar.ts`, `app.cobro.{proveedor, proveedorPara, aplicar}`; su NO deja aquí `iniciar` del manual, la ruta, el
  aviso y que `payments` llame a `aplicar`), `01-spec-RF-19.md` (crea en `cuentas/facturacion.ts` la función del 400 que
  esta ruta llama; su NO deja aquí la ruta, su caso de aislamiento y el 403 de RF-06), `01-spec-RF-21.md` (`iniciar(org,
  plan)`; su NO deja la ruta a RF-19 y RF-20), `01-spec-RF-24.md` (reutiliza `planProximo`, el paso de `aplicar` y la
  regla de miembros), `01-spec-RF-28.md` (la tarea horaria llama a `Avisos.reintentar` y no lo cambia). Tanda #18:
  `.fabrica/tareas/18/01-spec-RF-29.md` línea 109 (`operador_pago_manual` «lo emite RF-20») y
  `.fabrica/tareas/18/01-spec-RF-16.md` línea 38.
- Código medido (FA-48), 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob); `RUTAS` no tiene `account/subscribe`
  (`capabase_core/src/api/rutas.ts:23-122`); `avisos/avisos.ts:186-188` devuelve `[]` para `operadores` y su reintento
  (`:250-253`, `:319-320`) busca a la persona por `uid`; `plataforma/cobros.ts:63` dice «No cambia la suscripción (RF-20,
  tanda B)»; `Suscripcion` no tiene `planProximo` (`types.ts:580-590`); `plataforma/operadores.ts:2-3` es el único que
  abre `operadores` y `Operadores.listar()` (`:293`) entrega `id`, `email` y `activo`; `miembrosDe` en
  `plataforma/limites.ts:34`; `exigirCorreoVerificado` en `cuentas/verificacion.ts:22`; `requireRole` en
  `engine/capabase.ts:378`; un error que no es `HttpError` sale 500 «Algo no salió bien. Inténtalo de nuevo en unos
  segundos.» (`api/handler.ts`). Nada de RF-20 está hecho.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `POST account/subscribe { planId }` como ruta con sesión de empresa (`emp`) en `RUTAS`, con su caso en la matriz de
  aislamiento (RF-03; respuesta RF-19 · P5).
- Comprobaciones en este orden fijo, cada una sin efectos si falla (respuesta RF-19 · P5): rol admin (403 «Tu rol no
  permite esta acción»; editor, lector y soporte) → correo confirmado (403 «Confirma tu correo para continuar») → plan
  (400 «El plan no existe» si falta `planId`, no existe o tiene `visible: false` y no es el `planId` actual; respuesta
  RF-20 · P3) → datos de facturación (la función de RF-19) → plan ya contratado (409 «Tu cuenta ya tiene un plan
  contratado. Para cambiarlo usa Cambiar plan.» con la cuenta `activa` o `pago_pendiente`; respuesta RF-21 · P4) →
  miembros (409 «Quita personas antes de cambiar a este plan» si `limites.miembros` del plan < miembros actuales;
  respuesta RF-20 · P1) → proveedor y aviso.
- Con la cuenta `prueba` o `suspendida` (cualquier motivo) se contrata, sin el 402 de solo lectura (RF-13, RF-21 · P4;
  S4).
- Proveedor = `app.cobro.proveedorPara(plan)` de RF-18 (un plan sin precio → `manual`). La respuesta 200 es lo que
  devuelve su `iniciar(org, plan)`; `iniciar` del `manual` en `cobro/manual.ts` devuelve `{ tipo: "instrucciones",
  texto }` con `CAPABASE_COBRO_INSTRUCCIONES` o, sin valor o vacía, «Te contactaremos para coordinar el pago.».
- Tras `iniciar`, el plan pedido queda en `Suscripcion.planProximo` sin tocar `planId`, `estado`, período ni crear cobro;
  si es el `planId` actual, la suscripción queda sin `planProximo` (respuesta RF-20 · P1). Si `iniciar` rechaza, nada se
  guarda (S6).
- Solo con el proveedor `manual`: aviso `operador_pago_manual`, un correo a cada operador `activo: true`; el registro
  guarda `operadorId`, nunca el correo (respuesta RF-20 · P2). Sin operadores activos, o con el correo caído, contratar
  responde igual (RN-09, RF-25). Cada pedido avisa (S3).
- Reintentos de los correos a operadores (respuesta RF-20 · P2): `Avisos.reintentar` (la tarea horaria) y
  `POST plataforma/notifications/:id/retry` envían al correo actual del operador por su `operadorId`; si ya no existe o
  está inactivo, el aviso queda `fallido` con `error` «El operador ya no está activo».
- `Suscripcion.planProximo?: string` en `types.ts` y el paso de `cobro/aplicar.ts`: un `pago_confirmado` aplicado pasa
  `planProximo` a `planId` y lo borra antes de armar el aviso (respuestas RF-20 · P1, INT-1 · P3).
- La regla de miembros para un plan, con su texto, en un solo lugar (`plataforma/limites.ts`), exportada para RF-24.
- `POST plataforma/orgs/:id/payments` (RF-16): tras registrar el cobro, lo aplica como `pago_confirmado` con
  `app.cobro.aplicar("manual", …)`, `idExterno` = id del cobro creado (S5). Un pago inválido (400) no aplica nada.
- Ajustar las dos pruebas existentes que fijan «el pago no cambia la suscripción» (§4).

**NO**
- La interfaz `ProveedorCobro`, `cobroFromEnv`, `proveedorPara`, el aviso único del log, la colección `eventos_cobro`,
  el resto de `aplicar` (cobro pagado, estado, período nuevo y su regla con `manual`, `proveedor`, `pago_recibido` y su
  texto, la suspensión del operador que manda), `sincronizar`, `cambiarPlan`, `cancelar`, `reanudar` del manual, las rutas
  `cobro/:proveedor/*` y la batería de contrato (→ #22 RF-18 · Spec §1.6, mismo bloque; están en su SÍ).
- `GET/PUT account/billing-profile` y la función del 400 «Completa los datos de facturación de tu empresa» (→ #22 RF-19
  · Spec §1.6, mismo bloque; en su SÍ). Aquí solo se la llama, en su lugar del orden.
- El adaptador `mercadopago` y su `iniciar` (→ #22 RF-21 · Spec §1.6, bloque 2; en su SÍ).
- `account/change-plan`, `cancel`, `resume` y `planProximo` en `GET account` (→ #22 RF-24 · Spec §1.6, bloque 3; en su
  SÍ, respuesta RF-24 · P5).
- `POST plataforma/orgs/:id/sync` con `sincronizar` (respuesta RF-18 · P4: «se construye en el bloque 3», `issue.md:25`).
- Morosidad, `cuenta_reactivada` y `cuenta_suspendida` (→ #22 RF-23 · Spec §1.6, bloque 3) y la ruta de la tarea horaria
  que llama a `Avisos.reintentar` (→ #22 RF-28 · Spec §1.7, bloque 4; en su SÍ).
- Que anular un cobro manual (`PATCH plataforma/payments/:id`) deshaga la activación: la Spec no lo dice.
- Una fila de bitácora de empresa al contratar; pantallas, el SDK (`capabase_core/src/client.ts`),
  `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (la tanda es solo backend).
- Cambiar textos o el catálogo (`avisos/textos.ts`, `avisos/catalogo.ts`): `operador_pago_manual` ya tiene el texto de
  RF-30. Tocar `plataforma/operadores.ts`, `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas o
  refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/manual.ts` | crear (con RF-18, mismo bloque) | `iniciar` del manual: `{ tipo: "instrucciones", texto }` con `CAPABASE_COBRO_INSTRUCCIONES` o el texto por omisión |
| `capabase_core/src/cobro/contratar.ts` | crear | `POST account/subscribe`: el orden de §3, `proveedorPara`, `iniciar`, `planProximo` y el aviso `operador_pago_manual` |
| `capabase_core/src/cobro/aplicar.ts` | crear (con RF-18, mismo bloque) | en `pago_confirmado`, `planProximo` pasa a `planId` y se borra antes del aviso |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | método que fija o borra `planProximo` en un solo `update`; el `update` del pago confirmado (RF-18) suma el paso de `planProximo` |
| `capabase_core/src/plataforma/limites.ts` | modificar | regla de miembros para un plan (409 con el texto de RF-24), exportada |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.planProximo?: string` |
| `capabase_core/src/avisos/avisos.ts` | modificar | destinatario `operadores` (activos, por una función que pasa el motor), `Aviso.operadorId?`, y los dos reintentos por `operadorId` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "account/subscribe")` |
| `capabase_core/src/api/handler.ts` | modificar | la acción de la ruta, que delega en el motor |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar la contratación; pasar a `Avisos` los operadores (`Operadores.listar`) y a `AccionesConsola` el `aplicar` |
| `capabase_core/src/plataforma/acciones.ts` | modificar | `payments`: tras registrar el cobro, `aplicar("manual", [pago_confirmado])` |
| `capabase_core/src/plataforma/cobros.ts` | modificar | el comentario de `registrarPago` deja de decir «No cambia la suscripción» |
| `capabase_core/test/cobro-manual.test.ts` | crear | pruebas de C1–C21 |
| `capabase_core/test/aislamiento/casos-contratar.ts` | crear | caso `POST account/subscribe` de la matriz (C22) |
| `capabase_core/test/consola-acciones.test.ts` | modificar | C9: tras el pago la suscripción queda `activa` (hoy espera `prueba`, línea 343) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | C21: `extend-trial` antes del pago (con la cuenta `activa` respondería 409, línea 378) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo), no co-ubicadas: gana la
skill y se reporta. `cobro/manual.ts` y `cobro/aplicar.ts` los crea el mismo bloque con RF-18: un solo archivo cada uno.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86; `Correo` simulado, nunca un envío real; montos como texto): empresa A
«Empresa Prueba» con su admin «Ana Prueba» (`admin@prueba.test`, `correoVerificado: true`), sin otras personas ni
invitaciones, y perfil de facturación completo (razón social «Empresa Prueba SpA», RUT `11.111.111-1`, giro «Servicios»,
dirección «Calle Prueba 123», comuna «Santiago», correo `facturas@prueba.test`); suscripción de A `prueba`, `planId:
"profesional"`, `pruebaHasta: "2026-12-30T00:00:00.000Z"`. Planes: `inicial` «Inicial» (`precioMensual: "45000"`,
`limites.miembros: 3`, visible), `profesional` «Profesional» (`"90000"`, `miembros: 10`, visible), `especial` «Especial»
(`"120000"`, `miembros: 10`, `visible: false`), `a_convenir` «A convenir» (`""`, `miembros: 50`, visible). Operadores
`op1@ejemplo.test` (`activo: true`) y `op2@ejemplo.test` (`activo: false`). `CAPABASE_COBRO` y
`CAPABASE_COBRO_INSTRUCCIONES` sin valor; `CAPABASE_APP_URL=https://app.ejemplo.test`. «Contratar X» = la persona
llama `POST /api/account/subscribe` con `{ "planId": "X" }`. «Sin efectos» = la suscripción de A igual (`toEqual`) a la
de antes, `cobros` de A vacía, ningún registro `operador_pago_manual` en `avisos` de A y el `Correo` sin llamadas.
«El simulado» = un `ProveedorCobro` de prueba con `id: "ensayo"` y métodos espía, pasado como `CapabaseConfig.cobro`
(RF-18).

- **C1** · Dado A y `CAPABASE_COBRO_INSTRUCCIONES` sin valor (y, en otra corrida, en `""`) · Cuando el admin contrata
  `inicial` · Entonces responde 200 con el cuerpo exacto `{"tipo":"instrucciones","texto":"Te contactaremos para coordinar
  el pago."}`; la suscripción de A queda con `planProximo: "inicial"`, `planId: "profesional"`, `estado: "prueba"` y los
  mismos `pruebaHasta`, `periodoInicio` y `periodoFin`; `cobros` de A sigue vacía
  · **Respuesta:** issue.md §Respuestas RF-20 · P1
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C1 · instrucciones por omisión y plan próximo guardado»
- **C2** · Dado A y `CAPABASE_COBRO_INSTRUCCIONES` = «Transfiere a la cuenta 000-000 del Banco Ejemplo» · Cuando el admin
  contrata `inicial` · Entonces responde 200 con `{"tipo":"instrucciones","texto":"Transfiere a la cuenta 000-000 del Banco
  Ejemplo"}`
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C2 · instrucciones de la variable»
- **C3** · Dado A · Cuando el admin contrata `inicial` · Entonces el `Correo` recibe exactamente 1 llamada, con `para`
  `op1@ejemplo.test`, `asunto` «Pedido de plan con pago manual» y un `texto` que empieza con «Empresa Prueba pidió el plan
  Inicial. Coordina el pago y regístralo en la consola: https://app.ejemplo.test/plataforma» y termina en «.»; ninguna
  llamada a `op2@ejemplo.test`; `avisos` de A tiene exactamente 1 registro `operador_pago_manual`, con `canal: "correo"`,
  `operadorId` = id de op1 y sin `uid`, y `JSON.stringify` de ese registro no contiene `op1@ejemplo.test`; ningún
  registro de ese evento con `canal: "app"`
  · **Respuesta:** issue.md §Respuestas RF-20 · P2
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C3 · avisa solo a los operadores activos, sin guardar su correo»
- **C4** · Dado A · Cuando el admin contrata `inicial` y después contrata `profesional` (su `planId` actual) · Entonces las
  dos responden 200; el `Correo` recibe 2 llamadas a `op1@ejemplo.test` y el `texto` de la segunda empieza con «Empresa
  Prueba pidió el plan Profesional.»; la suscripción de A queda con `planId: "profesional"` y sin `planProximo`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 · **Supuesto:** S3, S10
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C4 · cada pedido avisa y el plan actual no queda como próximo»
- **C5** · Dado A con op1 también `activo: false` · Cuando el admin contrata `inicial` · Entonces responde 200 con el
  cuerpo de C1, el `Correo` no recibe llamadas, `avisos` de A no tiene registros `operador_pago_manual` y la suscripción
  queda con `planProximo: "inicial"`
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C5 · sin operadores activos contratar responde igual»
- **C6** · Dado A y un `Correo` que lanza `Error("caído")` · Cuando el admin contrata `inicial` · Entonces responde 200 con
  el cuerpo de C1 y el registro `operador_pago_manual` queda con `estado: "pendiente"`, `intentos: 1`, `error` «caído» y
  `operadorId` = id de op1
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C6 · el correo caído no cambia la respuesta»
- **C7** · Dado A con una persona `editor`, una `lector` (las dos con correo confirmado) y una sesión de soporte (RF-17)
  de A · Cuando cada una contrata `inicial` · Entonces las tres responden 403 con `{"error":"Tu rol no permite esta
  acción"}`, sin efectos
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C7 · solo un admin contrata»
- **C8** · Dado A con su admin en `correoVerificado: false` · Cuando contrata `inicial` · Entonces responde 403 con
  `{"error":"Confirma tu correo para continuar"}`, sin efectos
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C8 · sin correo confirmado no se contrata»
- **C9** · Dado A · Cuando el admin contrata `no_existe` y luego llama la ruta con `{}` · Entonces las dos responden 400
  con `{"error":"El plan no existe"}`, sin efectos
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C9 · plan inexistente»
- **C10** · Dado A · Cuando el admin contrata `especial` (`visible: false`) · Entonces responde 400 con `{"error":"El plan
  no existe"}`, sin efectos; y dado A con `planId: "especial"` (fijado por el operador), cuando el admin contrata
  `especial`, responde 200 con el cuerpo de C1 y la suscripción queda con `planId: "especial"` y sin `planProximo`
  · **Respuesta:** issue.md §Respuestas RF-20 · P3
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C10 · un plan oculto solo si ya es el actual»
- **C11** · Dado A con la suscripción en `estado: "activa"` (y, en otra corrida, `"pago_pendiente"`) · Cuando el admin
  contrata `inicial` · Entonces responde 409 con `{"error":"Tu cuenta ya tiene un plan contratado. Para cambiarlo usa
  Cambiar plan."}`, sin efectos; y dado A `suspendida` con `suspendidaPor: "operador"` (y, en otra corrida, `"impago"`),
  el mismo pedido responde 200 con el cuerpo de C1 (no 402) y la suscripción queda con `planProximo: "inicial"` y el mismo
  `estado` y `suspendidaPor`
  · **Respuesta:** issue.md §Respuestas RF-21 · P4 · **Supuesto:** S4
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C11 · con plan contratado se responde 409; prueba y suspendida contratan»
- **C12** · Dado A con dos personas más (editor y lector) y una invitación pendiente (4 miembros) · Cuando el admin
  contrata `inicial` (`miembros: 3`) · Entonces responde 409 con `{"error":"Quita personas antes de cambiar a este
  plan"}`, sin efectos; tras anular la invitación (3 miembros) el mismo pedido responde 200 y deja `planProximo: "inicial"`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 · **Supuesto:** S8
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C12 · contratar aplica la regla de miembros»
- **C13** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Quita personas antes de cambiar a este plan» aparece exactamente una vez, en `capabase_core/src/plataforma/limites.ts`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 («texto en un solo lugar»)
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C13 · el texto de miembros vive en un solo lugar»
- **C14** · Dado A con una condición fallida más una posterior · Cuando se contrata en cada variante · Entonces responde la
  primera del orden: (a) una persona `editor` con `correoVerificado: false` contrata `no_existe` → 403 «Tu rol no permite
  esta acción»; (b) el admin con `correoVerificado: false` contrata `no_existe` → 403 «Confirma tu correo para
  continuar»; (c) A sin perfil de facturación, el admin contrata `no_existe` → 400 «El plan no existe»; (d) A sin perfil y
  `activa`, el admin contrata `inicial` → 400 «Completa los datos de facturación de tu empresa»; (e) A `activa` con 4
  miembros, el admin contrata `inicial` → 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.»;
  todas sin efectos
  · **Respuesta:** issue.md §Respuestas RF-19 · P5
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C14 · orden fijo de las comprobaciones»
- **C15** · Dado A en un motor con el simulado, cuyo `iniciar` resuelve `{ tipo: "redirigir", url:
  "https://pago.ejemplo.test/p-1" }` · Cuando el admin contrata `inicial` y después `a_convenir` · Entonces la primera
  responde 200 con `{"tipo":"redirigir","url":"https://pago.ejemplo.test/p-1"}`, `iniciar` del simulado se llamó una vez
  con la empresa A y el plan `inicial`, la suscripción queda con `planProximo: "inicial"` y el `Correo` no recibe
  llamadas; la segunda responde 200 con el cuerpo de C1, `iniciar` del simulado sigue con 1 llamada, la suscripción queda
  con `planProximo: "a_convenir"` y el `Correo` recibe 1 llamada a `op1@ejemplo.test` cuyo `texto` empieza con «Empresa
  Prueba pidió el plan A convenir.»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 («con `manual` y con Mercado Pago»)
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C15 · otro proveedor responde su iniciar; sin precio va manual»
- **C16** · Dado A en el motor de C15 con `iniciar` del simulado que rechaza `new Error("Proveedor respondió 503")` ·
  Cuando el admin contrata `inicial` · Entonces responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos
  segundos."}`, sin efectos (sin `planProximo`)
  · **Supuesto:** S6
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C16 · si el proveedor falla no se guarda nada»
- **C17** · Dado A tras contratar `inicial` (`planProximo: "inicial"`) y op1 con sesión de consola · Cuando op1 llama
  `POST plataforma/orgs/<id de A>/payments` con `{ "monto": "45000", "fecha": "2026-12-21", "medio": "transferencia",
  "periodo": "2026-12", "motivo": "Transferencia recibida" }` · Entonces responde 201; la suscripción de A queda con
  `estado: "activa"`, `planId: "inicial"` y sin `planProximo`; `cobros` de A tiene exactamente 1 registro (`estado:
  "pagado"`, `proveedor: "manual"`, `monto: "45000"`, `registradoPor` = id de op1); `eventos_cobro` tiene el registro
  con id `manual:<id de ese cobro>`; y `avisos` de A tiene un registro `pago_recibido` con `canal: "app"`, `uid` = id de
  la admin y `cuerpo` exacto «Recibimos el pago de $45.000 por el plan Inicial de Empresa Prueba, período diciembre de
  2026. Gracias.»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1, RF-18 · P2, INT-1 · P3 · **Supuesto:** S5
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C17 · el pago del operador se aplica como pago_confirmado con el plan pedido»
- **C18** · Dado A en el motor de C15 tras contratar `inicial` (`planProximo: "inicial"`) · Cuando se llama
  `app.cobro.aplicar("ensayo", [{ tipo: "pago_confirmado", orgId: <A>, idExterno: "pago-1", monto: "45000", moneda: "CLP",
  fecha: "2026-12-21", periodo: "2026-12" }])` · Entonces la suscripción de A queda con `estado: "activa"`, `planId:
  "inicial"` y sin `planProximo`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C18 · el pago confirmado de otro proveedor también aplica el plan próximo»
- **C19** · Dado A tras contratar `inicial` · Cuando op1 llama `POST plataforma/orgs/<id de A>/payments` con el cuerpo de
  C17 pero `"monto": "45.000"` · Entonces responde 400; la suscripción sigue `prueba` con `planProximo: "inicial"` y
  `planId: "profesional"`; `cobros` de A está vacía; `eventos_cobro` no tiene registros cuyo id empiece con `manual:`;
  `avisos` de A no tiene `pago_recibido`
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C19 · un pago inválido no aplica nada»
- **C20** · Dado el registro `operador_pago_manual` `pendiente` de C6 y un `Correo` que ya no falla · Cuando se llama
  `app.avisos.reintentar(<creado del registro + 2 h>)` · Entonces el `Correo` recibe 1 llamada a `op1@ejemplo.test` y el
  registro queda `enviado` con `intentos: 2`; con op1 puesto en `activo: false` antes de reintentar (y, en otra corrida,
  con su registro de `operadores` borrado), el `Correo` no recibe llamadas y el registro queda `fallido` con `error` «El
  operador ya no está activo»
  · **Respuesta:** issue.md §Respuestas RF-20 · P2
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C20 · el reintento horario llega al operador por su id»
- **C21** · Dado un registro `operador_pago_manual` de A `fallido` con `operadorId` de op1, y un tercer operador
  `op3@ejemplo.test` activo con sesión de consola · Cuando op3 llama `POST plataforma/notifications/<id del registro>/retry`
  · Entonces responde 200 con `{"ok":true,"estado":"enviado"}` y el `Correo` recibió 1 llamada a `op1@ejemplo.test`; con
  op1 en `activo: false`, responde 409 con `{"error":"El operador ya no está activo"}`, el `Correo` no recibe llamadas y
  el registro sigue `fallido` con `error` «El operador ya no está activo»
  · **Respuesta:** issue.md §Respuestas RF-20 · P2 · **Supuesto:** S7
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C21 · el reintento desde la consola llega al operador por su id»
- **C22** · Dado `RUTAS` con la ruta nueva y `capabase_core/test/aislamiento/casos-contratar.ts` con el caso `POST
  account/subscribe` (propio) · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` · Entonces termina
  con 0 fallos, `RUTAS` tiene `{ metodo: "POST", patron: "account/subscribe", sesion: true }` sin `operador`, y la ruta
  sin cookie responde 401 `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»,
  «C5 · toda ruta con sesión pide sesión» y «C8 · A queda igual después de la matriz»; y `git diff origin/dev...HEAD --
  'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'` muestra la línea agregada `emp("POST", "account/subscribe"),`
- **C23** · Dado las dos pruebas de §4 ajustadas (en la nube, antes `test -d node_modules || pnpm install
  --frozen-lockfile`, FA-138) · Cuando corren `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/core
  typecheck` · Entonces los dos salen con código 0 y `consola-acciones.test.ts` › «C9 · registrar un pago manual» espera
  `estado` `activa`
  · **Verifica:** esos dos comandos y `git diff origin/dev...HEAD -- 'capabase_core/test/consola-acciones.test.ts'
  ':(exclude).fabrica'` (la línea con `toBe("prueba")` del C9 pasa a `toBe("activa")`)

Regla D (botón en vuelo, gerundio): no aplica, la tanda no trae pantallas (issue «Notas»: «Solo backend»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** contratar escribe `planProximo` y `avisos` y envía correos a operadores; con un proveedor de correo
  real (`brevo`, `webhook`) el correo sale y no se deshace. El pago del operador escribe `cobros`, `eventos_cobro`,
  `suscripciones` y `avisos` y pasa la cuenta a `activa` con el plan pedido (se revierte solo con otra acción del operador,
  con motivo). Las pruebas usan `Correo` simulado, el simulado de cobro y stores en memoria o PGlite; nunca un proveedor
  real. Ningún secreto nuevo: `CAPABASE_COBRO_INSTRUCCIONES` es texto que ve el cliente.
- **Riesgo de seguridad:** ruta nueva con sesión de empresa: el revisor-seguridad mira rol admin (C7), correo confirmado
  (C8) y aislamiento (C22). El registro del aviso guarda `operadorId`, no el correo del operador (C3); el aviso lleva solo
  el nombre de la empresa y del plan.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**` y `capabase_core/src/engine/**` (skill `reglas-proyecto`
  §revisor-riesgo) y `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` (`factory.config.json` →
  `riesgo.reglas_proyecto`). Sin auto-merge: lo revisa smorales-ia.
- **S1** · `{plan}` del aviso = `nombre` del plan («Inicial»), `{empresa}` = `org.name`: RF-30 es texto para personas.
- **S2** · `{enlace}` = `CAPABASE_APP_URL` (sin barra final) + una ruta que empieza con `/plataforma` (RF-14); el detalle lo
  elige el constructor (C3 mide el prefijo).
- **S3** · Cada `POST account/subscribe` que llega al aviso usa un período propio (un id nuevo) en la clave de RF-25: dos
  pedidos avisan dos veces (C4), como hace `suspend` con el id de su fila (`plataforma/acciones.ts:63`).
- **S4** · Con la cuenta `suspendida`, contratar no llama a `exigirCuentaActiva` (`plataforma/solo-lectura.ts:19`): RF-13
  deja el plan disponible y la respuesta RF-21 · P4 dice «desde `prueba` o `suspendida` sí se contrata» (C11).
- **S5** · `pago_confirmado` del pago manual: `idExterno` = id del cobro que crea `registrarPago`; `aplicar` no crea un
  segundo cobro (`01-spec-RF-18.md` S11 y C6).
- **S6** · `planProximo` se guarda solo después de que `iniciar` resuelve; si rechaza, el error sale como 500 genérico del
  handler y nada queda escrito (respuesta RF-19 · P5: «proveedor y aviso» es el último paso).
- **S7** · El reintento desde la consola de un correo cuyo operador ya no está activo responde 409 con «El operador ya no
  está activo», como hoy responde 409 «La persona ya no está en la empresa» (`avisos/avisos.ts:320`); el registro queda
  `fallido` con ese `error` (respuesta RF-20 · P2).
- **S8** · Miembros actuales = `miembrosDe` (personas + invitaciones pendientes, RF-12, `plataforma/limites.ts:34`); se
  rechaza si `limites.miembros` del plan pedido < miembros actuales (`01-spec-RF-24.md` S5).
- **S9** · `Avisos` recibe del motor una función que entrega los operadores (`Operadores.listar()`), porque
  `plataforma/operadores.ts` es el único que abre `operadores` (`:2-3`).
- **S10** · «Si es el `planId` actual, sin `planProximo`» (respuesta RF-20 · P1) se lee también como: contratar el plan
  actual borra un `planProximo` anterior (C4). Ver P1.

## 7. Preguntas abiertas
- P1 · Contratar el plan actual cuando ya hay un `planProximo` pedido antes, ¿lo borra (S10, C4) o lo deja? · **Bloquea:**
  no (S10) · **Se resuelve con:** respuesta RF-20 · P1 («si es el `planId` actual, sin `planProximo`»), smorales-ia.

## 8. Fuera de la Spec
- Documentar `CAPABASE_COBRO_INSTRUCCIONES` en `capabase_core/README.md` (diseño §15): la Spec no lo pide.
- Una fila de bitácora de la empresa al contratar: la Spec no la pide.
- Que anular un cobro manual deshaga la activación o el cambio de plan.
