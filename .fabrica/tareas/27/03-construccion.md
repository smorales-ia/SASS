# Construcción · tarea 27 · bloque 1/9 (RF-34, RF-35) · vuelta 2
Estado: LISTA

## Vuelta 2 · archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | los pendientes 1 y 2 eran del probador-rojo sobre tests del candado y ya están corregidos en el commit 200aa1b (el cast `as Record<string, any>` pasó a `as unknown as { transpilePackages: string[]; serverExternalPackages: string[]; experimental: unknown }`); el 3 es del gate y los revisores. El código de la vuelta 1 no cambia: la tabla de abajo sigue siendo la de la rama |

## Vuelta 2 · pendientes del aprobador → cómo se atendieron
- [probador-rojo] `capausuario_nicho_generico/montaje.test.ts:58` → corregido por el probador-rojo (200aa1b). Verificado: `pnpm --filter capausuario_nicho_generico exec eslint .` código 0, sin salida; `pnpm --filter capausuario_nicho_generico test` 2 archivos, 10/10.
- [probador-rojo] `capausuario_nicho_juridico/montaje.test.ts:57` → ídem. Verificado: `pnpm --filter capausuario_nicho_juridico exec eslint .` código 0, sin salida; `pnpm --filter capausuario_nicho_juridico test` 5 archivos, 14/14; `pnpm lint` en la raíz código 0 (genérico y jurídico «Done»).
- [gate] repetir el gate y correr los cuatro revisores → no es del constructor: queda para las etapas 4 y 5. Lo que medí antes: `pnpm --filter @capabase/estructura test` 4 archivos, 21/21; `node --test scripts/nuevo-nicho.test.mjs` pass 1, fail 0; `pnpm typecheck` código 0 en los 4 paquetes; `base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», código 0.

---

# Vuelta 1 (código vigente de la rama)

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| pnpm-workspace.yaml | M | entrada `capa_estructura_sass` (sin `v0/`): RF-34 C4, RF-35 C1 |
| pnpm-lock.yaml | M | regenerado con `pnpm install` (paquete nuevo, jsdom y Testing Library, `vitest` del genérico) |
| capa_estructura_sass/package.json | A | `@capabase/estructura`: exports `.`, `./ui`, `./rutas/*`, `./marco`; scripts `test`/`typecheck`; next/react/react-dom 15.5.29/19.1.0 como peer y dev; radix-ui, lucide-react, sonner, cva, cn; `@capabase/core` `workspace:*`; dev exactas `jsdom` 31.0.1, `@testing-library/react` 16.3.3, `@testing-library/user-event` 14.6.14 |
| capa_estructura_sass/tsconfig.json | A | typecheck solo de `src/`, `jsx: react-jsx` |
| capa_estructura_sass/vitest.config.ts | A | JSX automático (oxc) y entorno node por omisión |
| capa_estructura_sass/components.json | A | `style: radix-nova`, alias hacia `src/ui` |
| capa_estructura_sass/src/index.ts | A | reexporta `./ui` |
| capa_estructura_sass/src/lib/utils.ts | A | `cn` (el mismo paquete `cn` de los nichos) |
| capa_estructura_sass/src/ui/*.tsx (22) + index.ts | A | primitivas tomadas de las radix-nova de los nichos (FA-125), adaptadas a las 15 variables: `popover`→`card`, `bg-black/10`→`bg-foreground/10`, sin `dark:`, sin `accent`; `secondary` de Button/Badge pasa a `bg-muted`; destructivo = `bg-destructive text-background` |
| capa_estructura_sass/src/comun/volver.ts | A | `destinoTrasEntrar(volver, hrefInicio)` (RF-35 C14) |
| capa_estructura_sass/src/rutas/*.tsx (14) | A | módulos de ruta provisorios: `notFound()` y las props del nicho tipadas (S1) |
| capa_estructura_sass/src/marco/{campana-avisos,franja-cuenta,lista-bienvenida}.tsx + index.ts | A | piezas provisorias que devuelven `null` |
| capausuario_nicho_generico/package.json | M | `@capabase/estructura: workspace:*`, script `test`, `vitest ^5.1.2` |
| capausuario_nicho_generico/next.config.ts | M | `transpilePackages` suma `@capabase/estructura` |
| capausuario_nicho_generico/app/globals.css | M | solo `@source "../../capa_estructura_sass/src";` |
| capausuario_nicho_generico/middleware.ts | M | matcher suma `/bienvenida`, `/avisos`; sin cookie → `/entrar?volver=<camino+consulta>` |
| capausuario_nicho_generico/app/page.tsx | M | la tarjeta de acceso se reemplaza por una tarjeta con dos enlaces (`/entrar` «Entrar», `/crear-cuenta` «Crear una cuenta») |
| capausuario_nicho_generico/components/app/access-card.tsx | D | quedó sin uso (C15) |
| capausuario_nicho_generico/app/(app)/layout.tsx | M | `<FranjaCuenta />` |
| capausuario_nicho_generico/components/app/top-nav.tsx | M | `<CampanaAvisos />` (solo líneas agregadas, `LINKS` intacto) |
| capausuario_nicho_generico/app/(app)/dashboard/page.tsx | M | `<ListaBienvenida hrefNuevoTrabajo="/nuevo" />` |
| capausuario_nicho_generico/app/**/page.tsx (14) | A | páginas comunes: importan su módulo y pasan solo valores del nicho |
| capausuario_nicho_juridico/package.json | M | `@capabase/estructura: workspace:*` |
| capausuario_nicho_juridico/next.config.ts | M | `transpilePackages` |
| capausuario_nicho_juridico/app/globals.css | M | solo la línea `@source` |
| capausuario_nicho_juridico/middleware.ts | M | matcher excluye `entrar`, `crear-cuenta`, `acceso`, `precios`, `plataforma` (con borde `(?:/|$)`); destino `/entrar?volver=` |
| capausuario_nicho_juridico/app/page.tsx | M | sin formularios de ingreso/registro: tarjeta con enlaces «Entrar» y «Crear la cuenta de mi estudio»; conserva `id="acceso"`, `api.me()` → `router.replace("/inicio")`, cabecera, titular, ilustración y pie |
| capausuario_nicho_juridico/app/(app)/layout.tsx | M | `<FranjaCuenta />` |
| capausuario_nicho_juridico/components/app/app-header.tsx | M | `<CampanaAvisos />` |
| capausuario_nicho_juridico/app/(app)/inicio/page.tsx | M | `<ListaBienvenida hrefNuevoTrabajo="/operaciones/nueva" />` |
| capausuario_nicho_juridico/app/**/page.tsx (14) | A | páginas comunes |
| scripts/nuevo-nicho.mjs | M | reemplaza `sessionCookieName("generico")` por el del nicho nuevo (comprueba antes de copiar que el genérico lo tenga) |

