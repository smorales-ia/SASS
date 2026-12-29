# Spec · bloque 7/8 · Lemon Squeezy (tarea 67)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-44 · C1». -->

- **Bloque:** 7/8 · **RF:** RF-44 · **Base:** no

---

<!-- 01-spec-RF-44.md -->
# Spec · tarea 67 · RF-44 Lemon Squeezy (bloque 7 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 7 · Lemon Squeezy

## 1. Objetivo
Agrega el adaptador de cobro `lemonsqueezy` para que una empresa de fuera de Chile pague en dólares. El adaptador queda
apagado mientras falten sus variables. Al admin le cambian tres cosas: ve el precio en dólares en `/precios`, en Plan y
facturación y al contratar, y su perfil de facturación pide país y nombre legal en vez de los datos chilenos. El operador
ve los cobros en dólares sumados aparte de los cobros en pesos.

## 2. Contexto (fuentes)
- Spec §1.10 · **RF-44** (adaptador, variante, `precioUsd`, checkout, firma `X-Signature`, consulta, cambiar, cancelar,
  reanudar, perfil con país y nombre legal, variables, batería) y la entrada de §1.10 («queda apagado hasta que el
  responsable … ponga sus variables»).
- Spec §1.6 · **RF-18** (interfaz `ProveedorCobro`, `CAPABASE_COBRO`, un plan sin precio va siempre a `manual`, eventos
  aplicados una vez, batería), **RF-19** (perfil de facturación, 400 «Completa los datos de facturación de tu empresa»),
  **RF-22** (historial de cobros), **RF-23** (cancelación por cobros rechazados) y **RF-24** (cambiar sin prorrateo,
  cancelar al final del período, reanudar antes de que venza).
- Spec §1.1 · **RN-03** (sin datos de tarjeta), **RN-05** (montos), **RN-07** («A convenir» va con cobro manual) y
  **RN-09**. Spec §1.5 · **RF-15** (resumen de la consola). Spec §1.9 · **RF-39**, **RF-41** y **RF-42** (pantallas).
  Spec §1.12 · **RF-57** (precio neto, «+ IVA»).
- **Respuestas** del responsable (`issue.md` §Respuestas, líneas 38-41), que mandan sobre la Spec en lo que deciden:
  - RF-44 · P0: opción A, cobro en USD sin IVA chileno, batería con la moneda del adaptador y consola por moneda.
  - RF-44 · P1: un plan sin precio sigue a cobro manual.
  - RF-44 · P2: el perfil pide país, nombre legal, dirección y correo de facturación.
  - RF-44 · P3: «US$ {precio} al mes» y la nota de impuestos.
- Issue #67, Notas (`issue.md:16`):
  - todo se prueba con respuestas simuladas;
  - lo no comprobado va a una tabla «por confirmar»;
  - el adaptador queda apagado sin sus variables;
  - sin dependencias nuevas;
  - lo genérico va al núcleo (ADR-045).
- ADR-034 (capa estructural propia; Lemon Squeezy preparado) · ADR-050 (lo externo se confirma al final, con la cuenta
  real) · ADR-045.
- RO-106 (los tres almacenes cumplen el mismo contrato) · RO-110 (el handler ya acota el cuerpo de
  `cobro/:proveedor/notificacion`) · RO-118 (no se agregan rutas) · RO-99 (lo nuevo va en pruebas nuevas).
- Referencia de la API: `capa_estructura_sass/referencias/lemonsqueezy-suscripciones.md` (recursos, firma, eventos,
  modo de prueba). Diseño: `capa_estructura_sass/01-diseno-construccion.md` §3 (línea 96: `idsProveedor? { flow?,
  lemonsqueezy? }`, `precioUsd?`) y §9.5.
- Bloque anterior de la tanda: `01-spec-RF-43.md` (bloque 6, Flow) también modifica `cobro/proveedor.ts`,
  `cobro/contrato.test-kit.ts` y `cobro/mercadopago.ts`. Este bloque se construye después, sobre lo que el bloque 6
  deje.
- Sin ⚠ en el mapa para RF-44.

## 3. Alcance
**SÍ**
- Adaptador `lemonsqueezy` en el núcleo:
  - `cobroFromEnv` lo elige con `CAPABASE_COBRO=lemonsqueezy` y sus variables; sin ellas usa el cobro manual y escribe
    una línea de aviso.
  - Pasa la batería de RF-18 en USD.
  - Contrata con un checkout y valida la firma de cada notificación.
  - Convierte pagos, rechazos, devoluciones y expiraciones en eventos.
  - Cambia de plan, cancela, reanuda y sincroniza.
- Batería de RF-18 con la moneda del adaptador: en CLP exige lo de hoy; en USD exige un monto en USD y no pide el total
  con IVA.
- Cobro y evento en `USD` sin neto ni IVA. Los avisos muestran el monto como «US$ 49.00».
- El primer pago calza con el intento de contratar; una renovación pasa al plan próximo cuando la variante pagada es la
  de ese plan.
