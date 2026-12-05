# Spec · tarea 22 · INT-1 · Integración de la tanda B (bloque 6 · cobro, tareas y bienvenida)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 6/6 «integración» (INT-1), después de los bloques 1–5 (RF-18…RF-24, RF-28, RF-31…RF-33).

## 1. Objetivo
Probar juntas, en el núcleo, las piezas que los bloques 1–5 construyen por separado: contratar con Mercado Pago y volver a la
app, el pago que llega por notificación y por `sincronizar` aplicado una sola vez, el cambio de plan que entra con el período
nuevo, la mora que avanza con `POST plataforma/tareas` hasta la suspensión y el pago que la reactiva, la cancelación que cierra
la tarea, el cobro manual desde el fin de la prueba con su factura, y la bienvenida con su trabajo de muestra. Lo usan los admins
y personas de cada empresa (API) y el programador de tareas. No agrega comportamiento: solo pruebas de integración y, si una
prueba encuentra una pieza sin conectar, el cableado mínimo de §4.

## 2. Contexto (fuentes)
- Specs de la tanda, todas `Estado: LISTA` (fuente de cada criterio; se citan por RF y Cn): `01-spec-RF-18.md`,
  `01-spec-RF-19.md`, `01-spec-RF-20.md` (bloque 1), `01-spec-RF-21.md` (bloque 2), `01-spec-RF-22.md`, `01-spec-RF-23.md`,
  `01-spec-RF-24.md` (bloque 3), `01-spec-RF-28.md` (bloque 4), `01-spec-RF-31.md`, `01-spec-RF-32.md`, `01-spec-RF-33.md`
  (bloque 5). El issue no trae Respuestas (`issue.md:18-20`, sección vacía): rigen los supuestos de cada spec.
- Spec §1.6 · RF-18…RF-24 · §1.7 · RF-25, RF-28, RF-30 y su tabla «Textos de avisos» · §1.8 · RF-31…RF-33 · §1.4 · RF-11,
  RF-12, RF-13 · §1.5 · RF-16, RF-17 · §1.2 · RF-03 · §1.1 · RN-01, RN-02, RN-05, RN-07, RN-09. Leídas por el mapa
  (`docs/brain/spec-mapa.md`); ninguna con ⚠ (`00-recepcion.md` §Requisitos).
- Skill `spec-factory` §Tanda (cuatro clases: navegación, permisos, estados, documentos) · referencia de la fábrica §Tanda (los
  tests de un bloque cerrado no se tocan).
- Skill `reglas-proyecto`: la prueba del núcleo va en `capabase_core/test/` (gana sobre los tests co-ubicados de `spec-factory`;
  se reporta); «la prueba del jurídico sigue en verde»; montos como texto canónico. Skill `stack-app` §Doppler (un secreto
  nunca en un log ni en una respuesta). Skill `plataforma-datos`: aún sin plataforma; la «fila de auditoría» de cada paso de
  la clase estados es aquí el registro de `eventos_cobro` (RF-18) y los registros de `avisos` (RF-25), porque ninguna spec de la
  tanda pide bitácora de la empresa (`01-spec-RF-19.md` §3 NO, `01-spec-RF-24.md` §3 NO, `01-spec-RF-31.md` §8).
- ADR-034 · ADR-002 · ADR-010 · RO-86 (datos inventados). Issue #22 «Notas» (`issue.md:16`): «todas las pruebas simulan
  fetch» · «Solo backend».
