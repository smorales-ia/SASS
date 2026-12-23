# Spec · bloque 8/9 · cobro: detalles de la tanda 1 (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-21 · C1». -->

- **Bloque:** 8/9 · **RF:** RF-21, RF-23 · **Base:** no

---

<!-- 01-spec-RF-21.md -->
# Spec · tarea 65 · RF-21 · Mercado Pago: contratar un plan manual también anula lo que quedó vivo en Mercado Pago (bloque 8)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #65
- **Tanda:** bloque 8 «cobro: detalles de la tanda 1» (RF-21, RF-23), no base. Esta spec cubre la parte de RF-21: los
  puntos (a) y (c) del pedido (`issue.md:17`). Los puntos (b) y (d), y la Respuesta RF-23 · P1 (`issue.md:30`), son de
  RF-23 (§3 NO). Se compone con `01-spec-RF-23.md` en el `01-spec.md` del bloque.
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, DF-047): RF-21 · P1 (`issue.md:29`) confirma S1 de
  la versión anterior (C4); RF-23 · P1 (`issue.md:30`) pide coordinar el cambio en `contratar.ts` (C7, §6).

## 1. Objetivo
Hoy, si un admin tiene un enlace de pago de Mercado Pago sin pagar y después contrata un plan de cobro manual (plan sin
precio), ese enlace queda vivo: si alguien lo paga, se activa el plan del enlace. Con este cambio, contratar un plan
manual también anula en Mercado Pago lo que hoy se anula al contratar un plan con precio, incluida la suscripción pagada
desde `suspendida (impago)`. Si la anulación falla, se responde el mismo 502 de hoy y no se contrata nada.

## 2. Contexto (fuentes)
- Spec §1.6 (leída por el mapa, líneas 77-82; sin ⚠ en RF-18, RF-20, RF-21 ni RF-23):
  - **RF-21** (línea 80): adaptador `mercadopago`, `POST account/subscribe`, «una sola tabla del adaptador».
  - **RF-20** (línea 79): con proveedor manual, `subscribe` responde `{ tipo: "instrucciones", texto }` y avisa a los
    operadores.
  - **RF-18** (línea 77) y RN-07: un plan sin precio usa siempre `manual`; `CAPABASE_COBRO` elige el proveedor.
  - Ninguna dice que contratar anule algo: eso viene del pedido y de las respuestas (§8).
