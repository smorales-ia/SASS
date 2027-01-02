# Contexto · tarea 165 (solo punteros)

## Índice del brain
- Fila «Núcleo por carpeta» (proveedores de cobro, `src/cobro/`): `docs/brain/INDICE.md`, fila de cobro (ADR: ninguno; RO: ninguna; manda Spec §1.6 y `plataforma-datos`).
- Fila «Reglas del cobro»: `docs/brain/INDICE.md`, misma fila (contrato `src/cobro/proveedor.ts`, volver a contratar en `src/cobro/contratar.ts`).
- Fila «Núcleo» (`capabase_core/README.md`): no es necesaria para el cambio.

## ADR y RO que aplican
- Ninguno. El INDICE dice «no hay ADR ni RO» para el cobro.
- Reglas de proyecto: `.claude/skills/reglas-proyecto/SKILL.md` (§Estructura: el cambio vive en el núcleo, sin copiar en un nicho).
- RO-118 (`docs/brain/reglas/capa-servidor.md`): una prueba nueva que muta con cookie manda `Origin`. Aplica si una prueba nueva usa cookie (probablemente no).

## Tramos de la Spec (mapa `docs/brain/spec-mapa.md`)
- §1.6 Cobro: línea 75, 86 líneas.
- RF-21 (Mercado Pago, anular al volver a contratar): línea 82.
- RF-24 (cambiar, cancelar, reanudar; cierre al fin del período): línea 85.

## Archivos del código (existen)
- `capabase_core/src/cobro/mercadopago.ts` (tabla `POR_CONFIRMAR_MP` en 39-88; literal en 73, 80, 300; uso en 292-293).
- `capabase_core/test/cobro-mercadopago.test.ts`, `cobro-mercadopago-cierre.test.ts`, `cobro-cambios.test.ts`, `cobro-baja-viva.test.ts`, `cobro-contratar-viva.test.ts`, `cobro-suscripcion-viva.test.ts`, `integracion-cobro-seguro.test.ts`, `integracion-cobro.test.ts`.

## CLAUDE.md de carpeta que se cargarán
- Ninguno: no hay `CLAUDE.md` en `capabase_core/` ni en los nichos (INDICE, fila «Reglas de una carpeta»).
