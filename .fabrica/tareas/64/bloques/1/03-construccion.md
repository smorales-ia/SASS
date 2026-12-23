# Construcción · tarea 64 · bloque 1/7 «archivos y cabeceras» (RF-45, RF-46) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | Vuelta 3: el pendiente del aprobador pide no cambiar código, solo confirmar que la suite sigue verde. La mutación de `capabase_core/src/engine/capabase.ts:1035` se hizo en local, se midió y se revirtió: `git status` queda limpio salvo este informe y su captura |

Lo de las vueltas 1 y 2 sigue igual (`capabase.ts`, `util/file-type.ts`, `api/handler.ts`, `util/security-headers.ts`,
`index.ts` y los dos `next.config.ts`); el detalle está en el commit `4cd9711` y en el informe de la vuelta 2.

## Criterios → test que lo cubre
### RF-45
- C1 a C10 → `capabase_core/test/archivos-servidos.test.ts` (casos «C1 · …» a «C10 · …», verdes)
- C11 → `capabase_core/test/historial-cobros.test.ts` › «C11 · RF-45 · la factura lleva nosniff y CSP» (verde)
- C12 → `rg -n '"Content-Disposition"' capabase_core/src` → 1 línea: `capabase_core/src/api/handler.ts:169` (`conArchivo`)
- C13 → `rg -n '\b(f|file)\.mime\b' capabase_core/src` y `rg -n 'f\.type' capabase_core/src/api/handler.ts`: los dos sin
  salida. Guarda de `readAll` → `archivos-servidos.test.ts` › «C13 · una imagen cuyos bytes no calzan con su extensión no
  va a la lectura con IA» (verde; caso nuevo del probador-rojo, commit `fa71500`)

### RF-46
- C1 a C4 → `capabase_core/test/cabeceras-seguridad.test.ts` (verdes)
- C5 y C6 → `capausuario_nicho_juridico/cabeceras.test.ts` (2 de 2 verdes)
- C7 → `capausuario_nicho_generico/cabeceras.test.ts` (1 de 1 verde)
- C8 → build de los dos nichos (paso `build` del gate de la vuelta 2, verde; la vuelta 3 no toca código)
- C9 → la suite completa del núcleo sigue verde (abajo)

### Comandos corridos en la vuelta 3
- `(cd capabase_core && pnpm exec vitest run test/archivos-servidos.test.ts test/historial-cobros.test.ts test/cabeceras-seguridad.test.ts)` → 3 archivos, 25 de 25 pasados
- Mutación 1, en local y sin commitear: `if (tipo.mime !== "application/octet-stream")` en `capabase.ts:1035` →
  `archivos-servidos.test.ts`: 1 fallido (C13), 10 pasados. Falla con
  `AssertionError: data:application/octet-stream;base64,iVBORw0KGgo=: expected false to be true`
- Mutación 2, en local y sin commitear (sin la guarda): `if (false && tipo.mime === "application/octet-stream")` →
  1 fallido (C13), 10 pasados. Falla con `AssertionError: expected [ …(2) ] to have a length of 1 but got 2`
- Revertido: `git diff --stat` sin cambios en `capabase_core/`
- `(cd capabase_core && pnpm exec vitest run)` → 67 archivos, 826 de 826 pasados (825 + el C13 nuevo)
- `pnpm typecheck` → código 0
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → código 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2)
- [probador-rojo] caso de no regresión para la guarda de `readAll` (`capabase.ts:1035`) → el probador-rojo lo agregó en
  `archivos-servidos.test.ts` (commit `fa71500`). El constructor no cambió código: el caso pasa en verde con el código
  actual y se pone rojo con la condición invertida y también sin la guarda (las dos mutaciones de arriba, medidas y
  revertidas). Queda medido lo que `02-pruebas.md` dejó como «No medido».

## Desvíos
- Ninguno en esta vuelta. Sigue en pie el de la vuelta 2: el literal «No pudimos leer este archivo…» está escrito dos
  veces (`readers/index.ts:54` y `capabase.ts`); el aprobador lo descartó por estar fuera de §4 y queda como deuda.

## Notas para lo que sigue (fuera de alcance, FA-128)
- INT-1 · C17: `/:path*` de RF-46 también cubre `/api/jobs/:id/files/:archivo`; cuál CSP llega al navegador lo mide INT-1.
- RF-48 (bloque 6): la CSP ya trae `connect-src 'self'` explícita; `conexiones` solo agrega orígenes a esa directiva.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
