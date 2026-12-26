# Construcción · tarea 67 · bloque 2/8 (RF-76, RF-77) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno en esta vuelta) | — | Los dos pendientes de 06-aprobacion.json no piden código: el del test ya lo atendió el probador-rojo (commit e54cbed, solo `capabase_core/test/carpeta-contrato.test.ts`, bajo candado) y el del gate es de la etapa 4. El código de la vuelta 1 (commit 2bab863) queda igual. |

Archivos del bloque, sin cambios desde la vuelta 1 (detalle de cada uno en el commit 2bab863):
- Núcleo: `capabase_core/src/carpeta/{contrato,interna,onedrive,google-drive,conexion}.ts` (A); `src/engine/capabase.ts`, `src/engine/retencion.ts`, `src/api/rutas.ts`, `src/api/handler.ts`, `src/types.ts`, `src/client.ts`, `src/avisos/textos.ts`, `src/avisos/catalogo.ts`, `README.md` (M).
- Paquete: `capa_estructura_sass/src/marco/carpeta-pendiente.tsx` (A) e `index.ts` (M); `src/componentes/configuracion/seccion-carpeta.tsx` (A), `index.ts` y `etiquetas-avisos.ts` (M); `src/contenedores/configuracion/pagina-empresa.tsx` (M).
- Jurídico: `app/(app)/operaciones/[id]/page.tsx`, `app/(app)/operaciones/[id]/insumos/page.tsx`, `lib/legal.ts` (M).

## Criterios → test que lo cubre (verde en local, 2026-12-26T04:12Z)
- RF-76 · C1 a C10, C17 a C19 → `capabase_core/test/carpeta-volver-a-guardar.test.ts`.
- RF-76 · C8 → además `test/aislamiento.test.ts` y `test/solo-lectura.test.ts`.
- RF-76 · C11 a C14 → `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx`.
- RF-76 · C15, C16 → los `grep` de la spec sobre `operaciones/[id]/page.tsx` e `insumos/page.tsx` (sin cambios desde la vuelta 1).
- RF-77 · C1 a C6, C27 a C29 → `capabase_core/test/carpeta-contrato.test.ts` (9/9, exit 0, sin «Errors»).
- RF-77 · C7 a C14 → `test/carpeta-conexion.test.ts`; C11 matriz → `test/aislamiento.test.ts`.
- RF-77 · C15 a C18, C20 → `test/carpeta-entrega.test.ts`; C20 además en `avisos-catalogo`, `avisos-textos`, `avisos-preferencias` e `integracion-cuentas`.
- RF-77 · C19, C30 a C34 → `test/carpeta-borrado.test.ts`.
- RF-77 · C21 a C24 → `seccion-carpeta.test.tsx`; C25 → `pagina-empresa.test.tsx`.
- RF-77 · C26 → sin cambios en `package.json` ni en el lockfile.
- RF-77 · C35 → `capausuario_nicho_juridico/lib/retencion.test.ts`.

Corridas de esta vuelta:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/carpeta-contrato.test.ts` → 1 archivo · 9 pasadas · exit 0, sin «Unhandled Rejection».
- `TZ=UTC pnpm run test` → exit 0 · núcleo 113 archivos / 1317 · capa_estructura_sass 58 / 311 · genérico 6 / 14 · jurídico 38 / 163; ahora llega a los cuatro paquetes.
- `pnpm typecheck` → los 4 paquetes, exit 0.
- `node scripts/fabrica/alcance.mjs verificar 67` → CE1, CE2 y CE3 OK, CUMPLE (carril completo: seguridad, código, ux, ui).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` → «SIN PLANTILLAS», exit 0.

## Pendientes del aprobador
- [probador-rojo] `carpeta-contrato.test.ts:649` y `:732`, resolver la clase antes de crear la promesa → lo atendió el probador-rojo en e54cbed (`const Vencido = await accesoVencido();` antes de cada `expect`). No toqué nada. Lo comprobé: el comando que pedía el pendiente sale con exit 0 y sin «Errors», y `TZ=UTC pnpm run test` llega a capa_estructura_sass y al jurídico (cifras arriba).
- [gate] repetir el gate y los 4 revisores sobre el sha nuevo → toca a la etapa 4 y a los revisores; el constructor no tiene nada que cambiar. El código bajo revisión es el de 2bab863 más el test de e54cbed.

## Desvíos
- Los mismos de la vuelta 1, sin cambios: no se crearon `capabase_core/src/carpeta/contrato.test-kit.ts` ni `capabase_core/test/aislamiento/casos-carpeta.ts` (la batería y los casos están en los tests del probador, como dice 02-pruebas.md en «Diferencias con la spec»); `NOMBRE_PROVEEDOR_CARPETA` vive en `types.ts` para que el SDK no arrastre `node:crypto` al navegador; la sección en estado «vencida» trae además «Desconectar».

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
