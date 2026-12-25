BLOQUEADO: decisión de producto — ¿Cómo se reanuda un plan pagado con Flow, si su API no deshace `subscription/cancel` con `at_period_end=1` (RF-43) y la batería de RF-18 exige que `reanudar` llame al proveedor?

# Spec · tarea 67 · RF-43 Flow (bloque 6 de la tanda)

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 6 · Flow

## Por qué se bloquea
Para Flow, RF-43 manda cancelar con `subscription/cancel` y `at_period_end=1`. La Spec no dice cómo se reanuda después.
RF-24 exige que `POST account/resume` deshaga la cancelación antes de que venza, con cualquier proveedor. La batería de
RF-18, que RF-43 debe pasar, exige que `reanudar` haga una petición al proveedor. La referencia de Flow no trae ningún
servicio que deshaga una cancelación, y RF-43 tampoco nombra uno.

La salida obvia sería crear otra suscripción al reanudar, pero no cabe en la interfaz tal como está:
- el núcleo guarda una sola suscripción pagada (`suscripcionExterna`) y no la cambia al reanudar;
- los pagos de la suscripción nueva no calzarían: la cuenta no se renovaría y llegaría `operador_pago_sin_plan`;
- una segunda cancelación cancelaría la suscripción vieja, y la nueva seguiría cobrando.

Cualquier salida cambia RF-24, RF-43, la batería o la interfaz de RF-18, que §1.10 deja intactas («no cambia nada más»).
El issue acepta una pregunta cuando cambia el alcance, y esta lo cambia (issue.md:16).

Lo medido (FA-48, 25-dic-2026):
- **Spec:**
  - Spec §1.10, líneas 143-144: «Cada adaptador se enchufa en la interfaz de RF-18, pasa su batería de contrato y no
    cambia nada más».
  - RF-43 (línea 148): «cancelación con `subscription/cancel` (`at_period_end=1`)». No dice nada de reanudar.
  - RF-24 (línea 83): «`POST account/resume` la deshace antes de que venza».
- **Batería:** `capabase_core/src/cobro/contrato.test-kit.ts:133-147` (caso «cambiar, cancelar y reanudar llaman al
  proveedor»). Exige `hizo(arnes.esperadas.reanudar)` y que la llamada no lance.
- **Referencia de Flow:**
  - `capa_estructura_sass/referencias/flow-api-suscripciones.md:36-55` («Servicios que usa el adaptador»). Ningún
    servicio reanuda.
  - `:49`: `subscription/cancel`, con `at_period_end` 1 para cancelar al final del período y 0 para cancelar de
    inmediato.
  - `:46`: `external_subscription_id` es «único por comercio».
- **Diseño:** `capa_estructura_sass/01-diseno-construccion.md:364-374` (§9.4) tampoco trae el paso de reanudar.
- **Spec de RF-24** (`.fabrica/tareas/22/01-spec-RF-24.md:342-344`): sumó `cerrarCancelacion?` opcional porque «Flow y
  Lemon Squeezy no lo necesitan: RF-43 `at_period_end=1`». Nadie revisó entonces cómo se reanuda con Flow.
- **Núcleo:**
  - `reanudar(sus): Promise<void>` (`capabase_core/src/cobro/proveedor.ts:48`). `reanudarPlan` llama al proveedor y
    después solo borra `cancelarAlFinal` (`capabase_core/src/cobro/cambios.ts:113-119`).
  - El plan pagado se reconoce por la `suscripcionExterna` que devolvió `iniciar`, porque el intento la anota
    (`cobro/contratar.ts:65-70`). La renovación exige la misma `suscripcionExterna` (`plataforma/suscripciones.ts:175-191`).
- **Lo que ya existe de RF-43:** nada. `capabase_core/src/cobro/flow.ts` no existe y `cobroFromEnv` solo conoce
  `mercadopago` (`proveedor.ts:75-85`). La prueba vigente `capabase_core/test/cobro-proveedor.test.ts:191-201` ya espera
  que `CAPABASE_COBRO=flow` sin variables caiga al cobro manual con un aviso.

