# Recepción · tarea 123 · Cobro: volver a contratar tras un pago manual no deja dos suscripciones

- **Interfaz:** APP | transversal no (núcleo `capabase_core`, interfaz APP)
- **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-21 | 80 (dentro de §1.6, líneas 73 · 12) | Mercado Pago; sin ⚠. El pedido lo completa (#92, pendiente P2 de su PR) |
| RF-18 | 77 (§1.6) | Interfaz `ProveedorCobro` (`anular`, `iniciar`); contexto, sin cambio de contrato |

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/src/cobro/contratar.ts | existe | `anularAnteriores` filtra por `sus.proveedor === proveedorId`: el cambio va aquí |
| capabase_core/src/plataforma/suscripciones.ts | existe | `suscripcionViva` y `pasarelaDeSuscripcion` (ya en dev, #92): se importan, no se reescriben |
| capabase_core/src/cobro/contrato.test-kit.ts | existe | batería común con las cuatro pasarelas simuladas; debe seguir en verde |
| capabase_core/test/cobro-contrato.test.ts | existe | pruebas de contratar (C1–C5 van aquí o en un archivo de prueba nuevo junto a él) |
| capabase_core/test/cobro-contrato-moneda.test.ts | existe | pruebas vecinas de contratar; revisar que no se rompan |

Verificado: la premisa del pedido se cumple en código. `contratar.ts:106` compara `sus.proveedor === proveedorId`, así que una cuenta con pago manual no anula la pagada. Los helpers del #92 existen en `suscripciones.ts:54` y `:64`.

## Adjuntos
Sin adjuntos (no existe `adjuntos/INDICE.md`).

## Riesgo previsible
bajo. El cambio toca `capabase_core/src/cobro/**` y pruebas; ninguna ruta de `capabase_core/src/engine/**`, `src/auth/**` ni `src/api/**` (riesgo alto del proyecto) ni de la lista de riesgo medio. Ninguna ruta es de la factory ni del candado.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #92 | ya dejó `suscripcionViva` y `pasarelaDeSuscripcion` en `plataforma/suscripciones.ts`; este pedido solo los usa en contratar | issue 123 «Qué pasa» |
| #93 a #96 y #108 | no tocan los archivos de este pedido; el issue dice que pueden correr en paralelo | issue 123 «Notas» |

## Dudas
- El texto del 409 de C3 («Tu suscripción anterior necesita una revisión antes de contratar. Escríbenos para completarla.») y el 502 de C2 («el texto de hoy») vienen del pedido; el 409 es literal del pedido, no inventado. No hay otra duda.
- Varias RF en el issue: solo RF-21 y RF-18 como referencia; el requisito propio es RF-21. Sin partir.
- La spec de RF-21 habla de Mercado Pago y no fija el caso «pago manual posterior»: lo resuelve la spec con el supuesto más simple, escrito allí.
