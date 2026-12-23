# Construcción · tarea 65 · bloque 7/9 (RF-66) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ingreso/propuesta.ts | M | `IntakeInput.otherRutFields`; `groupValues` salta la línea (o línea + siguiente, o par de celdas) cuyo rótulo es, en el mismo lugar, uno más largo de otro campo RUT que contiene un alias de `groupField` (`otherLabel`); las líneas vacías se filtran una vez y se usa `lines[i + 1]`; `namesTitle` usa `aliasRegex` y se borra `escapeRegex` (pendientes 1, 2 y 4) |
| capabase_core/src/ai/heuristic.ts | M | `export` de `aliasRegex` con su comentario (pendiente 4) |
| capabase_core/src/engine/capabase.ts | M | `proposeFromFile` pasa `otherRutFields` (campos `rut` de `templateFields(pack, t)` salvo `groupField`); `MOTIVO_FORMATO` en `proposeFromFile` y en `addFiles` (pendientes 1 y 3) |
| capabase_core/src/readers/index.ts | M | `MOTIVO_FORMATO` junto a `MOTIVO_CLAVE` y `MOTIVO_DANADO` (pendiente 3) |
| capausuario_nicho_juridico/lib/lote.ts | M | `TITULO_ERROR_MANTENEDORES`, `TEXTO_CARGANDO_MANTENEDORES`, `DESCRIPCION_SIN_MANTENEDORES`, `titleOf(defs, catalogId, item)`, `mantenedoresFaltantes`, `textoPrimeroAgrega`, `PropuestaAplicada`, `FormularioOde` y `reemplazarPropuesta` (pendientes 5, 6 y 9) |
| capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx | M | usa `titleOf`, los textos de carga, `ETIQUETA_NOMBRE` en el `Label`, `mantenedoresFaltantes`/`textoPrimeroAgrega`/`DESCRIPCION_SIN_MANTENEDORES`; estado `lastApplied` + `formRef` y `reemplazarPropuesta` al leer otra ODE; `min-h-11` en el enlace del lote (pendientes 5, 6, 9 y 10) |
| capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx | M | usa `titleOf` y los textos de carga; estado vacío «Primero agrega …» con «Ir a Mantenedores» en lugar de la zona; zona cerrada con `creadas.length > 0`; «Estos archivos no se subieron. …» en la tarjeta y en el toast con `duration: Infinity` y los `noSubidos` de `[...creadas, ...r.creadas]` (pendientes 5, 7, 8 y 9) |

Los archivos de la vuelta 1 (tipos, ruta, SDK, contrato, `casos-ingreso.ts`, `pack.ts`) siguen como estaban.