- Código medido (FA-48), 05-dic-2026: no existe ningún archivo de la tanda (`capabase_core/src/{cobro,tareas,bienvenida}/` no
  existen; Grep de `eventos_cobro`, `tareas_corridas`, `test-kit` y «Completa los datos de facturación» en `capabase_core/src`
  sin resultados; «Mi organización» solo en `capabase_core/src/engine/capabase.ts:321`). Existen
  `capabase_core/test/integracion-cuentas.test.ts` e `integracion-consola.test.ts` (tanda #18; los modifican RF-28 y RF-33) y
  el ayudante `capabase_core/test/ayudantes/operador.ts:48` (`entrarComoOperador`). La sesión de soporte responde 403 a todo lo
  que no es GET (`capabase_core/src/api/handler.ts:388`). Públicas de hoy en la matriz: `capabase_core/test/aislamiento.test.ts:344-348`.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Contratar con Mercado Pago de punta a punta: el cuerpo de `POST /preapproval` lleva el correo de facturación guardado por
  RF-19, el `back_url` es una ruta que existe y la vuelta redirige a la app sin activar nada (une RF-18, RF-19, RF-20, RF-21).
- Pago confirmado por notificación firmada y recuperado otra vez por la tarea `cobros` (`sincronizar`): un solo cobro, un solo
  registro en `eventos_cobro`, la cuenta `activa` y el cobro en el historial (une RF-18, RF-21, RF-22, RF-23, RF-28).
- El recorrido del estado con Mercado Pago: cambio de plan → rechazo → mora con avisos de los días 0, 3 y 7 corridos por
  `POST plataforma/tareas` → suspensión por impago → pago que reactiva y hace entrar el plan próximo (une RF-18, RF-21, RF-23,
  RF-24, RF-28).
- Cancelar, reanudar y cancelar con Mercado Pago, y el cierre al fin del período por la tarea, sin mora (une RF-21, RF-23,
  RF-24, RF-28).
- Cobro manual desde el fin de la prueba: la tarea cierra la prueba, el admin contrata, el operador registra el pago y la
  factura, la cuenta vuelve a `activa` y el admin descarga el PDF (une RF-16, RF-20, RF-22, RF-28, RF-33).
- Permisos de las 12 rutas nuevas con sesión por rol (admin, editor, lector, soporte, sin sesión), con la cuenta suspendida por
  impago, y las rutas de máquina (`cobro/:proveedor/*`, `plataforma/tareas`); `RUTAS` final y la matriz de aislamiento completa.
- Plan sin precio y perfil incompleto con Mercado Pago configurado (RN-07, RF-19) y el aviso a los operadores solo en el cobro
  manual (RF-20).
- Puntos únicos que los bloques 1–5 no deben duplicar: `eventos_cobro`, `tareas_corridas`, los textos únicos, la batería fuera
  del código de producción y las comparaciones en tiempo constante.
- Bienvenida: correo al crear la cuenta, trabajo de muestra que no cuenta como trabajo generado, recordatorio del día 3 por
  `POST plataforma/tareas` y la misma regla de «trabajo generado» en `GET onboarding` y en el recordatorio (une RF-28, RF-31,
  RF-32, RF-33).
- Fin de la prueba por `POST plataforma/tareas` y al arrancar el servidor, con un solo camino de suspensión y un solo
  `prueba_terminada` (une RF-28, RF-31, RF-32, RF-33).
- Toda la suite del núcleo, la del jurídico y el typecheck en verde con los 5 bloques juntos.
- Solo si un criterio encuentra una pieza de la tanda sin conectar: el cableado mínimo de §4 (una entrada de `RUTAS`, la
  llamada de una entrada de tareas a su cuerpo, la elección del proveedor o el perfil que contratar pasa al adaptador).

**NO**
- Comportamiento nuevo: ninguna regla, ruta, texto ni estado que no esté en una spec de la tanda. Si para que dos bloques calcen
  falta una regla, es una pregunta (§7), no un cambio aquí.
- Rehacer un bloque o cambiar sus tests: los `capabase_core/test/*.test.ts` y `capabase_core/test/aislamiento/casos-*.ts` que
  crean o modifican los bloques 1–5, `capabase_core/test/aislamiento.test.ts` y el ayudante
  `capabase_core/test/ayudantes/operador.ts` (aquí solo se usa) (referencia de la fábrica §Tanda).
- Pantallas, el SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md` y la pantalla Plan (Spec §1.9 RF-37,
  RF-39: fuera de esta tanda; `issue.md:16` «Solo backend»).
- Flow y Lemon Squeezy (Spec §1.10 RF-43, RF-44; `issue.md:16`: «NO entran en esta tanda»).
- Las decisiones que dejan abiertas las specs de los bloques (p. ej. `01-spec-RF-23.md` P1, `01-spec-RF-24.md` P4: avisar
  `cuenta_suspendida`): ningún criterio de aquí las fija.
- `capabase_core/docs/PRIVACIDAD.md` (→ #22 RF-28 · Spec §1.7, bloque 4; su §3 SÍ lo tiene), editar
  `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), dependencias nuevas, `package.json`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cobro.test.ts` | crear | C1…C10 (bloques 1–4 juntos, Mercado Pago y manual con `fetch` y correo simulados) |
| `capabase_core/test/integracion-bienvenida.test.ts` | crear | C11…C13 (bloques 4 y 5 juntos) |
| `capabase_core/src/api/rutas.ts` | modificar | solo si C8 encuentra una ruta de la tanda sin su entrada o sin su marca; nada más |
| `capabase_core/src/tareas/tareas.ts` | modificar | solo si C2, C3, C4, C5, C11, C12 o C13 encuentran una entrada de la lista que no llama al cuerpo de su bloque (cableado); nada más |
| `capabase_core/src/cobro/contratar.ts` | modificar | solo si C1 o C9 encuentran que contratar no usa el proveedor de `proveedorPara(plan)` o no pasa a `iniciar` el perfil de facturación guardado (cableado); nada más |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de pruebas
co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Todo inventado (RO-86). Regla D y textos de pantalla: no aplican (sin pantallas, `issue.md:16`).

**Datos comunes de `capabase_core/test/integracion-cobro.test.ts`** (C1…C10). Antes de crear el motor, `vi.stubEnv` con
`CAPABASE_APP_URL=https://app.prueba.test`, `CAPABASE_COBRO=mercadopago`, `MP_ACCESS_TOKEN=token-falso-de-prueba`,
`MP_WEBHOOK_SECRET=secreto-falso-de-prueba`, `MP_API_URL=https://mp.prueba.test`,
`CAPABASE_CRON_SECRET=cron-prueba-0000-0000`, y `CAPABASE_DIAS_GRACIA`, `CAPABASE_DIAS_PRUEBA`, `CAPABASE_PLAN_PRUEBA`,
`CAPABASE_COBRO_INSTRUCCIONES` y `CAPABASE_OPERADOR_IPS` vacíos. **Motor MP** = `Capabase` con `new MemoryStore()`, un doble
de `Correo.enviar` que anota `{ para, asunto, texto, html }` (nunca un envío real) y el pack «con muestras» de
`01-spec-RF-32.md` §5 con `branding.productName` «Producto Prueba»; reloj con `vi.useFakeTimers({ toFake: ["Date"] })` en
T0 = `2026-12-01T12:00:00.000Z` antes de crearlo. **Motor manual** = igual, con `CAPABASE_COBRO` y las tres `MP_*` vacías.
Tras `whenReady()`, en la colección `planes`: `profesional` con `precioMensual: "29900"`, `inicial` con `"19900"` y `empresa`
sin cambios (`""`). **Empresa A lista** = `POST /api/auth/register { orgName: "Empresa Prueba", name: "Ana", email:
"ana@prueba.test", password: "secreta123" }` en T0 (cookie A1), Ana con `correoVerificado: true`, `PUT
/api/account/billing-profile { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion:
"Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" }` con A1 (200), y Beto (`editor`) y Lía
(`lector`) insertados en `users` de A, verificados, con sus cookies B1 y L1 de `POST /api/auth/login`. **`fetch` simulado**
(`vi.stubGlobal`, anota cada llamada con método, URL y cuerpo): `POST https://mp.prueba.test/preapproval` → 201 `{ "id":
"pre-1", "init_point": "https://mp.prueba.test/pagar/pre-1" }`; `GET https://mp.prueba.test/preapproval/pre-1` → 200 `{ "id":
"pre-1", "status": "authorized", "external_reference": <id de A> }`; `GET
https://mp.prueba.test/preapproval/search?external_reference=<id de A>` → 200 con `pre-1` en estado `authorized`; la consulta
y la búsqueda de cobros autorizados (rutas de `POR_CONFIRMAR_MP`, `01-spec-RF-21.md`) → los cobros que fija cada criterio;
todo `PUT https://mp.prueba.test/preapproval/pre-1` → 200. **Cobro MP X pagado (o rechazado) por M el F** = la consulta del
cobro autorizado X responde el estado pagado (o rechazado) de `POR_CONFIRMAR_MP`, importe M, fecha F y suscripción `pre-1`.
**Notificación de X** = `POST /api/cobro/mercadopago/notificacion?data.id=X&type=subscription_authorized_payment`, sin cookie,
con `x-request-id: req-1` y la firma válida de `01-spec-RF-21.md` §5 calculada con el reloj del momento. **Tareas en t** = reloj
en t y `POST /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000`. **Avisos de A** = la colección `avisos`
de `store.paraEmpresa(<id de A>)`. **OP** = la cookie que devuelve `entrarComoOperador(app, handlers, { email:
"operador@prueba.test", nombre: "Operador Prueba" })` (`capabase_core/test/ayudantes/operador.ts`); los correos del ayudante no
cuentan. **PDF de prueba** = los bytes de `"%PDF-1.4\n% factura de prueba\n"`. Llamadas por `createHandlers(app)` con
`Request` estándar (las mutaciones con cookie llevan el `Origin` que exige el handler).