## Opciones (cerradas, para `smorales-ia`)
- **A · Reanudar crea otra suscripción y el núcleo la adopta.**
  - Qué hace: `reanudar` crea con `subscription/create` una suscripción nueva desde el día de `periodoFin` (mismo cliente
    y mismo plan de Flow) y devuelve su id. `cobro/cambios.ts` la guarda como `suscripcionExterna`.
  - Qué conserva: RF-43 y la batería quedan tal cual.
  - Qué cambia: la interfaz de RF-18 (`reanudar` devuelve un id), `cobro/cambios.ts` y `plataforma/suscripciones.ts`,
    contra «no cambia nada más».
  - Riesgo por confirmar: `external_subscription_id` es «único por comercio». Flow podría rechazar la suscripción nueva
    mientras la cancelada siga vigente hasta el fin del período.
- **B · Cancelar en Flow recién al cierre, como Mercado Pago.**
  - Qué hace: `cancelar` y `reanudar` solo cambian la cuenta. La tarea `cobros` pide `subscription/cancel` con
    `at_period_end=0` en `cerrarCancelacion` (`proveedor.ts:62`).
  - Qué cambia: RF-43 (hoy dice `at_period_end=1`) y la batería, que exime a Flow de las peticiones de cancelar y
    reanudar.
  - Riesgo: si Flow emite el cobro del período siguiente antes de que corra la tarea diaria del día de `periodoFin`,
    cobra un mes más.
- **C · Con Flow no se reanuda.**
  - Qué hace: `reanudar` responde 409 con el texto que el núcleo ya usa para una suscripción cancelada en la pasarela
    (`canceladaHasta`, `cobro/cambios.ts:40-45`): «Tu suscripción fue cancelada en el proveedor de cobro y ya no se
    puede reanudar. Podrás contratar un plan desde el {fecha}.».
  - Qué cambia: RF-24 para Flow y la batería, que exime a Flow de reanudar.
  - Es lo técnico más acotado: no toca la interfaz y no hay riesgo de un cobro de más.
- **D · Sacar RF-43 de la tanda** hasta que exista la cuenta de Flow y se compruebe si la API real reanuda. ADR-034 lo
  dejaba «con una tarea suelta cuando exista la cuenta».

## Propuesta para la Spec (una línea por opción; ≤ 10 líneas)
- A · RF-43: «… reanudar crea con `subscription/create` una suscripción desde `periodoFin` y el núcleo la guarda como la
  suscripción pagada (RF-18: `reanudar` puede devolver el id nuevo)».
- B · RF-43: «… cancelación con `subscription/cancel` (`at_period_end=0`) al cierre del período (`cerrarCancelacion`);
  cancelar y reanudar no llaman a Flow». RF-18: «la batería exime de esas dos peticiones a un adaptador que cancela al
  cierre».
- C · RF-24: «Con Flow, una cancelación no se reanuda: responde 409 con el texto de una suscripción cancelada en el
  proveedor». RF-18: «la batería exime de reanudar a un adaptador que no puede».

## Lo que la spec rehecha tomará como supuesto (no bloquean; van en la misma respuesta · FA-189)
- **S1 · La suscripción se crea en `iniciar`, no en la vuelta.** `iniciar` hace, en este orden:
  1. el plan (S3);
  2. `customer/create` con la razón social, el correo de facturación y `externalId` = id de la empresa;
  3. `customer/register` con `url_return` = `{CAPABASE_APP_URL}/api/cobro/flow/vuelta`;
  4. `subscription/create` con `external_subscription_id` = id de la empresa y `trial_period_days=0`.

  Devuelve `{ tipo: "redirigir", url: <url> + "?token=" + <token>, idExterno: <subscriptionId> }`.

  Hay dos motivos para crearla aquí:
  - el núcleo une el pago con el plan solo por el id que devuelve `iniciar` (`contratar.ts:66-70`), y la vuelta no puede
    anotar nada;
  - Flow manda la vuelta por `POST` con el `token` en el cuerpo (referencia :22-29; diseño :369), y el handler solo pasa
    la query (`api/handler.ts:290-294`).

  La vuelta consulta `customer/getRegisterStatus` solo si trae `token` en la query, y nunca devuelve eventos. Esto se
  aparta del diseño §9.4 (:369, «crear la suscripción» en la vuelta), que no es normativo. Ver P2 y la tabla.
