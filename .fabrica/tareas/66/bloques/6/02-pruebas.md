# Pruebas en rojo · tarea 66 · bloque 6/7 (RF-74 reportes · RF-75 registro y eliminación) · vuelta 0

## RF-74 · Cn → prueba

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/reportes.test.ts` | C1 · el Excel trae las columnas del pack, la etapa y sus fechas | `expected 404 to be 200` |
| C2 | ídem | C2 · exporta lo filtrado, sin paginar | `{"error":"No encontramos este documento"}: expected 404 to be 200` |
| C3 | ídem | C3 · protegido contra fórmulas | ídem |
| C4 | ídem | C4 · cada exportación deja una línea lista exportada | `expected 404 to be 200` |
| C5 | ídem | C5 · rol, empresa ajena, sin sesión y cuenta suspendida | `expected 404 to be 403` |
| C6 | ídem | C6 · sin reports en el pack no hay reportes | `expected 404 to be 200` (gemelo de presencia) |
| C7 a C10 | ídem | C7 a C10 (nombres de la spec) | `expected 404 to be 200` |
| C11 | `capabase_core/test/tareas-resumen-mensual.test.ts` | C11 · resumen_mensual es una tarea diaria con candado | `expected { nombre: 'vencimientos' } to deeply equal { nombre: 'resumen_mensual' }` |
| C12, C13 | ídem | C12 · el día 1 avisa… · C13 · otro día… | `la tarea resumen_mensual está en el resumen: expected undefined to be defined` |
| C14 | `avisos-catalogo.test.ts`, `avisos-preferencias.test.ts` | C14 · resumen_mensual va a los admins… · C1, C9 y C14 de preferencias | `expected [ …(24) ] to have a length of 25` |
| C15 | `capabase_core/test/client-reportes.test.ts` | C15 · SDK de reportes | `sdk.exportJobs is not a function` |
| C16 | `capabase_core/test/aislamiento.test.ts` | C1 · RUTAS…, C4, C7 (casos nuevos de las 2 rutas) | `GET jobs/export: expected undefined to be true` |
| C18 | `capausuario_nicho_juridico/lib/reportes.test.ts` | C18 · columnas del Excel en el pack | `expected undefined to be 'mutuarias'` |
| C19 a C22 | ídem | C19 a C22 (nombres de la spec) | `Cannot find module '/lib/reportes'` (lo crea la spec §4) |

## RF-75 · Cn → prueba

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1, C2, C3 | `capabase_core/test/registro-eliminacion.test.ts` | los de la spec | `expected [] to have a length of 2` (o 1) |
| C4 | ídem | C4 · filtro de texto… | `to have a length of 3 but got 8` |
| C5 | ídem | C5 · cada exportación a Excel… | `jobs/export?q=Alfa: 404` |
| C6 | ídem | C6 · borrar una operación… | `expected undefined to be 'Entregas/…/acta.txt'` (`folderCopy`) |
| C7 | ídem | C7 · lo antiguo… | `expected true to be false` |
| C8 | ídem | C8 · correos, enlaces y accesos… | `expected [ 'cin_a', 'cin_b', 'cin_libre' ] to deeply equal [ 'cin_b', 'cin_libre' ]` |
| C9 | ídem | C9 · la limpieza conoce… | `Cannot find module '/src/engine/retencion'` (lo crea la spec) |
| C11 | ídem | C11 · ajustes de retención | `retentionMode: — → anonimizar` en vez de `al vencer la retención: …` |
| C12 | ídem | C12 · plazo por omisión del pack… | `expected 90 to be 730` |
| C13, C14 | ídem | los de la spec | el adjunto sigue · A se borra en vez de anonimizarse |
| C25 | ídem | C25 · las vistas repetidas… | `expected [] to deeply equal [ '10:00:00', '10:10:00' ]` |
| C16 a C18 | `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` | C16, C17, C18 | `Cannot find module '/src/marco/bitacora-privacidad'` (lo crea la spec) |
| C19 | `capausuario_nicho_juridico/lib/retencion.test.ts` | C19 · opciones y ajustes | `Cannot find module '/lib/retencion'` (lo crea la spec) |
| C20 | ídem | C20 · retención del pack jurídico | `expected undefined to be 730` |
| C23 | ídem | C23 · los textos públicos… | `not to contain 'se mantienen mientras exista la cuenta'` |
| C22 | `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` | C19 · el diálogo avisa el cupo… (texto base nuevo) | texto viejo del diálogo |

RF-75 · C10 (sin permiso no se borra nada) pasa hoy: es una guarda; sus aserciones de permanencia tienen su gemelo en
C6 y C8, que sí están en rojo.

## Firmas que la spec no nombra (las fija la prueba)

`capausuario_nicho_juridico/lib/reportes.ts`:
```ts
consultaExportacion(f: FiltrosOperaciones)            // consultaOperaciones sin page ni pageSize
mesInicial(mes: string | null | undefined, ahora: Date): string   // mes de Santiago de `ahora` si no es válido
vistaMensual(reporte: MonthlyReport, etapas: Array<{ id; label }>): {
  vacia: boolean;
  grupos: Array<{ nombre: string; total: number; etapas: Array<{ rotulo: string; total: number }> }>;  // todas las etapas
  tiempos: string[];                                   // «Uno: 1,8 días», «Dos: 1 día», «Uno: Sin dato»
  corregidos: Array<{ rotulo: string; total: number }>;
}
textoExportar: string; enCursoExportar: string;
```
`capausuario_nicho_juridico/lib/retencion.ts`:
```ts
MODOS_RETENCION: Array<{ value: "borrar" | "anonimizar" | "indefinida"; label: string }>
PLAZOS_RETENCION: Array<{ value: number; label: string }>
ETIQUETA_MODO: string; ETIQUETA_PLAZO: string
AYUDAS_RETENCION: Record<modo, string>                // exactamente las tres claves
opcionDeAjustes({ retentionDays, retentionMode? }): { modo, plazo }
ajustesDeOpcion({ modo, plazo }): { retentionDays, retentionMode }
```
`vistaMensual`, `grupos`, `etapas`, `opcionDeAjustes` con plazo y `ajustesDeOpcion` se comparan enteros.
`BitacoraPrivacidad` (sin props): etiquetas «Desde», «Hasta», «Buscar»; botones «Filtrar», «Anterior», «Siguiente»;
primera llamada `api.audit({ page: 1, limit: 50 })`.

## Comandos corridos
- `cd capabase_core && pnpm exec vitest run test/reportes.test.ts test/tareas-resumen-mensual.test.ts
  test/client-reportes.test.ts test/registro-eliminacion.test.ts test/tareas.test.ts test/tareas-hora.test.ts
  test/respaldo.test.ts test/registro-errores.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts
  test/avisos-textos.test.ts test/integracion-cuentas.test.ts test/aislamiento.test.ts`
  → 11 archivos fallidos, 2 pasados · 63 fallidos / 101 pasados.
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/bitacora-privacidad.test.tsx` → 3 fallidos / 0 pasados.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/reportes.test.ts lib/retencion.test.ts
  lib/borrar-operacion.test.ts` → 9 fallidos / 0 pasados.
- `pnpm typecheck` → sin errores.

Los casos que se detienen en el primer 404 no han ejecutado aún sus aserciones posteriores.

## Cn sin test (verificación por comando de la spec)
- RF-74 · C17 (Grep de términos del rubro), C23 a C25 (pantallas; el nicho no monta componentes en vitest), C26 (las
  tres suites completas).
- RF-74 · C14, parte `rotuloAviso`: Grep de `resumen_mensual` en `etiquetas-avisos.ts` (la spec lo fija así).
- RF-75 · C15 (`rg` de términos), C21 (pantalla, `rg`), C24 (documento, `rg`).

## Ajustes a pruebas existentes
- Listas fijas de tareas y eventos que el agregado rompe (RO-99). **Fuera de §4 de la spec** (CE1; falta que el
  director las sume): `avisos-textos.test.ts`, `integracion-cuentas.test.ts`, `respaldo.test.ts`,
  `registro-errores.test.ts`.
- `aislamiento.test.ts`: el pack de prueba declara `reports`, dos casos nuevos y `textoDe` abre también el `.xlsx`.
- C3 de RF-74: al leer un `.xlsx` el retorno de carro llega como salto de línea (medido con `exceljs`); la prueba los
  iguala y sigue exigiendo el apóstrofo.

## Vuelta 2 · pendientes [probador-rojo] de 06-aprobacion.json
No hay rojo nuevo: eran dos pruebas que contradecían la spec; el código del constructor ya cumple y ambas pasan.

| Cn | Archivo de test | Nombre del caso | Cambio |
|---|---|---|---|
| RF-74 · C11 | `capabase_core/test/tareas.test.ts` | C3 · la primera corrida corre todo y deja el candado | suma `resumen_mensual:2026-11-20` |
| RF-75 · C6, S5 | `capabase_core/test/s3-storage.test.ts` | cuenta, trabajo, subir .txt, … y borrar | la copia de `deliveredTo` y la del insumo ya no existen; el archivo que dejó la persona sigue |

- `cd capabase_core && TZ=UTC pnpm exec vitest run test/tareas.test.ts test/s3-storage.test.ts` → 41 pasados / 0 fallidos.
- `cd capabase_core && TZ=UTC pnpm test` → 104 archivos, 1252 pasados / 0 fallidos.
- `pnpm typecheck` → sin errores (4 paquetes).
- Pendiente del director: sumar `capabase_core/test/s3-storage.test.ts` a §4 de `01-spec.md` (CE1).

## Candado (el constructor no puede editarlos)
- `capabase_core/test/s3-storage.test.ts`
- `capabase_core/test/reportes.test.ts` (nuevo)
- `capabase_core/test/tareas-resumen-mensual.test.ts` (nuevo)
- `capabase_core/test/client-reportes.test.ts` (nuevo)
- `capabase_core/test/registro-eliminacion.test.ts` (nuevo)
- `capabase_core/test/tareas.test.ts`
- `capabase_core/test/tareas-hora.test.ts`
- `capabase_core/test/respaldo.test.ts`
- `capabase_core/test/registro-errores.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` (nuevo)
- `capausuario_nicho_juridico/lib/reportes.test.ts` (nuevo)
- `capausuario_nicho_juridico/lib/retencion.test.ts` (nuevo)
- `capausuario_nicho_juridico/lib/borrar-operacion.test.ts`
