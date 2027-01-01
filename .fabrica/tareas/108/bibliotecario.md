# Bibliotecario · tarea #108 (borrador para el barrido, no es una decisión)
Evidencia = archivo de `aprendizajes/` (sin `.json`):línea. 2 vueltas del aprobador: lo que causó la vuelta 2 cuenta como costo alto.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| revisor-codigo v1-01 · aprobador v1-01 · revisor-riesgo-02 (en parte) · revisor-seguridad v2-03 · auditor-ciego-02 | api/cola-sin-latido (+ api/cancelacion-fuera-del-try, spec/bucle-de-llamadas-y-cancelacion) | nueva; sin regla RO que lo diga | RO nueva en `capa-servidor.md` (latido y cancelación entre llamadas, corte fuera del try) + bitácora; issue a código si se puede probar | 05-revisor-codigo-vuelta1:26 · 06-aprobador-vuelta1:27 · 05-revisor-seguridad-vuelta2:74 · 08-auditor-ciego:35 |
| revisor-seguridad v2-01 · aprobador v2-01 · revisor-riesgo-03 | api/costo-ia-sin-tope (alias -por-peticion, spec/llamadas-pagadas-sin-tope) | nueva | issue `decision-de-producto` (tope de llamadas pagadas por petición) | 05-revisor-seguridad-vuelta2:36 · 06-aprobador-vuelta2:30 · 07-revisor-riesgo:54 |
| revisor-seguridad v2-02 | metodo/peor-caso-contra-limite-de-subida (factory) | nueva | buzón de salida si la fábrica la admite; le faltan síntoma y causa: no se envía aún | 05-revisor-seguridad-vuelta2:56 |
| revisor-seguridad v2-04 | api/prompt-nombre-archivo-sin-escapar | nueva (no es api/nombre-de-archivo-saneado: aquí es el prompt) | bitácora (baja, ya estaba en dev) | 05-revisor-seguridad-vuelta2:93 |
| redactor-spec-01 | spec/privacidad-proveedor-ia | nueva; cerca de spec/privacidad-envio-externo | issue `decision-de-producto` (la Spec no trata retención ni entrenamiento); dato actual en `despliegue.md:46` | 01-redactor-spec:28 |
| recepcion-01 · redactor-spec-03 | spec/rf-citada-no-corresponde | alias de spec/cita-del-pedido-no-coincide (bitácora) | sumar ocurrencia | 00-recepcion:35 · 01-redactor-spec:70 |
| redactor-spec-02 | brain/env-example-inexistente | alias de spec/readme-copiado-cita-archivo-excluido | corregir `README.md:27` y `ARQUITECTURA.md:83-85` (issue a código; no es carril registro) | 01-redactor-spec:48 |
| constructor-01 | secretos/error-con-cuerpo-del-proveedor | alias de secretos/error-proveedor-en-log (bitácora) | sumar ocurrencia | 03-constructor-vuelta1:22 |
| constructor-02 | secretos/propiedad-no-enumerable-en-error (alias error-con-payload-no-enumerable) | nueva | bitácora | 03-constructor-vuelta1:38 |
| constructor-03 | spec/criterio-por-grep-vacio | nueva; cerca de spec/grep-de-literal-fuerza-copia | solo cita (historia) | 03-constructor-vuelta1:53 |
| probador-rojo-01 · aprobador v1-03 | spec/criterio-con-datos-contradictorios (alias dato-de-criterio-imposible) | nueva | bitácora | 02-probador-rojo:18 · 06-aprobador-vuelta1:72 |
| probador-rojo-02 | tests/asercion-atrapada-por-catch-del-motor (factory) | nueva | bitácora; buzón cuando tenga causa y prevención | 02-probador-rojo:33 |
| aprobador v1-02 | metodo/tipo-duplicado-al-extraer | nueva; cerca de metodo/reutilizar-antes-de-crear | bitácora | 06-aprobador-vuelta1:51 |
| revisor-codigo v2-01 · revisor-riesgo-02 · aprobador v2-02 | factory/logica-nueva-sin-test-en-vuelta (alias vuelta-sin-prueba-nueva, fabrica/pendiente-sin-prueba-por-candado) | alias de factory/pendiente-seguridad-sin-test (`enviada`) | sumar 1 ocurrencia por la tarea; no se reenvía | 05-revisor-codigo-vuelta2:19 · 07-revisor-riesgo:35 · 06-aprobador-vuelta2:52 |
| redactor-spec-04 | tests/valor-por-omision-nuevo | nueva; cita de RO-99 | cita (`regla_aplicada`) | 01-redactor-spec:85 |
| redactor-spec-05 | spec/lectura-ia-por-grupos | nueva | bitácora (supuestos: 32000 tokens, grupos de 20, 2 intentos, partes de 60.000) | 01-redactor-spec:100 |
| revisor-riesgo-01 · auditor-ciego-01 | factory/riesgo-motor-comun · factory/auditor-mide-gate | nueva · alias de factory/gate-medido-por-auditor | solo cita | 07-revisor-riesgo:20 · 08-auditor-ciego:20 |
| auditor-ciego-03 | api/particion-por-salto-de-linea | nueva | solo historia | 08-auditor-ciego:53 |

**Capturas inválidas contra el esquema (se saltan; el barrido decide si las rescata):**
- `03-constructor-vuelta2.json`: ids `constructor-v2-NN` fuera del patrón y `FA-` en `reglas_relacionadas`. Firmas: motor/comprobacion-copiada-a-otro-camino, codigo/comprobacion-fuera-del-try-de-reintentos (la cubre la fila 1), fabrica/prueba-extra-sin-fila-en-spec (alias de fabrica/prueba-extra-fuera-de-alcance).
- `05-revisor-seguridad-vuelta1.json`: un `resumen` de más de 200 caracteres. Firmas: secretos/error-con-payload-no-enumerable, api/prompt-nombre-archivo-sin-escapar, secretos/retencion-proveedor-ia (las dos primeras ya están arriba; la tercera va con spec/privacidad-proveedor-ia).
- `09-director.json`: `DF-` y `FA-` en `reglas_relacionadas`. Firmas (factory): estado/nota-orden-responsable, mezcla/limpia-archivo-compartido-sin-regate (media: tras mezcla limpia que toca un archivo de la tarea, la skill no pide regate). Sin síntoma, causa ni prevención: no van al buzón aún.

**`lecturas.no_encontrado` (corrección de índice o tema + pregunta para la batería):**
- Gateway de IA (`capabase_core/src/ai/`) sin fila en INDICE; variables `LLM_*` sin lugar indicado (00-recepcion).
- Privacidad del proveedor de IA: ni Spec ni ADR-013 la tratan (01-redactor-spec; 05-revisor-seguridad-vuelta1, inválida).
- Qué hace un paso de la cola con varias llamadas lentas (05-revisor-codigo-vuelta1 · 06-aprobador-vuelta1): lo cubre la RO de la fila 1.
- Tope de costo o de llamadas a la IA por petición: no hay regla (05-revisor-seguridad-vuelta2 · 06-aprobador-vuelta2).
