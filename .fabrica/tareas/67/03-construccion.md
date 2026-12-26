# Construcción · tarea 67 · bloque 7/8 (RF-44 Lemon Squeezy) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/lemonsqueezy.ts | A | Adaptador (`moneda: "USD"`): checkout con tienda, variante, `custom.org_id` e `intento`, sin monto. Firma `x-signature` HMAC-SHA256 hex con `timingSafeEqual` y 401 `FIRMA_INVALIDA`. La notificación consulta la factura y la suscripción. `cancelled` no se informa; `expired` sí. Cambiar sin prorrateo, cancelar, reanudar y sincronizar paginado. `AbortSignal.timeout(10_000)` en cada llamada; un error dice solo el status. También `POR_CONFIRMAR_LS` (la tabla de §6), `faltantesLemonSqueezy`, `lemonSqueezyFromEnv`, `cobraEnUsd` y `centavosAUsd` (sin punto flotante). |
| capabase_core/src/cobro/proveedor.ts | M | `cobroFromEnv` elige `lemonsqueezy` y avisa con los nombres de las variables que faltan. `EventoCobro.pago_confirmado` con `moneda: "CLP" \| "USD"`, `intento?` y `variante?`. `ProveedorCobro.moneda?: "USD"`. `proveedorPara`: con pasarela USD, un plan sin variante va a manual. `idEnProveedor`. |
| capabase_core/src/cobro/mercadopago.ts | M | Solo `export` de `FIRMA_INVALIDA`; `SIN_SUSCRIPCION_PAGADA` ya estaba exportado. |
| capabase_core/src/cobro/cambios.ts | M | Solo `export` de `PLAN_A_CONVENIR`, para el 409 de C8 sin reescribir el texto. Está en §4 de otra spec de la tanda (CE1 no lo marca). |
| capabase_core/src/cobro/contrato.test-kit.ts | M | `ArnesContrato.moneda?`. En USD no se pide el total con IVA (contratar y cambiar) y se exige un pago `USD` con punto y dos decimales («…USD…» en el mensaje). Sin `moneda`, todo igual que hoy. |
| capabase_core/src/cobro/aplicar.ts | M | Un cobro USD sin `neto` ni `iva`. Avisos `pago_recibido` y `operador_pago_sin_plan` con «US$ 49.00» (`montoAviso`). Pasa `intento`, `variante` y `varianteDe` a `pagoConfirmado`. |
| capabase_core/src/cobro/contratar.ts | M | Perfil exigido según el proveedor elegido (`internacional` con USD). El intento USD anota `precioUsd` como monto. |
| capabase_core/src/cobro/historial.ts | M | `moneda` en cada ítem cuando la empresa tiene algún cobro USD (ver Desvíos). |
| capabase_core/src/plataforma/suscripciones.ts | M | `pagoConfirmado`: busca el intento por `intento` (si viene) y calza por variante (`varianteDe`) en vez de por monto; la renovación pasa al plan próximo por su variante; la pagada pasa a ser la `suscripcionExterna` real. Sin `variante`, igual que hoy. |
| capabase_core/src/plataforma/planes.ts | M | `idsProveedor.lemonsqueezy` (dígitos o «») y `precioUsd` (punto y dos decimales o «»): se validan con los dos 400 de C17, se guardan y la consola los ve (`planDeCatalogo`). `planParaEmpresa` entrega `precioUsd` solo con `usd` y nunca `idsProveedor`. `planesVisibles(store, { usd })`. |
| capabase_core/src/plataforma/cuenta.ts | M | `plan` y `planProximo` pasan por `planParaEmpresa` (`precioUsd` solo con pasarela USD elegida). |
| capabase_core/src/plataforma/consola.ts | M | Resumen: empresas `activa` con `proveedor` lemonsqueezy suman `precioUsd` en `ingresoMensualUsd`; cobros USD van a `cobrosMesUsd`. Sin ninguna de las dos cosas, sin las claves. El detalle ya entrega `pais` y `nombreLegal` tal como se guardaron. |
| capabase_core/src/cuentas/facturacion.ts | M | `pais` y `nombreLegal` se guardan y leen solo si traen algo (o siempre con `internacional`). `leerPerfil` y `exigirPerfilCompleto` aceptan `{ internacional }`. |
| capabase_core/src/types.ts | M | `Plan.idsProveedor?`, `Plan.precioUsd?`, `Cobro.moneda` con USD, `CobroHistorial.moneda?`, `ResumenPlataforma.*Usd?`, `PerfilFacturacion.pais?` y `nombreLegal?`, `RespuestaPerfilFacturacion`. |
| capabase_core/src/client.ts | M | `billingProfile` tipado con `RespuestaPerfilFacturacion`. Exporta `SIN_CONEXION` (el texto que ya usaba `send`) y `ROTULOS_PERFIL_INTERNACIONAL` («País», «Nombre legal»). |
| capabase_core/src/engine/capabase.ts | M | `billingProfile` pasa `internacional` según el proveedor elegido. `cuentaDe` y `contratar` ya recibían el cobro y el proveedor elegido. |
| capabase_core/src/api/handler.ts | M | `GET plans` con `usd` según el proveedor elegido. |
| capa_estructura_sass/src/lib/formato.ts | M | `formatoUSD` («US$ 49.00», sin número), `formatoMonto(monto, moneda)`, `NOTA_IMPUESTOS_USD` y `precioEnDolares(plan)`. |
| capa_estructura_sass/src/publico/tarjeta-plan.tsx | M | «US$ 49.00 al mes» con la nota, en vez de «+ IVA», si el plan trae `precioUsd`. |
| capa_estructura_sass/src/componentes/plan/plan-actual.tsx | M | Ídem. |
| capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx | M | Ídem. |
| capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx | M | Cada plan en dólares y una nota bajo los dos. |
| capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx | M | Con dólares, una fila «Precio» y la nota en vez de neto, IVA y total. La Regla D no cambia. |
| capa_estructura_sass/src/componentes/plan/historial-de-cobros.tsx | M | `formatoMonto` en la tabla y en las tarjetas. |
| capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx | M | Prop `internacional`: el formulario muestra País, Nombre legal, Dirección y Correo de facturación. |
| capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx | M | Lee `internacional` del perfil y no lo reenvía al guardar. Un `TypeError` de `saveBillingProfile` sale con `SIN_CONEXION` del SDK. |
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | `perfilCompleto` con la regla internacional. |
| capa_estructura_sass/src/plataforma/resumen-plataforma.tsx | M | «$49.000 · US$ 49.00» cuando vienen las claves USD. |
| capa_estructura_sass/src/plataforma/lista-cobros.tsx | M | `formatoMonto` según la moneda. |
| capa_estructura_sass/src/plataforma/detalle-empresa.tsx | M | `formatoMonto` en cobros. País y Nombre legal si el perfil los trae. |
| capa_estructura_sass/src/plataforma/lista-planes.tsx | M | Campos «Id de la variante en Lemon Squeezy» y «Precio en dólares» (con la ayuda de C29) y su validación. |
| capa_estructura_sass/src/plataforma/controlador.ts | M | **Fuera de §4** (aviso de 02-pruebas.md): `BorradorPlan.idsProveedor?` y `precioUsd?`, y `guardarPlan` los envía solo si vienen. |