- **S2 · `suscripcionExterna` es el `subscriptionId` de Flow.** Cambiar (`subscription/changePlan`, con `newPlanId` y
  `startDateOfNewPlan` = día de `periodoFin` en America/Santiago) y cancelar (`subscription/cancel`, `at_period_end=1`)
  actúan sobre ella.
  - Sin ella, responden 409 con el texto de Mercado Pago (`mercadopago.ts:95`, que se exporta, no se copia) y nunca tocan
    un intento (batería :143).
  - `anular` (volver a contratar, `contratar.ts:90-110`) es `subscription/cancel` con `at_period_end=0`.
- **S3 · Plan de Flow = id del plan del catálogo** (Spec RF-43, `<planId>_v<n>`; no el prefijo `cb_<pack>_` del diseño
  :366). El adaptador lo busca con `plans/get`:
  - si no existe, `plans/create` con `amount` = total con IVA (RF-57; batería :86-89), `currency=CLP`, `interval=3` y
    `urlCallback` = `{CAPABASE_APP_URL}/api/cobro/flow/notificacion`;
  - si existe con otro `amount`, usa el primer `<planId>_v<n>` (desde n = 2) que tenga ese monto o que no exista, y lo
    crea si hace falta.

  Los montos se comparan con `equalDecimals` (RN-05).
- **S4 · «Firma inválida» de una notificación.** Flow no firma sus avisos, que traen solo `token` (referencia :23-24). Un
  cuerpo sin un `token` no vacío de hasta 200 caracteres responde 401 sin consultar a Flow (batería :99-108). Con
  `token`, el pago siempre se confirma con `payment/getStatus`.
- **S5 · Del pago a la empresa:**
  - Los estados del pago (1 pendiente, 2 pagada, 3 rechazada, 4 anulada; referencia :57-60) y los campos que unen el pago
    con su suscripción viven en una sola tabla, `POR_CONFIRMAR_FLOW`, como `POR_CONFIRMAR_MP`.
  - La unión supuesta es: `commerceOrder` = id del importe → `invoice/get` → `subscriptionId` → `subscription/get` →
    `external_subscription_id` = id de la empresa.
  - Un rechazo lleva la clave `<flowOrder>:rechazado` y el motivo «Flow rechazó el cobro».
- **S6 · `sincronizar`:**
  - `subscription/get` de la pagada: sus importes pagados dan `pago_confirmado` y su estado cancelado da
    `suscripcion_cancelada`.
  - `invoice/getOverDue`, paginado con `start` y `limit` ≤ 100 mientras `hasMore` sea 1 y filtrado por esa suscripción,
    da `pago_rechazado` con la fecha de vencimiento.
- **S7 · Apagado.** El adaptador existe solo con `CAPABASE_COBRO=flow` y con `FLOW_API_URL`, `FLOW_API_KEY`,
  `FLOW_SECRET_KEY` y `CAPABASE_APP_URL`.
  - Sin alguna, se usa el cobro manual con una línea de aviso que nombra solo variables, como `proveedor.ts:77-80`.
  - `FLOW_API_URL` no tiene valor por omisión: sandbox y producción tienen URL propia (referencia :8).
- **S8 · Llamadas.**
  - Firma `s` según la referencia :13-20: en un GET va en la query y en un POST en un cuerpo
    `application/x-www-form-urlencoded`.
  - Cada llamada tiene un tope de 10 s.
  - Un error dice solo el status. Las claves viven en el cierre del adaptador, igual que en `mercadopago.ts:16-18`.
- **S9 · Reanudar** se escribe según la opción que elijas (A, B o C). Con D, esta spec se cierra sin construir.

