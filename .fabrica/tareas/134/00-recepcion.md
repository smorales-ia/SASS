# Recepción · tarea 134 · [decisión] ¿Llevamos a la Especificación lo que respondiste en las tandas #18, #22 y #27?

- **Interfaz:** transversal (factory, brain, CI)
- **Tipo:** docs · **Scope:** fabrica-saas-documental (`commits.scope_por_defecto`)

## Requisitos
El responsable respondió «Sí» en la sección «Respuestas» del issue: que una tarea de la fábrica actualice la Especificación con las respuestas que dio en los issues de las tandas #18, #22 y #27 (límites, plazos de conservación, textos de error, quién ve el historial de cobros, días de prueba y textos de la bienvenida). Donde una respuesta choque con otra o no esté clara, queda como supuesto escrito en la spec.

Las RF que esas respuestas tocan, leídas en el mapa (`docs/brain/spec-mapa.md`; línea inicial de la definición · § donde está):

| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-03, RF-04, RF-06 a RF-11 | §1.2 (36 · 8) y §1.3 (44 · 11) y §1.4 (55 · 9); RF-03 en 42, RF-04 en 48, RF-06 en 50 … RF-11 en 60 | Sin ⚠ en las filas consultadas. |
| RF-14, RF-15, RF-16 | §1.5 (64 · 9); RF-14 en 68, RF-15 en 69, RF-16 en 70 | Sin ⚠ en las filas consultadas. |
| RF-20, RF-21, RF-22 | §1.6 (73 · 12); RF-20 en 79, RF-21 en 80, RF-22 en 81 | Sin ⚠. Sus respuestas están en #22, que no abrí completa. |
| RF-25, RF-26, RF-27, RF-29, RF-30 | §1.7 (85 · 32); RF-25 en 89, RF-26 en 90, RF-27 en 91, RF-29 en 93, RF-30 en 94 | Sin ⚠. RF-30 cita §1.7 y §1.12 en el mapa. |

La lista sale de las respuestas de #18 que leí entero y de las referencias cruzadas que traen («Responde también RF-…»). Las respuestas de #22 y #27 no las abrí: su lista completa la hace el redactor al leer esos issues. El mapa marca RF-10 y RF-14 con §1.12 y §1.11 como cruces; no cambian la lista.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md | existe | Destino de las respuestas: cada RF de la tabla, en su § |
| docs/brain/spec-mapa.md | existe | Hay que regenerarlo con `pnpm spec:mapa` en el mismo cambio, porque las líneas se mueven |

## Riesgo previsible
**alto.** Edita `docs/_md/**`, que el contrato de riesgo marca alto (`docs/brain/reglas/**` y `docs/brain/decisiones/**` también). El PR no entra solo: lo decide `<responsable>`. La recepción anterior lo había puesto en bajo; lo corrijo porque la decisión ya llegó.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | Ninguno identificado. Las tandas #18, #22 y #27 las cita el issue como origen de las respuestas, no como pedidos pendientes. | issue.md, cuerpo |

## Dudas
- **Partir el pedido.** Son más de 20 RF de cinco §, con respuestas de tres tandas. Las reglas piden una RF por tarea o un grupo chico. Propongo partirlo en tres tareas, una por tanda de origen (#18, #22, #27), o en cuatro por § (§1.2–§1.3, §1.4–§1.6, §1.7, §1.8–§1.12). Lo decide `<responsable>`; sin su elección, esta tarea sigue con todo junto.
- **Respuestas que se contradicen o no son claras.** El issue dice que se dejen como supuesto escrito en la spec; el redactor lo aplica sin preguntar y el responsable lo corrige en la revisión.
- **Respuestas que no están en el issue.** Una respuesta que el redactor no encuentre en #18, #22 o #27 no se inventa: va a §7 de la spec.
- **Etiqueta `fabrica`.** El cuerpo pedía no ponerla hasta que la decisión estuviera en la Spec. La tiene desde antes de la respuesta; no bloquea, pero lo anoto.

## Adjuntos
No hay adjuntos en la tarea.
