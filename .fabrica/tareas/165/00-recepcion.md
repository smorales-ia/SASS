# Recepción · tarea 165 · Anular una suscripción en Mercado Pago manda un estado que la API no admite

- **Interfaz:** APP | transversal no (interfaz `APP`, cobro del núcleo `capabase_core/src/cobro/`)
- **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-21 | 82 · dentro de §1.6 (§1.6 empieza en 75, 86 líneas) | Mercado Pago: anular la suscripción viva al volver a contratar. Sin ⚠ en el mapa. |
| RF-24 | 85 · dentro de §1.6 | Cambiar, cancelar y reanudar; cierre de la cancelación al fin del período. Sin ⚠ en el mapa. |

Sin ⚠. El mapa no trae la definición del valor `cancelled` (lo fija la referencia de la API de Mercado Pago que cita el issue); el redactor lo cita desde el issue y el comentario de `POR_CONFIRMAR_MP`.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | existe | Líneas 73 (`estadoSuscripcionCancelada`), 79-80 (comentario y `estadoAnulacion: "canceled"`), 293 (`anular`), 300 (`cerrarCancelacion` con el literal). Tabla `POR_CONFIRMAR_MP` en 39-88. |
| `capabase_core/test/cobro-mercadopago.test.ts` | existe | Asserts con `"canceled"` en los PUT (líneas 806, 812, 847, 863, 873, 890, 1006, 1036, 1145, 1318) que deben pasar a `cancelled`. Prueba nueva para C4. |
| `capabase_core/test/cobro-mercadopago-cierre.test.ts` | existe | Prueba de `cerrarCancelacion` (C4) y la serialización de la tabla (línea 92). |
| `capabase_core/test/cobro-cambios.test.ts` | existe | Asserts `"canceled"` en líneas 454 y 585. |
| `capabase_core/test/cobro-baja-viva.test.ts` | existe | Assert `"canceled"` en línea 172. |
| `capabase_core/test/cobro-contratar-viva.test.ts` | existe | Assert `"canceled"` en línea 198. |
| `capabase_core/test/cobro-suscripcion-viva.test.ts` | existe | Assert `"canceled"` en línea 325. |
| `capabase_core/test/integracion-cobro-seguro.test.ts` | existe | Asserts en 343 y 447; el simulador de la línea 138 traduce `canceled` a `cancelled`: hay que quitar esa traducción para que la prueba no tape el error. |
| `capabase_core/test/integracion-cobro.test.ts` | existe | Assert en línea 458 (`["paused", "authorized", "paused", "canceled"]`). |

No se toca `lemonsqueezy.ts` ni otro proveedor (NO del issue). No se toca la lógica de `anular`, `cambiar` ni `cerrarCancelacion`, solo el valor que mandan.

## Riesgo previsible
Bajo según el contrato de riesgo: ninguna ruta de la tabla alta ni media (`capabase_core/src/cobro/**` no está listado; no es `app/api/**`, ni `engine/`, `auth/` ni `api/`). Cambia el cobro real de clientes, así que el revisor-riesgo puede subirlo por juicio. Ninguna ruta de `.claude/`, `.github/` ni `*.check.mjs` está en el alcance: no hay candado que bloquee.

## Pedidos hermanos
Sin pedidos hermanos: el issue no deja nada a otro pedido.

## Dudas
- **C1 pide que `cerrarCancelacion` lea la tabla `POR_CONFIRMAR_MP`, pero esa tabla no tiene una clave para ese valor.** El redactor agrega una clave (p. ej. `estadoCierreCancelacion: "cancelled"`) y la usa también en `estadoAnulacion`, o define una sola clave de estado de anulación; su elección va en la spec. Ambos quedan con `cancelled`.
- **C5 no debe tocar el estado de la cuota.** En `mercadopago.ts` las líneas 52, 69 y la prueba de la línea 615 de `cobro-mercadopago.test.ts` usan `canceled` como estado de la cuota (`status` de `/authorized_payments`, que es otro campo y sí se escribe `canceled`; lo confirma `docs/brain/puesta-en-marcha.md:91`). C5 se limita a los literales de la suscripción; la spec lo dice en «Alcance NO».
- **Fuente del valor.** El issue cita la referencia de Mercado Pago (`PUT /preapproval/{id}`, «cancelled», irreversible). En esta recepción no se consultó esa URL (sin red); el redactor la cita desde el issue. Si la referencia difiere, lo decide `<responsable>` antes de construir.
- **El issue dice que `estadoSuscripcionCancelada` y `estadosSuscripcionPagada` están bien.** Se toman como dados; solo se pide actualizar su comentario si hace falta.
- Sin decisión de producto: el cambio es de un valor que la API ya define. Sin adjuntos.