**Por confirmar con la cuenta real** (issue.md:16; lo contrasta el responsable en su etapa final, plan
`capa_estructura_sass/06-plan-cierre-tandas.md` fila 6):

| Dato | Supuesto para construir | Si no se cumple |
|---|---|---|
| Flow cobra la primera cuota de una suscripción creada antes de registrar la tarjeta (por reintento o por correo con enlace) | sí | se crea en la vuelta: el handler pasa el cuerpo de `POST cobro/:proveedor/vuelta` (cambio de spec) |
| `external_subscription_id` repetido tras anular la suscripción anterior | Flow lo acepta | volver a contratar falla con 502: cambio de Spec (p. ej. `<id empresa>_<n>`) |
| `customer/create` con un `externalId` repetido | Flow lo acepta | se reutiliza el cliente (cambio de spec) |
| `commerceOrder` del pago = id del importe; el importe trae `subscriptionId` | sí | se cambia solo `POR_CONFIRMAR_FLOW` |
| Estados del pago 1-4 y estado «cancelada» de la suscripción | los de la referencia :57-60 | se cambia solo `POR_CONFIRMAR_FLOW` |

## Archivos previstos (la tabla definitiva va en la spec rehecha)
- `capabase_core/src/cobro/flow.ts` (crear): el adaptador y `POR_CONFIRMAR_FLOW`.
- `capabase_core/src/cobro/proveedor.ts` (modificar): `cobroFromEnv` elige `flow`.
- `capabase_core/src/cobro/mercadopago.ts` (modificar): solo exportar el texto del 409 (S2).
- `capabase_core/test/cobro-flow.test.ts` (crear): la batería con su arnés y los casos de S1-S8.
- Con A, además: `proveedor.ts` (firma de `reanudar`), `cobro/cambios.ts`, `plataforma/suscripciones.ts` y
  `capabase_core/test/cobro-cambios.test.ts`.
- Con B o C, además: `capabase_core/src/cobro/contrato.test-kit.ts` y `capabase_core/test/cobro-contrato.test.ts`.

**Nivel esperado: alto.** Lo sube `capabase_core/src/cobro/**`: «cobro y notificaciones de pago de todos los SaaS»
(`factory.config.json:188-189`). Las escrituras al proveedor (crear plan, cliente y suscripción, cambiar y cancelar)
serían irreversibles en una cuenta real. Por eso solo se prueban con `fetch` simulado, sin red ni claves (ADR-050).
También lo subiría tocar `capabase_core/src/api/**` (la vuelta, si la tabla lo exigiera).

## Preguntas abiertas
- P0 · La del encabezado (opciones A, B, C o D) · **Bloquea:** sí · **Se resuelve con:** Spec §1.10 (líneas 143-144),
  RF-24 y RF-43; `contrato.test-kit.ts:133-147`; referencia de Flow :36-55.
- P1 · ¿Se mantiene `external_subscription_id` = id de la empresa aunque la referencia lo diga «único por comercio»? ·
  **Bloquea:** no (se sigue la Spec y va a la tabla) · **Se resuelve con:** Spec RF-43 y referencia :46.
- P2 · ¿La suscripción se crea en `iniciar` (S1) o en la vuelta, como el diseño §9.4? · **Bloquea:** no (S1: en
  `iniciar`, sin tocar el handler) · **Se resuelve con:** diseño :369, `contratar.ts:66-70` y `api/handler.ts:290-294`.

## Fuera de la Spec
- Traducir los códigos `lastError` a palabras («No pudimos cobrar tu plan: <motivo>», referencia :62-66). RF-43 no lo pide.
- Elegir Flow o Mercado Pago por empresa: `CAPABASE_COBRO` elige un solo proveedor por despliegue (RF-18).
- Las claves reales de Flow, el sandbox y la tabla «por confirmar» contra la API viva quedan para la etapa final del
  responsable (plan fila 6). Esa etapa aún no tiene spec, así que no entra a un «Alcance NO».
