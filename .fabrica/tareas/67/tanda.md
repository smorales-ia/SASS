# Tanda #67 · Tanda: cierre 5 · carpeta del cliente, cola nocturna y envíos

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 8/8 «integración»
- **Bloques:** 8 · listos 7 · parciales 0 · bloqueados 0 · por hacer 1

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | cola persistente | RF-79 | sí | cerrada | listo | 3 | — |
| 2 | carpeta: volver a guardar y conectores | RF-76, RF-77 | no | cerrada | listo | 3 | — |
| 3 | carpeta vigilada | RF-78 | no | cerrada | listo | 3 | — |
| 4 | trabajo nocturno | RF-80 | no | cerrada | listo | 3 | — |
| 5 | envío a notaría y correcciones | RF-81, RF-82 | no | cerrada | listo | 2 | — |
| 6 | Flow | RF-43 | no | cerrada | listo | 3 | — |
| 7 | Lemon Squeezy | RF-44 | no | cerrada | listo | 3 | — |
| 8 | integración | INT-1 | no | construccion | — | 1 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-79 | 1 | lista | — |
| RF-76 | 2 | lista | — |
| RF-77 | 2 | lista | — |
| RF-78 | 3 | lista | — |
| RF-80 | 4 | lista | — |
| RF-81 | 5 | lista | — |
| RF-82 | 5 | lista | — |
| RF-43 | 6 | lista | — |
| RF-44 | 7 | lista | — |
| INT-1 | 8 | lista | — |

## Preguntas para smorales-ia
- **RF-77** · P1 · ¿La baja de la empresa (`DELETE org`) también borra en OneDrive o Google Drive lo que la app creó sin cambios? Se construye que no (S18), porque la Respuesta P2 no la nombra. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas (RF-77 · P2 nombra los cuatro casos).
- **RF-77** · P2 · ¿La portada del nicho jurídico (`capausuario_nicho_juridico/lib/pack.ts:490`, «al vencer el plazo se borran con los archivos que la app guardó en tu carpeta») suma la misma salvedad que la política de privacidad? Se deja igual, porque la Respuesta P2 solo cambia la política. La skill `reglas-proyecto` §Mensajes pide que un texto público solo prometa lo que el código hace, y con P2 un archivo cambiado fuera ya no se borra. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas.
- **RF-44** · P1 · La respuesta RF-44 · P0 contradice el texto vigente de RN-05, RF-15, RF-18 y RF-57 en la Spec. ¿Llevas a la Spec el texto propuesto en la vuelta anterior?
- **RF-44** · RN-05: «… salvo los cobros de Lemon Squeezy (RF-44), en USD con punto y dos decimales; nunca se suman entre monedas».
- **RF-44** · RF-18: «la batería recibe la moneda del adaptador».
- **RF-44** · RF-57: «… salvo Lemon Squeezy, que no guarda neto ni IVA».
- **RF-44** · RF-15: «… por moneda».
- **RF-44** · P2 · ¿Los textos de S8 quedan así? · **Bloquea:** no · **Se resuelve con:** la revisión del PR (`issue.md:16`, «el supuesto más simple, escrito en la spec»).
- **INT-1** · P1 · `01-spec-RF-43.md` (§8) y `01-spec-RF-44.md` (§7 P1) construyen con respuestas que cambian el texto vigente de la Spec (RF-24 «`POST account/resume` la deshace»; RN-05, RF-15, RF-18 y RF-57 en CLP con IVA). C8, C9, C20 y C25 miden lo que dicen las respuestas. · **Bloquea:** no · **Se resuelve con:** el PR a `docs/_md/` de `smorales-ia` que esas dos specs ya piden; esta spec no agrega comportamiento.
- **INT-1** · P2 · `01-spec-RF-77.md` §7 P1 pregunta si la baja de la empresa también borra fuera lo que la app creó; se construye que no (RF-77 S18) y C6 lo mide («el simulador no registra ninguna petición»). Si `smorales-ia` responde que sí, C6 cambia con esa respuesta. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas (RF-77 · P1 de la vuelta siguiente).
