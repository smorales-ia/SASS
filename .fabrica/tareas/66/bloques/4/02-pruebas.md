# Pruebas en rojo · tarea 66 · bloque 4/7 · RF-72

Estado: LISTO

Abreviaturas: `N/` = `capabase_core/test/` · `E/` = `capa_estructura_sass/src/` · `J/` = `capausuario_nicho_juridico/`.
«404» = `{"error":"Ruta no encontrada"}: expected 404 to be 200`.

## Cn → test
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `N/plazos.test.ts` | C1 · sin fechas guardadas, los tipos del pack salen vacíos | 404 |
| C2–C6 | idem | C2 … C6, con los nombres de la spec | 404 |
| C7 | idem | C7 · días de aviso por empresa | `diasAvisoVencimiento exportada por el núcleo: expected 'undefined' to be 'function'` |
| C21 | idem | C21 · sin términos del rubro en lo común | `expected [ 'tareas/vencimientos.ts' ] to include 'plazos/plazos.ts'` |
| C8 | `N/tareas-vencimientos.test.ts` | C8 · vencimientos es una tarea diaria con candado | `TAREAS` no contiene `vencimientos` |
| C9–C11 | idem | C9 · … · C10 · … · C11 · …, con los nombres de la spec | 404 (`PUT jobs/:id/plazos`) |
| C12 | idem | C12 · el correo de vencimiento se puede apagar | `expected undefined to match object { apagable: true, … }` |
| C5 | `N/solo-lectura.test.ts` | C1 · C8 · cuenta suspendida… | `expected [ …(35) ] to deeply equal [ …(36) ]` |
| C22 | `N/aislamiento.test.ts` | C1, C4 y C7 de la matriz (FileStore y PostgresStore) | `GET jobs/:id/plazos: expected undefined to be true` · casos sin ruta · `GET plazos/proximos` 404 |
| C13–C16 | `E/marco/plazos-operacion.test.tsx` | C13 … C16, con los nombres de la spec | `Failed to resolve import "./plazos-operacion"` (lo crea la spec) |
| C17, C18 | `E/marco/proximos-vencimientos.test.tsx` | C17 · … · C18 · … | `Failed to resolve import "./proximos-vencimientos"` (lo crea la spec) |
| C19 | `E/contenedores/configuracion/pagina-empresa.test.tsx` | C19 · días de aviso de la empresa | `Unable to find a label with the text of: Días de aviso` |
| C20 | idem | C20 · sin plazos o sin admin no hay bloque | ya pasa: es una ausencia; su gemelo de presencia es C19 |
| C23 | `J/lib/pack-plazos.test.ts` | C23 · tipos de plazo del nicho jurídico | `expected undefined to deeply equal [ Array(3) ]` |

Los casos que caen en su primera aserción (404 o módulo ausente) no han ejecutado el resto.

Listas fijas puestas al día (fallan hasta que existan la tarea y el evento):
`N/tareas.test.ts`, `N/tareas-hora.test.ts`, `N/avisos-catalogo.test.ts`, `N/avisos-preferencias.test.ts`,
`N/avisos-textos.test.ts`, `N/integracion-cuentas.test.ts`. En `N/respaldo.test.ts` y `N/registro-errores.test.ts` el
ajuste ya pasa hoy.

## Comandos corridos
- `cd capabase_core && pnpm exec vitest run test/plazos.test.ts test/tareas-vencimientos.test.ts test/tareas.test.ts test/tareas-hora.test.ts test/respaldo.test.ts test/registro-errores.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/avisos-textos.test.ts test/integracion-cuentas.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts`
  → 12 archivos (10 en rojo, 2 en verde); 152 casos: 104 pasados, 48 fallidos.
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/plazos-operacion.test.tsx src/marco/proximos-vencimientos.test.tsx src/contenedores/configuracion/pagina-empresa.test.tsx`
  → 3 archivos en rojo (2 no cargan); 6 casos: 5 pasados, 1 fallido.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/pack-plazos.test.ts` → 1 fallido.