- **C1** · Dado el motor MP y la empresa A lista · Cuando Ana llama `POST /api/account/subscribe { "planId": "profesional" }` con
  A1, y después se pide `GET` al camino del `back_url` que viajó a Mercado Pago (sin el origen `https://app.prueba.test`), con
  el parámetro de la vuelta de `POR_CONFIRMAR_MP` igual a `pre-1` y sin cookie, y Ana llama `GET /api/account` y `GET
  /api/account/payments` · Entonces `subscribe` responde 200 con `{ "tipo": "redirigir", "url":
  "https://mp.prueba.test/pagar/pre-1" }`; el `fetch` recibió un solo `POST https://mp.prueba.test/preapproval` cuyo cuerpo trae
  `payer_email: "facturas@prueba.test"`, `external_reference` = id de A, `reason: "Producto Prueba · plan Profesional"`,
  `auto_recurring.transaction_amount: 29900` y `back_url: "https://app.prueba.test/api/cobro/mercadopago/vuelta"`; la vuelta
  responde 303 con `Location` = `https://app.prueba.test/configuracion/plan?pago=confirmando`; `account` trae `estado:
  "prueba"`; `payments` trae `{ "items": [] }`; y los avisos de A no tienen `operador_pago_manual`
  · **Integración:** navegación (une RF-19 C2 · RF-20 C1 · RF-21 C1, C2, C5 · RF-18 C14 · RF-22 C3)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C1 · contratar con Mercado Pago lleva al pago y la vuelta regresa a la app sin activar»
- **C2** · Dado el estado final de C1 y el cobro MP `PAGO-1` pagado por 29900 el `2026-12-05T15:00:00Z`, que también devuelve la
  búsqueda de cobros autorizados de `pre-1` · Cuando con el reloj en T1 = `2026-12-05T15:00:00.000Z` llega la notificación de
  `PAGO-1` dos veces, después se corren las tareas en T1 y Ana llama `GET /api/account` y `GET /api/account/payments` · Entonces
  las dos notificaciones responden 200; las tareas responden 200 con la entrada `cobros` en `estado: "corrida"`; la colección
  `eventos_cobro` tiene exactamente un registro, de id `mercadopago:PAGO-1`; los cobros de A son exactamente uno (`estado:
  "pagado"`, `proveedor: "mercadopago"`, `monto: "29900"`, `periodo: "2026-12"`); la suscripción de A queda `activa` con
  `proveedor: "mercadopago"`, `periodoInicio: "2026-12-05T15:00:00.000Z"` y `periodoFin: "2027-01-05T15:00:00.000Z"`;
  `account` trae `estado: "activa"` y `plan.id: "profesional"`; `payments` trae un solo ítem con `periodo: "2026-12"`, `monto:
  "29900"`, `estado: "pagado"` y sin `folio`; y los avisos de A tienen exactamente 2 `pago_recibido` (app y correo), de Ana y
  ninguno de Beto ni de Lía, cuyo cuerpo es «Recibimos el pago de $29.900 por el plan Profesional de Empresa Prueba, período
  2026-12. Gracias.»
  · **Integración:** estados (une RF-21 C10, C16 · RF-18 C4, C5, S2 · RF-23 C13 · RF-28 C11, C22 · RF-22 C2)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C2 · el pago llega por notificación y por sincronizar y se aplica una vez»
