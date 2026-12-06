# Construcción · tarea 22 · bloque 1/6 (RF-18, RF-19, RF-20) · vuelta 1
Estado: LISTA

Verificado en la nube: `pnpm exec vitest run` de los 7 archivos de la etapa 2 → 109 de 110 en verde (falla solo
`cobro-manual` › C7, ver «Tests que creo mal»); `pnpm --filter @capabase/core test` → 508 de 510 (las dos de abajo);
`pnpm --filter @capabase/core typecheck` y `pnpm typecheck` (los 3 paquetes) → código 0; pruebas del jurídico → 3 de 3;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` → 0 («SIN PLANTILLAS»).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/proveedor.ts | A | RF-18: `ProveedorCobro`, `EventoCobro`, `NotificacionCobro`, `InicioCobro`, `cobroFromEnv` (manual por omisión; otro valor → manual y un `console.warn` que nombra `CAPABASE_COBRO`, nunca un valor) y `proveedorPara` (plan sin precio → manual) |
| capabase_core/src/cobro/manual.ts | A | RF-18 + RF-20: adaptador `manual`; `iniciar` lee `CAPABASE_COBRO_INSTRUCCIONES` al contratar o «Te contactaremos para coordinar el pago.»; lo demás sin `fetch` |
| capabase_core/src/cobro/aplicar.ts | A | RF-18 + RF-20: `AplicadorCobro`, único que abre `eventos_cobro`; registra antes de los efectos (comentario del riesgo de datos); cobro pagado salvo el del operador; `pago_recibido` con `$49.000` y «diciembre de 2026»; `cuenta_reactivada` al salir de impago o cancelación; `pago_fallido` con el plan próximo |
| capabase_core/src/cobro/contrato.test-kit.ts | A | RF-18: `casosContrato(arnes)` (seis casos en su orden) y `probarContrato`; único archivo de `src` que importa `vitest`; arnés con los nombres que fijó 02-pruebas.md |
| capabase_core/src/cobro/contratar.ts | A | RF-20 + RF-19: orden fijo correo → plan → facturación → plan contratado → miembros → `iniciar` → `planProximo` → aviso `operador_pago_manual` (solo manual; período propio por pedido) |
| capabase_core/src/cuentas/facturacion.ts | A | RF-19: `leerPerfil`, `guardarPerfil` (`isValidRut`/`formatRut` de `util/chile`, expresión de correo del núcleo), `exigirPerfilCompleto` (400 único) y `sinPerfil` |
| capabase_core/src/cuentas/invitaciones.ts | M | RF-19: `aceptar` devuelve la sesión con `sinPerfil(org)` |
| capabase_core/src/plataforma/suscripciones.ts | M | RF-18/RF-20: `pagoConfirmado` (período, proveedor, plan próximo, estado; la suspensión del operador manda), `pagoRechazado` (no desde `suspendida`) y `fijarPlanProximo`, cada uno en un solo `update`; `unMesDespues` (último día del mes si el día no existe) |
| capabase_core/src/plataforma/limites.ts | M | RF-20: `exigirMiembrosParaPlan` con el único texto «Quita personas antes de cambiar a este plan», exportada para RF-24 |
| capabase_core/src/plataforma/acciones.ts | M | RF-20: `payments` aplica el cobro creado como `pago_confirmado` de `manual`; exporta `enlaceApp` y `PANTALLA_PLAN` para no duplicarlos (FA-125) |
| capabase_core/src/plataforma/cobros.ts | M | RF-20: el comentario de `registrarPago` deja de decir «No cambia la suscripción» |
| capabase_core/src/types.ts | M | `Suscripcion.proveedor?`, `Suscripcion.planProximo?`, `Cobro.idExterno?`, `PerfilFacturacion` con los seis campos, `Org.perfilFacturacion?` |
| capabase_core/src/avisos/avisos.ts | M | RF-18: `periodoTexto` opcional (variable `{periodo}` distinta del período de la clave); RF-20: destinatario `operadores` (activos, por la función que pasa el motor), `Aviso.operadorId`, reintento horario y desde la consola por `operadorId` con «El operador ya no está activo» |
| capabase_core/src/util/chile.ts | M | RF-18: `formatMonthLong` («2026-12» → «diciembre de 2026») con el `MONTHS` que ya existía |
| capabase_core/src/engine/capabase.ts | M | solo cableado: `CapabaseConfig.cobro?`, `app.cobro` (`proveedor`, `proveedorPara`, `aplicar`), operadores para `Avisos`, `aplicarCobro` para la consola, `subscribe`, `billingProfile`, `saveBillingProfile`; `register`, `login`, `sessionWithId` (también soporte) y `updateSettings` sin `perfilFacturacion` |
| capabase_core/src/api/rutas.ts | M | `pub` `POST cobro/:proveedor/notificacion`, `GET`/`POST cobro/:proveedor/vuelta`; `emp` `POST account/subscribe`, `GET`/`PUT account/billing-profile` |
| capabase_core/src/api/handler.ts | M | acciones de las seis rutas; las de cobro dan 404 «Ruta no encontrada» si `:proveedor` no es el elegido o es `manual`; la vuelta responde 303 a `CAPABASE_APP_URL` + `/configuracion/plan?pago=confirmando` |
| capabase_core/test/aislamiento/casos-facturacion.ts | A | RF-19 C17: casos GET/PUT (propios), `sembrar` con el perfil de A marcado con su nombre y `fotoA` |
| capabase_core/test/aislamiento/casos-contratar.ts | A | RF-20 C22: caso `POST account/subscribe`; `sembrar` da perfil a B para que llegue al 200; `fotoA` con la suscripción de A |

## Criterios → test que lo cubre
- RF-18 · C1–C21, C26 → `capabase_core/test/cobro-proveedor.test.ts` › «C1 …» a «C21 …», «C26 …» (verde)
- RF-18 · C22 → `aislamiento.test.ts` › «C1 · RUTAS…» y «C10 · …» (verde, FileStore y PostgresStore) y `cobro-proveedor.test.ts` › «C22 …» (verde)
- RF-18 · C23–C25 → `cobro-contrato.test.ts` › «C23», «C24», «C25» (verde); la salida verbose lista bajo «ensayo bueno» los seis nombres en orden
- RF-18 · C27, RF-19 · C19, RF-20 · C23 → `pnpm --filter @capabase/core test` (2 rojos, ver abajo) y `typecheck` (0)
- RF-19 · C1–C16, C18 → `facturacion.test.ts` (verde)
- RF-19 · C17 → `aislamiento.test.ts` › C4, C7, C8 con `aislamiento/casos-facturacion.ts` (verde)
- RF-20 · C1–C6, C8–C22 → `cobro-manual.test.ts` (verde); C7 rojo por la prueba (ver abajo)
- RF-20 · C22 → `aislamiento.test.ts` › C4, C5, C8 con `aislamiento/casos-contratar.ts` (verde)
- RF-20 · C23 → `consola-acciones.test.ts` › «C9 · registrar un pago manual» (espera `activa`, verde) e `integracion-consola.test.ts` › C21 (verde)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `MemoryStore.insert` no lanza «Duplicado» con un id repetido (sí `FileStore` y `PostgresStore`): `aplicar.ts` mira primero con `get` y después inserta (el mismo patrón de `Avisos.crear`). Con `MemoryStore` dos llamadas exactamente a la vez podrían aplicar dos veces; C5 lo prueba en los dos stores reales.
- `aplicar.ts` escribe el monto del aviso en dos líneas (`importe` y `formatNumber(importe)`): `formatNumber(` contiene `Number(` y C16 prohíbe una línea con `monto` y `Number(`. `formatNumber` trabaja sobre el texto (solo pone el separador de miles), no convierte a número.
- `suscripcion_cancelada` sin `idExterno` (así lo aplica la spec de RF-23 en el bloque 3) se registra con un id propio, sin deduplicar; su efecto es del bloque 3.
- La clave de `pago_fallido` usa como período el id del evento (`<proveedor>:<idExterno>`), como `cuenta_reactivada` (S10); la spec no la fija para este bloque.
- `register` también entrega la sesión sin `perfilFacturacion` (la spec nombra login, me, settings, aceptar y soporte; una empresa recién creada no tiene perfil, así que no cambia nada visible).

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/cobro-manual.test.ts` › «C7 · solo un admin contrata»: abre la sesión de soporte con `POST plataforma/orgs/:id/impersonate` **antes** del bucle y después exige `w.enviar` sin llamadas en `sinEfectos`; ese ingreso envía el correo `soporte_ingreso` a la admin (RF-17, no se puede apagar), así que falla en la primera vuelta («editor») con la llamada «Ingreso de soporte en tu cuenta» para `admin@prueba.test`, que no viene de contratar. Propongo hacer `w.enviar.mockClear()` después del `impersonate` (o comparar contra las llamadas de antes del bucle).
- `capabase_core/test/integracion-cuentas.test.ts` › «C10 · RUTAS trae las rutas de toda la tanda con su marca» (tanda #18, no es de la etapa 2 ni está en §4): fija la lista **exacta** de rutas públicas y RF-18 obliga a sumar las tres `cobro/:proveedor/*` (C22). Ninguna construcción de RF-18 puede dejarla en verde. Propongo sumar `"POST cobro/:proveedor/notificacion", "GET cobro/:proveedor/vuelta", "POST cobro/:proveedor/vuelta"` a esa lista (igual que se hizo con `PUBLICAS_PERMITIDAS` de `aislamiento.test.ts`); necesita que se agregue el archivo a §4 o lo haga el probador. Sin eso, C27 / C19 / C23 (suite completa con código 0) no se cumplen.

## Notas fuera de alcance (FA-128)
- `MemoryStore.insert` sobrescribe en silencio un id repetido, a diferencia de los otros dos stores: valdría alinearlo («Duplicado») en una tarea propia.
