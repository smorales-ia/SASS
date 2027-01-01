# Contexto · tarea 92 (solo punteros)

## Fuentes que aplican
- `docs/brain/INDICE.md`: fila de «Núcleo por carpeta» (estados de la cuenta, cobros de la consola, proveedores de cobro, rutas).
- `docs/brain/decisiones/README.md`: índice de ADR (no se halló un ADR propio de cobro; el redactor lo confirma).
- `docs/brain/reglas/capa-servidor.md`: RO-118 (sesión y rol en cada ruta del handler), RO-110, RO-106.
- `docs/brain/reglas/tests.md`: RO-99 (las pruebas no fijan números a mano).
- `docs/brain/reglas/comandos.md`: RO-36 (gate local), RO-86 (muestras, no `idea_base/`).

## Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`)
- RF-21 · línea 80 · §1.6 (1 línea).
- RF-23 · línea 82 · §1.6 (1 línea).
- RF-24 · línea 83 · §1.6 (1 línea).
- RF-20 · línea 79 · §1.6: cobro manual, para el punto del pago manual (C2, C4).
- RN-03 · línea 28 · §1.1 y RN-06 · línea 31 · §1.1 (textos fijos en español).

## Código (punteros)
- `capabase_core/src/cobro/contratar.ts`, `cambios.ts`, `morosidad.ts`, `proveedor.ts`, `aplicar.ts`, `manual.ts`.
- `capabase_core/src/plataforma/suscripciones.ts`, `consola.ts`, `acciones.ts`, `cobros.ts`, `cuenta.ts`.
- `capabase_core/src/cobro/contrato.test-kit.ts` (batería común de las cuatro pasarelas).
- `capabase_core/test/cobro-*.test.ts`, `capabase_core/test/integracion-cobro*.test.ts`.
- `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` (diálogos de la consola).

## CLAUDE.md que se cargarán
- `CLAUDE.md` de la raíz (ya cargado al inicio de la sesión). No hay `CLAUDE.md` en el núcleo ni en los nichos.
- Skills de proyecto: `reglas-proyecto`, `plataforma-datos`, `stack-app` (sus textos y la regla D).