- **C3** · Dado el estado final de C2 · Cuando, en orden: (a) en T1 + 1 h Ana llama `POST /api/account/change-plan { "planId":
  "inicial" }`; (b) con el reloj en T2 = `2027-01-05T16:00:00.000Z` llega la notificación de `PAGO-2`, rechazado; (c) se corren
  las tareas en `2027-01-08T16:00:00.000Z`, en `2027-01-12T16:00:00.000Z` y en `2027-01-15T16:00:00.000Z`, y tras la última Ana
  llama `GET /api/account`, `POST /api/onboarding/sample-job` y `GET /api/account/payments`; (d) con el reloj en
  `2027-01-16T16:00:00.000Z` llega la notificación de `PAGO-3`, pagado por 19900 el `2027-01-16T16:00:00Z`, y Ana llama `GET
  /api/account` y `GET /api/account/payments` · Entonces tras (a) responde 200 `{"ok":true}`, el `fetch` recibió exactamente 1
  `PUT https://mp.prueba.test/preapproval/pre-1`, con `auto_recurring.transaction_amount: 19900`, y la suscripción tiene `planId:
  "profesional"` y `planProximo: "inicial"`; tras (b) la notificación responde 200, la suscripción queda `pago_pendiente` con
  `morosaDesde: "2027-01-05T16:00:00.000Z"` y hay 2 `pago_fallido` de Ana cuyo cuerpo contiene «No pudimos cobrar el plan
  Profesional de Empresa Prueba:» y «https://app.prueba.test/configuracion/plan antes del 15 de enero de 2027»; tras la primera
  corrida de (c) son 4, tras la segunda 6 y tras la tercera 6, y tras la tercera la suscripción queda `suspendida` con
  `suspendidaPor: "impago"`; `account` trae `estado: "suspendida"` y `motivoSuspension: "impago"`; `sample-job` responde 402 con
  `code: "cuenta_suspendida"`; `payments` responde 200 con 1 ítem; tras (d) la notificación responde 200, la suscripción queda
  `activa` con `planId: "inicial"`, sin `planProximo`, `morosaDesde` ni `suspendidaPor`, y `periodoFin:
  "2027-02-16T16:00:00.000Z"`; `account` trae `estado: "activa"` y `plan.id: "inicial"`; `payments` trae 2 ítems con `periodo`
  `"2027-01"` y `"2026-12"` en ese orden y `monto` `"19900"` y `"29900"`; los avisos de A suman 2 `cuenta_reactivada` y 2
  `pago_recibido` nuevos cuyo cuerpo contiene «Recibimos el pago de $19.900» y «período 2027-01»; y `eventos_cobro` tiene
  exactamente `mercadopago:PAGO-1`, `mercadopago:PAGO-2` y `mercadopago:PAGO-3`
  · **Integración:** estados (une RF-24 C1, C2, C4 · RF-21 C11, C17 · RF-18 C7, C8 · RF-23 C1, C3, C5, C6, C9 · RF-28 C22 ·
  RF-32 C5 · RF-22 C2, C8)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C3 · cambio de plan, mora por tareas, suspensión por impago y reactivación»
- **C4** · Dado el estado final de C2 · Cuando en T1 + 1 h Ana llama `POST /api/account/cancel`, `POST /api/account/resume` y
  `POST /api/account/cancel`; se corren las tareas en `2027-01-06T15:00:00.000Z` y en `2027-01-07T15:00:00.000Z`; y Ana llama
  `GET /api/account`, `GET /api/account/payments` y `POST /api/account/subscribe { "planId": "profesional" }` · Entonces las
  tres primeras responden 200; los `PUT https://mp.prueba.test/preapproval/pre-1` del `fetch`, en orden, llevan `status`
  `"paused"`, `"authorized"`, `"paused"` y `"canceled"`, y el de `"canceled"` es uno solo entre las dos corridas; la suscripción
  queda `suspendida` con `suspendidaPor: "cancelacion"`, sin `cancelarAlFinal` ni `morosaDesde`; los avisos de A no tienen
  `pago_fallido`; `account` trae `estado: "suspendida"` y `motivoSuspension: "cancelacion"`; `payments` trae 1 ítem; y
  `subscribe` responde 200 con `tipo: "redirigir"`
  · **Integración:** estados (une RF-24 C5, C6, C7, C15, C16 · RF-23 C12 · RF-28 C22 · RF-20 C9 · RF-21 C2)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C4 · cancelar, reanudar y el cierre al fin del período»
