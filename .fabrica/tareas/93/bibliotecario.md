# Bibliotecario · tarea #93 (borrador para el barrido, no es decisión)
Claves: cv1 = `03-constructor-vuelta1`, cod/sec/ui/ux = revisores, apr = `06-aprobador`, v1-v3 = vuelta, aud = `08-auditor-ciego`. Todas en `aprendizajes/`.
Señales (`recolectar-senales.mjs tarea 93`): 3 vueltas, gates 3 verdes y 0 rojos, hallazgos bajos 13, riesgo alto, auditoría PASA.

| Ítem | Firma | ¿Existe? / alias de | Destino propuesto | Evidencia (captura:línea) |
|---|---|---|---|---|
| Borrador rechazado y aprobar sigue activo | `ui/borrador-sin-guardar-no-bloquea` | nueva; alias `ui/borrador-rechazado-no-bloquea`, `ui/borrador-sin-guardar-permite-aprobar`, `spec/accion-con-borrador-sin-guardar` | RO (costó vuelta, ADR-010) | apr-v1:27 · cod-v1:18 · ui-v1:18 · ux-v1:19 · aud:49 |
| Bloquear por el error impide reintentar | `ui/error-deshabilita-reintento` | nueva; alias `ui/error-de-guardado-sin-reintento`, `ui/control-bloqueado-por-su-propio-error`, `ui/deshabilitar-sin-reintento`, `aprobador/pendiente-ui-sin-reintento` | RO; ampliar `reglas-proyecto` §Regla D (cubre rehabilitar, no este caso) | apr-v2:27 · cod-v2:18 · ui-v2:19 · ux-v2:35 · 09-director:17 · cumplida en ui-v3:19, ux-v3:20 |
| Error de fila oculta o desmontada | `ui/error-huerfano-bloquea` | nueva; alias `ui/estado-de-error-huerfano`, `ui/error-tardio-tras-desmontar` | bitácora | cod-v2:30 · apr-v2:48 · cod-v3:18 |
| Spec cambia borrador sin decir qué pasa con aprobar | `spec/borrador-conservado-sin-estado-derivado` | nueva | buzón (factory) | ui-v1:30 |
| Nota de lectura que no se limpia | `ui/nota-de-lectura-obsoleta` | alias de `ui/aviso-persistente-sin-limpieza` | ocurrencia | cod-v1:30 · apr-v1:49 |
| Leer la matriz en cada guardado sin manejar error | `api/lectura-de-archivo-en-ruta-caliente` | nueva; alias `api/dependencia-nueva-en-guardado`, `api/log-sin-causa` | bitácora (RO-110 es otra cosa) | apr-v1:49 · sec-v1:31 · sec-v2:47 |
| No volver a medir lo ya guardado | `api/validar-solo-lo-nuevo` | nueva; ver `api/skip-validacion-por-dato-guardado` | bitácora | cv1:51 |
| Spec sin máximos ni persona sin etiqueta | `spec/maximos-y-personas-fuera-de-spec` | nueva; alias `spec/rf-desalineado` | issue pedido decision-de-producto | recepcion:48 · cv1:67 · aud:86 |
| Falta literal «cambios sin guardar» | `spec/literal-cambios-sin-guardar` | nueva | issue pedido decision-de-producto | apr-v1:69 |
| Aviso de persona no se calcula al abrir | `producto/aviso-persona-al-abrir-revision` | nueva | Duda para smorales-ia | apr-v3:44 |
| INDICE no ubica el formulario de operación | `brain/indice` | alias de `brain/indice-textos-legales` (tema distinto: revisar el alias) | índice y batería (carril reglas) | recepcion:36 |
| node_modules sin una dependencia | `entorno/dependencias-incompletas` | alias de `entorno/node-modules-desfasado` (enviada) | ocurrencia; cita FA-138 | `02-probador-rojo`:35 · cv1:36 |
| Candado lee un patrón de grep como ruta | `factory/candado-lee-patron` | alias de `factory/candado-regex-con-angulos` (enviada) | ocurrencia | `02-probador-rojo`:51 |
| Sin prueba en el repo por CE1 | `alcance/ce1-tests-de-vuelta` | alias de `factory/pendiente-seguridad-sin-test` (enviada) | ocurrencia | 09-director:31 · apr-v2:69 · `07-revisor-riesgo`:55 |
| Bloquear generación desde `pack.ts` sale riesgo bajo | `factory/riesgo-pack-bloquea-generacion` | nueva (afín a `factory/riesgo-avisos-sin-regla`) | issue aprendizaje-a-codigo si es regla del proyecto; si es del script, buzón | `07-revisor-riesgo`:37 |
| `pnpm -r test` no nombra los archivos de prueba | `tests/evidencia-literal-vitest` | nueva | buzón (factory) | aud:28 |
| revisor-ux con 61 líneas (máx. 60) | `brain/aviso-tamano-agente-revisor-ux` | alias de `brain/avisos-tamano-agentes` | buzón (archivo de la fábrica) | aud:101 |
| Lectura obligatoria de DF-001 sin orquestador | `factory/lectura-obligatoria-sin-plataforma` | nueva | buzón (factory) | sec-v1:77 |
| Origen del mensaje pintado en la fila | `ui/origen-del-mensaje-de-error` | afín a `ui/mensaje-tecnico-al-usuario` | cita | sec-v3:90 |
| Datos ficticios contrastados | `tests/datos-ficticios-convencion`, `tests/dato-de-muestra-vs-real`, `secretos/barrido-vs-convencion-tests` | alias de `comandos/ro-86` | cita RO-86 | sec-v1:55 · sec-v3:49, :70 |
| Reglas aplicadas | `metodo/reutilizar-antes-de-crear` (existe), `metodo/pendiente-verificado-en-disco`, `metodo/premisa-medida-en-codigo`, `factory/gate-sha-vs-head`, `factory/pendiente-con-reemplazo-literal`, `factory/riesgo-reglas-proyecto-motor`, `fabrica/construccion-en-curso-primero` | — | cita | cv1:22 · cv3:50 · sec-v2:27 · sec-v3:29 · aud:70 · apr-v3:28 · `07-revisor-riesgo`:22 |
| Rojo medido 20/24 | `tests/rojo-medido` | nueva | ninguno | `02-probador-rojo`:20 |