- Pedido (issue #65, cuerpo literal, `issue.md:17`, «Cobro (pendientes del PR #69, solo esto de RF-21 y RF-23)»):
  - (a) «al contratar un plan de cobro manual se anula también el intento de Mercado Pago sin pagar, para que su enlace
    no quede vivo»;
  - (c) «si falla anular un intento sin pagar, queda el 502 actual».
  - Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
- Respuestas (`issue.md` §Respuestas):
  - **RF-21 · P1** (`issue.md:29`): «sí, se anula también la suscripción pagada de Mercado Pago, como en S1» → C4.
  - **RF-23 · P1** (`issue.md:30`): en `pago_pendiente` con la suscripción ya cancelada en la pasarela se permite
    contratar de inmediato; en `activa` sigue la espera hasta `periodoFin` con un 409 que dice desde qué fecha. «RF-21 y
    RF-23 coordinan el cambio en contratar.ts.» → el cambio de la guarda (`contratar.ts:45`) es de RF-23 (§3 NO); aquí,
    qué se anula cuando esa guarda deja pasar `pago_pendiente` (C7).
- Lo que dejó la tanda 1 (#63, ya en `dev`):
  - `.fabrica/tareas/63/01-spec-RF-21.md` §7 P1 (¿se anula el intento si el plan va por `manual`?): el punto (a) contesta
    «sí». §7 P2 (¿el fallo al anular da el mismo 502?): el punto (c) contesta «sí».
  - Respuesta RF-21 · P1 de #63 (`.fabrica/tareas/63/issue.md:44`): al volver a contratar desde `suspendida (impago)` se
    anula también la suscripción pagada antes de crear la nueva; si falla, 502 con el mensaje de proveedor que ya existe.
- Otras fuentes: RO-99 (`docs/brain/reglas/tests.md`: la prueba vieja que cambia se lista); RO-86 (datos inventados);
  ADR-002 (el cambio va al núcleo); `factory.config.json` → `riesgo.reglas_proyecto` (`cobro/**` y `engine/**` alto).
- Skills de proyecto:
  - `reglas-proyecto`: las pruebas del núcleo van en `capabase_core/test/`. Eso **gana** sobre las pruebas co-ubicadas
    de `spec-factory` (se reporta). Los mensajes son literales del núcleo: el 502 usa `PROVEEDOR_CAIDO`.
  - `stack-app` §Sentry: un error de Mercado Pago dice solo el status, nunca el token.
- Código medido el 23-12-2026 (FA-48). La premisa de (a) es cierta; (c) ya está construido:
  - `capabase_core/src/cobro/contratar.ts:50-52`: `proveedor = deps.proveedorPara(plan)` y `anular =
    proveedor.anular?.bind(proveedor)`. Con un plan sin precio el proveedor es `manual` (`cobro/proveedor.ts:88-90`), que
    no tiene `anular` (`cobro/manual.ts`): no se anula nada.
  - `contratar.ts:78-98` `anularAnteriores`: anula los intentos sin pagar del proveedor y, solo en `suspendida (impago)`,
    la pagada; marca cada uno con `marcarAnulado`; si uno falla, `console.error` y `HttpError(502, PROVEEDOR_CAIDO)`
    (`:93-94`). Va antes de `iniciar` (`:53`), `fijarPlanProximo` (`:59`) y el aviso `operador_pago_manual` (`:63`).
    La pagada nunca entra como intento (`:87`, `i.suscripcionExterna !== pagada`).
  - `contratar.ts:45`: 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.» con `activa` o
    `pago_pendiente`: es la guarda que cambia RF-23 (Respuesta RF-23 · P1).
  - `DepsContratar` (`contratar.ts:28-33`) solo recibe `proveedorPara`; único llamador: `engine/capabase.ts:762`. El
    proveedor elegido está en `this.cobro.proveedor` (`capabase.ts:269`).
  - `PROVEEDOR_CAIDO` = «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.»
    (`cobro/morosidad.ts:50`; la prueba lo fija como `CAIDO`, `cobro-mercadopago.test.ts:273`).
  - Pruebas que fijan lo de hoy:
    - `capabase_core/test/cobro-mercadopago.test.ts:969` «#63 RF-21 · C14 · sin anular ni anotar si una comprobación
      falla o el plan va a mano», caso (c): plan `empresa` con el intento `pre-A` vivo, espera que `fetch` no se llame.
      **Cambia** (C8, RO-99).
    - `:367` «C5 · un plan sin precio no va a Mercado Pago» (sin intentos) e `integracion-cobro.test.ts:687` «C9» (sin
      intentos): siguen iguales, porque sin nada que anular no hay llamadas.
    - `:895` «#63 RF-21 · C10» y `:922` «#63 RF-21 · C11» (el 502 de hoy con plan con precio): siguen iguales.
  - Ayudantes de prueba que ya existen en `cobro-mercadopago.test.ts`: `mundo`, `fijarSub`, `intento`, `simular`, `preEn`,
    `putOk`, `urlPre`, `hechas`, `POST_PRE`, `subscribe`, `subDe`, `silenciar`, `CAIDO`, `IMPAGO`, `TOKEN` (líneas
    211-276), `esperaReal`, `IP` y `entrarComoOperador` (usados en «C6 · una cuenta con plan contratado no contrata otra
    vez», `:376-397`).
- Specs hermanas:
  - `01-spec-RF-23.md` (mismo bloque 8), versión leída antes de las Respuestas: toma (b) y (d) en su SÍ y deja (a) y (c)
    a esta («→ #65 RF-21», línea 74). Su P1 es la que contesta `issue.md:30`; al rehacerse con esa respuesta, el cambio de
    `contratar.ts:45` pasa a su alcance (§3 NO, §6).
  - Grep `→ #65` en `.fabrica/tareas/`: solo el reparto (a)/(c) ↔ (b)/(d) entre RF-21 y RF-23; nada más deja algo a esta.

## 3. Alcance
**SÍ**
- **Anular con la pasarela elegida, no con el proveedor del plan.** En `POST account/subscribe`, el paso que hoy anula
  (`anularAnteriores`) usa el proveedor de cobro elegido (`app.cobro.proveedor`) si este tiene `anular`, aunque el plan
  pedido se cobre con `manual`. Con Mercado Pago elegido y un plan sin precio se anulan:
  - cada intento sin pagar de Mercado Pago, con la regla de hoy (`proveedor` igual al de la pasarela, sin `anulado`, sin
    `pagado`, y que no es `Suscripcion.suscripcionExterna`) · **Pedido:** `issue.md:17` (a);
  - con la cuenta `suspendida (impago)`, la suscripción pagada de Mercado Pago, con la regla de hoy · **Respuesta:**
    `issue.md` §Respuestas RF-21 · P1.
- El orden de hoy no cambia: después de todas las comprobaciones (rol, correo, plan, datos de facturación, 409 «plan ya
  contratado», miembros) y antes de `iniciar`, `fijarPlanProximo` y el aviso `operador_pago_manual`.
- Cada anulación cumplida queda con `anulado: true`, como hoy. Con plan manual no se anota un intento nuevo (`manual` no
  da `idExterno`, como hoy).
- **Si una anulación falla** (con plan manual o con precio): 502 `{"error": PROVEEDOR_CAIDO}`, `console.error` sin el
  token, y no se contrata: sin `iniciar`, sin cambio de `planProximo`, sin aviso a los operadores. Es el 502 de hoy.
  · **Pedido:** `issue.md:17` (c)
- **Coordinación con RF-23** (Respuesta RF-23 · P1): cuando la guarda de RF-23 deja contratar en `pago_pendiente` con la
  suscripción pagada ya cancelada en la pasarela, con un plan manual se anulan los intentos sin pagar de Mercado Pago y la
  pagada no se vuelve a consultar ni cancelar (ya está cancelada; la regla de la pagada sigue siendo solo
  `suspendida (impago)`, S3).
- Con un proveedor elegido sin `anular` (`manual`), no se anula nada, como hoy (S1).
- La prueba vieja «#63 RF-21 · C14» deja su caso (c) y su título deja de decir «o el plan va a mano» (RO-99).

**NO**
- (b) `POST account/resume` sobre una suscripción que Mercado Pago ya informó cancelada (409 sin llamar al proveedor) y
  (d) confirmar que el pago de una suscripción ya cancelada deja `cancelarAlFinal` (→ #65 RF-23 · Spec §1.6 RF-23 ·
  `issue.md:17` (b) y (d); en el SÍ de `01-spec-RF-23.md`).
- La guarda de `contratar.ts:45`: dejar contratar en `pago_pendiente` con la pagada cancelada en la pasarela y el 409 de
  `activa` con la fecha desde la que se puede contratar (→ #65 RF-23 · Spec §1.6 RF-23 · `issue.md:30`, Respuesta
  RF-23 · P1). Esta spec no cambia esa línea ni su texto; solo fija qué se anula después (C7).
- Cambiar qué se anula con un plan con precio, el adaptador de Mercado Pago (`cobro/mercadopago.ts`), `anular`,
  `POR_CONFIRMAR_MP`, `PROVEEDOR_CAIDO`, `cobro/morosidad.ts`, `cobro/manual.ts`, `cobro/proveedor.ts`,
  `cobro/aplicar.ts`, `cobro/cambios.ts`, `plataforma/suscripciones.ts`, `api/handler.ts`, `api/rutas.ts` o el SDK.
- Anular intentos de un proveedor distinto del elegido (por ejemplo, intentos de Mercado Pago cuando `CAPABASE_COBRO` ya
  no es `mercadopago`): no hay adaptador con qué anularlos (S1).
- Cambiar la respuesta de `subscribe` (sigue siendo la de `iniciar`), el texto de las instrucciones, el aviso
  `operador_pago_manual`, pantallas o textos.
- Dependencias nuevas, una colección nueva o un candado contra dos `subscribe` simultáneos.
- Las demás RF de la tanda (RF-58 a RF-66, bloques 1 a 7).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/contratar.ts` | modificar | `DepsContratar` recibe el proveedor elegido; `anularAnteriores` anula con él aunque el plan vaya por `manual`; comentario de cabecera al día (la línea 45 es de RF-23) |
| `capabase_core/src/engine/capabase.ts` | modificar | solo la llamada de `subscribe` (línea 762): pasa `this.cobro.proveedor` a `contratar` |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | describe nuevo «#65 RF-21 · …» con C1–C7; la prueba vieja «#63 RF-21 · C14» sin su caso (c) (C8) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`), no co-ubicadas: gana la skill y se
reporta. `engine/capabase.ts` también lo cambian RF-58 y RF-61 (bloque 1): aquí solo la línea de `subscribe`.
`contratar.ts` también lo cambia RF-23 (mismo bloque 8, Respuesta RF-23 · P1): aquí `DepsContratar`, las líneas 50-52 y
`anularAnteriores`; allá la línea 45.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Con los ayudantes de `capabase_core/test/cobro-mercadopago.test.ts` (§2) y valores inventados (RO-86):
- **Motor MP y A:** `mundo()` es el motor con Mercado Pago elegido (`CAPABASE_COBRO=mercadopago`). La empresa A
  «Empresa Prueba» tiene a Ana como admin con correo confirmado y perfil de facturación, y su suscripción en `prueba` con
  `planId: "inicial"`. Planes: `inicial` (19900), `profesional` (29900) y `empresa` (sin precio, va por `manual`).
- **Intento X de P** = `intento(X, P)`: `{ suscripcionExterna: X, planId: P, monto: <precio de P>, proveedor:
  "mercadopago", creado: "2026-12-01T12:00:00.000Z" }`, escrito con `fijarSub` antes de medir.
- **Respuestas simuladas** (`simular`, base `https://mp.ejemplo.test` = «MP»; lo que no está en sus rutas responde
  404): «X pendiente» / «X autorizada» / «X cancelada» = `preEn(X, "pending" | "authorized" | "cancelled", A)`;
  «PUT X ok» = `putOk(X)`.
- **Nombres de prueba:** cada uno empieza con «#65 RF-21 · Cn ·», para no chocar con los de #22 ni los de #63.

- **C1** · Dado el Motor MP con A en `prueba`, el intento `pre-A` de `inicial` sin anular, «pre-A pendiente» y «PUT pre-A
  ok» · Cuando Ana hace `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - responde 200 con `tipo: "instrucciones"`;
  - las llamadas a `fetch` son exactamente, en este orden, `GET MP/preapproval/pre-A` y `PUT MP/preapproval/pre-A` con
    cuerpo `{ "status": "canceled" }`; no hay ningún `POST MP/preapproval`;
  - `intentos` tiene exactamente un elemento: `pre-A` con `anulado: true`;
  - la suscripción queda con `planProximo: "empresa"`.

  · **Pedido:** `issue.md:17` (a)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C1 · contratar un plan manual anula el intento sin pagar»
- **C2** · Dado C1, pero con «pre-A cancelada» (sin ruta `PUT`) · Cuando Ana hace el mismo `subscribe` · Entonces
  responde 200 con `tipo: "instrucciones"`, la única llamada a `fetch` es `GET MP/preapproval/pre-A` y `pre-A` queda con
  `anulado: true`
  · **Pedido:** `issue.md:17` (a)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C2 · plan manual con el intento ya cancelado se marca sin PUT»
- **C3** · Dado el Motor MP con A en `prueba` y estos intentos: `pre-A` de `inicial` (sin pagar), `pre-Z` de `inicial`
  con `anulado: true`, `pre-O` de `inicial` con `pagado: true`, y `{ suscripcionExterna: "ens-1", planId: "inicial",
  monto: "19900", proveedor: "ensayo", creado: "2026-12-01T12:00:00.000Z" }`; con «pre-A pendiente» y «PUT pre-A ok» ·
  Cuando Ana hace `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - responde 200;
  - las llamadas a `fetch` son exactamente `GET MP/preapproval/pre-A` y `PUT MP/preapproval/pre-A`;
  - en `intentos`, solo `pre-A` cambia (queda con `anulado: true`); `pre-Z`, `pre-O` y `ens-1` son iguales (`toEqual`) a
    los de antes, y no hay un quinto elemento.

  · **Pedido:** `issue.md:17` (a)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C3 · plan manual anula solo lo sin pagar de la pasarela elegida»
- **C4** · Dado el Motor MP con A en `suspendida` con `IMPAGO` (`suspendidaPor: "impago"`, `proveedor: "mercadopago"`,
  `suscripcionExterna: "pre-P"`) y sin `intentos`, con «pre-P autorizada» y «PUT pre-P ok» · Cuando Ana hace
  `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - responde 200 con `tipo: "instrucciones"`;
  - las llamadas a `fetch` son exactamente, en este orden, `GET MP/preapproval/pre-P` y `PUT MP/preapproval/pre-P` con
    `{ "status": "canceled" }`;
  - la suscripción sigue `suspendida`, con `suspendidaPor: "impago"`, `suscripcionExterna: "pre-P"` y
    `planProximo: "empresa"`, y `(intentos ?? [])` es `[]`.

  · **Respuesta:** `issue.md` §Respuestas RF-21 · P1
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C4 · desde impago, un plan manual anula también la pagada»
- **C5** · Dado el Motor MP con A en `prueba`, el intento `pre-A` de `inicial`, «pre-A pendiente», `silenciar()` activo
  y una operadora activa (`entrarComoOperador(w.app, w.h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP
  })`, después `esperaReal(60)` y `w.enviar.mockClear()`, como en «C6 · una cuenta con plan contratado no contrata otra
  vez»), en dos casos: `PUT MP/preapproval/pre-A` responde 500, y ese `PUT` lanza `new DOMException("corte",
  "TimeoutError")` (como «#63 RF-21 · C10»). Hay una copia (`structuredClone`) de la suscripción de A tomada antes ·
  Cuando Ana hace `POST /api/account/subscribe { "planId": "empresa" }` · Entonces, en los dos casos:
  - responde 502 con cuerpo igual (`toEqual`) a
    `{ "error": "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos." }`;
  - la suscripción de A es igual (`toEqual`) a la copia (sin `planProximo` nuevo, `pre-A` sin `anulado`);
  - `console.error` se llamó y ninguno de sus argumentos (`inspect(..., { depth: 10 })`) contiene `token-falso-de-prueba`;
  - tras `esperaReal(60)`, `w.enviar` (correo simulado) no se llamó: no hubo aviso `operador_pago_manual`.

  · **Pedido:** `issue.md:17` (c)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C5 · si falla anular con plan manual, 502 y no se contrata»
- **C6** · Dado `mundo({ env: { CAPABASE_COBRO: "" } })` (cobro manual elegido) con A en `prueba` y el intento `pre-A` de
  `inicial` sin anular, y `simular({})` · Cuando Ana hace `POST /api/account/subscribe`, una vez con
  `{ "planId": "empresa" }` y otra (en un mundo nuevo igual) con `{ "planId": "profesional" }` · Entonces en los dos:
  - responde 200 con `tipo: "instrucciones"`;
  - `fetch` no recibió ninguna llamada;
  - `intentos` es igual (`toEqual`) a `[intento("pre-A", "inicial")]`.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C6 · sin pasarela elegida no se anula nada»
- **C7** · Dado el Motor MP con A en `pago_pendiente` (`mundo({ estado: "pago_pendiente" })`) y, con `fijarSub`,
  `morosaDesde: "2026-12-03T12:00:00.000Z"`, `proveedor: "mercadopago"`, `suscripcionExterna: "pre-P"`,
  `suscripcionExternaCancelada: "pre-P"` e `intentos: [intento("pre-P", "inicial", { pagado: true }), intento("pre-A",
  "inicial")]`; con «pre-A pendiente» y «PUT pre-A ok» (sin rutas para `pre-P`) · Cuando Ana hace
  `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - responde 200 con `tipo: "instrucciones"` (la guarda de RF-23 deja pasar este caso);
  - las llamadas a `fetch` son exactamente, en este orden, `GET MP/preapproval/pre-A` y `PUT MP/preapproval/pre-A`;
    ninguna URL contiene `pre-P`;
  - en `intentos`, `pre-A` queda con `anulado: true` y el de `pre-P` es igual (`toEqual`) al de antes (sin `anulado`);
  - la suscripción sigue con `suscripcionExterna: "pre-P"` y `suscripcionExternaCancelada: "pre-P"`, y queda con
    `planProximo: "empresa"`.

  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1 (coordinación en `contratar.ts`)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C7 · en pago_pendiente con la pagada cancelada, un plan manual anula solo el intento sin pagar»
- **C8** · Dado el bloque construido · Cuando se corren desde la raíz:
  - `grep -c "o el plan va a mano" capabase_core/test/cobro-mercadopago.test.ts`;
  - `grep -c '#63 RF-21 · C14 · sin anular ni anotar si una comprobación falla' capabase_core/test/cobro-mercadopago.test.ts`;
  - `grep -c '#63 RF-21 · C1[01] ·' capabase_core/test/cobro-mercadopago.test.ts`;
  - `grep -c '#65 RF-21 · C[1-7] ·' capabase_core/test/cobro-mercadopago.test.ts`;
  - `git diff origin/dev...HEAD -- capabase_core/test/cobro-mercadopago.test.ts ':(exclude).fabrica' | grep -cE '^-.*(CAIDO|#63 RF-21 · C1[01] ·|C5 · un plan sin precio)'`.

  Entonces imprimen, en orden, `0` (hoy `1`), `1`, `2`, `7` (hoy `0`) y `0`: la prueba vieja C14 pierde su caso (c) con
  plan `empresa` y conserva (a) y (b); las de #63 C10 y C11 (el 502 de hoy, punto (c)) y «C5 · un plan sin precio no va a
  Mercado Pago» no pierden líneas (RO-99).
  · **Pedido:** `issue.md:17` (c)
  · **Verifica:** esos cinco comandos y su salida (grep, porque mide qué pruebas viejas cambian, no un comportamiento)
- **C9** · Dado el bloque construido, en la nube, después de `test -d node_modules || pnpm install --frozen-lockfile`
  (FA-138) · Cuando se corren desde la raíz:
  - `pnpm --filter @capabase/core exec vitest run cobro-mercadopago integracion-cobro cobro-manual cobro-contrato`;
  - `pnpm --filter @capabase/core test`;
  - `pnpm --filter @capabase/core typecheck`;
  - `pnpm --filter capausuario_nicho_juridico test`;
  - `grep -rl "No pudimos consultar al proveedor de cobro" capabase_core/src`.

  Entonces los cuatro `pnpm` salen con código 0, y el `grep` imprime solo `capabase_core/src/cobro/morosidad.ts` (el
  texto del 502 no se copia).
  · **Verifica:** esos cinco comandos y su salida (no es vitest porque mide la suite entera y el código)

Camino de error: C5 (502 con el mensaje literal del núcleo, `morosidad.ts:50`). Regla D y textos de pantalla no
aplican: el cambio es solo del núcleo y la respuesta de `subscribe` no cambia de forma.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible, fuera del repo):** con `fetch` real, contratar un plan manual ahora hace
  `PUT /preapproval/{id}` `{ status: "canceled" }` en Mercado Pago, que no se deshace. Desde `suspendida (impago)` cancela
  la suscripción pagada (Respuesta RF-21 · P1): si la empresa no llega a pagar el plan manual, queda sin suscripción viva
  en Mercado Pago y sigue suspendida hasta que un operador registre el pago (RF-16, RF-20). Las pruebas simulan `fetch`
  siempre; la prueba real la hace `smorales-ia` con credenciales de prueba.
