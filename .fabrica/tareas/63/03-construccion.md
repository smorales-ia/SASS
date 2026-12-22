# Construcción · tarea 63 · bloque 5/6 (RF-14, RF-35) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| scripts/nuevo-nicho.mjs | M | RF-35: el filtro de `cpSync` suma `!path.basename(p).startsWith(".env")` al `skip` de siempre, así ningún `.env*` (`.env.example` incluido, en la raíz o en una subcarpeta) pasa al nicho nuevo; el genérico no se lee ni se toca. La cabecera (líneas 7-9) lo dice. El resto del filtro, el ajuste de `package.json`, la cookie de `middleware.ts` y el esqueleto de `lib/pack.ts` siguen igual |

`capabase_core/src/plataforma/operadores.ts` no se tocó: RF-14 · C1–C5 nacen en verde (spec §4 «solo si quedan en rojo»; `02-pruebas.md`). `capabase_core/test/operadores-correo-real.test.ts` y `scripts/nuevo-nicho.test.mjs` los dejó el probador-rojo; no los toqué (candado).

## Criterios → test que lo cubre
- RF-14 · C1 → `capabase_core/test/operadores-correo-real.test.ts` › «C1 · con Brevo el enlace del arranque va en el correo y no en el log»
- RF-14 · C2 → ídem › «C2 · con webhook el enlace del arranque va en el correo y no en el log»
- RF-14 · C3 → ídem › «C3 · con Brevo la invitación no devuelve ni registra el enlace»
- RF-14 · C4 → ídem › «C4 · con Brevo caído la invitación responde 502 sin el enlace en el log»
- RF-14 · C5 → ídem › «C5 · con Brevo sin red el arranque sigue y el log no trae el enlace»
  - `cd capabase_core && pnpm exec vitest run test/operadores-correo-real.test.ts` → 1 archivo, 5 pruebas pasadas.
- RF-35 · C1 → `scripts/nuevo-nicho.test.mjs` › «C1 · el nicho nuevo no copia los .env del genérico» (era el único rojo; ahora verde)
- RF-35 · C2 → `scripts/nuevo-nicho.test.mjs` › «C2 · la prueba no deja rastro ni toca un .env real»
- RF-35 · C3 → `node --test scripts/nuevo-nicho.test.mjs` → `# pass 3`, `# fail 0`, salida 0; después
  `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje` sin salida.
- RF-35 · C4 → `grep -n "\.env" scripts/nuevo-nicho.mjs` da 3 líneas (8, cabecera; 35, comentario del filtro; 38, el filtro de `cpSync`);
  `grep -nE "(readFileSync|readFile|createReadStream|openSync|loadEnvFile)[^;]*\.env" scripts/nuevo-nicho.mjs scripts/nuevo-nicho.test.mjs` sin salida (exit 1).
- Además: `pnpm typecheck` de la raíz en verde; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/63/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Notas (FA-128, fuera de alcance, no aplicadas)
- Como anota `02-pruebas.md`, `capausuario_nicho_generico/.gitignore` ignora `.env*` salvo `.env.example`, así que el `git status` de RF-35 · C3 solo delataría un resto `.env.example`; los demás restos los cubre C2 con `existsSync`. No cambia nada del código.
- El gate sigue sin correr `scripts/nuevo-nicho.test.mjs` (spec RF-35 §8): sumarlo toca `package.json` (alto) y lo decide el responsable.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
