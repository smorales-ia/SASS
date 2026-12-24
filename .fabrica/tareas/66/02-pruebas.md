# Pruebas en rojo · tarea 66 · bloque 2/7 (RF-68)

Vueltas 0 y 2. Datos inventados o de las muestras ficticias; MemoryStore, carpeta temporal y `LocalGateway`.

## Criterio → test

### Núcleo (`capabase_core/test/cotejo.test.ts`, nuevo)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · lista de datos a cotejar y su omisión» | `compareFieldList is not a function` |
| C2 | «C2 · el ítem elegido define qué se coteja» | `expected ['cliente.rut','precio','credito'] to deeply equal ['precio']` |
| C3 | «C3 · un RUT dentro de otro no calza» | `Cannot find module '/src/engine/cotejo'` (la spec lo crea) |
| C4 | «C4 · un monto dentro de otro no calza» | ídem |
| C5 | «C5 · una fecha exige igualdad exacta» | ídem |
| C6 | «C6 · un nombre parcial no calza» | ídem |
| C7 | «C7 · una opción calza solo como palabra entera» | ídem |
| C8 | «C8 · lo que dice la IA se comprueba en el documento» | ídem |
| C9 | «C9 · lo no comprobado nunca da visto bueno» | `"cliente.rut": "match"` donde se espera `"unreadable"` |

### Nicho jurídico
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C10 | `tests/cotejo-por-mutuaria.test.ts` (nuevo) | «C10 · lista por omisión y campo de la mutuaria» | 16 claves contra 25 |
| C11 | ídem | «C11 · la mutuaria de la operación elige los datos» | 13 ítems donde se esperan `comprador.rut` y `precio` |
| C14 | ídem | «C14 · una coincidencia parcial ya no calza» | `expected 'match' not to be 'match'` (el RUT con un dígito delante) |
| C12 | `lib/insumos.test.ts` | «C19 · Mutuarias trae el campo de insumos exigidos» | falta `datosCotejo` en la lista |
| C13 | `tests/flujo-escritura.test.ts` | «C25 · sin matriz vigente no genera y con la matriz de la mutuaria sí» | `resolucion.fecha`: `expected undefined to be 'unreadable'` |

C13 nombra además `tests/informe-final.test.ts` y `lib/segundo-comprador.test.ts`: no se tocan y hoy pasan.

## Comandos corridos
- `pnpm --filter @capabase/core exec vitest run test/cotejo.test.ts` → 0 pasados · 9 fallidos.
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cotejo-por-mutuaria.test.ts tests/flujo-escritura.test.ts lib/insumos.test.ts tests/informe-final.test.ts lib/segundo-comprador.test.ts`
  → 22 pasados · 5 fallidos (3 archivos en rojo, los 2 que no se tocan en verde).
- `pnpm --filter @capabase/core exec tsc --noEmit` (vía `pnpm typecheck`) y `pnpm --filter capausuario_nicho_juridico typecheck`:
  solo errores de lo que la spec crea (`engine/cotejo`, `CompareConfig.fieldsBy`, `compareFieldList` y `compareFieldsFor`
  en el SDK), todos en los tests nuevos. No deben quedar al construir. `pnpm typecheck` se detiene en el núcleo, por eso
  el jurídico se corrió aparte.

## Vuelta 2 (pendientes [probador-rojo] del aprobador)

Rojo medido sobre el código de 13516dc (los commits posteriores solo traen informes).

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C3 · C7 (RF-68 (b)) | `capabase_core/test/cotejo.test.ts` | «C3 · lector por rótulo: RUT y opción a medias no calzan» | `expected [ 'RUT: 911.111.111-1', …(3) ] to deeply equal []` (los 4 textos dan `match`) |
| C10 · C16 (RF-68 (a)) | `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` | «C16 · la elección de las 25 claves se guarda entera» | se guarda cortado en `…comprador2.regimen,fiador.nom` |

Comandos corridos:
- `pnpm --filter @capabase/core exec vitest run test/cotejo.test.ts` → 9 pasados · 1 fallido.
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cotejo-por-mutuaria.test.ts` → 3 pasados · 1 fallido.
- `pnpm typecheck` → sin errores en todos los paquetes.

En cada caso las aserciones posteriores a la que falla (gemelos de presencia, `compareFieldsFor` y la clave fuera de la
lista) no se ejecutan hoy.

## Sin test
- **C15** (texto «Revísalo tú»): el nicho no tiene pruebas de componentes. Se verifica con las dos búsquedas `rg` del criterio.
- **C16** (casillas de `datosCotejo`): mismo motivo. Se verifica con las tres búsquedas `rg` del criterio y la lectura del
  componente.

## Para el constructor
- `compareItem`, `compareFieldList` y `compareFieldsFor` con las firmas de la spec §5. El test carga
  `src/engine/cotejo` de forma dinámica (comprobado: con un módulo existente sí resuelve).

## Candado (el constructor no los edita)
- `capabase_core/test/cotejo.test.ts`
- `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts`
- `capausuario_nicho_juridico/lib/insumos.test.ts`
- `capausuario_nicho_juridico/tests/flujo-escritura.test.ts`