- El plan guarda el id de su variante y `precioUsd`:
  - la consola los edita;
  - `GET plans` y `GET account` entregan `precioUsd` solo con Lemon Squeezy elegido;
  - con Lemon Squeezy, un plan sin precio o sin variante se cobra a mano.
- Perfil de facturación con `pais` y `nombreLegal`. Con Lemon Squeezy, contratar exige país, nombre legal, dirección y
  correo de facturación.
- Precio en dólares en `/precios`, en Plan y facturación y al contratar.
- Cobros en dólares:
  - se muestran en el historial y en la consola;
  - el resumen de la consola los suma aparte de los cobros en pesos;
  - el historial de la empresa informa la moneda de cada cobro.
- Tabla `POR_CONFIRMAR_LS` con lo que falta confirmar con la cuenta real.

**NO**
- La conversión de dólares a pesos y cualquier tipo de cambio: ninguna fuente lo pide.
- Mercado Pago, Flow y el cobro manual: siguen en CLP con IVA (`issue.md:38`). No se cambia su adaptador. Solo se
  exportan dos textos de `mercadopago.ts`, si el bloque 6 no lo hizo ya.
- Exención de `reanudar` en la batería: es del bloque 6 (RF-43 · P0). Lemon Squeezy sí reanuda.
- Rutas nuevas en `capabase_core/src/api/rutas.ts`:
  - `cobro/:proveedor/notificacion` y `cobro/:proveedor/vuelta` ya existen;
  - `procesarVuelta` no se implementa, porque la vuelta solo redirige (RF-18).
- El pago manual de la consola (RF-16): sigue en CLP.
- Facturas chilenas para estos cobros: Lemon Squeezy no emite factura chilena (referencia §«Qué es»).
- `anular` del adaptador:
  - un checkout sin pagar no cobra, así que `contratar` no anula nada con Lemon Squeezy;
  - lo que pase con un checkout viejo que se paga después va a §6 y a la tabla.
- Editar la Spec (`docs/_md/`), `capabase_core/README.md`, el brain o `railway.json`:
  - llevar la decisión P0 a RN-05, RF-15, RF-18 y RF-57 queda para el responsable (§7 P1);
  - las variables ya están en el diseño §15 (línea 603).
- Claves reales, modo de prueba de Lemon Squeezy, pago real y contraste de `POR_CONFIRMAR_LS` con la API viva: etapa
  final del responsable (plan `capa_estructura_sass/06-plan-cierre-tandas.md`, fila 6; aún sin spec, por eso no va con
  `→ #`).
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/lemonsqueezy.ts` | crear | adaptador, `POR_CONFIRMAR_LS`, `faltantesLemonSqueezy`, `lemonSqueezyFromEnv` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | `cobroFromEnv` elige `lemonsqueezy`; `EventoCobro.pago_confirmado` con `moneda: "CLP" \| "USD"`, `intento?` y `variante?`; `proveedorPara` con la variante |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | solo exportar `SIN_SUSCRIPCION_PAGADA` y `FIRMA_INVALIDA` si el bloque 6 no lo hizo |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | `ArnesContrato.moneda?: "CLP" \| "USD"` y las reglas de C11 |
| `capabase_core/src/cobro/aplicar.ts` | modificar | cobro USD sin neto ni IVA; montos de los avisos; pasa `intento` y `variante` |
| `capabase_core/src/cobro/contratar.ts` | modificar | perfil exigido según el proveedor elegido (C16) |
| `capabase_core/src/cobro/historial.ts` | modificar | `moneda` en cada ítem |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | `pagoConfirmado` calza por intento y variante (C13, C14) |
| `capabase_core/src/plataforma/planes.ts` | modificar | `idsProveedor.lemonsqueezy` y `precioUsd`: validar, guardar, entregar |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | `precioUsd` del plan y del plan próximo solo con Lemon Squeezy |
| `capabase_core/src/plataforma/consola.ts` | modificar | `ingresoMensualUsd` y `cobrosMesUsd`; `pais` y `nombreLegal` en el detalle |
| `capabase_core/src/cuentas/facturacion.ts` | modificar | `pais` y `nombreLegal`; campos exigidos según el proveedor |
| `capabase_core/src/types.ts` | modificar | `Plan`, `Cobro`, `CobroHistorial`, `PerfilFacturacion`, `ResumenPlataforma` |
| `capabase_core/src/client.ts` | modificar | tipo de la respuesta de `billingProfile` con `internacional?` |
| `capabase_core/src/engine/capabase.ts` | modificar | pasa el proveedor elegido a `cuentaDe`, al perfil y a `contratar` |
| `capabase_core/src/api/handler.ts` | modificar | `GET plans` con `precioUsd` solo con Lemon Squeezy (línea 457) |
| `capabase_core/test/cobro-lemonsqueezy.test.ts` | crear | C1–C10 |
| `capabase_core/test/cobro-contrato-moneda.test.ts` | crear | C11 |
| `capabase_core/test/cobro-usd.test.ts` | crear | C12–C20 |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | `formatoUSD` («US$ 49.00») y monto según moneda |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | modificar | precio en dólares en `/precios` |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | modificar | precio en dólares |
| `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` | modificar | precio en dólares |
| `capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx` | modificar | precio en dólares |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | modificar | resumen en dólares |
| `capa_estructura_sass/src/componentes/plan/historial-de-cobros.tsx` | modificar | monto según moneda |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | modificar | formulario internacional |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | modificar | pasa `internacional` |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | modificar | `perfilCompleto` internacional |
| `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx` | modificar | montos en dólares aparte |
| `capa_estructura_sass/src/plataforma/lista-cobros.tsx` | modificar | monto según moneda |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | modificar | monto según moneda; País y Nombre legal |
| `capa_estructura_sass/src/plataforma/lista-planes.tsx` | modificar | campos de variante y precio en dólares |
| `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` | crear | C21–C24 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx` | crear | C26, C27 |
| `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx` | crear | C25, C28, C29 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de ejemplo** (inventados; se usan en todos los criterios):
- **Despliegue:**
  - `LEMONSQUEEZY_API_KEY=ls_clave_prueba`
  - `LEMONSQUEEZY_STORE_ID=1234`
  - `LEMONSQUEEZY_WEBHOOK_SECRET=secreto_prueba`
  - `CAPABASE_APP_URL=https://app.prueba`
