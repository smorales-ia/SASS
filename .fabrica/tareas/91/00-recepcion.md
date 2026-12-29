# Recepción · tarea 91

**Interfaz:** APP (`fabrica-saas-documental`, núcleo `capabase_core/`). **Tipo:** `fix` (el issue trae la etiqueta `bug`). **Scope:** `fabrica-saas-documental`.

## Requisitos
| Requisito | Dónde está | Nota |
|---|---|---|
| RF-23 · Morosidad (`pago_pendiente`, `morosaDesde`, avisos, `suspendida (impago)`, `suscripcion_cancelada`, tarea diaria `cobros`) | Spec §1.6, línea 82 (mapa: RF-23 en línea 82, § 1.6) | El issue pide cambiar a propósito lo que RF-23 deja fuera: `cobros` sincroniza también `suspendida (fin_prueba)` y `suspendida (cancelacion)` con intento sin pagar ni anular. Requiere reescribir RF-23 en la Spec. Sin ⚠ en el mapa. |
| RF-18 · Proveedor de cobro (`ProveedorCobro`) | Spec §1.6, línea 77 (mapa: RF-18, § 1.6; cruce §1.10 ×3) | Lo toca el issue por la paginación de la sincronización, la suscripción en rechazo y devolución, y el pago de empresa inexistente. Sin ⚠ en el mapa. |
| Puntos 5 y 6 del #41 (cierre parcial) | `.fabrica/tareas/63/issue.md` líneas 23-24 (cita del #41, no es fuente normativa) | Punto 5: `cobros` sincroniza suspendidas por impago. Punto 6: un rechazo más antiguo que el último pago aprobado no cambia el estado. |
| Mercado Pago, sincronización y devolución | Spec §1.10 (proveedores preparados); `capabase_core/src/cobro/mercadopago.ts` | Sin número de RF propio en el issue: lo fija el redactor con la pasarela simulada. |

Criterios del issue: C1..C7 (cuerpo del issue, «Criterios»). Ninguno de ellos contradice la Spec salvo el cambio explícito a RF-23 indicado arriba.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `capabase_core/src/cobro/morosidad.ts` | existe | `seSincroniza` (punto 1), `entrarEnMora` |
| `capabase_core/src/cobro/aplicar.ts` | existe | registro del evento antes de aplicar, marca de terminado (punto 2), aviso a operadores (C7) |
| `capabase_core/src/tareas/tareas.ts` | existe | orden de `cobros` antes de `prueba` (punto 1, C2) |
| `capabase_core/src/cobro/mercadopago.ts` | existe | paginación de la sincronización (C6), suscripción en rechazo/devolución (C4, C5) |
| `capabase_core/src/cobro/proveedor.ts` | existe | `ProveedorCobro` (RF-18): la suscripción del rechazo debe llegar al núcleo |
| `capabase_core/src/cobro/historial.ts` | existe | marca de devuelto en el historial del cliente (punto 4) |
| `capabase_core/src/plataforma/suscripciones.ts` | existe | transiciones (`cambiar`); no cambian los estados, solo se llaman |
| `capabase_core/src/cobro/contrato.test-kit.ts` | existe | batería común con las cuatro pasarelas, sigue en verde |
| `capabase_core/src/store/postgres-store.ts` | existe | `eventos_cobro` gana una marca «terminado»; sin migración manual (los eventos viejos cuentan como terminados) |
| `capabase_core/src/avisos/avisos.ts` | existe | aviso a operadores sin datos personales (C7) |
| `capabase_core/src/api/handler.ts` | existe | respuesta a la pasarela de la notificación (C7 mantiene la de hoy); si se toca, es ruta del handler |
| `capabase_core/test/**` | a crear o ampliar | pruebas C1..C7 con pasarelas simuladas |

## Riesgo previsible
- `capabase_core/src/api/**` (si `handler.ts` o `rutas.ts` cambian): riesgo **alto** según la skill `reglas-proyecto` (afecta a todos los nichos).
- Estado de cuenta y cobros (`morosidad.ts`, `aplicar.ts`, `suscripciones.ts`): datos de facturación que cambian de estado; sin categoría alta explícita en el contrato, pero el revisor de riesgo debe mirarlo.
- `postgres-store.ts`: nueva marca en `eventos_cobro`. Riesgo de datos: los guardados deben abrir sin migración.
- Ninguna ruta de `.claude/`, `.github/`, `*.check.mjs` ni de la tabla `FIJAS` aparece en el alcance.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #41 | ya cubierto por otro pedido salvo los puntos 5 y 6, que este toma | `.fabrica/tareas/63/issue.md` líneas 23-24; el issue #91 dice «completa los puntos 5 y 6 del #41» |
| #82 y #90 | no hay carpeta local ni spec aquí; el issue solo dice que comparten archivos y que #91 va después si se cruzan | cuerpo del issue #91, «Notas» |

No hay alcance sin dueño: los puntos 5 y 6 del #41 se nombran y se toman en esta tarea.

## Dudas
- **Dos RF en un issue (RF-18 y RF-23).** Propongo partirlo: tarea A = RF-23 (morosidad, mora falsa, `cobros` sobre suspendidas, orden con `prueba`); tarea B = RF-18 (registro del evento con marca, rechazo y devolución con suscripción, paginación, empresa inexistente). Lo decide `<responsable>`; no bloquea la recepción.
- **Cambio de RF-23 (Spec §1.6, línea 82).** La Spec dice «La tarea diaria cobros corre sincronizar de cada suscripción activa». El issue lo cambia a propósito. El redactor debe reescribir RF-23 en el mismo cambio; la Spec no se toca desde aquí.
- **Tope de páginas.** El issue dice «un tope razonable escrito en la spec». El redactor fija el número con el supuesto más simple y lo deja escrito.
- **Punto 3 (mora falsa) frente al punto 6 del #41.** El punto 6 ya pide que un rechazo más antiguo que el último pago no cambie el estado. El punto 3 de #91 es otro caso (rechazo de otra suscripción del mismo día). El redactor debe distinguirlos en la spec para no duplicar.
- **Empresa inexistente.** El aviso a operadores «sin datos personales»: el redactor fija qué campos lleva (id de la empresa, no nombre).
