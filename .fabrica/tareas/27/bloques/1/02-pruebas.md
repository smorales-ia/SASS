# Pruebas en rojo · tarea 27 · bloque 1/9 (RF-34, RF-35)

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| RF-34 C1 | `capa_estructura_sass/src/paquete.test.ts` | C1 · nombre, exportaciones y scripts del paquete | `falta .../capa_estructura_sass/package.json: expected false to be true` |
| RF-34 C2 | ídem | C2 · stack igual al de los nichos y estilo radix-nova | ídem (sin package.json) |
| RF-34 C3 | ídem | C3 · dependencias de pruebas con DOM en versión exacta | ídem |
| RF-34 C4 | ídem | C4 · el paquete está en el workspace y v0 no | `expected [ 'capabase_core', … ] to include 'capa_estructura_sass'` |
| RF-34 C6, C7, C12, C13 | `capa_estructura_sass/src/ui/primitivas.test.tsx` | C6 · … / C7 · … / C12 · … / C13 · … | `Cannot find package 'react-dom/server'` (el paquete no tiene dependencias; con ellas, `import("./index")` falla hasta que existan las primitivas) |
| RF-34 C14, C15, C17 | ídem | C14 · … / C15 · … / C17 · … | misma causa de importación; una vez instaladas, `archivos.length >= 22` falla mientras no existan las 22 primitivas |
| RF-34 C16 | ídem | C16 · el verificador de colores marca lo prohibido y deja pasar lo permitido | verificador propio de la prueba, verificado aparte con node (devuelve las 5 apariciones y 0): pasará en cuanto el archivo cargue |
| RF-34 C8 a C11 | `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` | C8 · … / C9 · … / C10 · … / C11 · … | dependencias (`@testing-library/react`, `jsdom`) y `./index` aún inexistentes |
| RF-34 C18 a C21 | `capa_estructura_sass/src/paquete.test.ts` | C18 · … / C19 · … / C20 · … / C21 · … | `expect(archivos.length).toBeGreaterThan(0)` (no hay archivos en `src/`) |
| RF-35 C14 | `capa_estructura_sass/src/comun/volver.test.ts` | C14 · solo vuelve a rutas del mismo sitio | `Cannot find module './volver'` (lo crea la spec) |
| RF-35 C1, C2, C3 | `capausuario_nicho_juridico/montaje.test.ts` y `capausuario_nicho_generico/montaje.test.ts` | C1 · dependencia del paquete / C2 · transpilePackages / C3 · fuente de Tailwind | C1 `expected false to be true` (workspace sin la entrada); C2 `expected [ '@capabase/core' ] to deeply equal [ '@capabase/core', … ]` |
| RF-35 C5, C6, C7 | ídem | C5 · rutas comunes montadas… / C6 · piezas del marco / C7 · lista de bienvenida en el inicio | `falta capausuario_nicho_juridico/app/entrar/page.tsx` y equivalentes |
| RF-35 C15 | `capausuario_nicho_generico/montaje.test.ts` | C15 · la portada enlaza a entrar y crear cuenta | portada sin `href="/entrar"` |
| RF-35 C16 | `capausuario_nicho_juridico/montaje.test.ts` | C16 · la portada enlaza a entrar y crear cuenta | portada con `api.login(` y sin los enlaces |
| RF-35 C9 | `capausuario_nicho_generico/middleware.test.ts` | C9 · matcher del genérico | `debe interceptar /bienvenida` (el matcher no la cubre) |
| RF-35 C10 | `capausuario_nicho_juridico/middleware.test.ts` | C10 · matcher del jurídico | `no debe interceptar /entrar: expected true to be false` |
| RF-35 C11, C12 | `middleware.test.ts` de cada nicho | C11 · sin sesión va a entrar con volver / C12 · volver conserva la consulta | `expected '/' to be '/entrar'` |
| RF-35 C17 | `scripts/nuevo-nicho.test.mjs` | C17 · el nicho nuevo nace con todo montado | `cookie del nicho nuevo` (el script deja `sessionCookieName("generico")`); la carpeta de prueba se borra sola |

