# Bibliotecario · tarea #152 (borrador para el barrido, no es decisión)

Evidencia = `captura:línea` en `aprendizajes/`.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| probador-rojo v2, constructor-02, probador-gate v1, aprobador v1 y v2: dato pegado al relleno no calza (1 vuelta extra) | `tests/dato-pegado-al-relleno-no-calza` (alias `tests/cotejo-tope-c3`) | nueva; Grep sin otra regla | bitácora | `02-probador-rojo-vuelta2:19`, `03-constructor-vuelta1:40`, `04-probador-gate-vuelta1:20`, `06-aprobador-vuelta1:23`, `06-aprobador-vuelta2:25` |
| constructor-01, revisor-codigo-02: toma y cancelación entre partes | `api/cola-renueva-toma-entre-llamadas`, `api/toma-entre-llamadas-lentas` | alias de `api/cola-sin-latido` (RO-130) | cita de RO-130, sin texto nuevo | `03-constructor-vuelta1:27`, `05-revisor-codigo-vuelta2:36` |
| revisor-seguridad-01: tope de llamadas pagadas | `api/tope-llamadas-pagadas` | alias de `api/costo-ia-sin-tope` (issue pedido, que #152 resuelve) | cita; anotar en la firma que quedó resuelto al mergear | `05-revisor-seguridad-vuelta2:24` |
| revisor-codigo-01, aprobador-02: índice y README del núcleo desactualizados | `brain/indice-cotejo-sin-tope` (alias `brain/doc-del-comportamiento-anterior`) | nueva | carril reglas `[índice]`: `docs/brain/INDICE.md:31` y `capabase_core/README.md:68-72` (nombrar `LLM_COTEJO_MAX_PARTES`, 10) | `05-revisor-codigo-vuelta2:18`, `06-aprobador-vuelta2:48` |
| redactor-spec-01: sin texto de aviso del lector local | `spec/aviso-lector-local-cotejo` | nueva (vecina de `spec/lector-local-sin-requisito`, no es la misma) | issue pedido `decision-de-producto` | `01-redactor-spec:35` |
| redactor-spec-02: gateway de IA sin RF | `spec/gateway-ia-sin-rf` | nueva (vecina de `spec/privacidad-proveedor-ia`) | issue pedido `decision-de-producto`, o sumarlo al de privacidad | `01-redactor-spec:53` |
| redactor-spec-03: Grep de un número sin contemplar `60_000` | `spec/grep-numero-con-separador` | nueva | buzón (`factory`) | `01-redactor-spec:69` |
| redactor-spec-04: documento que no cabe cae al lector local | `spec/lectura-no-cabe-lector-local` | nueva | historia; la prueba ya lo fija | `01-redactor-spec:87` |
| probador-rojo-01: propiedad que el tipo aún no tiene | `tests/propiedad-nueva-sin-error-de-tipos` | alias probable de `spec/campo-que-el-tipo-no-tiene` (confirmar) | bitácora; `plataforma:vitest` va al buzón | `02-probador-rojo:18` |
| constructor-03: reutilizar el validador de entorno | `metodo/reutilizar-validador-de-entorno` | alias de `metodo/reutilizar-antes-de-crear` (FA-125) | cita | `03-constructor-vuelta1:61` |
| revisor-seguridad-02: solo datos de prueba | `secretos/valores-de-prueba-reutilizados` | alias de `tests/datos-inventados-aislamiento` (RO-86) | cita | `05-revisor-seguridad-vuelta2:43` |
| revisor-riesgo-01: riesgo alto anticipado | `factory/riesgo-nucleo-anticipado-en-spec` | nueva | solo historia | `07-revisor-riesgo:25` |
| auditor-01: evidencia literal por criterio | `tests/evidencia-literal-por-criterio` | nueva | cita, sin texto | `08-auditor-ciego:23` |
| auditor-02: CE3 mezcla avisos con «sin errores» | `factory/ce3-avisos-tamano-agentes` | nueva (vecina de `brain/avisos-tamano-agentes`) | buzón (`factory`); posible arreglo en `scripts/fabrica/alcance.mjs` de la fábrica | `08-auditor-ciego:39` |
| auditor-03: variable leída en cada llamada, `vi.stubEnv` | `tests/env-leida-en-llamada-stubenv` | nueva | bitácora; `plataforma:vitest` va al buzón | `08-auditor-ciego:59` |

## Capturas inválidas contra el esquema (se saltan)
- `03-constructor-vuelta2.json`: `resumen` de 207 caracteres (máx. 200) y `reglas_relacionadas` con FA-48 y FA-111, que el patrón no admite. Traía `metodo/vuelta-sin-cambio-si-el-pendiente-es-del-test` (posible alias de `vuelta/pendiente-ya-atendido-se-mide`).
- `09-director.json` (sin commit): `resumen` de 242 caracteres y `reglas_relacionadas` con DF-109 y DF-092. Traía `reanudador/relevo-limite-uso-antes-del-reset`.

## `lecturas.no_encontrado`
- `00-recepcion` y `01-redactor-spec`: texto y campo del aviso de lector local por tamaño; no está en ninguna fuente (ver `spec/aviso-lector-local-cotejo`).
- `00-recepcion`: dónde se cuenta el límite de 60.000 caracteres; es `capabase_core/src/ai/lectura.ts:8` (`MAX_CHARS_PER_PART = 60_000`). Candidata a corregir índice y a pregunta de la batería (`ambito` proyecto).
