# Spec · tarea 65 · RF-21 · Mercado Pago: contratar un plan manual también anula lo que quedó vivo en Mercado Pago (bloque 8)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #65
- **Tanda:** bloque 8 «cobro: detalles de la tanda 1» (RF-21, RF-23), no base. Esta spec cubre la parte de RF-21: los
  puntos (a) y (c) del pedido (`issue.md:17`). Los puntos (b) y (d) son de RF-23 (§3 NO). Se compone con
  `01-spec-RF-23.md` en el `01-spec.md` del bloque.

## 1. Objetivo
Hoy, si un admin tiene un enlace de pago de Mercado Pago sin pagar y después contrata un plan de cobro manual (plan sin
precio), ese enlace queda vivo: si alguien lo paga, se activa el plan del enlace. Con este cambio, contratar un plan
manual también anula en Mercado Pago lo que hoy se anula al contratar un plan con precio. Si la anulación falla, se
responde el mismo 502 de hoy y no se contrata nada.

## 2. Contexto (fuentes)
- Spec §1.6:
  - **RF-21** (mapa: def. línea 80, sin ⚠): adaptador `mercadopago`, `POST account/subscribe`, «una sola tabla del
    adaptador» para lo que se confirma en el entorno de prueba.
  - **RF-20** (línea 79): con proveedor manual, `subscribe` responde `{ tipo: "instrucciones", texto }` y avisa a los
    operadores.
  - **RF-18** (línea 77) y RN-07: un plan sin precio usa siempre `manual`.
  - Ninguna de las tres dice que contratar anule algo: eso viene del pedido (§8).
