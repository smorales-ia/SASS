# Construcción · tarea 66 · bloque 5/7 (RF-73 · seguimiento por enlace) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `TrackingLink`, `NewTrackingLink` y `TrackingView` (forma fijada en spec §5); llegan al SDK por `client-types.ts` (`export type * from "./types"`) |
| capabase_core/src/seguimiento/enlaces.ts | A | `EnlacesSeguimiento`: crear (32 bytes `randomBytes` en base64url, guarda solo `sha256`, `vence` = +90 días, id `enl_…`), listar vigentes (más nuevo primero, sin hash), anular (comprobación y marca en el mismo `update`; no vigente o de otro trabajo → 404 «El enlace no existe»), `borrarDeTrabajo`, `borrarDeEmpresa`, `buscarVigente` (410 único); `vistaSeguimiento` pura con `currentStage` de `engine/stages.ts` y `jobCode`. Abre la colección solo con `paraEmpresa` |
| capabase_core/src/datos/enlaces-seguimiento.ts | A | `enlacePorHash`: la única lectura que cruza empresas, solo lee (patrón de `datos/cobros-plataforma.ts`) |
| capabase_core/src/engine/capabase.ts | M | instancia el módulo; `trackingLinks` (todo rol, `getJob`), `createTrackingLink` y `revokeTrackingLink` (cuenta activa → rol editor → `getJob`, como `saveJobPlazos`; evento en `Job.audit` vía `patchJob`), `trackingView` (410 si falta el trabajo o la empresa); `deleteJob` borra los enlaces del trabajo y `deleteOrg` los de la empresa |
| capabase_core/src/api/handler.ts | M | 3 rutas con sesión y la pública `GET seguimiento/:token` con `X-Robots-Tag: noindex, nofollow` (`Cache-Control: no-store` ya lo pone `json()`) |
| capabase_core/src/api/rutas.ts | M | 1 fila pública y 3 con sesión |
| capabase_core/src/client.ts | M | `api.trackingLinks`, `api.createTrackingLink`, `api.revokeTrackingLink`, `api.trackingView` |
| capausuario_nicho_juridico/lib/seguimiento.ts | A | `TEXTOS` (tabla «Textos» de §5, con U+2026 literal), `urlCompleta`, `filaEnlace`, `vistaPublica` (reutiliza `SIN_DATO` de `lib/etapas.ts` y `formatDate`) |
| capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx | A | tarjeta «Seguimiento por enlace»: lista para todo rol; crear (Regla D, error junto al botón con `errorMessage`), campo de solo lectura con `<Label>` «Enlace», ayuda y «Copiar enlace»; anular con `AlertDialog` (Regla D, error en el diálogo). Sin tablas |
| capausuario_nicho_juridico/components/app/seguimiento-publico.tsx | A | vista pública sin `useSession`: `LoadingState`, `ErrorState` (mensaje de la API o el canónico del SDK; «Reintentar» solo sin red) y la vista de C14 |
| capausuario_nicho_juridico/app/seguimiento/[token]/page.tsx | A | página pública con `metadata.robots` `{ index: false, follow: false }` |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | monta `<SeguimientoEnlaces jobId={job.id} />` tras los plazos |
| capausuario_nicho_juridico/middleware.ts | M | `seguimiento` en la lista pública del `matcher` |

## Criterios → test que lo cubre
- C1–C11 → `capabase_core/test/seguimiento.test.ts` (11 casos): verdes con `pnpm exec vitest run test/seguimiento.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 3 archivos, 44 pasados.
- C11 (comando) → `grep -riE --exclude-dir=.fabrica "conservador|…|visto bueno" capabase_core/src/seguimiento/ capabase_core/src/datos/enlaces-seguimiento.ts`: salida vacía.
- C12 → `capabase_core/test/aislamiento.test.ts` (C1, C4, C6, C10 y «C12 · el enlace de A está sembrado…»): verdes.
- C13–C15 → `capausuario_nicho_juridico/lib/seguimiento.test.ts`; C16 → `capausuario_nicho_juridico/middleware.test.ts`: 2 archivos, 7 pasados.
- C17–C20 → los `grep -c` / `grep -cF` de la spec, medidos: todos ≥ 1 donde se pide ≥ 1; `<table` = 0 en los dos componentes; `useSession` = 0 en la vista pública; «Cargando el seguimiento…» en L+P = 1; `SeguimientoEnlaces` en el detalle = 2.
- C22 → `capabase_core/test/solo-lectura.test.ts` (38 rutas): verde; `grep -c seguimiento` = 3.
- C21 → `pnpm --filter capausuario_nicho_juridico test`: 35 archivos, 141 pasados. `pnpm --filter @capabase/core test`: **3 fallidos de 1222**, ver «Tests que creo mal»: son listas fijas de rutas públicas de tandas anteriores que no conocen `GET seguimiento/:token`.
- `pnpm typecheck`: los cuatro paquetes sin errores. `@capabase/estructura` (299) y el genérico (14) siguen en verde.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- La carga de la lista de la sección usa `LoadingState` con «Cargando…», que ya es un texto de la app (`grep label="Cargando…"`). La tabla de §5 no trae un texto de carga para la lista.
- Si el navegador no deja copiar, el aviso es «No pudimos copiar. Selecciona el texto y cópialo a mano.», el que ya usa «Por asociar» (`app/(app)/operaciones/por-asociar/page.tsx`). La tabla de §5 no trae ese caso.
- La vista pública muestra la marca del producto (`BrandMark`/`BrandName` de `components/app/brand.tsx`) sobre la tarjeta: es un componente que ya existe, no es un texto nuevo.
- `alcance.mjs verificar 66` → CE1 FALLA por `capabase_core/test/avisos-textos.test.ts`, `registro-errores.test.ts` y `respaldo.test.ts`. Los cambió el commit 8a08b4f (pruebas en rojo del bloque 4), no este bloque: le toca al director o a la spec de ese bloque sumar las filas.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/integracion-acceso-venta.test.ts` › «C9 · RUTAS final de la tanda» (`:572-580`), `capabase_core/test/integracion-cobro.test.ts` › «C8 · RUTAS final y rutas de máquina» (`:640-649`) y `capabase_core/test/integracion-cuentas.test.ts` › «C10 · RUTAS trae las rutas de toda la tanda con su marca» (`:505-511`). Fijan la lista exacta de rutas públicas y fallan con `+ "GET seguimiento/:token"`. La spec pide esa ruta pública (§3 SÍ, C12) y `aislamiento.test.ts` ya la tiene en `PUBLICAS_PERMITIDAS`. **Propuesta:** el probador suma `"GET seguimiento/:token"` a las tres listas y la spec agrega las tres filas a §4 (CE1), lo mismo que pasó con `POST entrada/correo/:secreto` en el bloque 3 (commit bd793b8, `bloques/3/01-spec.md:199-201`). Son tests de tandas anteriores fuera de §4, así que no los edité. Sin ese cambio C21 no pasa en el núcleo.
