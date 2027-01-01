# Bibliotecario · tarea #94 (borrador para el barrido; no decide)

Capturas en `aprendizajes/` (archivo:línea). Copia (`es_fabrica: false`): lo `factory` va al buzón solo si trae síntoma, causa y prevención.

| ítem | firma propuesta | ¿existe? / alias de | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01, redactor-spec-01 | `spec/cita-de-requisito-equivocada` (une `spec/rn-mal-citada`) | nueva | bitácora (issue cita RN-10 y RF-63, que tratan de otra cosa) | 00-recepcion:35 · 01-redactor-spec:31 |
| redactor-spec-02 | `spec/lector-local-sin-requisito` | nueva; ADR-013 lo cubre en parte | bitácora; fila en INDICE + batería (ver abajo) | 01-redactor-spec:50 |
| redactor-spec-03 | `spec/riesgo-por-llamadores` | nueva (cercana a `spec/nivel-riesgo-esperado`, no igual) | bitácora | 01-redactor-spec:67 |
| redactor-spec-04 | `factory/redactor-sin-bash-ni-edit` | enviada (alias nuevo `spec/criterio-comando-sin-correr`) | sumar ocurrencia | 01-redactor-spec:86 |
| probador-rojo-01 | `tests/firma-nueva-tipada` | nueva | captura (faltan síntoma, causa y prevención) | 02-probador-rojo:17 |
| probador-rojo-02, constructor-02 (v1) | `entorno/node-modules-desfasado` | enviada (alias `entorno/dependencias-atrasadas`) | sumar ocurrencia; cita FA-138 | 02-probador-rojo:35 · 03-constructor-vuelta1:38 |
| constructor-01 (v1) | `metodo/leer-vecinos-antes-de-cambiar` | nueva | cita (regla_aplicada) | 03-constructor-vuelta1:23 |
| constructor-03 (v1), revisor-seguridad-02 (v1) | `spec/nucleo-sin-terminos-de-rubro` (une `spec/criterio-grep-diff`) | ADR-045; cercana a `spec/grep-terminos-rubro-con-limite` | cita ADR-045 | 03-constructor-vuelta1:52 · 05-revisor-seguridad-vuelta1:53 |
| revisor-codigo-01, aprobador-01 (v1) | `dato/cita-literal-del-texto-leido` (alias `tests/cita-literal-sin-prueba`) | nueva | bitácora + issue pedido `aprendizaje-a-codigo`: prueba de la cita de planilla con celdas saltadas (RF-65) | 05-revisor-codigo-vuelta1:23 · 06-aprobador-vuelta1:25 |
| aprobador-01 (v2), revisor-riesgo-03 | `factory/pendiente-seguridad-sin-test` | enviada (alias nuevos `spec/pendiente-sin-ruta-de-prueba`, `factory/pendiente-sin-prueba-por-candado`) | sumar ocurrencia | 06-aprobador-vuelta2:24 · 07-revisor-riesgo:57 |
| revisor-seguridad-01 (v1), -03 (v2) | `comandos/ro-86` | regla (alias `tests/aislamiento-base-real`) | cita RO-86 / RO-45 | 05-revisor-seguridad-vuelta1:35 · -vuelta2:66 |
| revisor-seguridad-03 (v1), -02 (v2) | `api/origen-del-dato-en-regex` | captura (alias `api/regex-desde-config`, `api/regex-sobre-texto-usuario`); ver `api/regex-patron-del-pack-no-del-usuario` | cita | 05-revisor-seguridad-vuelta1:70 · -vuelta2:49 |
| revisor-seguridad-01 (v2) | `metodo/vuelta-dos-tres-diffs` | enviada (alias `metodo/revision-por-vuelta`) | sumar ocurrencia | 05-revisor-seguridad-vuelta2:30 |
| revisor-riesgo-01 | `factory/riesgo-avisos-sin-regla` | codigo (alias `…-reglas-proyecto-motor`) | cita | 07-revisor-riesgo:22 |
| revisor-riesgo-02 | `factory/riesgo-avisos-sin-regla` (alias `factory/riesgo-lector-local-nucleo`) | mismo hueco en otra carpeta | carril reglas: sumar `capabase_core/src/ai/**` a `riesgo.reglas_proyecto` (hoy no está; #94 salió alto solo por `engine/**`) | 07-revisor-riesgo:37 |
| auditor-ciego-01 | `metodo/sonda-auditor-fuera-del-repo` | nueva | captura (falta la causa) | 08-auditor-ciego:27 |
| auditor-ciego-02 | `spec/alcance-no-cambio-colateral` | nueva | bitácora (indexOf por substring unificado: cambia una lectura) | 08-auditor-ciego:46 |
| auditor-ciego-03 | `spec/enum-fuera-de-options` | nueva | issue pedido `decision-de-producto`: ¿un campo de opciones acepta un texto fuera de la lista? | 08-auditor-ciego:65 |
| auditor-ciego-04 | `factory/candado-no-se-rodea` | captura (alias `comandos/guardia-no-se-reintenta`) | cita FA-141 | 08-auditor-ciego:81 |

## Capturas inválidas contra el esquema (se anotan y se saltan)
- `03-constructor-vuelta2.json`: dos `resumen` de más de 200 caracteres y `FA-128` fuera del patrón de `reglas_relacionadas`. Se salta: `alcance/prueba-extra-fuera-de-s4` (cita FA-128); su `constructor-02` repite `dato/cita-literal-del-texto-leido`.
- `09-director.json`: `DF-047` y `DF-020` fuera del patrón. Se salta: `espera/issue-md-antes-de-mezcla` (2.ª vez; ya es `director/issue-md-fecha-ensucia-arbol`) y `aprobador/pendiente-sin-prueba-por-candado` (= `factory/pendiente-seguridad-sin-test`).

## `lecturas.no_encontrado` (candidatas a INDICE y batería, con `ambito`)
- ¿Qué fila del INDICE cubre `capabase_core/src/ai/` (lector local) y qué regla dice «ante la duda, vacío»? Hallado: ADR-013 y `CLAUDE.md` «Reglas de oro»; sin fila en INDICE (00-recepcion, 01-redactor-spec).
- ¿Dónde están las muestras del nicho genérico que cita C6? No existen en el repo (00-recepcion).
- ¿Qué valores de prueba estándar del núcleo se distinguen de un secreto real? Solo en `capabase_core/test/` (05-revisor-seguridad-vuelta1).
- ¿Con qué comando se valida una captura contra el esquema? No hay validador suelto (08-auditor-ciego); explica las dos inválidas de arriba.
