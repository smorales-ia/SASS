# Pruebas en rojo · bloque 2/9 · RF-36 · acceso (tarea 27)

## Cn → test → falla con

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/client-acceso.test.ts` | C1 · verificar y reenviar | `TypeError: api.verifyEmail is not a function` |
| C2 | `capabase_core/test/client-acceso.test.ts` | C2 · pedir enlace y restablecer | `TypeError: api.forgotPassword is not a function` |
| C3 | `capabase_core/test/client-acceso.test.ts` | C3 · leer y aceptar invitación | `TypeError: api.invitation is not a function` |
| C4 | `capabase_core/test/client-acceso.test.ts` | C4 · 410 llega como ApiError | `TypeError: api.resetPassword is not a function` |
| C5 | `capabase_core/test/planes-dias-prueba.test.ts` | C5 · GET plans entrega los días de prueba | `AssertionError: expected undefined to be 7` |
| C6 | `capabase_core/test/client-acceso.test.ts` | C6 · días de prueba desde GET plans | `TypeError: api.trialDays is not a function` |
| C7 | `capabase_core/test/planes-dias-prueba.test.ts` | C7 · la marca lleva líneas de acceso y correo de soporte | pasa en vitest (el motor ya entrega `branding` tal cual); en rojo por `pnpm --filter @capabase/core typecheck`: `'lineasAcceso' does not exist in type 'PackBranding'` |
| C8 | `capa_estructura_sass/src/acceso/componentes.test.tsx` | C8 · marco con y sin panel ni pie | `Cannot find module './index'` (la spec crea `src/acceso/index.ts`) |
| C9 | ídem | C9 · entrar valida antes de llamar | ídem |
| C10 | `capa_estructura_sass/src/acceso/paginas.test.tsx` | C10 · entrar lleva al inicio del nicho | `Failed to resolve import "./paginas"` (la spec lo crea) |
| C11 | `capa_estructura_sass/src/acceso/rutas.test.tsx` | C11 · destino tras entrar | `Cannot find module '/src/acceso/destino'` (la spec lo crea) |
| C11 | `capa_estructura_sass/src/acceso/paginas.test.tsx` | C11 · entrar vuelve a la ruta pedida | `Failed to resolve import "./paginas"` |
| C12 | ídem | C12 · error de entrar tal como viene | ídem |
| C13 | ídem | C13 · crear cuenta con cuatro campos y sin casilla | ídem |
| C14 | `paginas.test.tsx` y `componentes.test.tsx` | C14 · línea de días de prueba / C14 · línea de prueba solo con días | ídem |
| C15 | `componentes.test.tsx` | C15 · crear cuenta valida antes de llamar | `Cannot find module './index'` |
| C16 | `componentes.test.tsx` | C16 · crear cuenta entrega los datos | ídem |
| C17 | `paginas.test.tsx` | C17 · crear cuenta abre la sesión y va al inicio | `Failed to resolve import "./paginas"` |
| C18 | ídem | C18 · error de crear cuenta tal como viene | ídem |
| C19 | ídem | C19 · confirma el correo una sola vez | ídem |
| C20 | ídem | C20 · enlace de confirmación vencido | ídem |
| C21 | ídem | C21 · pedir otro enlace de confirmación | ídem |
| C22 | ídem | C22 · error que no es 410 no se disfraza de vencido | ídem |
| C23 | ídem | C23 · pedir enlace responde siempre lo mismo | ídem |
| C24 | ídem | C24 · error al pedir enlace | ídem |
| C25 | `componentes.test.tsx` | C25 · restablecer valida antes de llamar | `Cannot find module './index'` |
| C26 | `paginas.test.tsx` | C26 · contraseña nueva guardada | `Failed to resolve import "./paginas"` |
| C27 | ídem | C27 · enlace de restablecer vencido | ídem |
| C28 | ídem | C28 · muestra la invitación | ídem |
| C29 | ídem | C29 · aceptar la invitación abre la sesión | ídem |
| C30 | ídem | C30 · invitación vencida o correo con cuenta | ídem |
| C31 | `componentes.test.tsx` | C31 · botón en vuelo y vuelta atrás | `Cannot find module './index'` |
| C32 | `rutas.test.tsx` | C32 · /acceso/* elige su pantalla | `Cannot find module '/src/acceso/destino'` |
| C33 | `rutas.test.tsx` | C33 · entrar y crear cuenta reciben los valores del nicho | ídem |

Los casos del paquete fallan hoy por importar módulos que la spec crea (`src/acceso/index.ts`, `paginas.tsx`, `destino.ts`); no hay otra forma de dejarlos en rojo antes de que existan esas pantallas.

## Vuelta 2 (pendientes de `06-aprobacion.json`)

| Pendiente | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C35 (setTimeout en el test) | `capa_estructura_sass/src/acceso/paginas.test.tsx` | C14 · línea de días de prueba (espera cambiada a `await act(async () => {})`, aserciones intactas) | pasa (verde); `setTimeout` ya no aparece en `src/acceso` ni `src/comun` |
| rev-ux (botón se rehabilita tras éxito que navega) | `capa_estructura_sass/src/acceso/paginas.test.tsx` | C31 · el botón sigue en vuelo tras un éxito que navega (entrar, crear cuenta, aceptar invitación: tras resolver y llamar `router.replace`, el botón sigue deshabilitado, `aria-busy`, con su gerundio) | `TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Entrando…"` (el botón ya dice «Entrar») |

