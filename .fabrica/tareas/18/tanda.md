# Tanda #18 · Tanda: capa estructural A · base de cuentas y plataforma

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 4/8 «verificación, recuperación e invitaciones»
- **Bloques:** 8 · listos 3 · parciales 0 · bloqueados 0 · por hacer 5

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | aislamiento por empresa | RF-01, RF-02, RF-03 | sí | cerrada | listo | 1 | — |
| 2 | sesiones | RF-04, RF-05 | no | cerrada | listo | 1 | — |
| 3 | avisos y correo | RF-25, RF-26, RF-27, RF-29, RF-30 | no | cerrada | listo | 1 | — |
| 4 | verificación, recuperación e invitaciones | RF-06, RF-07, RF-08, RF-09 | no | construccion | — | 1 | — |
| 5 | planes, límites y estado | RF-10, RF-11, RF-12, RF-13 | no | spec | — | 0 | — |
| 6 | operadores y acceso | RF-14 | no | spec | — | 0 | — |
| 7 | consola y soporte | RF-15, RF-16, RF-17 | no | spec | — | 0 | — |
| 8 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-01 | 1 | lista | — |
| RF-02 | 1 | lista | — |
| RF-03 | 1 | lista | — |
| RF-04 | 2 | lista | — |
| RF-05 | 2 | lista | — |
| RF-25 | 3 | lista | — |
| RF-26 | 3 | lista | — |
| RF-27 | 3 | lista | — |
| RF-29 | 3 | lista | — |
| RF-30 | 3 | lista | — |
| RF-06 | 4 | lista | — |
| RF-07 | 4 | lista | — |
| RF-08 | 4 | lista | — |
| RF-09 | 4 | lista | — |
| RF-10 | 5 | lista | — |
| RF-11 | 5 | lista | — |
| RF-12 | 5 | lista | — |
| RF-13 | 5 | lista | — |
| RF-14 | 6 | lista | — |
| RF-15 | 7 | lista | — |
| RF-16 | 7 | lista | — |
| RF-17 | 7 | lista | — |
| INT-1 | 8 | lista | — |

## Preguntas para smorales-ia
- **RF-11** · P1 · Tras la tanda, `capabase_core/docs/PRIVACIDAD.md` nombrará `sesiones` (RF-04), `intentos` (RF-05), `avisos` (RF-25) y los cobros y la bitácora de plataforma (RF-16, `issue.md:48`), y su §7 dirá que la baja borra las sesiones y los avisos, pero ninguna spec suma `suscripciones` (RF-11 no está en el reparto de `issue.md:39-40`). ¿RF-11 suma a §2 una fila de la colección `suscripciones` y a §7 que la baja borra la suscripción, como RF-04 y RF-25, o basta la línea general de §4 (S12)? · **Bloquea:** no (un `.md` y un criterio de grep; ningún Cn de código cambia) · **Se resuelve con:** Respuestas RF-05 · P1, «RF-08 · PRIVACIDAD» y RF-16 · P1 (`issue.md:39-40`, `:48`) y `01-spec-RF-25.md` S13 («`PRIVACIDAD.md` describe lo que el núcleo guarda y lo que borra la baja»).
- **RF-15** · P1 · ¿`cobrosMes` del resumen suma también los cobros `pagado` del mes de una empresa ya dada de baja (S10, C21), o solo los de empresas vigentes? · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-15 («cobros del mes», sin acotar) y la respuesta RF-16 · P1 (`issue.md:48`: la baja conserva los cobros y `GET plataforma/payments` los lista). Si la respuesta es «solo vigentes», C21 pasa a esperar `cobrosMes: "49990"` y la fila `datos/cobros-plataforma.ts` sale de §4.
