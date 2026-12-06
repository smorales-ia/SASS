# Spec · bloque 6/6 · integración (tarea 22)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 6/6 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 22 · INT-1 · Integración de la tanda B (bloque 6 · cobro, tareas y bienvenida)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 6/6 «integración» (INT-1), después de los bloques 1–5 (RF-18…RF-24, RF-28, RF-31…RF-33).
- **Rehecha con las «Respuestas» de smorales-ia** (`issue.md` §Respuestas, 06-12, DF-047): INT-1 · P1, P2 y P3, y las que
  corrigen criterios de esta spec con palabras: RF-18 · P2 (textos de C2 y C3), RF-22 · P1 (fila `payments` de C6), RF-23 ·
  P1 (C3 y C4 cuentan `cuenta_suspendida`; C5 no). Las tres preguntas que traía quedan respondidas y salen de §7. C1…C13
  conservan su número (lo citan `01-spec-RF-22.md` y `01-spec-RF-32.md`); C14 es nuevo (INT-1 · P1) y la suite pasa a C15.

## 1. Objetivo
Probar juntas, en el núcleo, las piezas que los bloques 1–5 construyen por separado: contratar con Mercado Pago y volver a la
app, el pago que llega por notificación, por la tarea `cobros` y por el «Sincronizar» de la consola aplicado una sola vez, el
cambio de plan que entra con el período nuevo, la mora que avanza con `POST plataforma/tareas` hasta la suspensión y el pago que
la reactiva, la cancelación que cierra la tarea, el cobro manual desde el fin de la prueba con su factura, y la bienvenida con su
trabajo de muestra y sus marcas. Lo usan los admins y personas de cada empresa (API), el operador (consola) y el programador de
tareas. No agrega comportamiento: solo pruebas de integración y, si una prueba encuentra una pieza sin conectar, el cableado
mínimo de §4.

