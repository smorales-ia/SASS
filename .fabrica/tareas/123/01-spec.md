# Spec · tarea 123 · Cobro: volver a contratar tras un pago manual no deja dos suscripciones

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #123

## 1. Objetivo
Cuando el admin de una empresa `suspendida (impago)` vuelve a contratar (`POST account/subscribe`), el núcleo anula la
suscripción guardada y viva en la pasarela que la cobra, aunque el último pago haya sido manual; si no se sabe cuál la
cobra o no es la elegida, no contrata y pide revisión. Así la empresa no queda con dos suscripciones cobrando.

## 2. Contexto (fuentes)
- Spec §1.6 · RF-21 (contratar por Mercado Pago crea una suscripción y responde `{ tipo: "redirigir", url }`), RF-20 (cobro
  manual: `{ tipo: "instrucciones", texto }` y aviso a los operadores), RF-18 (interfaz `ProveedorCobro` y batería de
  contrato `capabase_core/src/cobro/contrato.test-kit.ts`), RF-23 (`suspendida (impago)`; «el admin debe volver a
  contratar»). Sin ⚠ en el mapa para RF-18, RF-20, RF-21 ni RF-23.
- La regla de anular al volver a contratar no está en la Spec: sale de la respuesta RF-21 · P1 de #63
  (`.fabrica/tareas/63/01-spec-RF-21.md`, «desde `suspendida (impago)` también se anula la suscripción anterior») y de
  #65 RF-21 (se anula con la pasarela elegida aunque el plan vaya por `manual`); vive en `capabase_core/src/cobro/contratar.ts:96-122`.
- #92 (`.fabrica/tareas/92/01-spec.md`): S1 (suscripción viva = `suscripcionViva`) y S2 (su pasarela =
  `pasarelaDeSuscripcion`), ya en `capabase_core/src/plataforma/suscripciones.ts:54` y `:64`; su §7 P2 deja justo este caso
  («`anularAnteriores` mira `proveedor`») a un issue aparte, que es este.
- Issue #123 «Qué se pide» y «Criterios» C1–C5: el texto del 409 nuevo es literal del issue.
- RO-99 (`docs/brain/reglas/tests.md`): las pruebas comparan los campos que miden y limpian el espía tras preparar el caso.
- Skill `plataforma-datos`: solo `plataforma/suscripciones.ts` escribe la suscripción (aquí, por `marcarAnulado`,
  `anotarIntento` y `fijarPlanProximo`, que ya existen). Skill `reglas-proyecto` §Mensajes (ningún texto de la pasarela
  llega a la respuesta) y §Qué mira cada agente (cambio del núcleo con prueba en `capabase_core/test/`).
- Premisa medida (FA-48): `contratar.ts:106` exige `sus.proveedor === proveedorId` para anular la pagada, y `contratar.ts:75`
  solo llama a `anularAnteriores` si el proveedor elegido trae `anular`. Con `proveedor` = `manual` la pagada no se anula.

## 3. Alcance
**SÍ**
- Con la cuenta `suspendida (impago)` y una suscripción viva (S2) aún no anulada (S3), contratar la anula con la pasarela
  elegida cuando `pasarelaDeSuscripcion` es esa pasarela, aunque `proveedor` sea `manual`; la anulación va antes de
  `iniciar`, queda marcada como hoy (`marcarAnulado`) y, si falla, 502 con el texto de hoy y no se crea la nueva.
- En ese mismo caso, si `pasarelaDeSuscripcion` es `undefined` o distinta de la elegida (incluida la elegida `manual`, que no
  trae `anular`), contratar responde 409 «Tu suscripción anterior necesita una revisión antes de contratar. Escríbenos para
  completarla.» sin llamar a la pasarela, sin anular intentos, sin anotar intento, sin `planProximo` y sin aviso
  `operador_pago_manual`.
- Una suscripción que la pasarela ya informó cancelada (`canceladaEnPasarela`) o ya anulada (S3) no se vuelve a anular.
- Sin suscripción externa, contratar responde y escribe lo mismo que hoy.
- El resto de contratar no cambia: los intentos sin pagar se anulan con la regla de hoy (`contratar.ts:110-112`), y los
  400, 409 y 502 de hoy siguen con su texto y su orden.