- **Empresa:** `org_1` «Empresa Prueba».
- **Planes:**
  - `estudio`: `precioMensual` «49000», `idsProveedor.lemonsqueezy` «111», `precioUsd` «49.00».
  - `profesional`: «99000», variante «222», `precioUsd` «99.00».
- **Suscripción de Lemon Squeezy:** `sub_1`.
- **Factura:** `inv_1`, `total` 4900 (centavos).

**Adaptador** (`capabase_core/test/cobro-lemonsqueezy.test.ts`, con `fetch` simulado y sin red)
- **C1** · Dado `CAPABASE_COBRO=lemonsqueezy` con las cuatro variables de ejemplo · Cuando se llama
  `cobroFromEnv(env)` · Entonces devuelve un proveedor con `id` «lemonsqueezy» y sin `console.warn`.
  - Sin `LEMONSQUEEZY_STORE_ID`, devuelve `id` «manual» con un solo `console.warn`, que contiene «CAPABASE_COBRO»,
    «LEMONSQUEEZY_STORE_ID» y «manual» y no contiene «ls_clave_prueba» ni «secreto_prueba».
  - `JSON.stringify` del adaptador no contiene «ls_clave_prueba» ni «secreto_prueba».
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C1 · se elige con sus variables y sin ellas cae a manual».
- **C2** · Dado el arnés de la batería con `moneda: "USD"` y el adaptador sobre el simulador · Cuando corre
  `probarContrato("RF-44 · Lemon Squeezy", arnes)` · Entonces sus seis casos pasan.
  - **Respuesta:** issue.md §Respuestas RF-44 · P0.
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › describe «RF-44 · Lemon Squeezy» (6 `it` en verde).
- **C3** · Dado el plan `estudio` y `org_1` · Cuando se llama `iniciar(org, plan)` · Entonces hace una sola petición
  `POST https://api.lemonsqueezy.com/v1/checkouts`.
  - Cabeceras de la petición:
    - `Authorization: Bearer ls_clave_prueba`;
    - `Accept` y `Content-Type` en `application/vnd.api+json`.
  - Cuerpo JSON:API, con `data.relationships.store.data.id` «1234» y `data.relationships.variant.data.id` «111».
  - `data.attributes.checkout_data.custom.org_id` es «org_1». `checkout_data.custom.intento` es un texto no vacío.
  - `data.attributes.product_options.redirect_url` es «https://app.prueba/api/cobro/lemonsqueezy/vuelta».
  - El cuerpo no trae ningún monto (`custom_price` ausente).
  - Devuelve `{ tipo: "redirigir", url: <data.attributes.url de la respuesta>, idExterno: <el mismo texto de custom.intento> }`.
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C3 · contratar crea un checkout con la variante y la empresa».
- **C4** · Dado un cuerpo de notificación válido · Cuando llega con `x-signature` ausente, con una firma de otro
  secreto, o con la firma buena y un byte del cuerpo cambiado · Entonces `procesarNotificacion` rechaza con `status` 401
  y no hace ninguna petición.
  - Con `x-signature` = HMAC-SHA256 hexadecimal del cuerpo crudo con «secreto_prueba», la notificación pasa a la consulta.
  - La comparación usa `timingSafeEqual` (Grep `timingSafeEqual` en `capabase_core/src/cobro/lemonsqueezy.ts` da al
    menos una línea).
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C4 · firma inválida 401 sin consultar».
- **C5** · Dado un `subscription_payment_success` firmado, con `meta.custom_data` `{ org_id: "org_1", intento: "int_1" }`
  y `data.id` «inv_1» (`attributes.subscription_id` «sub_1»), y un simulador que responde:
  - `GET /v1/subscription-invoices/inv_1` → `status` «paid», `total` 4900, `currency` «USD», `created_at`
    «2027-01-10T15:00:00Z»;
  - `GET /v1/subscriptions/sub_1` → `variant_id` 111.

  Cuando se procesa · Entonces hizo las dos peticiones `GET` y devuelve exactamente un `pago_confirmado`.
  - Campos: `orgId` «org_1», `idExterno` «inv_1», `monto` «49.00», `moneda` «USD», `fecha` «2027-01-10»,
    `periodo` «2027-01», `suscripcionExterna` «sub_1», `intento` «int_1», `variante` «111».
  - Con la factura en `status` «pending», devuelve `[]`.
  - **Respuesta:** issue.md §Respuestas RF-44 · P0 («el monto que informa Lemon Squeezy»).
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C5 · un pago se confirma consultando y queda en USD».
- **C6** · Dado un simulador cuya factura `inv_1` responde `status` «failed» o «refunded» · Cuando llega un
  `subscription_payment_failed` o un `subscription_payment_refunded` firmado de `inv_1` · Entonces:
  - el primero devuelve `pago_rechazado` con `idExterno` «inv_1:rechazado» y `motivo` «Lemon Squeezy rechazó el cobro»;
  - el segundo devuelve `pago_rechazado` con `idExterno` «inv_1:devuelto», `devuelto: true`, `monto` «49.00» y `motivo`
    = `MOTIVO_DEVUELTO` de `cobro/morosidad.ts`.
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C6 · rechazo y devolución».
- **C7** · Dado `sub_1` · Cuando llega un `subscription_cancelled` firmado y la consulta dice `status` «cancelled» ·
  Entonces devuelve `[]`.
  - Esa cancelación es la que pidió el admin y todavía se puede reanudar (RF-24).
  - Con `subscription_expired` y la consulta en `status` «expired», devuelve un `suscripcion_cancelada` con `orgId`
    «org_1», `suscripcionExterna` «sub_1» e `idExterno` «sub_1:expirada».
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C7 · cancelada se puede reanudar; expirada se informa».
- **C8** · Dada una suscripción con `suscripcionExterna` «sub_1» · Cuando se llaman `cambiarPlan(sus, profesional)`,
  `cancelar(sus)` y `reanudar(sus)` · Entonces cada uno hace una sola petición:
  - `cambiarPlan`: `PATCH /v1/subscriptions/sub_1` con `data.attributes.variant_id` 222 y `disable_prorations: true`;
  - `cancelar`: `DELETE /v1/subscriptions/sub_1`;
  - `reanudar`: `PATCH /v1/subscriptions/sub_1` con `data.attributes.cancelled: false`.

  Casos de error:
  - Sin `suscripcionExterna`, los tres rechazan con 409 «No encontramos una suscripción activa para cambiar. Vuelve a
    contratar un plan.» y no hacen ninguna petición.
  - `cambiarPlan` a un plan sin variante rechaza con 409 «Este plan es a convenir. Escríbenos para coordinar el cambio.»
    y no hace ninguna petición.
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C8 · cambiar, cancelar y reanudar».
- **C9** · Dada `sub_1` con una factura `inv_2` pagada, no notificada y de `total` 9900 · Cuando se llama
  `sincronizar(sus)` · Entonces devuelve, de esas respuestas:
  - con `GET /v1/subscription-invoices?filter[subscription_id]=sub_1`, el `pago_confirmado` de «inv_2» con `monto`
    «99.00» y `suscripcionExterna` «sub_1»;
  - con `GET /v1/subscriptions/sub_1` en `status` «expired», además un `suscripcion_cancelada`.
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C9 · sincronizar recupera un pago perdido».
- **C10** · Dado un simulador que responde 500 con el cuerpo «detalle interno» · Cuando se llama `cancelar(sus)` ·
  Entonces rechaza con un error.
  - El mensaje del error contiene «500» y no contiene «ls_clave_prueba» ni «detalle interno».
  - Cada petición del adaptador lleva `signal` (tope de 10 s, como `mercadopago.ts`).
  - **Verifica:** `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C10 · un error dice solo el status».

**Batería** (`capabase_core/test/cobro-contrato-moneda.test.ts`)
- **C11** · Dado un adaptador falso que cumple todo y un arnés `moneda: "USD"`:
  - el adaptador no manda monto al contratar ni al cambiar;
  - el pago informado es `{ monto: "49.00", moneda: "USD" }`.

  Cuando corren `casosContrato(arnes)` · Entonces los seis casos resuelven.
  - Si el pago informa `moneda` «CLP» o `monto` «49», el caso «notificación válida se confirma consultando y se aplica
    una vez» rechaza con un mensaje que contiene «USD».
  - El mismo adaptador falso con un arnés sin `moneda` falla en «contratar redirige», con el mensaje de hoy, que contiene
    «total con IVA».
  - `capabase_core/test/cobro-mercadopago.test.ts` y `capabase_core/test/cobro-contrato.test.ts` siguen en verde sin
    cambios.
  - **Respuesta:** issue.md §Respuestas RF-44 · P0 («La batería de RF-18 recibe la moneda del adaptador»).
  - **Verifica:** `capabase_core/test/cobro-contrato-moneda.test.ts` › «C11 · la batería exige la moneda del arnés».
    Además: `pnpm --filter @capabase/core exec vitest run test/cobro-mercadopago.test.ts test/cobro-contrato.test.ts`
    sale con código 0.

**Núcleo en dólares** (`capabase_core/test/cobro-usd.test.ts`; `Capabase` con `MemoryStore` y el adaptador sobre el simulador)
- **C12** · Dada `org_1` sin cobros · Cuando el aplicador aplica el `pago_confirmado` USD de C5 · Entonces queda un solo
  cobro.
  - Campos del cobro: `monto` «49.00», `moneda` «USD», `proveedor` «lemonsqueezy», sin las claves `neto` ni `iva`.
  - El aviso `pago_recibido` lleva `monto` «US$ 49.00».
  - Un `pago_confirmado` CLP de «58310» con `proveedor` «mercadopago» sigue guardando `moneda` «CLP», `neto` y `iva`.
  - **Respuesta:** issue.md §Respuestas RF-44 · P0 («sin desglose de IVA chileno»; «Mercado Pago y Flow no cambian»).
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C12 · cobro en dólares sin IVA».
- **C13** · Dada `org_1` en `prueba` con perfil internacional completo · Cuando el admin hace `POST account/subscribe
  { planId: "estudio" }` (responde `redirigir`) y luego se aplica un `pago_confirmado` con el `intento` que devolvió
  `iniciar`, `suscripcionExterna` «sub_1» y `variante` «111» · Entonces la suscripción queda:
  - `estado` «activa», `planId` «estudio» y `suscripcionExterna` «sub_1»;
  - con ese intento en `pagado: true`;
  - sin aviso `operador_pago_sin_plan`.

  Con `variante` «222», la suscripción no cambia y se emite `operador_pago_sin_plan` con `monto` «US$ 49.00».
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C13 · el primer pago calza con el intento y su variante».
- **C14** · Dada `org_1` `activa` con `proveedor` «lemonsqueezy», `suscripcionExterna` «sub_1», `planId` «estudio» y
  `planProximo` «profesional» · Cuando se aplica un `pago_confirmado` de «sub_1» con `variante` «222» · Entonces
  `planId` es «profesional» y no queda `planProximo`.
  - Con `variante` «111», `planId` sigue «estudio» y `planProximo` sigue «profesional».
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C14 · la renovación pasa al plan próximo por su variante».
- **C15** · Dado el proveedor elegido `lemonsqueezy` · Cuando el admin contrata:
  - un plan con variante «333» y `precioMensual` «»;
  - un plan con `precioMensual` «49000» y sin variante.

  Entonces las dos respuestas son `{ tipo: "instrucciones" }` y no se hace ninguna petición a Lemon Squeezy.
  - Con `estudio`, la respuesta es `redirigir`.
  - **Respuesta:** issue.md §Respuestas RF-44 · P1.
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C15 · sin precio o sin variante se cobra a mano».
- **C16** · Dado el proveedor elegido `lemonsqueezy` · Cuando el admin hace `PUT account/billing-profile` con `pais`
  «Uruguay», `nombreLegal` «Empresa Prueba LLC», `direccion` «Calle Falsa 123» y `correoFacturacion`
  «facturas@prueba.test», sin `rut`, `giro`, `comuna` ni `razonSocial` · Entonces responde 200.
  - Después `GET account/billing-profile` trae esos cuatro valores e `internacional: true`.
  - `POST account/subscribe { planId: "estudio" }` no responde 400. Con `pais` vacío, responde 400 «Completa los datos
    de facturación de tu empresa».
  - Con el proveedor `manual`, `GET` no trae la clave `internacional`. Ese mismo perfil de cuatro campos hace que
    `subscribe` responda 400 con ese texto.
  - **Respuesta:** issue.md §Respuestas RF-44 · P2.
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C16 · perfil internacional».
- **C17** · Dado un operador con sesión · Cuando hace `PATCH plataforma/plans/estudio` con `idsProveedor: { lemonsqueezy:
  "111" }` y `precioUsd: "49.00"` · Entonces responde 200 y `GET plataforma/plans` trae los dos valores en `estudio`.
  - `precioUsd` «49» o «49.5» responde 400 «Revisa el plan: el precio en dólares lleva punto y dos decimales, por
    ejemplo 49.00, o vacío».
  - `idsProveedor.lemonsqueezy` «abc» responde 400 «Revisa el plan: el id de la variante lleva solo dígitos, o vacío».
  - Los dos aceptan «».
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C17 · el plan guarda variante y precio en dólares».
- **C18** · Dado `estudio` con variante y `precioUsd` · Cuando se piden `GET plans` y `GET account` (`plan` y
  `planProximo`) · Entonces, con `lemonsqueezy` elegido, `estudio` trae `precioUsd` «49.00».
  - Con `manual` o `mercadopago`, no trae la clave `precioUsd`.
  - En ningún caso trae `idsProveedor`.
  - **Respuesta:** issue.md §Respuestas RF-44 · P3.
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C18 · el precio en dólares sale solo con Lemon Squeezy».
- **C19** · Dadas dos empresas `activa`:
  - una con `proveedor` «mercadopago» y plan de `precioMensual` «49000»;
  - otra con `proveedor` «lemonsqueezy» y plan `estudio`.

  Y cobros `pagado` del mes en curso: «58310» CLP, «49.00» USD y «1.00» USD · Cuando el operador pide `GET
  plataforma/summary` · Entonces:
  - `ingresoMensual` es «49000» y `equalDecimals(ingresoMensualUsd, "49.00")`;
  - `cobrosMes` es «58310» y `equalDecimals(cobrosMesUsd, "50.00")`.

  Sin empresas ni cobros de Lemon Squeezy, la respuesta no trae `ingresoMensualUsd` ni `cobrosMesUsd`.
  - **Respuesta:** issue.md §Respuestas RF-44 · P0 («la consola suma cada moneda por separado»).
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C19 · el resumen suma cada moneda aparte».
- **C20** · Dada `org_1` con un cobro USD «49.00» y uno CLP «58310» · Cuando el admin pide `GET account/payments` ·
  Entonces cada ítem trae su `moneda` («USD» y «CLP»).
  - **Verifica:** `capabase_core/test/cobro-usd.test.ts` › «C20 · el historial dice la moneda».

**Pantallas** (vitest con Testing Library; props o SDK simulado)
- **C21** · Dado en `/precios` el plan `estudio` con `precioUsd` «49.00» · Cuando se dibuja su tarjeta · Entonces:
  - se ven «US$ 49.00 al mes» y «Los impuestos de tu país se calculan al pagar.»;
  - no se ven «+ IVA» ni «$49.000».

  Sin `precioUsd`, la tarjeta muestra «$49.000» y «+ IVA», como hoy.
  - **Respuesta:** issue.md §Respuestas RF-44 · P3.
  - **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` › «C21 · precios en dólares».
