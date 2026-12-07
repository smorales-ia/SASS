# Construcción · tarea 27 · bloque 6/9 · RF-40 Avisos y franjas · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/avisos/pagina-avisos.tsx | M | Pendiente rev-ux: el resumen del encabezado pasa a una constante `resumen` con la rama `error` antes de `totalNoLeidos === 0`. Con la carga en error no hay resumen (el `<p>` no se dibuja), así no aparece «Estás al día.» junto a «No pudimos cargar tus avisos». «Cargando tus avisos…», «Estás al día.», «Tienes 1 aviso sin leer.» y «Tienes n avisos sin leer.» quedan iguales en sus casos. |

El resto del bloque (vuelta 1) no cambia: núcleo (`cuenta.ts`, `types.ts`, `client.ts`, `client-types.ts`), `src/avisos/*`, contenedores de `src/marco/`, `src/rutas/avisos.tsx`, `src/lib/formato.ts` y `src/comun/estados-lista.tsx`.

## Criterios → test que lo cubre
- C1, C2, C3 → `capabase_core/test/cuenta-cuota.test.ts` (sin cambios en esta vuelta).
- C4 → `capabase_core/test/client-avisos.test.ts` (sin cambios en esta vuelta).
- C5–C11 → `capa_estructura_sass/src/marco/campana-avisos.test.tsx`.
- C12–C16 → `capa_estructura_sass/src/rutas/avisos.test.tsx` → 5/5 con `pnpm exec vitest run src/rutas/avisos.test.tsx` (C14 y C15 siguen viendo «Estás al día.» con la carga en verde; C16 ve «No pudimos cargar tus avisos», el `role="alert"` y «Reintentar»).
- C17–C20 → `capa_estructura_sass/src/marco/franja-cuenta.test.tsx`.
- C21 → `capa_estructura_sass/src/avisos/estilo.test.ts`.
- C22 → el comando de la spec (sin cambios: esta vuelta no agrega funciones).
- Suite de estructura completa: `pnpm exec vitest run` en `capa_estructura_sass` → 22 archivos, 144/144. `pnpm typecheck` → salida 0. `pnpm lint` → verde. `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-ux] `pagina-avisos.tsx:58` «Estás al día.» con la carga en error → atendido con la opción «resumen vacío» que el pendiente ofrece. Se eligió esa y no «No pudimos revisar tus avisos.» porque la spec no fija ese texto y el error ya trae su título y su mensaje debajo: no se suma un texto visible nuevo. Comprobado con un caso temporal del constructor (montar `/avisos` con `api.notifications` rechazado → se ve «No pudimos cargar tus avisos» y `queryByText("Estás al día.")` es `null`): verde, y el archivo se borró antes de cerrar (no queda en el diff).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- Los hallazgos `baja` de la vuelta 1 (rev-código: `new Date()` doble en `cuenta.ts`, fila de aviso duplicada entre campana y página, hook común de los contenedores; rev-ux: `aria-label` de la campana mientras carga, error de «marcar leído» que no se limpia al cerrar el panel, contraste de `text-warning`; rev-ui: `truncate`, alto de toque; rev-seguridad: `res.json()` sin manejo en `client.ts`) no son pendientes del aprobador y no se tocaron. Quedan como candidatos para INT-1.
- Lo anotado en la vuelta 1 sigue igual (§7 P1 de `pago_pendiente`, `CONTRATO-UI.md` sin los métodos de avisos, plan con `trabajosMes: 0`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
