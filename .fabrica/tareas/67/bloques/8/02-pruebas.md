# Pruebas · tarea 67 · bloque 8/8 (INT-1, integración) · vuelta 2

## Vuelta 2 · pendiente del aprobador
El gate caía en lint por `Promise<any>` del ayudante `llamar` en
`capausuario_nicho_juridico/tests/cierre5-integracion.test.ts`. Ahora es genérico, como en
`cierre4-integracion.test.ts`, y cada lectura declara su tipo. No cambia lo que afirma ningún caso; no hay `any` ni
`eslint-disable`. No se agregan casos ni hay rojo nuevo: la tabla de abajo sigue igual.

Medido (2026-12-26):
- En `capausuario_nicho_juridico`: `pnpm exec eslint` → 0 errores, 7 avisos (uno en este archivo, `_m` sin usar, igual que
  en el precedente).
- En `capausuario_nicho_juridico`: `pnpm exec vitest run tests/cierre5-integracion.test.ts` → 3 pasados, 0 fallidos.
- `pnpm typecheck` en la raíz → 0 errores.

El segundo pendiente (repetir el gate y los cuatro revisores) no es de esta etapa.

## Vuelta 1
**No hay rojo.** Los bloques 1 a 7 ya están construidos y las 22 pruebas nuevas pasan con el código actual. No queda
nada para que el constructor ponga en verde. Los fallos vistos al escribirlas fueron errores de la propia prueba
(dato que faltaba, texto del 402, login sin términos) o criterios de la spec que no se pueden cumplir como están
escritos (abajo). No se hizo mutación del código para probar que cada caso falla sin su comportamiento.

## Cn → test

A = `capabase_core/test/integracion-cierre5.test.ts` · B = `capabase_core/test/integracion-cierre5-cobro.test.ts` ·
C = `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` ·
D = `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts`

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | A | C1 · la cola no reintenta una generación que terminó con la carpeta caída | pasa |
| C2 | A | C2 · la carpeta conectada separa la falla del proveedor del acceso vencido | pasa |
| C3 | A | C3 · la noche no saca nada de la app y lo aprobado llega a OneDrive | pasa |
| C4 | A | C4 · la carpeta vigilada interna deja borradores que la noche lee | pasa |
| C5 | A | C5 · con OneDrive la carpeta vigilada solo lee y la baja deja lo del cliente | pasa |
| C6 | A | C6 · la baja de la empresa se lleva lo de cada bloque | pasa |
| C7 | A | C7 · la retención borra fuera lo propio y las equivalencias no aceptadas | pasa |
| C8 | B | C8 · con Flow se contrata, se cobra en CLP, se cancela y no se reanuda | pasa |
| C9 | B | C9 · con Lemon Squeezy se contrata, se cobra en USD, se cancela y se reanuda | pasa |
| C10 | A | C10 · roles, empresa y cuenta en las rutas de la tanda | pasa |
| C11 | B | C11 · roles y notificaciones ajenas con Flow y Lemon Squeezy | pasa |
| C12 | C | C12 · carpeta, carpeta vigilada y facturación en la página de la empresa | pasa |
| C14 | A | C14 · la vista previa nocturna no se envía y lo aprobado sí | pasa |
| C15 | A | C15 · los correos de la tanda con sus asuntos y enlaces | pasa |
| C16 | D | C16 · la profesión corregida tres veces llega a la escritura que se envía a la notaría | pasa |
| C17 | D | C17 · sin la ODE no entra a la noche y dice cuál falta | pasa |
| C18 | D | C18 · los enlaces de la tanda llevan a pantallas que existen y las compartidas conservan cada bloque | pasa |
| C19 | B | C19 · la vuelta de Flow y de Lemon Squeezy lleva a Plan y facturación | pasa |
| C20 | C | C20 · Plan y facturación con Flow y con Lemon Squeezy, y el detalle de la consola | pasa |
| C21 | C | C21 · los rótulos de los avisos nuevos son sus asuntos | pasa |
| C23 | A | C23 · rutas, tareas y avisos finales de la tanda | pasa |
| C25 | B | C25 · cada proveedor se elige por sus variables y solo Flow declara que no reanuda | pasa |

## Comandos y resumen
- `pnpm --filter @capabase/core exec vitest run test/integracion-cierre5.test.ts test/integracion-cierre5-cobro.test.ts`
  → 16 pasados, 0 fallidos (2 archivos).
- En `capa_estructura_sass`: `pnpm exec vitest run src/contenedores/cierre5-integracion.test.tsx` → 3 pasados.
- En `capausuario_nicho_juridico`: `pnpm exec vitest run tests/cierre5-integracion.test.ts` → 3 pasados.
- `pnpm typecheck` en la raíz: 0 errores (antes hizo falta `pnpm install --frozen-lockfile`: faltaba `@sentry/nextjs`).

## Cn sin test (se miden con comandos; medidos en esta pasada)
- **C13:** `vitest run test/aislamiento.test.ts test/solo-lectura.test.ts` → 36 pasados;
  `grep -c "toHaveLength(43)" capabase_core/test/solo-lectura.test.ts` → `1`.
- **C22:** `test` de core (1462), estructura (336), jurídico (172) y genérico (14) en verde; `pnpm typecheck` sin
  errores; `pnpm build` código 0. Las suites corrieron antes del último ajuste a C3, repetido después solo en sus dos
  archivos del núcleo.
- **C24:** el primer `git diff … | grep -ciE` imprime `0`; los dos `--stat` no imprimen nada.

## Donde la prueba se aparta de la letra de la spec
- **C14:** `outputs[0].hash` es el sha256 del **texto** del Word, no de sus bytes (igual que
  `envio-documento.test.ts`). Se mide así.
- **C17:** `POST jobs` exige elegir la mutuaria («Elige mutuaria»), así que la operación «sin mutuaria» se deja así
  quitando la selección del registro. La habilitación se escribe en el `store` (la ruta del operador la miden C3 y C9).
- **C3:** durante la aprobación se acepta, además de la subida de la salida, la creación de sus carpetas.

## Lo que las pruebas fijan y la spec no dice
- La ronda se corre con `app.carpetaVigilada.ronda(new Date())` (miembro privado).
- El simulador de OneDrive se importa de `capabase_core/test/carpeta-contrato.test.ts`.

## Candado (el constructor no los edita)
- `capabase_core/test/integracion-cierre5.test.ts`
- `capabase_core/test/integracion-cierre5-cobro.test.ts`
- `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx`
- `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts`
