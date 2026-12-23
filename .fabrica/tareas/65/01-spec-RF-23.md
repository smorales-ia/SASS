# Spec · tarea 65 · bloque 8 · RF-23 Morosidad: no reanudar una suscripción que la pasarela ya canceló

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, `· solo RF-23`, bloque 8 «cobro: detalles de la tanda 1»)

## 1. Objetivo
Cuando la pasarela de cobro (Mercado Pago) ya informó cancelada la suscripción pagada de una empresa, `POST account/resume`
hoy le pide igual a la pasarela que la reanude y, si la pasarela lo rechaza, el admin ve un error genérico. Con este cambio
el núcleo responde 409 con un texto que le dice al admin que vuelva a contratar, sin llamar al proveedor (RF-23: «el admin
debe volver a contratar»). Además se confirma con pruebas la regla de la tanda 1: un pago de esa suscripción cancelada deja
`cancelarAlFinal` puesto. Lo ve el admin de la empresa en la pantalla Plan; no hay cambios de pantalla.

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad; mapa `docs/brain/spec-mapa.md` fila RF-23 → línea 82, sin ⚠): «Si el proveedor cancela
  la suscripción por cobros rechazados (Mercado Pago lo hace tras 3 cuotas rechazadas), se aplica `suscripcion_cancelada` y
  el admin debe volver a contratar».
- **RF-24** (Spec §1.6, línea 83): `POST account/resume` deshace la cancelación antes de que venza (Mercado Pago: `status:
  "authorized"`); `POST account/cancel` mantiene el acceso hasta `periodoFin` y la tarea deja la cuenta `suspendida
  (cancelacion)`.