## Criterios → test que lo cubre
Verde en local:
- `capabase_core`: `pnpm exec vitest run test/cobro-lemonsqueezy.test.ts test/cobro-contrato-moneda.test.ts test/cobro-usd.test.ts` → 26/26.
- `capa_estructura_sass`: `pnpm exec vitest run src/componentes/plan/precio-usd.test.tsx src/contenedores/configuracion/pagina-empresa-internacional.test.tsx src/plataforma/moneda-usd.test.tsx` → 9/9.

| Cn | Test |
|---|---|
| C1 | cobro-lemonsqueezy › «C1 · se elige con sus variables y sin ellas cae a manual» |
| C2 | cobro-lemonsqueezy › describe «RF-44 · Lemon Squeezy» (6 `it`) y «C2 · la batería en USD…» |
| C3 | «C3 · contratar crea un checkout con la variante y la empresa» |
| C4 | «C4 · firma inválida 401 sin consultar» |
| C5 | «C5 · un pago se confirma consultando y queda en USD» |
| C6 | «C6 · rechazo y devolución» |
| C7 | «C7 · cancelada se puede reanudar; expirada se informa» |
| C8 | «C8 · cambiar, cancelar y reanudar» |
| C9 | «C9 · sincronizar recupera un pago perdido» |
| C10 | «C10 · un error dice solo el status» |
| C11 | cobro-contrato-moneda › «C11 · la batería exige la moneda del arnés». `test/cobro-mercadopago.test.ts` y `test/cobro-contrato.test.ts` siguen en verde: la suite del núcleo da 1444/1444. |
| C12–C20 | cobro-usd › «C12» … «C20» |
| C21–C24 | precio-usd.test.tsx › «C21» … «C24» |
| C25, C28, C29 | moneda-usd.test.tsx |
| C26, C27 | pagina-empresa-internacional.test.tsx |
| C30 | `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` → salida vacía; sin cambios locales en esos archivos |

