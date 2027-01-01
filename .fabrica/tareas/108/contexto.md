# Contexto · tarea 108 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- «Núcleo: API, pack, variables» → `capabase_core/README.md`
- «Núcleo por carpeta» (`src/`) → `capabase_core/src/index.ts`
- «Variables de entorno nuevas del núcleo y dónde se anota un secreto nuevo» → `capa_estructura_sass/01-diseno-construccion.md` §15 · Doppler (skill `stack-app`)
- «Despliegue en Railway» → `docs/brain/despliegue.md`
- «Reglas de comandos (RO)» → `docs/brain/reglas/comandos.md` (RO-86)
- «Reglas de pruebas» → `docs/brain/reglas/tests.md` (RO-99)
- «Reglas de interfaz de este proyecto» → skills `reglas-proyecto` y `stack-app`

## ADR y RO que aplican
- ADR-013 · Gateway de IA y lector local → `docs/brain/decisiones/ADR-013-gateway-ia-y-lector-local.md`
- RO-86 · Material del cliente (muestras, no `idea_base/`) → `docs/brain/reglas/comandos.md`
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md`
- No hay RO sobre el gateway de IA ni sobre `capabase_core/src/ai/`.

## Tramos de la Spec (cada uno es una fila del mapa)
- RF-65 · línea 195 · 1 línea · §1.13
- RF-68 · línea 203 · 1 línea · §1.14
- RF-45 · línea 159 · 1 línea · §1.11 (citado por el issue; no corresponde, ver 00-recepcion.md §Dudas)
- RN-12 · línea 184 · §1.13 (sin datos personales reales en el repo ni en un issue)

## CLAUDE.md de carpeta que se cargarán
- Ninguno. El núcleo (`capabase_core/`) no tiene `CLAUDE.md`. Vale el `CLAUDE.md` de la raíz.
