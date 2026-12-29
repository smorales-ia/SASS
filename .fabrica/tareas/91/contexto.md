# Contexto · tarea 91 (solo punteros)

## Filas del INDICE
- `docs/brain/INDICE.md` · fila «Núcleo por carpeta» (estados de la cuenta, cobros, proveedores de cobro en `src/cobro/`).
- `docs/brain/INDICE.md` · fila «Tareas programadas» → `capabase_core/src/tareas/tareas.ts`.

## ADR y RO que aplican
- Ninguno de cobro en `docs/brain/decisiones/` ni en `docs/brain/reglas/` (buscado en INDICE y en el listado de decisiones y reglas).
- ADR-010 · revisión humana sin invención: `docs/brain/decisiones/ADR-010-revision-humana-sin-invencion.md` (nada se aprueba ni envía sin persona).
- RO-99 · un cambio que solo agrega no rompe pruebas viejas: `docs/brain/reglas/tests.md` (Grep de `RO-`).

## Tramos de la Spec
- RF-23 · Spec §1.6 · línea 82 · 1 línea (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`).
- RF-18 · Spec §1.6 · línea 77 · 1 línea (mapa, fila RF-18).
- §1.6 Cobro · línea 73 · 12 líneas (mapa).
- §1.10 Proveedores de pago preparados · línea 139 · 12 líneas (mapa).

## Código probable (existe)
- `capabase_core/src/cobro/morosidad.ts`, `aplicar.ts`, `proveedor.ts`, `mercadopago.ts`, `historial.ts`, `contrato.test-kit.ts`.
- `capabase_core/src/tareas/tareas.ts`, `capabase_core/src/plataforma/suscripciones.ts`, `capabase_core/src/store/postgres-store.ts`, `capabase_core/src/avisos/avisos.ts`, `capabase_core/src/api/handler.ts`.

## Skills y CLAUDE.md
- `CLAUDE.md` raíz (montos con `sumDecimals`/`equalDecimals`; sin nombres de pasarela en la interfaz).
- Skills de proyecto: `reglas-proyecto`, `plataforma-datos`, `stack-app`.
- No hay `CLAUDE.md` de carpeta en el núcleo ni en los nichos.

## Pedidos hermanos
- `.fabrica/tareas/63/issue.md` · líneas 23-24 (puntos 5 y 6 del #41).
