# Construcción · tarea 66 · bloque 3/7 (RF-69, RF-70) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (sin cambios de código en esta vuelta) | — | los dos pendientes de `06-aprobacion.json` eran del probador-rojo y ya están en la rama (commit bd793b8: `respuesta.test.ts` con `enviar.mockClear()` en `armar()` y las tres `integracion-*.test.ts` con `POST entrada/correo/:secreto`). Con esas pruebas corregidas, el código de la vuelta 1 (commit 0b0f01b) pasa sin tocarlo |

Los archivos de código del bloque siguen siendo los de la vuelta 1 (commit 0b0f01b): `capabase_core/src/types.ts`, `src/entrada/brevo.ts`, `src/entrada/correo-entrada.ts`, `src/engine/respuesta.ts`, `src/engine/capabase.ts`, `src/avisos/correo.ts`, `src/api/rutas.ts`, `src/api/handler.ts`, `src/client.ts`, `docs/CONTRATO-UI.md`, `capausuario_nicho_juridico/lib/pack.ts`, `lib/por-asociar.ts`, `app/(app)/operaciones/por-asociar/page.tsx`, `components/app/app-sidebar.tsx` y `app/(app)/operaciones/[id]/visto-bueno/page.tsx`.

## Criterios → test que lo cubre
- RF-69 · C1–C21 → `capabase_core/test/correo-entrada.test.ts`: verde.
- RF-69 · C3 (lista de rutas públicas) → además `integracion-acceso-venta.test.ts`, `integracion-cobro.test.ts`, `integracion-cuentas.test.ts`: verde.
- RF-69 · C22 y RF-70 · C21 → `capabase_core/test/aislamiento.test.ts`: verde.
- RF-69 · C23 y RF-70 · C22 → `capabase_core/test/solo-lectura.test.ts`: verde.
- RF-69 · C24 → `rg -n 'inbox' capabase_core/docs/CONTRATO-UI.md` (sin cambios desde la vuelta 1).
- RF-69 · C25–C27 y RF-70 · C23 → `capausuario_nicho_juridico/tests/correo-entrada.test.ts`: verde.
- RF-69 · C28 → `capausuario_nicho_juridico/lib/por-asociar.test.ts`: verde.
- RF-69 · C29, C30 y RF-70 · C24–C29 → `rg` de la spec sobre las pantallas (sin cambios desde la vuelta 1).
- RF-70 · C1–C16 y C30 → `capabase_core/test/respuesta.test.ts`: verde (los 10 que fallaban por el espía, ahora pasan).
- RF-70 · C17–C20 → `capabase_core/test/correo.test.ts`: verde.

Comandos corridos en esta vuelta:
- `pnpm --filter @capabase/core exec vitest run test/respuesta.test.ts test/integracion-acceso-venta.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts test/correo-entrada.test.ts test/correo.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 8 archivos, 129 pasados.
- `pnpm --filter @capabase/core test` → 97 archivos, 1196 pasados (el gate de la vuelta 1 tenía 13 en rojo).
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/correo-entrada.test.ts lib/por-asociar.test.ts` → 2 archivos, 5 pasados.
- `pnpm typecheck` → sin errores.
- `node scripts/fabrica/alcance.mjs verificar 66 --sin-brain` → CE1 OK (155 archivos, todos en la spec o en la carpeta de la tarea), CE2 OK, CUMPLE.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (sin plantillas).

## Pendientes del aprobador
- `[probador-rojo] respuesta.test.ts:101 · enviar.mockClear()` → lo aplicó el probador-rojo en bd793b8. Verificado: `respuesta.test.ts` en verde, sin cambiar aserciones.
- `[probador-rojo] integracion-*.test.ts · POST entrada/correo/:secreto` → lo aplicó el probador-rojo en bd793b8; las filas de §4 ya las sumó el director (CE1 OK). Verificado: los tres archivos en verde.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen: sin `casos-correo-entrada.ts` ni `casos-respuesta.ts` (los casos están en `aislamiento.test.ts`); `htmlCorreo` vive en `engine/respuesta.ts` (C17 de `integracion-cuentas` lo prohíbe en `capabase.ts`); supuestos propios de la vuelta 1 (adjunto ilegible queda «Por asociar» con `sin_coincidencia`; el registro guarda `replyTo` y `references`; textos no fijados por la spec: «Elige la operación», descripciones de cabecera y diálogo; el buscador filtra por la plantilla `escritura`; un aviso `trabajo_listo` que falla no deshace el cotejo).

## Notas fuera de alcance (FA-128)
- Ninguna nueva.

## Tests que creo mal
- Ninguno.
