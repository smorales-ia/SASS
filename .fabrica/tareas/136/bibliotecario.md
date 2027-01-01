# Bibliotecario · #136 (borrador para el barrido, no es una decisión)

Capturas en `aprendizajes/`. Firmas contrastadas con `registro.json` (firmas y alias). «Alias» = solo sumar ocurrencia.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 · redactor-04 · director-02 | brain/regla-ya-existe (+ factory/leccion-a-codigo-regla-ya-vigente, bibliotecario/regla-ya-existe) | alias de factory/leccion-a-codigo-premisa-vieja (enviada); ojo (1) | sin texto nuevo | 00-recepcion:35 · 01-redactor-spec:71 · 09-director:34 |
| redactor-01, -03 | tests/prueba-previa-fragil-ante-cambio-aditivo | sí, RO-99 | sumar; es la tarea del pedido de esta firma (2) | 01-redactor-spec:22,55 |
| constructor v1-01 · auditor-01 · probador-02 | tests/correo-por-asunto (y -y-destinatario), tests/rojo-por-modulo-nuevo | las dos primeras: alias de RO-99 (cita); la de rojo es nueva | cita · la de rojo: captura sin inconveniente | 03-constructor-vuelta1:35 · 08-auditor-ciego:23 · 02-probador-rojo:38 |
| rev-codigo v1 y v2 · aprobador v1-02 | tests/correo-solo-por-destinatario | nueva; alias de RO-99 | RO-99: 2 fugas marcadas; deuda en integracion-cuentas.test.ts:125 a bitácora | 05-revisor-codigo-vuelta1:26 · -vuelta2:26 · 06-aprobador-vuelta1:48 |
| aprobador v1-01 · director-01 · constructor v1-03 | spec/criterio-grep-mas-estrecho-que-alcance (alias: spec/grep-criterio-mas-estrecho-que-definicion, tests/grep-criterio-incompleto) | nueva; cercana FA-16 (`.fabrica/brain/reglas.md:10`) | factory: buzón (tiene síntoma, causa y prevención); 1 vuelta del aprobador | 06-aprobador-vuelta1:26 · 09-director:20 · 03-constructor-vuelta1:72 |
| constructor v1-02 · redactor-02 | tests/conteo-atado-a-tabla · tests/guardia-con-numeros-sueltos | alias de tests/guardia-conteo-atado (RO-119) | cita · pendiente: números sueltos en topes-cuerpo.test.ts:323, a bitácora | 03-constructor-vuelta1:52 · 01-redactor-spec:39 |
| seguridad v1-01 · riesgo-01 · auditor-02 | tests/lista-publica-constante-unica · tests/guarda-rutas-publicas-centralizada · tests/indice-dentro-de-correoscon | nuevas; alias de RO-99 | cita; sin RO nueva | 05-revisor-seguridad-vuelta1:32 · 07-revisor-riesgo:26 · 08-auditor-ciego:46 |
| seguridad v1-03 | tests/datos-inventados-en-ayudante-de-correo | alias de comandos/ro-86 | cita | 05-revisor-seguridad-vuelta1:72 |
| constructor v1-04 | entorno/instalar-antes-de-vitest | alias de nube/instalar-antes-de-vitest (FA-138) | cita | 03-constructor-vuelta1:90 |
| seguridad v1-02 | factory/candado-revisor-lectura-bloqueada | alias de factory/candado-redireccion-nombra-test (enviada); suma el caso `node -e` y `$(...)` | sin texto nuevo | 05-revisor-seguridad-vuelta1:54 |
| auditor-03 | factory/ceguera-grep-punto-en-subcarpeta | alias de factory/ceguera-grep-raiz (enviada); variante: `cd sub && grep -r x .` | sin texto nuevo; el caso del hook es de la fábrica | 08-auditor-ciego:69 |
| probador-01 | factory/candado-lee-todo-el-informe | nueva (`.claude/hooks/candado.mjs:172`) | factory: captura; falta síntoma y prevención para el buzón | 02-probador-rojo:23 |

(1) El «Regla propuesta: RO-99» del pedido es del 2026-12-08, el mismo día de RO-99; el libro mayor la anota como «RO-99 + issue pedido». La causa que infiere recepcion-01 (no se buscó en el brain) no está probada.
(2) El diff de #136 fuera de `.fabrica` solo toca `capabase_core/test/`: no agrega un check permanente. Al llegar a `main`, no pasar la firma a `codigo` sin `guarda`.

## Capturas inválidas (se saltan; no cumplen `.fabrica/aprendizajes.schema.json`)
- `03-constructor-vuelta2.json`: resumen de 207 caracteres (máx. 200); `reglas_relacionadas` con FA-128 y FA-111 (el patrón no admite FA).
- `05-revisor-seguridad-vuelta2.json`: dos resúmenes de 209 y 202 caracteres. Traía factory/linea-de-hallazgo-desde-read-no-desde-diff (parece alias de metodo/linea-del-diff-no-es-linea-del-archivo).
- `06-aprobador-vuelta2.json`: `reglas_relacionadas` con FA-111 y FA-02. Traía la deuda de facturacion.test.ts:344.
- El esquema no admite FA en `reglas_relacionadas`: posible arreglo de la fábrica.

## `lecturas.no_encontrado`
- Qué pruebas del núcleo cuentan rutas a mano (`00-recepcion.json:21`): la respondió el grep de la recepción.
- De dónde sale el asunto de un correo con variables (`03-constructor-vuelta1.json:23`): `capabase_core/src/avisos/textos.ts` y `src/engine/envio.ts:80`. Candidata a índice y batería.
