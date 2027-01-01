# Pruebas · tarea 48 · vuelta 0

Archivo: `capabase_core/test/dia-santiago-unico.test.ts` (nuevo). Sin mocks: solo lee `capabase_core/src` con
`readFileSync`; sin red ni escrituras.

## Rojo
La spec (§6) deja el buscador dentro del archivo de prueba y el traslado ya está hecho (#63): con el archivo completo no
queda ningún caso en rojo. El rojo se midió antes, con el mismo archivo y `buscarCopias` devolviendo siempre `[]`.

| Cn | Archivo de test | Nombre del caso | Falla con (buscador vacío) |
|---|---|---|---|
| C1 | `capabase_core/test/dia-santiago-unico.test.ts` | C1 · el día de Santiago vive solo en util/chile.ts | No falla: hoy no hay copia (spec §6) |
| C2 | ídem | C2 · encuentra otra definición de diaEnSantiago | `expected [] to deeply equal [ 'avisos/alias.ts', 'cobro/copia.ts' ]` |
| C3 | ídem | C3 · encuentra un formateador de zona horaria con otro nombre | `expected [] to deeply equal [ 'plataforma/dia.ts', …(1) ]` |
| C4 | ídem | C4 · no cuenta comentarios ni util/chile.ts | `expected [] to deeply equal [ 'a/url.ts', 'b/tipo.ts', …(2) ]` (gemelo de presencia) |

## Comandos y resumen
- Rojo: `cd capabase_core && pnpm exec vitest run dia-santiago-unico` → 3 fallidos, 1 pasado.
- Con el buscador escrito: `pnpm --filter @capabase/core test -- dia-santiago-unico` → código 0; 1 archivo, 4 pasados, 0 fallidos.
- `pnpm typecheck` → código 0 (los 4 paquetes).
- Comprobación puntual del limpiador de comentarios sobre los 113 `.ts` de `capabase_core/src`: 0 restos de comentario
  y 0 declaraciones de nivel superior perdidas.

## Cn sin test
- C5 no lleva caso propio: es el comando del paso `test` del gate sobre el archivo (medido arriba: código 0, 4 pasados).

## Para el constructor
No hay código de la app que escribir: C1 no encontró ninguna copia.

## Notas
- C4 agrega, además de lo que pide la spec, un gemelo de presencia: `//` o `/*` dentro de una cadena, plantilla o
  expresión regular no esconde el código que sigue.

## Candado
- `capabase_core/test/dia-santiago-unico.test.ts`
