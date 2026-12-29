# Pruebas · tarea 65 · bloque 4/9 (RF-64 validaciones cruzadas)

Estado: LISTA

## Cn → test
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1, C2, C3, C21, C22, C23, C24 | `capabase_core/test/cruces.test.ts` | `C1 ·` … `C24 ·` | `crossCheck exportado por src/server.ts: expected 'undefined' to be 'function'` |
| C4 | ídem | `C4 · tras leer…` y `C4 · los documentos que comparten un valor…` | `expected undefined to deeply equal [ 'precio' ]` · `expected [] to deeply equal [ Array(1) ]` |
| C5, C8 | ídem | `C5 ·`, `C8 ·` | `expected [] to have a length of 1 but got +0` |
| C6, C7 | ídem | `C6 ·`, `C7 ·` | `expected undefined to be '11.111.111-1'` (C7: `'22.222.222-2'`) |
| C9, C11 | ídem | `C9 ·`, `C11 ·` | `app.confirmFileIdentity: expected 'undefined' to be 'function'` |
| C10 | ídem | `C10 ·` | `expected undefined to be defined` |
| C12 | ídem | `C12 ·` | `expected undefined to deeply equal []` |
| C25 | ídem | `C25 ·` | `expected [] to have a length of 2 but got +0` |
| C14 | ídem | `C14 ·` | `api.confirmFileIdentity: expected 'undefined' to be 'function'` |
| C15, C16, C26 | `capausuario_nicho_juridico/lib/pack-cruces.test.ts` | `C15 ·`, `C16 ·`, `C26 ·` | `expected undefined to deeply equal {…}` · `crossCheck exportado por @capabase/core/server…` |
| C17, C18 | `capausuario_nicho_juridico/lib/cruces.test.ts` | `C17 ·`, `C18 ·` | `Cannot find module '/lib/cruces'` (módulo que la spec crea; comprobado que la ruta resuelve con un módulo vecino) |
| C27 | `capabase_core/test/solo-lectura.test.ts` | `C1 · C8 · cuenta suspendida…` (fila nueva, largo 27 → 28) | `expected [ …(27) ] to deeply equal [ …(28) ]` |

## Comandos y resumen
- `pnpm exec vitest run test/cruces.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` (en `capabase_core/`):
  fallan 19 de `cruces.test.ts` y 1 de `solo-lectura.test.ts` (20); `aislamiento.test.ts` 22/22 en verde (aún sin
  ruta ni caso nuevos).
- `pnpm exec vitest run lib/pack-cruces.test.ts lib/cruces.test.ts` (en `capausuario_nicho_juridico/`): 5 fallidos de 5.
- `pnpm typecheck`: `capabase_core` sin errores. El jurídico falla solo por `Cannot find module '@sentry/nextjs'` en
  4 archivos que no son míos (dependencia sin instalar en este contenedor); ningún error en mis archivos.

## Sin test mío
- **C13:** la spec pide `capabase_core/test/aislamiento/casos-cruces.ts`; el candado del probador lo niega (solo
  `*.test.ts`). **Lo crea el constructor** (no está en el candado), o la matriz quedará en rojo al agregar la fila en
  `RUTAS`. Exporta `casos` con un elemento: `clave: "POST jobs/:id/files/:archivo/confirm-identity"`, `tipo: "ajeno"`,
  `peticion: ({ A }) => ({ path: \`jobs/${A.jobId}/files/${A.fileId}/confirm-identity\`, body: { reason: "Motivo de prueba" } })`
  (forma de `casos-muestra.ts`). Se verifica con `pnpm exec vitest run test/aislamiento.test.ts`.
- **C19:** el nicho no tiene entorno DOM; se verifica con typecheck y los Grep de la spec.
- **C20:** se verifica con el Grep de la spec.

## Notas para el constructor
- `lib/cruces.ts` y lo que importe en ejecución usan rutas relativas (`./field-values`): el nicho no tiene
  configuración de vitest y el alias `@/` no resuelve en las pruebas (los `import type` sí se pueden).
- C12 (b): una operación guardada sin `crossChecks` ni `identityValue`, con los documentos de C1, no debe ganar avisos
  `cruce` ni `otra-persona` al corregir en la revisión, aunque se opte por releer los archivos.

## Candado
- `capabase_core/test/cruces.test.ts` (nuevo)
- `capabase_core/test/solo-lectura.test.ts` (fila y largo)
- `capausuario_nicho_juridico/lib/pack-cruces.test.ts` (nuevo)
- `capausuario_nicho_juridico/lib/cruces.test.ts` (nuevo)