## Criterios → test que lo cubre
- C1, C2, C3, C4, C5, C6, C8, C9, C10 → `capabase_core/test/ingreso.test.ts` (9/9 en verde)
- C7 → `capabase_core/test/solo-lectura.test.ts` (verde); C8 (matriz) → `capabase_core/test/aislamiento.test.ts` (verde). Las tres juntas: 3 archivos, 38 pruebas en verde
- C11 → el `rg` sobre `CONTRATO-UI.md` (sin cambios en esta vuelta)
- C12, C13, C14 → `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` (3/3 verde)
- C15–C20 → `capausuario_nicho_juridico/lib/lote.test.ts` (6/6 verde)
- C21 → el `rg` de la spec sobre `nueva/page.tsx`: los 14 patrones dan ≥ 1 línea
- C22 → el `rg` sobre `lote/page.tsx`: los 15 patrones dan ≥ 1 línea
- C23 → `rg -c '<Table'` sale 1 sin salida; `rg -o 'api\.[a-zA-Z]+'` da solo `api.listCatalog` y `api.proposeFromFile`; el `git diff` (rama y carpeta de trabajo) no trae líneas agregadas con anchos en px ni colores fuera del tema
- C24 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico` y `git diff --stat` del mismo, vacíos
- Suites completas: núcleo 90 archivos / 1079 pruebas en verde; jurídico 26 / 97 en verde; `pnpm typecheck` sin errores en los 4 paquetes; `eslint --max-warnings 0` sin avisos en los 3 archivos del nicho; `base-vigente.mjs revisar --spec` sale 0 (SIN PLANTILLAS)

## Pendientes del aprobador (vuelta 1 → vuelta 2)
1. **RUT de otro rol** (`propuesta.ts`): `proposeFromFile` pasa los demás campos `rut` de la plantilla y `groupValues` descarta el segmento cuyo rótulo leído es parte de un rótulo más largo de otro campo RUT que contiene el alias (`otherLabel`: el alias más largo del grupo que aparece, en su primera aparición, como lo lee `findField`; se mira si en ese mismo lugar hay un alias más largo de otro campo). Sin términos del rubro en el núcleo (C10 verde) y sin filtrar por confianza. Corrida ad hoc no commiteada (un test temporal en `capausuario_nicho_juridico/tests/`, borrado tras correr) de `app.proposeFromFile(s, "escritura", { name: "datos.txt", … })` con el pack del nicho; salida literal:
   ```
   "RUT Vendedor: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Fiador: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Mandatario: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Cónyuge: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Vendedor: 76.543.210-3\nRUT: 15.678.234-3" → {"group":"15.678.234-3","unmatched":null}
   "RUT Vendedor:\n76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Titular: 12.345.678-5" → {"group":"12.345.678-5","unmatched":null}
   "Nombre: Persona Prueba, RUT 12.345.678-5, domicilio Calle Uno" → {"group":"12.345.678-5","unmatched":null}
   ```
   `ingreso.test.ts` 9/9 y `crear-desde-insumos.test.ts` 3/3 en verde.
2. **O(n²)** (`propuesta.ts`): `doc.text.split("\n").filter((l) => l.trim())` una vez y `lines[i + 1]`. `rg -n 'slice\(i \+ 1\)' capabase_core/src/ingreso/propuesta.ts` no imprime nada; C1–C4 verdes.
3. **Motivo de formato duplicado**: `MOTIVO_FORMATO` en `readers/index.ts`, usado en `proposeFromFile` y `addFiles`. `rg -c 'Este formato no está soportado\. Usa PDF' capabase_core/src/engine/capabase.ts` no imprime nada; C6 verde.
4. **`escapeRegex`**: `aliasRegex` exportado de `heuristic.ts`; `namesTitle` queda `aliasRegex(title).test(normalized)` con la guarda de título vacío. Mismo comportamiento: las dos normalizan con el mismo `normalizeText` (`util/misc` reexporta el de `util/text`) y arman el mismo patrón `(^|[^a-z0-9])…(?![a-z0-9])` con `\s+`; la bandera `i` no cambia nada sobre texto ya en minúsculas. `rg -n 'function escapeRegex'` no imprime nada; C1–C3 verdes.
5. **Piezas copiadas entre pantallas**: `titleOf`, `TITULO_ERROR_MANTENEDORES` y `TEXTO_CARGANDO_MANTENEDORES` exportados de `lib/lote.ts` y usados en las dos; `ETIQUETA_NOMBRE` en el `Label` de `nueva/page.tsx`. `rg 'No pudimos cargar las mutuarias|Cargando mutuarias y proyectos' operaciones/` solo da `operaciones/page.tsx:272` («… para filtrar.», otro texto, ya estaba en dev; no es una de las dos páginas); `rg 'const titleOf'` en las dos no imprime nada; C21 y C22 siguen con ≥ 1 línea por patrón.
6. **Segunda ODE**: `nueva/page.tsx` guarda `lastApplied` (estado nuevo, `useState<PropuestaAplicada | null>`) y lee el formulario del último render por `formRef` (no pisa lo escrito mientras se lee); `readOde` llama `reemplazarPropuesta(formRef.current, lastApplied, applied)` de `lib/lote.ts`: vacía el nombre y cada ítem que sigan iguales a lo que puso la ODE anterior, borra la fila (unidad) de un mantenedor que se vació, cambió o que la nueva propone, y no toca lo cambiado a mano. Corrida ad hoc no commiteada (salida literal):
   ```
   tras A (+ unidad a mano) → {"name":"Persona A","selections":{"mutuarias":"m1","proyectos":"p1"},"rows":{"proyectos.unidades":"101"}}
   B sin nada → {"name":"","selections":{},"rows":{}}
   B mismo proyecto → {"name":"","selections":{"proyectos":"p1","mutuarias":"m2"},"rows":{}}
   a mano y B sin nada → {"name":"Persona Escrita","selections":{"mutuarias":"m3"},"rows":{}}
   proyecto a mano y B sin proyecto → {"name":"Persona B","selections":{"proyectos":"p9"},"rows":{"proyectos.unidades":"202"}}
   ```
7. **Zona tras un lote a medias**: `zonaCerrada = ocupado || creadas.length > 0` para el `disabled` del input, `onDragOver` y la clase; guardia `creadas.length > 0` en `leer` y en `aria-disabled`. `rg -n 'creadas\.length'` da las líneas 90, 102 (`leer`) y 188 (zona).
8. **Lo no subido**: «Estos archivos no se subieron. Agrégalos en los insumos de la operación.» (`AVISO_NO_SUBIDOS`, constante del archivo porque se usa dos veces) antes de la lista en la tarjeta y al inicio de la `description` del toast, con `duration: Infinity`; el toast junta `[...creadas, ...r.creadas]`.
9. **Sin mantenedores en el lote**: `mantenedoresFaltantes(requires, catalogs.data)` (la condición de `missing` de «Nueva operación», ahora compartida) y `textoPrimeroAgrega` + `DESCRIPCION_SIN_MANTENEDORES` en `lib/lote.ts`; las dos pantallas muestran `EmptyState` con «Ir a Mantenedores» en lugar del formulario o de la zona. `rg -n 'Ir a Mantenedores' lote/page.tsx` da la línea 180.
10. **Enlace táctil**: `className="h-auto min-h-11 px-0 sm:min-h-0"` en «Crear varias en lote». `rg -n 'min-h-11' nueva/page.tsx` da la línea 209.

## Desvíos
- **`capabase_core/src/readers/index.ts`** no está en §4 de RF-66 (sí en la de RF-63 de esta tanda): solo agrega la constante `MOTIVO_FORMATO`, como pidió el aprobador (FA-128).
- **`capabase_core/src/ai/heuristic.ts`** no está en ninguna §4 de la tanda: solo pasa `aliasRegex` a `export` (con un comentario), lo que pidió el pendiente 4 para no reescribirla.
- **`addFiles` usa `MOTIVO_FORMATO`**: el literal ya estaba en dev; el texto no cambia.
- **Fila de unidad con la misma ODE de proyecto**: si la nueva ODE propone el mismo proyecto, la unidad elegida para la anterior se borra igual (es de otra operación); era lo que ya hacía la vuelta 1 con todo ítem propuesto.
- **Estado vacío en el lote**: el `EmptyState` (ícono, botón y enlace) se repite en las dos pantallas porque `lib/lote.ts` es `.ts` y no hay un componente común en §4; sus textos y la condición salen de `lib/lote.ts`.
- **Zona cerrada**: con `creadas.length > 0` (y no ocupada) la zona usa `cursor-not-allowed opacity-70`; con lectura o creación en curso sigue `cursor-wait`.
- Se mantienen los desvíos de la vuelta 1 (grupo con la lectura más segura, textos mínimos de pantalla, aviso de rechazados al pasar, claves únicas de archivo).

## Notas fuera de alcance (FA-128)
- `alcance.mjs verificar 65`: CE1 sigue marcando `.gitleaksignore` (del bloque 1); CE3 avisa `.claude/agents/revisor-ux.md` con 61 líneas (archivo de la fábrica; no lo toco).
- El aviso de solo lectura copiado en `lote/page.tsx` quedó como lo resolvió el aprobador (descarte para INT-1).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
