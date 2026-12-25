BLOQUEADO: decisión de producto — ¿Un pago de Lemon Squeezy (cobrado en USD por la variante, sin IVA chileno) queda como cobro en USD con la batería de RF-18 ajustada para ese adaptador, o como cobro en CLP por el total con IVA del plan?

# Spec · tarea 67 · RF-44 Lemon Squeezy (bloque 7 de la tanda)

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 7 · Lemon Squeezy

## Por qué se bloquea
Dos fuentes de la Spec se contradicen y ninguna manda: **RF-44 exige pasar la batería de contrato de RF-18**, pero esa
batería, con lo que le agregaron RN-05 y RF-57, solo la pasa un adaptador que **cobra en CLP con IVA**, y RF-44 cobra en
dólares el precio de la variante de Lemon Squeezy. Con lo que hay hoy, el adaptador no puede pasar la batería sin
inventar un monto ni cambiar una regla de negocio. El issue pide resolver con el supuesto más simple «salvo que cambien
el alcance», y aquí cualquier salida cambia RN-05, RF-57 o la batería de RF-18, que comparte con Mercado Pago y Flow.

Lo medido (FA-48):
- RF-44 (Spec §1.10): «para clientes fuera de Chile que pagan en dólares: el plan guarda el id de su variante y
  `precioUsd` (solo para mostrar)… Pasa la batería de contrato de RF-18». La referencia
  `capa_estructura_sass/referencias/lemonsqueezy-suscripciones.md` §«Qué es y cuándo conviene» dice que Lemon Squeezy
  vende como comerciante registrado, cobra los impuestos del país del comprador y «No emite factura chilena».
- RN-05 (Spec §1.1): «Los montos son CLP en texto canónico sin decimales». RF-18 (Spec §1.6): «Los montos siguen RN-05».
- RF-57 (Spec §1.12): «Al proveedor de cobro se le pide el total: neto más `CAPABASE_IVA` por ciento».
- La batería exige las dos cosas: `capabase_core/src/cobro/contrato.test-kit.ts:86-89` («iniciar debe pedir al
  proveedor el total con IVA del plan», el total en CLP de `conIva(plan.precioMensual)`) y `:116` («el monto debe ser
  CLP en texto canónico», `moneda === "CLP"` y `/^[1-9][0-9]*$/`). Al checkout de Lemon Squeezy no se le manda ningún
  monto en CLP (el precio vive en la variante) y su consulta informa dólares.
- El tipo tampoco lo admite: `EventoCobro` `pago_confirmado` lleva `moneda: "CLP"` (`capabase_core/src/cobro/proveedor.ts:38`)
  y `Cobro.moneda: "CLP"` (`capabase_core/src/types.ts:1294`). El aplicador desglosa IVA chileno de todo pago
  (`capabase_core/src/cobro/aplicar.ts:111`, `netoEIva`) y la renovación al plan próximo compara el monto pagado con el
  total CLP con IVA de cada plan (`aplicar.ts:118`).
- Ni ADR-034 ni ADR-050 ni el plan (`capa_estructura_sass/06-plan-cierre-tandas.md`, filas 5 y «Flow y Lemon Squeezy»)
  dicen en qué moneda queda el cobro.
- Nada de RF-44 existe aún: sin `capabase_core/src/cobro/lemonsqueezy.ts`, `Plan` (`types.ts:1182`) sin id de variante ni
  `precioUsd`, `PerfilFacturacion` (`types.ts:1367`) con `rut` y sin país ni nombre legal, y `cobroFromEnv`
  (`proveedor.ts:75`) solo conoce `mercadopago`.

## Opciones (cerradas, para `smorales-ia`)
- **A · Cobro en USD.** El cobro y el evento admiten `moneda: "USD"` con el monto en dólares en texto canónico con punto
  decimal; un pago de Lemon Squeezy no lleva desglose de IVA (RF-57 no aplica: cobra los impuestos el comerciante
  registrado); la batería de RF-18 recibe la moneda del arnés (CLP con IVA para Mercado Pago y Flow, USD sin IVA para
  Lemon Squeezy, cuyo checkout no manda monto); el ingreso mensual recurrente de la consola (RF-15) suma cada moneda por
  separado. Cambia RN-05, RF-15, RF-18 y RF-57 en la Spec.
- **B · Cobro en CLP equivalente.** El adaptador informa como monto el total con IVA en CLP del plan cuya variante se
  pagó, aunque Lemon Squeezy cobre los dólares de la variante; el cobro queda con un IVA que no se cobró. La batería
  deja de exigir que el checkout pida el total (no lo manda). Cambia RF-18 (batería) y, en la práctica, RF-57.
