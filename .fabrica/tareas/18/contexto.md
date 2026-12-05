# Contexto · tarea 18 (solo punteros)

## Filas del INDICE (`docs/brain/INDICE.md`)
- Núcleo: API, pack, variables → `capabase_core/README.md`
- Contrato para construir o reemplazar una interfaz → `capabase_core/docs/CONTRATO-UI.md`
- Especificación y mapa → `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md` · `docs/brain/spec-mapa.md`
- Capa estructural de todo SaaS (ADR-034) → `capa_estructura_sass/`
- Decisiones del proyecto → `docs/brain/decisiones/README.md`
- Reglas de comandos → `docs/brain/reglas/comandos.md`

## ADR que aplican
- ADR-034 · capa estructural propia → `docs/brain/decisiones/ADR-034-capa-estructural-propia.md`
- ADR-002 · núcleo y packs → `docs/brain/decisiones/ADR-002-nucleo-y-packs.md`
- ADR-009 · plantilla fija y dinámica → `docs/brain/decisiones/ADR-009-plantilla-fija-y-dinamica.md`
- ADR-010 · revisión humana sin invención → `docs/brain/decisiones/ADR-010-revision-humana-sin-invencion.md`

## RO que aplican (`docs/brain/reglas/comandos.md`, por Grep)
- RO-26 · gestor de paquetes (solo pnpm desde la raíz)
- RO-36 · gate local antes del PR
- RO-45 · `.data/` nunca se sube
- RO-86 · `idea_base/` no se lee para fixtures; pruebas con `capausuario_nicho_juridico/muestras/`

## Tramos de la Spec (líneas por el mapa)
- §1.1 Reglas de negocio (RN-01…RN-09): línea 28, 14 líneas
- §1.2 Aislamiento (RF-01…RF-03): línea 42, 8 líneas
- §1.3 Sesiones y autenticación (RF-04…RF-09): línea 50, 11 líneas
- §1.4 Planes, límites y estado (RF-10…RF-13): línea 61, 9 líneas
- §1.5 Administración de la plataforma (RF-14…RF-17): línea 70, 9 líneas
- §1.7 Avisos automatizados (RF-25…RF-27, RF-29, RF-30): línea 91, 32 líneas
- Diseño de apoyo: `capa_estructura_sass/01-diseno-construccion.md` §4–§8, §10, §14–§16 (no es la Spec)

## CLAUDE.md de carpeta
- Ninguno en `capabase_core/`, `capausuario_nicho_generico/` ni `capausuario_nicho_juridico/` (Glob sin resultados).
- Raíz: `CLAUDE.md` (se lee al empezar).

## Skills de proyecto
- `reglas-proyecto` (núcleo, RF de montos, textos, nicho), `stack-app` (secretos por Doppler, sin valores).