- **Riesgo de datos (base):** solo la marca `anulado: true` en `intentos` de `suscripciones`, como hoy. Sin colecciones
  nuevas ni migración.
- **Riesgo de cuenta trabada:** si Mercado Pago no deja anular, cada `subscribe` responde 502, ahora también con el plan
  manual; lo destraba el operador (`POST plataforma/orgs/:id/sync` o un pago manual), como en #63.
- **Seguridad:** sin rutas nuevas; la anulación sigue después de `requireRole(s, "admin")` (`capabase.ts:761`) y de las
  comprobaciones; ningún secreto en errores ni logs (C5).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/contratar.ts` (`cobro/**`) y
  `capabase_core/src/engine/capabase.ts` (`engine/**`) (`factory.config.json` → `riesgo.reglas_proyecto`; skill
  `reglas-proyecto` §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **Coordinación con RF-23 (mismo bloque 8, Respuesta RF-23 · P1):** las dos specs cambian `contratar.ts`. Reparto: RF-23
  la guarda de la línea 45 (pasa `pago_pendiente` con la pagada cancelada; 409 con fecha en `activa`); RF-21
  `DepsContratar`, las líneas 50-52 y `anularAnteriores`. C7 depende de que la guarda de RF-23 esté construida: en el mismo
  bloque se construyen juntas. Si la spec rehecha de RF-23 no toma la guarda en su SÍ, es «alcance sin dueño» y el director
  lo ve al componer el bloque (DF-063). Las dos specs pueden tocar `cobro-mercadopago.test.ts`: describes distintos. Lo
  que el 409 de `activa` diga (la fecha) no toca a esta spec: con 409 no se llega a anular nada (orden de §3).
- **Coordinación con el bloque 1:** RF-58 y RF-61 cambian `engine/capabase.ts`; aquí solo la línea 762.
- **S1** · Se anula con el proveedor **elegido** (`CAPABASE_COBRO`), y solo sus intentos. Si ya no es Mercado Pago, los
  intentos viejos de Mercado Pago no se anulan: no hay adaptador con sus credenciales (C6). Fuente:
  `cobro/proveedor.ts:75-85` y `engine/capabase.ts:269`.
- **S2** · El 502 del punto (c) es el de hoy y vale igual para el plan manual (C5): mismo paso, mismo mensaje. Fuente:
  `issue.md:17` (c) y `contratar.ts:93-94`.
- **S3** · En `pago_pendiente` con la pagada cancelada en la pasarela (C7) la pagada no se anula otra vez: ya está
  cancelada y la regla de la pagada de #63 es solo `suspendida (impago)` (`contratar.ts:82`, Respuesta RF-21 · P1 de
  #63). Es el supuesto más simple (`issue.md:16`); con un plan con precio pasa lo mismo y no cambia en esta spec.

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior la contestó `issue.md:29` (Respuesta RF-21 · P1, aplicada en C4).

## 8. Fuera de la Spec
- Que `POST account/subscribe` anule en Mercado Pago intentos o la suscripción pagada, también con un plan manual: la
  Spec (RF-18, RF-20, RF-21) no lo dice. Sale del pedido (`issue.md:17` (a) y (c)), de la Respuesta RF-21 · P1 de #65
  (`issue.md:29`) y de la Respuesta RF-21 · P1 de #63. Si se quiere en la Spec, va a RF-21 por un PR a la Spec; esta
  tanda no toca `docs/_md/`.

---

<!-- 01-spec-RF-23.md -->
# Spec · tarea 65 · bloque 8 · RF-23 Morosidad: volver a contratar tras la cancelación de la pasarela

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core` y pantalla Plan de `capa_estructura_sass`) · **Tipo:** fix · **Scope:**
  fabrica-saas-documental · **Issue:** #65 (tanda, `· solo RF-23`, bloque 8 «cobro: detalles de la tanda 1»)
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, DF-047): la Respuesta RF-23 · P1 (`issue.md:30`)
  reemplaza la P1 de la versión anterior («se deja así») por: en `pago_pendiente` se contrata de inmediato; en `activa` se
  espera hasta `periodoFin` y el 409 dice desde qué fecha. Lo demás ((b) y (d) de `issue.md:17`) sigue igual.

## 1. Objetivo
Cuando la pasarela de cobro (Mercado Pago) ya informó cancelada la suscripción pagada de una empresa, el admin tiene que
volver a contratar (RF-23). Hoy `POST account/resume` le pide igual a la pasarela que la reanude, y `POST account/subscribe`
le responde «Tu cuenta ya tiene un plan contratado» mientras la cuenta esté `activa` o `pago_pendiente`. Con este cambio
`resume` responde 409 sin llamar al proveedor; en `pago_pendiente` el admin contrata de inmediato desde la pantalla Plan; y
en `activa` contrata desde `periodoFin`, con un 409 que antes le dice la fecha. Se confirma además con pruebas que el pago
de la suscripción cancelada deja `cancelarAlFinal` puesto.

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad; mapa `docs/brain/spec-mapa.md` fila RF-23 → línea 82, sin ⚠): «Si el proveedor cancela
  la suscripción por cobros rechazados (Mercado Pago lo hace tras 3 cuotas rechazadas), se aplica `suscripcion_cancelada` y
  el admin debe volver a contratar». «Un pago confirmado reactiva la cuenta y avisa».
- **RF-24** (Spec §1.6, línea 83): `resume` deshace la cancelación antes de que venza; `cancel` mantiene el acceso hasta
  `periodoFin` y la tarea deja la cuenta `suspendida (cancelacion)`.
- **RF-20 / RF-21** (Spec §1.6, líneas 79-80): `POST account/subscribe { planId }`. **RF-11** (§1.4, línea 60): `GET
  account` entrega el estado de la cuenta. **RF-18** (línea 77): eventos aplicados en un solo lugar.
- **Pedido** (`issue.md:17`, «Cobro (pendientes del PR #69, solo esto de RF-21 y RF-23)»): (b) «`POST account/resume` sobre
  una suscripción que Mercado Pago ya informó cancelada responde 409 con un texto que diga que hay que volver a contratar,
  sin llamar al proveedor»; (d) «se confirma la regla de la tanda 1: un pago de una suscripción ya cancelada en Mercado Pago
  deja `cancelarAlFinal` puesto». (a) y (c) son de RF-21. `issue.md:16`: «Lo que la Spec no dice se resuelve con el
  supuesto más simple, escrito en la spec» y «Pantallas con los componentes existentes, a 375 px sin desborde».
- **Respuesta RF-23 · P1** (`issue.md:30`): «en pago_pendiente, con la suscripción ya cancelada en la pasarela, se permite
  contratar de inmediato. En activa se mantiene la espera hasta periodoFin para no cobrar dos veces, y el texto del 409 dice
  desde qué fecha se puede contratar. RF-21 y RF-23 coordinan el cambio en contratar.ts.»
- **Recepción** (`00-recepcion.md`, Dudas 2): el literal del 409 no está en la Spec; lo redacta esta spec con §Mensajes.
- **Tanda 1** (#63, `.fabrica/tareas/63/01-spec-RF-23.md`): crea `Suscripcion.suscripcionExternaCancelada` (S5 de esa spec).
- **Skills de proyecto:** `reglas-proyecto` §Mensajes (tuteo, sin exclamaciones, dice qué pasó y qué hacer, nunca texto
  técnico), §Regla D, §revisor-codigo (pruebas del núcleo en `capabase_core/test/`) y §revisor-riesgo; `stack-app`
  (pantallas comunes con primitivas propias y sin términos del rubro; el servidor decide y la UI muestra).
- **ADR-002** (lo que sirve a todos los nichos va al núcleo) · **ADR-010** (nada sin persona) · **RO-86** (datos
  inventados) · **RO-99** (`docs/brain/reglas/tests.md`: la prueba vieja que cambia se lista).
- **Código medido (FA-48), 23-dic-2026:**
  - `capabase_core/src/cobro/cambios.ts:98-104` (`reanudarPlan`): mira solo `reglaReanudar` (`:69-71`, 409 «Tu plan no
    tiene una cancelación pendiente») y llama `proveedor.reanudar(sus)`; no mira `suscripcionExternaCancelada`. **(b) no
    está hecho.** `cambios.ts:114` ya usa la condición «pagada ya cancelada» (`!!sus.suscripcionExterna &&
    sus.suscripcionExternaCancelada === sus.suscripcionExterna`).
  - `capabase_core/src/cobro/contratar.ts:45`: 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar
    plan.» con `activa` o `pago_pendiente`, sin mirar la cancelación de la pasarela. **La Respuesta P1 no está hecha.**
  - `capabase_core/src/plataforma/suscripciones.ts:187` (`pagoConfirmado`) pone `cancelarAlFinal` cuando se cobra la
    pagada cancelada; `:213-219` (`canceladaEnProveedor`) lo pone en una cuenta `activa`. Probado solo desde
    `pago_pendiente` y `suspendida (impago)` (`capabase_core/test/cobro-morosidad-cierre.test.ts:364`). **(d) está hecho.**
  - `suscripciones.ts:160-164`: el pago de un intento nuevo cambia `suscripcionExterna` y deja la cuenta `activa`, pero
    **no borra `cancelarAlFinal`**: si se contrata desde una cuenta con la cancelación de la pasarela puesta, la tarea
    `cobros` cerraría el plan nuevo al fin de su período y le pediría a la pasarela cancelarlo (`cambios.ts:113-116`,
    porque la pagada nueva no está en `suscripcionExternaCancelada`). Lo arregla S6.
  - `capabase_core/src/plataforma/cuenta.ts:28-57` (`GET account`) no dice nada de la cancelación de la pasarela; `Cuenta`
    en `capabase_core/src/types.ts:768-786`.
  - `capa_estructura_sass/src/contenedores/configuracion-plan.tsx:134-141`: con `activa` o `pago_pendiente`, «Elegir este
    plan» abre Cambiar plan (`change-plan`), nunca Contratar: sin cambio de pantalla, el admin en `pago_pendiente` no llega
    a `subscribe`. La pantalla ya muestra el texto de un 409 de `resumePlan` junto al botón
    (`configuracion-plan.test.tsx:441`, «C18 · reanudar el plan»).
  - `capabase_core/src/engine/capabase.ts:756-786`: `account`, `subscribe` (admin) y `resumePlan` (admin) no cambian.
- **Specs hermanas:** `01-spec-RF-21.md` (mismo bloque 8, ya rehecha con las Respuestas): deja a esta, con `→ #65 RF-23`,
  (b), (d) y «la guarda de `contratar.ts:45`: dejar contratar en `pago_pendiente` con la pagada cancelada en la pasarela y
  el 409 de `activa` con la fecha» (su §3 NO, líneas 102-107); ella cambia `DepsContratar`, `contratar.ts:50-52` y
  `anularAnteriores`, y su C7 cuenta con que esta guarda deje pasar `pago_pendiente`. Grep `→ #65` en `.fabrica/tareas/`:
  nada más deja algo a RF-23. Las de los bloques 1–7 no tocan cobro.
- Adjuntos: ninguno.

## 3. Alcance
**SÍ**
- **Cancelada en la pasarela** = la suscripción tiene `suscripcionExterna` y `suscripcionExternaCancelada` es igual a ella
  (S2). Una sola función del núcleo lo decide y la usan `contratar.ts`, `cambios.ts` (también su `:114`) y `cuenta.ts`.
- **Resume (b):** `POST account/resume` de un admin sobre una suscripción cancelada en la pasarela responde **409** sin
  llamar a ningún método del proveedor (ni `fetch`), con la suscripción y los avisos iguales. Texto (S1):
  - con la cuenta `activa` y `periodoFin` aún no alcanzado: `HASTA(fecha)` = «Tu suscripción fue cancelada en el proveedor
    de cobro y ya no se puede reanudar. Podrás contratar un plan desde el {fecha}.», con {fecha} = día de `periodoFin` en
    America/Santiago, como «10 de enero de 2027» (S4) · **Respuesta:** `issue.md` §Respuestas RF-23 · P1;
  - en cualquier otro estado o con el período vencido: `VOLVER` = «Tu suscripción fue cancelada en el proveedor de cobro y
    ya no se puede reanudar. Vuelve a contratar un plan.» · **Pedido:** `issue.md:17` (b).
  Orden: rol admin (403, ya en el motor) → cancelada en la pasarela (409 nuevo) → regla de hoy → proveedor (S3).
- **Contratar (Respuesta P1):** en `POST account/subscribe`, en el lugar de la guarda de hoy (`contratar.ts:45`):
  - `pago_pendiente` cancelada en la pasarela → sigue y contrata como desde `suspendida` (S5);
  - `activa` cancelada en la pasarela con `ahora` < `periodoFin` → 409 `HASTA(fecha)` sin llamar a `iniciar`;
  - `activa` cancelada en la pasarela con `ahora` ≥ `periodoFin` (la tarea aún no la cerró) → sigue y contrata;
  - `activa` o `pago_pendiente` sin cancelación de la pasarela → 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo
    usa Cambiar plan.», como hoy.
- **El pago del plan nuevo no hereda la cancelación:** cuando un `pago_confirmado` de un intento nuevo reemplaza una pagada
  cancelada en la pasarela, la suscripción queda sin `cancelarAlFinal` (S6).
- **`GET account`** agrega `volverAContratar: true` solo cuando `subscribe` deja contratar por la regla de arriba
  (`pago_pendiente` cancelada, o `activa` cancelada con `ahora` ≥ `periodoFin`); si no, la clave no aparece.
- **Pantalla Plan** (`capa_estructura_sass`): con `cuenta.volverAContratar`, la cuenta se trata como «no en curso» para
  elegir plan: «Elegir este plan» abre el diálogo de contratar (no el de cambiar), ningún plan sale como «Tu plan» y el plan
  sin precio muestra «Contactar». Sin componentes nuevos.
- **Confirmación de (d)** (`issue.md:17`): un `pago_confirmado` de la pagada cancelada deja `cancelarAlFinal: true` también
  desde `activa` (renovación) y desde `suspendida (cancelacion)`; tras ese pago, `resume` responde el 409 nuevo y la tarea
  `cobros` cierra la cuenta al nuevo `periodoFin` sin llamar al proveedor.

**NO**
- (a) anular el intento de Mercado Pago sin pagar al contratar un plan manual, (c) el 502 si falla anular, y qué se anula
  cuando esta guarda deja pasar `pago_pendiente` (→ #65 RF-21 · Spec §1.6 RF-20 y RF-21 · `issue.md:17` (a) y (c); en el SÍ
  de `01-spec-RF-21.md`, C1–C7). Esta spec no toca `DepsContratar`, `contratar.ts:50-98` ni `engine/capabase.ts`.
- `POST account/change-plan` y `POST account/cancel` sobre una suscripción cancelada en la pasarela, y el botón «Cancelar
  plan» de `PlanActual`: no cambian (el pedido y la respuesta nombran solo `resume` y `subscribe`).
- `cerrarCancelacionVencida` (salvo usar la función común de S2), `canceladaEnProveedor`, la rama de renovación de
  `pagoConfirmado`, `aplicar.ts`, `mercadopago.ts`, la batería de contrato, avisos de mora, gracia y la consola.
- Rutas del handler (`capabase_core/src/api/**`), el SDK (`capabase_core/src/client.ts`), `CONTRATO-UI.md`, franjas,
  textos de diálogos y componentes de `capa_estructura_sass/src/componentes/`, y las pantallas de los nichos.
- Cerrar la cuenta en el momento exacto de `periodoFin` (la tarea `cobros` sigue siendo diaria) o un aviso nuevo.
- Agregar los literales a la Spec (`docs/_md/`): queda en §8. Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | función común «cancelada en la pasarela» y «puede volver a contratar» (S2, S5); `pagoConfirmado`: el intento nuevo que reemplaza una pagada cancelada borra `cancelarAlFinal` (S6) |
| `capabase_core/src/cobro/contratar.ts` | modificar | solo la guarda de la línea 45 (409 `HASTA(fecha)` o seguir) y su línea del comentario de cabecera |
| `capabase_core/src/cobro/cambios.ts` | modificar | `reanudarPlan`: 409 `HASTA`/`VOLVER` antes de la regla de hoy y del proveedor; `:114` con la función común; comentario de cabecera |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | `volverAContratar: true` cuando corresponde |
| `capabase_core/src/types.ts` | modificar | `Cuenta.volverAContratar?: true`, con su comentario |
| `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` | crear | C1–C11 (MemoryStore, reloj fijo, proveedor simulado `ensayo` con espías, adaptador de Mercado Pago con `fetch` simulado, correo simulado, sin red) |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | modificar | `enCurso` falso con `cuenta.volverAContratar` |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | modificar | C13 y C14 (pruebas nuevas; las de hoy no cambian) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo): gana sobre las pruebas
co-ubicadas de `spec-factory` y se reporta. `contratar.ts` también lo cambia RF-21 (mismo bloque): aquí solo la guarda.
Ninguna prueba vieja cambia (RO-99): Grep `suscripcionExternaCancelada` en `capabase_core/test/` no da ningún `subscribe`
ni `resume` sobre una pagada cancelada; el «control: el pago de `pre-3` por un intento, con `pre-2` cancelada»
(`cobro-morosidad-cierre.test.ts:389-396`) ya espera la cuenta sin `cancelarAlFinal`.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio (núcleo).** Datos comunes (inventados, RO-86), en `capabase_core/test/cobro-cancelada-en-proveedor.test.ts`:
reloj fijo en `2026-12-15T12:00:00.000Z` (`vi.setSystemTime`) salvo donde se dice; motor `Capabase` con `MemoryStore` y,
salvo en C5, el proveedor elegido es un simulado `id: "ensayo"` con espías en `iniciar` (responde `{ tipo: "redirigir",
url: "https://pago.prueba.test/p-1" }`), `reanudar`, `cancelar`, `cambiarPlan`, `cerrarCancelacion` y `sincronizar` (como
`simulado()` de `cobro-morosidad-cierre.test.ts`); correo simulado. Planes `inicial` «Inicial» (`precioMensual: "49000"`)
y `profesional` «Profesional» (`"99000"`), ambos visibles. Empresa A «Empresa Prueba» con la admin `admin@prueba.test`
(correo confirmado), un editor `editor@prueba.test`, una lectora `lector@prueba.test` y perfil de facturación completo
(razón social «Empresa Prueba SpA», RUT `11.111.111-1`, giro «Servicios», dirección «Calle Falsa 123», comuna «Santiago»,
correo `facturas@prueba.test`). «Cancelada» = la suscripción de A con `planId: "inicial"`, `estado: "activa"`, `proveedor:
"ensayo"`, `suscripcionExterna: "pre-1"`, `suscripcionExternaCancelada: "pre-1"`, `cancelarAlFinal: true`, `periodoInicio:
"2026-12-10T12:00:00.000Z"` y `periodoFin: "2027-01-10T12:00:00.000Z"`. «En mora» = `estado: "pago_pendiente"`,
`morosaDesde: "2026-12-12T12:00:00.000Z"`, `motivoMora` «Tarjeta rechazada de prueba». «Reanudar» = `POST
/api/account/resume`, «Contratar P» = `POST /api/account/subscribe { "planId": P }` y «Cuenta» = `GET /api/account`, por
los handlers de `createHandlers(app)` con la cookie de una sesión de quien se dice. Textos:
- `HASTA(f)` = `{"error":"Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Podrás contratar un plan desde el ` + f + `."}`
- `VOLVER` = `{"error":"Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Vuelve a contratar un plan."}`
- `YA` = `{"error":"Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan."}`

*Reanudar una suscripción cancelada en la pasarela (`issue.md:17` (b))*
- **C1** · Dado A con «Cancelada» · Cuando la admin hace Reanudar · Entonces la respuesta es 409 con el cuerpo igual (texto
  exacto) a `HASTA("10 de enero de 2027")`; los espías `reanudar`, `cancelar` y `cambiarPlan` no se llamaron; la
  suscripción de A es igual (`toEqual`) a la de antes y la colección `avisos` de A es igual a la de antes
  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C1 · reanudar una suscripción que la pasarela canceló responde 409 con la fecha y sin llamar al proveedor»
- **C2** · Dado A con «Cancelada» cambiada en tres casos: (a) «En mora» y sin `cancelarAlFinal`; (b) `estado:
  "suspendida"`, `suspendidaPor: "cancelacion"` y sin `cancelarAlFinal`; (c) la «Cancelada» tal cual con el reloj en
  `2027-01-11T12:00:00.000Z` (período vencido, la tarea aún no corrió) · Cuando la admin hace Reanudar en cada uno · Entonces
  en los tres la respuesta es 409 con el cuerpo igual a `VOLVER`, el espía `reanudar` no se llamó y la suscripción de A es
  igual (`toEqual`) a la de antes
  · **Pedido:** `issue.md:17` (b)
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C2 · en mora, suspendida o con el período vencido el 409 dice que vuelvas a contratar»
- **C3** · Dado A con «Cancelada» cambiada en tres casos: (a) `suscripcionExternaCancelada: "pre-0"`; (b) sin
  `suscripcionExternaCancelada`; (c) sin `cancelarAlFinal` y sin `suscripcionExternaCancelada` · Cuando la admin hace
  Reanudar en cada uno · Entonces en (a) y (b) la respuesta es 200 con el cuerpo `{"ok":true}`, `reanudar` se llamó
  exactamente 1 vez y la suscripción de A ya no tiene la clave `cancelarAlFinal`; en (c) la respuesta es 409 con el cuerpo
  `{"error":"Tu plan no tiene una cancelación pendiente"}`, `reanudar` no se llamó y la suscripción es igual a la de antes
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C3 · sin la pagada cancelada, reanudar sigue como antes»
- **C4** · Dado A con «Cancelada» · Cuando hacen Reanudar el editor, la lectora y una petición sin cookie · Entonces el editor
  y la lectora reciben 403 con el cuerpo `{"error":"Tu rol no permite esta acción"}`, la petición sin cookie recibe 401 con
  el cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`, `reanudar` no se llamó y la suscripción de A es igual a la de
  antes
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C4 · el rol se mira antes que la suscripción cancelada»
- **C5** · Dado un motor con el adaptador de Mercado Pago (`CAPABASE_COBRO=mercadopago`, `MP_ACCESS_TOKEN`,
  `MP_WEBHOOK_SECRET` y `MP_API_URL=https://mp.prueba.test` con valores de prueba por `vi.stubEnv`; `fetch` simulado con
  `vi.stubGlobal` que anota cada llamada y responde 200 a todo `PUT`) y A con «Cancelada» pero `proveedor: "mercadopago"`,
  `suscripcionExterna: "pre-123"` y `suscripcionExternaCancelada: "pre-123"`; y otro caso igual sin
  `suscripcionExternaCancelada` · Cuando la admin hace Reanudar en cada uno · Entonces en el primero la respuesta es 409 con
  el cuerpo igual a `HASTA("10 de enero de 2027")` y el `fetch` simulado no recibió ninguna llamada; en el segundo la
  respuesta es 200 y el `fetch` recibió exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-123`, con `status:
  "authorized"` en su cuerpo
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C5 · con Mercado Pago, reanudar una suscripción cancelada no llama a la pasarela»

*Volver a contratar (Respuesta RF-23 · P1)*
- **C6** · Dado A con «Cancelada» cambiada a «En mora» en dos casos: (a) sin `cancelarAlFinal`; (b) con `cancelarAlFinal:
  true` · Cuando la admin hace Contratar `"profesional"` en cada uno · Entonces en los dos la respuesta es 200 y su cuerpo
  tiene `tipo: "redirigir"` y `url: "https://pago.prueba.test/p-1"`; `iniciar` se llamó exactamente 1 vez; y la suscripción
  de A queda con `planProximo: "profesional"`, `estado: "pago_pendiente"` y `suscripcionExternaCancelada: "pre-1"`
  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C6 · en mora con la pagada cancelada se contrata de inmediato»
- **C7** · Dado A en tres casos: (a) «Cancelada» (reloj `2026-12-15T12:00:00.000Z`); (b) «Cancelada» sin
  `suscripcionExternaCancelada`; (c) «Cancelada» con «En mora» y sin `suscripcionExternaCancelada` · Cuando la admin hace
  Contratar `"profesional"` en cada uno · Entonces en (a) la respuesta es 409 con el cuerpo igual a `HASTA("10 de enero de
  2027")`; en (b) y (c), 409 con el cuerpo igual a `YA`; en los tres `iniciar` no se llamó y la suscripción de A es igual
  (`toEqual`) a la de antes
  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C7 · activa con la pagada cancelada espera hasta el fin del período y el 409 dice la fecha»
- **C8** · Dado `iniciar` respondiendo `{ tipo: "redirigir", url: "https://pago.prueba.test/p-2", idExterno: "pre-2" }`, en
  dos casos: (a) A con «Cancelada» y el reloj en `2027-01-11T12:00:00.000Z`; (b) A con «Cancelada» cambiada a «En mora» (con
  `cancelarAlFinal: true`) y el reloj en `2026-12-15T12:00:00.000Z` · Cuando la admin hace Contratar `"profesional"`,
  después se aplica `app.cobro.aplicar("ensayo", [{ tipo: "pago_confirmado", orgId: A, idExterno: "cuota-30", monto: <el
  monto del intento pre-2 que quedó anotado en la suscripción>, moneda: "CLP", fecha: "2027-01-11" en (a) o "2026-12-15" en
  (b), periodo: "2027-01" en (a) o "2026-12" en (b), suscripcionExterna: "pre-2" }])` y después se corre la tarea `cobros`
  (`cobros(deps, ahora)` de `capabase_core/src/cobro/morosidad.ts`) con `ahora` = `2027-01-21T12:00:00.000Z` en (a) o
  `2026-12-25T12:00:00.000Z` en (b) · Entonces Contratar responde 200; `aplicar` devuelve 1; tras el pago la suscripción de
  A queda `estado: "activa"`, `planId: "profesional"`, `suscripcionExterna: "pre-2"`, `suscripcionExternaCancelada:
  "pre-1"`, sin la clave `cancelarAlFinal` y con `periodoFin` `"2027-02-11T12:00:00.000Z"` en (a) o
  `"2027-01-15T12:00:00.000Z"` en (b); tras la tarea sigue `estado: "activa"`, el espía `cerrarCancelacion` no se llamó y
  los avisos de A no tienen ningún `cuenta_suspendida`
  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C8 · el plan contratado tras la cancelación de la pasarela no hereda la cancelación»
- **C9** · Dado A en cinco casos: (a) «Cancelada» con «En mora»; (b) «Cancelada» con el reloj en
  `2027-01-11T12:00:00.000Z`; (c) «Cancelada» (reloj `2026-12-15T12:00:00.000Z`); (d) «Cancelada» sin
  `suscripcionExternaCancelada`; (e) «Cancelada» con `estado: "suspendida"`, `suspendidaPor: "cancelacion"` · Cuando la
  lectora pide Cuenta en cada uno · Entonces la respuesta es 200; en (a) y (b) el cuerpo trae `volverAContratar: true`; en
  (c), (d) y (e) el cuerpo no tiene la clave `volverAContratar`
  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C9 · la cuenta dice cuándo se puede volver a contratar»

*Confirmación de la regla de la tanda 1 (`issue.md:17` (d))*
- **C10** · Dado A con «Cancelada» · Cuando se aplica `app.cobro.aplicar("ensayo", [{ tipo: "pago_confirmado", orgId: A,
  idExterno: "cuota-20", monto: "58310", moneda: "CLP", fecha: "2026-12-15", periodo: "2026-12", suscripcionExterna: "pre-1"
  }])`, después la admin hace Reanudar, y después se corre la tarea `cobros` con `ahora = 2027-01-15T12:00:00.000Z` ·
  Entonces `aplicar` devuelve 1 y la suscripción de A queda `estado: "activa"`, `cancelarAlFinal: true`, `periodoFin:
  "2027-01-15T12:00:00.000Z"`, `suscripcionExterna: "pre-1"` y `suscripcionExternaCancelada: "pre-1"`; Reanudar responde
  409 con el cuerpo igual a `HASTA("15 de enero de 2027")` y `cancelarAlFinal` sigue `true`; tras la tarea A queda `estado:
  "suspendida"` con `suspendidaPor: "cancelacion"`, los avisos de A tienen exactamente 2 `cuenta_suspendida` cuyo cuerpo
  contiene «quedó suspendida (plan cancelado)» y los espías `reanudar` y `cerrarCancelacion` no se llamaron
  · **Pedido:** `issue.md:17` (d)
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C10 · la renovación de una suscripción cancelada sigue con cancelación y no se reanuda»
- **C11** · Dado A con «Cancelada» cambiada a `estado: "suspendida"`, `suspendidaPor: "cancelacion"` y sin `cancelarAlFinal`
  · Cuando se aplica el mismo `pago_confirmado` de C10 · Entonces `aplicar` devuelve 1; la suscripción de A queda `estado:
  "activa"`, sin la clave `suspendidaPor`, con `cancelarAlFinal: true`, `periodoFin: "2027-01-15T12:00:00.000Z"` y
  `suscripcionExternaCancelada: "pre-1"`; y los avisos de A tienen exactamente 2 `cuenta_reactivada`
  · **Pedido:** `issue.md:17` (d)
  · **Verifica:** `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C11 · un pago de la suscripción cancelada reactiva una suspendida y deja la cancelación puesta»
- **C12** · Dado el bloque construido · Cuando se corre desde la raíz `grep -rl "fue cancelada en el proveedor de cobro"
  capabase_core/src | wc -l` · Entonces imprime `1` (los dos textos del 409 viven en un solo archivo, S1)
  · **Verifica:** ese comando y su salida (grep: mide dónde vive el literal, no un comportamiento)

**Del cambio (pantalla Plan).** En `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`, con sus ayudantes
(`preparar`, `abrir`, `tarjetaDe`, `dialogo`, `controlada`, `cuenta()` con el plan Profesional como plan de la cuenta):
- **C13** · Dado `preparar({ cuenta: { estado: "pago_pendiente", volverAContratar: true } })` y `mock.subscribe` con una
  promesa controlada · Cuando la admin abre la pantalla, hace clic en «Elegir este plan» de la tarjeta «Profesional» y
  después en «Continuar al pago» · Entonces la tarjeta «Profesional» muestra el botón «Elegir este plan» (no «Tu plan»), la
  tarjeta «Inicial» muestra «Contactar», el diálogo dice «Contratar Profesional»; en vuelo el botón dice «Preparando el
  pago…» y está deshabilitado; `mock.subscribe` se llamó 1 vez con `"profesional"` y `mock.changePlan` no se llamó; al
  resolver con `{ tipo: "redirigir", url: "https://pago.ejemplo.cl/abc" }`, `window.location.assign` recibe esa URL
  · **Respuesta:** `issue.md` §Respuestas RF-23 · P1
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «#65 RF-23 · C13 · con la suscripción cancelada en el proveedor, elegir un plan contrata»
- **C14** · Dado dos casos: (a) `preparar({ cuenta: { estado: "pago_pendiente", volverAContratar: true } })` con
  `mock.subscribe` que rechaza `new ApiError(502, "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos
  minutos.")`; (b) `preparar({ cuenta: { estado: "pago_pendiente" } })` · Cuando la admin hace clic en «Elegir este plan»
  de la tarjeta «Empresa» y, en (a), en «Continuar al pago» · Entonces en (a) el diálogo muestra ese texto y el botón
  «Continuar al pago» vuelve a estar habilitado; en (b) el diálogo dice «Cambiar al plan Empresa» y `mock.subscribe` no se
  llamó
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «#65 RF-23 · C14 · error al volver a contratar y, sin la marca, en mora se sigue cambiando de plan»

*Suite*
- **C15** · Dado el bloque 8 construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck` y `pnpm --filter
  capausuario_nicho_juridico test` · Entonces los cinco terminan con código 0 (entre ellos siguen en verde, sin tocarse,
  «C13 · un cobro de la suscripción que la pasarela ya informó cancelada deja la cuenta activa hasta el nuevo fin» y «C14 ·
  el cierre no llama al proveedor si la suscripción pagada ya está cancelada» de `cobro-morosidad-cierre.test.ts`, «C6»–«C9»
  de `cobro-cambios.test.ts`, y «C11 · error al contratar», «C13 · cambiar de plan» y «C18 · reanudar el plan» de
  `configuracion-plan.test.tsx`)
  · **Verifica:** esos comandos y su código de salida

Comando del bloque (RF-23): `pnpm --filter @capabase/core exec vitest run test/cobro-cancelada-en-proveedor.test.ts
test/cobro-cambios.test.ts test/cobro-morosidad-cierre.test.ts test/integracion-cobro-seguro.test.ts` y `pnpm --filter
@capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx`.

**Regla D y mensajes:** el diálogo de contratar ya pone «Preparando el pago…» deshabilitado en vuelo y rehabilita con error
(C13, C14); «Reanudar plan» ya queda en «Reanudando…» y muestra el texto del 409 junto al botón («C18 · reanudar el plan»,
sin cambios). Los textos nuevos son solo los dos 409 de S1; el camino de error del proveedor al reanudar una suscripción no
cancelada (500 genérico) lo fija «C8 · si el proveedor falla, la suscripción queda igual» de `cobro-cambios.test.ts`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo escrituras a la base que ya existían (`planProximo`, intentos y el pago al contratar; la
  suscripción en `pagoConfirmado`). La única regla nueva de escritura es S6 (borrar `cancelarAlFinal` al pagarse el plan
  nuevo); si se escribe mal, una cuenta seguiría con la cancelación de la pasarela y la tarea cancelaría en la pasarela un
  plan que se paga (C8 lo fija), o se perdería la cancelación de la renovación de la pagada (C10 y el C13 viejo lo fijan).
  Contratar desde `pago_pendiente` crea una suscripción nueva en la pasarela (`iniciar`, irreversible fuera del repo): es lo
  que pide la respuesta. El 409 nuevo de `resume` evita un `PUT status authorized` sobre una suscripción cancelada. Pruebas
  con reloj fijo, datos inventados, correo y `fetch` simulados; nunca la base, el correo ni Mercado Pago reales. Nada se
  borra (RN-02).
- **Riesgo de cobro doble:** en `activa` con la pagada cancelada se sigue esperando hasta `periodoFin` (respuesta: «para no
  cobrar dos veces»); C7 (a) lo fija. Desde `periodoFin` hasta que la tarea diaria cierra la cuenta se deja contratar (S5).
- **Seguridad:** sin rutas nuevas; el rol se mira antes (C4); `volverAContratar` lo ve cualquier rol de la empresa como el
  resto de `GET account` (RF-11). Los textos del 409 son literales fijos, nunca un texto del proveedor.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**`
  (`factory.config.json` → `riesgo.reglas_proyecto`, líneas 182 y 188; skill `reglas-proyecto` §revisor-riesgo). Nada de
  `capabase_core/src/api/**`, `engine/**`, `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge.
- **Coordinación con RF-21 (mismo bloque 8):** las dos cambian `contratar.ts`: aquí solo la guarda de la línea 45; RF-21
  `DepsContratar`, las líneas 50-52 y `anularAnteriores` (su §4). Su C7 (`pago_pendiente` con la pagada cancelada contrata
  un plan manual) pasa por esta guarda: se construyen juntas en el bloque 8. Las pruebas van en archivos distintos.
- **Coordinación con INT-1:** `01-spec-INT-1.md` (versión anterior) cita la P1 de esta spec en su NO; al rehacerse, lo que
  esta spec ahora cubre (contratar desde `pago_pendiente`, `volverAContratar`) está en el SÍ de aquí.
- **S1** · Literales de los dos 409: `VOLVER` y `HASTA(fecha)` de §3. Fuente: `issue.md:17` («un texto que diga que hay
  que volver a contratar»), Respuesta RF-23 · P1 («el texto del 409 dice desde qué fecha se puede contratar»),
  `00-recepcion.md` Dudas 2 y skill `reglas-proyecto` §Mensajes. Reutilizan «proveedor de cobro» de `PROVEEDOR_CAIDO`
  (`cobro/morosidad.ts:50`) y «Vuelve a contratar un plan.» de `cobro/mercadopago.ts`; no nombran a Mercado Pago porque el
  núcleo sirve a cualquier pasarela (RF-18). Los dos viven en un archivo (C12).
- **S2** · «Cancelada en la pasarela» = `suscripcionExterna` presente e igual a `suscripcionExternaCancelada`, la condición
  de `cambios.ts:114` que dejó la tanda 1. Se mira en los datos, no en el proveedor elegido (así no hace falta llamarlo).
  Sin `suscripcionExterna` (pagada antes de la tanda 1) se sigue como hoy.
- **S3** · El 409 de `resume` vale en cualquier estado (C1, C2): el pedido no pone condición de estado. Lleva la fecha solo
  donde la respuesta dice que se espera (`activa` antes de `periodoFin`); en lo demás se puede contratar ya y dice
  `VOLVER`. «El texto del 409» de la respuesta se aplica a los dos 409 que el admin ve en `activa` (el de `resume` y el de
  `subscribe`), para que ninguno le diga «vuelve a contratar» mientras `subscribe` se lo niega: es la contradicción que
  planteaba la P1 anterior.
- **S4** · {fecha} = el día de `periodoFin` en America/Santiago con el formato largo del núcleo («10 de enero de 2027»,
  `formatDateLong(santiagoDay(...))` de `capabase_core/src/util/chile.ts`, el mismo de los avisos de mora).
- **S5** · «Espera hasta periodoFin» (respuesta) = se deja contratar en `activa` desde `ahora` ≥ `periodoFin`, aunque la
  tarea diaria aún no haya cerrado la cuenta (si no, el 409 diría una fecha ya pasada). En `pago_pendiente` se contrata de
  inmediato, con o sin `cancelarAlFinal`. `volverAContratar` en `GET account` sigue la misma regla (C9), así la pantalla
  ofrece contratar justo cuando el servidor lo deja.
- **S6** · Un `pago_confirmado` de un intento que reemplaza una pagada cancelada en la pasarela borra `cancelarAlFinal`: esa
  cancelación era de la suscripción vieja (RF-23: «Un pago confirmado reactiva la cuenta»). La rama de renovación de la
  pagada cancelada (`suscripciones.ts:187`, punto (d)) no cambia. Es técnico, no de producto: sin esto, contratar como pide
  la respuesta terminaría con el plan nuevo cancelado en la pasarela por la tarea `cobros`.
- **S7** · La pantalla Plan solo lee `volverAContratar`: no calcula fechas ni mira el proveedor (el servidor decide). En
  `activa` antes de `periodoFin` la pantalla queda como hoy (Cambiar plan responde «Tu plan tiene una cancelación
  pendiente…» y Reanudar el 409 `HASTA`).

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior la contestó `issue.md:30` (Respuesta RF-23 · P1, aplicada en C1, C5–C9 y C13).

## 8. Fuera de la Spec
- Los literales `VOLVER` y `HASTA(fecha)` (S1): la Spec no trae texto para estos casos; si se aceptan, una sesión aparte los
  agrega a la Spec (`docs/_md/`, RF-23 o RF-24).
- La regla de no reanudar una suscripción cancelada en la pasarela y la de volver a contratar desde `pago_pendiente` o
  desde `periodoFin` en `activa`: RF-23 dice solo «el admin debe volver a contratar»; salen del pedido (`issue.md:17` (b))
  y de la Respuesta RF-23 · P1 (`issue.md:30`). El campo `volverAContratar` de `GET account` tampoco está en RF-11.