- **C · Sacar RF-44 de la tanda** hasta que exista la cuenta y se decida la moneda (ADR-034 lo dejaba «para una tarea
  suelta cuando exista la cuenta»).

## Propuesta para la Spec (si se elige A; ≤ 10 líneas)
- RN-05: «Los montos son CLP en texto canónico sin decimales, salvo los cobros de Lemon Squeezy (RF-44), que son USD en
  texto canónico con dos decimales; nunca se suman entre monedas».
- RF-18: «La batería recibe la moneda del adaptador: en CLP exige el total con IVA (RF-57); en USD, el monto que informa
  el proveedor y ningún IVA».
- RF-57: «… salvo Lemon Squeezy, que cobra los impuestos como comerciante registrado: su cobro no guarda neto ni IVA».
- RF-15: «El ingreso mensual recurrente se muestra por moneda».

## Lo que la spec rehecha tomará como supuesto (no bloquean; van juntas a la misma respuesta · FA-189)
- **S1 · Quiénes son «estos clientes»:** `CAPABASE_COBRO` elige un solo proveedor por despliegue (Spec RF-18), así que
  «para estos clientes el perfil de facturación pide país y nombre legal en vez de RUT» (RF-44) vale para toda empresa
  del despliegue con `CAPABASE_COBRO=lemonsqueezy` y sus tres variables (`LEMONSQUEEZY_API_KEY`,
  `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`); sin ellas, el perfil de RF-19 no cambia.
- **S2 · Qué campos cambian en el perfil:** solo `rut` se reemplaza por país y nombre legal; giro, dirección, comuna y
  correo de facturación siguen como en RF-19 (la Spec solo nombra el RUT). Ver P2.
- **S3 · `precioUsd` solo para mostrar:** se guarda y se devuelve en el plan (consola `POST/PATCH plataforma/plans` y
  `GET plans`); ninguna pantalla nueva lo muestra (RF-44 no nombra una). Ver P3.
- **S4 · Un plan cobrado por Lemon Squeezy sigue necesitando `precioMensual`:** `proveedorPara` manda a cobro manual el
  plan sin precio (`proveedor.ts:88`, RN-07); con la opción A eso pide definir si el plan sin precio CLP pero con
  variante se cobra por Lemon Squeezy. Ver P1.
- **S5 · `idExterno` de `iniciar`:** la suscripción de Lemon Squeezy nace al pagar; `iniciar` informa el id del checkout
  creado (la batería exige un id, `contrato.test-kit.ts:96`). Decisión técnica, no de producto.
- **S6 · Apagado:** sin sus tres variables, `cobroFromEnv` cae al cobro manual con una línea de log que nombra solo las
  variables (mismo patrón que `mercadopago`, `proveedor.ts:77-80`). Riesgo esperado del bloque: **alto**
  (`capabase_core/src/cobro/**` es riesgo alto por ADR-034 «Consecuencias»; las rutas `cobro/:proveedor/*` ya existen en
  `capabase_core/src/api/`). Sin escrituras reales al proveedor: todo con `fetch` simulado (ADR-050).

## Preguntas abiertas
- P0 · La del encabezado (opciones A, B o C) · **Bloquea:** sí · **Se resuelve con:** Spec RN-05, RF-18, RF-44 y RF-57;
  `contrato.test-kit.ts:86-89` y `:116`.
- P1 · Con la opción A, ¿un plan con variante de Lemon Squeezy y sin `precioMensual` se contrata por Lemon Squeezy o
  sigue a cobro manual («A convenir», RN-07)? · **Bloquea:** no (S4: sigue a manual) · **Se resuelve con:** Spec RN-07 y RF-44.
- P2 · ¿El perfil de un cliente de Lemon Squeezy sigue pidiendo giro y comuna? · **Bloquea:** no (S2: sí, solo cambia el
  RUT) · **Se resuelve con:** Spec RF-19 y RF-44.
- P3 · ¿`precioUsd` se muestra en `/precios` (RF-42) y en Plan y facturación (RF-39) cuando el proveedor es Lemon
  Squeezy? · **Bloquea:** no (S3: no se muestra en esta tanda) · **Se resuelve con:** Spec RF-39, RF-42 y RF-44.

## Fuera de la Spec
- La conversión de dólares a pesos (ninguna fuente la pide).
- Las claves reales de Lemon Squeezy, la confirmación con la cuenta real y la tabla «por confirmar» contra la referencia
  viva quedan para la etapa final del responsable (→ #68 según `capa_estructura_sass/06-plan-cierre-tandas.md` fila 6;
  #68 aún no tiene spec, por eso no entra a un «Alcance NO» de esta).
