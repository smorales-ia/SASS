# Contexto · tarea #63 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Núcleo por carpeta: estados de la cuenta, planes, cobros de la consola, proveedores de cobro (`src/cobro/`), almacenes (`src/store/`), rutas (`src/api/rutas.ts`) → `capabase_core/src/`
- Nicho jurídico: dominio, plantilla, muestras → `capausuario_nicho_juridico/lib/pack.ts`
- Ambientes de la app (ADR-048) → `docs/brain/puesta-en-marcha.md` §Ambientes de la app (solo si la tanda toca despliegue; no lo toca)

## ADR y RO que aplican
- ADR-034 · Capa estructural propia (cobro con `ProveedorCobro`, tareas por endpoint idempotente; módulos `cobro`, `tareas`, `plataforma` de riesgo alto) → `docs/brain/decisiones/ADR-034-capa-estructural-propia.md`
- RO-110 · Todo cuerpo que llega de internet se acota antes de leerlo → `docs/brain/reglas/capa-servidor.md`
- RO-118 · Sesión y rol en cada ruta del handler → `docs/brain/reglas/capa-servidor.md`
- RO-106 · Los tres almacenes cumplen el mismo contrato → `docs/brain/reglas/capa-servidor.md`
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md`
- RO-86 · Material del cliente (`idea_base/` fuera de las pruebas) → `docs/brain/reglas/comandos.md`
- RO-36 · Gate local antes de abrir PR → `docs/brain/reglas/comandos.md`

## Tramos de la Spec (líneas según `docs/brain/spec-mapa.md`)
- §1.5 Administración de la plataforma: línea 70, 9 líneas (RF-14 en 74)
- §1.6 Cobro: línea 79, 12 líneas (RF-18 en 83, RF-21 en 86, RF-22 en 87, RF-23 en 88, RF-24 en 89)
- §1.7 Avisos automatizados: línea 91, 32 líneas (RF-28 en 98)
- §1.9 Interfaces comunes: línea 131, 14 líneas (RF-35 en 136)
- §1.10 Proveedores de pago preparados: línea 145, 11 líneas (citado por RF-18)

## Código de partida (ruta comprobada)
- `capabase_core/src/cobro/` (aplicar, contratar, mercadopago, morosidad, cambios, manual, proveedor, historial)
- `capabase_core/src/plataforma/` (suscripciones, cobros, cuenta, operadores)
- `capabase_core/src/tareas/tareas.ts` · `capabase_core/src/util/chile.ts` · `capabase_core/src/api/handler.ts` · `capabase_core/src/api/rutas.ts`
- `scripts/nuevo-nicho.mjs`

## CLAUDE.md que se cargan
- `CLAUDE.md` (raíz), ya leído. No hay `CLAUDE.md` de carpeta en `capabase_core/` que el recepcionista haya leído; el constructor decide.
