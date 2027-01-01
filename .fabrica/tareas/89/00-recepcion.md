# Recepción · tarea #89 · Términos y privacidad: propuesta completa y correcciones de la portada

**Interfaz:** APP (`interfaces`, capítulo 1 de la Spec) · **Tipo:** `feat` · **Scope:** `fabrica-saas-documental`
**Pedido:** un solo pedido (reemplazar los textos legales del nicho jurídico y corregir frases públicas). Varias
piezas de una misma pantalla pública (portada, precios, términos y privacidad) son un solo pedido (DD2).
No hay adjuntos (`<T>/adjuntos/` no existe).

## Requisitos

| Requisito | Qué fija | Mapa de la Spec (línea · §) |
|---|---|---|
| RF-55 | `/terminos` y `/privacidad` con versión y fecha; «Versión preliminar» mientras el responsable no apruebe; aceptación y nueva aceptación al cambiar la versión | 174 (§1.12) |
| RF-53 | Portada de venta: resguardo de datos, sin cifras de ahorro no comprobadas ni testimonios | 172 (§1.12) |
| RF-42 | `/precios` pública con los planes visibles | 137 (§1.9) |
| RF-57 | Precio e IVA: `precioMensual` es neto; la pantalla muestra el total que entrega el servidor, sin calcularlo | 176 (§1.12) |
| RN-06 | Textos fijos en español sobrio; los literales los fija el pedido | 31 (§1.1) |
| RF-77 | Solo como referencia: la prueba `retencion.test.ts` «RF-77 · C35» se reescribe a los criterios C4 y C5 del pedido. La RF-77 de la Spec (carpeta del cliente, línea 217, §1.15) no cambia | 217 (§1.15) |

Sin ⚠ en las filas del mapa usadas. El pedido fija sus propios criterios C1..C10; la spec los toma tal cual.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/legal.ts` | existe | se reemplaza completo por «Texto completo» del issue (`version` 0.2, `fecha` 2026-12-29, `preliminar` true) |
| `capausuario_nicho_juridico/lib/pack.ts` | existe | `branding.tagline` (línea 492), `venta.titulo` y `venta.resguardo` (líneas 497 y 530) |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | existe | primer compromiso de la lista |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | existe | dos respuestas (lista por omisión, usada por los dos nichos) |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | existe | línea «Total con IVA» desde `precioTotal` |
| `capausuario_nicho_juridico/legal.test.ts` | existe | C27: `fecha` 2026-12-22 pasa a 2026-12-29 |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | existe | caso «RF-77 · C35» pasa a comprobar C4 y C5; el caso C23 no cambia |
| `capa_estructura_sass/src/publico/precios.test.tsx` | existe | respuestas de «¿Qué pasa al terminar la prueba?» y «¿Cómo pago?» |
| `capausuario_nicho_juridico/lib/retencion.test.ts` / `pack.defaultRetentionDays` | existe (730, línea 905 de `pack.ts`) | C4 exige que el 24 meses calce con 730 |
| `capabase_core/src/cobro/morosidad.ts` | existe, solo lectura | C6: los 10 días y los avisos 0, 3 y 7 deben calzar con su valor por omisión |

No hay archivo nuevo. No se toca `capabase_core/` (ni el núcleo ni la API): el pedido lo dice en «Fuera de alcance».

## Riesgo previsible

Ninguna ruta del contrato de riesgo alto ni medio: no toca `app/api/**`, `.claude/**`, `.github/**`, `scripts/fabrica/**`,
`docs/brain/reglas/**` ni `docs/brain/decisiones/**`. No toca ruta que el candado niegue. Previsible: riesgo **bajo**, salvo
que el número de líneas de código cambiadas pase el límite de `frenos.limite_lineas_riesgo` (el texto legal entero en
`legal.ts` cuenta como líneas de código).

## Pedidos hermanos

| #N o «sin número» | Qué se le deja | Cita |
|---|---|---|
| #82 | La frase de «Para qué los usamos» sobre el registro en el sistema de gestión comercial (correo, plan y página de llegada). No hay carpeta `.fabrica/tareas/82/` en el repo: su número y su spec no constan aquí. | issue #89, «Fuera de alcance», último punto |

La Spec (RF-55, RF-53, RF-57, RF-42) no pide esa frase para esta pantalla: no es alcance sin dueño y no bloquea.

## Dudas

1. **Plazos y condiciones comerciales sin respaldo en el código.** El pedido, en «Supuestos», los marca como
   «propuestas comerciales por confirmar»: devolución dentro de 10 días en la primera contratación, aviso de 30 días
   por cambio de precio, 60 días para el cierre del servicio, 15 días para un proveedor nuevo, 10 días hábiles para
   entregar los datos o ejecutar la baja, y tope de 12 meses pagados. La skill `reglas-proyecto` §Mensajes exige que
   cada plazo o tercero que un texto legal nombra se contraste con el código que lo cumple antes de dejarlo. Eso choca
   con el pedido, que pide copiar el texto tal cual. Gana la skill: el redactor contrasta cada plazo con el código y lo
   que no esté en el código va en §7 de la spec como duda para `<responsable>`, sin cambiar el texto del pedido.
   Pregunta para `<responsable>`: ¿se deja el texto con esos plazos bajo `preliminar: true`, sabiendo que no están en el código?
2. **Exportar y dar de baja sin pantalla.** RF-55 y la portada prometen descarga y baja. El pedido dice que `GET org/export`
   y `DELETE org` existen sin pantalla y que la solicitud va al correo de contacto. El redactor lo deja como promesa de
   correo, no de botón; el contraste con el código lo hace el redactor.
3. **Cobro.** El texto dice «el procesador de pagos» y «Si prefieres pagar por transferencia, escríbenos». El pedido
   afirma que con una pasarela activa un plan con precio va siempre a la pasarela (`proveedorPara`). Se copia tal cual.
4. **Cifras de medición.** No hay «Listo cuando» con cifra medida fuera de la nube. No aplica `medición previa`.
5. **Pedido grande en un issue.** No hay varias RF que partir: son textos de una misma propuesta. No se propone partir.

Ninguna pregunta de producto bloquea: `preliminar` sigue en `true` y los datos legales siguen en `______`, como pide el issue.