- **C5** · Dado el motor manual, la empresa A lista y OP · Cuando, en orden: se corren las tareas en `2026-12-12T12:00:00.000Z`
  y en `2026-12-16T12:00:00.000Z`; Ana llama `POST /api/account/subscribe { "planId": "profesional" }`; el operador llama `POST
  /api/plataforma/orgs/<id de A>/payments { "monto": "45000", "fecha": "2026-12-16", "medio": "transferencia", "periodo":
  "2026-12", "motivo": "Transferencia recibida" }` y `PUT /api/plataforma/payments/<id de ese cobro>/invoice` (formulario con
  `folio` «F-1001» y `file` = el PDF de prueba); y Ana llama `GET /api/account`, `POST /api/onboarding/sample-job`, `GET
  /api/account/payments` y `GET /api/account/payments/<id de ese cobro>/invoice` · Entonces la primera corrida deja 2
  `prueba_por_terminar` de Ana; la segunda trae la entrada `prueba` con `estado: "corrida"` y `detalle: { suspendidas: 1 }`, la
  suscripción queda `suspendida` con `suspendidaPor: "fin_prueba"` y hay 2 `prueba_terminada`; `subscribe` responde 200 con
  `{"tipo":"instrucciones","texto":"Te contactaremos para coordinar el pago."}` y el doble de correo recibió 1 mensaje a
  `operador@prueba.test` con asunto «Pedido de plan con pago manual» y un texto que contiene «Empresa Prueba pidió el plan
  Profesional.» y «https://app.prueba.test/plataforma»; `payments` del operador responde 201 y la factura 200; `account` trae
  `estado: "activa"` y no trae `motivoSuspension`; `sample-job` responde 201; `eventos_cobro` tiene `manual:<id del cobro>`; los
  cobros de A son exactamente uno; `payments` trae un ítem con `monto: "45000"`, `periodo: "2026-12"`, `estado: "pagado"` y
  `folio: "F-1001"`; la descarga responde 200 con `Content-Type: application/pdf` y el cuerpo igual byte a byte al PDF de
  prueba; y los avisos de A tienen 2 `pago_recibido` y ningún `cuenta_reactivada` ni `cuenta_suspendida`
  · **Integración:** estados · documentos (une RF-28 C16 · RF-33 C8, C10, C15 · RF-20 C1, C3, C9, C10 · RF-18 C6, S4 · RF-23 S7
  · RF-22 C2, C4 · RF-32 C2)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C5 · del fin de la prueba al pago manual con factura»
- **C6** · Dado el estado final de C5 (A `activa`, cobro con factura) y una sesión de soporte S de A creada con `POST
  /api/plataforma/orgs/<id de A>/impersonate { "motivo": "Revisar el plan" }` por OP · Cuando Beto (B1), Lía (L1), S y una
  petición sin cookie llaman, cada uno, las 12 rutas de abajo (`:id` = el cobro de C5; cuerpos: `planId: "inicial"` en
  `change-plan` y `subscribe`, `paso: "equipo"` en `skip`, el perfil de A en `PUT billing-profile`), y después Ana (A1) las
  llama en el mismo orden · Entonces cada respuesta tiene el código de esta tabla, toda 403 trae `error` «Tu rol no permite esta
  acción», toda 401 trae «Tu sesión terminó. Vuelve a entrar.», y tras las llamadas de Beto, Lía, S y sin sesión la suscripción
  de A, su registro de `orgs` (`perfilFacturacion`, `bienvenida`) y el doble de correo no cambiaron, y los trabajos de A solo
  suman el que crea Beto con `sample-job`:

  | Ruta | Ana | Beto | Lía | S | sin sesión |
  |---|---|---|---|---|---|
  | `GET account/billing-profile` · `PUT account/billing-profile` | 200 | 403 | 403 | 403 | 401 |
  | `POST account/subscribe` | 200 | 403 | 403 | 403 | 401 |
  | `GET account/payments` · `GET account/payments/:id/invoice` | 200 | 200 | 200 | 200 | 401 |
  | `POST account/change-plan` · `POST account/cancel` · `POST account/resume` | 200 | 403 | 403 | 403 | 401 |
  | `GET onboarding` | 200 | 200 | 200 | 200 | 401 |
  | `POST onboarding/skip` · `POST onboarding/hide` | 200 | 403 | 403 | 403 | 401 |
  | `POST onboarding/sample-job` | 201 | 201 | 403 | 403 | 401 |

  · **Integración:** permisos (une RF-19 C5, C6 · RF-20 C6 · RF-22 C7 · RF-24 C7, C13 · RF-31 C10, C11 · RF-32 C4 · RF-17)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C6 · lo que ve y hace cada rol en las rutas de la tanda»
- **C7** · Dado el estado final de C5 con la suscripción de A fijada en el store en `estado: "suspendida"`, `suspendidaPor:
  "impago"` y `morosaDesde: "2026-12-20T12:00:00.000Z"` · Cuando Ana (A1) llama, en orden, `GET` y `PUT
  account/billing-profile`, `POST account/subscribe { "planId": "profesional" }`, `GET account/payments`, `GET
  account/payments/<id del cobro>/invoice`, `GET onboarding`, `POST onboarding/skip { "paso": "equipo" }`, `POST
  onboarding/hide`, `POST account/change-plan { "planId": "inicial" }`, `POST account/cancel` y `POST onboarding/sample-job` ·
  Entonces las ocho primeras responden 200 (ninguna 402); `change-plan` y `cancel` responden 409 con `error` «Tu cuenta no tiene
  un plan en curso»; y `sample-job` responde 402 con `code: "cuenta_suspendida"`
  · **Integración:** permisos (une RF-13 · RF-19 C7 · RF-20 C9 · RF-22 C8 · RF-24 C11 · RF-31 C12 · RF-32 C5)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C7 · con la cuenta suspendida por impago»
