# Pruebas en rojo · tarea 94

## Criterio → test
Archivo: `capabase_core/test/lector-local.test.ts`.

| Cn | Caso | Falla con (≤ 3 líneas) |
|---|---|---|
| C1 | «C1 · una celda de signos se salta y vale la siguiente» | `expected ':' to be 'Soltero'` |
| C2 | «C2 · un tramo de signos en una línea se salta» | `expected '·' to be 'Soltero'` |
| C3 | «C3 · el rótulo de resolución no llena un monto» | `expected { value: '795', confidence: 0.6, … } to be null` |
| C4 | «C4 · gana el rótulo más largo en cualquier orden» | `dividendo`: recibe `confidence: 0.55`, espera 0.6 |
| C5 | «C5 · el rótulo extendido hasta los dos puntos no es dato» | `expected 'titular: Ana Ejemplo' to be 'Ana Ejemplo'` |
| C6 | «C6 · un rótulo seguido de otro rótulo deja el campo vacío» | `documento 1: expected { value: 'Nacionalidad: chilena', … } to be null` |
| C7 | «C7 · las lecturas normales siguen igual» | pasa hoy: es la guarda de lo que no debe cambiar |
| C8 | «C8 · el núcleo pasa los campos de la plantilla al lector» | recibe `subsidio: '795'`, `dividendo: '10.02'`, `nombre: 'titular: Ana Ejemplo'` |
| C9 | «C9 · el rótulo de otro campo no rompe el acuerdo entre documentos» | recibe `level: 'medio'`, espera `'alto'` |
| C10 | «C10 · los cruces no comparan el rótulo de otro campo» | `expected [ { field: 'subsidio', … } ] to deeply equal []` |

Además de la letra de cada criterio, y siempre dentro del §3 de la spec:
- C1 barre los siete campos con «:», «·», «*» y «-» en la celda intermedia.
- C2 cubre la línea sin otro tramo (vale la línea siguiente).
- C5 lo repite sin el tercer argumento (R4 rige igual).
- C10 lleva el gemelo de presencia: una diferencia real (400 contra 500) se sigue avisando.

## Comando corrido
En `capabase_core/`: `pnpm exec vitest run test/lector-local.test.ts` → 1 pasado (C7) · 9 fallidos, todos por la
aserción del comportamiento que falta.

`pnpm typecheck` (raíz): `capabase_core`, `capa_estructura_sass` y `capausuario_nicho_generico` sin errores.
`capausuario_nicho_juridico` falla con `TS2307: Cannot find module '@sentry/nextjs'` en 4 archivos que este paso no
tocó: el paquete está en su `package.json` y no en su `node_modules` (instalación atrasada del entorno). Antes del
gate o de C12: `pnpm install --frozen-lockfile`.

La prueba declara `buscar` con el tipo de la firma nueva (tercer parámetro opcional) y le asigna `findField`: compila
antes y después del cambio.

## Criterios sin test
- C11 · `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica' | grep '^+' | grep -ciE 'subsidio|dividendo|resoluci|titular|estado civil|mutuaria'` imprime `0` · mide el texto del diff, no el comportamiento.
- C12 · `pnpm --filter @capabase/core test`, `pnpm --filter capausuario_nicho_juridico test` y `git diff --stat origin/dev...HEAD -- capausuario_nicho_juridico ':(exclude).fabrica'` (sin salida) · son las suites que ya existen; no se crea un caso nuevo (S1).

## Candado (el constructor no puede editarlos)
- capabase_core/test/lector-local.test.ts