## Comandos y resumen
- `cd capausuario_nicho_juridico && pnpm exec vitest run montaje.test.ts middleware.test.ts` → 10 fallidos / 0 pasados (7 de montaje, 3 de middleware), por la aserción del comportamiento que falta.
- `node capausuario_nicho_juridico/node_modules/vitest/vitest.mjs run --root capa_estructura_sass` → `paquete.test.ts` 8 fallidos / 0 pasados; `volver.test.ts` y `primitivas.test.tsx` (y el de DOM) no cargan: módulo o paquete inexistente que la spec crea (`./volver`, `react-dom/server`, jsdom y Testing Library).
- `node --test scripts/nuevo-nicho.test.mjs` → 1 fallido, 0 pasados; la carpeta `capausuario_nicho_pruebamontaje` no queda.
- Los tests del genérico (`montaje.test.ts`, `middleware.test.ts`) no se corrieron: el genérico no tiene `vitest` instalado y el candado negó enlazarlo. Son gemelos de los del jurídico (mismas aserciones, con los valores `/dashboard` y `/nuevo`).
- `pnpm typecheck` del jurídico: sin errores en mis archivos. Del genérico: solo `Cannot find module 'vitest'` en sus dos tests (la spec le agrega `vitest`; lo resuelve el constructor). No hay typecheck de los tests de `capa_estructura_sass/` (el paquete aún no tiene `tsconfig.json`).
- Verificador de colores (C15 y C16) y de anchos (C17): probados aparte con `node --experimental-strip-types`: devuelve exactamente las 5 apariciones del texto malo, 0 en el bueno y `min-w-[30rem]`, `w-96`, `w-[400px]` en el de anchos.

## Cn sin test de vitest (se miden con comando)
- RF-34 C4 (segunda parte): `pnpm install --frozen-lockfile` con código 0.
- RF-34 C5: `pnpm --filter @capabase/estructura typecheck` con código 0 y `grep -c "v0" capa_estructura_sass/tsconfig.json` imprime `0`.
- RF-35 C4: `git diff origin/dev...HEAD -- …/globals.css ':(exclude).fabrica' | grep -E '^[-+][^-+]'` con exactamente dos líneas `+@source …`.
- RF-35 C8: los dos `git diff` de navegación, con salida vacía.
- RF-35 C13: `pnpm --filter capausuario_nicho_generico build` y `pnpm --filter capausuario_nicho_juridico build` con código 0.

## Notas para el constructor
- Los tests de pantalla del paquete necesitan `vitest.config.ts` con JSX automático (los `.tsx` de prueba no importan `React`).
- `capausuario_nicho_generico` necesita `vitest` en `devDependencies` (`^5.1.2`) y el script `test` (la spec lo pide).
- `scripts/nuevo-nicho.test.mjs` copia al nicho nuevo, por `cpSync`, los `montaje.test.ts` y `middleware.test.ts` del genérico: están escritos para valer en la copia (rutas relativas y `pack.id`).

## Candado (el constructor no puede editarlos)
- `capa_estructura_sass/src/paquete.test.ts`
- `capa_estructura_sass/src/ui/primitivas.test.tsx`
- `capa_estructura_sass/src/ui/primitivas-dom.test.tsx`
- `capa_estructura_sass/src/comun/volver.test.ts`
- `capausuario_nicho_generico/montaje.test.ts`
- `capausuario_nicho_generico/middleware.test.ts`
- `capausuario_nicho_juridico/montaje.test.ts`
- `capausuario_nicho_juridico/middleware.test.ts`
- `scripts/nuevo-nicho.test.mjs`

## Vuelta 2 (pendientes del aprobador)
- `capausuario_nicho_generico/montaje.test.ts` y `capausuario_nicho_juridico/montaje.test.ts`: el cast `as Record<string, any>` de C2 pasa a `as unknown as { transpilePackages: string[]; serverExternalPackages: string[]; experimental: unknown }`. Las aserciones no cambian.
- `pnpm --filter capausuario_nicho_generico exec eslint .` y el del jurídico: sin salida (sin errores).
- `pnpm --filter capausuario_nicho_<generico|juridico> exec vitest run montaje.test.ts`: 7 pasados / 0 fallidos en cada uno.
- `pnpm typecheck`: sin errores en los dos `montaje.test.ts`.
- Candado sin cambios: los mismos archivos de arriba.
