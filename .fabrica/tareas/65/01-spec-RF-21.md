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
