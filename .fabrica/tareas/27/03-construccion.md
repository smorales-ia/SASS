# Construcción · tarea 27 · bloque 9/9 (INT-1 · integración) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/rutas/bienvenida.tsx | M | Deja de ser el punto de montaje vacío (llamaba al 404 de Next): su `default` es `PaginaBienvenida` de RF-37 (`export { PaginaBienvenida as default } from "../bienvenida/pagina-bienvenida"`). Conserva el tipo `BienvenidaProps` como alias de `PaginaBienvenidaProps` (mismas dos props), así la página de cada nicho no cambia. C2, C5 (f), C8, C11 |
| capa_estructura_sass/src/marco/lista-bienvenida.tsx | M | Deja de ser el stub que devolvía `null`: re-exporta `ListaBienvenida` y `ListaBienvenidaProps` de `src/bienvenida/lista-bienvenida` (el mismo valor que `src/bienvenida/index.ts`). C5 (e), C8 |
| capa_estructura_sass/src/acceso/destino.ts | — | No se tocó: ya re-exporta `destinoTrasEntrar` de `../comun/volver` (lo dejó así el bloque 2). La fila de §4 se cumple sin cambio (FA-48). C13 |

Reutilizado, nada nuevo: los dos módulos solo re-exportan los contenedores que construyó el bloque 3 (FA-125). Ninguna dependencia, ningún `package.json`, `middleware.ts`, `next.config.ts`, página de nicho ni `capabase_core/**`.

## Criterios → test que lo cubre
Comandos: `pnpm exec vitest run src/integracion` (en `capa_estructura_sass`) → 6 archivos, 12/12 · `pnpm exec vitest run` (paquete entero) → 39 archivos, 206/206 · `pnpm exec vitest run permisos-integracion` en cada nicho → 1/1 y 1/1 · `pnpm typecheck` (raíz, sin tubería) → salida 0 · `pnpm typecheck` del paquete → salida 0.
- C1 → `src/integracion/rutas.test.ts` › «C1 · cada destino de la tanda tiene página en los dos nichos» (verde)
- C2 → `src/integracion/rutas.test.ts` › «C2 · cada ruta común llega a una pantalla del paquete» (rojo → verde)
- C3 → `src/integracion/navegacion.test.tsx` › «C3 · …» (verde)
- C4 → `src/integracion/navegacion.test.tsx` › «C4 · Plan se ve dentro de un solo marco de Configuración» (verde)
- C5 → `src/integracion/rutas.test.ts` › «C5 · inicio, lista, bienvenida y soporte calzan en cada nicho» (rojo → verde; (e) y (f) por las dos uniones)
- C6 → `src/integracion/navegacion.test.tsx` › «C6 · tras entrar vuelve a la ruta pedida» (verde)
- C7 → `capausuario_nicho_generico/permisos-integracion.test.ts` y `capausuario_nicho_juridico/permisos-integracion.test.ts` › «C7 · matriz del middleware de la tanda» (verdes)
- C8 → `src/integracion/permisos.test.tsx` › «C8 · admin y lector en Configuración y bienvenida» (rojo → verde)
- C9 → `src/integracion/estados.test.tsx` › «C9 · …» (verde)
- C10, C12 → `src/integracion/documentos.test.tsx` (verdes)
- C11 → `src/integracion/documentos.test.tsx` › «C11 · la invitación sale igual desde la bienvenida y desde Equipo» (rojo → verde)
- C13 → `src/integracion/compartido.test.ts` (verde) y los comandos de la spec: el `grep -rnE …` imprime exactamente 11 líneas, una por nombre (`destinoTrasEntrar` en `src/comun/volver.ts:6`; `BotonAccion` y `MensajeError` en `src/comun/piezas.tsx`; `useAccion` en `src/comun/use-accion.ts`; los siete formatos en `src/lib/formato.ts`); `test -d capa_estructura_sass/src/componentes/comun` → código 1
- C14 → los cuatro `grep -o … capabase_core/src/client.ts | wc -l` imprimen `1`, `1`, `1`, `1`; `pnpm --filter @capabase/core typecheck` queda incluido en el typecheck de la raíz (salida 0) y lo repite el gate
- C15 → gate de la etapa 4 (once comandos). De mi parte: suite del paquete 206/206, typecheck de la raíz en 0 y C7 en los dos nichos
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `src/acceso/destino.ts` (fila «modificar» de §4) no cambia: ya estaba como pide C13. No es un desvío de resultado, solo de acción.
- Se conserva el tipo exportado `BienvenidaProps` en `src/rutas/bienvenida.tsx` (alias de `PaginaBienvenidaProps`) para no romper a quien lo importe por la ruta pública `@capabase/estructura/rutas/bienvenida`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Nota para el director (FA-128, fuera de alcance)
- El texto de C2 exige que `src/rutas/bienvenida.tsx` no contenga la palabra del 404 de Next ni en un comentario; los comentarios de los dos módulos se redactaron sin ella.