- **C22** · Dado el plan `estudio` con `precioUsd` «49.00» · Cuando se dibujan `PlanActual`, el selector de planes y el
  diálogo de cambiar plan · Entonces cada uno muestra «US$ 49.00 al mes» y la nota «Los impuestos de tu país se
  calculan al pagar.», y no muestra «+ IVA».
  - **Respuesta:** issue.md §Respuestas RF-44 · P3.
  - **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` › «C22 · Plan y facturación en dólares».
- **C23** · Dado el diálogo de contratar con `estudio` (`precioUsd` «49.00») y el perfil completo · Cuando se abre ·
  Entonces no muestra las filas «Neto mensual», «IVA» ni «Total mensual».
  - Muestra una fila «Precio» con «US$ 49.00 al mes» y la nota «Los impuestos de tu país se calculan al pagar.».
  - Mientras contrata, el botón sigue la Regla D como hoy.
  - **Respuesta:** issue.md §Respuestas RF-44 · P3.
  - **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` › «C23 · contratar en dólares».
- **C24** · Dado un historial con un cobro `{ monto: "49.00", moneda: "USD" }` y otro `{ monto: "49000", moneda: "CLP" }` ·
  Cuando se dibuja `HistorialDeCobros` · Entonces se ven «US$ 49.00» y «$49.000».
  - **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` › «C24 · historial con dos monedas».
- **C25** · Dados:
  - un resumen con `ingresoMensual` «49000», `ingresoMensualUsd` «49», `cobrosMes` «58310» y `cobrosMesUsd` «50»;
  - una lista de cobros de la consola y un detalle de empresa con un cobro USD «49.00».

  Cuando se dibujan · Entonces el indicador «Ingreso mensual recurrente» muestra «$49.000 · US$ 49.00».
  - «Cobros del mes» muestra «$58.310 · US$ 50.00».
  - El cobro USD se ve «US$ 49.00» en la lista y en el detalle.
  - Sin las claves USD, los indicadores muestran solo «$49.000» y «$58.310».
  - **Respuesta:** issue.md §Respuestas RF-44 · P0.
  - **Verifica:** `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx` › «C25 · consola con dos monedas».
- **C26** · Dada la página Empresa con `billingProfile` que responde `internacional: true` · Cuando se dibuja · Entonces
  el formulario de facturación tiene los campos «País», «Nombre legal», «Dirección» y «Correo de facturación».
  - No tiene «RUT», «Giro», «Comuna» ni «Razón social».
  - Al guardar, `saveBillingProfile` recibe `pais`, `nombreLegal`, `direccion` y `correoFacturacion`.
  - En vuelo, el botón está deshabilitado y dice «Guardando…».
  - Si `saveBillingProfile` rechaza con `TypeError("fetch failed")`, se ve «No hay conexión con el servidor. Revisa tu
    conexión e inténtalo de nuevo.» y el botón vuelve a estar habilitado.
  - Sin `internacional`, el formulario muestra los seis campos de hoy.
  - **Respuesta:** issue.md §Respuestas RF-44 · P2.
  - **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx` › «C26 ·
    formulario internacional».
