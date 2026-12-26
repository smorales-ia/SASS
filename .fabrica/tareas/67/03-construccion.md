# Construcción · tarea 67 · bloque 8/8 (INT-1 integración) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Los dos pendientes del aprobador no son del constructor. El primero pide arreglar un archivo del candado (`capausuario_nicho_juridico/tests/cierre5-integracion.test.ts`), que no puedo editar; ya lo hizo el probador-rojo en `2465055`. El segundo es del gate y los revisores. La spec INT-1 (§3 NO y §4) tampoco pide código de producción. Esta vuelta solo mide que todo quedó en verde |

## Criterios → test que lo cubre
Igual que en la vuelta 1, porque no cambió ningún caso ni ningún Cn:

| Cn | Test |
|---|---|
| C1–C7, C10, C14, C15, C23 | `capabase_core/test/integracion-cierre5.test.ts` › «C1 · …» … «C23 · …» |
| C8, C9, C11, C19, C25 | `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C8 · …» … «C25 · …» |
| C12, C20, C21 | `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` › «C12 · …», «C20 · …», «C21 · …» |
| C16, C17, C18 | `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C16 · …», «C17 · …», «C18 · …» |
| C13 | comando (sin cambio desde la vuelta 1): `vitest run test/aislamiento.test.ts test/solo-lectura.test.ts` y `grep -c "toHaveLength(43)"` |
| C22 | lo corre completo el gate (etapa 4); aquí `pnpm typecheck` y `pnpm lint` salen 0 |
| C24 | comandos (sin cambio desde la vuelta 1): esta vuelta no tocó `capabase_core/src`, el genérico, `package.json` ni el lockfile |

Lo que medí en esta vuelta (2026-12-26):
- `pnpm --filter capausuario_nicho_juridico lint`: 0 errores y 7 avisos (`_m`/`_p`/`_s`/`_d` sin usar, deuda que ya existía; uno es de `cierre5-integracion.test.ts:44`, igual que en el precedente `cierre4-integracion.test.ts:116`).
- `pnpm lint` en la raíz: código 0.
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre5-integracion.test.ts`: 1 archivo, 3 de 3.
- `pnpm --filter @capabase/core exec vitest run test/integracion-cierre5.test.ts test/integracion-cierre5-cobro.test.ts`: 2 archivos, 16 de 16.
- `pnpm --filter @capabase/estructura exec vitest run src/contenedores/cierre5-integracion.test.tsx`: 1 archivo, 3 de 3.
- `pnpm typecheck`: código 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md`: código 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- **[probador-rojo] `cierre5-integracion.test.ts:48`, `no-explicit-any` en `llamar`.** Es un archivo del candado, así que no lo toqué. El probador-rojo lo arregló en `2465055`: dejó `llamar` genérico (`async <T = Record<string, unknown>>(…): Promise<T>`) como en `cierre4-integracion.test.ts`, y cada lectura declara su tipo en :133, :141, :159 y :185. Revisé el diff: no agrega `any` ni `eslint-disable` y no cambia ningún `expect`. Lo que pedía el pendiente sale bien: lint con 0 errores y 3 de 3 en verde (arriba).
- **[gate] repetir el gate completo y los cuatro revisores.** No es de esta etapa: corresponde a las etapas 4 y 5 de esta vuelta.

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- **CE1 de la tanda sigue en FALLA.** Lo causan `capa_estructura_sass/src/plataforma/contenedor.tsx`, `capa_estructura_sass/src/plataforma/controlador.ts` y `capabase_core/test/tareas-resumen-mensual.test.ts`, que vienen de los bloques 4 y 7. El aprobador ya lo descartó en `06-aprobacion.json`: antes de la auditoría, el director suma esas filas al §4 de `01-spec-RF-80.md` y `01-spec-RF-44.md`. No lo toco.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Una observación menor sobre el arreglo de la vuelta 2: en `:134`, `proposals.find(…)!` usa una aserción de no nulo. Si la propuesta faltara, el `expect(propuesta).toMatchObject(…)` de la línea siguiente igual falla con un mensaje claro, así que no oculta un rojo.
