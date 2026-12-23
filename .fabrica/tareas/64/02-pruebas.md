# Pruebas en rojo · tarea 64 · bloque 6/7 «errores y respaldo» (RF-48, RF-49)

Vuelta 0. Ninguna spec pide `*.check.mjs`. Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`).

## Pendientes para el constructor (leer antes de construir)

1. **Contratos que fijan las pruebas** (lo que la spec no nombra):
   - `tareas/respaldo.ts` exporta `restaurar({ store, storage }, "respaldo-AAAA-MM-DD.json.gz")` (recibe solo el nombre,
     sin `respaldos/`) y resuelve `{ colecciones, registros }`.
   - `tareas/restaurar-respaldo.ts` exporta `main(argv, env)`: devuelve o resuelve el código de salida, escribe con
     `console` o `process.stdout`/`stderr` y **no corre al importarse**. El texto de C14 va a la salida de error.
   - El estado del respaldo se mide por `app.consola.resumen(ahora).respaldo`: `atrasado` se calcula con ese `ahora`.
   - `lib/errores.ts` y `lib/errores-cliente.ts` leen el entorno al llamar o al importar (las pruebas reimportan).
     `lib/capabase.ts` importa `reportarError` desde `./errores`; `app/global-error.tsx` importa `./globals.css`.
   - `rutas/error-global.tsx`: `export default ErrorGlobal`.
   - `instrumentation*.ts` importan por ruta relativa (`./lib/…`): el nicho no tiene `vitest.config` con el alias `@/`.
2. **Test fuera de §4:** `capabase_core/test/integracion-bienvenida.test.ts:247` contaba 8 tareas; ahora cuenta las de la
   primera corrida (RO-99). `alcance.mjs verificar` (CE1) lo va a ver fuera de la tabla: es un cambio del probador, se
   anota en el PR.
3. `@sentry/nextjs` se simula en `errores.test.ts`: hay que instalarlo (única dependencia nueva).
4. Los módulos que la spec crea se cargan dentro de cada caso por ruta calculada: el archivo carga hoy y el typecheck
   no se pone rojo por ellos.

## RF-48 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1, C3 a C6 | `capabase_core/test/registro-errores.test.ts` · un caso `Cn · …` cada uno | `nuevo.filtrarEvento / rutaComoPatron / origenSentry / opcionesSentry is not a function` |
| C2 | idem | `expected undefined to deeply equal [ 'event_id', 'timestamp', … ]` |
| C7 | idem | `'TypeError: nuevo.avisarError is not a…' was thrown` |
| C8 a C12 | idem | `expected "vi.fn()" to be called 1 times, but got 0 times` |
| C13 | idem | `expected "vi.fn()" to be called with arguments: [ Anything, { origen: 'tarea', … } ]` |
| C14 | idem | `expected [ '\'self\'' ] to deeply equal [ '\'self\'', …(1) ]` |
| C15, C16, C17 | `capausuario_nicho_juridico/errores.test.ts` | `Cannot find module …/lib/errores`, `…/instrumentation`, `…/instrumentation-client` (los crea la spec) |
| C18 | idem | `expected undefined to deeply equal { …(3) }` (`nextConfig.env`) |
| C19 | `capa_estructura_sass/src/rutas/error-global.test.tsx` | `Cannot find module '/src/rutas/error-global'` (lo crea la spec) |

## RF-49 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 | `capabase_core/test/respaldo.test.ts` · C1 | `expected [] to deeply equal [ { nombre: 'respaldo', … } ]` |
| C2 a C8 | idem · un caso `Cn · …` cada uno | `la tarea respaldo está en el resumen: expected undefined to be defined` |
| C11 | idem | `expected undefined to be true` (`resumen().respaldo`) |
| C12 | idem | `Cannot find module '/src/tareas/respaldo'` (lo crea la spec) |
| C9 | `avisos-catalogo.test.ts` · RF-49 · C9 | `expected undefined to deeply equal { destinatarios: 'operadores', … }` |
| C10 | `consola.test.ts` · RF-49 · C10 | `expected undefined to be 'respaldo-2026-12-11.json.gz'` |
| C13, C14, C15 | `restaurar-respaldo.test.ts` | `Cannot find module '/src/tareas/restaurar-respaldo'` (lo crea la spec) |
| C16 | `store-colecciones.test.ts` | `s.colecciones is not a function` |
| C17, C18 | `capa_estructura_sass/src/plataforma/consola.test.tsx` | `Último respaldo: expected … to contain 'Último respaldo'` |

**Pruebas viejas ajustadas (RO-99), rojas hasta construir:** `tareas.test.ts`, `tareas-hora.test.ts`,
`avisos-catalogo.test.ts`, `avisos-textos.test.ts`, `avisos-preferencias.test.ts`. Verdes hoy y después:
`planes.test.ts`, `integracion-bienvenida.test.ts` y los casos viejos de `consola.test.ts`.

## Comandos y resumen

- `capabase_core`: `pnpm exec vitest run test/registro-errores.test.ts test/respaldo.test.ts
  test/restaurar-respaldo.test.ts test/store-colecciones.test.ts test/tareas.test.ts test/tareas-hora.test.ts
  test/planes.test.ts test/consola.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts
  test/avisos-preferencias.test.ts test/integracion-bienvenida.test.ts` → **56 fallidos, 75 pasados** (131).
- `capausuario_nicho_juridico`: `pnpm exec vitest run errores.test.ts` → **4 fallidos, 0 pasados**.
- `capa_estructura_sass`: `pnpm exec vitest run src/rutas/error-global.test.tsx src/plataforma/consola.test.tsx` →
  **3 fallidos, 3 pasados**.
- `pnpm typecheck` (raíz): sin errores en los 4 paquetes.

## Sin test

| Cn | Motivo · cómo se verifica |
|---|---|
| RF-48 · C20 | diff de dependencias: `git diff origin/dev...HEAD -U0 -- 'package.json' '*/package.json' ':(exclude).fabrica'` → una sola línea `+`, la de `@sentry/nextjs` |
| RF-48 · C21 | documento: `Grep "SENTRY_DSN" docs/brain/despliegue.md` → una fila de «Variables por servicio» |
| RF-48 · C22 | pasos `typecheck` y `build` del gate |
| RF-48 · C23 | `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/estructura test`, `pnpm --filter capausuario_nicho_juridico test` |
| RF-48 · C24 | `git diff --name-only origin/dev...HEAD -- 'factory.config.json' ':(exclude).fabrica'` → vacía |
| RF-49 · C18 (375 px) | el desborde lo miran el revisor-ui y las fotos del PR; los textos sí tienen test |

## Candado (el constructor no los edita)

- `capabase_core/test/registro-errores.test.ts` (nuevo)
- `capabase_core/test/respaldo.test.ts` (nuevo)
- `capabase_core/test/restaurar-respaldo.test.ts` (nuevo)
- `capabase_core/test/store-colecciones.test.ts` (nuevo)
- `capabase_core/test/tareas.test.ts`
- `capabase_core/test/tareas-hora.test.ts`
- `capabase_core/test/planes.test.ts`
- `capabase_core/test/consola.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/integracion-bienvenida.test.ts`
- `capa_estructura_sass/src/rutas/error-global.test.tsx` (nuevo)
- `capa_estructura_sass/src/plataforma/consola.test.tsx`
- `capausuario_nicho_juridico/errores.test.ts` (nuevo)
- `capabase_core/test/integracion-cuentas.test.ts` (vuelta 2)

## Vuelta 2 · pendientes [probador-rojo] de la aprobación de la vuelta 1

### Pendiente para el constructor (no es un test)
`capabase_core/src/api/rutas.ts:65` — RF-49 · C5 pide que el texto de `rutas.ts` no contenga «respald», y el comentario
de RF-51 (bloque 3) dice «códigos de respaldo nuevos». Reescribir solo ese comentario (p. ej. «códigos de recuperación
nuevos»). Antes lo tapaba el 401: la prueba se detenía antes de llegar a esa aserción.

| Cn | Archivo · caso | Cambio | Estado |
|---|---|---|---|
| RF-49 · C5 | `capabase_core/test/respaldo.test.ts` · C5 | la sesión y el trabajo se crean después de correr | rojo: `expected '…' not to contain 'respald'` (línea 226); las aserciones anteriores (400, `files` vacío) pasan |
| INT-1 · C7 | `capabase_core/test/integracion-cuentas.test.ts` | `toHaveLength(22)` y `(16)` pasan a piso (`toBeGreaterThanOrEqual`): un evento nuevo no rompe (RO-99) y quitar uno sí | verde |

- En `capabase_core`: `pnpm exec vitest run test/respaldo.test.ts test/integracion-cuentas.test.ts` → **1 fallido, 23 pasados** (24).
- `pnpm typecheck` (raíz): sin errores en los 4 paquetes.
- `grep -nE 'toHaveLength\((22|16)\)' capabase_core/test/integracion-cuentas.test.ts` → sin salida.
- Para el director: sumar `capabase_core/test/integracion-cuentas.test.ts` a §4 de `01-spec-RF-49.md`.