**NO**
- Anular la suscripción pagada fuera de `suspendida (impago)` (`prueba`, `suspendida` por `fin_prueba` o `cancelacion`):
  la respuesta RF-21 · P1 de #63 solo nombra impago y `cobro-mercadopago.test.ts` › «#63 RF-21 · C13» (caso b) lo fija (S1).
- Un 409 por intentos sin pagar de otro proveedor (la baja sí lo hace, `cobro/baja.ts:30`): contratar los sigue ignorando (P2).
- Cambiar `suscripcionViva`, `pasarelaDeSuscripcion` ni nada de `capabase_core/src/plataforma/suscripciones.ts`: se importan.
- `cobro/cambios.ts`, `cobro/baja.ts`, `cobro/aplicar.ts`, los adaptadores (`mercadopago.ts`, `flow.ts`, `lemonsqueezy.ts`,
  `manual.ts`), `cobro/contrato.test-kit.ts`, `capabase_core/src/api/**` y el handler: no cambian.
- La pantalla del plan (`capa_estructura_sass/`): el 409 llega por el manejo de errores que ya tiene; no hay texto nuevo en
  la interfaz.
- Soltar o borrar `suscripcionExterna` después de anularla: los datos guardados quedan como hoy tras anular (S6).
- Lemon Squeezy (sin `anular`) como pasarela de la suscripción viva y elegida: sigue como hoy (P1).
- Los archivos de #93 a #96 y #108 (issue «Notas»), refactor vecino y dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/contratar.ts` | modificar | `anularAnteriores` elige la pagada por `suscripcionViva` y `pasarelaDeSuscripcion`; el 409 nuevo, exportado como constante, antes de toda llamada; comentario de cabecera al día |
| `capabase_core/test/cobro-contratar-viva.test.ts` | crear | C1–C5 con Mercado Pago simulado (`fetch` simulado, sin red) y datos inventados |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 123`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos de todos los casos: empresa «Empresa Prueba» con perfil de facturación completo y correo confirmado,
plan `inicial` y plan `profesional` con precio, admin con sesión, un operador activo, `CAPABASE_COBRO=mercadopago` con
`fetch` simulado (sin red) salvo donde se dice otra cosa, `CAPABASE_COBRO_INSTRUCCIONES` sin valor. «Cuenta de C1» = la
empresa contrató `inicial` (intento `pre-1` de `mercadopago`), se le aplicó el `pago_confirmado` de `mercadopago` con
`suscripcionExterna` `pre-1`, después el operador registró un pago manual (`POST plataforma/orgs/:id/payments`, queda
`proveedor` `manual` y `suscripcionExterna` `pre-1`) y luego quedó `suspendida` con `suspendidaPor` `impago` (fijada en la
prueba o por `entrarEnMora` y `suspenderPorImpago`). El registro de peticiones del `fetch` simulado y el espía de correos se
limpian después de preparar el caso (RO-99). La suscripción nueva de la pasarela simulada es `pre-2`.

- **C1** · Dada la cuenta de C1 y la pasarela simulada que informa `pre-1` `authorized` y acepta su `PUT` · Cuando el admin
  hace `POST account/subscribe { planId: "profesional" }` · Entonces responde 200 con `{ tipo: "redirigir", url }`; las
  peticiones al `fetch` simulado son, en este orden, `GET /preapproval/pre-1`, `PUT /preapproval/pre-1` con cuerpo
  `{ status: "canceled" }` y un solo `POST /preapproval`; el intento `pre-1` queda con `pagado: true` y `anulado: true`, el
  intento nuevo `pre-2` queda sin `anulado` y `planProximo` es `profesional` (de las suscripciones de la pasarela, solo
  `pre-2` queda sin cancelar)
  · **Verifica:** `capabase_core/test/cobro-contratar-viva.test.ts` › «C1 · desde impago tras un pago manual se anula la suscripción viva antes de crear la nueva»
- **C2** · Dada la cuenta de C1 y la pasarela simulada que responde 500 al `PUT /preapproval/pre-1` · Cuando el admin hace
  `POST account/subscribe { planId: "profesional" }` · Entonces responde 502 con cuerpo
  `{"error":"No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos."}` (la constante
  `PROVEEDOR_CAIDO` de `cobro/morosidad.ts`, importada en la prueba), el `fetch` simulado no recibe ningún `POST /preapproval`
  y la suscripción guardada es igual a la de antes; y Cuando después la pasarela acepta el `PUT` y el admin repite la misma
  llamada · Entonces responde 200 y el `fetch` simulado recibe `PUT /preapproval/pre-1` antes del `POST /preapproval`
  · **Verifica:** `capabase_core/test/cobro-contratar-viva.test.ts` › «C2 · si falla la anulación, 502 sin crear la nueva y el reintento la completa»
- **C3** · Dadas tres cuentas `suspendida (impago)`: (a) `suscripcionExterna` `pre-9`, `proveedor` `manual`, sin
  `proveedorSuscripcion` y sin intento con `pre-9`, más un intento sin pagar `pre-0` de `mercadopago` (pasarela desconocida);
  (b) `suscripcionExterna` `pre-8` con `proveedorSuscripcion` `flow` (pasarela distinta de la elegida); (c) con
  `CAPABASE_COBRO` sin valor (elegido `manual`), `suscripcionExterna` `pre-1`, `proveedorSuscripcion` `mercadopago` y
  `proveedor` `manual` (los datos de la cuenta de C1) · Cuando el admin hace `POST account/subscribe { planId: "profesional" }`
  en cada una · Entonces las tres responden 409 con cuerpo
  `{"error":"Tu suscripción anterior necesita una revisión antes de contratar. Escríbenos para completarla."}`, el `fetch`
  simulado no recibe ninguna petición, la suscripción guardada es igual a la de antes (sin intento nuevo, `pre-0` sin
  `anulado`, sin `planProximo`) y no hay aviso `operador_pago_manual`
  · **Verifica:** `capabase_core/test/cobro-contratar-viva.test.ts` › «C3 · pasarela desconocida o distinta de la elegida responde 409 sin efectos»
- **C4** · Dada una cuenta `suspendida (impago)` con `proveedor` `manual`, sin `suscripcionExterna` y sin intentos · Cuando el
  admin hace `POST account/subscribe { planId: "profesional" }` (a) con `CAPABASE_COBRO=mercadopago` y (b) con
  `CAPABASE_COBRO` sin valor · Entonces (a) responde 200 con `{ tipo: "redirigir", url }` y la única petición al `fetch`
  simulado es `POST /preapproval`; (b) responde 200 con `{ tipo: "instrucciones", texto: "Te contactaremos para coordinar el
  pago." }`, el `fetch` simulado no recibe ninguna petición y hay un aviso `operador_pago_manual`; en las dos `planProximo` es
  `profesional`
  · **Verifica:** `capabase_core/test/cobro-contratar-viva.test.ts` › «C4 · sin suscripción externa no hay anulaciones»
- **C5** · Dadas dos variantes de la cuenta de C1: (a) con `suscripcionExternaCancelada` `pre-1` (la pasarela ya la informó
  cancelada); (b) con el intento `pre-1` marcado `anulado: true` · Cuando el admin hace
  `POST account/subscribe { planId: "profesional" }` en cada una · Entonces las dos responden 200 con
  `{ tipo: "redirigir", url }` y la única petición al `fetch` simulado es `POST /preapproval` (ninguna a `/preapproval/pre-1`)
  · **Verifica:** `capabase_core/test/cobro-contratar-viva.test.ts` › «C5 · lo ya cancelado o anulado no se vuelve a anular»
- **C6** · Dadas la batería común de RF-18 y las pruebas de contratar de #63, #65 y #92 · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-manual.test.ts test/integracion-cobro-seguro.test.ts test/cobro-suscripcion-viva.test.ts test/cobro-contratar-viva.test.ts`
  · Entonces termina con código 0 (las cuatro pasarelas pasan la batería y los 400, 409 y 502 de hoy siguen iguales)
  · **Verifica:** el comando indicado (no lo corrió esta spec: el redactor no ejecuta comandos; lo corren el gate y el auditor)

## 6. Riesgos y supuestos
- **Riesgo de datos:** la suscripción se escribe solo por `plataforma/suscripciones.ts` (`marcarAnulado`, `anotarIntento`,
  `fijarPlanProximo`). En producción, contratar desde `suspendida (impago)` tras un pago manual hará ahora un `PUT` real a
  la pasarela que cancela la suscripción anterior: no se deshace desde aquí (es lo que pide el issue). El 409 nuevo deja sin
  contratar a una cuenta que hoy contrataba: se elige no cobrar dos veces. Hoy ningún plan de producción tiene precio (issue
  «Qué pasa»), así que no hay cuentas reales en ese caso. En las pruebas, `fetch` simulado y datos inventados.
- **Riesgo de seguridad:** ninguna ruta nueva; el 502 no lleva el texto de la pasarela (C2, skill `reglas-proyecto` §Mensajes).
- **Nivel esperado:** **alto** por `capabase_core/src/cobro/**` («cobro y notificaciones de pago de todos los SaaS»,
  `riesgo.reglas_proyecto` de `factory.config.json`). La recepción lo previó «bajo»: ese dato no calza con la config. Lo
  subiría igual tocar `capabase_core/src/plataforma/**` o `capabase_core/src/api/**`, que esta spec no pide.
- **S1 · Solo `suspendida (impago)`:** la pagada se anula solo en ese estado, como hoy (`contratar.ts:106`). Fuente: respuesta
  RF-21 · P1 de #63; la `suspendida (cancelacion)` conserva `suscripcionExterna` sin marcarla cancelada
  (`suscripciones.ts:392-405`) y anularla rompería «#63 RF-21 · C13» b. Issue «Lo demás de contratar sigue igual».
- **S2 · Viva y su pasarela:** viva = `suscripcionViva(sus)`; pasarela = `pasarelaDeSuscripcion(sus)` (`proveedorSuscripcion`;
  si falta, el proveedor del intento con esa suscripción; si falta, `proveedor` cuando no es `manual`; si no, desconocida).
  Fuente: #92 S1–S2, issue «Qué se pide» 1.
- **S3 · Ya anulada:** existe un intento con la pasarela de S2 y esa `suscripcionExterna` con `anulado: true` (regla de hoy,
  `contratar.ts:107-108`). Una ya anulada no se anula ni da el 409. Fuente: issue C5.
- **S4 · Dónde va el 409:** en el paso de anular, después de las comprobaciones de hoy (correo, plan, facturación, estado,
  miembros, empresa) y antes de cualquier llamada a la pasarela, también con el elegido `manual` (sin `anular`), que hoy salta
  ese paso (`contratar.ts:75`). Fuente: issue «contratar no crea nada» y C3.
- **S5 · Texto del 409:** literal del issue; va como constante exportada de `contratar.ts`, igual que
  `SUSPENDIDA_POR_OPERADOR` (`contratar.ts:38`).
- **S6 · Datos tras anular:** como hoy (`#63 RF-21 · C8`): la cuenta sigue `suspendida (impago)` con `suscripcionExterna`
  `pre-1` y el intento marcado; pasa a `pre-2` cuando se confirma su pago (`suscripciones.ts:237-246`). «Una sola suscripción
  viva» (issue C1) se mide en la pasarela simulada.
- **Premisa:** la rama se midió en la carpeta de trabajo, que ya trae `suscripcionViva`, `pasarelaDeSuscripcion` y
  `cobro/baja.ts` de #92; si al construir faltaran, el constructor trae `origin/dev` antes de las pruebas en rojo.

## 7. Preguntas abiertas
- P1 · Con Lemon Squeezy como pasarela de la suscripción viva y como elegida, el adaptador no trae `anular` y contratar desde
  impago sigue sin anular nada (S1–S2, como hoy). ¿Debe cancelarla con `cancelar`, como la baja (`cobro/baja.ts:39-41`)? ·
  **Bloquea:** no · **Se resuelve con:** respuesta de smorales-ia en un issue aparte (este pide no cambiar lo demás).
- P2 · La baja responde 409 si hay intentos sin pagar de otro proveedor (`cobro/baja.ts:30`); contratar los ignora (regla de
  hoy, `#63 RF-21 · C13` c). ¿Deben igualarse? · **Bloquea:** no · **Se resuelve con:** respuesta de smorales-ia en un issue aparte.

## 8. Fuera de la Spec
- Anular la suscripción anterior al volver a contratar: la Spec (§1.6 RF-21) no lo dice; sale de la respuesta RF-21 · P1 de
  #63 y de #65 RF-21, ya construidas.
- Las definiciones de suscripción viva y de su pasarela: de #92 (S1–S2), no de la Spec.
- El 409 «Tu suscripción anterior necesita una revisión antes de contratar. Escríbenos para completarla.»: literal del issue
  #123, no está en la Spec.