- Comando: `pnpm --filter @capabase/estructura exec vitest run src/acceso` → 29 casos: 28 pasados, 1 fallido (el C31 nuevo, por la razón correcta: `use-accion.ts` apaga `pendiente` también tras un éxito).
- `pnpm --filter @capabase/estructura typecheck`: sin errores en `*.test.tsx`.
- El constructor debe hacer que `useAccion` mantenga el estado pendiente tras un éxito en entrar, crear cuenta y aceptar invitación; form-olvide, form-restablecer y estado-verificacion no cambian.

## Comandos y resumen (vuelta 1)

- `pnpm install --frozen-lockfile` (faltaba `capa_estructura_sass/node_modules`).
- `pnpm --filter @capabase/core exec vitest run test/client-acceso.test.ts test/planes-dias-prueba.test.ts test/planes.test.ts` → 18 casos: 12 pasados, 6 fallidos (C1, C2, C3, C4, C5, C6). `planes.test.ts` sigue verde con su C8 ajustado; C7 pasa (ver tabla).
- `pnpm --filter @capabase/estructura exec vitest run src/acceso` → 3 archivos fallidos, 0 casos corridos (import de módulos que la spec crea).
- `pnpm --filter @capabase/core typecheck` y `pnpm --filter @capabase/estructura typecheck`, filtrando mis archivos: solo errores por lo que la spec crea (métodos del SDK, `PackBranding.lineasAcceso`, `./index`, `./paginas`, `./destino`). Ningún error propio del test.

## Nombres que fija el test (la spec no los dice; vienen de `v0/acceso`)
Props de componentes: `AccesoMarco {productName, lineasAcceso?, correoSoporte?}`, `FormEntrar {productName, hrefOlvide, hrefCrearCuenta, onEntrar}`, `FormCrearCuenta {productName, hrefEntrar, onCrear, diasPrueba?}`, `FormOlvide {hrefEntrar, onEnviar}`, `FormRestablecer {hrefEntrar, hrefPedirNuevo, onGuardar}`, `TarjetaInvitacion {productName, invitacion, estado: "vigente"|"vencida", onAceptar}`. `src/acceso/index.ts` exporta los componentes; `paginas.tsx` los seis `Pagina*`. Los módulos de ruta se llaman con `productName`, `hrefInicio`, `lineasAcceso`, `correoSoporte`, `params`, `searchParams` y devuelven (async) el elemento. Nota: `src/comun/volver.ts` del bloque 1 ya tiene `destinoTrasEntrar`; el test importa de `./destino` como manda la spec (puede reexportarlo).

## Cn sin test con vitest
- C34 (grep de las páginas de los nichos), C35, C36 y C37 (greps sobre `src/acceso` y `src/comun`): se miden con los comandos de la spec, salida vacía; no hay pantalla ni código que probar con vitest.
- CE1 a CE4: `node scripts/fabrica/alcance.mjs verificar 27`.

## Candado (archivos de test creados o tocados)
- `capabase_core/test/client-acceso.test.ts` (nuevo)
- `capabase_core/test/planes-dias-prueba.test.ts` (nuevo)
- `capabase_core/test/planes.test.ts` (C8 compara `items` con `[]`)
- `capa_estructura_sass/src/acceso/componentes.test.tsx` (nuevo)
- `capa_estructura_sass/src/acceso/paginas.test.tsx` (nuevo)
- `capa_estructura_sass/src/acceso/rutas.test.tsx` (nuevo)
