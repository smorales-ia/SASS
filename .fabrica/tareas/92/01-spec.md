# Spec · tarea 92 · Cobro: una sola suscripción viva por empresa y corte cierto al cancelar

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #92 (reescrita el 29-dic-2026 con el
  «Agregado» del issue: la baja de la cuenta)

## 1. Objetivo
Cerrar los caminos por los que una empresa puede quedar con un cobro automático que nadie controla: una cuenta suspendida
por el operador ya no puede contratar; cambiar, cancelar, reanudar, cerrar la cancelación y **dar de baja la cuenta** avisan
a la pasarela de la suscripción guardada aunque el último pago haya sido manual; y una cuenta pagada por la pasarela que
lleva más de 12 días con el período vencido y sin pago pasa a mora. El operador ve en la consola, antes de confirmar, si la
cuenta tiene un cobro automático activo. Afecta al admin de la empresa (`account/*` y la baja), a la tarea diaria `cobros`
y a la consola del operador.

## 2. Contexto (fuentes)
- Spec §1.6 · RF-21 (contratar por la pasarela; `sincronizar` con `GET /preapproval/search`), RF-23 (morosidad: `pago_pendiente`
  con `morosaDesde`, aviso a los admins del día 0, la tarea `cobros` sincroniza cada suscripción activa), RF-24 (cambiar,
  cancelar y reanudar por la pasarela: `PUT /preapproval/{id}` con `transaction_amount`, `status: "paused"`, `"authorized"` y
  `"canceled"` al cerrar), RF-20 (cobro manual), RF-18 (interfaz `ProveedorCobro` y batería de contrato).
- Spec §1.5 · RF-15 (`GET plataforma/orgs/:id` con la suscripción) y RF-16 (acciones `suspend` y `payments` con motivo).
- Spec §1.1 · RN-06 (textos fijos en español) y RN-09 (cobro manual sin pasarela). Spec §1.7 · RF-30 (tabla de avisos; el aviso
  nuevo a los operadores no está en ella: ver §8).
- Spec §1.5 · RF-13: la cuenta suspendida conserva la pantalla del plan (el 409 nuevo no la oculta; ver S3).
- ADR-034 (cobro con Mercado Pago y manual, Flow y Lemon Squeezy preparados). ADR-002 (el cambio va al núcleo).
- RO-99 (`docs/brain/reglas/tests.md`): las pruebas que cuentan los eventos de aviso o fijan lo viejo están en §4.
- Skill `plataforma-datos` (solo `plataforma/suscripciones.ts` cambia estados; una marca nueva dice qué la escribe y qué la
  borra); skill `reglas-proyecto` (§Mensajes, §Regla D, riesgo alto); skill `stack-app` (375 px).
