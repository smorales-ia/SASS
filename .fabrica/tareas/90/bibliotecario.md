# Borrador para el barrido · tarea #90 (no decide nada; lo entra el barrido)
Evidencia = `aprendizajes/<archivo>.json:línea de la firma`. Buzón = alcance factory/plataforma (copia): solo viaja con síntoma, causa y prevención.

| ítem → firma propuesta | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|
| break-words en rejilla sin columna acotada desborda; 6 firmas (rejilla-columna-implicita, break-words-en-grilla/rejilla/grid-auto, aprobador/pendiente-css-sin-contenedor) → `ui/break-words-en-grid-auto-desborda` | nueva (`ui/monto-sin-break-all` es otra) | plataforma:tailwind: buzón (hay síntoma, causa, prevención); costó la vuelta 3; candidato a check (issue a código) | 06-aprobador-vuelta2:33; 03-constructor-vuelta3:22; 05-revisor-codigo-vuelta2:24; 09-director:34 |
| diálogo sin alto máximo en teléfono (4 firmas: alto-maximo-movil, sin-scroll, sin-alto-maximo-movil) → `ui/dialogo-sin-alto-maximo` | sí (bitácora, 3.ª tarea) | suma ocurrencia; costó vuelta 2; skill `stack-app` §Móvil (propuesta ya citada, pero no está en la skill de `origin/fabrica/aprendizajes`) + check | 06-aprobador-vuelta1:40; 05-revisor-ux-vuelta1:27 |
| botones de 40 px → `ui/select-toque-menor-44` (alias `ui/blanco-toque-44-movil`) | sí (bitácora, 5.ª tarea) | suma ocurrencia; FA-139 ya fija 44 px (posible fuga); mismo §Móvil | 06-aprobador-vuelta1:62 |
| no-desborde probado por nombre de clase (+ medir en navegador; medición de otro revisor) → `tests/desborde-medido-por-nombre-de-clase` | nueva; parecida a `tests/presencia-previa-por-clase` (no es la misma) | factory: captura/buzón si completa | 05-revisor-codigo-vuelta2:39; 06-aprobador-vuelta2:55; 06-aprobador-vuelta3:31 |
| exclusión sin caso que la distinga → `tests/exclusion-sin-caso-que-la-mida` | nueva; revisar `spec/regla-nueva-sin-criterio-del-camino-de-respaldo` | captura (sin prevención) | 05-revisor-codigo-vuelta1:40 |
| pago manual sobre pasarela viva no se cancela; 4 firmas (baja-pago-manual, manual-con-pasarela-viva, manual-con-suscripcion-externa, baja-cobro-pasarela-pendiente) → `cobro/baja-manual-con-suscripcion-externa` | nueva | issue pedido `decision-de-producto` (incluye qué responde un 2.º DELETE de Lemon Squeezy) | 05-revisor-codigo-vuelta1:23; 06-aprobador-vuelta1:83; 06-aprobador-vuelta3:49; 07-revisor-riesgo:43 |
| Spec sin RF de baja ni «Tus datos» → `spec/baja-empresa-sin-rf` | alias de `spec/respuestas-sin-volver-a-la-spec` | suma al issue pedido de Spec ya existente | 01-redactor-spec:30 |
| 409 de pasarela no configurada → `spec/baja-pasarela-no-configurada` | nueva | decisión tomada (solo historia) | 01-redactor-spec:62 |
| «operaciones» en el paquete común (2 firmas) → `ui/termino-de-rubro-en-pantalla-comun` | sí (bitácora; duda abierta) | suma ocurrencia a la duda para el responsable | 01-redactor-spec:46; 08-auditor-ciego:47 |
| `deEmpresa` crea al leer (3 firmas) → `api/get-que-escribe-almacenamiento` (alias `api/lectura-que-escribe`) | parecida (GET que escribe); confirmar alias | suma ocurrencia; ya tiene issue a código | 05-revisor-seguridad-vuelta1:75; -vuelta3:65; 08-auditor-ciego:66 |
| saneo del error de pasarela no está en el contrato → `secretos/error-proveedor-en-log` | sí (alias `secretos/log-mensaje-de-proveedor`) | suma ocurrencia; caso en `contrato.test-kit.ts` (issue a código) | 05-revisor-seguridad-vuelta1:53 |
| node_modules atrasado → `entorno/node-modules-desfasado` | sí (enviada) | solo ocurrencia | 02-probador-rojo:22 |
| literal de un `.md` en una línea → `factory/grep-frase-md-envuelto` | sí (captura) | ahora hay prevención: ver si completa para el buzón | 03-constructor-vuelta1:57 |
| criterio de `.md` por números de línea → `tests/criterio-md-por-numeros-de-linea` | nueva | captura | 08-auditor-ciego:31 |
| redactor agotó turnos → `factory/redactor-borrador-tarde` | nueva (Grep sin otra regla) | captura/buzón si completa (trae prevención) | 01-redactor-spec:94 |
| ruta en variable negada → `factory/candado-grep-variable` (alias `candado/ruta-en-variable`) | sí (enviada; DF-008) | solo ocurrencia | 05-revisor-ui-vuelta3:20 |
| `issue.md` cambia «Recibido» y ensucia el árbol → `director/issue-md-fecha-ensucia-arbol` | nueva | factory: buzón (falta causa escrita) o issue a código en la fábrica | 09-director:20 |
| INDICE sin fila de baja → `brain/indice-sin-baja-de-cuenta` | nueva | carril reglas: fila en el índice + pregunta para la batería | 00-recepcion:31 |
| citas: RO-118 (`api/rol-antes-de-*`), RO-99 (`tests/mock-sdk-parcial`), RO-86 (`secretos/valores-de-prueba…`), FA-97, FA-125 (reutilizar, 2), FA-128 | RO/FA vigentes | solo cita, sin fuga | 03-constructor-vuelta1:26,42 |
| citas de método: vuelta sin superficie nueva (`metodo/vuelta-dos-tres-diffs`), gate medido (`factory/gate-medido-por-auditor`), riesgo alto en cobro/engine | las dos primeras sí; riesgo: cita sin regla nueva | solo ocurrencia | 05-revisor-seguridad-vuelta2:28; 08-auditor-ciego:82; 07-revisor-riesgo:25 |

**Capturas inválidas:** ninguna detectada (todas leen como JSON; no se validaron contra el esquema).
**lecturas.no_encontrado** (índice/tema + pregunta candidata para `docs/brain/pruebas/bateria-ciega.json`):
- Dar de baja una empresa y exportar sus datos: no hay ADR, RO ni RF, solo `capabase_core/docs/PRIVACIDAD.md` §6-7 (00-recepcion, 01-redactor-spec).
- Contrato `ProveedorCobro`: no dice qué puede llevar un error de adaptador (05-revisor-seguridad-vuelta1).
- Alto máximo de un diálogo y cómo comprobar el desborde sin anchos en jsdom (05-revisor-ui-vuelta1 y 2); blanco de 44 px sin escribir en el proyecto, está en FA-139 (06-aprobador-vuelta1).
- Qué es «término de rubro» según ADR-045 (08-auditor-ciego).
