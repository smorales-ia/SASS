# Bibliotecario · tarea #48 (borrador para el barrido, no es decisión)

11 capturas; 15 ítems válidos (`09-director.json` inválida, se salta). Copia de la fábrica (`es_fabrica: false`). Rutas de captura relativas a `aprendizajes/`.

| ítem | firma propuesta | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01, redactor-spec-01, aprobador-01 | `factory/leccion-a-codigo-premisa-vieja` (alias: `factory/premisa-sin-medir`, `factory/leccion-con-premisa-ya-cumplida`) | nueva; vecina de `metodo/medir-premisa-antes-de-construir` (enviada), que mide al construir y no al pedir (FA-48) | buzón (FB-08): síntoma, causa y prevención en 00 y 01 | `00-recepcion.json:37`, `01-redactor-spec.json:33`, `06-aprobador-vuelta1.json:26` |
| constructor-01, auditor-03 | `metodo/premisa-medida-antes-de-construir` (alias: `metodo/premisa-medida`, `…-antes-de-auditar`) | existe | cita FA-48 | `03-constructor-vuelta1.json:22`, `08-auditor-ciego.json:68` |
| redactor-spec-02, revisor-seguridad-01 | `tests/guardia-fuente-unica` (alias: `factory/guardia-como-test-del-nucleo`) | nueva | captura (decisión; alcance: proyecto o fábrica, lo fija el barrido) | `01-redactor-spec.json:53`, `05-revisor-seguridad-vuelta1.json:30` |
| probador-rojo-01 | `tests/rojo-de-una-guardia` | nueva | captura; sin síntoma ni causa, aún no va al buzón | `02-probador-rojo.json:19` |
| probador-rojo-02 | `tests/guardia-conteo-atado` (alias: `tests/guardia-sobre-fuente`) | existe (RO-119) | cita RO-119 | `02-probador-rojo.json:36` |
| constructor-02 | `tests/vitest-resumen-no-lista-archivos` (alias: `tests/resumen-vitest-sin-archivo`) | existe (enviada) | solo ocurrencia; no se reenvía | `03-constructor-vuelta1.json:43` |
| revisor-codigo-01, auditor-02 | `tests/quitador-comentarios-duplicado` (alias: `tests/limpiador-de-comentarios-duplicado`) | nueva (RO-119 no pide ayudante común) | bitácora; verificable: issue pedido `aprendizaje-a-codigo` (ayudante en `capabase_core/test/ayudantes/`) | `05-revisor-codigo-vuelta1.json:21`, `08-auditor-ciego.json:47` |
| auditor-01 | `tests/guardia-sobre-fuente-gemelo-real` | nueva; amplía RO-119 | bitácora; 1 tarea sin costo alto, todavía no cambia la regla | `08-auditor-ciego.json:24` |
| revisor-seguridad-02 | `tests/guardia-sobre-fuente-sin-io-externo` | nueva | captura (regla_aplicada sin regla nueva) | `05-revisor-seguridad-vuelta1.json:46` |
| revisor-riesgo-01 | `factory/riesgo-lineas-tests-aparte` | nueva | captura: el script ya lo mide | `07-revisor-riesgo.json:23` |

## Para el barrido
- `duplicado/dia-en-santiago`: sumar la ocurrencia #48; la guarda es `capabase_core/test/dia-santiago-unico.test.ts`. Su `destino_actual` ya decía el 2026-12-22 que #63 lo dejó resuelto en `dev`, y el issue siguió abierto (dato para la lección de premisa vieja).
- Cuando «Closes #48» llegue a `main` (`en-main`): pasa a `escalon: "codigo"` con esa guarda y se baja el texto (propuesta `[regla]`).
- Fugas: 0.

## Capturas inválidas
- `09-director.json` (`director-01`, se salta): `items[0].resumen` excede el largo máximo y `reglas_relacionadas` trae `FA-48`, que el patrón del esquema no admite. Si se corrige, su firma `bibliotecario/premisa-vieja-en-leccion-a-codigo` es alias de la primera fila.
- `04-probador-gate-vuelta1.json` es válida y no trae ítems.

## `lecturas.no_encontrado`
- `00-recepcion.json`: dónde está `diaEnSantiago` (no existe; el cálculo es `santiagoDay` en `capabase_core/src/util/chile.ts`). Candidata a corregir el índice y a pregunta de batería.
- `00-recepcion.json`: qué ruta de la fábrica tiene el chequeo del gate que pide la lección (se resolvió como prueba del núcleo, `01-redactor-spec.json:53`).
- `01-redactor-spec.json`: si el traslado a `util/` ya estaba hecho (sí, #63 RF-28).
