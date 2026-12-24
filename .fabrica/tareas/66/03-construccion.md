# Construcción · tarea 66 · bloque 4/7 (RF-72) · vuelta 2
Estado: LISTA

## Archivos
En esta vuelta el constructor no cambió ningún archivo de código: los dos pendientes del aprobador eran del
probador-rojo y ya están en la rama (commit c062d56). El código del bloque es el de la vuelta 1 (commit 4dd537a):

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/types.ts` | M | (vuelta 1) `Pack.plazos`, `PackInfo.plazos`, `PlazoOperacion`, `Job.plazos`, `VencimientoProximo`, `OrgSettings.diasAvisoVencimiento`, `DIAS_AVISO_VENCIMIENTO_OMISION`, `diasAvisoVencimiento`, `normalizarDiasAviso` |
| `capabase_core/src/plazos/plazos.ts` | A | (vuelta 1) reglas puras de plazos |
| `capabase_core/src/tareas/vencimientos.ts` | A | (vuelta 1) tarea diaria de avisos de vencimiento |
| `capabase_core/src/tareas/tareas.ts` | M | (vuelta 1) `vencimientos` diaria en `TAREAS` |
| `capabase_core/src/engine/capabase.ts` | M | (vuelta 1) `jobPlazos`, `saveJobPlazos`, `proximosVencimientos`, días de aviso en `updateSettings` |
| `capabase_core/src/api/handler.ts` | M | (vuelta 1) `GET/PUT jobs/:id/plazos`, `GET plazos/proximos` |
| `capabase_core/src/api/rutas.ts` | M | (vuelta 1) sus 3 filas `emp` |
| `capabase_core/src/client.ts` | M | (vuelta 1) métodos del SDK y exportaciones |
| `capabase_core/src/index.ts` | M | (vuelta 1) exportaciones que importa la prueba C7 |
| `capabase_core/src/avisos/textos.ts` | M | (vuelta 1) textos de `vencimiento_proximo` |
| `capabase_core/src/avisos/catalogo.ts` | M | (vuelta 1) `vencimiento_proximo` apagable |
| `capa_estructura_sass/src/marco/plazos-operacion.tsx` | A | (vuelta 1) `PlazosOperacion` |
| `capa_estructura_sass/src/marco/proximos-vencimientos.tsx` | A | (vuelta 1) `ProximosVencimientos` |
| `capa_estructura_sass/src/marco/index.ts` | M | (vuelta 1) exporta los dos contenedores |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | M | (vuelta 1) bloque «Avisos de vencimiento» |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | M | (vuelta 1) días de aviso para un admin con `pack.plazos` |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | M | (vuelta 1) rótulo de `vencimiento_proximo` |
| `capausuario_nicho_juridico/lib/pack.ts` | M | (vuelta 1) `plazos` del nicho jurídico |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | M | (vuelta 1) monta `ProximosVencimientos` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | M | (vuelta 1) monta `PlazosOperacion` |

## Criterios → test que lo cubre
- C1–C7, C21 → `capabase_core/test/plazos.test.ts`: verde.
- C8–C12 → `capabase_core/test/tareas-vencimientos.test.ts`: verde.
- C8 (lista de corridas) → `capabase_core/test/tareas.test.ts` › «C3 · la primera corrida corre todo y deja el candado»: verde ahora.
- C12 (apagables) → `capabase_core/test/integracion-cuentas.test.ts` › «C7 · catálogo, textos y preferencias dicen lo mismo»: verde ahora.
- C5 → `capabase_core/test/solo-lectura.test.ts`: verde. C22 → `capabase_core/test/aislamiento.test.ts`: verde.
- C13–C16 → `capa_estructura_sass/src/marco/plazos-operacion.test.tsx`: verde.
- C17–C18 → `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx`: verde.
- C19–C20 → `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`: verde.
- C23 → `capausuario_nicho_juridico/lib/pack-plazos.test.ts`: verde (más el Grep de montaje de la vuelta 1).
- C11, C21, C24 (Grep): sin cambios desde la vuelta 1.

Comandos corridos en esta vuelta (sobre c062d56):
- `cd capabase_core && pnpm exec vitest run` → 99 archivos, **1209 pasados, 0 fallidos**.
- `cd capabase_core && pnpm exec vitest run test/tareas.test.ts test/integracion-cuentas.test.ts test/plazos.test.ts test/tareas-vencimientos.test.ts` → 4 archivos, 51 pasados.
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/plazos-operacion.test.tsx src/marco/proximos-vencimientos.test.tsx src/contenedores/configuracion/pagina-empresa.test.tsx` → 3 archivos, 12 pasados.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/pack-plazos.test.ts` → 1 pasado.
- `pnpm typecheck` → los cuatro paquetes `Done`, sin `error TS`.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», sale 0.
- `node scripts/fabrica/alcance.mjs verificar 66 --sin-brain` → CE2 OK; CE1 FALLA por `capabase_core/test/avisos-textos.test.ts`, `registro-errores.test.ts` y `respaldo.test.ts` (ver Desvíos).

## Pendientes del aprobador (vuelta 2)
- `[probador-rojo] capabase_core/test/tareas.test.ts:211` (sumar `vencimientos:2026-11-20`) → lo atendió el probador-rojo en c062d56; el caso pasa con el código de la vuelta 1 sin cambios. No es del constructor (candado).
- `[probador-rojo] capabase_core/test/integracion-cuentas.test.ts:435` (sumar `vencimiento_proximo` a las apagables) → lo atendió el probador-rojo en c062d56; el caso pasa y la suite del núcleo da 1209/1209, como pedía el aprobador.

## Desvíos
- Ninguno nuevo. Siguen los de la vuelta 1 (404 de `PUT jobs/:id/plazos` sin `pack.plazos`, supuestos del cuerpo del `PUT`, `index.ts` fuera de la §4 de RF-72).
- CE1 sigue en FALLA por tres tests del candado que el probador-rojo cambió fuera de la §4; el aprobador lo descartó para el constructor: falta la fila en la §4 de `01-spec-RF-72.md` y del `01-spec.md` compuesto, que escribe el director o el redactor-spec antes de la auditoría.
- El choque entre la skill `stack-app` (ADR-045, sin términos del rubro en lo común) y los literales con «operación» de C13 y C19 sigue abierto como deuda para el responsable (descarte del aprobador); no se tocó.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
