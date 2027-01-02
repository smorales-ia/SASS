# Pruebas en rojo · tarea 153

## Criterio → test
Todos los casos están en `capabase_core/test/operadores.test.ts`, en el bloque «RF-14 · el enlace de alta nunca va al log (tarea 153)».

| Cn | Caso | Hoy | Falla con |
|---|---|---|---|
| C1 | «C1 · sin proveedor de correo el arranque avisa en el log sin el enlace» | rojo | `expected [ Array(1) ] to deeply equal []` (línea «enlace de alta del primer operador … ?t=…» en el log) |
| C2 | «C2 · en producción con Brevo sin sus variables el arranque avisa sin el enlace» | rojo | `expected [ Array(1) ] to deeply equal []` (la misma línea) |
| C3 | «C3 · con proveedor real el arranque no avisa ni escribe el enlace» | verde (guarda) | el código actual ya lo cumple; impide que el aviso nuevo salga con proveedor real |
| C4 | «C4 · en producción la invitación con consola no devuelve el enlace» | rojo | `expected [ 'ok', 'email', 'enlace' ] to deeply equal [ 'ok', 'email' ]` |
| C5 | «C5 · fuera de producción la invitación con consola devuelve el enlace» | verde (guarda) | el código actual ya lo cumple (`development` y `test`) |
| C6 | «C6 · con otro proveedor la invitación nunca devuelve el enlace» | verde (guarda) | el código actual ya lo cumple (`webhook` y `brevo`) |

En C1 y C2 la aserción del aviso («falta configurar» y «correo», exactamente una línea) va después de la del enlace: hoy no se llega a ella.

Cambios en casos que ya existían (spec §3 y §4):
- Se quitó «C6 · sin correo el enlace sale una vez en el log», que exigía lo que RF-14 prohíbe.
- «C30» fija ahora `NODE_ENV=development` y su nombre dice «fuera de producción».

## Comando corrido
Desde `capabase_core/`:
`pnpm exec vitest run test/operadores.test.ts test/operadores-correo-real.test.ts` → 33 pasados · 3 fallidos (C1, C2 y C4, por la aserción; sin errores de import ni de tipos).

`pnpm typecheck` (raíz) → sin errores.

## Criterios sin test
- C7 · `grep -B1 "export interface InvitacionOperador" capabase_core/src/client-types.ts | head -1 | grep -c "NODE_ENV.*production\|production.*NODE_ENV"` debe imprimir `1` y la misma línea contener `consola` · es un comentario. Hoy imprime `0`.
- C8 · `grep -c "el enlace sale una vez en el log" capabase_core/src/plataforma/operadores.ts` debe imprimir `0` · es un comentario. Hoy imprime `1`.
- C9 · el comando vitest de arriba con código 0 y `git diff origin/dev...HEAD --stat -- capabase_core/test/operadores-correo-real.test.ts ':(exclude).fabrica'` sin salida · es una verificación de la suite, no un caso.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/operadores.test.ts`
