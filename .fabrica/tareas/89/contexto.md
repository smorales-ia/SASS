# Contexto · tarea #89 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Nicho jurídico: dominio, plantilla, muestras → `capausuario_nicho_juridico/lib/pack.ts`
- Privacidad (Ley 21.719): datos, retención, exportar, baja, bitácora → `capabase_core/docs/PRIVACIDAD.md`
- Núcleo por carpeta: estados de la cuenta, planes, cobros, proveedores de cobro → `capabase_core/src/`
- Reglas de interfaz (Regla D, mensajes, stack, móvil) → skills `reglas-proyecto` y `stack-app`
- Pantallas comunes → `capa_estructura_sass/src/`
- Reglas de pruebas → `docs/brain/reglas/tests.md` (RO-99)

## ADR y RO que aplican
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md`
- ADR-009 · Plantilla fija y dinámica → `docs/brain/decisiones/ADR-009-plantilla-fija-y-dinamica.md`
- ADR-010 · Revisión humana sin invención → `docs/brain/decisiones/ADR-010-revision-humana-sin-invencion.md`
- ADR-048 · Dos ambientes en Railway → `docs/brain/decisiones/ADR-048-dos-ambientes-en-railway.md`
- RO-86 (`idea_base/` no se lee) → `docs/brain/reglas/comandos.md`

## Tramos de la Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`, mapa `docs/brain/spec-mapa.md`)
- RN-06 · línea 31 (§1.1)
- RF-42 · línea 137 (§1.9)
- RF-53 · línea 172 (§1.12)
- RF-55 · línea 174 (§1.12)
- RF-57 · línea 176 (§1.12)
- RF-77 · línea 217 (§1.15), solo como referencia de la prueba C35

## CLAUDE.md de carpeta
- `.claude/hooks/CLAUDE.md` existe (fuera de esta tarea). Raíz `CLAUDE.md`: leído (se carga por `omitClaudeMd`).
- No se encontró `CLAUDE.md` en `capausuario_nicho_juridico/`, `capa_estructura_sass/` ni `capabase_core/`.
