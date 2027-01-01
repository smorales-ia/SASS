# Bibliotecario · tarea #95 (borrador para el barrido; no decide)
Claves: c:L = captura en `aprendizajes/`, línea (NN = prefijo, -vK = vuelta) · ítems: 37 · inválidas: ninguna.
«buzón» = alcance factory o plataforma: va a `para-la-fabrica.json` (copia instalada), nunca a una RO local.

| Ítem(s) | Firma | ¿Existe? (o alias de) | Destino propuesto | Evidencia |
|---|---|---|---|---|
| rev-ui-01, ux-01, aprob-01 (obligatorio efectivo no llega a la fila) | ui/obligatorio-efectivo | nueva (alias ui/obligatorio-efectivo-en-fila) | bitácora (1 vuelta); mirar prueba de la fila | 05-revisor-ui-v1:L20 · 05-revisor-ux-v1:L30 · 06-aprobador-v1:L22 |
| constr-v2-01, codigo-v1-01, ui-02, aprob-02 (opción de formato sin todos sus llamadores) | spec/llamadores-de-formato | nueva (alias ui/formato-editable-montos, ui/opcion-del-campo-en-el-formateador-de-pantalla, codigo/formato-de-campo-con-dos-fuentes); ver FA-51 | bitácora (1 vuelta) | 03-constructor-v2:L21 · 05-revisor-codigo-v1:L20 · 05-revisor-ui-v1:L32 · 06-aprobador-v1:L42 |
| spec-01 (reglas de escritura fuera de la Spec) | spec/reglas-escritura-fuera-de-spec | nueva | issue `decision-de-producto` | 01-redactor-spec:L37 |
| spec-02 (ADR-010 frente a datos fuera de la matriz) | spec/adr-010-datos-fuera-de-matriz | nueva | duda para el responsable (con el issue de arriba); ADR solo si responde que sí | 01-redactor-spec:L57 |
| spec-03, director-01 (spec rehecha sin mezclar dev) | factory/retomar-sin-traer-integracion | alias: ya trae reanudar/respec-antes-de-mezcla; sumar espera/respec-antes-de-mezcla | buzón (enviada): solo ocurrencia | 01-redactor-spec:L79 · 09-director:L20 |
| spec-04 (agregado del issue sin «Respuestas») | factory/respuestas-como-agregado | existe (captura) | buzón, ya con síntoma, causa y prevención | 01-redactor-spec:L99 |
| rojo-01 (prueba vieja sin listar; fuga) | factory/probador-rojo-fuera-de-tabla-4 | alias spec/pruebas-viejas-sin-listar (como spec/pruebas-viejas-fuera-de-lista) | buzón (enviada): ocurrencia y fuga de RO-99 | 02-probador-rojo:L18 |
| constr-v1-01 (campo nuevo rompe prueba vieja) | tests/prueba-previa-fragil-ante-cambio-aditivo | alias tests/registro-de-antes-sin-claves-nuevas | cita de su regla (RO-99) | 03-constructor-v1:L21 |
| auditor-04, constr-v2-02 (pruebas viejas intactas) | tests/prueba-previa-fragil-ante-cambio-aditivo | alias tests/pruebas-viejas-intactas, tests/test-extra-en-archivo-propio | cita RO-99 | 08-auditor-ciego:L78 · 03-constructor-v2:L43 |
| rojo-02, seg-v2-03 (sed o redirección bloqueados) | factory/escribir-solo-con-write-edit | alias candado-sed-con-asterisco ya está; sumar comandos/docx-texto-sin-escribir | buzón (enviada): ocurrencia | 02-probador-rojo:L37 · 05-revisor-seguridad-v2:L62 |
| constr-v1-03, auditor-01 (vitest con ruta de test bajo candado) | factory/candado-redireccion-nombra-test | alias factory/candado-vitest-ruta-de-test, factory/auditor-vitest-por-nombre | buzón (enviada); sumar la solución `-t` | 03-constructor-v1:L66 · 08-auditor-ciego:L22 |
| auditor-02 (asterisco de regex tomado por comodín) | comandos/comodin-bloqueado-por-candado | alias factory/candado-asterisco-regex | buzón (enviada): ocurrencia | 08-auditor-ciego:L43 |
| constr-v1-02 (Edit sin el espacio final) | factory/edit-espacio-final | nueva | buzón | 03-constructor-v1:L47 |
| director-02 (commit antes de `estado.mjs vuelta`) | estado/commit-antes-de-vuelta | nueva | buzón | 09-director:L34 |
| aprob-v2-01 (ampliar §4 antes de la vuelta) | factory/spec-4-antes-de-vuelta | nueva (regla_aplicada) | cita; buzón solo si junta síntoma, causa y prevención | 06-aprobador-v2:L22 |
| codigo-v2-01, aprob-v2-02 (prueba de «no cambia» que no distingue) | tests/caso-negativo-discriminante | nueva (alias tests/valor-que-no-distingue; alcances distintos: proyecto y factory) | buzón; bitácora | 05-revisor-codigo-v2:L19 · 06-aprobador-v2:L38 |
| constr-v1-05 (grep de criterio y comentarios) | grep-de-coleccion/comentarios-cuentan | alias tests/grep-de-criterio-sin-comentarios | cita RO-119 | 03-constructor-v1:L99 |
| constr-v1-04, constr-v2-03 (reutilizar lo que ya existe) | metodo/reutilizar-antes-de-crear | alias metodo/reutilizar-del-nucleo, ui/reutilizar-fila-existente | cita | 03-constructor-v1:L84 · 03-constructor-v2:L58 |
| seg-v1-01, seg-v2-01 (servidor decide sesión y obligatorio) | api/permiso-lo-decide-el-servidor | alias api/cliente-no-decide-obligatorio, api/ruta-existente-metodo-nuevo | cita (RO-118, ADR-010) | 05-revisor-seguridad-v1:L28 · -v2:L28 |
| seg-v1-02 (comparar texto de un .docx) | metodo/revision-de-docx-sin-abrir | alias tests/docx-diff-texto | buzón (enviada): ocurrencia | 05-revisor-seguridad-v1:L46 |
| seg-v2-02 (nombre propio contrastado en dev) | comandos/ro-86 | alias tests/nombre-propio-ya-en-dev | cita RO-86 | 05-revisor-seguridad-v2:L45 |
| riesgo-01 (reglas de riesgo dieron alto) | factory/riesgo-avisos-sin-regla | alias factory/riesgo-reglas-proyecto-motor | cita | 07-revisor-riesgo:L23 |
| riesgo-02, riesgo-03 (pack.ts y util/chile.ts salen «bajo») | factory/riesgo-pack-datos-escritura · factory/riesgo-util-montos-nucleo | nuevas, alcance proyecto (ver factory/riesgo-pack-bloquea-generacion) | issue `aprendizaje-a-codigo`: reglas en `factory.config.json` | 07-revisor-riesgo:L38, L58 |
| auditor-03 (espacio tras coma; sin prettier) | tests/formato-sin-prettier | nueva | solo registro (captura); no es falla | 08-auditor-ciego:L63 |

## Lecturas no encontradas (candidatas a índice y batería)
- 00-recepcion: qué regla hace un campo obligatorio según la matriz (solo en `lib/pack.ts` y RF-58).
- 00-recepcion: dónde dice «la lógica va en el núcleo sin términos del rubro» (ADR-002 y skill reglas-proyecto, no ADR-045).
- 01-redactor-spec: cómo es `personIssues` de #93 (la rama no traía dev) y qué deja a #95 la spec de #96 (rama hermana).
