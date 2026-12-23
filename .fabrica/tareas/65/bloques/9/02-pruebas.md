# Pruebas · tarea 65 · bloque 9/9 · INT-1 (integración) · vuelta 1

## Resultado
**Ningún criterio quedó en rojo.** Los bloques 1 a 8 ya cumplen C1–C16 y C20: las pruebas de integración pasan a la
primera. No hay comportamiento faltante que construir; las dos filas condicionales de §4 (`lib/pack.ts` y
`plantillas/matrices.ts`) no necesitan cambio (C11 y C20 en verde: `ESCRITURA_DERIVED_TAGS` ya declara las etiquetas de
los dos compradores, el fiador y el mandatario, y ninguna `_palabras` sale en `extraTags`).

## Cn → prueba
N = `capabase_core/test/integracion-escritura.test.ts` · M = `capabase_core/test/cobro-mercadopago.test.ts` ·
J = `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts`

| Cn | Archivo | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | N | C1 · el tipo corregido a mano entra al cruce de documentos | no falla |
| C2 | N | C2 · cruce y nivel usan la misma igualdad | no falla |
| C3 | N | C3 · la página sin leer y la página del dato salen del mismo PDF | no falla |
| C4 | N | C4 · roles y empresa en las rutas nuevas de la tanda | no falla |
| C5 | N | C5 · RUTAS final de la tanda (más comando y dos `grep`, abajo) | no falla |
| C6 | M | #65 INT-1 · C6 · con la suscripción cancelada en el proveedor, reanudar y contratar responden lo mismo en impago, en mora y activa | no falla |
| C7 | J | C7 · de la ODE a la escritura archivada | no falla |
| C8 | J | C8 · la segunda escritura del mismo comprador sale con los dos compradores en su carpeta | no falla |
| C9 | J | C9 · los certificados del segundo comprador se cruzan entre sí y no son de otra persona | no falla |
| C10 | J | C10 · el segundo comprador se busca y se muestra en la lista | no falla |
| C11 | J | C11 · las etiquetas nuevas de la escritura no faltan ni sobran al subir una matriz | no falla |
| C12 | J | C12 · la propuesta reconoce el proyecto por el RUT del vendedor | no falla |
| C13 | J | C13 · el lote crea en una carpeta propia y lo ilegible queda fuera | no falla |
| C14 | J | C14 · el correo de insumos sale de la mutuaria y del tipo corregido | no falla |
| C15 | J | C15 · los enlaces de la tanda llevan a pantallas que existen | no falla |
| C16 | J | C16 · las pantallas de la tanda piden sesión | no falla |
| C20 | J | C20 · la escritura declara las etiquetas derivadas de los dos compradores, el fiador y el mandatario | no falla |

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/integracion-escritura.test.ts test/cobro-mercadopago.test.ts`
  → 70 pasadas, 0 fallidas.
- `cd capausuario_nicho_juridico && pnpm exec vitest run tests/cierre3-integracion.test.ts` → 11 pasadas, 0 fallidas.
- `pnpm typecheck` → los 4 paquetes en `Done`, sin errores.
- C5: `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/solo-lectura.test.ts` → 29 pasadas,
  código 0; los dos `grep -c` imprimen `1` y `1`.
- C18: el `rg` no imprime nada (código 1) y el `git diff origin/dev...HEAD --stat` del nicho genérico no imprime nada.
- C19: el primer comando imprime `0` y el segundo nada.

## Cn sin prueba de vitest
- **C17** (ocho comandos: pruebas, tipos y build de toda la tanda): se mide con esos comandos y su código de salida; lo
  corre el gate. Aquí solo se corrió `pnpm typecheck`.
- **C18 y C19:** son comandos (`rg` y `git diff`); medidos arriba. Se repiten al cerrar el bloque.

## Candado (archivos de test creados o tocados; el constructor no los edita)
- `capabase_core/test/integracion-escritura.test.ts` (creado)
- `capabase_core/test/cobro-mercadopago.test.ts` (modificado: solo el `describe` «#65 INT-1» al final)
- `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` (creado)
