# Contexto · tarea #93 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Núcleo: API, pack, variables → `capabase_core/README.md` y `capausuario_nicho_juridico/lib/pack.ts`
- Núcleo por carpeta (`src/engine/`, `src/api/rutas.ts`, `src/plantillas/`, `src/render/`) → `capabase_core/src/`
- Reglas de la capa de servidor (RO-106, RO-110, RO-118) → `docs/brain/reglas/capa-servidor.md`
- Reglas de pruebas (RO-99) → `docs/brain/reglas/tests.md`
- Reglas de comandos (RO-86 y datos de cliente) → `docs/brain/reglas/comandos.md`
- Pantallas y reglas de interfaz → skills `reglas-proyecto` y `stack-app`
- Escritura, matrices y datos (Spec §1.13) → Spec por el mapa, `docs/brain/spec-mapa.md`
- Contrato de la UI para construir o reemplazar una interfaz → `capabase_core/docs/CONTRATO-UI.md`

## ADR y RO que aplican
- ADR-045 · La interfaz del nicho genérico adopta el diseño v2 (texto sin nicho) → `docs/brain/decisiones/ADR-045-interfaz-generica-v2.md`
- ADR-050 · Cierre del producto jurídico (una matriz por mutuaria) → `docs/brain/decisiones/ADR-050-cierre-del-producto.md`
- ADR-009 y ADR-010 (plantilla fija; nada sin persona) → `docs/brain/decisiones/ADR-009-plantilla-fija-y-dinamica.md`, `ADR-010` en la misma carpeta
- RO-118 · Sesión y rol en cada ruta del handler → `docs/brain/reglas/capa-servidor.md`
- RO-110 · Todo cuerpo de internet se acota antes de leerlo → `docs/brain/reglas/capa-servidor.md`
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md`

## Tramos de la Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`)
- §1.13 Escritura: matrices, datos e insumos · línea 178, 20 líneas
  - RN-10 · línea 182 · 1 línea
  - RF-58 · línea 188 · 1 línea
  - RF-59 · línea 189 · 1 línea
  - RF-60 · línea 190 · 1 línea
  - RF-61 · línea 191 · 1 línea

## Código de partida (punteros, sin copiar)
- `capabase_core/src/engine/values.ts` línea 46 (corte de `longtext`)
- `capabase_core/src/types.ts` línea 14
- `capabase_core/src/plantillas/matrices.ts` líneas 22, 136-141
- `capabase_core/src/render/docx.ts`
- `capabase_core/test/matrices.test.ts`, `capabase_core/test/integracion-escritura.test.ts`

## CLAUDE.md de carpeta que se cargarán
- Ninguno: no hay `CLAUDE.md` en `capabase_core/` ni en los nichos (skills de proyecto).
- Raíz `CLAUDE.md` (ya cargado por el proyecto).
