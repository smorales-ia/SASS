# Contexto · tarea 123 (solo punteros)

## Filas del INDICE
- Núcleo por carpeta: estados de la cuenta (`src/plataforma/suscripciones.ts`), proveedores de cobro (`src/cobro/`) · [capabase_core/src/](../../../capabase_core/src/index.ts)
- Tareas programadas y otros temas no aplican al cambio.

## ADR y RO que aplican
- ADR: ninguno específico de cobro encontrado en `docs/brain/decisiones/` (búsqueda `cobro|contrat|suscrip`: solo ADR-034 y ADR-045, de otro tema).
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas · `docs/brain/reglas/tests.md`.
- RO-118 no aplica (el cambio no toca una ruta del handler).

## Tramos de la Spec
- RF-21 · línea 80 · dentro de §1.6 (líneas 73 · 12) · `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`
- RF-18 · línea 77 · §1.6

## CLAUDE.md de carpeta que se cargarán
- Ninguno: el núcleo `capabase_core/` no tiene `CLAUDE.md` (reglas en la skill `reglas-proyecto`).
