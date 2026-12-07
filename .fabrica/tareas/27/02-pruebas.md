# Pruebas en rojo · tarea 27 · bloque 6/9 · RF-40 (avisos y franjas)

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/cuenta-cuota.test.ts` | C1 · franja de cuota al 80 % | `expected [] to deeply equal [ { tipo: 'cuota', … } ]` (no hay franja `cuota`) |
| C2 | `capabase_core/test/cuenta-cuota.test.ts` | C2 · bordes y textos de la franja de cuota | `(b) 30 de 30: expected undefined to deeply equal { tipo: 'cuota', … }` |
| C3 | `capabase_core/test/cuenta-cuota.test.ts` | C3 · orden de las franjas y cuenta suspendida | `expected [ 'prueba', 'correo_sin_verificar' ] to deeply equal [ 'prueba', 'cuota', … ]` |
| C4 | `capabase_core/test/client-avisos.test.ts` | C4 · métodos de avisos del SDK | `TypeError: api.notifications is not a function` |
| C5–C11 | `capa_estructura_sass/src/marco/campana-avisos.test.tsx` | C5 · contador de la campana … C11 · error al cargar y reintentar | el módulo de montaje renderiza `null`: `Unable to find role="button" and name "Avisos, 12 sin leer"` y `expected "vi.fn()" to be called 1 times, but got 0 times` |
| C12–C16 | `capa_estructura_sass/src/rutas/avisos.test.tsx` | C12 · página de avisos con datos … C16 · página vacía y error de carga | `Error: NEXT_NOT_FOUND` (el módulo de montaje hoy responde 404 con `notFound()`) |
| C17–C20 | `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` | C17 · franjas de estado de cuenta … C20 · reenviar el enlace de confirmación | `Unable to find role="region" and name "Estado de tu cuenta"`; `Unable to find role="button" and name "Reenviar"` |
| C21 | `capa_estructura_sass/src/avisos/estilo.test.ts` | C21 · avisos y franjas usan el tema, caben en 375 px y no simulan tiempos | `falta src/avisos/campana-avisos.tsx: expected false to be true` |

## Comandos corridos y resumen
- `cd capabase_core && pnpm exec vitest run test/cuenta-cuota.test.ts test/client-avisos.test.ts` → 4 fallidos, 0 pasados (C1, C2, C3, C4).
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/campana-avisos.test.tsx src/rutas/avisos.test.tsx src/marco/franja-cuenta.test.tsx src/avisos/estilo.test.ts` → 17 fallidos, 0 pasados (7 + 5 + 4 + 1).
- `pnpm typecheck`: los únicos errores de mis archivos son `api.notifications`, `api.readNotification` y `api.readAllNotifications` inexistentes en `capabase_core/test/client-avisos.test.ts`; los crea la spec (§4, `client.ts`) y desaparecen al construirlos. Nada más de mis archivos marca error de tipos.

## Vuelta 3 · pendiente del aprobador (carrera en la prueba de RF-39)
- `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`: `abrir()` ahora espera también a que desaparezca el status «Cargando planes» (`waitFor`, tras la espera de «Cargando tu plan»). No cambia lo que afirma ningún caso.
- Verificación: 10 corridas seguidas de `TZ=UTC pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` en `capa_estructura_sass`, todas 25/25; `TZ=UTC pnpm exec vitest run` en el paquete: 22 archivos, 144/144; `pnpm typecheck` del paquete sin errores.

## Cn sin test
- **C22** (una sola aparición de `useAccion`, `BotonAccion` y los cuatro formatos): lo verifica el comando de la spec, `grep -rnE --exclude='*.test.ts' --exclude='*.test.tsx' "(function|const) (useAccion|BotonAccion|formatoFechaRelativa|formatoHora|claveDia|etiquetaDia)\b" capa_estructura_sass/src`, con su salida; es una búsqueda sobre el código, no un caso de vitest.

## Supuestos de las pruebas (la spec no los fija)
- Los casos de la campana y de la página comparten un servidor simulado que conserva el estado de lectura, para que pasen tanto si el componente actualiza el estado local como si recarga `GET notifications` tras marcar.
- Aviso de pantalla: el título es el elemento con el `asunto` (un `span`/título dentro de un `li`); el error de un aviso se busca dentro de su `li` más cercano, como en `v0/avisos`.
- El panel de la campana es un `Popover` (rol `dialog`), el filtro de la página son opciones con el texto «Todos» / «Sin leer (n)» y las secciones por día son `section` con un `h2` («Hoy», «Ayer»), como en v0.
- C19 espera a que `api.account` se haya llamado una vez antes de afirmar que no se dibuja nada.

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/cuenta-cuota.test.ts`
- `capabase_core/test/client-avisos.test.ts`
- `capa_estructura_sass/src/marco/campana-avisos.test.tsx`
- `capa_estructura_sass/src/marco/franja-cuenta.test.tsx`
- `capa_estructura_sass/src/rutas/avisos.test.tsx`
- `capa_estructura_sass/src/avisos/estilo.test.ts`
- `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` (vuelta 3: solo la espera en `abrir()`)
