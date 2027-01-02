# Contexto · tarea 152 (solo punteros)

## Filas de docs/brain/INDICE.md
- Fila «Lectura con IA del núcleo (ADR-013, #108)»: gateway `capabase_core/src/ai/gateway.ts`, lectura por partes `capabase_core/src/ai/lectura.ts`, prompts `capabase_core/src/ai/prompts.ts`; variables `LLM_*` en `docs/brain/despliegue.md`.
- Fila «Lector local del núcleo (ADR-013)»: `capabase_core/src/ai/heuristic.ts`; lo llama `engine/cotejo.ts` y `engine/capabase.ts`.
- Fila «Despliegue en Railway»: `docs/brain/despliegue.md` (donde va la variable nueva y el costo).

## ADR
- `docs/brain/decisiones/ADR-013-gateway-ia-y-lector-local.md` · Gateway de IA y lector local (sin clave, lector local; gateway compatible con OpenAI).

## RO
- `docs/brain/reglas/capa-servidor.md` · RO-130 · Un trabajo de la cola que encadena varias llamadas lentas renueva su toma y mira la cancelación entre llamadas (aplica si el cotejo corre dentro de un trabajo de la cola; confirmar en la spec).

## Spec (mapa `docs/brain/spec-mapa.md`; no se lee entera)
- RF-68 · Cotejo por mutuaria · línea 212, sección §1.14.
- §1.14 · Visto bueno, informe final y seguimiento · línea 207, 14 líneas.
- RF-65 · Origen y confianza por dato · línea 204, sección §1.13 (implicada: el origen de cada dato leído con IA o con el lector local).

## Código (rutas comprobadas)
- `capabase_core/src/engine/capabase.ts` (cotejo por partes; el tope y el paso al lector local van aquí).
- `capabase_core/src/engine/cotejo.ts` (`compareItem` con `ai = null`).
- `capabase_core/src/ai/gateway.ts` · `parseMaxTokens` en línea 86; default 32000 en línea 59 (patrón a imitar para `LLM_COTEJO_MAX_PARTES`).
- `capabase_core/src/ai/lectura.ts` y `capabase_core/src/ai/prompts.ts` (lectura por partes y mensaje único).
- `capabase_core/test/` (pruebas del núcleo; prueba nueva del tope y del respaldo).

## CLAUDE.md de carpeta que se cargarán
- Ninguno: no hay CLAUDE.md en el núcleo ni en los nichos (skill `reglas-proyecto`).

## Skills de proyecto que aplican
- `reglas-proyecto` §Estructura (núcleo, prueba en `capabase_core/test/`), §Mensajes (textos del aviso de lector local), §Reglas de oro de `CLAUDE.md` (sin IA que redacte, montos).
