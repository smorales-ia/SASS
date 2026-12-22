# Pruebas en rojo · tarea 63 · bloque 5/6 (RF-14 · alta de operador, RF-35 · nicho nuevo)

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| RF-14 · C1 | capabase_core/test/operadores-correo-real.test.ts | «C1 · con Brevo el enlace del arranque va en el correo y no en el log» | verde de partida (spec §6 S1; `operadores.ts:154`) |
| RF-14 · C2 | capabase_core/test/operadores-correo-real.test.ts | «C2 · con webhook el enlace del arranque va en el correo y no en el log» | verde de partida (`operadores.ts:154`) |
| RF-14 · C3 | capabase_core/test/operadores-correo-real.test.ts | «C3 · con Brevo la invitación no devuelve ni registra el enlace» | verde de partida (`operadores.ts:310`) |
| RF-14 · C4 | capabase_core/test/operadores-correo-real.test.ts | «C4 · con Brevo caído la invitación responde 502 sin el enlace en el log» | verde de partida (`operadores.ts:174`) |
| RF-14 · C5 | capabase_core/test/operadores-correo-real.test.ts | «C5 · con Brevo sin red el arranque sigue y el log no trae el enlace» | verde de partida (`operadores.ts:174`) |
| RF-35 · C1 | scripts/nuevo-nicho.test.mjs | «C1 · el nicho nuevo no copia los .env del genérico» | **rojo**: `deepEqual` recibe `['.env', '.env.example', '.env.nuevo-nicho-prueba', 'lib/.env.nuevo-nicho-prueba']` en vez de `[]` |
| RF-35 · C2 | scripts/nuevo-nicho.test.mjs | «C2 · la prueba no deja rastro ni toca un .env real» | verde de partida (la limpieza es de la propia prueba) |

## Comandos corridos
- `node --test scripts/nuevo-nicho.test.mjs` → 2 pasados (C17, C2) · 1 fallido (C1, por la aserción).
- `cd capabase_core && pnpm exec vitest run test/operadores-correo-real.test.ts` → 5 pasados · 0 fallidos.
- `pnpm typecheck` (raíz) → `Done` en los cuatro paquetes, sin errores.
- `git status --porcelain --untracked-files=all` después de las corridas → solo los dos archivos de test.

## Criterios sin test
- RF-35 · C3 · `node --test scripts/nuevo-nicho.test.mjs` (`# pass 3`, `# fail 0`) y `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje` sin salida. Es la corrida de la prueba, no un caso. El gate no la corre.
- RF-35 · C4 · `grep -n "\.env" scripts/nuevo-nicho.mjs` (al menos 2 líneas; hoy 0, falta el constructor) y `grep -nE "(readFileSync|readFile|createReadStream|openSync|loadEnvFile)[^;]*\.env" scripts/nuevo-nicho.mjs scripts/nuevo-nicho.test.mjs` sin salida (la parte del test ya da sin salida). Es un comando sobre el código.

## Notas para el constructor y el aprobador
- RF-14: no hay rojo y no corresponde tocar `operadores.ts` (spec §4: solo si C1–C5 quedaban en rojo).
- RF-35: el cambio va solo en `scripts/nuevo-nicho.mjs` (filtro de `cpSync` y cabecera).
- Spec RF-35 · C3 dice que un resto `.env.nuevo-nicho-prueba` aparecería en `git status`: no es así, `capausuario_nicho_generico/.gitignore` ignora `.env*` salvo `.env.example`. Los restos los cubre C2 con `existsSync`.

## Candado (el constructor no puede editarlos)
- capabase_core/test/operadores-correo-real.test.ts
- scripts/nuevo-nicho.test.mjs
