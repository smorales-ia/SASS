# Recepción · tarea #63 · tanda «cierre 1 · cobro seguro y robustez del núcleo»

**Interfaz:** `APP` (scope `fabrica-saas-documental`) · **Tipo:** `fix` (la tanda corrige lo que los RF ya construidos no cumplen).

## Requisitos
Modo tanda. Todos los IDs existen en el mapa de la Spec (`docs/brain/spec-mapa.md`, Spec `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md`):

| RF | Tema | Mapa (línea · §) |
|---|---|---|
| RF-14 | Operadores y acceso | 74 (§1.5) |
| RF-18 | Proveedor de cobro (`ProveedorCobro`) | 83 (§1.6) |
| RF-21 | Mercado Pago (`POST account/subscribe`) | 86 (§1.6) |
| RF-22 | Historial y facturas (`GET account/payments`) | 87 (§1.6) |
| RF-23 | Morosidad (`pago_pendiente`, `morosaDesde`) | 88 (§1.6) |
| RF-24 | Cambiar, cancelar y reanudar | 89 (§1.6) |
| RF-28 | Tareas programadas (`POST plataforma/tareas`) | 98 (§1.7) |
| RF-35 | Montaje en los nichos | 136 (§1.9) |

RF-18 cita además §1.10 (proveedores preparados, tres veces). El redactor lee solo lo que cada RF nombra.
Lo que el pedido fija y el redactor debe tomar de la Spec o del issue (no se interpreta aquí): 413 sin leer el cuerpo entero en las rutas de internet (RO-110), día en America/Santiago en un solo lugar de `capabase_core/src/util/`, `GET health` sin esperar tareas, tareas cada hora con `tareas_corridas`.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `capabase_core/src/cobro/aplicar.ts` | existe | plan equivocado: comparar monto pagado con el plan (punto 1) |
| `capabase_core/src/cobro/contratar.ts` | existe | doble cobro al recontratar en prueba o suspendida (punto 2) |
| `capabase_core/src/cobro/mercadopago.ts` | existe | cambiar/cancelar/reanudar sobre el id externo; `POR_CONFIRMAR_MP` vive aquí; `payment.status` (punto 3) |
| `capabase_core/src/cobro/morosidad.ts` | existe | mora falsa por rechazo antiguo (punto 6) |
| `capabase_core/src/cobro/cambios.ts`, `manual.ts`, `proveedor.ts`, `historial.ts` | existen | revisar si cambian con los puntos 2–4 |
| `capabase_core/src/plataforma/suscripciones.ts` | existe | estados de la cuenta: devolución o contracargo → `pago_pendiente` (punto 4) |
| `capabase_core/src/plataforma/cobros.ts` | existe | tarea `cobros` y cuentas suspendidas con proveedor (punto 5) |
| `capabase_core/src/plataforma/operadores.ts` | existe | alta de operador, RF-14 (prueba de no filtrar el enlace) |
| `capabase_core/src/tareas/tareas.ts` | existe | tareas al arrancar → cada hora con `tareas_corridas`; `POST plataforma/tareas` se conserva |
| `capabase_core/src/util/chile.ts` | existe | día en America/Santiago: hoy también se calcula en `consola.ts`, `limites.ts`, `soporte.ts`, `morosidad.ts`, `mercadopago.ts` y `bienvenida/secuencia.ts`; hay que unificarlo |
| `capabase_core/src/api/handler.ts` | existe | topes: hoy `TOPE_NOTIFICACION` responde **400** («La notificación es demasiado grande») y corta solo por `content-length`; el pedido exige **413** sin leer el cuerpo entero, también antes de validar la firma; `GET health` |
| `capabase_core/src/api/rutas.ts` | existe | fila de `plataforma/tareas` y `health` (RO-118) |
| `capabase_core/test/cobro-mercadopago.test.ts`, `capabase_core/test/integracion-cobro.test.ts` | existen | pruebas de los puntos 1–6 con `fetch` simulado |
| `capabase_core/src/cobro/contrato.test-kit.ts` | existe | batería de contrato de RF-18 ampliada con estos casos |
| `capabase_core/test/` (pruebas de tope 413, tareas y día Santiago) | a crear | casos nuevos sin red |
| `scripts/nuevo-nicho.mjs` | existe | no copiar `.env*`; prueba con un `.env` de mentira |
| `capausuario_nicho_juridico/` y `capausuario_nicho_generico/` | no se editan | la API completa se monta en `app/api/[...path]/route.ts` (no se edita); solo se verifica que la prueba del jurídico siga en verde |

## Riesgo previsible
- **Alto** (`capabase_core/src/cobro/**`, `plataforma/**`, `tareas/**`, `cuentas`/`datos`, `api/**`): ADR-034 y `factory.config.json` los marcan de riesgo alto; la skill `reglas-proyecto` pone `engine`, `auth` y `api` como riesgo alto (afectan a todos los nichos). Toda la tanda queda con revisión de `<responsable>`.
- **Sin rutas del candado:** ninguna ruta de la tanda es `.claude/`, `.github/`, `*.check.mjs` ni la tabla `FIJAS`. `scripts/nuevo-nicho.mjs` no es `scripts/fabrica/**`.
- **Sesión y rol:** cualquier ruta nueva o tocada del handler (RO-118, skill `reglas-proyecto`) pasa por el revisor de seguridad.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| — | nada: los puntos de #41, #46, #47, #48, #49 y #50 vienen resumidos en el issue y entran en esta tanda | issue.md, líneas 15–34 |

## Dudas
1. **Premisa:** el issue dice que los RF «ya están construidos». No la verifiqué contra el código ni contra el estado de la tarea #22, que trae specs de RF-21 y RF-24. Hay que medirla antes de construir (FA-48): el redactor y el probador lo hacen con el código actual.
2. **RF-18 aparece en dos bloques del orden sugerido** (bloque 2 y bloque 4). La regla de la tanda pide un solo bloque por RF: lo pongo en el bloque 2 (cobro). El 413 de la notificación pública queda en el bloque 2; el tope de las demás rutas que reciben archivos o avisos (RO-110) queda en el bloque 4, con RF-22. Si `<responsable>` prefiere otra partición, lo corrige en el issue.
3. **Texto del 413:** el pedido no fija el mensaje. Hoy el handler dice «La notificación es demasiado grande» con código 400. El redactor usa el texto canónico que la Spec o el núcleo fijen; no se inventa.
4. **Alta de operador (#50):** el pedido pide comprobar con un «proveedor de correo real configurado». La nube no llega a un proveedor real: la prueba usa el proveedor simulado y comprueba que el enlace no aparece en el registro ni en la respuesta. Lo anoto para que `<responsable>` lo sepa.
5. **Mercado Pago:** lo que dependa de un campo no confirmado de la API va en `POR_CONFIRMAR_MP` (`capabase_core/src/cobro/mercadopago.ts`), no se adivina.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | tareas programadas y salud | RF-28 | sí |
| 2 | aplicar pagos, contratar y tope de notificación | RF-18, RF-21 | no |
| 3 | morosidad, devoluciones y cancelación | RF-23, RF-24 | no |
| 4 | historial y topes de cuerpo | RF-22 | no |
| 5 | alta de operador y nicho nuevo | RF-14, RF-35 | no |
| 6 | integración | INT-1 | no |
