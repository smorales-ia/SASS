# Contexto · tarea 46 (solo punteros)

## Filas del INDICE
- `docs/brain/INDICE.md:12` → reglas de la capa de servidor (sesión y rol por ruta, tope de cuerpo, almacenes): `docs/brain/reglas/capa-servidor.md`
- `docs/brain/INDICE.md:21` → núcleo por carpeta (`capabase_core/src/`, rutas en `src/api/rutas.ts`)

## ADR y RO que aplican
- RO-110 · Todo cuerpo que llega de internet se acota antes de leerlo · `docs/brain/reglas/capa-servidor.md:13`
- RO-118 · Sesión y rol en cada ruta del handler · `docs/brain/reglas/capa-servidor.md:24` (la sesión va antes del tope)
- ADR: no se buscó ninguno que nombre el tope de cuerpo; el INDICE no lo enlaza.

## Código y prueba (ubicación, no copia)
- `capabase_core/src/api/handler.ts` · `bytesConTope` (línea 150) · `formularioConTope` (216) · `cuerpoDeArchivo` (204) · `textoNotificacion` (178) · sitios de llamada: 505, 608, 623, 652, 694, 707, 835
- `capabase_core/test/topes-cuerpo.test.ts` · bloque `describe` desde la línea 136 · rutas en líneas 79-83
- `capabase_core/src/util/misc.ts:96` · texto del tope (`textoTope`)

## Tramos de la Spec
- Ninguno. El issue no nombra RF ni RN. Mapa: RF-22 en `docs/brain/spec-mapa.md:75` (§1.6), con otro sentido que el comentario del código (ver 00-recepcion.md).

## CLAUDE.md de carpeta que se cargarán
- `CLAUDE.md` raíz (leído). No hay `CLAUDE.md` de `capabase_core/` ni de `docs/brain/reglas/` que el issue toque; si existe uno, lo cargará el constructor al editar esa carpeta.
