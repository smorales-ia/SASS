# Tanda #27 · Tanda: capa estructural C · interfaces comunes

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 9/9 «integración»
- **Bloques:** 9 · listos 8 · parciales 0 · bloqueados 0 · por hacer 1

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | paquete y montaje | RF-34, RF-35 | sí | cerrada | listo | 2 | — |
| 2 | acceso | RF-36 | no | cerrada | listo | 2 | — |
| 3 | bienvenida | RF-37 | no | cerrada | listo | 1 | — |
| 4 | configuración | RF-38 | no | cerrada | listo | 1 | — |
| 5 | plan y facturación | RF-39 | no | cerrada | listo | 2 | — |
| 6 | avisos y franjas | RF-40 | no | cerrada | listo | 3 | — |
| 7 | consola del operador | RF-41 | no | cerrada | listo | 2 | — |
| 8 | precios | RF-42 | no | cerrada | listo | 2 | — |
| 9 | integración | INT-1 | no | construccion | — | 1 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-34 | 1 | lista | — |
| RF-35 | 1 | lista | — |
| RF-36 | 2 | lista | — |
| RF-37 | 3 | lista | — |
| RF-38 | 4 | lista | — |
| RF-39 | 5 | lista | — |
| RF-40 | 6 | lista | — |
| RF-41 | 7 | lista | — |
| RF-42 | 8 | lista | — |
| INT-1 | 9 | lista | — |

## Preguntas para smorales-ia
- **RF-34** · P1 · La respuesta RF-34 · P1 dice «Cambian la Spec RF-34»: ¿el responsable edita la fila RF-34 de la Spec (lista de 15 variables, regla de texto sobre `--primary` y `--destructive`, foco con `--ring`) y regenera el mapa (`pnpm spec:mapa`) en un cambio propio, ya que esta tarea no toca `docs/_md/`? · **Bloquea:** no (esta spec ya construye con la respuesta) · **Se resuelve con:** issue.md §Respuestas RF-34 · P1; Spec §1.9 RF-34; skill `leer-spec` «Si cambias la Spec».
- **RF-36** · P1 · Con `CAPABASE_DIAS_PRUEBA=1`, el texto literal de la respuesta queda «Incluye 1 días de prueba…». ¿Va en singular («1 día»)? · **Bloquea:** no (por omisión son 14; la spec usa el texto literal de la respuesta) · **Se resuelve con:** `issue.md` §Respuestas RF-36 · P2 y RN-06; respuesta de smorales-ia.
- **RF-37** · P1 · ¿El resumen del paso Listo dice «Hiciste tu {jobNoun} inicial» cuando el trabajo ya estaba hecho (S1), texto que la respuesta RF-37 · P2 no nombró? · **Bloquea:** no (se aplica la regla de la misma respuesta) · **Se resuelve con:** `issue.md:32`; v0 `asistente-bienvenida.tsx:108`.
- **RF-39** · P1 · Con la cuenta suspendida por impago, ¿se mantiene el texto del v0 «… Actualiza tu medio de pago para reactivarla; mientras tanto puedes ver y exportar tus datos.» aunque la pantalla no tenga todavía ese botón (S8)? · **Bloquea:** no (se deja el texto del v0; cambiarlo solo cambia C19) · **Se resuelve con:** Respuesta RF-39 · P2 (deja fuera la acción, no dice el texto) y `v0/plan/components/estructura/plan/plan-actual.tsx:17-18`; respuesta de smorales-ia.
- **RF-40** · P1 · Con la cuenta en `pago_pendiente`, ¿la acción de la franja sigue diciendo «Actualizar medio de pago» (texto que el núcleo ya manda, `cuenta.ts:46`) aunque Plan no tenga todavía ese botón, o cambia a otra etiqueta que lleve a Plan? · **Bloquea:** no (esta spec no cambia el texto del núcleo, §3 NO; otra etiqueta cambia solo `cuenta.ts:46` y el enlace de C17 (a)) · **Se resuelve con:** Respuesta RF-39 · P2 (la franja «dice qué pasó y enlaza a Plan»; la función va a un issue de seguimiento, no dice la etiqueta) y `01-spec-RF-39.md` §7 P1 (misma duda para el texto de la suspensión); respuesta de smorales-ia.
- **INT-1** · P1 · Choque entre specs de la tanda sobre el marco de Plan: RF-38 pone `ConfiguracionMarco` en el `layout` de `/configuracion` de cada nicho y avisa que «el contenedor de RF-39 no dibuja un segundo marco» (`01-spec-RF-38.md` §6), pero RF-39 · C27 pide que su contenedor muestre el encabezado «Configuración» y el menú (y su §2 cita un `ConfiguracionMarco` con `seccionActiva` y `puedeEditar` que la RF-38 rehecha ya no tiene). Construidos los dos, `/configuracion/plan` mostraría dos marcos y C4 fallaría. Propuesta: manda RF-38 (RF-39 §3 NO le deja el marco); RF-39 · C27 se lee «dentro del `layout` del nicho» (su prueba envuelve el contenedor con `ConfiguracionMarco`, como C4) y su línea del SÍ «La pantalla va dentro del marco…» se cumple con el `layout`. · **Bloquea:** no para INT-1 (C4 ya mide el resultado); sí conviene corregir `01-spec-RF-39.md` antes de construir el bloque 5, porque el test de RF-39 · C27 queda en un bloque cerrado y no se toca · **Se resuelve con:** `01-spec-RF-38.md` §3 SÍ y §6, `01-spec-RF-39.md` §3 NO y C27, Respuesta RF-38 · P2; respuesta de smorales-ia.
- **INT-1** · P2 · Dos definiciones de `destinoTrasEntrar`: RF-35 la crea en `src/comun/volver.ts` («es la que usa Entrar», su §3 SÍ) y RF-36 en `src/acceso/destino.ts` (su §3 y §4). INT-1 deja una sola (C13: `destino.ts` la re-exporta, Respuesta INT-1 · P3), sin cambiar su comportamiento: los casos de RF-36 · C11 son un subconjunto de los de RF-35 · C14. ¿Se corrige `01-spec-RF-36.md` antes del bloque 2 para que importe de `src/comun/volver.ts` en vez de crear `destino.ts`? · **Bloquea:** no (C13 y la fila de §4 ya unen) · **Se resuelve con:** `01-spec-RF-35.md` §3 y §4, `01-spec-RF-36.md` §3 y §4, Respuesta INT-1 · P3; respuesta de smorales-ia.
