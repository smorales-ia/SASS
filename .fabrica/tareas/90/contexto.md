# Contexto · tarea 90 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Privacidad (Ley 21.719): datos, retención, exportar, baja, bitácora → capabase_core/docs/PRIVACIDAD.md
- Núcleo por carpeta: estados de la cuenta (src/plataforma/suscripciones.ts), proveedores de cobro (src/cobro/), rutas (src/api/rutas.ts)
- Núcleo tras generar: retención (src/engine/retencion.ts), informe mensual y exportar (src/reportes/)

## ADR y RO
- ADR: ninguno encontrado para baja o borrado (Grep en docs/brain/decisiones sin resultados).
- RO-118 · Sesión y rol en cada ruta del handler → docs/brain/reglas/capa-servidor.md
- RO-110 · Todo cuerpo que llega de internet se acota → docs/brain/reglas/capa-servidor.md
- RO-86 · Material del cliente → docs/brain/reglas/comandos.md
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → docs/brain/reglas/tests.md

## Tramos de la Spec (mapa docs/brain/spec-mapa.md)
- RF-24 → línea 83 (§1.6)
- RF-75 → línea 210 (§1.14)

## Código (punteros)
- capabase_core/src/engine/capabase.ts: deleteOrg l. 3962, exportOrg l. 3912
- capabase_core/src/api/handler.ts: DELETE org l. 580, GET org/export l. 575
- capabase_core/src/client.ts: exportOrgUrl l. 514, deleteOrg l. 516
- capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx
- capa_estructura_sass/src/componentes/configuracion/seccion-privacidad.tsx

## CLAUDE.md de carpeta que se cargarán
- Ninguno identificado en las rutas de la tarea (solo el CLAUDE.md raíz, ya leído).