## Capturas inválidas (esquema: `resumen` sobre 200 caracteres; saltadas, el barrido decide si las rescata)
- `01-redactor-spec.json` ítems 5-7 · `03-constructor-vuelta2.json` ítem 2 · `03-constructor-vuelta3.json` ítems 1-2. Se salta el archivo entero.
- Firmas que quedan fuera: `spec/largo-de-textos`, `spec/persona-sin-etiqueta`, `ui/borrador-perdido-en-error`, `spec/mapa-falso-retirada` (alias de `spec/mapa-retirada-falso-positivo`, enviada), `nucleo/corte-normalizevalue-llamadores` (afín a `api/texto-cortado-al-guardar`), `factory/respuestas-como-agregado`, `factory/redactor-sin-terminal`, `alcance/test-propio-fuera-de-la-spec`, `ui/cola-de-guardados-y-ref`, `mensajes/no-inventar-literal`, `ui/regla-d-error-no-bloquea-reintento`, `ui/estado-derivado-de-lo-visible`.

## lecturas.no_encontrado (de capturas válidas)
- recepcion: qué RF cubre el aviso de persona sin etiqueta y el límite de longtext (ninguno); dónde está la pantalla que muestra el 400 de un campo.
- sec-v1: tope de tamaño de una matriz Word subida (está en `capabase_core/src/api/handler.ts`, no en el brain).
- aud: qué pasos del gate repite en carril completo (`factory.config.json` → `gate.completo`). apr-v1: literal de «cambios sin guardar» (no existe).