- `pnpm typecheck` por paquete: `capabase_core` y `capausuario_nicho_generico` sin errores; `capa_estructura_sass` solo los
  dos `TS2307` de los módulos que crea la spec; `capausuario_nicho_juridico` solo `TS2307 '@sentry/nextjs'` en 4 archivos
  que no son de este bloque (la dependencia no está instalada en este contenedor).

## Vuelta 2 · pendientes del aprobador (correcciones de tests)
No hay casos nuevos en rojo: eran dos listas escritas a mano que quedaron sin poner al día; el código ya existe.

| Cn | Archivo | Caso | Cambio | Fallaba con |
|---|---|---|---|---|
| RF-72 · C8 | `N/tareas.test.ts` | C3 · la primera corrida corre todo y deja el candado | suma `vencimientos:2026-11-20` | lista de 9 ids contra 8 esperados (`04-gate.json`) |
| RF-72 · C12 | `N/integracion-cuentas.test.ts` | C7 · catálogo, textos y preferencias dicen lo mismo | suma `vencimiento_proximo` a las apagables | 6 eventos contra 5 esperados (`04-gate.json`) |

En `capabase_core/`:
- `pnpm exec vitest run test/tareas.test.ts test/integracion-cuentas.test.ts` → 38 pasados, 0 fallidos.
- `pnpm exec vitest run` → 99 archivos, 1209 pasados, 0 fallidos.
- `pnpm typecheck` → sin errores.

## Criterios sin test
- C5 (grep), C11 (grep), C21: además del caso, el comando de la spec.
- C23 (montaje en `inicio/page.tsx` y `operaciones/[id]/page.tsx`): el nicho no monta páginas con vitest; Grep de la spec.
- C24: Grep de la spec (`vencimiento_proximo.*Una fecha de vencimiento se acerca` en `etiquetas-avisos.ts`).

## Lo que las pruebas suponen (para el constructor)
- Componentes: `PlazosOperacion({ jobId, puedeEditar })` y `ProximosVencimientos({ hrefOperacion })`.
- SDK: `api.jobPlazos(id)` → `{ plazos }`; `api.saveJobPlazos(id, lista)` (la lista como segundo argumento) → `{ plazos }`;
  `api.proximosVencimientos()` → `{ items }`. Cuerpo del `PUT`: `{ plazos: [...] }`.
- Fila de una fecha agregada: `{ id, nombre, fecha }`, sin la clave `tipo`; fila de un tipo: `{ id, tipo, nombre, fecha }`.
- C3, literal: repetir el cuerpo de C2 (la agregada sin `id`) no agrega otra fila ni evento, y conserva su `id`.
- C11: la línea de `console.error` contiene «vencimiento» y no lleva correos ni nombres.
- `diasAvisoVencimiento` se exporta desde `capabase_core/src/index.ts` (además del SDK de §4).
- En Empresa, el campo «Días de aviso» y su «Guardar» van en el mismo `form`; los ajustes salen de `session.org.settings`.

## Fuera de §4 de la spec (lo exige la suite, avisado)
`N/avisos-textos.test.ts`, `N/integracion-cuentas.test.ts`, `N/respaldo.test.ts` y `N/registro-errores.test.ts` comparan
listas exactas de eventos o de tareas y la spec no los nombra. Solo se les sumó `vencimiento_proximo` o `vencimientos`.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/plazos.test.ts` (nuevo)
- `capabase_core/test/tareas-vencimientos.test.ts` (nuevo)
- `capabase_core/test/tareas.test.ts`
- `capabase_core/test/tareas-hora.test.ts`
- `capabase_core/test/respaldo.test.ts`
- `capabase_core/test/registro-errores.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capa_estructura_sass/src/marco/plazos-operacion.test.tsx` (nuevo)
- `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx` (nuevo)
- `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`
- `capausuario_nicho_juridico/lib/pack-plazos.test.ts` (nuevo)
