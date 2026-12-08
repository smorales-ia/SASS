# Pruebas en rojo · tarea 22 · bloque 4/6 · RF-28 tareas programadas

Estado: LISTO (rojo por la razón correcta)

## Cn → test → falla con
Archivo de los casos: `capabase_core/test/tareas.test.ts` (salvo C13 en su segunda parte y los Cn con comando).

| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · las 8 tareas de RF-28 en orden» | `Cannot find module '.../src/tareas/tareas'` (el módulo lo crea la spec) |
| C2 | «C2 · el candado usa el día y la hora de Santiago» | `Cannot find module '.../src/tareas/tareas'` |
| C3 | «C3 · la primera corrida corre todo y deja el candado» | `Cannot find module '.../src/tareas/tareas'` |
| C4 | «C4 · una vez por día y por hora» | `Cannot find module '.../src/tareas/tareas'` |
| C5 | «C5 · dos llamadas a la vez corren cada tarea una vez» | `Cannot find module '.../src/tareas/tareas'` |
| C6 | «C6 · una tarea con error no frena a las demás y se reintenta» | `Cannot find module '.../src/tareas/tareas'` |
| C7 | «C7 · solo las diarias» | `Cannot find module '.../src/tareas/tareas'` |
| C8 | «C8 · un candado sin fin se respeta hasta el día siguiente» | `Cannot find module '.../src/tareas/tareas'` |
| C9 | «C9 · sin el secreto la ruta no existe» | `valor undefined: expected 401 to be 404` (hoy `plataforma/tareas` cae en la sesión de operador); lleva gemelo de presencia (con la variable, 200) |
| C10 | «C10 · sin el Bearer del secreto, 401 No autorizado sin efectos» | `expected { error: 'Tu sesión terminó…' } to deeply equal { error: 'No autorizado' }`; gemelo de presencia: Bearer correcto, 200 |
| C11 | «C11 · el Bearer correcto corre lo pendiente y responde el resumen» | `expected 401 to be 200` |
| C12 | «C12 · la ruta de tareas queda fuera de la lista de IP» | `expected 404 to be 200` (hoy `exigirIp` la oculta) |
| C13 | «C13 · la ruta está en RUTAS con su marca» | `expected [] to have a length of 1 but got +0` |
| C13 (cuentas) | `integracion-consola.test.ts` › «C12 · la consola rechaza la sesión de una empresa» (cuentas nuevas: 28 rutas, 6 sin sesión, 22 con sesión) | `expected [...] to have a length of 28 but got 27` |
| C17 | «C17 · al arrancar corren las diarias pendientes una vez» | `expected [] to deeply equal [ 'bienvenida:2026-11-20', …(6) ]` |
| C18 | «C18 · una tarea que falla al arrancar no impide que el motor quede listo» | `expected [] to deeply equal [ 'bienvenida:2026-11-20', …(5) ]` |
| C19 | «C19 · la prueba vencida queda suspendida (fin_prueba)» | `el motor expone 'tareas': expected undefined to be defined` |
| C20 | «C20 · cerrarPruebas es el cierre único y no repite» | `Cannot find module '.../src/tareas/prueba'` |
| C21 | «C21 · avisos de cuota al 80 % y al 100 %, una vez por mes» | `el motor expone 'tareas': expected undefined to be defined` |
| C22 | «C22 · cuota avisa solo el umbral más alto y el mes de Santiago» | ídem |
| C23 | «C23 · limpieza de tokens, sesiones e intentos» | ídem |
| C24 | «C24 · la tarea horaria reintenta los correos» | ídem |
| C25 | «C25 · la purga de retención corre como tarea» | ídem |
| C26 | «C26 · cobros y morosidad corren las funciones de RF-23» | ídem |
| C27 | «C27 · el motor corre las 8 tareas con sus cuerpos reales» | ídem |

Los Cn que fallan por módulo o propiedad inexistente fallan así porque la spec crea esos módulos (`tareas/tareas.ts`,
`tareas/prueba.ts`, `Capabase.tareas`); los demás fallan con la aserción del comportamiento que falta.

## Comando y resumen
```
test -d node_modules || pnpm install --frozen-lockfile
pnpm --filter @capabase/core exec vitest run test/tareas.test.ts test/integracion-consola.test.ts
```
Resultado: Test Files 2 failed · Tests 25 failed | 6 passed (31). Los 6 que pasan son los demás casos de
`integracion-consola.test.ts`. `pnpm --filter @capabase/core typecheck`: sin errores.

## Cn sin test de vitest (con su comando)
Salida de los comandos hoy (todos en rojo):
- **C14** · `grep -c "timingSafeEqual" capabase_core/src/tareas/tareas.ts` → hoy: `No such file` (debe dar 1 o más). Motivo: la diferencia de tiempo no se mide con vitest.
- **C15** · `grep -rn '"No autorizado"' capabase_core/src` → hoy 0 líneas (debe dar 1, en `tareas/tareas.ts`).
- **C16** · `grep -n "plataforma/tareas" capabase_core/src/plataforma/operadores.ts` → hoy 0 líneas (debe dar 1 o más, en el comentario de cabecera).
- **C28** · `grep -nE '^\| (Sesiones|Enlaces de un solo uso|Intentos fallidos de ingreso) \|.*limpieza' capabase_core/docs/PRIVACIDAD.md` → hoy 0 (debe dar 3) y `grep -n 'tarea diaria \`purga\`' capabase_core/docs/PRIVACIDAD.md` → hoy 0 (debe dar 1). Es un documento.

## Forma que fija la prueba (para el constructor)
La spec no dice estas firmas; el test las fija y están en la cabecera de `tareas.test.ts`:
- `new Tareas({ store, cuerpos })` con `cuerpos: Record<nombre, (ahora: Date) => Promise<unknown>>` (el cuerpo recibe `ahora` como primer argumento; lo que devuelve va como `detalle`); `correr(ahora?, { solo?: "diarias" })` devuelve `{ tareas: [{ tarea, frecuencia, estado, detalle? }] }`.
- `claveCandado(tarea, frecuencia, ahora: Date)`; `cerrarPruebas({ store, suscripciones }, ahora)` → `{ suspendidas }`.
- `app.tareas` (propiedad pública de `Capabase`) llama a `app.avisos.reintentar` en el momento de correr (C24 lo espía después de crear el motor).
- Las pruebas de cuerpos crean el motor con el reloj en `2026-10-01T12:00:00Z` y `CAPABASE_DIAS_PRUEBA=400`, para que la corrida del arranque no choque con los `ahora` de noviembre y las cuentas de prueba no venzan.

## Candado
Archivos de test creados o tocados (el constructor no los edita):
- `capabase_core/test/tareas.test.ts` (creado)
- `capabase_core/test/integracion-consola.test.ts` (tocado: solo las cuentas de «C12 · la consola rechaza la sesión de una empresa»)