- Pedido (issue #65, cuerpo literal, `issue.md:17`, «Cobro (pendientes del PR #69, solo esto de RF-21 y RF-23)»):
  - (a) «al contratar un plan de cobro manual se anula también el intento de Mercado Pago sin pagar, para que su enlace
    no quede vivo»;
  - (c) «si falla anular un intento sin pagar, queda el 502 actual».
  - Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
- Lo que dejó la tanda 1 (#63, ya en `dev`):
  - `.fabrica/tareas/63/01-spec-RF-21.md` §7 P1: «¿se anula también ese intento?» si se contrata un plan `manual`. Hoy no
    se anula (S2, C14 c). El punto (a) contesta «sí».
  - `.fabrica/tareas/63/01-spec-RF-21.md` §7 P2: ¿el fallo al anular un intento sin pagar da el mismo 502? El punto (c)
    contesta «sí»: queda como S1 de #63 lo dejó (C11 de #63).
  - Respuesta RF-21 · P1 de #63 (`.fabrica/tareas/63/issue.md:44`): «Al volver a contratar desde `suspendida (impago)`
    también se anula la suscripción anterior pagada, antes de crear la nueva. Si esa anulación falla, no se crea la nueva:
    502 con el mensaje de proveedor que ya existe». Esta spec la aplica también al plan manual (S1).
- Otras fuentes: RO-99 (`docs/brain/reglas/tests.md`: la prueba vieja que cambia se lista); RO-86 (datos inventados);
  ADR-002 (el cambio va al núcleo); `factory.config.json` → `riesgo.reglas_proyecto` (`cobro/**` y `engine/**` alto).
- Skills de proyecto:
  - `reglas-proyecto`: las pruebas del núcleo van en `capabase_core/test/`. Eso **gana** sobre las pruebas co-ubicadas
    de `spec-factory` (se reporta). Los mensajes son literales del núcleo: el 502 usa `PROVEEDOR_CAIDO`.
  - `stack-app` §Sentry: un error de Mercado Pago dice solo el status, nunca el token.
- Código medido el 23-12-2026 (FA-48). La premisa de (a) es cierta; la de (c) ya está construida:
  - `capabase_core/src/cobro/contratar.ts:50-52`: `proveedor = deps.proveedorPara(plan)` y `anular =
    proveedor.anular?.bind(proveedor)`. Con un plan sin precio el proveedor es `manual`
    (`cobro/proveedor.ts:88-90`), que no tiene `anular` (`cobro/manual.ts:14-23`): no se anula nada.
  - `contratar.ts:78-98` `anularAnteriores`: elige los intentos sin pagar del proveedor y, en `suspendida (impago)`, la
    pagada; marca cada uno con `marcarAnulado` y, si uno falla, `console.error` y `HttpError(502, PROVEEDOR_CAIDO)`
    (`:93-94`). Va antes de `iniciar` (`:53`), de `fijarPlanProximo` (`:59`) y del aviso `operador_pago_manual` (`:63`).
  - `DepsContratar` (`contratar.ts:28-33`) solo recibe `proveedorPara`. El motor lo arma en
    `capabase_core/src/engine/capabase.ts:762`; el proveedor elegido está en `this.cobro.proveedor` (`:266-269`).
  - `PROVEEDOR_CAIDO` = «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.»
    (`cobro/morosidad.ts:44`; la prueba lo fija como `CAIDO`, `cobro-mercadopago.test.ts:273`).
  - Pruebas que fijan lo de hoy:
    - `capabase_core/test/cobro-mercadopago.test.ts:969` «#63 RF-21 · C14 · sin anular ni anotar si una comprobación
      falla o el plan va a mano», caso (c): plan `empresa` con el intento `pre-A` vivo, espera que `fetch` no se llame.
      **Cambia** (C7, RO-99).
    - `:367` «C5 · un plan sin precio no va a Mercado Pago» (sin intentos) y `integracion-cobro.test.ts:687` «C9» (sin
      intentos): siguen iguales, porque sin nada que anular no hay llamadas.
    - `:895` «#63 RF-21 · C10» y `:922` «#63 RF-21 · C11» (el 502 al fallar con plan con precio): siguen iguales.
  - Ayudantes de prueba que ya existen en `cobro-mercadopago.test.ts:211-276`: `mundo`, `fijarSub`, `intento`, `simular`,
    `preEn`, `putOk`, `postNuevo`, `urlPre`, `hechas`, `POST_PRE`, `subscribe`, `subDe`, `silenciar`, `CAIDO`, `IMPAGO`,
    `TOKEN`.
- Specs hermanas:
  - `01-spec-RF-23.md` de esta tanda (mismo bloque 8): aún no está escrita (`tanda.md`, fila RF-23 «falta»). Los puntos
    (b) y (d) de `issue.md:17` son de RF-23 (§3 NO, §6).
  - Grep `→ #65` en `.fabrica/tareas/`: nada que otras specs dejen a esta.

## 3. Alcance
**SÍ**
- **Anular con la pasarela elegida, no con el proveedor del plan.** En `POST account/subscribe`, el paso que hoy anula
  (`anularAnteriores`) usa el proveedor de cobro elegido (`app.cobro.proveedor`) si este tiene `anular`, aunque el plan
  pedido se cobre con `manual`. Así, con Mercado Pago elegido y un plan sin precio, se anulan:
  - cada intento sin pagar de Mercado Pago, con la misma regla de hoy (`proveedor` igual al de la pasarela, sin
    `anulado`, sin `pagado`, y que no es `Suscripcion.suscripcionExterna`) · **Pedido:** `issue.md:17` (a);
  - con la cuenta `suspendida (impago)`, la suscripción pagada de Mercado Pago, con la misma regla de hoy (S1).
- El orden de hoy no cambia: después de todas las comprobaciones (rol, correo, plan, datos de facturación, 409 «plan ya
  contratado», miembros) y antes de `iniciar`, `fijarPlanProximo` y el aviso `operador_pago_manual`.
- Cada anulación cumplida queda con `anulado: true`, como hoy. Con plan manual no se anota un intento nuevo (`manual` no
  da `idExterno`, como hoy).
- **Si una anulación falla** (con plan manual o con precio): 502 `{"error": PROVEEDOR_CAIDO}`, `console.error` sin el
  token, y no se contrata: sin `iniciar`, sin cambio de `planProximo`, sin aviso a los operadores. Es el 502 de hoy.
  · **Pedido:** `issue.md:17` (c)
- Con un proveedor elegido sin `anular` (`manual`), no se anula nada, como hoy (S2).
- La prueba vieja «#63 RF-21 · C14» deja su caso (c) y su título deja de decir «o el plan va a mano» (RO-99).

**NO**
- (b) `POST account/resume` sobre una suscripción que Mercado Pago ya informó cancelada (409 sin llamar al proveedor) y
  (d) confirmar que el pago de una suscripción ya cancelada deja `cancelarAlFinal` (→ #65 RF-23 · Spec §1.6 RF-23 ·
  `issue.md:17` (b) y (d); `01-spec-RF-23.md` de esta tanda aún sin escribir, ver §6).
- Cambiar qué se anula con un plan con precio, el adaptador de Mercado Pago (`cobro/mercadopago.ts`), `anular`,
  `POR_CONFIRMAR_MP`, `PROVEEDOR_CAIDO`, `cobro/morosidad.ts`, `cobro/manual.ts`, `cobro/proveedor.ts`,
  `cobro/aplicar.ts`, `cobro/cambios.ts`, `plataforma/suscripciones.ts`, `api/handler.ts`, `api/rutas.ts` o el SDK.
- Anular intentos de un proveedor distinto del elegido (por ejemplo, intentos de Mercado Pago cuando
  `CAPABASE_COBRO` ya no es `mercadopago`): no hay adaptador con qué anularlos (S2).
- Cambiar la respuesta de `subscribe` (sigue siendo la de `iniciar`), el texto de las instrucciones, el aviso
  `operador_pago_manual`, pantallas o textos.
- Dependencias nuevas, una colección nueva o un candado contra dos `subscribe` simultáneos.
- Las demás RF de la tanda (RF-58 a RF-66, bloques 1 a 7).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/contratar.ts` | modificar | `DepsContratar` recibe el proveedor elegido; `anularAnteriores` anula con él aunque el plan vaya por `manual`; comentario de cabecera al día |
| `capabase_core/src/engine/capabase.ts` | modificar | solo la llamada de `subscribe` (línea 762): pasa `this.cobro.proveedor` a `contratar` |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | describe nuevo «#65 RF-21 · …» con C1–C6; la prueba vieja «#63 RF-21 · C14» sin su caso (c) (C7) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`), no co-ubicadas: gana la skill y se
reporta. `engine/capabase.ts` también lo cambian RF-58 y RF-61 (bloque 1): aquí solo la línea de `subscribe`.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Con los ayudantes de `capabase_core/test/cobro-mercadopago.test.ts` (líneas 211-276) y valores
inventados (RO-86):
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

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C3 · plan manual anula solo lo sin pagar de la pasarela elegida»
- **C4** · Dado el Motor MP con A en `suspendida` con `IMPAGO` (`suspendidaPor: "impago"`, `proveedor: "mercadopago"`,
  `suscripcionExterna: "pre-P"`) y sin `intentos`, con «pre-P autorizada» y «PUT pre-P ok» · Cuando Ana hace
  `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - responde 200 con `tipo: "instrucciones"`;
  - las llamadas a `fetch` son exactamente, en este orden, `GET MP/preapproval/pre-P` y `PUT MP/preapproval/pre-P` con
    `{ "status": "canceled" }`;
  - la suscripción sigue `suspendida`, con `suspendidaPor: "impago"`, `suscripcionExterna: "pre-P"` y
    `planProximo: "empresa"`, y `(intentos ?? [])` es `[]`.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C4 · desde impago, un plan manual anula también la pagada»
- **C5** · Dado el Motor MP con A en `prueba`, el intento `pre-A` de `inicial`, «pre-A pendiente» y `silenciar()`
  activo, en dos casos: `PUT MP/preapproval/pre-A` responde 500, y ese `PUT` rechaza con
  `new DOMException("corte", "TimeoutError")`. Hay una copia (`structuredClone`) de la suscripción de A tomada antes ·
  Cuando Ana hace `POST /api/account/subscribe { "planId": "empresa" }` · Entonces, en los dos casos:
  - responde 502 con cuerpo igual (`toEqual`) a
    `{ "error": "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos." }`;
  - la suscripción de A es igual (`toEqual`) a la copia (sin `planProximo` nuevo, `pre-A` sin `anulado`);
  - `console.error` se llamó y ninguno de sus argumentos contiene `token-falso-de-prueba`.

  · **Pedido:** `issue.md:17` (c)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C5 · si falla anular con plan manual, 502 y no se contrata»
- **C6** · Dado `mundo({ env: { CAPABASE_COBRO: undefined } })` (cobro manual elegido) con A en `prueba` y el intento
  `pre-A` de `inicial` sin anular, y `simular({})` · Cuando Ana hace `POST /api/account/subscribe`, una vez con
  `{ "planId": "empresa" }` y otra (en un mundo nuevo igual) con `{ "planId": "profesional" }` · Entonces en los dos:
  - responde 200 con `tipo: "instrucciones"`;
  - `fetch` no recibió ninguna llamada;
  - `intentos` es igual (`toEqual`) a `[intento("pre-A", "inicial")]`.

  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C6 · sin pasarela elegida no se anula nada»
- **C7** · Dado el bloque construido · Cuando se corren desde la raíz:
  - `grep -c "o el plan va a mano" capabase_core/test/cobro-mercadopago.test.ts`;
  - `grep -c '#63 RF-21 · C14 · sin anular ni anotar si una comprobación falla' capabase_core/test/cobro-mercadopago.test.ts`;
  - `grep -c '#63 RF-21 · C1[01] ·' capabase_core/test/cobro-mercadopago.test.ts`;
  - `grep -c '#65 RF-21 · C[1-6] ·' capabase_core/test/cobro-mercadopago.test.ts`;
  - `git diff origin/dev...HEAD -- capabase_core/test/cobro-mercadopago.test.ts ':(exclude).fabrica' | grep -cE '^-.*(CAIDO|#63 RF-21 · C1[01] ·|C5 · un plan sin precio)'`.

  Entonces imprimen, en orden, `0` (hoy `1`), `1`, `2`, `6` (hoy `0`) y `0`: la prueba vieja C14 pierde su caso (c) con
  plan `empresa` y conserva (a) y (b); las de #63 C10 y C11 (el 502 de hoy, punto (c)) y «C5 · un plan sin precio no va a
  Mercado Pago» no pierden líneas (RO-99).
  · **Pedido:** `issue.md:17` (c)
  · **Verifica:** esos cinco comandos y su salida (grep, porque mide qué pruebas viejas cambian, no un comportamiento)
- **C8** · Dado el bloque construido, en la nube, después de `test -d node_modules || pnpm install --frozen-lockfile`
  (FA-138) · Cuando se corren desde la raíz:
  - `pnpm --filter @capabase/core exec vitest run cobro-mercadopago integracion-cobro cobro-manual cobro-contrato`;
  - `pnpm --filter @capabase/core test`;
  - `pnpm --filter @capabase/core typecheck`;
  - `pnpm --filter capausuario_nicho_juridico test`;
  - `grep -rl "No pudimos consultar al proveedor de cobro" capabase_core/src`.

  Entonces los cuatro `pnpm` salen con código 0, y el `grep` imprime solo `capabase_core/src/cobro/morosidad.ts` (el
  texto del 502 no se copia).
  · **Verifica:** esos cinco comandos y su salida (no es vitest porque mide la suite entera y el código)

Camino de error: C5 (502 con el mensaje literal del núcleo, `morosidad.ts:44`). Regla D y textos de pantalla no
aplican: el cambio es solo del núcleo y la respuesta de `subscribe` no cambia de forma.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible, fuera del repo):** con `fetch` real, contratar un plan manual ahora hace
  `PUT /preapproval/{id}` `{ status: "canceled" }` en Mercado Pago, que no se deshace. Desde `suspendida (impago)` cancela
  la suscripción pagada (S1): si la empresa no llega a pagar el plan manual, queda sin suscripción viva en Mercado Pago y
  sigue suspendida hasta que un operador registre el pago (RF-16, RF-20). Las pruebas simulan `fetch` siempre; la prueba
  real la hace `smorales-ia` con credenciales de prueba.
- **Riesgo de datos (base):** solo la marca `anulado: true` en `intentos` de `suscripciones`, como hoy. Sin colecciones
  nuevas ni migración.
- **Riesgo de cuenta trabada:** si Mercado Pago no deja anular, cada `subscribe` responde 502, ahora también con el plan
  manual; lo destraba el operador (`POST plataforma/orgs/:id/sync` o un pago manual), como en #63.
- **Seguridad:** sin rutas nuevas; la anulación sigue después de `requireRole(s, "admin")` (`capabase.ts:761`) y de las
  comprobaciones; ningún secreto en errores ni logs (C5).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/contratar.ts` (`cobro/**`) y
  `capabase_core/src/engine/capabase.ts` (`engine/**`) (`factory.config.json` → `riesgo.reglas_proyecto`; skill
  `reglas-proyecto` §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **Coordinación con RF-23 (mismo bloque 8):** `01-spec-RF-23.md` aún no está escrita. Esta spec deja a RF-23 los puntos
  (b) y (d) de `issue.md:17`, porque tratan de una suscripción que Mercado Pago ya canceló y de «volver a contratar»
  (Spec RF-23). Si la spec de RF-23 no los toma en su SÍ, el director lo ve al componer el bloque: es un «alcance sin
  dueño» y va a `smorales-ia`. Las dos specs pueden tocar `cobro-mercadopago.test.ts`: describes distintos.
- **Coordinación con el bloque 1:** RF-58 y RF-61 cambian `engine/capabase.ts`; aquí solo la línea 762.
- **S1** · Con un plan manual, desde `suspendida (impago)` también se anula la suscripción pagada de Mercado Pago (C4).
  Es la misma regla que hoy vale con un plan con precio; la Respuesta RF-21 · P1 de #63 (`.fabrica/tareas/63/issue.md:44`)
  no la limita al plan con precio («al volver a contratar desde `suspendida (impago)`»). Si no se anulara, Mercado Pago
  seguiría intentando cobrar una suscripción que la empresa reemplazó. Ver P1.
- **S2** · Se anula con el proveedor **elegido** (`CAPABASE_COBRO`), y solo sus intentos. Si ya no es Mercado Pago, los
  intentos viejos de Mercado Pago no se anulan: no hay adaptador con sus credenciales (C6). Fuente: `cobro/proveedor.ts:75-85`
  y `engine/capabase.ts:266-269`.
- **S3** · El 502 del punto (c) es el de hoy y vale igual para el plan manual (C5): mismo paso, mismo mensaje. Fuente:
  `issue.md:17` (c) y `contratar.ts:93-94`.

## 7. Preguntas abiertas
- P1 · Al contratar un plan manual desde `suspendida (impago)`, ¿se anula también la suscripción pagada de Mercado Pago,
  o solo los intentos sin pagar que nombra el punto (a)? · **Bloquea:** no (S1: se anula, como con un plan con precio;
  C4) · **Se resuelve con:** respuesta de `smorales-ia` en el issue. Si es «solo los sin pagar», C4 cambia y
  `anularAnteriores` necesita saber si el plan va por `manual`.

## 8. Fuera de la Spec
- Que `POST account/subscribe` anule en Mercado Pago intentos o la suscripción pagada, también con un plan manual: la
  Spec (RF-18, RF-20, RF-21) no lo dice. Sale del pedido (`issue.md:17` (a) y (c)) y de la Respuesta RF-21 · P1 de #63.
  Si se quiere en la Spec, va a RF-21 por un PR a la Spec; esta tanda no toca `docs/_md/`.
