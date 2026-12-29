# Construcción · tarea 84 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/entrada/brevo.ts | M | función local `nombreAdjunto` (línea 58) con R1–R3 y su uso en `leerAviso` (línea 99) sobre `Attachments[].Name`. R1: con algún espacio (`/\s/`) queda igual; R2: `+` → espacio y `decodeURIComponent`; R3: si lanza, el nombre como llegó. Sin dependencias nuevas; `correo-entrada.ts`, `safeFileName` y `joinRel` sin cambios (siguen saneando la ruta). |

`capabase_core/test/correo-entrada.test.ts` no se tocó (candado; el `describe("#84 · nombre del adjunto", …)` es de la etapa 2).

## Criterios → test que lo cubre
Todos en `capabase_core/test/correo-entrada.test.ts` › «#84 · nombre del adjunto», verdes con
`pnpm exec vitest run test/correo-entrada.test.ts` desde `capabase_core/` (33 de 33):
- C1 → «C1 · leerAviso decodifica el nombre codificado»
- C2 → «C2 · Por asociar muestra el nombre decodificado»
- C3 → «C3 · el cotejo usa el nombre decodificado»
- C4 → «C4 · un nombre legible queda igual»
- C5 → «C5 · un + sin %XX es espacio y %2B es +»
- C6 → «C6 · un % que no se decodifica deja el nombre como llegó»
- C7 → «C7 · el correo con un % inválido se procesa»
- C8 → «C8 · %2F decodificado no saca el adjunto de su carpeta»
- C9 → «C9 · el tipo se detecta con el nombre decodificado»
- C10 → «C10 · un tipo no admitido tras decodificar sigue sin adjunto»
- C11 → `pnpm --filter @capabase/core test`: código 0, 123 archivos y 1472 casos pasados, sin `FAIL` (incluye C1–C21 previos y «C21 · sin términos del rubro en lo común»).
- `pnpm typecheck` en `capabase_core/`: sin errores.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/84/01-spec.md`: código 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