- Issue #92 «Qué se pide» y «Criterios» C1–C7: los textos literales salen de ahí. Issue #92 «Agregado el 29-dic-2026»
  (criterios del issue C8–C10): la baja de la cuenta (`cancelarCobroEnBaja`, `capabase_core/src/cobro/baja.ts`, entró a `dev`
  con #90) elige la pasarela con la misma regla compartida; el 409 de la baja es literal del issue.
- Sin ⚠ en el mapa para RF-20, RF-21, RF-23 y RF-24.

## 3. Alcance
**SÍ**
- `POST account/subscribe` con la cuenta `suspendida (operador)`: 409 «Tu cuenta está suspendida. Escríbenos para
  reactivarla.» con cualquier proveedor elegido, sin anular, sin `iniciar`, sin anotar intento, sin `planProximo` y sin aviso.
- Una sola regla del núcleo dice si la cuenta tiene **suscripción viva** (S1) y **cuál es su pasarela** (S2); la usan
  `cobro/cambios.ts`, `cobro/baja.ts` y `plataforma/consola.ts`.
- `change-plan`, `cancel`, `resume` y el cierre de la cancelación vencida llaman a la pasarela de la suscripción viva aunque el
  último pago haya sido manual (`proveedor` = `manual`); con suscripción viva, un plan sin precio da el 409 de plan a convenir.
  Una cuenta sin suscripción viva sigue igual que hoy (`GET account` y su `sinReanudar` siguen esa misma regla).
- La baja de la cuenta (`cancelarCobroEnBaja`): con suscripción viva cancela esa suscripción en su pasarela antes de borrar
  nada, aunque el último pago haya sido manual; si la pasarela falla, 502 con el texto de hoy; si no se sabe su pasarela o no
  es la elegida, 409 con el texto de hoy; sin suscripción externa, igual que hoy.
- Registrar un pago manual (`POST plataforma/orgs/:id/payments`) a una cuenta con suscripción viva la conserva.
- Suspender desde la consola no llama a la pasarela ni cambia la suscripción guardada.
- Tarea `cobros`: una cuenta `activa` con cobro por pasarela (S4), sin `cancelarAlFinal` y con `periodoFin` vencido hace más
  de `DIAS_ESPERA_PASARELA` = 12 días se sincroniza primero; si después sigue igual, entra en mora (RF-23: `pago_pendiente`,
  `morosaDesde`, `pago_fallido` del día 0 a los admins) y avisa a los operadores con el evento nuevo `operador_cobro_vencido`.
- `GET plataforma/orgs/:id` entrega `cobroAutomatico` (S8) y la consola muestra el aviso de suspender y el de registrar pago
  solo cuando es `true`.

**NO**
- La ruta `account/subscribe`, la ruta de la baja, el handler, `rutas.ts` ni ningún archivo de `capabase_core/src/api/**`: los
  409 salen de `cobro/contratar.ts` y de `cobro/baja.ts` como los demás.
- Las demás suspensiones (`impago`, `fin_prueba`, `cancelacion`) siguen contratando como hoy.
- `anularAnteriores` con una suscripción viva pagada a mano después (ver P2): no lo pide el issue.
- Lo demás de la baja (qué borra, en qué orden, su diálogo y sus textos): solo cambia cómo elige la pasarela.
- Los adaptadores (`mercadopago.ts`, `flow.ts`, `lemonsqueezy.ts`, `manual.ts`), `cobro/aplicar.ts` y `cobro/contrato.test-kit.ts`:
  no cambian; la batería sigue igual.
- Detener o pausar la pasarela al suspender o al registrar un pago manual: la consola solo avisa.
- La regla del período manual vencido (`manualVencido`, RN-09) y los avisos de los días 3 y 7 de la tarea `morosidad`.
- La fila del aviso nuevo en la tabla de RF-30 de la Spec (`docs/_md/`): ver §8.
- Otros textos de los diálogos de la consola, el término «procesador de pagos» de los diálogos existentes, refactor de
  `detalle-empresa.tsx` o de `dialogo-accion.tsx`.
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/contratar.ts` | modificar | 409 de la cuenta `suspendida (operador)` antes de anular e `iniciar` (C1, C2) |
| `capabase_core/src/cobro/cambios.ts` | modificar | `proveedorDe` por la suscripción viva y su pasarela; plan a convenir con suscripción viva (C5–C11) |
| `capabase_core/src/cobro/baja.ts` | modificar | `cancelarCobroEnBaja` con la misma regla de suscripción viva y su pasarela (C22–C26). Existe en `dev` desde #90; esta rama aún no lo trae (§6) |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | la regla única de suscripción viva y de su pasarela; si hace falta, la marca que la recuerda tras un pago manual (S2) |
| `capabase_core/src/types.ts` | modificar | `DetalleEmpresa.cobroAutomatico`; la marca de `Suscripcion` si se agrega, con qué la escribe y qué la borra |
| `capabase_core/src/cobro/morosidad.ts` | modificar | `DIAS_ESPERA_PASARELA` y la mora de la cuenta por pasarela vencida en la tarea `cobros` (C12–C16) |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `operador_cobro_vencido` (C17) |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada de `operador_cobro_vencido` (C17) |
| `capabase_core/src/plataforma/consola.ts` | modificar | `cobroAutomatico` en el detalle (C18) |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | modificar | los dos avisos en los diálogos de suspender y registrar pago (C19–C21) |
| `capabase_core/test/cobro-suscripcion-viva.test.ts` | crear | C1–C18 con pasarelas simuladas, sin red |
| `capabase_core/test/cobro-baja-viva.test.ts` | crear | C22–C26 con pasarelas simuladas, sin red |
| `capa_estructura_sass/src/plataforma/cobro-automatico.test.tsx` | crear | C19 y C20 |
| `capabase_core/test/cobro-manual.test.ts` | modificar | su C11 fija que `suspendida (operador)` contrata: pasa a esperar el 409 (RO-99, se invierte) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | la lista de eventos, destinatarios y canales suma `operador_cobro_vencido` (RO-99) |
| `capabase_core/test/avisos-textos.test.ts` | modificar | la lista de eventos suma `operador_cobro_vencido` (RO-99) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | el conteo fijo de eventos (RO-99) |
| `capabase_core/test/integracion-cierre5.test.ts` | modificar | el conteo fijo de eventos (RO-99) |
| `capabase_core/test/cobro-morosidad.test.ts` | modificar | solo si un caso fija que una cuenta por pasarela vencida hace más de 12 días sigue `activa` (RO-99) |
| `capabase_core/test/cobro-morosidad-cierre.test.ts` | modificar | ídem |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | ídem |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 92`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos de todos los casos: empresa «Empresa Prueba» con perfil de facturación completo y correo confirmado,
plan `inicial` con precio, plan `empresa` con precio y plan `a-convenir` sin precio, admin con sesión, un operador activo,
Mercado Pago con `fetch` simulado (sin red) salvo donde se dice otro proveedor. «Cuenta pagada por Mercado Pago» = cuenta a
la que se le aplicó un `pago_confirmado` de `mercadopago` con `suscripcionExterna` `pre-1` (queda `activa`, `proveedor`
`mercadopago`). El registro de peticiones del `fetch` simulado se limpia después de preparar el caso.

- **C1** · Dado `CAPABASE_COBRO=mercadopago` y la cuenta `suspendida` con `suspendidaPor` `operador` y un intento sin pagar
  `pre-0` · Cuando el admin hace `POST account/subscribe { planId: "inicial" }` · Entonces responde 409 con el cuerpo
  `{"error":"Tu cuenta está suspendida. Escríbenos para reactivarla."}`, el `fetch` simulado no recibe ninguna petición, la
  suscripción guardada es igual a la de antes (sin intento nuevo, `pre-0` sin `anulado`, sin `planProximo`) y no hay aviso
  `operador_pago_manual`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C1 · suspendida por el operador no contrata con Mercado Pago»
- **C2** · Dado el cobro manual (`CAPABASE_COBRO` sin valor) y la cuenta `suspendida (operador)` · Cuando el admin hace
  `POST account/subscribe { planId: "inicial" }` · Entonces responde 409 con el mismo cuerpo de C1, la suscripción no cambia y
  no hay aviso `operador_pago_manual`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C2 · suspendida por el operador no contrata con cobro manual»
- **C3** · Dada una cuenta pagada por Mercado Pago · Cuando el operador hace `POST plataforma/orgs/:id/suspend { motivo }` ·
  Entonces responde 200, la cuenta queda `suspendida (operador)` con `suscripcionExterna` `pre-1` y el `fetch` simulado no
  recibe ninguna petición
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C3 · suspender no toca la pasarela»
- **C4** · Dada una cuenta pagada por Mercado Pago · Cuando el operador hace `POST plataforma/orgs/:id/payments` (monto,
  fecha, medio, período y motivo válidos) · Entonces responde 200, la cuenta queda `activa` con `proveedor` `manual` y
  `suscripcionExterna` `pre-1`, y el `fetch` simulado no recibe ninguna petición
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C4 · el pago manual conserva la suscripción viva»
- **C5** · Dado el estado final de C4 · Cuando el admin hace `POST account/cancel` · Entonces responde 200, el `fetch` simulado
  recibe un `PUT` a `/preapproval/pre-1` con `status: "paused"` y la cuenta queda con `cancelarAlFinal: true`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C5 · cancelar tras un pago manual llega a la pasarela»
- **C6** · Dado el estado final de C4 · Cuando el admin hace `POST account/change-plan { planId: "empresa" }` · Entonces
  responde 200, el `fetch` simulado recibe un `PUT` a `/preapproval/pre-1` con `auto_recurring.transaction_amount` igual al
  total con IVA del plan `empresa` y la cuenta queda con `planProximo` `empresa`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C6 · cambiar de plan tras un pago manual llega a la pasarela»
- **C7** · Dado el estado final de C5 (antes de `periodoFin`) · Cuando el admin hace `POST account/resume` · Entonces responde
  200, el `fetch` simulado recibe un `PUT` a `/preapproval/pre-1` con `status: "authorized"` y la cuenta queda sin
  `cancelarAlFinal`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C7 · reanudar tras un pago manual llega a la pasarela»
- **C8** · Dado el estado final de C5 · Cuando corre la tarea `cobros` con `ahora` = `periodoFin` · Entonces el `fetch` simulado
  recibe un `PUT` a `/preapproval/pre-1` con `status: "canceled"` y la cuenta queda `suspendida (cancelacion)`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C8 · el cierre de la cancelación tras un pago manual llega a la pasarela»
- **C9** · Dado el estado final de C4 · Cuando el admin hace `POST account/change-plan { planId: "a-convenir" }` · Entonces
  responde 409 con `{"error":"Este plan es a convenir. Escríbenos para coordinar el cambio."}`, el `fetch` simulado no recibe
  ninguna petición y la cuenta no cambia
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C9 · plan a convenir con suscripción viva»
- **C10** · Dado `CAPABASE_COBRO=mercadopago` y una cuenta `activa` con `proveedor` `manual` y sin `suscripcionExterna` · Cuando
  el admin hace `POST account/cancel` · Entonces responde 200, el `fetch` simulado no recibe ninguna petición y la cuenta queda
  con `cancelarAlFinal: true` (igual que hoy)
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C10 · sin suscripción externa cancelar no llama a nadie»
- **C11** · Dado el estado final de C4 y el `fetch` simulado que responde 500 al `PUT /preapproval/pre-1` · Cuando el admin hace
  `POST account/cancel` · Entonces la respuesta tiene estado 500, su cuerpo no trae el texto de la pasarela y la cuenta queda sin
  `cancelarAlFinal`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C11 · la pasarela caída no cancela a medias»
- **C12** · Dada una cuenta pagada por Mercado Pago, `activa`, sin `cancelarAlFinal`, con `periodoFin` = `ahora` − 13 días y la
  búsqueda simulada de `sincronizar` sin pagos nuevos · Cuando corre la tarea `cobros(ahora)` · Entonces el `fetch` simulado
  recibe un solo `GET` a `/preapproval/search` con `external_reference` = id de la empresa, y después la cuenta queda
  `pago_pendiente` con `morosaDesde` = `ahora` y `motivoMora` «no recibimos el pago del período»; los admins reciben
  `pago_fallido` (día 0) y los operadores un aviso `operador_cobro_vencido` cuyo asunto es «Cobro automático sin pago»
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C12 · pasarela vencida hace 13 días entra en mora»
- **C13** · Dado el caso de C12 con `periodoFin` = `ahora` − 11 días, y otra corrida con `periodoFin` = `ahora` − 12 días exactos ·
  Cuando corre la tarea `cobros(ahora)` · Entonces en los dos la cuenta sigue `activa`, sin `morosaDesde`, sin aviso
  `pago_fallido` ni `operador_cobro_vencido`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C13 · a los 11 y a los 12 días no cambia»
- **C14** · Dado el caso de C12, pero la búsqueda simulada de `sincronizar` trae un pago autorizado de `pre-1` · Cuando corre la
  tarea `cobros(ahora)` · Entonces la cuenta sigue `activa` con un `periodoFin` posterior a `ahora`, sin `morosaDesde`, y no hay
  aviso `pago_fallido` ni `operador_cobro_vencido`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C14 · la sincronización trae el pago y no hay mora»
- **C15** · Dado el caso de C12 y el `fetch` simulado que responde 500 a `/preapproval/search` · Cuando corre la tarea
  `cobros(ahora)` · Entonces devuelve `errores` ≥ 1, la cuenta sigue `activa` y no hay aviso `pago_fallido` ni
  `operador_cobro_vencido`
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C15 · sin sincronización no hay mora»
- **C16** · Dado `capabase_core/src/cobro/morosidad.ts` · Cuando se busca la constante · Entonces
  `Grep "DIAS_ESPERA_PASARELA = 12" capabase_core/src/cobro/morosidad.ts` da una línea y el comentario que la precede contiene
  la palabra «reintentos»
  · **Verifica:** el Grep indicado (no es comportamiento: es la constante con nombre que pide el issue)
- **C17** · Dado el catálogo de avisos · Cuando se lee `catalogoAvisos.operador_cobro_vencido` · Entonces es
  `{ destinatarios: "operadores", canales: ["correo"], apagable: false, asunto: "Cobro automático sin pago", cuerpo: "{empresa}
  no registra un pago del cobro automático desde el {fecha}. La cuenta quedó con el pago pendiente. Revísala en la consola:
  {enlace}." }` y `TEXTOS_AVISOS.operador_cobro_vencido` trae el mismo asunto y cuerpo
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C17 · aviso a los operadores en el catálogo»
- **C18** · Dadas tres empresas: (a) pagada por Mercado Pago; (b) la de (a) tras `canceladaEnProveedor("pre-1")` aplicado por un
  `suscripcion_cancelada`; (c) con cobro manual y sin `suscripcionExterna` · Cuando el operador hace
  `GET plataforma/orgs/:id` de cada una · Entonces `cobroAutomatico` es `true` en (a) y `false` en (b) y (c)
  · **Verifica:** `capabase_core/test/cobro-suscripcion-viva.test.ts` › «C18 · el detalle dice si hay cobro automático»
- **C19** · Dado `DetalleEmpresa` con `datos.cobroAutomatico: true` y la cuenta `activa` · Cuando el operador abre «Suspender»
  y, en otro render, «Registrar pago manual» desde el menú «Acciones» · Entonces el diálogo de suspender muestra, dentro de un
  elemento `role="note"`, «El cobro automático sigue activo en la pasarela. Suspender no lo detiene.» y el de registrar pago
  muestra «Esta cuenta tiene un cobro automático activo.»; los botones siguen diciendo «Suspender» y «Registrar pago»
  · **Verifica:** `capa_estructura_sass/src/plataforma/cobro-automatico.test.tsx` › «C19 · con cobro automático los diálogos avisan»
- **C20** · Dado `DetalleEmpresa` con `datos.cobroAutomatico: false` · Cuando el operador abre «Suspender» y «Registrar pago
  manual» · Entonces ninguno de los dos textos de C19 está en el documento
  · **Verifica:** `capa_estructura_sass/src/plataforma/cobro-automatico.test.tsx` › «C20 · sin cobro automático no hay aviso»
- **C21** · Dado el cambio de `detalle-empresa.tsx` · Cuando se miran sus líneas agregadas · Entonces ninguna trae `w-[`,
  `min-w-[` ni `whitespace-nowrap` (a 375 px el aviso no se desborda: va en el `advertencia` de `DialogoAccion`, que ya envuelve
  el texto)
  · **Verifica:** `git diff origin/dev...HEAD -U0 -- capa_estructura_sass/src/plataforma/detalle-empresa.tsx ':(exclude).fabrica'`
    y en sus líneas que empiezan con `+` no aparece ninguno de esos tres textos (jsdom no mide anchos; las capturas del PR
    a 375 px sirven para mirar)
- **C22** · Dado `CAPABASE_COBRO=mercadopago` y el estado final de C4 (suscripción viva `pre-1` de Mercado Pago, `proveedor`
  `manual`) · Cuando el admin pide la baja de la cuenta por la ruta que hoy llama a `cancelarCobroEnBaja` · Entonces el `fetch`
  simulado recibe para `/preapproval/pre-1` la misma petición de cancelación que hoy recibe la baja de una cuenta con
  `proveedor` `mercadopago`, y en el momento de esa petición la empresa todavía existe en la colección `orgs` (se cancela antes
  de borrar)
  · **Respuesta:** issue.md §Agregado el 29-dic-2026 · C8
  · **Verifica:** `capabase_core/test/cobro-baja-viva.test.ts` › «C22 · la baja tras un pago manual cancela la suscripción viva»
- **C23** · Dado el caso de C22 y el `fetch` simulado que responde 500 a esa petición · Cuando el admin pide la baja · Entonces
  responde 502 con el mismo `error` que la baja da hoy ante la pasarela caída (la constante que usa `cobro/baja.ts`, importada
  en la prueba, no reescrita), sin el texto de la pasarela, y la empresa y su suscripción siguen guardadas sin cambios
  · **Respuesta:** issue.md §Agregado el 29-dic-2026 · C8
  · **Verifica:** `capabase_core/test/cobro-baja-viva.test.ts` › «C23 · la pasarela caída no deja borrar»
- **C24** · Dado `CAPABASE_COBRO=mercadopago` y una cuenta `activa` con `suscripcionExterna` `pre-9`, `proveedor` `manual`, sin
  intento con `pre-9` y sin nada guardado que diga qué pasarela la creó (S2: pasarela desconocida) · Cuando el admin pide la
  baja · Entonces responde 409 con `{"error":"Tu suscripción necesita una revisión antes de la baja. Escríbenos para
  completarla."}`, el `fetch` simulado no recibe ninguna petición y la empresa y su suscripción siguen guardadas
  · **Respuesta:** issue.md §Agregado el 29-dic-2026 · C9
  · **Verifica:** `capabase_core/test/cobro-baja-viva.test.ts` › «C24 · sin saber la pasarela no hay baja»
- **C25** · Dado el estado final de C4 (suscripción viva `pre-1` de Mercado Pago) y después `CAPABASE_COBRO` sin valor (la
  pasarela elegida es `manual`) · Cuando el admin pide la baja · Entonces responde 409 con el mismo cuerpo de C24, el `fetch`
  simulado no recibe ninguna petición y la empresa y su suscripción siguen guardadas
  · **Respuesta:** issue.md §Agregado el 29-dic-2026 · C9
  · **Verifica:** `capabase_core/test/cobro-baja-viva.test.ts` › «C25 · la pasarela de la suscripción no es la elegida»
- **C26** · Dado `CAPABASE_COBRO=mercadopago` y una cuenta `activa` con `proveedor` `manual` y sin `suscripcionExterna` · Cuando
  el admin pide la baja · Entonces el `fetch` simulado no recibe ninguna petición y la baja termina como hoy: la respuesta y lo
  borrado son los mismos que da hoy esa ruta para esa cuenta (la empresa ya no está en `orgs`)
  · **Respuesta:** issue.md §Agregado el 29-dic-2026 · C10
  · **Verifica:** `capabase_core/test/cobro-baja-viva.test.ts` › «C26 · sin suscripción externa la baja no llama a nadie»
- **C27** · Dada la batería común de RF-18 · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts`
  · Entonces termina con código 0 (las cuatro pasarelas pasan)
  · **Verifica:** el comando indicado

## 6. Riesgos y supuestos
- **Base de la rama (premisa medida a medias):** esta rama no trae aún lo que #82, #90 y #91 dejaron en `dev`: en la carpeta
  de trabajo no existe `capabase_core/src/cobro/baja.ts` y `cambios.ts`, `morosidad.ts` y `types.ts` son los de antes de
  #82 y #91. La baja (C22–C26) se escribió con lo que dice el issue, sin leer `baja.ts`. Antes de las pruebas en rojo la rama
  debe traer `origin/dev`; si `baja.ts` no tiene `cancelarCobroEnBaja`, si #91 ya sincroniza en `cobros` la cuenta por pasarela
  vencida o si una prueba de #90 fija que la baja tras un pago manual no llama a la pasarela, el constructor lo anota como
  pendiente (la prueba vieja que se invierte va a §4 por RO-99, y es hallazgo de CE1 si no está).
- **Riesgo de datos:** escribe en la colección por empresa `suscripciones` (solo por `plataforma/suscripciones.ts`) y en los
  avisos; en producción, cancelar, reanudar, cambiar, cerrar la cancelación y dar de baja una cuenta pagada a mano después hacen
  ahora peticiones reales a la pasarela (pausar o cancelar una suscripción de Mercado Pago no se deshace desde aquí). La baja
  borra los datos de la empresa: irreversible; por eso la pasarela se cancela antes y cualquier falla o duda (C23–C25) deja todo
  sin borrar. Hoy ningún plan de producción tiene precio (issue #92), así que no hay cuentas reales en ese caso. En las pruebas,
  todo con `fetch` simulado y datos inventados.
- **Riesgo de seguridad:** ninguna ruta nueva; `cobroAutomatico` es un booleano y el detalle ya entregaba la suscripción al
  operador. El 500 de C11 y el 502 de C23 no llevan el texto de la pasarela (skill `reglas-proyecto` §Mensajes).
- **Nivel esperado:** **alto** por `capabase_core/src/plataforma/**` y `capabase_core/src/cobro/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`). Lo subiría además tocar `capabase_core/src/api/**` o el motor
  (`src/engine/**`), que esta spec no pide.
- **Aviso:** los diálogos actuales dicen «procesador de pagos» y los textos nuevos del issue dicen «pasarela»; se copian literales
  (issue #92, «Qué se pide»).
- **S1 · Suscripción viva** = la cuenta tiene `suscripcionExterna` y no es la que la pasarela informó cancelada
  (`canceladaEnPasarela` es `false`). Fuente: issue «guardada y viva»; `plataforma/suscripciones.ts:45`. Una regla, exportada
  desde `plataforma/suscripciones.ts`.
- **S2 · Su pasarela** = el proveedor cuyo `pago_confirmado` dejó guardada esa `suscripcionExterna`; un pago manual posterior no
  la cambia. Si el constructor la guarda en una marca nueva de `Suscripcion`, la escribe `pagoConfirmado` al fijar
  `suscripcionExterna`, se borra donde se borra `suscripcionExterna`, y la leen `proveedorDe` y `cancelarCobroEnBaja`. Sin la
  marca (suscripciones de antes): el proveedor del intento con esa `suscripcionExterna`, si lo hay; si no, `proveedor` cuando no
  es `manual`; si nada de eso, **desconocida**. Con pasarela desconocida o distinta de la elegida (`app.cobro.proveedor`),
  cambiar, cancelar, reanudar y cerrar no llaman a nadie, como hoy, y la baja responde el 409 de C24. Fuente: issue «no por el
  último proveedor que registró un pago» y «Agregado» C9; skill `plataforma-datos`.
- **S3 · Orden del 409 de C1:** después del plan y de los datos de facturación, en el paso de la regla del estado y antes de
  miembros, anular e `iniciar` (`cobro/contratar.ts:2-7`). RF-13 deja la pantalla del plan disponible en una cuenta suspendida:
  sigue visible, solo contratar responde 409. Coherente con «la suspensión del operador manda» (`suscripciones.ts:149`).
- **S4 · Cobro por pasarela** = `proveedor` de la suscripción distinto de `manual` y presente (el complemento de `manualVencido`,
  `morosidad.ts:127`), y la regla corre solo si ese proveedor es el elegido (hay a quién sincronizar). Fuente: issue «Qué
  pasa» 3.
- **S5 · «Sin un pago nuevo»** = tras sincronizar, la suscripción releída sigue `activa` con `periodoFin` vencido hace más de
  12 × 24 h (estricto: a las 12 × 24 h exactas no cambia). Un pago aplicado por la sincronización mueve `periodoFin` y la saca.
  La cuenta se sincroniza una sola vez por corrida.
- **S6 · Motivo de la mora:** `MOTIVO_MANUAL` («no recibimos el pago del período», respuesta RF-23 · P2) como `motivoMora` y
  `{motivo}` del `pago_fallido`: es el único motivo del núcleo para un período vencido sin pago.
- **S7 · Aviso a los operadores:** evento nuevo `operador_cobro_vencido`, a los operadores, solo correo, no apagable, como
  `operador_pago_devuelto`; `{fecha}` = el día de `periodoFin` en America/Santiago («10 de enero de 2027»), `{enlace}` =
  `enlaceApp("/plataforma")`, un aviso por entrada en mora (período = `morosaDesde`). El texto de C17 lo propone esta spec con
  frases ya usadas en `avisos/textos.ts:100-103` (ver P1).
- **S8 · `cobroAutomatico`** = suscripción viva (S1), sin `cancelarAlFinal` y la cuenta no está `suspendida (cancelacion)` (al
  cerrar, la tarea ya la canceló en la pasarela). Lo calcula el núcleo; la pantalla no repite la regla.
- **S9 · Plan a convenir:** con suscripción viva, el 409 `PLAN_A_CONVENIR` se mira por S1–S2, no por `proveedor`: una pasarela
  no cobra un plan sin precio (RN-07).
- **S10 · La baja:** la petición de cancelación, el 502 y su texto, el 409 y lo que se borra son los que `cobro/baja.ts` ya hace
  hoy para una cuenta con `proveedor` de pasarela; esta tarea solo cambia de dónde sale la pasarela (S2). Fuente: issue
  «Agregado» («con el texto de hoy», «se borra como hoy»).

## 7. Preguntas abiertas
- P1 · ¿El aviso a los operadores dice «Cobro automático sin pago» / «{empresa} no registra un pago del cobro automático desde
  el {fecha}. La cuenta quedó con el pago pendiente. Revísala en la consola: {enlace}.»? El issue pide avisar y no da el texto ·
  **Bloquea:** no (el issue pide «el supuesto más simple, sin preguntas que bloqueen»; se corrige en la revisión) · **Se
  resuelve con:** respuesta de smorales-ia en el issue o fila nueva de la tabla de RF-30 (Spec §1.7).
- P2 · ¿Contratar desde `suspendida (impago)` con una suscripción viva pagada a mano después debe anular también esa
  suscripción (`anularAnteriores` mira `proveedor`)? · **Bloquea:** no · **Se resuelve con:** un issue aparte; esta tarea no lo
  toca (issue #92 nombra solo cambiar, cancelar, reanudar, cerrar y la baja).
- P3 · Si se quitan las variables de la pasarela (el elegido pasa a `manual`), una cuenta por pasarela vencida no se sincroniza
  ni entra en mora (S4). ¿Debe entrar igual? · **Bloquea:** no · **Se resuelve con:** Spec RF-23 (hoy solo nombra el cobro
  manual).
- P4 · El issue trae tres RF (RF-21, RF-23, RF-24) más la baja, y la skill `spec-factory` pide una por tarea; se mantiene una
  tarea porque es un solo arreglo de cobro y el issue lo pide así · **Bloquea:** no · **Se resuelve con:** decisión de
  smorales-ia de partirla (propuesta en la recepción, «Dudas» 1).

## 8. Fuera de la Spec
- La regla «cuenta por pasarela con el período vencido hace más de 12 días entra en mora»: RF-23 solo la dice para el cobro
  manual. Entra porque la pide el issue (`DIAS_ESPERA_PASARELA`); la Spec no la tiene.
- El aviso `operador_cobro_vencido` y su texto: no están en la tabla de RF-30 (Spec §1.7); la fila la agrega una sesión aparte,
  como con `operador_pago_devuelto`.
- El 409 «Tu cuenta está suspendida. Escríbenos para reactivarla.», los dos textos de la consola y el 409 de la baja: literales
  del issue, no de la Spec de esta rama.
- La definición de «suscripción viva» (S1), de su pasarela (S2) y de `cobroAutomatico` (S8): la Spec no la tiene.
- La baja de la cuenta: en la Spec de esta rama (`docs/_md/`) no hay requisito de baja (Grep «dar de baja» / «baja de la cuenta»
  sin resultados); si `dev` ya lo trae con #90, rige ese.
