# Pruebas en rojo · tarea 166

## Criterio → test
Rutas relativas a `capabase_core/`. Los casos de cada archivo fallan juntos al cargar, porque el ayudante
`test/ayudantes/colecciones.ts` aún no existe (la spec §4 lo crea).

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | test/ayudantes/colecciones.test.ts | «C1 · descubre literales, constantes y exportadas sin lista a mano» | `Cannot find module './colecciones'` |
| C2 | test/ayudantes/colecciones.test.ts | «C2 · una colección nueva queda vigilada sola» | igual |
| C3 | test/ayudantes/colecciones.test.ts | «C3 · una apertura sin nombre legible falla con ruta, línea y argumento» | igual |
| C4 | test/ayudantes/colecciones.test.ts | «C4 · el código de hoy: las trece colecciones y ninguna sin resolver» | igual |
| C5 | test/aislamiento.test.ts | «C10 · ninguna colección por empresa se abre fuera de datos» | `Cannot find module './ayudantes/colecciones'` |
| C6 | test/ayudantes/colecciones.test.ts | «C6 · los comentarios no cuentan y la línea es la real» | `Cannot find module './colecciones'` |
| C7 | test/ayudantes/colecciones.test.ts | «C7 · una exclusión se declara con su razón» | igual |
| C8 | los dos archivos | toda la corrida; incluye «C9 · la lista blanca detecta store.collection fuera de datos» (10 casos, mismos resultados esperados) | los dos archivos fallan al cargar |

## Comando corrido
Desde `capabase_core/`: `pnpm exec vitest run test/aislamiento.test.ts test/ayudantes/colecciones.test.ts` →
2 archivos fallidos · 0 casos ejecutados. La única causa es el módulo que falta.

`pnpm typecheck` (en `capabase_core/`) → falla: dos `TS2307` por el módulo que falta y, en cascada, `TS7006`/`TS7031`
en `colecciones.test.ts`. Con las firmas de la spec §4 en una declaración temporal fuera del repo, `tsc` sobre los dos
archivos de test sale con 0.

**Límite de esta verificación:** las aserciones no se han ejecutado contra ninguna implementación.

## Para el constructor
- Solo crea `capabase_core/test/ayudantes/colecciones.ts`, con los nombres y firmas de la spec §4.
- C4 suma un barrido: toda línea de `src/` que escribe `paraEmpresa(x).collection` (fuera de comentarios) aparece en
  `donde`. Detecta un quitador de comentarios que se trague código (los `.ts` tienen literales y expresiones regulares
  con comillas).
- C10 exige además `sinResolver` y `sinRazon` vacíos.

## Criterios sin test
- C2 (parte del grep) · `grep -rn "POR_EMPRESA" capabase_core/test` sin salida · es una comprobación del árbol; la corre
  el auditor. Hoy ya no imprime nada.
- C8 (parte del diff) · `git diff origin/dev...HEAD -- capabase_core/test/aislamiento.test.ts ':(exclude).fabrica'` ·
  la lee el auditor. El diff solo toca imports, `POR_EMPRESA`, la función local y las pruebas C9 y C10.

## Candado (el constructor no puede editarlos)
- capabase_core/test/ayudantes/colecciones.test.ts
- capabase_core/test/aislamiento.test.ts
