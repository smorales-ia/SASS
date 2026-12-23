# Tanda #65 · Tanda: cierre 3 · escritura con matrices por mutuaria

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 9 · listos 0 · parciales 0 · bloqueados 0 · por hacer 9
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | matrices y mantenedores | RF-58, RF-61 | sí | spec | — | 0 | — |
| 2 | personas: segundo comprador y datos | RF-59, RF-60 | no | spec | — | 0 | — |
| 3 | insumos completos | RF-63 | no | spec | — | 0 | — |
| 4 | validaciones cruzadas | RF-64 | no | spec | — | 0 | — |
| 5 | origen y confianza por dato | RF-65 | no | spec | — | 0 | — |
| 6 | lista, búsqueda y archivo | RF-62 | no | spec | — | 0 | — |
| 7 | crear desde insumos y en lote | RF-66 | no | spec | — | 0 | — |
| 8 | cobro: detalles de la tanda 1 | RF-21, RF-23 | no | spec | — | 0 | — |
| 9 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-58 | 1 | lista | — |
| RF-61 | 1 | lista | — |
| RF-59 | 2 | lista | — |
| RF-60 | 2 | lista | — |
| RF-63 | 3 | lista | — |
| RF-64 | 4 | lista | — |
| RF-65 | 5 | lista | — |
| RF-62 | 6 | lista | — |
| RF-66 | 7 | lista | — |
| RF-21 | 8 | lista | — |
| RF-23 | 8 | lista | — |
| INT-1 | 9 | lista | — |

## Preguntas para smorales-ia
- **RF-58** · P1 · ¿Una empresa que ya subió su plantilla propia de la escritura por la vía anterior debe verla convertida en matriz (y de qué mutuaria)? Hoy en `dev` solo está la empresa de demostración · **Bloquea:** no · **Se resuelve con:** S6 (no se usa ni se borra); el responsable puede volver a subirla como matriz en Plantillas.
- **RF-58** · P2 · ¿Los textos de S8 sirven así? · **Bloquea:** no · **Se resuelve con:** issue #65 «Notas» (supuesto más simple); se corrigen en la revisión.
- **RF-61** · P1 · ¿Bancos alzantes y Apoderados se eligen en la operación (por ejemplo, para completar quién alza en la cláusula de alzamiento, hoy «______»), o en esta tanda solo se mantienen? · **Bloquea:** no (esta spec solo los mantiene, NO y §8) · **Se resuelve con:** Spec §1.13 RF-61 (no lo dice) · `scripts/construir-plantilla.mjs:77`
- **RF-64** · P1 · ¿Los textos de S7 (aviso de diferencia, aviso de otra persona, «Escribe el motivo.» y los de la sección) quedan así? · **Bloquea:** no · **Se resuelve con:** revisión del responsable en el PR (Spec §1.13 no trae literales).
- **RF-64** · P2 · ¿Comparar también los datos del segundo comprador (RF-59) cuando exista? · **Bloquea:** no · **Se resuelve con:** Spec RF-64 (hoy nombra solo al comprador; queda fuera).
- **RF-65** · P1 · ¿Los textos «Nivel alto/medio/bajo», «Página N» e «Imagen de {archivo}» quedan así? · **Bloquea:** no · **Se resuelve con:** revisión del responsable en el PR (Spec §1.13 no trae literales).
- **RF-65** · P2 · ¿Un dato de nivel bajo debe exigir confirmación aunque su `confidence` numérica sea ≥ 0.7? · **Bloquea:** no · **Se resuelve con:** Spec RF-65 (hoy solo pide ordenar primero; queda S9).
- **RF-66** · P1 · ¿La propuesta debe usar la lectura con IA cuando está activa, para ODE escaneadas? · **Bloquea:** no · **Se resuelve con:** S1 (lector local); RF-66 no lo pide.
- **RF-66** · P2 · ¿Los textos de S8 sirven así? · **Bloquea:** no · **Se resuelve con:** issue #65 «Notas» (supuesto más simple); se corrigen en la revisión.
- **RF-21** · P1 · Al contratar un plan manual desde `suspendida (impago)`, ¿se anula también la suscripción pagada de Mercado Pago, o solo los intentos sin pagar que nombra el punto (a)? · **Bloquea:** no (S1: se anula, como con un plan con precio; C4) · **Se resuelve con:** respuesta de `smorales-ia` en el issue. Si es «solo los sin pagar», C4 cambia y `anularAnteriores` necesita saber si el plan va por `manual`.
- **RF-23** · P1 · Con la cuenta `activa` o `pago_pendiente` y la suscripción pagada ya cancelada en la pasarela, el 409 nuevo le dice al admin «Vuelve a contratar un plan.», pero `POST account/subscribe` le responde 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.» hasta que la cuenta queda suspendida (`contratar.ts:45`; en `activa`, al llegar a `periodoFin`; en `pago_pendiente`, a los `CAPABASE_DIAS_GRACIA` días). ¿Se deja así (contrata cuando la cuenta se suspende) o se permite contratar antes en ese caso? · **Bloquea:** no (queda así: el pedido solo pide el texto del 409 y esta spec no toca `contratar.ts`) · **Se resuelve con:** Spec §1.6 RF-23 («el admin debe volver a contratar») y RF-21; respuesta RF-21 · P4 de #22; respuesta de smorales-ia.
- **INT-1** · P1 · ¿Una matriz que usa una etiqueta derivada (p. ej. `{comprador.cedulaTexto}`) debe dar por presente el campo del que sale (`comprador.tipoCedula`) en «Faltan estas etiquetas»? · **Bloquea:** no (S4: hoy sale como faltante, solo informa) · **Se resuelve con:** Spec §1.13 RF-58 («muestra las que faltan o sobran», sin definir «faltan»); respuesta de `smorales-ia` en el issue.
