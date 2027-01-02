# Bibliotecario · tarea 151 · modo tarea (borrador para el barrido, no es una decisión)

Capturas en `aprendizajes/` (10 válidas, 1 inválida). Firmas ya en el libro mayor: se suma la ocurrencia, sin texto nuevo.

| Ítem | Firma propuesta | ¿Existe? (o alias de) | Destino propuesto (escalera) | Evidencia |
|---|---|---|---|---|
| recepcion-01, redactor-spec-02 | `spec/texto-legal-sin-subir-version` | Alias: `proyecto/textos-legales-version`, `spec/textos-legales-version` (captura, #82) | 2.ª tarea: contradicción cabecera `legal.ts`/índice vs. no subir versión ⇒ issue pedido `decision-de-producto` (una línea) | `00-recepcion.json:35` · `01-redactor-spec.json:52` |
| recepcion-02 | `proyecto/textos-legales-respuestas` | Nueva | Bitácora #151 (junto al bloqueo y desbloqueo de recepción) | `00-recepcion.json:50` |
| redactor-spec-01 | `brain/indice-textos-legales` | Alias: `brain/indice-legal-test` (captura, #89 #93) | La fila ya existe y tiene un dato falso (`INDICE.md:49` nombra solo `lib/legal.test.ts`) ⇒ corrección del índice `[índice]` en el carril reglas + pregunta de batería | `01-redactor-spec.json:34` |
| redactor-spec-03 | `spec/textos-legales-dolares` | Nueva (cercana: `api/aviso-monto-por-moneda-del-proveedor`) | Respuesta 4 («solo pesos») vs. RF-44 ⇒ issue pedido `decision-de-producto` | `01-redactor-spec.json:68` |
| redactor-spec-04, revisor-codigo-01, revisor-seguridad-03, aprobador-02 | `spec/textos-legales-coherencia-pendiente` | Nueva; las otras tres son alias. Es la regla de `reglas-proyecto` §Mensajes («solo promete lo que el código hace») sobre párrafos fuera del alcance | Un solo issue pedido `decision-de-producto` (párrafos que aún dicen «pedir la baja», «Devoluciones» sin oposición ni cierre) | `01-redactor-spec.json:84` · `05-revisor-codigo-vuelta1.json:22` · `05-revisor-seguridad-vuelta1.json:68` · `06-aprobador-vuelta1.json:36` |
| redactor-spec-05 | `spec/criterio-sin-lineas-en-blanco` | Nueva (alcance `factory`) | Buzón todavía no: faltan síntoma, causa y prevención. Queda en captura | `01-redactor-spec.json:100` |
| probador-rojo-01 | `tests/literales-contra-spec` | Nueva (cercanas: `spec/ayudantes-y-literales-fijados`, `spec/issue-contra-mensajes-literales`) | Captura (`factory`, faltan síntoma, causa y prevención) | `02-probador-rojo.json:17` |
| constructor-01 | `factory/reutilizar-patron-vecino` | Alias: `metodo/reutilizar-constante` (cita FA-125) | Cita (`regla_aplicada`) | `03-constructor-vuelta1.json:21` |
| constructor-02, auditor-04 | `tests/template-literal-interpolacion` | Nueva; `tests/literal-con-template` es alias | Captura; buzón (`plataforma:typescript`) no: faltan causa y prevención | `03-constructor-vuelta1.json:36` · `08-auditor-ciego.json:76` |
| constructor-03, aprobador-01 | `metodo/revision-repetida-medir-diff-desde-vuelta-anterior` | Alias: `metodo/medir-diff-antes-de-cerrar`, `factory/aprobador-verifica-diff-contra-gate` | Cita (`regla_aplicada`) | `03-constructor-vuelta1.json:52` · `06-aprobador-vuelta1.json:21` |
| revisor-seguridad-01, auditor-01 | `texto-legal/promesa-que-el-nucleo-no-cumple` | Alias: `api/texto-legal-contra-codigo`, `spec/texto-legal-contra-codigo` | Cita ×2 (regla aplicada, sin fuga) | `05-revisor-seguridad-vuelta1.json:32` · `08-auditor-ciego.json:24` |
| revisor-seguridad-02 | `metodo/revision-seguridad-texto-legal` | Nueva | Bitácora #151 | `05-revisor-seguridad-vuelta1.json:50` |
| revisor-riesgo-01 | `spec/nivel-riesgo-plantilla-nicho` | Alias: `spec/nivel-esperado-reglas-proyecto` (bitácora, #65 #84; la de la fábrica `spec/nivel-riesgo-esperado` ya `enviada`) | 3.ª tarea: se suma la ocurrencia; si la regla ya se había enviado, el buzón no se reenvía | `07-revisor-riesgo.json:24` |
| auditor-02 | `factory/ceguera-grep-raiz` | Alias: `factory/ceguera-patron-carpeta` (`enviada`) | Se suma la ocurrencia (no se reenvía) | `08-auditor-ciego.json:40` |
| auditor-03 | `comandos/guardia-bloquea-grep-con-nombre-de-proveedor` | Alias: `factory/guardia-patron-proveedor` (`enviada`) | Se suma la ocurrencia (no se reenvía) | `08-auditor-ciego.json:58` |

## Capturas inválidas (se saltan)
- `aprendizajes/09-director.json`, según `.fabrica/aprendizajes.schema.json` (validado con ajv 2020): `items[1].resumen` tiene 289
  caracteres (máx. 200) y `items[1].reglas_relacionadas[0]` = `DF-108` no cumple el patrón (solo RO, ADR, CI, RN, RF, D).
- Si el director la corrige: director-01 `factory/bloqueo-parcial-en-recepcion` es nueva, ya trae síntoma, causa y prevención ⇒ buzón;
  director-02 es alias de `pr/desbloqueo-pr-borrador-existente` (captura, #82) ⇒ 2.ª tarea, sigue sin síntoma, causa ni prevención.

## `lecturas.no_encontrado`
- `00-recepcion.json:19-28` y `01-redactor-spec.json` (lecturas): qué prueba fija los textos legales. `INDICE.md:49` nombra solo
  `lib/legal.test.ts` (#115); la versión y las secciones las fija `capausuario_nicho_juridico/legal.test.ts` (#89) ⇒ corregir la fila + pregunta de batería (`ambito` proyecto).
- «Redacción literal de la Ley 21.719»: no está en el brain. La dio `<responsable>` en `issue.md` (§Respuestas); hoy vive en
  `capausuario_nicho_juridico/lib/legal.ts`. Candidata a pregunta de batería una vez mergeado.
