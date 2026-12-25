# Contexto · #66 (solo punteros)

## Filas del INDICE
- Brain del proyecto: `docs/brain/INDICE.md` (filas generales de decisiones y reglas; no hubo fila específica de correo ni de operación).

## ADR y RO que aplican
- ADR-010 · `docs/brain/decisiones/ADR-010-revision-humana-sin-invencion.md` (nada se envía sin persona; sin invención)
- ADR-045 · `docs/brain/decisiones/ADR-045-interfaz-generica-v2.md` (núcleo sin términos del rubro)
- Reglas `docs/brain/reglas/`: `capa-servidor.md` (rutas nuevas), `tests.md` (pruebas), `comandos.md` (antes de proponer comandos). Títulos de RO: pendientes de Grep `**RO-` en construcción.

## Tramos de la Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`)
- §1.14 Visto bueno, informe final y seguimiento: líneas 198–211 (14 líneas). RF-67 a RF-75 en 202–210.
- §1.13 Escritura (RN-10, RN-11, RN-12): líneas 178–197; RN-10 en 182, RN-11 en 183, RN-12 en 184.
- §1.12 Venta y planes por operación: líneas 168–177 (cruzado por RF-71).
- §1.15 Carpeta, trabajo en cola y envíos: líneas 212–223 (cruzado por RF-70 y RN-11).

## Archivos de código probables (ver `00-recepcion.md`)
- `capausuario_nicho_juridico/lib/lista-operaciones.ts` y su test
- `capausuario_nicho_juridico/lib/borrar-operacion.ts` y su test
- `capausuario_nicho_juridico/tests/informe-final.test.ts`
- `capabase_core/src/avisos/correo.ts`, `capabase_core/src/api/handler.ts`

## CLAUDE.md que se cargarán
- `CLAUDE.md` raíz (ya leído).
- Ningún CLAUDE.md de carpeta encontrado en esta etapa; el de `capa_estructura_sass/` se verá en construcción si aplica.

## Referencias del issue (no se editan)
- `capa_estructura_sass/06-plan-cierre-tandas.md`
- `capa_estructura_sass/referencias/brevo-correo-entrada.md`
