# Pruebas · tarea 152 · vuelta 2

## Criterio → test
Archivo: `capabase_core/test/cotejo-tope.test.ts`.

| Cn | Caso | En rojo (vuelta 1, antes de construir) | Vuelta 2 |
|---|---|---|---|
| C1 | «C1 · por omisión la IA coteja 10 partes y el lector local el resto» | `to have a length of 10 but got 12` | pasa |
| C2 | «C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS» | llamadas 12 en vez de 3, 4 o 10; `localReader` `undefined` | pasa |
| C3 | «C3 · lo hallado por la IA no pasa al lector local» | `to have a length of 10 but got 12` | pasa |
| C4 | «C4 · lo que el lector local tampoco halla queda para revisar» | `to have a length of 10 but got 12` | pasa |
| C5 | «C5 · dentro del tope el cotejo queda como hoy y sin marca» | pasaba (resguardo de regresión) | pasa |
| C6 | «C6 · una falla de la IA sigue como hoy y sin marca de tamaño» | pasaba (resguardo) | pasa |
| C7 | «C7 · sin clave, el lector local como hoy» | pasaba (resguardo) | pasa |
| C8 | «C8 · la lectura de un documento que no cabe cae al lector local con su aviso» | pasaba (spec S5: ya ocurre) | pasa |

## Vuelta 2 · pendiente del aprobador atendido
- `D12_CON_RUT` pegaba el RUT a una letra (`padEnd(99, "y")`) y la regla de RF-68 no lo daba por completo. Ahora
  rellena con espacios (`padEnd(99, " ")`). Las aserciones de C3 no cambian y el largo sigue en 720.000 (el propio
  caso lo afirma). El error era del documento de la prueba, no del código.

## Comando corrido
Desde `capabase_core/`: `pnpm exec vitest run test/cotejo-tope.test.ts` → 8 pasados · 0 fallidos.

`pnpm typecheck` en `capabase_core/` → sin errores.

No corrí la suite completa ni los tests de los nichos: en la vuelta 1 `pnpm -r` se detuvo antes de ellos, los mide
el gate.

## Criterios sin test
- C9 · `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` (debe traer `10`, `60.000` y «costo» en una línea) ·
  es documentación.

## Candado (el constructor no puede editarlos)
- capabase_core/test/cotejo-tope.test.ts
