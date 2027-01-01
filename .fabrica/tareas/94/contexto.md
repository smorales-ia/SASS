# Contexto · tarea 94 (solo punteros)

## Filas del INDICE
- No hay fila que nombre `capabase_core/src/ai/`. Las más cercanas: «Núcleo: API, pack, variables» (`capabase_core/README.md`) y «Núcleo por carpeta» (`capabase_core/src/`). Se buscó por ruta y no se encontró fila propia (ver `no_encontrado`).
- «Reglas de interfaz de este proyecto» → `.claude/skills/reglas-proyecto/SKILL.md` (no aplica salvo textos visibles; el issue no los cambia).

## ADR que aplican
- ADR-013 · Gateway de IA y lector local · `docs/brain/decisiones/ADR-013-gateway-ia-y-lector-local.md`
- ADR-045 · La interfaz del nicho genérico adopta el diseño v2 (sin términos de rubro en el núcleo) · `docs/brain/decisiones/ADR-045-interfaz-generica-v2.md`

## RO que aplican
- Ninguna RO del brain cubre el lector local. `docs/brain/reglas/tests.md` (RO-99, un agregado no rompe pruebas viejas) aplica a las pruebas nuevas.

## Tramos de la Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`)
- RN-10 · línea 182 · 1 línea (§1.13). Ver Dudas de `00-recepcion.md`.
- RF-63 · línea 193 · 1 línea (§1.13).
- RF-65 · línea 195 · 1 línea (§1.13).

## CLAUDE.md de carpeta que se cargarán
- Ninguno en `capabase_core/` ni en `capausuario_nicho_*/` (el proyecto no los tiene; lo propio vive en las skills).

## Archivos de código a leer
- `capabase_core/src/ai/heuristic.ts`
- `capabase_core/test/origen-confianza.test.ts`
- `capausuario_nicho_juridico/muestras/` (solo lectura, sin copiar datos)
