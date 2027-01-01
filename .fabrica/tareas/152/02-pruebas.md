# Pruebas en rojo · tarea 152

## Criterio → test
Archivo: `capabase_core/test/cotejo-tope.test.ts`.

| Cn | Caso | Hoy |
|---|---|---|
| C1 | «C1 · por omisión la IA coteja 10 partes y el lector local el resto» | falla: `to have a length of 10 but got 12` |
| C2 | «C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS» | falla: llamadas 12 en vez de 3, 4 o 10; `localReader` `undefined` en vez de `"size"` |
| C3 | «C3 · lo hallado por la IA no pasa al lector local» | falla: `to have a length of 10 but got 12` |
| C4 | «C4 · lo que el lector local tampoco halla queda para revisar» | falla: `to have a length of 10 but got 12` |
| C5 | «C5 · dentro del tope el cotejo queda como hoy y sin marca» | pasa (resguardo de regresión) |
| C6 | «C6 · una falla de la IA sigue como hoy y sin marca de tamaño» | pasa (resguardo) |
| C7 | «C7 · sin clave, el lector local como hoy» | pasa (resguardo) |
| C8 | «C8 · la lectura de un documento que no cabe cae al lector local con su aviso» | pasa (spec S5: ya ocurre; la prueba lo fija) |

## Comando corrido
Desde `capabase_core/`: `pnpm exec vitest run test/cotejo-tope.test.ts` → 4 pasados · 4 fallidos (C1 a C4, por la
aserción del comportamiento que falta, no por imports ni el mock).

`pnpm typecheck` en `capabase_core/` → sin errores (salida 0). `localReader` se afirma con `toHaveProperty` para que el
test compile antes y después de agregar la propiedad al tipo.

## Criterios sin test
- C9 · `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` (debe traer `10`, `60.000` y «costo» en una línea) ·
  es documentación. Hoy no imprime nada.

## Candado (el constructor no puede editarlos)
- capabase_core/test/cotejo-tope.test.ts
