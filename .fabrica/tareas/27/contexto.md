# Contexto · Tarea 27 (punteros, no copias)

## Brain del proyecto (INDICE)
- Fila «Especificación» → `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md` · mapa `docs/brain/spec-mapa.md`
- Fila «Decisiones del proyecto (ADR)» → `docs/brain/decisiones/README.md`
- Fila «Nicho genérico: pantallas» → `idea_base/prototipo/…` (local, fuera de git; no se lee)
- Fila «Capa estructural de todo SaaS» → `capa_estructura_sass/README.md`
- Fila «Núcleo: API, pack, variables» → `capabase_core/README.md`
- Fila «Contrato para construir o reemplazar una interfaz» → `capabase_core/docs/CONTRATO-UI.md`

## ADR y RO que aplican
- ADR-034 · Capa estructural propia: multiempresa, cuentas, cobro y pantallas comunes en `@capabase/estructura` → `docs/brain/decisiones/ADR-034-capa-estructural-propia.md`
- ADR-045 · La interfaz del nicho genérico adopta el diseño v2 (barra superior, tema claro único, texto sin nicho) → `docs/brain/decisiones/ADR-045-interfaz-generica-v2.md`
- RO: ninguna RO citada por el issue ni por las filas del INDICE (`docs/brain/reglas/comandos.md` solo si se propone un comando).

## Tramos de la Spec (§1.9, líneas)
- §1.9 Interfaces comunes · línea 131 · 14 líneas → RF-34 (135) … RF-42 (143), una línea cada una.
- RN-06 (textos fijos, sin «!» ni proveedores de IA) · mapa, fila RN-06 → §1.1 línea 37.

## Diseño y plan (fuera de la Spec)
- `capa_estructura_sass/01-diseno-construccion.md` §13 (líneas 487–524) y §13.2 (rutas por nicho).
- `capa_estructura_sass/02-plan-construccion-tandas.md` §4, «Tanda C» (líneas 105–110).
- Fuente visual: `capa_estructura_sass/v0/{acceso,bienvenida,configuracion,plan,avisos,plataforma,publico}/`.

## Dependencias de tandas (estado)
- Tanda A (#18) y Tanda B (#22): ambas `cerrada`.

## CLAUDE.md que se cargarán
- `CLAUDE.md` (raíz). Ningún `CLAUDE.md` de carpeta se lista en el INDICE para estas rutas; el de `capausuario_nicho_*` se cargará si existe al construir.

## Skills de proyecto
- `reglas-proyecto` (Qué mira cada agente), `stack-app` (Next, Railway, Sentry), `plataforma-datos` y `plataforma-automatizacion` sin plataforma elegida.