- **C8** · Dado el motor MP con la empresa A lista y `RUTAS` de `capabase_core/src/api/rutas.ts` con los 5 bloques · Cuando la
  prueba lee `RUTAS`; se llama `POST /api/plataforma/tareas` con A1 como cookie y sin `Authorization`, y con `Authorization:
  Bearer <token de la sesión de Ana>`; `POST /api/cobro/manual/notificacion` sin cookie; `POST
  /api/cobro/mercadopago/notificacion?data.id=PAGO-9&type=subscription_authorized_payment` con A1 y sin `x-signature`; y se corre
  desde la raíz `pnpm --filter @capabase/core exec vitest run aislamiento integracion-consola` · Entonces `RUTAS` trae con
  `sesion: false` y sin `operador` exactamente `GET health`, `GET pack`, `POST auth/login`, `POST auth/register`, `POST
  auth/logout`, `POST auth/verify`, `POST auth/forgot`, `POST auth/reset`, `GET auth/invitation/:token`, `POST
  auth/invitation/:token/accept`, `GET plans`, `POST cobro/:proveedor/notificacion`, `GET cobro/:proveedor/vuelta` y `POST
  cobro/:proveedor/vuelta`; trae con `sesion: true` y sin `operador` las 12 rutas de la tabla de C6; trae `POST
  plataforma/tareas` con `operador: true` y `sesion: false`; las dos llamadas a `plataforma/tareas` responden 401 y
  `tareas_corridas` no gana registros; `cobro/manual` responde 404 con `{"error":"Ruta no encontrada"}`; la de `mercadopago` con
  cookie responde 401 sin llamadas al `fetch` ni registros en `eventos_cobro`; y el comando sale con código 0
  · **Integración:** permisos (une RF-03 C1, C4, C5 · RF-18 C13, C15 · RF-19 C14 · RF-20 C12 · RF-21 C6, C7 · RF-22 C1, C10 ·
  RF-24 C18 · RF-28 C10, C13 · RF-31 C14 · RF-32 C1, C9)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C8 · RUTAS final y rutas de máquina» y el comando, código 0
- **C9** · Dado el motor MP, la empresa A lista pero con `perfilFacturacion` borrado de su registro de `orgs`, y OP (un operador
  activo) · Cuando Ana llama `POST /api/account/subscribe { "planId": "profesional" }`; después vuelve a guardar el perfil de los
  datos comunes y llama `POST /api/account/subscribe { "planId": "empresa" }` · Entonces la primera responde 400 con `error`
  «Completa los datos de facturación de tu empresa» y el `fetch` no recibió ninguna llamada a `https://mp.prueba.test`; la segunda
  responde 200 con `{"tipo":"instrucciones","texto":"Te contactaremos para coordinar el pago."}`, el `fetch` sigue sin llamadas a
  `https://mp.prueba.test` y el doble de correo recibió 1 mensaje a `operador@prueba.test` con asunto «Pedido de plan con pago
  manual» y un texto que contiene «Empresa Prueba pidió el plan Empresa.»
  · **Integración:** documentos (une RF-19 C9 · RF-18 C3 · RF-20 C1, C3 · RF-21 C2, C3 · RN-07)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C9 · perfil incompleto y plan sin precio con Mercado Pago configurado»
- **C10** · Dado los 5 bloques construidos · Cuando la prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  `"eventos_cobro"` (entre comillas dobles) aparece solo en `capabase_core/src/cobro/aplicar.ts`; `"tareas_corridas"` solo en
  `capabase_core/src/tareas/tareas.ts`; «Completa los datos de facturación de tu empresa» exactamente una vez, en
  `capabase_core/src/cuentas/facturacion.ts`; «Mi organización» exactamente una vez, en `capabase_core/src/bienvenida/estado.ts`;
  `timingSafeEqual` aparece en `capabase_core/src/cobro/mercadopago.ts` y en `capabase_core/src/tareas/tareas.ts`; ningún
  archivo tiene un `import`, `import(` o `export … from` cuyo módulo contiene `test-kit`; y solo
  `capabase_core/src/cobro/contrato.test-kit.ts` importa un módulo que contiene `vitest`
  · **Integración:** estados (une RF-18 C9, C18 · RF-19 C15 · RF-21 C9 · RF-23 §3 NO «no se crea otro» · RF-28 C14 · RF-31 C15)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C10 · un solo lugar para cada pieza compartida»

**Datos comunes de `capabase_core/test/integracion-bienvenida.test.ts`** (C11…C13): los mismos `vi.stubEnv` de arriba salvo
`CAPABASE_COBRO` y las `MP_*`, vacías (cobro manual); motor manual con `new MemoryStore()`, el doble de correo y el pack «con
muestras»; reloj en T0. **Empresa A** = registrada con el `POST /api/auth/register` de arriba en T0 (cookie A1), Ana verificada,
y Beto (`editor`) insertado en `users` de A. **Empresa C** = registrada en T0 con `{ orgName: "Empresa Ejemplo", name: "Carla",
email: "carla@prueba.test", password: "secreta456" }` (cookie C1) y un trabajo insertado en `jobs` de C con `status:
"pendiente_revision"` y un elemento en `outputs`. «Tareas en t» y «avisos de A» como arriba.