## 2. Contexto (fuentes)
- Specs de la tanda, todas `Estado: LISTA` y rehechas con las Respuestas (fuente de cada criterio; se citan por RF y Cn):
  `01-spec-RF-18.md`, `01-spec-RF-19.md`, `01-spec-RF-20.md` (bloque 1), `01-spec-RF-21.md` (bloque 2), `01-spec-RF-22.md`,
  `01-spec-RF-23.md`, `01-spec-RF-24.md` (bloque 3), `01-spec-RF-28.md` (bloque 4), `01-spec-RF-31.md`, `01-spec-RF-32.md`,
  `01-spec-RF-33.md` (bloque 5). Con Grep `INT-1` en ellas: `01-spec-RF-22.md` §6 (fila `payments` de C6 = 200 · 403 · 403 ·
  403 · 401), `01-spec-RF-31.md` y `01-spec-RF-33.md` §3 NO (el criterio «invitación anulada … `limpieza` 8 días después» →
  #22 INT-1) y `01-spec-RF-32.md` (fila `sample-job` de C6 y la muestra sin `outputs`): todo está en el SÍ.
- **Respuestas** (`issue.md` §Respuestas): **INT-1 · P1** (`:70`, marcas `equipoHecho` y `primerTrabajoHecho` que escribe
  solo la tarea `bienvenida`; criterio nuevo con `limpieza` 8 días después) · **INT-1 · P2** (`:71`, «exactamente 1 `PUT`»; el
  `fetch` simulado responde `preapproval/search?external_reference=<id>`; no se guarda el id) · **INT-1 · P3** (`:72`, `{plan}`
  de `pago_recibido` = el plan pagado; con `planProximo`, también en `pago_fallido`; textos de C3) · RF-18 · P1 (`:22`, período
  nuevo con Mercado Pago desde el instante del pago; con `manual`, el más tardío entre el pago y el `periodoFin` vigente) ·
  RF-18 · P2 (`:23`, «$29.900» y «período diciembre de 2026»; corrige C2 y C3) · RF-18 · P3 (`:24`, `cuenta_reactivada` al
  salir de `impago` o `cancelacion`) · RF-18 · P4 (`:25`, `sync` de la consola con `sincronizar`) · RF-20 · P1 (`:31`,
  `planProximo`; el plan actual queda sin `planProximo`) · RF-20 · P2 (`:32`, aviso a operadores con `operadorId`) · RF-21 · P4
  (`:37`, 409 «plan ya contratado») · RF-22 · P1 (`:38`, historial solo admins; fila de C6) · RF-23 · P1 (`:40`,
  `cuenta_suspendida` «falta de pago»; C3 y C4 lo cuentan, C5 no) · RF-23 · P4 (`:43`, qué sincroniza `cobros`) · RF-24 · P2
  (`:46`, textos de los 409) · RF-24 · P4 (`:48`, `cuenta_suspendida` «plan cancelado») · RF-24 · P5 (`:49`, `cancelarAlFinal`
  y `planProximo` en `GET account`) · RF-28 · P2 (`:52`, 401 «No autorizado») · RF-33 · P4 y P5 (`:67-68`) · regla común de
  suspensión (`:21`: el fin de la prueba emite solo `prueba_terminada`).
- Spec §1.6 · RF-18…RF-24 · §1.7 · RF-25, RF-28, RF-30 y su tabla «Textos de avisos» · §1.8 · RF-31…RF-33 · §1.4 · RF-11,
  RF-12, RF-13 · §1.5 · RF-14, RF-16, RF-17 · §1.2 · RF-03 · §1.1 · RN-01, RN-02, RN-05, RN-07, RN-09. Leídas por el mapa
  (`docs/brain/spec-mapa.md`); ninguna con ⚠ (`00-recepcion.md` §Requisitos).
- Skill `spec-factory` §Tanda (cuatro clases: navegación, permisos, estados, documentos) · referencia de la fábrica §Tanda (los
  tests de un bloque cerrado no se tocan).
- Skill `reglas-proyecto`: la prueba del núcleo va en `capabase_core/test/` (gana sobre los tests co-ubicados de `spec-factory`;
  se reporta); «la prueba del jurídico sigue en verde»; montos como texto canónico. Skill `stack-app` §Doppler (un secreto
  nunca en un log ni en una respuesta). Skill `plataforma-datos`: aún sin plataforma; la «fila de auditoría» de cada paso de la
  clase estados es aquí el registro de `eventos_cobro` (RF-18), los registros de `avisos` (RF-25) y, para el `sync` del operador,
  la fila de `bitacora_plataforma` (RF-16).
- ADR-034 · ADR-002 · ADR-010 · RO-86 (datos inventados). Issue #22 «Notas» (`issue.md:17`): «todas las pruebas simulan
  fetch» · «Solo backend».
- Código medido (FA-48), 06-dic-2026: no existe ningún archivo de la tanda (`capabase_core/src/{cobro,tareas,bienvenida}/` no
  existen). El plan de prueba por omisión es `profesional` (`capabase_core/src/plataforma/suscripciones.ts:26-28`) y la
  suscripción de prueba nace con `periodoFin` = `pruebaHasta` (`:49`); planes por omisión `inicial` (`miembros: 3`),
  `profesional` (10) y `empresa` (50) (`plataforma/planes.ts:14-16`). Una invitación dura 7 días y anularla la revoca sin
  borrarla (`cuentas/invitaciones.ts:3`, `:79-81`). La bitácora del operador es la colección `bitacora_plataforma`
  (`plataforma/bitacora.ts:39`). Existen `capabase_core/test/integracion-cuentas.test.ts` e `integracion-consola.test.ts` (tanda
  #18; los modifican RF-28 y RF-33) y el ayudante `capabase_core/test/ayudantes/operador.ts:48` (`entrarComoOperador`). La
  sesión de soporte responde 403 a todo lo que no es GET (`capabase_core/src/api/handler.ts:388`). Públicas de hoy:
  `capabase_core/test/aislamiento.test.ts:344-348`.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Contratar con Mercado Pago de punta a punta: el cuerpo de `POST /preapproval` lleva el correo de facturación guardado por
  RF-19, el `back_url` es una ruta que existe, la vuelta redirige a la app sin activar nada y contratar el plan actual no deja
  `planProximo` (une RF-18, RF-19, RF-20, RF-21, RF-24).
- Pago confirmado por notificación firmada y recuperado otra vez por la tarea `cobros` y por `POST plataforma/orgs/:id/sync`:
  un solo cobro, un solo registro en `eventos_cobro`, la cuenta `activa`, el cobro en el historial y el texto de `pago_recibido`
  con el mes en letras (une RF-18, RF-21, RF-22, RF-23, RF-28).
- El recorrido del estado con Mercado Pago: cambio de plan → rechazo → mora con avisos de los días 0, 3 y 7 corridos por
  `POST plataforma/tareas` → suspensión por impago con `cuenta_suspendida` → pago que reactiva y hace entrar el plan próximo,
  con el plan nuevo en los avisos (une RF-18, RF-21, RF-23, RF-24, RF-28).
- Cancelar, reanudar y cancelar con Mercado Pago, y el cierre al fin del período por la tarea, con `cuenta_suspendida` «plan
  cancelado» y sin mora (une RF-21, RF-23, RF-24, RF-28).
- Cobro manual desde el fin de la prueba: la tarea cierra la prueba, el admin contrata, el operador registra el pago y la
  factura, la cuenta vuelve a `activa` con el período manual y el admin descarga el PDF (une RF-16, RF-18, RF-20, RF-22, RF-28,
  RF-33).
- Permisos de las 12 rutas nuevas con sesión por rol (admin, editor, lector, soporte, sin sesión), con la cuenta suspendida por
  impago, y las rutas de máquina (`cobro/:proveedor/*`, `plataforma/tareas`); `RUTAS` final y la matriz de aislamiento completa.
- Plan sin precio y perfil incompleto con Mercado Pago configurado (RN-07, RF-19) y el aviso a los operadores solo en el cobro
  manual (RF-20).
- Puntos únicos que los bloques 1–5 no deben duplicar: `eventos_cobro`, `tareas_corridas`, los textos únicos, la batería fuera
  del código de producción y las comparaciones en tiempo constante.
- Bienvenida: correo al crear la cuenta, trabajo de muestra que no cuenta como trabajo generado, recordatorio del día 3 por
  `POST plataforma/tareas`, la misma regla de «trabajo generado» en `GET onboarding` y en el recordatorio, y las marcas de la
  tarea `bienvenida` (une RF-28, RF-31, RF-32, RF-33).
- Un paso hecho no se deshace solo: la invitación anulada que borra `limpieza` deja `equipo` hecho por la marca (une RF-28,
  RF-31, RF-33 · Respuesta INT-1 · P1).
- Fin de la prueba por `POST plataforma/tareas` y al arrancar el servidor, con un solo camino de suspensión y un solo
  `prueba_terminada` (une RF-28, RF-31, RF-32, RF-33).
- Toda la suite del núcleo, la del jurídico y el typecheck en verde con los 5 bloques juntos.
- Solo si un criterio encuentra una pieza de la tanda sin conectar: el cableado mínimo de §4 (una entrada de `RUTAS`, la
  llamada de una entrada de tareas a su cuerpo, la elección del proveedor o el perfil que contratar pasa al adaptador).

**NO**
- Comportamiento nuevo: ninguna regla, ruta, texto ni estado que no esté en una spec de la tanda o en las Respuestas. Si para
  que dos bloques calcen falta una regla, es una pregunta (§7), no un cambio aquí.
- Rehacer un bloque o cambiar sus tests: los `capabase_core/test/*.test.ts` y `capabase_core/test/aislamiento/casos-*.ts` que
  crean o modifican los bloques 1–5, `capabase_core/test/aislamiento.test.ts` y el ayudante
  `capabase_core/test/ayudantes/operador.ts` (aquí solo se usa) (referencia de la fábrica §Tanda).
- Pantallas, el SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md` y la pantalla Plan (Spec §1.9 RF-37,
  RF-39: fuera de esta tanda; `issue.md:17` «Solo backend»).
- Flow y Lemon Squeezy (Spec §1.10 RF-43, RF-44; `issue.md:17`: «NO entran en esta tanda»).
- `capabase_core/docs/PRIVACIDAD.md` (→ #22 RF-28 · Spec §1.7, bloque 4; su §3 SÍ lo tiene), editar
  `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), dependencias nuevas, `package.json`.
- La regla de IP de `POST plataforma/tareas` con `CAPABASE_OPERADOR_IPS` puesta (→ #22 RF-28 · Spec §1.7, bloque 4; su C12 la
  prueba). Aquí `CAPABASE_OPERADOR_IPS` va vacía.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cobro.test.ts` | crear | C1…C10 (bloques 1–4 juntos, Mercado Pago y manual con `fetch` y correo simulados) |
| `capabase_core/test/integracion-bienvenida.test.ts` | crear | C11…C14 (bloques 4 y 5 juntos) |
| `capabase_core/src/api/rutas.ts` | modificar | solo si C8 encuentra una ruta de la tanda sin su entrada o sin su marca; nada más |
| `capabase_core/src/tareas/tareas.ts` | modificar | solo si C2, C3, C4, C5, C11, C12, C13 o C14 encuentran una entrada de la lista que no llama al cuerpo de su bloque (cableado); nada más |
| `capabase_core/src/cobro/contratar.ts` | modificar | solo si C1 o C9 encuentran que contratar no usa el proveedor de `proveedorPara(plan)` o no pasa a `iniciar` el perfil de facturación guardado (cableado); nada más |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de pruebas
co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Todo inventado (RO-86). Regla D y textos de pantalla: no aplican (sin pantallas, `issue.md:17`).

**Datos comunes de `capabase_core/test/integracion-cobro.test.ts`** (C1…C10). Antes de crear el motor, `vi.stubEnv` con
`CAPABASE_APP_URL=https://app.prueba.test`, `CAPABASE_COBRO=mercadopago`, `MP_ACCESS_TOKEN=token-falso-de-prueba`,
`MP_WEBHOOK_SECRET=secreto-falso-de-prueba`, `MP_API_URL=https://mp.prueba.test`,
`CAPABASE_CRON_SECRET=cron-prueba-0000-0000`, y `CAPABASE_DIAS_GRACIA`, `CAPABASE_DIAS_PRUEBA`, `CAPABASE_PLAN_PRUEBA`,
`CAPABASE_COBRO_INSTRUCCIONES` y `CAPABASE_OPERADOR_IPS` vacíos (la prueba nace con el plan `profesional` y 14 días).
**Motor MP** = `Capabase` con `new MemoryStore()`, un doble de `Correo.enviar` que anota `{ para, asunto, texto, html }` (nunca
un envío real) y el pack «con muestras» de `01-spec-RF-32.md` §5 con `branding.productName` «Producto Prueba»; reloj con
`vi.useFakeTimers({ toFake: ["Date"] })` en T0 = `2026-12-01T12:00:00.000Z` antes de crearlo. **Motor manual** = igual, con
`CAPABASE_COBRO` y las tres `MP_*` vacías. Tras `whenReady()`, en la colección `planes`: `profesional` con `precioMensual:
"29900"`, `inicial` con `"19900"` y `empresa` sin cambios (`""`). **Empresa A lista** = `POST /api/auth/register { orgName:
"Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" }` en T0 (cookie A1), Ana con
`correoVerificado: true`, `PUT /api/account/billing-profile { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro:
"Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" }` con A1
(200), y Beto (`editor`) y Lía (`lector`) insertados en `users` de A, verificados, con sus cookies B1 y L1 de `POST
/api/auth/login` (A tiene 3 miembros). **`fetch` simulado** (`vi.stubGlobal`, anota cada llamada con método, URL y cuerpo):
`POST https://mp.prueba.test/preapproval` → 201 `{ "id": "pre-1", "init_point": "https://mp.prueba.test/pagar/pre-1" }`; `GET
https://mp.prueba.test/preapproval/pre-1` → 200 `{ "id": "pre-1", "status": "authorized", "external_reference": <id de A> }`;
`GET https://mp.prueba.test/preapproval/search?external_reference=<id de A>` → 200 con `pre-1` en estado `authorized`; la
consulta de un cobro autorizado (ruta de `POR_CONFIRMAR_MP`, `01-spec-RF-21.md`) → el cobro que fija cada criterio, y la
búsqueda de cobros autorizados de `pre-1` → los cobros MP que el criterio ya notificó, con el mismo estado; todo `PUT
https://mp.prueba.test/preapproval/pre-1` → 200. **Cobro MP X pagado (o rechazado) por M el F** = la consulta del cobro
autorizado X responde el estado pagado (o rechazado) de `POR_CONFIRMAR_MP`, importe M, fecha F y suscripción `pre-1`.
**Notificación de X** = `POST /api/cobro/mercadopago/notificacion?data.id=X&type=subscription_authorized_payment`, sin cookie,
con `x-request-id: req-1` y la firma válida de `01-spec-RF-21.md` §5 calculada con el reloj del momento. **Tareas en t** = reloj
en t y `POST /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000`; el reloj queda en t para lo que sigue.
**Avisos de A** = la colección `avisos` de `store.paraEmpresa(<id de A>)`; cada conteo es de Ana y ninguno de Beto ni de Lía.
**OP** = la cookie que devuelve `entrarComoOperador(app, handlers, { email: "operador@prueba.test", nombre: "Operador Prueba" })`
(`capabase_core/test/ayudantes/operador.ts`); los correos del ayudante no cuentan. **PDF de prueba** = los bytes de
`"%PDF-1.4\n% factura de prueba\n"`. Llamadas por `createHandlers(app)` con `Request` estándar (las mutaciones con cookie llevan
el `Origin` que exige el handler).

- **C1** · Dado el motor MP y la empresa A lista · Cuando Ana llama `POST /api/account/subscribe { "planId": "profesional" }` con
  A1, y después se pide `GET` al camino del `back_url` que viajó a Mercado Pago (sin el origen `https://app.prueba.test`), con
  el parámetro de la vuelta de `POR_CONFIRMAR_MP` igual a `pre-1` y sin cookie, y Ana llama `GET /api/account` y `GET
  /api/account/payments` · Entonces `subscribe` responde 200 con `{ "tipo": "redirigir", "url":
  "https://mp.prueba.test/pagar/pre-1" }`; el `fetch` recibió un solo `POST https://mp.prueba.test/preapproval` cuyo cuerpo trae
  `payer_email: "facturas@prueba.test"`, `external_reference` = id de A, `reason: "Producto Prueba · plan Profesional"`,
  `auto_recurring.transaction_amount: 29900` y `back_url: "https://app.prueba.test/api/cobro/mercadopago/vuelta"`; la vuelta
  responde 303 con `Location` = `https://app.prueba.test/configuracion/plan?pago=confirmando`; la suscripción de A sigue `prueba`
  con `planId: "profesional"` y sin `planProximo` (es el plan actual); `account` trae `estado: "prueba"` y `cancelarAlFinal:
  false` y no trae la clave `planProximo`; `payments` trae `{ "items": [] }`; y los avisos de A no tienen `operador_pago_manual`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 y RF-24 · P5
  · **Integración:** navegación (une RF-19 C2 · RF-20 C1, C4 · RF-21 C1, C2, C9 · RF-18 C21 · RF-22 C3 · RF-24 C1)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C1 · contratar con Mercado Pago lleva al pago y la vuelta regresa a la app sin activar»
- **C2** · Dado el estado final de C1, OP, y el cobro MP `PAGO-1` pagado por 29900 el `2026-12-05T15:00:00Z` · Cuando con el
  reloj en T1 = `2026-12-05T15:00:00.000Z` llega la notificación de `PAGO-1` dos veces, después se corren las tareas en T1, el
  operador llama `POST /api/plataforma/orgs/<id de A>/sync { "motivo": "Revisión de prueba" }` con OP, y Ana llama `GET
  /api/account` y `GET /api/account/payments` · Entonces las dos notificaciones responden 200; las tareas responden 200 con la
  entrada `cobros` en `estado: "corrida"`; `sync` responde 200 y la última fila de `bitacora_plataforma` tiene `accion: "sync"` y
  `detalle: "mercadopago: 0 eventos nuevos"`; la colección `eventos_cobro` tiene exactamente un registro, de id
  `mercadopago:PAGO-1`; los cobros de A son exactamente uno (`estado: "pagado"`, `proveedor: "mercadopago"`, `monto: "29900"`,
  `periodo: "2026-12"`); la suscripción de A queda `activa` con `proveedor: "mercadopago"`, `periodoInicio:
  "2026-12-05T15:00:00.000Z"` y `periodoFin: "2027-01-05T15:00:00.000Z"`; `account` trae `estado: "activa"` y `plan.id:
  "profesional"`; `payments` trae un solo ítem con `periodo: "2026-12"`, `monto: "29900"`, `estado: "pagado"` y sin `folio`; y
  los avisos de A tienen exactamente 2 `pago_recibido` (app y correo) cuyo cuerpo es «Recibimos el pago de $29.900 por el plan
  Profesional de Empresa Prueba, período diciembre de 2026. Gracias.»
  · **Respuesta:** issue.md §Respuestas RF-18 · P1, P2 y P4
  · **Integración:** estados (une RF-21 C14 · RF-18 C4, C5, C10 · RF-23 C16, C17 · RF-28 C11, C26 · RF-22 C2)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C2 · el pago llega por notificación, por la tarea y por la consola y se aplica una vez»
- **C3** · Dado el estado final de C2 · Cuando, en orden: (a) en T1 + 1 h Ana llama `POST /api/account/change-plan { "planId":
  "inicial" }`; (b) con el reloj en T2 = `2027-01-05T16:00:00.000Z` llega la notificación de `PAGO-2`, rechazado; (c) se corren
  las tareas en `2027-01-08T16:00:00.000Z`, en `2027-01-12T16:00:00.000Z` y en `2027-01-15T16:00:00.000Z`, y tras la última Ana
  llama `GET /api/account`, `POST /api/onboarding/sample-job` y `GET /api/account/payments`; (d) con el reloj en
  `2027-01-16T16:00:00.000Z` llega la notificación de `PAGO-3`, pagado por 19900 el `2027-01-16T16:00:00Z`, y Ana llama `GET
  /api/account` y `GET /api/account/payments` · Entonces tras (a) responde 200 `{"ok":true}`, el `fetch` recibió exactamente 1
  `PUT https://mp.prueba.test/preapproval/pre-1`, con `auto_recurring.transaction_amount: 19900`, precedido de un `GET` a
  `https://mp.prueba.test/preapproval/search?external_reference=<id de A>`, y la suscripción tiene `planId: "profesional"` y
  `planProximo: "inicial"`; tras (b) la notificación responde 200, la suscripción queda `pago_pendiente` con `morosaDesde:
  "2027-01-05T16:00:00.000Z"` y hay 2 `pago_fallido` cuyo cuerpo contiene «No pudimos cobrar el plan Inicial de Empresa
  Prueba:» y «https://app.prueba.test/configuracion/plan antes del 15 de enero de 2027»; tras la primera corrida de (c) son 4,
  tras la segunda 6 y tras la tercera 6; tras la tercera la suscripción queda `suspendida` con `suspendidaPor: "impago"` y los
  avisos de A tienen exactamente 2 `cuenta_suspendida` (app y correo) cuyo cuerpo contiene «quedó suspendida (falta de pago)»;
  `account` trae `estado: "suspendida"`, `motivoSuspension: "impago"` y `planProximo.id: "inicial"`; `sample-job` responde 402
  con `code: "cuenta_suspendida"`; `payments` responde 200 con 1 ítem; tras (d) la notificación responde 200, la suscripción
  queda `activa` con `planId: "inicial"`, sin `planProximo`, `morosaDesde` ni `suspendidaPor`, `periodoInicio:
  "2027-01-16T16:00:00.000Z"` y `periodoFin: "2027-02-16T16:00:00.000Z"`; `account` trae `estado: "activa"` y `plan.id:
  "inicial"` y no trae la clave `planProximo`; `payments` trae 2 ítems con `periodo` `"2027-01"` y `"2026-12"` en ese orden y
  `monto` `"19900"` y `"29900"`; los avisos de A suman 2 `cuenta_reactivada` y 2 `pago_recibido` nuevos cuyo cuerpo es
  «Recibimos el pago de $19.900 por el plan Inicial de Empresa Prueba, período enero de 2027. Gracias.»; los `cuenta_suspendida`
  siguen 2; y `eventos_cobro` tiene exactamente `mercadopago:PAGO-1`, `mercadopago:PAGO-2` y `mercadopago:PAGO-3`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2 y P3, RF-18 · P2 y P3, RF-23 · P1
  · **Integración:** estados (une RF-24 C1, C2, C4 · RF-21 C15, C21 · RF-18 C12, C15 · RF-23 C1, C3, C5, C6, C9, C14 · RF-28
  C26 · RF-32 C5 · RF-22 C2, C8)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C3 · cambio de plan, mora por tareas, suspensión por impago y reactivación»
- **C4** · Dado el estado final de C2 · Cuando en T1 + 1 h Ana llama `POST /api/account/cancel`, `POST /api/account/resume` y
  `POST /api/account/cancel`; se corren las tareas en `2027-01-06T15:00:00.000Z` y en `2027-01-07T15:00:00.000Z`; y Ana llama
  `GET /api/account`, `GET /api/account/payments` y `POST /api/account/subscribe { "planId": "profesional" }` · Entonces las
  tres primeras responden 200; los `PUT https://mp.prueba.test/preapproval/pre-1` del `fetch`, en orden, llevan `status`
  `"paused"`, `"authorized"`, `"paused"` y `"canceled"` (exactamente 4 `PUT`, el de `"canceled"` uno solo entre las dos
  corridas); la suscripción queda `suspendida` con `suspendidaPor: "cancelacion"`, sin `cancelarAlFinal`, `planProximo` ni
  `morosaDesde`; los avisos de A no tienen `pago_fallido` y tienen exactamente 2 `cuenta_suspendida` (siguen 2 tras la segunda
  corrida) cuyo cuerpo contiene «quedó suspendida (plan cancelado)» y «https://app.prueba.test/configuracion/plan»; `account`
  trae `estado: "suspendida"`, `motivoSuspension: "cancelacion"` y `cancelarAlFinal: false`; `payments` trae 1 ítem; y
  `subscribe` responde 200 con `tipo: "redirigir"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2, RF-24 · P4 y P5, RF-23 · P1, RF-21 · P4
  · **Integración:** estados (une RF-24 C5, C6, C7, C15, C16 · RF-23 C16 · RF-28 C26 · RF-21 C8, C21)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C4 · cancelar, reanudar y el cierre al fin del período»
- **C5** · Dado el motor manual, la empresa A lista y OP · Cuando, en orden: se corren las tareas en `2026-12-12T12:00:00.000Z`
  y en `2026-12-16T12:00:00.000Z`; Ana llama `POST /api/account/subscribe { "planId": "profesional" }`; el operador llama `POST
  /api/plataforma/orgs/<id de A>/payments { "monto": "45000", "fecha": "2026-12-16", "medio": "transferencia", "periodo":
  "2026-12", "motivo": "Transferencia recibida" }` y `PUT /api/plataforma/payments/<id de ese cobro>/invoice` (formulario con
  `folio` «F-1001» y `file` = el PDF de prueba); y Ana llama `GET /api/account`, `POST /api/onboarding/sample-job`, `GET
  /api/account/payments` y `GET /api/account/payments/<id de ese cobro>/invoice` · Entonces la primera corrida deja 2
  `prueba_por_terminar`; la segunda trae la entrada `prueba` con `estado: "corrida"` y `detalle: { suspendidas: 1 }`, la
  suscripción queda `suspendida` con `suspendidaPor: "fin_prueba"` y hay 2 `prueba_terminada`; `subscribe` responde 200 con
  `{"tipo":"instrucciones","texto":"Te contactaremos para coordinar el pago."}`, el doble de correo recibió 1 mensaje a
  `operador@prueba.test` con asunto «Pedido de plan con pago manual» y un texto que contiene «Empresa Prueba pidió el plan
  Profesional.» y «https://app.prueba.test/plataforma», y los avisos de A tienen 1 `operador_pago_manual` con `operadorId` = id
  de OP cuyo `JSON.stringify` no contiene `operador@prueba.test`; `payments` del operador responde 201 y la factura 200; la
  suscripción queda `activa` con `proveedor: "manual"`, `periodoInicio: "2026-12-16T12:00:00.000Z"` y `periodoFin:
  "2027-01-16T12:00:00.000Z"`; `account` trae `estado: "activa"` y no trae `motivoSuspension`; `sample-job` responde 201;
  `eventos_cobro` tiene `manual:<id del cobro>`; los cobros de A son exactamente uno; `payments` trae un ítem con `monto:
  "45000"`, `periodo: "2026-12"`, `estado: "pagado"` y `folio: "F-1001"`; la descarga responde 200 con `Content-Type:
  application/pdf` y el cuerpo igual byte a byte al PDF de prueba; y los avisos de A tienen 2 `pago_recibido` cuyo cuerpo es
  «Recibimos el pago de $45.000 por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.» y ningún
  `cuenta_reactivada` ni `cuenta_suspendida`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1 y P2, RF-20 · P2, RF-23 · P1 («C5 (fin de prueba) sigue sin
  `cuenta_suspendida`»), RF-33 · P2
  · **Integración:** estados · documentos (une RF-28 C19 · RF-33 C15, C18 · RF-20 C1, C3, C4, C17 · RF-18 C6, C12 · RF-22 C2,
  C4 · RF-32 C2)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C5 · del fin de la prueba al pago manual con factura»
- **C6** · Dado el estado final de C5 (A `activa`, cobro con factura) y una sesión de soporte S de A creada con `POST
  /api/plataforma/orgs/<id de A>/impersonate { "motivo": "Revisar el plan" }` por OP · Cuando Beto (B1), Lía (L1), S y una
  petición sin cookie llaman, cada uno, las 12 rutas de abajo (`:id` = el cobro de C5; cuerpos: `planId: "inicial"` en
  `change-plan` y `subscribe`, `paso: "equipo"` en `skip`, el perfil de A en `PUT billing-profile`), y después Ana (A1) las
  llama en el orden de la tabla · Entonces cada respuesta tiene el código de esta tabla, toda 403 trae `error` «Tu rol no
  permite esta acción», toda 401 trae «Tu sesión terminó. Vuelve a entrar.», el 409 de Ana en `subscribe` trae «Tu cuenta ya
  tiene un plan contratado. Para cambiarlo usa Cambiar plan.», y tras las llamadas de Beto, Lía, S y sin sesión la suscripción
  de A, su registro de `orgs` (`perfilFacturacion`, `bienvenida`) y el doble de correo no cambiaron, y los trabajos de A solo
  suman el que crea Beto con `sample-job`:

  | Ruta | Ana | Beto | Lía | S | sin sesión |
  |---|---|---|---|---|---|
  | `GET account/billing-profile` · `PUT account/billing-profile` | 200 | 403 | 403 | 403 | 401 |
  | `POST account/subscribe` | 409 | 403 | 403 | 403 | 401 |
  | `GET account/payments` · `GET account/payments/:id/invoice` | 200 | 403 | 403 | 403 | 401 |
  | `POST account/change-plan` · `POST account/cancel` · `POST account/resume` | 200 | 403 | 403 | 403 | 401 |
  | `GET onboarding` | 200 | 200 | 200 | 200 | 401 |
  | `POST onboarding/skip` · `POST onboarding/hide` | 200 | 403 | 403 | 403 | 401 |
  | `POST onboarding/sample-job` | 201 | 201 | 403 | 403 | 401 |

  · **Respuesta:** issue.md §Respuestas RF-22 · P1 (fila `payments`), RF-21 · P4, RF-24 · P1, RF-31 · P4, RF-32 · P2
  · **Integración:** permisos (une RF-19 C7, C8 · RF-20 C7, C11 · RF-21 C6 · RF-22 C7 · RF-24 C13, C18 · RF-31 C13, C14 · RF-32
  C4, C11 · RF-17)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C6 · lo que ve y hace cada rol en las rutas de la tanda»
- **C7** · Dado el estado final de C5 con la suscripción de A fijada en el store en `estado: "suspendida"`, `suspendidaPor:
  "impago"` y `morosaDesde: "2026-12-20T12:00:00.000Z"` · Cuando Ana (A1) llama, en orden, `GET` y `PUT
  account/billing-profile`, `POST account/subscribe { "planId": "profesional" }`, `GET account/payments`, `GET
  account/payments/<id del cobro>/invoice`, `GET onboarding`, `POST onboarding/skip { "paso": "equipo" }`, `POST
  onboarding/hide`, `POST account/change-plan { "planId": "inicial" }`, `POST account/cancel`, `POST account/resume` y `POST
  onboarding/sample-job` · Entonces las ocho primeras responden 200 (ninguna 402); `change-plan` y `cancel` responden 409 con
  `error` «Tu cuenta no tiene un plan en curso»; `resume` responde 409 con `error` «Tu plan no tiene una cancelación
  pendiente»; y `sample-job` responde 402 con `code: "cuenta_suspendida"`
  · **Respuesta:** issue.md §Respuestas RF-21 · P4 («desde `suspendida` sí se contrata»), RF-24 · P2, RF-22 · P1
  · **Integración:** permisos (une RF-13 · RF-19 C9 · RF-20 C11 · RF-22 C8 · RF-24 C9, C11 · RF-31 C15 · RF-32 C5)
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
  plataforma/tareas` con `operador: true` y `sesion: false`; las dos llamadas a `plataforma/tareas` responden 401 con el cuerpo
  exacto `{"error":"No autorizado"}` y `tareas_corridas` no gana registros; `cobro/manual` responde 404 con `{"error":"Ruta no
  encontrada"}`; la de `mercadopago` con cookie responde 401 sin llamadas al `fetch` ni registros en `eventos_cobro`; y el
  comando sale con código 0
  · **Respuesta:** issue.md §Respuestas RF-28 · P2
  · **Integración:** permisos (une RF-03 · RF-18 C20, C22 · RF-19 C17 · RF-20 C22 · RF-21 C10, C11 · RF-22 C1, C10 · RF-24 C18 ·
  RF-28 C10, C13 · RF-31 C17 · RF-32 C1, C9)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C8 · RUTAS final y rutas de máquina» y el comando, código 0
- **C9** · Dado el motor MP, la empresa A lista pero con `perfilFacturacion` borrado de su registro de `orgs`, y OP (un operador
  activo) · Cuando Ana llama `POST /api/account/subscribe { "planId": "profesional" }`; después vuelve a guardar el perfil de los
  datos comunes y llama `POST /api/account/subscribe { "planId": "empresa" }` · Entonces la primera responde 400 con `error`
  «Completa los datos de facturación de tu empresa», el `fetch` no recibió ninguna llamada a `https://mp.prueba.test` y la
  suscripción no tiene `planProximo`; la segunda responde 200 con `{"tipo":"instrucciones","texto":"Te contactaremos para
  coordinar el pago."}`, el `fetch` sigue sin llamadas a `https://mp.prueba.test`, la suscripción queda `prueba` con `planId:
  "profesional"` y `planProximo: "empresa"`, y el doble de correo recibió 1 mensaje a `operador@prueba.test` con asunto «Pedido
  de plan con pago manual» y un texto que contiene «Empresa Prueba pidió el plan Empresa.»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1, RF-19 · P5
  · **Integración:** documentos (une RF-19 C11 · RF-18 C3 · RF-20 C3, C15 · RF-21 C5, C7 · RN-07)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C9 · perfil incompleto y plan sin precio con Mercado Pago configurado»
- **C10** · Dado los 5 bloques construidos · Cuando la prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  `"eventos_cobro"` (entre comillas dobles) aparece solo en `capabase_core/src/cobro/aplicar.ts`; `"tareas_corridas"` solo en
  `capabase_core/src/tareas/tareas.ts`; `"No autorizado"` exactamente una vez, en `capabase_core/src/tareas/tareas.ts`;
  «Completa los datos de facturación de tu empresa» exactamente una vez, en `capabase_core/src/cuentas/facturacion.ts`; «Quita
  personas antes de cambiar a este plan» exactamente una vez, en `capabase_core/src/plataforma/limites.ts`; «Tu cuenta ya tiene
  un plan contratado. Para cambiarlo usa Cambiar plan.» exactamente una vez; «Mi organización» y «Este paso no se puede omitir»
  exactamente una vez cada uno, en `capabase_core/src/bienvenida/estado.ts`; `timingSafeEqual` aparece en
  `capabase_core/src/cobro/mercadopago.ts` y en `capabase_core/src/tareas/tareas.ts`; ningún archivo tiene un `import`, `import(`
  o `export … from` cuyo módulo contiene `test-kit`; y solo `capabase_core/src/cobro/contrato.test-kit.ts` importa un módulo que
  contiene `vitest`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 («texto en un solo lugar»), RF-28 · P2, RF-23 · P3
  · **Integración:** estados (une RF-18 C16, C25 · RF-19 C18 · RF-20 C13 · RF-21 C13 · RF-24 C24 · RF-28 C14, C15 · RF-31 C18)
  · **Verifica:** `capabase_core/test/integracion-cobro.test.ts` › «C10 · un solo lugar para cada pieza compartida»

**Datos comunes de `capabase_core/test/integracion-bienvenida.test.ts`** (C11…C14): los mismos `vi.stubEnv` de arriba salvo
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
  `bienvenida` con `estado: "corrida"`; tras ellas el registro de `orgs` de A tiene `bienvenida.equipoHecho: true` y no tiene
  `primerTrabajoHecho`, y el de C tiene `bienvenida.primerTrabajoHecho: true`; los avisos de A tienen 2
  `bienvenida_recordatorio` con `uid` de Ana y ninguno de Beto; el doble de correo recibió exactamente 1 mensaje con asunto «Tu
  primer documento en Producto Prueba», para `ana@prueba.test`, cuyo texto empieza con «Hola Ana.» y cuyo `html` trae
  `href="https://app.prueba.test/bienvenida"`; y la empresa C no tiene `bienvenida_recordatorio`
  · **Respuesta:** issue.md §Respuestas RF-31 · P2, RF-33 · P3, P4 y P5, INT-1 · P1
  · **Integración:** navegación (une RF-33 C1, C5, C10, C12 · RF-31 C4, C5, C7 · RF-32 C2 · RF-28 C3)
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
  · **Respuesta:** issue.md §Respuestas RF-33 · P1 y P2 (regla común, `issue.md:21`)
  · **Integración:** estados (une RF-28 C19, C20 · RF-33 C15, C18, C19, C21, C24 · RF-31 C15 · RF-32 C5 · RN-02)
  · **Verifica:** `capabase_core/test/integracion-bienvenida.test.ts` › «C12 · el fin de la prueba por las tareas suspende y avisa una sola vez»
- **C13** · Dado un `MemoryStore` en el que un primer motor registró la empresa A en T0 · Cuando con el reloj en
  `2026-12-16T12:00:00.000Z` se crea un segundo motor con ese mismo store y se espera su `whenReady()`, y después un tercero en
  el mismo instante con el mismo store · Entonces tras el segundo la suscripción de A está `suspendida` con `suspendidaPor:
  "fin_prueba"`, los avisos de A tienen exactamente 2 `prueba_terminada` y ningún `prueba_por_terminar` ni `cuenta_suspendida`,
  y `tareas_corridas` tiene `prueba:2026-12-16` y `bienvenida:2026-12-16`; tras el tercero los `prueba_terminada` siguen siendo 2
  · **Respuesta:** issue.md §Respuestas RF-28 · P4, RF-33 · P1
  · **Integración:** estados (une RF-28 C17 · RF-33 C19, C20)
  · **Verifica:** `capabase_core/test/integracion-bienvenida.test.ts` › «C13 · al arrancar se cierra la prueba vencida una sola vez»
- **C14** · Dado el motor manual recién creado en T0 y la empresa D registrada en T0 con `{ orgName: "Empresa Equipo", name:
  "Dora", email: "dora@prueba.test", password: "secreta789" }` (cookie D1), Dora verificada, sin otras personas ni trabajos ·
  Cuando, en orden: Dora llama `POST /api/team { "email": "persona@prueba.test", "role": "lector" }` y `DELETE
  /api/team/invitations/<id de esa invitación>`; se corren las tareas en `2026-12-02T12:00:00.000Z`; se corren las tareas en
  `2026-12-09T12:00:00.000Z` (8 días después de invitar); y Dora llama `GET /api/onboarding` · Entonces `POST team` responde 201
  y `DELETE` 200; tras la primera corrida el registro de `orgs` de D tiene `bienvenida.equipoHecho: true`; la segunda corrida
  trae la entrada `limpieza` con `estado: "corrida"` y `detalle.tokens` de 1 o más, y la colección `tokens` ya no tiene ningún
  registro con el id de esa invitación; y `onboarding` responde 200 con `equipo.hecho: true` y el registro de `orgs` de D sigue
  con `bienvenida.equipoHecho: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («INT-1 suma un criterio»)
  · **Integración:** estados (une RF-31 C3, C6, C7 · RF-33 C12 · RF-28 C23)
  · **Verifica:** `capabase_core/test/integracion-bienvenida.test.ts` › «C14 · la limpieza borra la invitación anulada y el paso equipo sigue hecho»
- **C15** · Dado los 5 bloques y este construidos · Cuando se corren desde la raíz (antes, `test -d node_modules || pnpm install
  --frozen-lockfile`, FA-138) `pnpm --filter @capabase/core test`, `pnpm --filter capausuario_nicho_juridico test` y `pnpm
  typecheck` · Entonces los tres terminan con código 0 y la salida de vitest del núcleo trae `integracion-cobro.test.ts`,
  `integracion-bienvenida.test.ts`, `integracion-cuentas.test.ts`, `integracion-consola.test.ts` y `aislamiento.test.ts` sin
  «failed»
  · **Integración:** estados (une el «suite en verde» de cada spec: RF-18 C27 · RF-19 C19 · RF-20 C23 · RF-21 C27 · RF-22 C9 ·
  RF-31 C19 · RF-32 C10 · RF-33 C26 y los comandos de bloque de RF-23, RF-24 y RF-28)
  · **Verifica:** los tres comandos, código 0

Las cuatro clases (skill `spec-factory` §Tanda): navegación C1, C11 · permisos C6, C7, C8 · estados C2, C3, C4, C5, C10, C12,
C13, C14, C15 · documentos C5, C9 (las llamadas al proveedor simulado, con sus campos, también en C1, C3 y C4).

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo pruebas sobre `MemoryStore`, `fetch` y correo simulados con datos inventados; nunca Mercado Pago, la
  base ni el correo reales. Lo que estas pruebas recorren sí es irreversible en un ambiente real y por eso se prueba junto: un
  `PUT /preapproval/{id}` con `canceled` (C4), la suspensión por impago, por fin de prueba y por cancelación con sus correos a
  los admins (C3, C4, C12, C13), los correos a operadores (C5, C9), el borrado de tokens de `limpieza` (C14) y las marcas de
  `orgs` que no se borran (C11, C14). Al desplegar en `dev`, el primer arranque suspende toda prueba ya vencida y le manda
  `prueba_terminada` si venció en los últimos 7 días (C13; `01-spec-RF-28.md` §6 y `01-spec-RF-33.md` §6).
- **Riesgo de seguridad:** C6–C8 cubren las 12 rutas con sesión, las 3 públicas de cobro y la de tareas. El secreto de tareas y
  los `MP_*` son valores inventados que no se imprimen. La sesión de soporte no ve montos ni facturas (C6, Respuesta RF-22 · P1).
- **Nivel esperado: alto.** Las dos pruebas solas serían bajo; lo suben las filas condicionales `capabase_core/src/api/rutas.ts`
  (`api/**`), `capabase_core/src/tareas/tareas.ts` y `capabase_core/src/cobro/contratar.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo), y la tanda completa ya es alta. Sin auto-merge. Nada de
  `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Los bloques 1–5 dejan los archivos y nombres de sus §4 (`cobro/{proveedor,manual,aplicar,contratar,mercadopago,
  historial,morosidad,cambios}.ts`, `tareas/{tareas,prueba,limpieza}.ts`, `cuentas/facturacion.ts`,
  `bienvenida/{estado,muestra,secuencia}.ts`, la regla de miembros en `plataforma/limites.ts`). Si un bloque usó otro nombre,
  C10 y las filas de §4 se corrigen a ese antes de construir este bloque (FA-128).
- **S2** · Contratar con Mercado Pago lee el perfil de facturación del registro de `orgs`, no de `session.org`: RF-19 quita
  `perfilFacturacion` de toda sesión (Respuesta RF-19 · P3) y RF-21 manda `payer_email` = correo de facturación
  (`01-spec-RF-21.md` C1, que llama a `iniciar` con un objeto armado a mano). C1 lo mide por la ruta real; si falla, el arreglo
  es la fila condicional de `cobro/contratar.ts`.
- **S3** · El aviso `operador_pago_manual` sale solo cuando contratar usa el proveedor `manual` (Spec RF-20 «con proveedor manual
  … avisa a los operadores»; `01-spec-RF-20.md` C15): C1 no lo espera con Mercado Pago y C9 sí con un plan sin precio (RN-07).
- **S4** · Un pago que saca de `suspendida (fin_prueba)` deja la cuenta `activa` sin `cuenta_reactivada`: la Respuesta RF-18 · P3
  nombra solo `impago` y `cancelacion` (`01-spec-RF-18.md` S3, `01-spec-RF-23.md` S4 y C10). C5 lo mide.
- **S5** · El período manual de C5 empieza en el instante del pago (`2026-12-16T12:00`) porque el `periodoFin` vigente de la
  prueba cerrada es `pruebaHasta` = `2026-12-15T12:00` (`plataforma/suscripciones.ts:49`) y la Respuesta RF-18 · P1 toma el más
  tardío; «el pago» = el instante en que se aplica (`01-spec-RF-18.md` S1).
- **S6** · «Trabajo generado» es el mismo en RF-31 y RF-33 (Respuesta RF-31 · P2): un trabajo con al menos un elemento en
  `outputs` o la marca `primerTrabajoHecho`. El trabajo de muestra queda en `documentos_cargados` sin `outputs`
  (`01-spec-RF-32.md` §3 NO), así que no cuenta ni marca (C11).
- **S7** · El saludo del recordatorio usa el `name` de la persona («Ana» en estos datos; `01-spec-RF-33.md` C5 con «Ana Prueba»):
  C11 mide «Hola Ana.» por el formato «Hola {nombre}.» de la Spec RF-30.

## 7. Preguntas abiertas
- Ninguna. INT-1 · P1, P2 y P3 quedaron respondidas en `issue.md` §Respuestas (líneas 70-72) y están aplicadas en C3, C4, C11
  y C14.

## 8. Fuera de la Spec
- Nada del issue queda fuera para INT-1: el pedido no agrega comportamiento a la integración (`issue.md:15-17`). El criterio
  nuevo C14 sale de la Respuesta INT-1 · P1, no de un texto de la Spec (RF-31 dice «al menos una persona invitada»).
