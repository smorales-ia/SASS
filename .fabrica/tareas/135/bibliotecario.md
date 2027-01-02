# Bibliotecario · tarea 135 (borrador para el barrido, no es una decisión)

| ítem | firma | ¿existe? (o alias de) | destino propuesto (escalera) | evidencia (captura:línea) |
|---|---|---|---|---|
| probador-rojo-01, constructor-01, revisor-codigo-01, aprobador-01, auditor-01 | store/contrato-unico-insert-duplicado | sí, RO-106 (`tests/contrato-de-almacenes` ya es alias; `tests/contrato-tres-almacenes`, alias nuevo) | registro: cita | 02:13 · 03:17 · 05-rev-codigo:18 · 06:23 · 08:18 |
| redactor-spec-01 (y auditor-01, propuesta) | brain/puntero-linea-movido (y brain/ro-106-desactualizada) | alias de la anterior | carril reglas, cuando #135 esté en `dev`: RO-106 sin «Hoy no» ni `:143`, cita `store-contrato.test.ts` | 01:23 · 08:18 |
| redactor-spec-03, constructor-02 | tests/invertir-comportamiento(-pruebas-viejas) | alias de tests/prueba-previa-fragil-ante-cambio-aditivo (RO-99) | registro: cita; RO-99 no nombra el caso «invertir» (ver bitácora línea 189) | 01:52 · 03:39 |
| redactor-spec-02 | factory/riesgo-reglas-proyecto-omitidas | alias de spec/nivel-riesgo-esperado (enviada) | registro: suma ocurrencia; no se reenvía al buzón ni se edita el agente (copia) | 01:39 |
| revisor-riesgo-01 | factory/riesgo-nucleo-store | alias de factory/riesgo-avisos-sin-regla (ya en código: config cubre `store/**`) | registro: cita; sin cambio a la skill | 07:16 |
| probador-gate-01 | gate/verde-con-avisos | alias de comandos/ro-36 | registro: cita | 04:19 |
| recepcion-01 | brain/ro-propuesta-existente | nueva | captura (1 tarea, costo bajo) | 00:28 |
| auditor-02 | factory/candado-grep-regex | alias de comandos/comodin-bloqueado-por-candado (enviada) | registro: suma ocurrencia; FA-135 es afín | 08:38 |
| auditor-03 | tests/prueba-nueva-en-suite | nueva (afín a FA-02) | captura; `plataforma:vitest` sin causa ni prevención: aún no va al buzón | 08:58 |

## Capturas inválidas según `.fabrica/aprendizajes.schema.json` (comprobado con un script de largo, patrón e ids)
- `09-director.json`: `director-01.resumen` mide 231 (máx. 200) y `reglas_relacionadas` trae `DF-023`, fuera del patrón. Se salta.
  Su lección (recepción estima el riesgo sin `riesgo.reglas_proyecto`) ya la trae redactor-spec-02.
- `05-revisor-seguridad-vuelta1.json`: `revisor-seguridad-03.resumen` mide 229. Se salta el archivo. Lo que traía:
  01 = cita de RO-106 (cubierta arriba); 02 = RO-106 desactualizada (cubierta arriba);
  03 = `tests/store-sin-base-real`, que sería alias de comandos/ro-86 (ya tiene `tests/aislamiento-base-real`).

## `lecturas.no_encontrado`
- `00-recepcion.json`: cómo corre la prueba de `PostgresStore` en la nube sin base de datos. ADR-029 dice PGlite;
  candidata: puntero en `docs/brain/INDICE.md` y pregunta en `docs/brain/pruebas/bateria-ciega.json`.
- `01-redactor-spec.json`: qué pruebas dependen de que `MemoryStore` sobrescriba un id repetido. No es un dato del
  brain: la construcción lo midió con las dos suites (ninguna). Sin pregunta de batería.

## Nota
- RO-106: el número de línea de hoy en la rama es `file-store.ts:164-169`; mejor citar `MemoryStore.insert` sin línea.