- **RF-18** (Spec §1.6, línea 77): eventos normalizados aplicados en un solo lugar y una sola vez (`eventos_cobro`).
- **Pedido** (`issue.md:17`, «Cobro (pendientes del PR #69, solo esto de RF-21 y RF-23)»): (b) «`POST account/resume`
  sobre una suscripción que Mercado Pago ya informó cancelada responde 409 con un texto que diga que hay que volver a
  contratar, sin llamar al proveedor»; (d) «se confirma la regla de la tanda 1: un pago de una suscripción ya cancelada en
  Mercado Pago deja `cancelarAlFinal` puesto». (a) y (c) son de RF-21 (§3 NO). `issue.md:16`: «Lo que la Spec no dice se
  resuelve con el supuesto más simple, escrito en la spec».
- **Recepción** (`00-recepcion.md`, Dudas 2): el literal del 409 no está en la Spec; lo redacta esta spec con las reglas de
  §Mensajes (skill `reglas-proyecto`).
- **Tanda 1** (#63, `.fabrica/tareas/63/01-spec-RF-23.md`): crea `Suscripcion.suscripcionExternaCancelada` (S5 de esa spec)
  y deja abierta su P1, que es justo el punto (b) de este pedido («queda como hoy; `cobro/cambios.ts:99-103` no se toca»).
- **Skills de proyecto:** `reglas-proyecto` §Mensajes (español de Chile, tuteo, sin exclamaciones, dice qué pasó y qué
  hacer, nunca texto técnico) y §revisor-riesgo (`capabase_core/src/**` del motor es riesgo alto); `stack-app` §Sentry no
  cambia (sin rutas nuevas).
- **ADR-002** (lo que sirve a todos los nichos va al núcleo) · **ADR-010** (nada sin persona) · **RO-86** (datos
  inventados) · **RO-99** (`docs/brain/reglas/tests.md`: lo que solo agrega no rompe pruebas viejas).
- **Código medido (FA-48), 23-dic-2026:**
  - `capabase_core/src/cobro/cambios.ts:98-104` (`reanudarPlan`): mira solo `reglaReanudar` (`:69-71`, 409 «Tu plan no
    tiene una cancelación pendiente» si no hay `cancelarAlFinal` o ya venció) y después llama `proveedor.reanudar(sus)`;
    no mira `suscripcionExternaCancelada`. Con la pasarela que rechaza el `PUT`, sale el 500 genérico
    (`capabase_core/test/cobro-cambios.test.ts` «C8 · si el proveedor falla…»). **(b) no está hecho.**
  - `cambios.ts:114` ya usa la condición «suscripción pagada ya cancelada» (`!!sus.suscripcionExterna &&
    sus.suscripcionExternaCancelada === sus.suscripcionExterna`) para no llamar al proveedor al cerrar.
  - `capabase_core/src/plataforma/suscripciones.ts:187` (`pagoConfirmado`) ya pone `cancelarAlFinal = true` cuando la
    suscripción cobrada es la pagada y está en `suscripcionExternaCancelada`; `:213-219` (`canceladaEnProveedor`) lo pone en
    una cuenta `activa`. Lo prueba `capabase_core/test/cobro-morosidad-cierre.test.ts:364` («C13 · un cobro de la
    suscripción que la pasarela ya informó cancelada…») solo desde `pago_pendiente` y `suspendida (impago)`. **(d) está
    hecho**; faltan los casos `activa` y `suspendida (cancelacion)` y su cruce con (b).
  - `capabase_core/src/engine/capabase.ts:783-786`: `resumePlan` exige rol admin antes de `reanudarPlan`;
    `capabase_core/src/api/handler.ts:462` no necesita cambios (el `HttpError` sale como `{"error": …}` con su status).
  - La pantalla Plan ya muestra el texto de un 409 de `resumePlan` junto al botón y lo rehabilita
    (`capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx:458-461`, «C18 · reanudar el plan»).
- **Specs hermanas:** `01-spec-RF-21.md` (mismo bloque 8) aún no está escrita al redactar esta; Grep `→ #65` en
  `.fabrica/tareas/`: nada deja algo a RF-23. Las de los bloques 1–7 no tocan cobro.
- Adjuntos: ninguno.

## 3. Alcance
**SÍ**
- `POST account/resume` de un admin sobre una suscripción cuya `suscripcionExterna` existe y es igual a
  `suscripcionExternaCancelada` responde **409** con el cuerpo `{"error":"Tu suscripción fue cancelada en el proveedor de
  cobro y ya no se puede reanudar. Vuelve a contratar un plan."}`, en cualquier estado de la cuenta y venza o no el período
  (S2, S3); no llama a ningún método del proveedor de cobro (ni `reanudar` ni `fetch`) y la suscripción y los avisos quedan
  iguales (`issue.md:17` (b)).
- El literal de ese 409 vive en un solo archivo de `capabase_core/src` (S1).
- El orden de `resume` queda: rol admin (403, ya en el motor) → suscripción cancelada en el proveedor (409 nuevo) → regla de
  hoy (409 «Tu plan no tiene una cancelación pendiente») → proveedor → `deshacerCancelacion` (S3).
- Con `suscripcionExternaCancelada` ausente o distinta de `suscripcionExterna`, o sin `suscripcionExterna`, `resume` se
  comporta como hoy (llama al proveedor y deshace la cancelación).
- Confirmación de (d) (`issue.md:17`): un `pago_confirmado` de la suscripción pagada que la pasarela ya informó cancelada deja
  `cancelarAlFinal: true` también desde `activa` (renovación) y desde `suspendida (cancelacion)`; tras ese pago, `resume`
  responde el 409 nuevo y la tarea `cobros` cierra la cuenta al nuevo `periodoFin` sin llamar al proveedor (S5).

**NO**
- (a) al contratar un plan de cobro manual, anular también el intento de Mercado Pago sin pagar; y (c) el 502 cuando falla
  anular un intento sin pagar (→ #65 RF-21, bloque 8 · Spec §1.6 RF-20 y RF-21 · `issue.md:17` (a) y (c); los dos viven en
  `capabase_core/src/cobro/contratar.ts`). Ver §6, coordinación.
- Permitir contratar con la cuenta `activa` o `pago_pendiente` cuando su suscripción ya está cancelada en el proveedor:
  `contratar.ts:45` (409 «Tu cuenta ya tiene un plan contratado…», respuesta RF-21 · P4 de #22) no cambia (P1).
- `POST account/change-plan` y `POST account/cancel` sobre una suscripción cancelada en el proveedor: no cambian (el pedido
  nombra solo `resume`).
- `cerrarCancelacionVencida`, `canceladaEnProveedor`, `pagoConfirmado` (`plataforma/suscripciones.ts`), `aplicar.ts`, el
  adaptador `mercadopago.ts` y la batería de contrato: ya hacen lo de (d) y no se tocan.
- Avisos de mora (días 0, 3 y 7), gracia, mora manual, `sincronizar` y la consola: no cambian.
- Rutas del handler (`capabase_core/src/api/**`), el SDK (`capabase_core/src/client.ts`), `CONTRATO-UI.md` y las pantallas
  de `capa_estructura_sass/` y de los nichos: la pantalla Plan ya muestra el texto del 409 (§2).
- Agregar el literal a la Spec (`docs/_md/`): queda en §8.
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/cambios.ts` | modificar | `reanudarPlan`: regla «suscripción cancelada en el proveedor» (409 con el literal de §3) antes de la regla de hoy y del proveedor; comentario de cabecera con el orden nuevo |
| `capabase_core/test/cobro-reanudar-cancelada.test.ts` | crear | C1–C7 (MemoryStore, reloj fijo, proveedor simulado `ensayo` con espías, adaptador de Mercado Pago con `fetch` simulado, correo simulado, sin red) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre las pruebas
co-ubicadas de `spec-factory` y se reporta. Ninguna prueba vieja cambia: ninguna existente fija un `resume` sobre una
suscripción con `suscripcionExternaCancelada` igual a `suscripcionExterna` (Grep `suscripcionExternaCancelada` en
`capabase_core/test/`: solo cierre, cancelación y pago; RO-99).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86), en `capabase_core/test/cobro-reanudar-cancelada.test.ts`: reloj fijo en
`2026-12-15T12:00:00.000Z` (`vi.setSystemTime`) salvo donde se dice; motor `Capabase` con `MemoryStore` y, salvo en C5, el
proveedor elegido es un simulado `id: "ensayo"` con espías en `reanudar`, `cancelar`, `cambiarPlan`, `cerrarCancelacion` y
`sincronizar` (como `simulado()` de `cobro-morosidad-cierre.test.ts`); correo simulado. Empresa A «Empresa Prueba» con la
admin `admin@prueba.test`, un editor `editor@prueba.test` y una lectora `lector@prueba.test`; plan `inicial` «Inicial» con
precio `49000`. «Cancelada» = la suscripción de A con `planId: "inicial"`, `estado: "activa"`, `proveedor: "ensayo"`,
`suscripcionExterna: "pre-1"`, `suscripcionExternaCancelada: "pre-1"`, `cancelarAlFinal: true`, `periodoInicio:
"2026-12-10T12:00:00.000Z"` y `periodoFin: "2027-01-10T12:00:00.000Z"`. «Reanudar» = `POST /api/account/resume` por los
handlers de `createHandlers(app)` con la cookie de una sesión de quien se dice, abierta (por `POST /api/auth/login`) con el
reloj del caso. `TEXTO` = `{"error":"Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Vuelve
a contratar un plan."}`.

*Reanudar una suscripción cancelada en el proveedor (`issue.md:17` (b))*
- **C1** · Dado A con «Cancelada» · Cuando la admin hace Reanudar · Entonces la respuesta es 409 con el cuerpo igual (texto
  exacto) a `TEXTO`; los espías `reanudar`, `cancelar` y `cambiarPlan` no se llamaron; la suscripción de A es igual
  (`toEqual`) a la de antes (sigue `cancelarAlFinal: true`); y la colección `avisos` de A es igual a la de antes
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C1 · reanudar una suscripción que la pasarela canceló responde 409 sin llamar al proveedor»
- **C2** · Dado A con «Cancelada» cambiada en tres casos: (a) `estado: "pago_pendiente"`, `morosaDesde:
  "2026-12-12T12:00:00.000Z"`, `motivoMora` «Tarjeta rechazada de prueba» y sin `cancelarAlFinal`; (b) `estado:
  "suspendida"`, `suspendidaPor: "cancelacion"` y sin `cancelarAlFinal`; (c) la «Cancelada» tal cual con el reloj en
  `2027-01-11T12:00:00.000Z` (período vencido) · Cuando la admin hace Reanudar en cada uno · Entonces en los tres la
  respuesta es 409 con el cuerpo igual a `TEXTO` (no «Tu plan no tiene una cancelación pendiente»), el espía `reanudar` no se
  llamó y la suscripción de A es igual (`toEqual`) a la de antes
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C2 · el 409 de suscripción cancelada vale en mora, suspendida y con el período vencido»
- **C3** · Dado A con «Cancelada» cambiada en tres casos: (a) `suscripcionExternaCancelada: "pre-0"`; (b) sin
  `suscripcionExternaCancelada`; (c) sin `cancelarAlFinal` y sin `suscripcionExternaCancelada` · Cuando la admin hace
  Reanudar en cada uno · Entonces en (a) y (b) la respuesta es 200 con el cuerpo `{"ok":true}`, el espía `reanudar` se llamó
  exactamente 1 vez y la suscripción de A ya no tiene la clave `cancelarAlFinal`; en (c) la respuesta es 409 con el cuerpo
  `{"error":"Tu plan no tiene una cancelación pendiente"}`, `reanudar` no se llamó y la suscripción es igual (`toEqual`) a la
  de antes
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C3 · sin la suscripción pagada cancelada, reanudar sigue como antes»
- **C4** · Dado A con «Cancelada» · Cuando hacen Reanudar el editor, la lectora y una petición sin cookie · Entonces el editor
  y la lectora reciben 403 con el cuerpo `{"error":"Tu rol no permite esta acción"}`, la petición sin cookie recibe 401 con el
  cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`, el espía `reanudar` no se llamó y la suscripción de A es igual
  (`toEqual`) a la de antes
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C4 · el rol se mira antes que la suscripción cancelada»
- **C5** · Dado un motor con el adaptador de Mercado Pago (`CAPABASE_COBRO=mercadopago`, `MP_ACCESS_TOKEN`,
  `MP_WEBHOOK_SECRET` y `MP_API_URL=https://mp.prueba.test` con valores de prueba por `vi.stubEnv`; `fetch` simulado con
  `vi.stubGlobal` que anota cada llamada y responde 200 a todo `PUT`) y A con «Cancelada» pero `proveedor: "mercadopago"`,
  `suscripcionExterna: "pre-123"` y `suscripcionExternaCancelada: "pre-123"`; y otro caso igual sin
  `suscripcionExternaCancelada` · Cuando la admin hace Reanudar en cada uno · Entonces en el primero la respuesta es 409 con
  el cuerpo igual a `TEXTO` y el `fetch` simulado no recibió ninguna llamada; en el segundo la respuesta es 200 y el `fetch`
  recibió exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-123`, con `status: "authorized"` en su cuerpo
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C5 · con Mercado Pago, reanudar una suscripción cancelada no llama a la pasarela»

*Confirmación de la regla de la tanda 1 (`issue.md:17` (d))*
- **C6** · Dado A con «Cancelada» · Cuando se aplica `app.cobro.aplicar("ensayo", [{ tipo: "pago_confirmado", orgId: A,
  idExterno: "cuota-20", monto: "49000", moneda: "CLP", fecha: "2026-12-15", periodo: "2026-12", suscripcionExterna: "pre-1"
  }])`, después la admin hace Reanudar, y después se corre la tarea `cobros` (`cobros(deps, ahora)` de
  `capabase_core/src/cobro/morosidad.ts`) con `ahora = 2027-01-15T12:00:00.000Z` · Entonces `aplicar` devuelve 1 y la
  suscripción de A queda `estado: "activa"`, `cancelarAlFinal: true`, `periodoFin: "2027-01-15T12:00:00.000Z"`,
  `suscripcionExterna: "pre-1"` y `suscripcionExternaCancelada: "pre-1"`; Reanudar responde 409 con el cuerpo igual a
  `TEXTO` y `cancelarAlFinal` sigue `true`; tras la tarea A queda `estado: "suspendida"` con `suspendidaPor:
  "cancelacion"`, los avisos de A tienen exactamente 2 `cuenta_suspendida` cuyo cuerpo contiene «quedó suspendida (plan
  cancelado)» y los espías `reanudar` y `cerrarCancelacion` no se llamaron
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C6 · la renovación de una suscripción cancelada sigue con cancelación y no se reanuda»
- **C7** · Dado A con «Cancelada» cambiada a `estado: "suspendida"`, `suspendidaPor: "cancelacion"` y sin `cancelarAlFinal`
  · Cuando se aplica el mismo `pago_confirmado` de C6 · Entonces `aplicar` devuelve 1; la suscripción de A queda `estado:
  "activa"`, sin la clave `suspendidaPor`, con `cancelarAlFinal: true`, `periodoFin: "2027-01-15T12:00:00.000Z"` y
  `suscripcionExternaCancelada: "pre-1"`; y los avisos de A tienen exactamente 2 `cuenta_reactivada`
  · **Verifica:** `capabase_core/test/cobro-reanudar-cancelada.test.ts` › «C7 · un pago de la suscripción cancelada reactiva una suspendida y deja la cancelación puesta»

*Suite*
- **C8** · Dado el bloque 8 construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck` y
  `pnpm --filter capausuario_nicho_juridico test`, y `grep -rl "ya no se puede reanudar" capabase_core/src` · Entonces los
  tres comandos terminan con código 0 (entre ellos siguen en verde, sin tocarse, «C13 · un cobro de la suscripción que la
  pasarela ya informó cancelada deja la cuenta activa hasta el nuevo fin» de `cobro-morosidad-cierre.test.ts` y «C6»–«C9»
  de `cobro-cambios.test.ts`) y el `grep` imprime exactamente una línea: `capabase_core/src/cobro/cambios.ts`
  · **Verifica:** esos comandos, su código de salida y la salida del `grep`

Comando del bloque (RF-23): `pnpm --filter @capabase/core exec vitest run test/cobro-reanudar-cancelada.test.ts
test/cobro-cambios.test.ts test/cobro-morosidad-cierre.test.ts test/integracion-cobro-seguro.test.ts`.

**Regla D y mensajes de pantalla:** no aplican a esta RF. No hay pantalla nueva ni cambiada: el botón «Reanudar plan» ya
queda deshabilitado con «Reanudando…» en vuelo y, ante un 409, se rehabilita y muestra el texto del servidor junto al
formulario (`capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` «C18 · reanudar el plan», sin cambios). El
camino de error del proveedor (500 genérico si la pasarela falla al reanudar una suscripción no cancelada) lo fija «C8 · si
el proveedor falla, la suscripción queda igual» de `cobro-cambios.test.ts` y no cambia.

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo lee la suscripción; el nuevo 409 evita una escritura a la pasarela (un `PUT status authorized`
  sobre una suscripción cancelada). No hay escrituras nuevas a la base ni al proveedor. El error a vigilar es el inverso: si la
  condición se escribe mal (p. ej. compara `suscripcionExternaCancelada` sin mirar que sea la pagada), una empresa con una
  cancelación propia no podría reanudar; C3 lo fija. Pruebas con reloj fijo, datos inventados, correo y `fetch` simulados;
  nunca la base, el correo ni Mercado Pago reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** sin rutas nuevas; el rol se mira antes (C4). El texto del 409 es un literal fijo, nunca un texto
  del proveedor.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/cobro/cambios.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`, patrón `capabase_core/src/cobro/**`, línea 188). Nada de `capabase_core/src/api/**`, `.claude/`,
  `.github/` ni `*.check.mjs`. Sin auto-merge.
- **Coordinación con RF-21 (mismo bloque 8):** esta spec deja (a) y (c) de `issue.md:17` a `01-spec-RF-21.md`, que no estaba
  escrita al redactar esta (DF-063: si su SÍ no los tiene, el director o INT-1 lo marcan; nadie más los construiría). Los dos
  tocan `capabase_core/src/cobro/`: RF-21 `contratar.ts`, esta solo `cambios.ts`; las pruebas nuevas van en archivos
  distintos. Si RF-21 también cambia el comentario de cabecera de `cambios.ts` o su lista de textos, se unen en el mismo bloque.
- **S1** · Literal del 409: «Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Vuelve a
  contratar un plan.» Fuente: `issue.md:17` («un texto que diga que hay que volver a contratar»), `00-recepcion.md` Dudas 2
  (lo redacta la spec), skill `reglas-proyecto` §Mensajes (dice qué pasó y qué hacer, tuteo, sin culpar). Reutiliza «proveedor
  de cobro» de `PROVEEDOR_CAIDO` (`cobro/morosidad.ts:50`) y «Vuelve a contratar un plan.» de `SIN_SUSCRIPCION_PAGADA`
  (`cobro/mercadopago.ts:95`), textos que la interfaz ya muestra; no nombra a Mercado Pago porque el núcleo sirve a cualquier
  pasarela (RF-18).
- **S2** · «Suscripción que Mercado Pago ya informó cancelada» = `suscripcionExterna` presente e igual a
  `suscripcionExternaCancelada`, la misma condición de `cerrarCancelacionVencida` (`cobro/cambios.ts:114`) que dejó la
  tanda 1. Se mira en los datos de la suscripción, no en el proveedor elegido hoy (así no hace falta llamarlo).
- **S3** · La regla nueva va antes de la de hoy y vale en cualquier estado y con el período vencido (C2): el pedido no pone
  condición de estado (`issue.md:17` (b)), y en todos esos casos lo que el admin tiene que hacer es volver a contratar
  (RF-23), no esperar una cancelación pendiente. El rol (403) sigue primero porque lo mira el motor antes de entrar a
  `cambios.ts` (`engine/capabase.ts:783-786`). Como las demás reglas de `cambios.ts` (`:7-8`), puede mirarse también dentro
  del `update`; los criterios no lo exigen.
- **S4** · Sin `suscripcionExterna` (suscripción pagada antes de la tanda 1) no hay cómo saber si la pasarela la canceló: se
  sigue como hoy (el adaptador decide con su búsqueda, #63 RF-24).
- **S5** · (d) ya está construido (`plataforma/suscripciones.ts:187`, `:213-219`) y probado desde `pago_pendiente` y
  `suspendida (impago)` (`cobro-morosidad-cierre.test.ts:364`). «Se confirma» (`issue.md:17`) = pruebas nuevas para `activa`
  (renovación) y `suspendida (cancelacion)`, y el cruce con (b) (C6, C7), sin cambiar ese código. Si al construir una de
  ellas falla, el arreglo va en `plataforma/suscripciones.ts` y se avisa antes de tocarlo (FA-128), porque no está en §4.

## 7. Preguntas abiertas
- P1 · Con la cuenta `activa` o `pago_pendiente` y la suscripción pagada ya cancelada en la pasarela, el 409 nuevo le dice al
  admin «Vuelve a contratar un plan.», pero `POST account/subscribe` le responde 409 «Tu cuenta ya tiene un plan contratado.
  Para cambiarlo usa Cambiar plan.» hasta que la cuenta queda suspendida (`contratar.ts:45`; en `activa`, al llegar a
  `periodoFin`; en `pago_pendiente`, a los `CAPABASE_DIAS_GRACIA` días). ¿Se deja así (contrata cuando la cuenta se
  suspende) o se permite contratar antes en ese caso? · **Bloquea:** no (queda así: el pedido solo pide el texto del 409 y
  esta spec no toca `contratar.ts`) · **Se resuelve con:** Spec §1.6 RF-23 («el admin debe volver a contratar») y RF-21;
  respuesta RF-21 · P4 de #22; respuesta de smorales-ia.

## 8. Fuera de la Spec
- El literal del 409 (S1): la Spec no trae texto para este caso; si se acepta, una sesión aparte lo agrega a la Spec
  (`docs/_md/`, RF-23 o RF-24).
- La regla misma de no reanudar una suscripción cancelada en el proveedor: RF-24 no la nombra; sale de RF-23 («el admin
  debe volver a contratar») y del pedido `issue.md:17` (b).
