# Pruebas en rojo · tarea 18 · bloque 2/8 · sesiones (RF-04, RF-05)


## Comando
`pnpm --filter @capabase/core exec vitest run test/intentos.test.ts` → **4 fallidos / 5 pasados (9)** (RF-05).
`pnpm --filter @capabase/core exec vitest run test/sesiones.test.ts` → **19 fallidos / 0 pasados (19)**.
`pnpm typecheck` → sin errores (los 3 proyectos en `Done`).

## Cn → test → falla con
Archivo de todos: `capabase_core/test/sesiones.test.ts`. Todos fallan por la aserción del comportamiento que falta (no hay `sesiones`, no hay rutas `auth/sessions*`, el token no lleva `sid`).

| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · entrar crea el registro de sesión` | `expected [] to have a length of 1 but got +0` |
| C2 | `C2 · el token lleva sid` | `expected undefined to be truthy` (no hay registro ni `sid`) |
| C3 | `C3 · registrarse crea la sesión` | `expected [] to have a length of 1 but got +0` |
| C4 | `C4 · un token sin sid no vale` | `expected 200 to be 401` |
| C5 | `C5 · sesión revocada o inexistente no vale` | `expected 404 to be 200` (no existe `DELETE auth/sessions/:id`) |
| C6 | `C6 · la sesión vence a los 14 días` | `expected [] to have a length of 1 but got +0` |
| C7 | `C7 · último uso cada 5 minutos como mucho` | `Cannot read properties of undefined (reading 'ultimoUso')` |
| C8 | `C8 · listar mis sesiones` | `expected 404 to be 200` |
| C9 | `C9 · cerrar una sesión` | `expected 404 to be 200` |
| C10 | `C10 · no se cierra una sesión ajena` | `expected 404 to be 200` (gemelo de presencia: la propia sí se cierra) |
| C11 | `C11 · cerrar las demás sesiones` | `expected 404 to be 200` |
| C12 | `C12 · cambiar la contraseña cierra las demás` | `expected 404 to be 200` (no existe `POST auth/password`) |
| C13 | `C13 · contraseña no cambiada no cierra nada` | `expected 404 to be 400` |
| C14 | `C14 · el cambio de contraseña del perfil también cierra las demás` | `expected 200 to be 401` (S2 sigue válida) |
| C15 | `C15 · quitar a una persona cierra sus sesiones` | `expected 404 to be 200` (el descubrimiento del campo de revocación falla) |
| C16 | `C16 · salir revoca la sesión` | `expected 200 to be 401` |
| C17 | `C17 · rutas de sesiones exigen sesión` | `expected 404 to be 200` (gemelo de presencia: con sesión, `GET auth/sessions` responde) |
| C20 | `C20 · las rutas de sesiones están en RUTAS y en la matriz` | `GET auth/sessions: expected undefined to be true` |
| C22 | `C22 · la baja de la empresa borra sus sesiones` | `expected undefined to be truthy` |

Decisiones de diseño de la prueba:
- El campo de revocación no está fijado por la spec (S1): C5 y C15 lo descubren revocando una sesión por `DELETE auth/sessions/:id` y comparando el registro antes y después; luego aplican ese mismo parche o lo exigen.
- C20 importa `./aislamiento/casos-sesiones` con `import()` dinámico dentro del caso, para que su ausencia hoy no rompa los demás casos del archivo.
- C10 y C17 llevan gemelo de presencia para no pasar en vacío.

## Cn sin test de vitest (con su comando)
- **C18** · `grep -rlE "[\"']sesiones[\"']" capabase_core/src` → una sola línea, `capabase_core/src/auth/sesiones.ts` (hoy vacía). Medición por comando.
- **C19** · `pnpm --filter @capabase/core test` con código 0 y `git diff origin/dev...HEAD --name-only -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'` sin salida. Es de regresión.
- **C21** · `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` con código 0 (FileStore y PostgresStore). Lo mide la matriz existente (`aislamiento.test.ts`, que descubre `aislamiento/casos-*.ts`) cuando el constructor cree `casos-sesiones.ts`; el candado del probador no deja escribir ese archivo (no es `*.test.ts`).
- **C23** · `grep -c "verifyToken" capabase_core/src/engine/capabase.ts` → `0` (hoy `2`).
- **C24** · los comandos `git grep` / `tr … | grep -c` / `awk` de la spec sobre `capabase_core/docs/PRIVACIDAD.md` (es un `.md`).

## RF-05 · `capabase_core/test/intentos.test.ts`
| Cn | Caso | Resultado hoy |
|---|---|---|
| C2 | `C2 · el bloqueo dura 15 minutos desde el octavo fallo` | falla: `promise resolved "{ …(2) }" instead of rejecting` (el Map cuenta desde el primer fallo) |
| C6 | `C6 · el registro guarda solo la huella de correo e IP` | falla: `expected [] to have a length of 1 but got +0` |
| C7 | `C7 · el conteo se comparte entre dos servidores` | falla: `promise resolved … instead of rejecting` |
| C8 | `C8 · fallos simultáneos en dos servidores no se pierden` | falla: `promise resolved … instead of rejecting` |
| C1, C3, C4, C5, C9 | casos con su nombre `Cn · …` | pasan hoy: describen el comportamiento actual que debe conservarse (regresión; el rojo lo dan C2, C6, C7, C8) |

Sin test de vitest: C10 (`git grep -n "loginAttempts" -- capabase_core/src` sin salida), C11 (git grep de «Demasiados intentos» y `60_000` en `capabase.ts` sin salida; en `auth/intentos.ts` con N ≥ 1), C12 (`git grep` de la frase vieja y de «colección .intentos.» en `PRIVACIDAD.md`).

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `capabase_core/test/sesiones.test.ts`
- `capabase_core/test/intentos.test.ts`