- **C11** · Dado las empresas A y C · Cuando Ana llama `GET /api/onboarding`, `POST /api/onboarding/sample-job` y otra vez `GET
  /api/onboarding`; Carla (C1) llama `GET /api/onboarding`; y se corren las tareas en `2026-12-04T12:00:00.000Z` · Entonces los
  dos primeros correos del doble para `ana@prueba.test` tienen, en orden, asunto «Confirma tu correo» y «Tu cuenta en Producto
  Prueba está lista», y el `html` del segundo trae `href="https://app.prueba.test/bienvenida"`; los dos `onboarding` de Ana traen
  `empresa.hecho: true`, `equipo.hecho: true` (Beto), `primer_trabajo.hecho: false`, `listo.hecho: false` y `oculta: false`;
  `sample-job` responde 201; el `onboarding` de Carla trae `primer_trabajo.hecho: true`; las tareas traen la entrada
  `bienvenida` con `estado: "corrida"`; los avisos de A tienen 2 `bienvenida_recordatorio` de Ana y ninguno de Beto; el doble de
  correo recibió exactamente 1 mensaje con asunto «Tu primer documento en Producto Prueba», para `ana@prueba.test`, cuyo `html`
  trae `href="https://app.prueba.test/bienvenida"`; y la empresa C no tiene `bienvenida_recordatorio`
  · **Integración:** navegación (une RF-33 C1, C4, C7, S3, S8 · RF-31 C4, C5, S2 · RF-32 C2 · RF-28 C3)
  · **Verifica:** `capabase_core/test/integracion-bienvenida.test.ts` › «C11 · la muestra no cuenta como trabajo generado y el recordatorio lleva a la bienvenida»
- **C12** · Dado el estado final de C11 · Cuando se corren las tareas en `2026-12-12T12:00:00.000Z` dos veces, en
  `2026-12-15T12:00:00.000Z` y en `2026-12-16T12:00:00.000Z`, y tras la tercera corrida Ana llama `GET /api/account`, `GET
  /api/onboarding` y `POST /api/onboarding/sample-job` · Entonces la primera corrida deja 2 `prueba_por_terminar` de Ana cuyo
  cuerpo contiene «termina el 15 de diciembre de 2026» y «https://app.prueba.test/configuracion/plan»; la segunda trae las 8
  entradas `saltada` y no agrega avisos; la tercera trae la entrada `prueba` con `detalle: { suspendidas: 2 }` (A y C), las
  suscripciones de A y de C quedan `suspendida` con `suspendidaPor: "fin_prueba"`, los avisos de A tienen exactamente 2
  `prueba_terminada` de Ana y ningún `cuenta_suspendida`, y los trabajos de A siguen siendo 1; `account` trae
  `motivoSuspension: "fin_prueba"`; `onboarding` responde 200; `sample-job` responde 402 con `code: "cuenta_suspendida"`; y la
  cuarta corrida trae `prueba` con `detalle: { suspendidas: 0 }` y los `prueba_terminada` de A siguen siendo 2
  · **Integración:** estados (une RF-28 C4, C16 · RF-33 C8, C9, C10, C11, C15 · RF-31 C12 · RF-32 C5 · RN-02)
  · **Verifica:** `capabase_core/test/integracion-bienvenida.test.ts` › «C12 · el fin de la prueba por las tareas suspende y avisa una sola vez»
- **C13** · Dado un `MemoryStore` en el que un primer motor registró la empresa A en T0 · Cuando con el reloj en
  `2026-12-16T12:00:00.000Z` se crea un segundo motor con ese mismo store y se espera su `whenReady()`, y después un tercero en
  el mismo instante con el mismo store · Entonces tras el segundo la suscripción de A está `suspendida` con `suspendidaPor:
  "fin_prueba"`, los avisos de A tienen exactamente 2 `prueba_terminada` y ningún `prueba_por_terminar`, y `tareas_corridas`
  tiene `prueba:2026-12-16` y `bienvenida:2026-12-16`; tras el tercero los `prueba_terminada` siguen siendo 2
  · **Integración:** estados (une RF-28 C15 · RF-33 C10, C11, C12)
  · **Verifica:** `capabase_core/test/integracion-bienvenida.test.ts` › «C13 · al arrancar se cierra la prueba vencida una sola vez»
- **C14** · Dado los 5 bloques y este construidos · Cuando se corren desde la raíz (antes, `test -d node_modules || pnpm install
  --frozen-lockfile`, FA-138) `pnpm --filter @capabase/core test`, `pnpm --filter capausuario_nicho_juridico test` y `pnpm
  typecheck` · Entonces los tres terminan con código 0 y la salida de vitest del núcleo trae `integracion-cobro.test.ts`,
  `integracion-bienvenida.test.ts`, `integracion-cuentas.test.ts`, `integracion-consola.test.ts` y `aislamiento.test.ts` sin
  «failed»
  · **Integración:** estados (une el «suite en verde» de cada spec: RF-18 C20 · RF-19 C16 · RF-20 C13 · RF-22 C9 · RF-31 C16 ·
  RF-32 C10 · RF-33 C16 y los comandos de bloque de RF-23, RF-24 y RF-28)
  · **Verifica:** los tres comandos, código 0

Las cuatro clases (skill `spec-factory` §Tanda): navegación C1, C11 · permisos C6, C7, C8 · estados C2, C3, C4, C5, C10, C12,
C13, C14 · documentos C5, C9 (las llamadas al proveedor simulado, con sus campos, también en C1, C3 y C4).

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo pruebas sobre `MemoryStore`, `fetch` y correo simulados con datos inventados; nunca Mercado Pago, la
  base ni el correo reales. Lo que estas pruebas recorren sí es irreversible en un ambiente real y por eso se prueba junto: un
  `PUT /preapproval/{id}` con `canceled` (C4), la suspensión por impago, por fin de prueba y por cancelación (C3, C4, C12, C13) y
  los correos a admins y operadores. Al desplegar en `dev`, el primer arranque suspende toda prueba ya vencida y le manda
  `prueba_terminada` (C13; `01-spec-RF-28.md` §6 y `01-spec-RF-33.md` §6).
