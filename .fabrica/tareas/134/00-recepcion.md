BLOQUEADO: decisión de producto — ¿llevamos a la Especificación las respuestas que dio <responsable> en las tandas #18, #22 y #27 (límites, plazos de conservación, textos de error, quién ve el historial de cobros, días de prueba, textos de la bienvenida)?

# Recepción · tarea 134 · [decisión] ¿Llevamos a la Especificación lo que respondiste en las tandas #18, #22 y #27?

- **Interfaz:** transversal (factory, brain, CI)
- **Tipo:** docs · **Scope:** fabrica-saas-documental (`commits.scope_por_defecto`)

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| Ninguno de la Spec | — | El issue no nombra RF, RN ni § concretos: pide una decisión sobre cómo entran las respuestas del issue a la Spec. |

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md | existe | Destino de las respuestas, si el responsable decide llevarlas a la Spec. Se edita solo con la decisión tomada. |
| docs/brain/spec-mapa.md | existe | Habría que regenerarlo (`pnpm spec:mapa`) si cambia la Spec. |

## Riesgo previsible
bajo. Si la decisión llega, cambiar la Spec toca `docs/_md/**` (riesgo alto, contrato de riesgo), y ese nivel se decidirá en su tarea.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | Ninguno identificado. Las tandas #18, #22 y #27 las cita el issue como origen, no como pedidos pendientes. | issue.md, cuerpo |

## Dudas
- ¿Quieres que una tarea actualice la Especificación con las respuestas de las tandas #18, #22 y #27? El issue lo plantea como pregunta de producto y pide responder en un comentario; la fábrica no decide eso. Sin respuesta, no se crea tarea.
- Evidencia citada por el issue: `.fabrica/tareas/22/aprendizajes/01-redactor-spec-RF-20.json` (existe). No la he abierto: no hace falta para la decisión.
- Si la respuesta es sí, lo que falta (cuáles respuestas, qué RF y en qué §) se pide en el issue de esa tarea. Una tarea por tanda o por bloque de respuestas, según decida `<responsable>`.
