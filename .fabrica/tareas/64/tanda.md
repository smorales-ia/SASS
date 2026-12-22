# Tanda #64 · Tanda: cierre 2 · seguridad, acceso y venta

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 5/7 «página de venta, contacto y textos legales»
- **Bloques:** 7 · listos 4 · parciales 0 · bloqueados 0 · por hacer 3

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | archivos y cabeceras | RF-45, RF-46 | sí | cerrada | listo | 3 | — |
| 2 | límites por IP e inactividad | RF-47, RF-52 | no | cerrada | listo | 3 | — |
| 3 | ingreso con Google y segundo factor | RF-50, RF-51 | no | cerrada | listo | 2 | — |
| 4 | operaciones como unidad e IVA | RF-56, RF-57 | no | cerrada | listo | 2 | — |
| 5 | página de venta, contacto y textos legales | RF-53, RF-54, RF-55 | no | construccion | — | 3 | — |
| 6 | errores y respaldo | RF-48, RF-49 | no | spec | — | 0 | — |
| 7 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-45 | 1 | lista | — |
| RF-46 | 1 | lista | — |
| RF-47 | 2 | lista | — |
| RF-52 | 2 | lista | — |
| RF-50 | 3 | lista | — |
| RF-51 | 3 | lista | — |
| RF-56 | 4 | lista | — |
| RF-57 | 4 | lista | — |
| RF-53 | 5 | lista | — |
| RF-54 | 5 | lista | — |
| RF-55 | 5 | lista | — |
| RF-48 | 6 | lista | — |
| RF-49 | 6 | lista | — |
| INT-1 | 7 | lista | — |

## Preguntas para smorales-ia
- **RF-51** · P1 · ¿Aceptas los textos nuevos de S8 (acciones de bitácora, los dos correos de C16, botones y campo de Seguridad) y que «Generar códigos de respaldo nuevos» se ofrezca también cuando la empresa no exige el factor? · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-51 · P2 (no fija esos textos ni prohíbe generar sin exigencia); RN-06; issue Notas «supuesto más simple».
- **RF-48** · Choque revisado, no bloquea. La skill `stack-app` §Sentry dice «Solo se reportan los ambientes que el proyecto liste». `factory.config.json` → `errores.ambientes` lista `qa` y `production`, sin `dev`. Pero la sección «Lo propio de este proyecto» de esa misma skill (que prevalece) lista `dev` y `production` como los ambientes del proyecto, y `errores.ambientes` es lo que lee el recolector. Por eso la Respuesta no choca con la skill: la app envía desde los dos y el recolector sigue leyendo lo suyo. Si `<responsable>` quiere que el recolector lea `dev`, es otro pedido.