- **Riesgo de seguridad:** C6–C8 cubren las 12 rutas con sesión, las 3 públicas de cobro y la de tareas. El secreto de tareas y
  los `MP_*` son valores inventados que no se imprimen.
- **Nivel esperado: alto.** Las dos pruebas solas serían bajo; lo suben las filas condicionales `capabase_core/src/api/rutas.ts`
  (`api/**`), `capabase_core/src/tareas/tareas.ts` y `capabase_core/src/cobro/contratar.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo), y la tanda completa ya es alta. Sin auto-merge. Nada de
  `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Los bloques 1–5 dejan los archivos y nombres de sus §4 (`cobro/{proveedor,manual,aplicar,contratar,mercadopago,
  historial,morosidad,cambios}.ts`, `tareas/tareas.ts`, `cuentas/facturacion.ts`, `bienvenida/{estado,muestra,secuencia}.ts`).
  Si un bloque usó otro nombre, C10 y las filas de §4 se corrigen a ese antes de construir este bloque (FA-128).
- **S2** · Contratar con Mercado Pago lee el perfil de facturación del registro de `orgs`, no de `session.org`: RF-19 quita
  `perfilFacturacion` de la sesión (`01-spec-RF-19.md` §3, C12) y RF-21 manda `payer_email` = correo de facturación
  (`01-spec-RF-21.md` C1, que llama a `iniciar` con un objeto armado a mano). C1 lo mide por la ruta real; si falla, el arreglo
  es la fila condicional de `cobro/contratar.ts`.
- **S3** · Con Mercado Pago el adaptador ubica la preaprobación con `GET /preapproval/search` antes de cada `PUT`
  (`01-spec-RF-21.md` §3 SÍ y NO: no guarda el id en la suscripción). Por eso C3 y C4 cuentan los `PUT`, no todas las llamadas.
  Ver P2.
- **S4** · El aviso `operador_pago_manual` sale solo cuando contratar usa el proveedor `manual` (Spec RF-20 «con proveedor manual
  … avisa a los operadores»; RF-30 «Pedido de plan con pago manual»): C1 no lo espera con Mercado Pago y C9 sí con un plan sin
  precio (RN-07).
- **S5** · Un pago que saca de `suspendida (fin_prueba)` deja la cuenta `activa` sin `cuenta_reactivada` (`01-spec-RF-18.md` S4,
  `01-spec-RF-23.md` S7: ese aviso es solo al salir de `suspendida (impago)`). C5 lo mide.
- **S6** · En el pago que hace entrar el plan próximo (C3 d), ninguna spec fija si `{plan}` de `pago_recibido` es el plan
  anterior o el nuevo: C3 no mide el nombre del plan en ese aviso. Ver P3.
- **S7** · «Trabajo generado» es el mismo en RF-31 y RF-33: un trabajo con al menos un elemento en `outputs`
  (`01-spec-RF-31.md` S2, `01-spec-RF-33.md` S3). El trabajo de muestra queda en `documentos_cargados` sin `outputs`
  (`01-spec-RF-32.md` §3 NO), así que no cuenta (C11).
- **S8** · `resume` con la cuenta suspendida no entra en C7: `01-spec-RF-24.md` fija los estados de `change-plan` y `cancel`,
  no el orden de las comprobaciones de `resume` en una cuenta suspendida.

## 7. Preguntas abiertas
- P1 · La tarea `limpieza` (RF-28) borra los tokens con `expira` ≤ ahora en cualquier estado, y RF-31 cuenta para el paso
  `equipo` una invitación anulada o vencida (`01-spec-RF-31.md` S3, C3). Pasados 7 días, una empresa que solo anuló o dejó
  vencer su invitación vuelve a tener `equipo` sin hacer: ¿se acepta que el paso se deshaga o debe quedar hecho? · **Bloquea:**
  no (ningún criterio de la tanda llega a 7 días con una invitación anulada) · **Se resuelve con:** Spec RF-31 («al menos una
  persona invitada») y RF-28 («tokens vencidos»), respuesta de smorales-ia.
- P2 · `01-spec-RF-24.md` C4 pide que el `fetch` reciba «exactamente 1 llamada» (el `PUT`) y su S1 supone el id de la
  preaprobación guardado por RF-21, pero `01-spec-RF-21.md` (§3 SÍ y NO, C17) la ubica con `GET /preapproval/search` antes del
  `PUT` y no guarda el id. ¿El bloque 3 lee su C4 como «exactamente 1 `PUT`» (S3)? · **Bloquea:** no (técnico; manda RF-21, que
  se construye antes) · **Se resuelve con:** `01-spec-RF-21.md` §3 y `01-spec-RF-24.md` C4.
- P3 · Cuando el pago confirmado hace entrar el plan próximo, ¿`pago_recibido` nombra el plan nuevo (el que se pagó) o el
  anterior? · **Bloquea:** no (S6) · **Se resuelve con:** Spec RF-18, RF-24 y RF-30, respuesta de smorales-ia.

## 8. Fuera de la Spec
- Nada del issue queda fuera para INT-1: el pedido no agrega comportamiento a la integración (`issue.md:14-16`).
