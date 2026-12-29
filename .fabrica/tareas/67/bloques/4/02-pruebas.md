# Pruebas en rojo · tarea 67 · bloque 4/8 · RF-80 trabajo nocturno

Vuelta 0. Spec: `01-spec.md` (C1 a C27; C25 es de comando).

## Cn → test → falla con

Archivos: **TN** = `capabase_core/test/trabajo-nocturno.test.ts` · **UI** = `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` ·
**CO** = `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` · **PA** = `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` ·
**PK** = `capausuario_nicho_juridico/lib/pack-noche.test.ts` · **DP** = `capausuario_nicho_juridico/components/app/document-preview.test.tsx`.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | TN | C1 · apagado por omisión | `expected 404 to be 200` (`GET night` no existe) |
| C2 | TN | C2 · el operador lo habilita con motivo | `expected 404 to be 400` |
| C3 | TN | C3 · un admin no lo habilita | `GET night: expected 404 to be 200` |
| C4 | TN | C4 · marcar, ordenar y quitar | `PUT night: expected 404 to be 200` |
| C5 | TN | C5 · con insumos faltantes no entra y dice cuáles | `PUT night: expected 404 to be 200` |
| C6 | TN | C6 · rol, cuenta suspendida y aislamiento | `lector PUT night: expected 404 to be 403` |
| C7 | TN | C7 · Ahora procesa la lista en su orden | `PUT night: expected 404 to be 200` |
| C8 a C17, C27 | TN | un caso por Cn | `PUT night: expected 404 to be 200` |
| C18 | PK | C18 · insumos exigidos que faltan | `el pack declara missingInputs: expected undefined to be type of 'function'` |
| C19 a C22 | UI | un caso por Cn | `Failed to resolve import "./trabajo-nocturno"` (la spec crea el módulo) |
| C23 | CO | C23 · el operador habilita desde la consola | `Unable to find role="menuitem" and name "Habilitar trabajo nocturno"` |
| C24 | DP | C24 · marca en cada página | `expected +0 to be 3` |
| C26 | PA | C26 · rótulo del resultado de la noche | `Unable to find an element with the text: Resultado de la noche` |

RO-99 y aislamiento, en rojo hasta que existan la tarea `noche`, el aviso `resumen_noche` y las 4 rutas: `aislamiento.test.ts`
(C4 y C7, en los dos almacenes), `tareas.test.ts`, `tareas-hora.test.ts`, `avisos-catalogo.test.ts`, `avisos-textos.test.ts`,
`avisos-preferencias.test.ts` e `integracion-cuentas.test.ts`. `registro-errores`, `respaldo`, `integracion-cierre4` y
`tareas-resumen-mensual` siguen en verde: su cambio solo evita que `noche` los rompa.

## Cn sin test
- **C25** (comandos, no vitest): los cuatro de la spec. Corridos hoy: `0`, `0`, `0`, `0` (los tres primeros deben pasar a 1 o
  más; el cuarto debe seguir en 0).

