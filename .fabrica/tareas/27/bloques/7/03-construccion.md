# Construcción · tarea 27 · bloque 7/9 (RF-41 · consola del operador) · vuelta 2
Estado: LISTA

## Archivos de la vuelta 2
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Los 3 pendientes de la vuelta 1 eran de pruebas y los aplicó el probador-rojo en el commit 6cabccd (C7, C10 y los conteos de `integracion-consola.test.ts`). Medido en el disco (FA-48 · FA-111): `git diff --stat b88abb5 HEAD -- . ':(exclude).fabrica'` muestra solo esos 3 archivos de test; el código del bloque es el de la vuelta 1 y pasa con las pruebas corregidas. No hubo nada que cambiar. |

## Archivos del bloque (de la vuelta 1, sin cambios en esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/api/rutas.ts | M | `opr("GET", "plataforma/me", true)` (RF-41 · C1, Respuesta P1) |
| capabase_core/src/api/handler.ts | M | acción `GET plataforma/me` → `{ nombre, email }` del `op` de la sesión |
| capabase_core/src/client.ts | M | `api.plataforma` con los 23 métodos de C2–C5 |
| capabase_core/src/client-types.ts | M | `OperadorActual`, `InvitacionOperador`, `DatosAltaOperador`, `EnvioAvisoPlataforma` y re-exportaciones de tipo |
| capa_estructura_sass/package.json | M | `"qrcode.react": "4.2.0"` (ISC, sin dependencias, versión exacta; C20) |
| pnpm-lock.yaml | M | solo la dependencia de QR |
| capa_estructura_sass/src/rutas/plataforma.tsx | M | resuelve `params.ruta` con `resolverPantalla`, `notFound()` si es `null`, monta `ContenedorPlataforma` |
| capa_estructura_sass/src/lib/formato.ts | M | `formatoFechaHora` y `formatoPeriodo` |
| capa_estructura_sass/src/plataforma/*.ts(x) | A | `secciones`, `controlador`, `contenedor`, `comunes`, `insignias`, `tabla-responsiva`, `codigo-qr`, `consola-plataforma`, `entrar-operador`, `alta-operador`, `resumen-plataforma`, `lista-empresas`, `detalle-empresa`, `dialogo-accion`, `lista-planes`, `lista-cobros`, `lista-envios-avisos`, `bitacora-plataforma`, `lista-operadores`, `index` (detalle en el informe de la vuelta 1, commit de la vuelta 1) |

## Criterios → test que lo cubre (medido en esta vuelta)
Comandos: `pnpm exec vitest run test/plataforma-me.test.ts test/client-plataforma.test.ts test/integracion-consola.test.ts` (en `capabase_core`) → 3 archivos, 14/14; `pnpm exec vitest run src/plataforma src/rutas/plataforma.test.tsx` (en `capa_estructura_sass`) → 8 archivos, 32/32.
- C1 → `capabase_core/test/plataforma-me.test.ts` › «C1 · quién es el operador de la sesión» (verde)
- C2–C6 → `capabase_core/test/client-plataforma.test.ts` › C2 (dos casos), C3, C4, C5, C6 (verdes)
- C7 → `capa_estructura_sass/src/rutas/plataforma.test.tsx` › «C7 …» (verde con el `beforeEach` entre llaves)
- C8–C11 → `src/plataforma/secciones.test.ts` (4/4 verdes; C10 con el dato a las 02:00 UTC)
- C12–C18 → `src/plataforma/controlador.test.ts` (verdes)
- C19, C20 → `src/plataforma/codigo-qr.test.tsx` (verdes)
- C21–C24 → `src/plataforma/acceso-operador.test.tsx` (verdes)
- C25–C27 → `src/plataforma/consola.test.tsx` (verdes)
- C28–C33 → `src/plataforma/empresas.test.tsx` (verdes)
- C34–C38 → `src/plataforma/catalogo.test.tsx` (verdes)
- C39 → los dos `grep` de la spec salen 1 sin imprimir nada; `ls -d capa_estructura_sass/src/componentes/comun` → «No such file or directory»
- C40 → `pnpm --filter @capabase/core test` 55 archivos, 708/708 · `pnpm --filter @capabase/estructura test` 30 archivos, 176/176 · `pnpm typecheck` (todos los paquetes) salida 0 · los dos `build` no se repitieron: el código no cambió desde el `sha` b88abb5 del gate de la vuelta 1, donde `pnpm run build` salió 0 (el gate completo es de la etapa 4)
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 1 → vuelta 2)
1. `capabase_core/test/integracion-consola.test.ts` conteos 28→29, 22→23, 44→46 → aplicado por el probador-rojo (6cabccd); medido: el archivo pasa y la suite del núcleo sale 708/708 (C40). **Ojo CE1:** la fila de ese archivo no está en §4 de `01-spec.md` (`grep -n integracion-consola .fabrica/tareas/27/01-spec.md` no devuelve nada). El aprobador pedía que el director la sumara antes; el commit del probador-rojo lo deja para los pendientes del PR. No lo resuelvo yo: la spec no es mía.
2. `capa_estructura_sass/src/rutas/plataforma.test.tsx:42` `beforeEach` con llaves → aplicado (6cabccd); C7 pasa 1/1 con el `plataforma.tsx` de la vuelta 1, sin cambios.
3. `capa_estructura_sass/src/plataforma/secciones.test.ts` dato de C10 a `2026-12-02T02:00:00.000Z` y comentario → aplicado (6cabccd); 4/4 con `claveDia` sin cambios.

## Desvíos
- Ninguno nuevo en esta vuelta. Siguen valiendo los de la vuelta 1: tabla responsiva con un solo marcado, botón «Entrar» en el diálogo de soporte, etiqueta «Motivo» exacta, período de cobros con `type="month"`, «Copiado» sin temporizador y sin aviso de 5 MB en la factura.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
