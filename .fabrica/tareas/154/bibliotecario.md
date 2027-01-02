# Bibliotecario · tarea #154 (borrador para el barrido, no es decisión)

Copia (`es_fabrica: false`): lo de alcance `factory` va al buzón de salida, sin propuesta. 20 capturas, todas JSON válido.

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| 06-aprobador-v1:aprobador-01 | ui/toque-menor-44-regla-solo-en-revisor | alias de `ui/select-toque-menor-44` (bitácora, issue pedido) | ocurrencia + 1 vuelta del aprobador; reiterar la línea de 44 px en skill `stack-app` §Móvil (carril reglas, ya duda en PR #121) | plan-actual.tsx:140 · revisor-ui.md:39 |
| 05-revisor-ui-v1:revisor-ui-01 | ui/toque-menor-44 | alias de `ui/select-toque-menor-44` | misma ocurrencia (no sumar dos veces) | plan-actual.tsx:140 |
| 03-constructor-v2:constructor-02 | ui/toque-44px-movil | alias de `ui/select-toque-menor-44` | cita (regla_aplicada) | grep plan-actual.tsx:140 |
| 06-aprobador-v1/v2:aprobador-02 | ui/pie-dialogos-plan-h10 | posible alias de `ui/select-toque-menor-44` | bitácora (deuda baja preexistente) | dialogo-contratar.tsx:229 |
| 01-redactor-spec:01 | spec/texto-aviso-pago-manual | nueva | issue pedido `decision-de-producto` (RF-39 no fija la frase) | Especificacion_v0_3_2.md:144 |
| 01-redactor-spec:02 | spec/enlace-tus-datos-dialogo-cancelar | nueva | issue pedido `decision-de-producto` (issue pide más que RF-39) | issue.md:27 |
| 08-auditor:auditor-03 | ui/recarga-tras-accion-en-pantalla | posible alias de `ui/relectura-atada-a-un-solo-llamador` (#67) | bitácora + issue pedido `decision-de-producto` | configuracion-plan.tsx:181 |
| 08-auditor:auditor-02 | spec/cita-ro-estirada | posible alias de `spec/cita-del-pedido-no-coincide` | bitácora | reglas/ui.md:6 (RO-121) |
| 05-revisor-codigo-v1:01 | ui/comentario-atrasado-tras-quitar-llamador | alias de `metodo/comentario-desactualizado` | ocurrencia · bitácora | dialogo-contratar.tsx:79 |
| 01-redactor-spec:03 | spec/nombres-de-caso-repetidos | alias de `tests/casos-con-mismo-numero-en-tanda` (factory) | buzón si la captura trae síntoma/causa/prevención | configuracion-plan.test.tsx:329 |
| 08-auditor:auditor-01 | tests/nombre-de-caso-verificado | alias de `metodo/cotejo-por-nombre-de-caso` | cita | vitest --reporter=verbose |
| 02-probador-rojo:01 | tests/rojo-primera-asercion | alias de `tests/rojo-por-asercion` | ocurrencia | vitest: 8 failed · not called |
| 05-revisor-seguridad-v1:02 | secretos/falso-positivo-ce2 | nueva (factory) | buzón de salida | 01-spec.md:80 («secreto» de CE2) |
| 09-director:director-01 | revisores/captura-vuelta-literal-K | nueva (factory) | buzón de salida; verificable con código (archivo `vueltaK` vacío) | wc -c …vueltaK.json → 0 · revisor-ui.md:59 dice `vueltaK.json` |
| 09-director:director-02 | reanudador/relevo-antes-del-reset | nueva (factory) | captura (sin inconveniente; no se envía) | estado.mjs reanudar 154 |
| 05-revisor-seguridad-v2:01 | metodo/vuelta-incremental | alias de `metodo/vuelta-dos-tres-diffs` (enviada) | solo ocurrencia | git diff --stat 23c9810 HEAD |
| 05-revisor-seguridad-v1:01, v2:02 | api/rol-en-servidor | alias de `api/capa-servidor-sesion-y-rol` (RO-118) | cita ×2 | capabase.ts:1206 · contratar.ts:55 |
| 03-constructor-v1:01 | ui/reutilizar-dialogo-existente | alias de `factory/reutilizar-patron-vecino` (FA-125) | cita | git diff --stat |
| 03-constructor-v1:02 | mensajes/contrastar-con-codigo | alias de `texto-legal/promesa-que-el-nucleo-no-cumple` | cita | contratar.ts:13 |
| 03-constructor-v2:01 | informe/contrastar-cita-con-disco | alias de `metodo/contrastar-informe-ajeno` (FA-111) | cita | seccion-tus-datos.tsx:127 |
| 07-revisor-riesgo:01 | factory/riesgo-confirmacion-no-es-escritura-nueva | nueva | cita (sin destino) | riesgo.mjs → bajo |
| 06-aprobador-v2:01 | aprobacion/vuelta2-pendientes-cerrados | nueva | bitácora (entrada agrupada de #154) | plan-actual.tsx:140 |

**Capturas inválidas:** ninguna (04-probador-gate-v1/v2, 05-revisor-codigo-v2, 05-revisor-ui-v2 y 05-revisor-ux-v1/v2 sin ítems).

**`lecturas.no_encontrado` (carril reglas: índice o tema + pregunta para la batería):**
- 00-recepcion: «¿Existe /configuracion/privacidad en el nicho genérico?» Sí: `capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx` (el glob falló por el grupo `(app)`). INDICE.md:48 dice «Configuración → Privacidad» sin ruta: agregar la ruta de los dos nichos. Pregunta candidata, ámbito `ui`.
- 01-redactor-spec: frase del aviso de pago manual. No hay literal (RF-39): va por el issue pedido de arriba, no por el índice.
- 06-aprobador-v1: «¿Qué alto mínimo de toque a 375 px?» Solo en `.claude/agents/revisor-ui.md:39`: la línea de 44 px en `stack-app` §Móvil + pregunta candidata, ámbito `ui`.
