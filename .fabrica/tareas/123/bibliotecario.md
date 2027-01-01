# Bibliotecario · tarea #123 (borrador para el barrido; no decide nada)

Copia de la fábrica (`es_fabrica: false`): lo de alcance `factory` o `plataforma:*` va al buzón, sin RO ni cambios a archivos del manifiesto.
En «evidencia»: nombre de la captura (sin `.json`) y línea del ítem. «Cita» = `regla_aplicada` o nota sin texto nuevo.

| ítem | firma propuesta | ¿existe? (o alias de) | destino propuesto (escalera) | evidencia |
|---|---|---|---|---|
| probador-rojo-01, constructor-02 | entorno/node-modules-atrasado | alias de entorno/node-modules-desfasado (enviada) | sumar ocurrencia | 02-probador-rojo:18, 03-constructor-vuelta1:35 |
| director-01 | entorno/node-modules-desfasado-al-retomar | proponer alias de entorno/node-modules-desfasado | sumar ocurrencia (la captura la marca sin fuga) | 09-director:19 |
| probador-gate-01 | entorno/node-modules-anidado | nueva (síntoma distinto: falso «falta el módulo») | bitácora + buzón (plataforma:pnpm; trae síntoma, causa y prevención) | 04-probador-gate-vuelta1:22 |
| redactor-spec-04 | factory/recepcion-riesgo-sin-reglas-proyecto | proponer alias de spec/nivel-riesgo-esperado (enviada) | sumar ocurrencia | 01-redactor-spec:77 |
| revisor-riesgo-01 | factory/riesgo-cobro-nucleo | cita de la misma lección (la regla de riesgo funcionó) | cita en spec/nivel-riesgo-esperado | 07-revisor-riesgo:24 |
| auditor-01 | git/fetch-sin-ref-remota | nueva; referencia.md §diff usa `git fetch origin <integración>` simple | bitácora + buzón (factory) | 08-auditor-ciego:28 |
| auditor-02 | spec/criterio-con-titulo-de-test | nueva | cita | 08-auditor-ciego:50 |
| auditor-03 | spec/skill-codigo-en-ingles-vs-nucleo | alias de spec/nombres-codigo-espanol-capa-estructural (bitácora) | 3.ª tarea: sumar ocurrencia; mantener la duda sobre `reglas-proyecto` («código en inglés») | 08-auditor-ciego:65 |
| redactor-spec-01 | spec/cobro-anular-al-contratar | nueva | issue pedido `decision-de-producto` (llevar la regla y el 409 a la Spec, RF-21) | 01-redactor-spec:28 |
| redactor-spec-02, revisor-seguridad-03, aprobador-01 | spec/cobro-lemonsqueezy-sin-anular (alias: api/anular-opcional-en-pasarela, api/contratar-lemonsqueezy-sin-anular) | nueva; una sola decisión con tres firmas | un solo issue pedido `decision-de-producto` (P1) | 01-redactor-spec:44, 05-revisor-seguridad-vuelta1:69, 06-aprobador-vuelta1:20 |
| redactor-spec-03 | spec/cobro-intentos-otro-proveedor | nueva | issue pedido `decision-de-producto` (P2); puede ir en el mismo de la fila anterior | 01-redactor-spec:61 |
| recepcion-01 | brain/cobro-sin-adr | nueva | fila de cobro en el índice + borrador de ADR (carril reglas) | 00-recepcion:27 |
| revisor-codigo-01 | api/anulacion-sin-marca | proponer alias de api/irreversible-externo-sin-traza (bitácora) | sumar ocurrencia; el barrido revisa si cabe RO (ya hay varias tareas y costo alto en #63) | 05-revisor-codigo-vuelta1:19 |
| constructor-01 | metodo/reutilizar-antes-de-crear | existe (captura, cita) | cita | 03-constructor-vuelta1:19 |
| revisor-seguridad-01 | api/sesion-y-rol-en-motor | proponer alias de api/capa-servidor-sesion-y-rol (RO-118) | cita | 05-revisor-seguridad-vuelta1:31 |
| revisor-seguridad-02 | secretos/dobles-en-tests | proponer alias de comandos/ro-86 | cita | 05-revisor-seguridad-vuelta1:50 |
| aprobador-02 | factory/gate-sha-vigente | proponer alias de factory/aprobar-con-sha-del-gate | cita | 06-aprobador-vuelta1:35 |

## Capturas inválidas
Ninguna: las 11 se leen como JSON (no se validaron campo a campo contra el esquema).

## `lecturas.no_encontrado` (corrección de índice o tema + pregunta candidata para la batería ciega)
- 00-recepcion: ¿hay un ADR que fije anular la suscripción anterior al contratar? Hallado solo en comentarios de `capabase_core/src/cobro/contratar.ts` (#63, #65, #92).
- 01-redactor-spec: ¿dónde dice la Spec que contratar anula la anterior? Hallado en `.fabrica/tareas/63/01-spec-RF-21.md` y `contratar.ts:96-101`.
- 08-auditor-ciego: `git fetch origin dev` puede no crear `origin/dev` en la nube; con refspec explícito sí (`+refs/heads/dev:refs/remotes/origin/dev`). Ambito fábrica: va al buzón.