Además:
- Suites completas: núcleo 121 archivos y 1444 pruebas; paquete 63 y 333; jurídico 42 y 169; genérico 6 y 14. Todo en verde.
- `pnpm typecheck` sale 0 en los cuatro paquetes.
- `pnpm brain:check` da 0 errores.
- `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **controlador.ts fuera de §4.** C29 lo exige. `alcance.mjs verificar 67` marca CE1 por este archivo, y además por `contenedor.tsx` y `tareas-resumen-mensual.test.ts`, que vienen de bloques anteriores. Hay que sumarlo a §4.
- **`moneda` en el historial solo si la empresa tiene un cobro USD.** `capabase_core/test/historial-cobros.test.ts` (C2, líneas 98, 136 y 210) exige con `toEqual` los ítems sin `moneda` (RO-99). Sin la clave, la pantalla lee CLP. C20 se cumple.
- **«País» y «Nombre legal» salen del SDK** (`ROTULOS_PERFIL_INTERNACIONAL`). Con el literal en el paquete, `capa_estructura_sass/src/paquete.test.ts` C19 falla: su filtro de rubro `\blegal` (ADR-045) toma «Nombre legal» como término jurídico. El texto en pantalla es el de RF-44 y C26/C28.
- **`SIN_CONEXION` exportado del SDK.** C26 rechaza el `saveBillingProfile` simulado con `TypeError`, y `mensajeDeError` pasa el mensaje tal cual. La página Empresa traduce ese corte con el texto canónico, sin tocar `use-accion.ts`.
- **Sin cambios en `CLAUDE.md` ni en las reglas.**

## Notas fuera de alcance (FA-128)
- El diálogo de contratar con el perfil incompleto dice «Necesitamos la razón social, el RUT, el giro…» también con Lemon Squeezy. La Spec no fija un texto internacional y no se inventó: queda para el responsable.
- `operador_pago_devuelto` de un cobro USD devuelto sigue con «$» y `formatNumber`, porque `pago_rechazado` no trae moneda. La spec solo pide `pago_recibido` y `operador_pago_sin_plan`.
- La descripción «Los usamos para emitir tus facturas» de la tarjeta de facturación no cambia en el modo internacional. Lemon Squeezy emite sus propios recibos.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno del candado. Fuera del candado: el filtro `\blegal` de `paquete.test.ts` C19 choca con el rótulo «Nombre legal» de RF-44. Propongo que el responsable decida si el filtro admite «nombre legal» o si el rótulo vive en el SDK, como quedó.
