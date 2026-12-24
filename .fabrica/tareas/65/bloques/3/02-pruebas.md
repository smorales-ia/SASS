# Pruebas en rojo · tarea 65 · bloque 3/9 (RF-63)

## Criterio → test

`N` = `capabase_core/test/insumos.test.ts` · `J` = `capausuario_nicho_juridico/lib/insumos.test.ts` ·
`AI` = `capabase_core/test/aislamiento.test.ts` · `SL` = `capabase_core/test/solo-lectura.test.ts` ·
`AS` = `capabase_core/test/archivos-servidos.test.ts` · `IA` = `capabase_core/test/integracion-acceso-venta.test.ts`.

| Cn | Archivo | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | N | «C1 · un PDF con clave de apertura se rechaza al subir con su motivo» | `expected [] to deeply equal [ { name: 'resolucion.pdf', … } ]` |
| C2 | N | «C2 · un Word cifrado se rechaza con el motivo de la clave» | `expected [] to deeply equal [ { name: 'contrato.docx', … } ]` |
| C3 | N | «C3 · un PDF, Word o Excel dañado se rechaza con su motivo» | `falso.pdf: expected [] to deeply equal [ { name: 'falso.pdf', … } ]` |
| C4 | N | «C4 · en un lote solo se rechaza lo dañado o con clave» | `expected [] to deeply equal [ { name: 'resolucion.pdf', … } ]` |
| C5 | N | «C5 · el editor corrige el tipo de un archivo» | `expected 404 to be 200` (no existe la ruta) |
| C6 | N | «C6 · tipo inexistente, lector, archivo inexistente y proceso en curso no cambian nada» | `tipo inexistente: expected 404 to be 400` |
| C7 | N | «C7 · la lectura y la IA no pisan un tipo corregido» | `expected 404 to be 200` |
| C8 | N | «C8 · la lectura guarda qué páginas del PDF no se pudieron leer» | `expected undefined to deeply equal [ 2 ]` |
| C9 | N | «C9 · lo guardado antes abre sin migración» | pasa hoy: guarda de regresión |
| C10 | N | «C10 · el SDK corrige el tipo con PATCH» | `api.setFileType: expected 'undefined' to be 'function'` |
| C11 | AI | «C1 · RUTAS contiene…» y «C4 · una ruta con sesión sin caso…» (FileStore y Postgres) | `PATCH jobs/:id/files/:archivo: expected undefined to be true` |
| C11 | SL | «C1 · C8 · cuenta suspendida: toda mutación…» (27 rutas) | `expected [ …(26) ] to deeply equal [ …(27) ]` |
| C12 | AS, IA | RF-45 «C5», «C6», «C7» y INT-1 «C17» | pasan hoy y deben seguir pasando |
| C13 | J | «C13 · la mutuaria define los insumos exigidos; por omisión, la ODE» | `Cannot find module '/lib/insumos'` (lo crea la spec) |
| C14 | J | «C14 · recibidos y faltantes de la operación» | idem |
| C15 | J | «C15 · el correo para pedir lo que falta» | idem |
| C16 | J | «C16 · el texto de las páginas sin leer» | idem |
| C17 | J | «C17 · con páginas sin leer no pasa sola a la revisión» | idem |
| C18 | J | «C18 · el campo guarda los ids separados por coma» | idem |
| C19 | J | «C19 · Mutuarias trae el campo de insumos exigidos» | la lista de claves no trae `insumosExigidos` |

## Comandos corridos
- `capabase_core`: `pnpm exec vitest run test/insumos.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts test/archivos-servidos.test.ts test/integracion-acceso-venta.test.ts`
  → 50 pasados · 14 fallidos (64).
- `capausuario_nicho_juridico`: `pnpm exec vitest run lib/insumos.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts`
  → 3 pasados · 7 fallidos (10).
- `pnpm typecheck` en `capabase_core` y en el nicho jurídico: sin errores.

## Criterios sin test
No son testeables con vitest en este repo (pantallas sin pruebas de componentes, texto de un documento o diff); valen
los comandos de la spec:
- C20, C21, C22, C23, C24 · los `rg` de cada criterio sobre las dos pantallas.
- C25 · `git diff origin/dev...HEAD -- <las dos pantallas>` sin anchos fijos ni colores fuera del tema.
- C26 · `rg -n -g '!.fabrica' 'PATCH jobs/:id/files/:fileId.*setFileType.*editor.*Job' capabase_core/docs/CONTRATO-UI.md`.
- C27 · `pnpm --filter capausuario_nicho_juridico test flujo-escritura informe-final` (pruebas que ya existen; hoy pasan).

## Para el constructor (contrato que fijan las pruebas de `lib/insumos.ts`)
- `insumosExigidos(valor: string | undefined, tipos: DocumentTypeDef[]): string[]`
- `estadoInsumos(archivos, tipos, exigidos: string[]): { recibidos: DocumentTypeDef[]; faltantes: DocumentTypeDef[]; resumen: string }`
- `correoInsumosFaltantes(operacion: string, faltantes: DocumentTypeDef[]): { asunto; cuerpo; mailto }`
- `textoPaginasSinLeer(paginas: number[])`, `pasarSolaALaRevision(archivos)`, `escribirInsumosExigidos(ids: string[])`,
  `leerInsumosExigidos(valor: string | undefined)`, `CAMPO_INSUMOS_EXIGIDOS`.
- La spec no fija la forma de `recibidos`/`faltantes`: se eligió `DocumentTypeDef[]` para pasar `faltantes` directo al correo.
- `lib/insumos.ts` importa con rutas relativas (vitest del nicho no resuelve `@/`).
- C11: la ruta nueva responde 404 a otra empresa aunque el tipo pedido no exista en su pack (buscar el trabajo antes).

## Candado
- `capabase_core/test/insumos.test.ts` (nuevo)
- `capausuario_nicho_juridico/lib/insumos.test.ts` (nuevo)
- `capabase_core/test/aislamiento.test.ts` (modificado)
- `capabase_core/test/solo-lectura.test.ts` (modificado)
- `capabase_core/test/archivos-servidos.test.ts` (modificado)
- `capabase_core/test/integracion-acceso-venta.test.ts` (modificado)
