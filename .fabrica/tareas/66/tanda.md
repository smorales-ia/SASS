# Tanda #66 · Tanda: cierre 4 · visto bueno, informe final y seguimiento

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** bloqueada · **Bloque en curso:** 1/7 «etapas e informe final»
- **Bloques:** 7 · listos 0 · parciales 0 · bloqueados 1 · por hacer 6
- **BLOQUEADA** en «aprobacion»: bloque base 1/7 «etapas e informe final»: aprobacion: bloque base 1/7 sin «listo» tras 3 vueltas — 3 medias nuevas: código interno «cierre error_*» en la bitácora (capabase.ts:2189), literal duplicado en informe-final/page.tsx:473 y capabase.ts:2024, sin prueba permanente de manual/guarda origin user/detail saneado (capabase.ts:2087)

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | etapas e informe final | RF-67, RF-71 | sí | bloqueada | BLOQUEADO | 3 | aprobacion: bloque base 1/7 «etapas e informe final»: aprobacion: bloque base 1/7 sin «listo» tras 3 vueltas — 3 medias nuevas: código interno «cierre error_*» en la bitácora (capabase.ts:2189), literal duplicado en informe-final/page.tsx:473 y capabase.ts:2024, sin prueba permanente de manual/guarda origin user/detail saneado (capabase.ts:2087) |
| 2 | cotejo por mutuaria | RF-68 | no | spec | — | 0 | — |
| 3 | correo de visto bueno y respuesta | RF-69, RF-70 | no | spec | — | 0 | — |
| 4 | plazos y vencimientos | RF-72 | no | spec | — | 0 | — |
| 5 | seguimiento por enlace | RF-73 | no | spec | — | 0 | — |
| 6 | reportes, registro y eliminación | RF-74, RF-75 | no | spec | — | 0 | — |
| 7 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-67 | 1 | lista | — |
| RF-71 | 1 | lista | — |
| RF-68 | 2 | lista | — |
| RF-69 | 3 | lista | — |
| RF-70 | 3 | lista | — |
| RF-72 | 4 | lista | — |
| RF-73 | 5 | lista | — |
| RF-74 | 6 | lista | — |
| RF-75 | 6 | lista | — |
| INT-1 | 7 | lista | — |

## Preguntas para smorales-ia
- **RF-75** · P1 · ¿Aceptas los dos textos públicos de S11 (política de privacidad y portada), que reemplazan las frases que dicen que la carpeta de entrega se mantiene? · **Bloquea:** no (C23 mide el contenido, no la frase) · **Se resuelve con:** skill `reglas-proyecto` §Mensajes («un texto público o legal solo promete lo que el código hace hoy»); Spec §1.14 RF-75.