## Comandos corridos
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/trabajo-nocturno.test.ts test/aislamiento.test.ts test/tareas.test.ts test/tareas-hora.test.ts test/registro-errores.test.ts test/respaldo.test.ts test/integracion-cierre4.test.ts test/tareas-resumen-mensual.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/integracion-cuentas.test.ts`
  → 8 archivos fallidos, 4 pasados · **46 fallidos, 113 pasados** (159).
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/trabajo-nocturno.test.tsx src/plataforma/trabajo-nocturno.test.tsx src/contenedores/configuracion/pagina-avisos.test.tsx`
  → 3 archivos fallidos · **2 fallidos, 3 pasados**; UI no carga (4 casos sin correr).
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/pack-noche.test.ts components/app/document-preview.test.tsx` → **2 fallidos**.
- `pnpm typecheck` → núcleo sin errores; capa estructural, un solo error: `trabajo-nocturno.test.tsx: TS2307 Cannot find module
  './trabajo-nocturno'`. `tsc --noEmit` en los dos nichos, sin errores.

## Lo que las pruebas dan por hecho (para el constructor)
- **Saltos de página en la vista previa (C9):** hoy `docxToBlocks` los pierde (`render/blocks.ts`, `htmlToBlocks` solo lee
  `h`, `p`, `ul`, `ol` y `table`). La prueba exige que la vista previa conserve el `pagebreak` de la plantilla y repita el
  `notice` después.
- **`PUT night` conserva `marcadaPor` de lo que ya estaba en la lista (C16):** sin eso, quien reordena o agrega una
  operación se quedaría con las de otro y el correo iría a la persona equivocada.
- La respuesta de `GET jobs/:id/night-preview` puede ser una lista de bloques o `{ blocks }`.
- C7 espía `app.cola.encolar`: «Ahora» encola por la cola de RF-79, primero B y después A.
- C10 espía `app.carpetas.efectiva` (no debe llamarse) y `app.storage.put`.
- C16 espía `app.avisos.emitir` después de construir el motor: `emitir("resumen_noche", { orgId, uid, periodo: "AAAA-MM-DD",
  listas, alertas, noProcesadas, enlace, … })`.
- La corrida nocturna entra por `app.tareas.correr(ahora)` y el resumen trae `noche` como `corrida` también de día.
- C18: `missingInputs(job, catalogos)` recibe `catalogos` con la forma de `RenderContext.catalogs`.
- UI: `BotonParaLaNoche` recibe `jobId`; `ParaLaNoche` y `ResultadoNoche` no exigen props (`ResultadoNoche` puede aceptar
  `hrefOperacion`). Las tres leen por el SDK (`/api/night…`); las pruebas simulan `fetch`.
- C23: `DetalleEmpresa` llama al SDK por sí mismo (no hay prop nueva: `contenedor.tsx` no está en §4) y cambia su rótulo
  tras el éxito sin recargar la página. El botón de confirmar es el `submit` del diálogo.
- C24: `document-preview.test.tsx` transpila el componente con `typescript` y solo resuelve `react/jsx-runtime` y
  `@/lib/utils`; un `import` de valor nuevo en `document-preview.tsx` la rompe.

## Diferencias con la spec
- §4 pide agregar `noche` en `tareas.test.ts:402`. No se hizo: esa lista es la del arranque, que corre solo las diarias, y
  `noche` es horaria.
- `capabase_core/test/tareas-resumen-mensual.test.ts` no está en §4 y medía que `resumen_mensual` fuera la última tarea:
  con `noche` al final quedaría en rojo. Se cambió a «la contiene» (RO-99). CE1 lo va a marcar fuera de §4.
- `avisos-preferencias.test.ts:130` (apagables 10 → 11) y `:230` (27 → 28): el `:130` está en §2 y no en §4.

## Vuelta 2 (pendientes `[probador-rojo]` de `06-aprobacion.json`, vuelta 1)
Solo se corrigieron expectativas de pruebas que contradecían la spec (`noche` es horaria; `resumen_noche` va a `usuario` y su
texto lo mide `trabajo-nocturno.test.ts`). La construcción ya existe, así que aquí el resultado esperado es verde, no rojo.

| Cn (prueba vieja) | Archivo | Cambio |
|---|---|---|
| RF-28 · C4 | `tareas.test.ts` | a las 16:10 corren las horarias (`avisos` y `noche`), una vez cada una; las diarias, saltadas |
| RF-28 · C11 | `tareas.test.ts` | la primera llamada da «corrida» en las horarias |
| RF-28 · C5 | `tareas-hora.test.ts` | `DIARIAS.length + 4` registros |
| RF-28 · C6 | `tareas-hora.test.ts` | suma los `noche:<día>T<HH>` de las 12 horas |
| RF-28 · C10 | `tareas-hora.test.ts` | `noche` también en 2 llamadas |
| RF-29 · C2 | `avisos-catalogo.test.ts` | `resumen_noche` en la lista `usuario` |
| RF-30 · C2 | `avisos-textos.test.ts` | `resumen_noche` fuera del recorrido, con su comentario |

- `cd capabase_core && TZ=UTC pnpm exec vitest run test/tareas.test.ts test/tareas-hora.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts`
  → 4 archivos pasados · **58 pasados, 0 fallidos**.
- `pnpm typecheck` → sin errores en los 4 paquetes.
- Candado: sin archivos nuevos; los 4 tocados ya estaban en la lista.

## Candado
- `capabase_core/test/trabajo-nocturno.test.ts` (nuevo)
- `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` (nuevo)
- `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` (nuevo)
- `capausuario_nicho_juridico/lib/pack-noche.test.ts` (nuevo)
- `capausuario_nicho_juridico/components/app/document-preview.test.tsx` (nuevo)
- `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx`
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/tareas.test.ts`
- `capabase_core/test/tareas-hora.test.ts`
- `capabase_core/test/tareas-resumen-mensual.test.ts`
- `capabase_core/test/registro-errores.test.ts`
- `capabase_core/test/respaldo.test.ts`
- `capabase_core/test/integracion-cierre4.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`

## Vuelta 3 (pendiente `[probador-rojo]` de `06-aprobacion.json`, vuelta 2)
C23 daba por hecho que la pantalla llama al SDK, lo que la skill `stack-app` prohíbe (componentes por props; gana sobre §4).
Reemplaza la línea «C23» de «Lo que las pruebas dan por hecho»: `DetalleEmpresa` recibe `onTrabajoNocturno({ habilitado,
motivo }) => Promise<void>` y cambia el rótulo cuando la promesa resuelve. El test le pasa la llamada al SDK y conserva sus
aserciones; suma que la prop se llama una vez con `{ habilitado: true, motivo: "Prueba" }`.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C23 | `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` | C23 · el operador habilita desde la consola | `expected [] to deeply equal [ [ { habilitado: true, …` (la pantalla ignora la prop) |

- `cd capa_estructura_sass && pnpm exec vitest run src/plataforma/trabajo-nocturno.test.tsx` → **1 fallido, 0 pasados**.
- `pnpm typecheck` → sin errores en los 4 paquetes.
- Cn sin test: sin cambios (C25).
- Candado: sin archivos nuevos; el tocado ya estaba en la lista.
