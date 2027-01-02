# Spec · tarea 165 · Anular una suscripción en Mercado Pago manda un estado que la API no admite

Estado: LISTA

- **Interfaz:** APP (núcleo, `capabase_core/src/cobro/`; sin pantalla) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #165

## 1. Objetivo
Cada `PUT /preapproval/{id}` que termina una suscripción de Mercado Pago (anular al volver a contratar y cerrar la
cancelación al fin del período) pasa a mandar `status: "cancelled"`, con dos eles, leído de una sola clave de la tabla
`POR_CONFIRMAR_MP`. Hoy manda `"canceled"`, que la API no admite: la anulación falla y el cobro del admin de la empresa
sigue vivo. Las pruebas pasan a fallar si el valor vuelve a una sola ele.

## 2. Contexto (fuentes)
- **RF-21** (Spec §1.6, mapa línea 82): volver a contratar anula la suscripción anterior; «lo que se debe confirmar en el
  entorno de prueba … queda en una sola tabla del adaptador»; referencia del adaptador:
  `capa_estructura_sass/referencias/mercadopago-suscripciones.md`.
- **RF-24** (Spec §1.6, mapa línea 85): al llegar a `periodoFin` la tarea cierra la cancelación con un `PUT` de estado y la
  cuenta queda `suspendida (cancelacion)`. **Choque medido:** la Spec escribe ese valor `status: "canceled"` (una ele), igual
  que el apunte (`mercadopago-suscripciones.md:34`). Manda la documentación oficial: el propio apunte lo dice
  (`mercadopago-suscripciones.md:3-5`, «Si algo choca con la documentación oficial, manda la oficial»), y el issue cita la
  referencia oficial «Actualizar suscripción» (`PUT https://api.mercadopago.com/preapproval/{id}`,
  <https://www.mercadopago.cl/developers/es/reference/subscriptions/_preapproval_id/put>): valores admitidos de `status`
  `authorized`, `paused` y `cancelled`, y `cancelled` es irreversible (`issue.md:24-28`). La corrección del texto de la
  Spec queda en §7 · P1 (no es decisión de producto: la intención de RF-24, terminar la suscripción, no cambia).
- Sin ⚠ en el mapa para RF-21 ni RF-24. Sin ADR ni RO del cobro (`docs/brain/INDICE.md`, fila de cobro). RO-118 no aplica:
  ninguna prueba nueva muta con cookie.
- Skill `reglas-proyecto` §Estructura: el cambio vive en el núcleo (`@capabase/core`), no en un nicho; §Qué mira cada
  agente: el cambio del núcleo lleva prueba en `capabase_core/test/`.
- Premisa medida (FA-48) sobre `capabase_core/src/cobro/mercadopago.ts` en `dev`:
  - línea 73 `estadoSuscripcionCancelada: "cancelled"` (lo que se lee; ya está bien, `issue.md:59-60`);
  - línea 80 `estadoAnulacion: "canceled"` (lo usa `anular`, línea 293);
  - línea 300 `cerrarCancelacion: (sus) => cambiar(sus, { status: "canceled" })` (literal propio, no lee la tabla);
  - el comentario de la línea 79 **ya no dice** «por confirmar» (el issue dice «decía»); no cita ninguna fuente.
  - Las líneas 52 y 69 nombran `canceled` entre comillas invertidas, en comentarios: es el estado **de la cuota**
    (`status` de `/authorized_payments`), otro campo que sí se escribe con una ele (`mercadopago-suscripciones.md:58`,
    `docs/brain/puesta-en-marcha.md:91`).
  - Las pruebas afirman `"canceled"` en el cuerpo del `PUT` y el doble de `integracion-cobro-seguro.test.ts:138` traduce
    `canceled` a `cancelled`: por eso ninguna prueba ve el error (`issue.md:40-41`).

## 3. Alcance
**SÍ**
- Una sola clave de la tabla, `POR_CONFIRMAR_MP.estadoAnulacion`, con el valor `"cancelled"`; `anular` y
  `cerrarCancelacion` la leen (ninguno escribe el literal).
- El comentario JSDoc de `estadoAnulacion` cita la referencia oficial de Mercado Pago (la URL de §2) como fuente y no dice
  «por confirmar».
- En `capabase_core/src/cobro/mercadopago.ts` no queda ningún literal `"canceled"` ni `"cancelled"` fuera de la tabla
  `POR_CONFIRMAR_MP`.
- Las pruebas que afirman el cuerpo del `PUT` de anulación o de cierre pasan a `"cancelled"`, escrito como literal en la
  prueba (no leído de la tabla), para que fallen si el valor vuelve a una sola ele.
- Una prueba nueva para `anular` y otra para `cerrarCancelacion` que afirman el cuerpo exacto `{ status: "cancelled" }`,
  más el camino de error de `anular` cuando la API rechaza el `PUT`.
- El doble de Mercado Pago de `integracion-cobro-seguro.test.ts` deja de traducir el estado: guarda el `status` tal como
  llega y responde 400 a un `status` que no sea `authorized`, `paused` ni `cancelled` (hoy «los dobles de prueba aceptan
  cualquier texto», `issue.md:40-41`).

**NO**
- Cambiar la lógica de `anular`, `cambiar`, `cancelar`, `reanudar` ni `cerrarCancelacion` (cuándo llaman, a qué
  suscripción, el 409 sin suscripción pagada): solo cambia el valor que mandan (`issue.md:57`).
- Los literales `"paused"` y `"authorized"` de `cancelar` y `reanudar` (líneas 297-298): no los nombra el issue.
- Los valores de `estadoSuscripcionCancelada` y `estadosSuscripcionPagada`, ni las demás claves de la tabla
  (`issue.md:59-60`); el estado `canceled` de la cuota (comentarios de las líneas 52 y 69 y la prueba
  `cobro-mercadopago.test.ts:615`, `cuota: "canceled"`), que es otro campo y está bien.
- Otros proveedores de cobro: `lemonsqueezy.ts` (sus `"cancelled"` de las líneas 67 y 71 son de su propia tabla
  `POR_CONFIRMAR_LS` y de otra API), Flow, `manual` (`issue.md:57`).
- La Spec (`docs/_md/**`), el apunte `capa_estructura_sass/referencias/mercadopago-suscripciones.md:34` y los documentos
  de diseño (`capa_estructura_sass/01-diseno-construccion.md:342`, `capa_estructura_sass/03-requisitos-para-la-spec.md:85`)
  que también escriben `"canceled"`: el issue no los abre; quedan para `<responsable>` en §7 · P1.
- Nada de producción ni llamadas reales a Mercado Pago: todo con `fetch` simulado (`issue.md:57`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `estadoAnulacion: "cancelled"` con su comentario que cita la referencia oficial; `cerrarCancelacion` lee `POR_CONFIRMAR_MP.estadoAnulacion` (C1–C6) |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | asserts del cuerpo del `PUT` y de la tabla a `"cancelled"`; casos nuevos «#165 · C2», «#165 · C3», «#165 · C4» y «#165 · C7» |
| `capabase_core/test/cobro-cambios.test.ts` | modificar | asserts del `PUT` de cierre a `"cancelled"` (hoy líneas 454 y 585) |
| `capabase_core/test/cobro-baja-viva.test.ts` | modificar | assert del `PUT` a `"cancelled"` (hoy línea 172) |
| `capabase_core/test/cobro-contratar-viva.test.ts` | modificar | assert del `PUT` a `"cancelled"` (hoy línea 198) |
| `capabase_core/test/cobro-suscripcion-viva.test.ts` | modificar | assert del `PUT` a `"cancelled"` (hoy línea 325) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | assert de la secuencia de estados a `["paused", "authorized", "paused", "cancelled"]` (hoy línea 458) |
| `capabase_core/test/integracion-cobro-seguro.test.ts` | modificar | el doble guarda el `status` sin traducir y responde 400 a uno no admitido (hoy línea 138); asserts de las líneas 343 y 447 a `"cancelled"`; caso nuevo «#165 · C8» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 165`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/165/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `capabase_core/src/cobro/mercadopago.ts` de la rama · Cuando se corren
  `grep -c 'POR_CONFIRMAR_MP.estadoAnulacion' capabase_core/src/cobro/mercadopago.ts` y
  `grep -n 'status: "cancel' capabase_core/src/cobro/mercadopago.ts` · Entonces el primero imprime `2` (un uso en el `PUT` de
  `anular` y otro en la línea de `cerrarCancelacion:`) y el segundo no imprime nada (sale con código 1): ningún `PUT` de
  anulación escribe el literal.
  · **Verifica:** los dos comandos, desde la raíz del repo.
- **C2** · Dado el módulo `capabase_core/src/cobro/mercadopago.ts` · Cuando una prueba lee `POR_CONFIRMAR_MP.estadoAnulacion`
  · Entonces vale exactamente `"cancelled"` (la prueba lo compara con el literal `"cancelled"`, no con otra clave de la
  tabla).
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#165 · C2 · la tabla manda cancelled con dos eles»
- **C3** · Dado el adaptador con `fetch` simulado, donde `GET /preapproval/pre-A` responde `{ id: "pre-A", status: "pending",
  external_reference: "org_prueba" }` y `PUT /preapproval/pre-A` responde 200 · Cuando se llama `anular("pre-A")` · Entonces
  se hace exactamente un `PUT` a `/preapproval/pre-A` y su cuerpo (el `body` del `fetch` leído con `JSON.parse`) es igual a
  `{ status: "cancelled" }` escrito como literal en la prueba; si el adaptador mandara `"canceled"`, la prueba falla.
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#165 · C3 · anular manda status cancelled»
- **C4** · Dado el adaptador con `fetch` simulado y una `Suscripcion` de `org_prueba` con `suscripcionExterna: "pre-P"`, donde
  `PUT /preapproval/pre-P` responde 200 · Cuando se llama `cerrarCancelacion(sus)` · Entonces se hace exactamente un `PUT` a
  `/preapproval/pre-P` con cuerpo igual a `{ status: "cancelled" }` escrito como literal en la prueba; y con la misma
  `Suscripcion` sin `suscripcionExterna`, cuando `GET /preapproval/search?external_reference=org_prueba` devuelve
  `{ results: [{ id: "pre-P", status: "authorized" }] }`, el único `PUT` va a `/preapproval/pre-P` con el mismo cuerpo.
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#165 · C4 · cerrarCancelacion manda status cancelled»
- **C5** · Dado `capabase_core/src/cobro/mercadopago.ts` · Cuando se corre
  `grep -n -B6 'estadoAnulacion: "cancelled"' capabase_core/src/cobro/mercadopago.ts` · Entonces la salida incluye una línea
  de comentario con `mercadopago.cl/developers/es/reference/subscriptions/_preapproval_id/put` y ninguna línea de esa salida
  contiene «por confirmar» (sin distinguir mayúsculas).
  · **Verifica:** el comando, y sobre su salida `grep -c '_preapproval_id/put'` → `1` o más, y `grep -ci 'por confirmar'` → `0`.
- **C6** · Dado `capabase_core/src/cobro/` de la rama · Cuando se corren `grep -rn '"canceled"' capabase_core/src/cobro/` y
  `grep -nE '"cancell?ed"' capabase_core/src/cobro/mercadopago.ts` · Entonces el primero no imprime nada (código 1) y el
  segundo imprime exactamente 2 líneas, `estadoSuscripcionCancelada: "cancelled",` y `estadoAnulacion: "cancelled",`, las dos
  dentro del objeto `POR_CONFIRMAR_MP` (entre `export const POR_CONFIRMAR_MP = {` y su `} as const;`).
  · **Verifica:** los dos comandos, desde la raíz del repo.
- **C7** · Dado el adaptador con `fetch` simulado, donde `GET /preapproval/pre-A` responde `status: "pending"` y
  `PUT /preapproval/pre-A` responde 400 (lo que la API responde a un estado que no admite) · Cuando se llama `anular("pre-A")`
  · Entonces la promesa rechaza con un `Error` cuyo mensaje es exactamente «Mercado Pago respondió 400» y que no contiene el
  token ni el secreto de prueba (camino de error; el mensaje es el del núcleo, `llamar` de `mercadopago.ts`).
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#165 · C7 · anular rechazado por la API dice solo el status»
- **C8** · Dado el doble de Mercado Pago de `capabase_core/test/integracion-cobro-seguro.test.ts` con la suscripción `pre-1`
  en `pending` · Cuando recibe `PUT /preapproval/pre-1` con `{ status: "canceled" }` · Entonces responde 400 y `pre-1` sigue
  en `pending`; y con `{ status: "cancelled" }` responde 200 y `pre-1` queda en `cancelled`. El doble ya no traduce un valor
  en otro: `grep -n '"canceled" ?' capabase_core/test/integracion-cobro-seguro.test.ts` no imprime nada.
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «#165 · C8 · el doble rechaza un status que la API no admite», y el comando.
- **C9** · Dado `capabase_core/test/` de la rama · Cuando se corre `grep -rn '"canceled"' capabase_core/test/` · Entonces
  cada línea que imprime es una de estas dos: la de `cobro-mercadopago.test.ts` con `cuota: "canceled"` (el estado de la
  cuota, que no cambia) o una del caso «#165 · C8» de `integracion-cobro-seguro.test.ts` (el valor no admitido que se le
  manda al doble). Ninguna prueba afirma ya el cuerpo de un `PUT` de suscripción con una ele.
  · **Verifica:** el comando, desde la raíz del repo, contrastando cada línea con el archivo que nombra.
- **C10** · Dado la rama con el cambio · Cuando se corre `pnpm --filter @capabase/core test` · Entonces termina con código 0,
  incluidos los casos existentes de anular y de cierre de `cobro-mercadopago.test.ts` («#63 RF-21 · C4» a «C9»),
  `cobro-cambios.test.ts` («C16 · Mercado Pago: la tarea cancela la preaprobación»), `integracion-cobro.test.ts` («C4 ·
  cancelar, reanudar y el cierre al fin del período») e `integracion-cobro-seguro.test.ts` («C1 · contratar dos veces…»),
  ahora con `"cancelled"`.
  · **Verifica:** el comando y su código de salida (antes, `test -d node_modules || pnpm install --frozen-lockfile`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** el cambio no escribe en la base (no cambia qué se guarda en `suscripciones`). Toca el orquestador
  externo, Mercado Pago: un `PUT` con `cancelled` es **irreversible** en su API (`issue.md:27-28`), por eso la lógica de
  cuándo se anula no cambia (NO) y toda prueba usa `fetch` simulado, nunca la API real ni credenciales reales.
- **Riesgo de seguridad:** ninguno nuevo; el error sigue diciendo solo el status (C7).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/cobro/mercadopago.ts` por `riesgo.reglas_proyecto` de
  `factory.config.json` (patrón `capabase_core/src/cobro/**`, «cobro y notificaciones de pago de todos los SaaS»,
  `excepto_tests`). La recepción lo estimó bajo: no contó esa regla del proyecto. Las pruebas no suben el nivel; el tamaño
  queda muy bajo de `frenos.limite_lineas_riesgo` (400). Nunca auto-merge: lo revisa `<responsable>`.
- **Carril esperado:** `sin-ui` (código del núcleo, sin pantalla ni capa `app/api/**`).
- **S1** · El valor que admite la API es `cancelled`. Fuente: la referencia oficial citada en `issue.md:24-28`, el apunte del
  proyecto que da prioridad a la oficial (`mercadopago-suscripciones.md:3-5`) y el propio adaptador, que ya lee
  `cancelled` como estado de una suscripción cancelada (`mercadopago.ts:73`). La nube de la fábrica no llega a Mercado Pago:
  no se consultó la URL desde aquí.
- **S2** · Una sola clave (`estadoAnulacion`) para `anular` y `cerrarCancelacion`, en vez de una clave nueva para el cierre:
  los dos mandan el mismo `status` al mismo `PUT` (`mercadopago.ts:79`, «para anular una suscripción pendiente o autorizada
  (RF-21, RF-24)»). Es la opción de la duda de la recepción que cumple «una sola fuente» (`issue.md:45-46`).

## 7. Preguntas abiertas
- P1 · ¿Corriges tú el literal `status: "canceled"` de RF-24 en la Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md`,
  línea 85) y del apunte `capa_estructura_sass/referencias/mercadopago-suscripciones.md:34` (y, si quieres,
  `capa_estructura_sass/01-diseno-construccion.md:342` y `capa_estructura_sass/03-requisitos-para-la-spec.md:85`) a
  `"cancelled"`, para que la Spec no contradiga al código? · **Bloquea:** no · **Se resuelve con:** la referencia oficial
  citada en `issue.md:24-28`; la regla de prioridad del apunte (`mercadopago-suscripciones.md:3-5`). La Spec es riesgo alto
  y pide `pnpm spec:mapa`: va en un cambio aparte.

## 8. Fuera de la Spec
- Actualizar el comentario de `estadoSuscripcionCancelada` y `estadosSuscripcionPagada` («si acaso», `issue.md:59-60`): no
  cambia comportamiento ni lo pide un criterio; el constructor no lo toca salvo que quede en las mismas líneas del
  comentario de `estadoAnulacion`.