## Criterios → test que lo cubre
- RF-34 C1, C2, C3, C4, C18, C19, C20, C21 → `capa_estructura_sass/src/paquete.test.ts` (verde, `pnpm exec vitest run` en el paquete: 4 archivos, 21 pruebas)
- RF-34 C4 (2.ª parte) → `pnpm install --frozen-lockfile` código 0 («Lockfile is up to date»)
- RF-34 C5 → `pnpm --filter @capabase/estructura typecheck` código 0; `grep -c "v0" capa_estructura_sass/tsconfig.json` → `0`
- RF-34 C6, C7, C12–C17 → `capa_estructura_sass/src/ui/primitivas.test.tsx` (verde)
- RF-34 C8–C11 → `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` (verde, jsdom)
- RF-35 C14 → `capa_estructura_sass/src/comun/volver.test.ts` (verde)
- RF-35 C1, C2, C3, C5, C6, C7, C15/C16 → `montaje.test.ts` de cada nicho (verde)
- RF-35 C9/C10, C11, C12 → `middleware.test.ts` de cada nicho (verde; 10/10 por nicho)
- RF-35 C17 → `node --test scripts/nuevo-nicho.test.mjs` (1/1; la carpeta de prueba no queda)
- RF-35 C4 → diff de los dos `globals.css` contra `origin/dev`: exactamente dos `+@source "../../capa_estructura_sass/src";`
- RF-35 C8 → los dos diffs de navegación, salida vacía
- RF-35 C13 → `pnpm --filter capausuario_nicho_generico build` y `… juridico build`, código 0; la lista incluye `/entrar`, `/precios`, `/avisos`, `/bienvenida`, `/configuracion/perfil`
- Además: `pnpm typecheck` (4 paquetes) y `pnpm test` (core 681, estructura 21, genérico 10, jurídico 14) en verde; `pnpm brain:check` 0 errores; `base-vigente.mjs revisar` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `src/comun/`: RF-34 §3 NO dice que el bloque no lo crea, pero RF-35 (mismo bloque) lista `capa_estructura_sass/src/comun/volver.ts` en su §4 y su C14 lo prueba. Se creó solo `volver.ts` (ni `use-accion` ni el botón con gerundio). Manda la fila de §4 de RF-35.
- `next`, `react` y `react-dom` van en `peerDependencies` (los pone el nicho, una sola copia de React) y repetidos en `devDependencies` para pruebas y typecheck; C2 los junta y se cumple.
- Dos props de radix que las primitivas de los nichos no pasaban se pasan en las del paquete: `orientation` en `Tabs` y `value` en `Progress`. Las de los nichos no se tocaron (§3 NO).

## Notas fuera de alcance (FA-128)
- `capausuario_nicho_generico` hereda el aviso de pnpm «vitest 5.1.2 · unmet peer @types/node ^22 || >=24: found 20.19.43», el mismo que ya tiene el jurídico (`@types/node ^20`). No rompe las pruebas.
- Las primitivas de los nichos (`components/ui/tabs.tsx`, `progress.tsx`) tienen los dos defectos de arriba; se pueden corregir en otra tarea.
- `scripts/nuevo-nicho.mjs` sigue copiando un `railway.json` con `--filter capausuario_nicho_generico` (RF-35 §8).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
