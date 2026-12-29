# Pruebas en rojo · #67 · bloque 5/8 (RF-81, RF-82) · vuelta 0

## RF-81 · envío a la notaría
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1-C3 | `capabase_core/test/envio-documento.test.ts` | «C1 · envío preparado…», «C2 · sin escritura aprobada…», «C3 · sin correo…» | `{"error":"Ruta no encontrada"}: expected 404 to be 200` |
| C4-C9 | ídem | «C4 · envía la escritura…» a «C9 · la admin también envía» | 404 «Ruta no encontrada» en lugar de 200 |
| C10-C14 | ídem | «C10 · el rol lector…» a «C14 · si el proveedor falla…» | 404 «Ruta no encontrada» en lugar de 403, 404 con su texto, 409, 400 y 502 |
| C22 | ídem | «C22 · sin términos del rubro en lo común» | `capabase_core/src/engine/envio.ts existe: expected false to be true` |
| C15, C16 | `capabase_core/test/correo.test.ts` | «RF-81 · C15 · brevo con adjunto», «RF-81 · C16 · webhook con adjunto» | `expected undefined to deeply equal [ { …(2) } ]` |
| C17 | ídem | «RF-81 · C17 · consola sin el contenido del adjunto» | pasa hoy (guarda de regresión) |
| C18 | `capabase_core/test/aislamiento.test.ts` | casos `ajeno` de las dos rutas; «C1 · RUTAS…» y «C4 · una ruta con sesión sin caso…» | `GET jobs/:id/send: expected undefined to be true`; casos sin ruta |
| C19 | `capabase_core/test/solo-lectura.test.ts` | «C1 · C8 · …» (43 rutas) y «RF-81 · C19 · RF-82 · C12 · …» | la tabla trae rutas que `RUTAS` no tiene |
| C20 | `capausuario_nicho_juridico/tests/envio-notaria.test.ts` y `tests/mantenedores-completos.test.ts` | «C20 · mantenedor Notarías…», «C10 · mantenedores del nicho» | la lista de mantenedores no trae `notarias` |
| C21 | `capausuario_nicho_juridico/tests/envio-notaria.test.ts` | «C21 · la escritura aprobada se envía a la notaría» | `Error: El mantenedor no existe` |

## RF-82 · correcciones que se repiten
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1-C10 | `capabase_core/test/equivalencias.test.ts` | «C1 · tres correcciones…» a «C10 · rol, propuesta ajena…» | `GET equivalences`: 404 «Ruta no encontrada» en lugar de 200 |
| C13 | ídem | «C13 · la baja de la empresa…» | los registros de la empresa dada de baja siguen |
| C14 | ídem | «C14 · sin términos del rubro en lo común» | `equivalencias.ts existe: expected false to be true` |
| C22-C24 | ídem | «C22 · …», «C23 · …», «C24 · …» | 404 «Ruta no encontrada» |
| C25 | ídem | «C25 · la retención borra lo no aceptado…» | la purga no borra ningún registro |
| C11 | `capabase_core/test/aislamiento.test.ts` | «RF-82 · C11 · A ve su equivalencia…», casos de las 5 rutas, «C7 · ningún listado de B…» | 404 en `GET equivalences/accepted`; casos sin ruta |
| C12 | `capabase_core/test/solo-lectura.test.ts` | «C1 · C8 · …» y «RF-81 · C19 · RF-82 · C12 · …» | rutas que `RUTAS` no tiene |
| C15, C16 | `capausuario_nicho_juridico/tests/equivalencias.test.ts` | «C15 · nombres, deslindes…», «C16 · la profesión corregida tres veces…» | `expected [] to deeply equal [...]`; `GET equivalences` 404 (las lecturas previas ya pasan) |

## Comandos
- En `capabase_core`: `pnpm exec vitest run test/envio-documento.test.ts test/equivalencias.test.ts test/correo.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts` → **43 fallidos, 47 pasados** (90).
- En `capausuario_nicho_juridico`: `pnpm exec vitest run tests/envio-notaria.test.ts tests/equivalencias.test.ts tests/mantenedores-completos.test.ts` → **5 fallidos, 6 pasados** (11).
- `pnpm typecheck`: sin errores en los tests. El nicho jurídico falla por `Cannot find module '@sentry/nextjs'` en 4 archivos de la app (dependencia sin instalar en esta máquina; no es de este bloque).

## Sin test (comando de la spec)
El nicho no monta componentes con vitest; el SDK y el contrato tienen su verificación por `rg` en la spec.
- RF-81 C23-C26: `rg` sobre `components/app/enviar-documento.tsx` y la página de la operación, más capturas a 375 px.
- RF-82 C17-C20 y C26-C28: `rg` sobre `field-row.tsx`, `equivalence-proposals.tsx`, `equivalencias-guardadas.tsx` y sus páginas, más capturas.
- RF-82 C21: `rg` sobre `client.ts` y `CONTRATO-UI.md`. Igual para `api.prepareSend` y `api.sendOutput` (RF-81).

## Para el constructor y el director
- **`casos-envio.ts` y `casos-equivalencias.ts` (§4 de las specs):** el candado del probador no deja escribir un `.ts` que no sea test. Los casos, la siembra y la foto quedaron en `aislamiento.test.ts`. No hace falta crearlos (si se crean, las claves repetidas se ignoran). Choca con «no tocar `aislamiento.test.ts`» de RF-81; RF-82 lo manda tocar igual.
- **Siembra de aislamiento:** inserta registros de `equivalencias` con la forma de S9 en la empresa A; su pack declara `equivalences: { exclude: [] }`.
- **RF-81 · C8, premisa falsa de la spec:** `GeneratedOutput.hash` es el sha256 del texto del Word (`generateOne`), no de sus bytes. El test compara los bytes del adjunto con el archivo guardado en `salida.path`, y el sha256 de su texto con `salida.hash`.
- **Conteo de solo lectura:** la base era 39 (no 38); con las 4 rutas nuevas son 43.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/envio-documento.test.ts` (nuevo)
- `capabase_core/test/equivalencias.test.ts` (nuevo)
- `capabase_core/test/correo.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capausuario_nicho_juridico/tests/envio-notaria.test.ts` (nuevo)
- `capausuario_nicho_juridico/tests/equivalencias.test.ts` (nuevo)
- `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts`
