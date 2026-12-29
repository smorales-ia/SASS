# Tarea #89 · borrador del bibliotecario para el barrido (no es decisión)
Captura = `aprendizajes/<archivo>.json:línea`. «nueva» = sin firma ni alias en el registro de esta rama. Copia (`es_fabrica: false`): lo `factory` va al buzón.
| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| Criterio «idéntico al anexo» choca con dev | spec/anexo-literal-vs-mezcla (juntar -integracion, -tarea-paralela, -dev-paralelo) | nueva | buzón (costó una vuelta) | 05-revisor-seguridad-vuelta3:47 · 06-aprobador-vuelta2:39 · 08-auditor-ciego:23 |
| Anexo con diff de un comando | spec/anexo-literal-con-diff | nueva | cita | 06-aprobador-vuelta1:32 |
| Frase ajena pegada en párrafo equivocado al mezclar | spec/conflicto-texto-legal-frase-ajena (alias git/conflicto-en-texto-legal) | nueva | bitácora (motivo de vuelta) | 06-aprobador-vuelta2:19 · 05-revisor-codigo-vuelta2:18 |
| Plazos comerciales sin código | spec/texto-legal-plazos-humanos (alias -sin-codigo, producto/textos-legales-pendientes-de-responsable) | alias de texto-legal/promesa-que-el-nucleo-no-cumple | issue pedido decision-de-producto | 06-aprobador-vuelta1:18 · 06-aprobador-vuelta3:34 · 05-revisor-seguridad-vuelta3:71 |
| Contraste del texto legal con el código | metodo/texto-legal-contraste-controles · spec/texto-legal-contrastado-con-codigo | segunda: alias de texto-legal/promesa-…; primera: proponer igual | cita (regla reglas-proyecto §Mensajes) | 05-revisor-seguridad-vuelta1:31, :54 · 08-auditor-ciego:69 |
| Pantallas prometen exportar y no hay dónde | ui/promesa-sin-pantalla | nueva (mirar spec/casos-abiertos-tanda-67) | issue pedido decision-de-producto | 05-revisor-ux-vuelta1:18 |
| Aviso al sitio de ventas sin datos nombrados | spec/politica-incompleta-aviso-ventas | proponer alias de spec/texto-legal-campos-enviados | sumar al issue ya pedido | 05-revisor-codigo-vuelta2:34 · -vuelta3:17 |
| Texto público que el riesgo ve «bajo» | spec/texto-legal-sin-regla-riesgo (alias texto-publico-comun-…) | proponer alias de factory/riesgo-avisos-sin-regla | `riesgo.reglas_proyecto` en factory.config.json (carril reglas) | 07-revisor-riesgo:26, :47 |
| Esqueleto de la tarjeta de plan con una línea menos (3 vueltas, sigue abierto) | ui/esqueleto-no-sigue-al-contenido | nueva | bitácora | 05-revisor-ui-vuelta1:19 · -vuelta3:19 |
| Falta fila de textos legales en el índice | brain/indice | nueva (nombre genérico: usar brain/indice-textos-legales) | fila en docs/brain/INDICE.md + pregunta de batería | 00-recepcion:30 |
| node_modules incompleto | entorno/node-modules-incompleto, -antes-de-vitest | alias de entorno/node-modules-desfasado (enviada) | sumar ocurrencia (FA-138) | 02-probador-rojo:17 · 03-constructor-vuelta1:51 |
| Heredoc frenado por el guardia (1 fuga) · escribir con Write | comandos/heredoc-bloqueado-por-el-guardia · comandos/escribir-con-write | proponer alias de factory/escribir-solo-con-write-edit (enviada) | sumar ocurrencia y fuga (FA-135) | 02-probador-rojo:32 · 03-constructor-vuelta1:21 |
| Total con IVA del servidor | ui/total-iva-del-servidor | nueva | cita RF-57 | 03-constructor-vuelta1:36 |
| Barrido de secretos limpio | secretos/barrido-diff-limpio | alias de secretos/barrido-diff-tanda | cita RO-86 | 05-revisor-seguridad-vuelta1:70 · -vuelta3:89 |
| Medir solo el commit de la vuelta | git/revision-vuelta-un-pendiente | nueva | cita | 05-revisor-seguridad-vuelta3:29 |
| `git grep` del criterio sin excluir .fabrica | factory/git-grep-exclusion-fabrica | nueva; lo dice FA-137 | alias o cita de FA-137 | 08-auditor-ciego:47 |
| `riesgo.mjs` con número de issue responde «alto» | comandos/riesgo-mjs-base-head | nueva | captura; buzón si trae síntoma, causa y prevención | 08-auditor-ciego:87 |

## Capturas inválidas contra el esquema (saltadas; el barrido decide si rescatarlas)
- `01-redactor-spec`: 3 `resumen` > 200. Trae spec/rn-02-exportar-sin-pantalla (:29), legal/plazos-sin-codigo (:44), spec/texto-literal-en-anexo (:59).
- `03-constructor-vuelta2` y `-vuelta3`: `reglas_relacionadas` con FA-*. Traen conflicto/conservar-ambos-lados-segun-tests, texto/leer-test-ajeno-antes-de-mover, verificacion/comando-literal-del-pendiente, anexo literal y node_modules.
- `05-revisor-codigo-vuelta1`: falta `verificable_con_codigo`. Trae spec/texto-repetido-en-pantallas (exportar).
- `05-revisor-seguridad-vuelta2` y `06-aprobador-vuelta3`: `resumen` > 200. Traen git/revision-tras-mezcla-con-integracion, contraste de la mezcla y aprobacion/pendiente-con-comando-verificable.
- `09-director` (sin commit al escribir esto): DF-* en `reglas_relacionadas` y `destino_sugerido: factory`. **No perder** mezcla/hook-cierre-revierte-archivos-de-la-integracion (:17, media, factory: el hook de cierre del constructor devolvió a HEAD 3 archivos traídos por la mezcla).

## `lecturas.no_encontrado`
- 00-recepcion: qué ADR fija los textos legales con plazos comerciales (no hallado; falta fila en el índice).
- 05-revisor-seguridad-vuelta1: qué datos manda cada nicho a Sentry (hallado en `capausuario_nicho_juridico/lib/errores.ts:7-12`, `instrumentation.ts:23-25`).
- De capturas inválidas: cómo verifica el auditor una copia literal sin leer issue.md (01) y contra qué base se revisa una vuelta por conflicto de mezcla (05-seguridad-vuelta2).