- **C27** · Dado Plan y facturación con un perfil `internacional: true` que tiene país, nombre legal, dirección y correo,
  y RUT, giro y comuna vacíos · Cuando el admin abre contratar `estudio` · Entonces el diálogo muestra el resumen
  (C23), no el aviso de completar los datos de facturación.
  - **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx` › «C27 ·
    el perfil internacional deja contratar».
- **C28** · Dado el detalle de empresa de la consola con `facturacion.pais` «Uruguay» y `nombreLegal` «Empresa Prueba
  LLC» · Cuando se dibuja · Entonces muestra «País» con «Uruguay» y «Nombre legal» con «Empresa Prueba LLC».
  - **Verifica:** `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx` › «C28 · detalle con perfil internacional».
- **C29** · Dado el formulario de plan de la consola · Cuando el operador escribe «111» en «Id de la variante en Lemon
  Squeezy» y «49.00» en «Precio en dólares» y guarda · Entonces la llamada de guardar recibe `idsProveedor: {
  lemonsqueezy: "111" }` y `precioUsd: "49.00"`.
  - El campo de precio tiene la ayuda «Solo para mostrar. Con punto y dos decimales, por ejemplo 49.00.».
  - **Verifica:** `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx` › «C29 · la consola edita variante y precio en dólares».
- **C30** · Dado el diff del PR · Cuando se corre `git diff origin/dev...HEAD -- package.json capabase_core/package.json
  capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` · Entonces la salida está vacía (sin
  dependencias nuevas, `issue.md:16`).
  - **Verifica:** ese comando, con salida vacía.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado alto.** Lo suben:
  - `capabase_core/src/cobro/**`: «cobro y notificaciones de pago de todos los SaaS» (`riesgo.reglas_proyecto` de
    `factory.config.json`);
  - `capabase_core/src/engine/capabase.ts` y `capabase_core/src/api/handler.ts` (skill `reglas-proyecto`);
  - `capabase_core/src/plataforma/suscripciones.ts`: estados de la cuenta (skill `plataforma-datos`).
- **Riesgo · escrituras irreversibles en el proveedor.** Crear un checkout, cambiar de variante, cancelar y reanudar
  serían irreversibles en una cuenta real. Aquí solo corren contra `fetch` simulado, sin red ni claves (ADR-050). Ningún
  test lee `.env*` ni Doppler.
- **Riesgo · datos.** Registros nuevos que duran:
  - cobros con `moneda` «USD»;
  - planes con `idsProveedor` y `precioUsd`;
  - perfiles con `pais` y `nombreLegal`.

  Se guardan con los tres almacenes por su contrato (RO-106). Un dato viejo sin esos campos se lee como hoy: CLP, sin
  variante, sin país.
- **Riesgo · checkout viejo pagado tarde.** Sin `anular`, un checkout que se abandonó y se paga después llega con su
  `intento`. Si ese intento sigue anotado y la variante calza, activa su plan, igual que un intento anulado de Mercado
  Pago (RF-18). Va a la tabla.
- **Riesgo · Spec desfasada.** La respuesta P0 cambia lo que dicen RN-05 (solo CLP), RF-15, RF-18 («los montos siguen
  RN-05») y RF-57 (IVA en todo cobro). Esta tarea no edita la Spec (§3 NO). Ver §7 P1.
- **S1 · Quiénes son «estos clientes».** `CAPABASE_COBRO` elige un solo proveedor por despliegue (RF-18). Por eso el
  perfil internacional y el precio en dólares valen para toda empresa de un despliegue con `lemonsqueezy` activo.
- **S2 · Activo** = `CAPABASE_COBRO=lemonsqueezy` con `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`,
  `LEMONSQUEEZY_WEBHOOK_SECRET` (RF-44) y `CAPABASE_APP_URL`. La cuarta variable es la misma que exige Mercado Pago para
  su vuelta (`mercadopago.ts:99`).
- **S3 · Calce del primer pago.** La suscripción de Lemon Squeezy nace al pagar, así que `iniciar` no conoce su id:
  - `iniciar` pone un id propio en `checkout_data.custom.intento` y lo devuelve como `idExterno`, que `contratar` anota;
  - la notificación firmada devuelve ese `intento` (referencia §Webhooks, «Los datos propios del checkout … vuelven en
    la metadata»);
  - el intento calza por ese id y por la variante del plan, no por el monto, porque el monto en USD incluye los
    impuestos del país (P3, nota);
  - al calzar, `suscripcionExterna` pasa a ser el id real de Lemon Squeezy.
- **S4 · Renovación.** Con Lemon Squeezy, el plan próximo rige cuando se paga su variante (RF-24: «rige desde el próximo
  período»). En Mercado Pago lo decide el monto.
- **S5 · Cambiar sin prorrateo** = `disable_prorations: true` (RF-24 «sin prorrateo»). Va a la tabla.
- **S6 · `subscription_cancelled` no es `suscripcion_cancelada`.** En Lemon Squeezy, la cancelación del admin queda
  vigente hasta el fin del período y se puede reanudar (referencia §API). Informarla como cancelada en la pasarela
  bloquearía `POST account/resume` (`cobro/cambios.ts:81-84`). Solo `expired` la informa (RF-23).
- **S7 · Formato del dólar.**
  - `precioUsd` y los montos USD son texto canónico con punto y dos decimales («49.00»).
  - Los centavos enteros de Lemon Squeezy se pasan a ese texto sin punto flotante (skill `reglas-proyecto`, Montos).
  - En pantalla y en avisos van como «US$ 49.00», con el mismo prefijo que P3.
  - La consola junta las dos monedas en el mismo indicador («$49.000 · US$ 49.00»), sin rótulos nuevos.
- **S8 · Textos que la Spec no fija.** Salen del patrón vecino y el responsable los corrige en la revisión:
  - motivo «Lemon Squeezy rechazó el cobro» (patrón de `mercadopago.ts:92`);
  - los dos 400 de C17 (patrón «Revisa el plan: …» de `planes.ts:79`);
  - rótulos «País» y «Nombre legal» (palabras de RF-44);
  - fila «Precio» del diálogo de contratar;
  - campos de la consola «Id de la variante en Lemon Squeezy» y «Precio en dólares», con su ayuda.

  Los 409 de C8 y los mensajes de conexión se reutilizan tal cual.
- **S9 · Plan sin variante con Lemon Squeezy** = cobro manual, la misma regla de RN-07 para un plan sin precio. Así no
  hace falta un texto nuevo.

**Por confirmar con la cuenta real** (`POR_CONFIRMAR_LS` en `lemonsqueezy.ts`; la revisa el responsable en la etapa final):

| Dato | Supuesto para construir | Si no se cumple |
|---|---|---|
| `meta.custom_data` llega también en `subscription_payment_*` y `subscription_expired` | sí | el `orgId` sale de la suscripción consultada (`sincronizar` ya lo tiene) |
| Factura: `total` en centavos, `currency`, `status` (`paid`, `pending`, `failed`, `refunded`) | así | se cambia solo la tabla |
| Filtro `filter[subscription_id]` de `GET /v1/subscription-invoices` | existe | `sincronizar` pagina las facturas de la tienda |
| `PATCH` con `variant_id` y `disable_prorations` cobra el nuevo precio desde la próxima renovación | sí | se cambia el atributo en la tabla |
| `PATCH` con `cancelled: false` reanuda antes del fin del período | sí | se cambia el atributo en la tabla |
| Estados `cancelled` (reanudable) y `expired` (terminada) de la suscripción | así | se cambia solo la tabla |
| `product_options.redirect_url` del checkout | existe | sin vuelta: Lemon Squeezy muestra su propio recibo |

## 7. Preguntas abiertas
- P1 · La respuesta RF-44 · P0 contradice el texto vigente de RN-05, RF-15, RF-18 y RF-57 en la Spec. ¿Llevas a la
  Spec el texto propuesto en la vuelta anterior?
  - RN-05: «… salvo los cobros de Lemon Squeezy (RF-44), en USD con punto y dos decimales; nunca se suman entre monedas».
  - RF-18: «la batería recibe la moneda del adaptador».
  - RF-57: «… salvo Lemon Squeezy, que no guarda neto ni IVA».
  - RF-15: «… por moneda».

  **Bloquea:** no (se construye con la respuesta, que es la decisión del responsable) · **Se resuelve con:** un PR a
  `docs/_md/` del responsable; `issue.md:38`.
- P2 · ¿Los textos de S8 quedan así? · **Bloquea:** no · **Se resuelve con:** la revisión del PR (`issue.md:16`, «el
  supuesto más simple, escrito en la spec»).

## 8. Fuera de la Spec
- Mostrar el precio en dólares a empresas de un despliegue que cobra con otro proveedor, o elegir el proveedor por
  empresa: RF-18 elige uno por despliegue.
- Recibos o facturas propias para los cobros en dólares: Lemon Squeezy los emite como comerciante registrado
  (referencia §«Qué es»).
- Traducir los motivos de rechazo de Lemon Squeezy a texto para el cliente: RF-44 no lo pide.
