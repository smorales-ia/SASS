# Spec · tarea 95 · Escritura: exigir solo lo que usa la matriz y respetar los números

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #95

## 1. Objetivo
Quien revisa una operación en el nicho jurídico deja de tener que inventar datos que su matriz no usa (deslindes,
superficies), la bodega o el estacionamiento «No tiene» dejan de sacar su cláusula, los dividendos salen con los
decimales con que se leyeron o escribieron, cada monto tiene una etiqueta sin decimales cuando es entero y la
nacionalidad calza con la frase notarial «de nacionalidad chilena». La regla de obligatoriedad va en el núcleo, sin
términos del rubro.

## 2. Contexto (fuentes)
- **Pedido (issue.md):** los cuatro problemas (líneas 20–23), lo que se pide (líneas 27–32), sus criterios C1–C7
  (líneas 36–42), «Montos con `sumDecimals` y `equalDecimals`. Datos ficticios y matrices generadas por script» (línea 44)
  y «lo que no esté dicho se resuelve con el supuesto más simple, escrito en la spec» (línea 48).
- **Spec §1.13 · RN-10:** la escritura sale solo de la matriz vigente de la mutuaria (y del proyecto). **RF-58:** «Subir
  valida las etiquetas y muestra las que faltan o sobran»; cada matriz guarda lo que le falta (`missingTags`,
  `capabase_core/src/plantillas/matrices.ts:128-150`, construido en #65). **RN-11:** nada sale sin aprobación de una persona.
  **RF-60 / RF-61** (citadas por el issue): tratan cédula, RUT en palabras, régimen y mantenedores; no cubren lo que pide
  este issue (ver §8). Ninguna marca ⚠ en el mapa.
- **ADR-010:** los campos de criterio profesional (`humanReview`) siempre exigen confirmación; también los de confianza
  baja y los obligatorios vacíos; lo que no está en los documentos queda vacío, nunca se inventa (problema 1: hoy hay
  que poner un 0 para aprobar).
- **ADR-009:** plantilla fija, la IA solo lee (las frases las arman la matriz y `prepare`, nunca la IA).
- **ADR-002 · skill `reglas-proyecto` §Estructura:** lo que sirve a más de un nicho va al núcleo; **ADR-045** y skill
  `stack-app`: ningún término de un rubro en lo común (el issue lo cita en la línea 28).
- **`CLAUDE.md` raíz y skill `reglas-proyecto`:** montos con precisión exacta, «texto canónico con punto decimal y todas
  sus cifras», sumas con `sumDecimals`/`equalDecimals`. `FieldDef.decimals` dice «se guardan todos»
  (`capabase_core/src/types.ts:40`) y la ayuda del dividendo, «Con todos sus decimales» (`lib/pack.ts:140`).
- **RO-86 / RN-12:** solo datos ficticios (nada de `idea_base/`). **RO-99:** un cambio que solo agrega no rompe pruebas
  viejas (aquí dos expectativas cambian a propósito, C21).

## 3. Alcance
**SÍ**
- Núcleo: en una plantilla con `matrixBy`, un campo `required` deja de ser obligatorio si la matriz que se usaría para
  generar (la misma que elige `Matrices.elegir`: vigente de la mutuaria y proyecto o, si no hay, de la mutuaria sin
  proyecto) lo tiene en `missingTags`, salvo que una regla de validación del pack lo declare como dato que necesita.
  Ese campo no da el aviso «Falta …» ni pide confirmación por estar vacío.
- Núcleo: una `ValidationRule` puede declarar `fields: string[]`, las claves que necesita; esas siguen obligatorias
  aunque la matriz no las use.
- Núcleo: el trabajo expone `unusedFields: string[]` (claves de la plantilla que la matriz no usa y ninguna regla
  necesita, en el orden de `fields` de la plantilla); se recalcula al leer, al guardar la revisión y al aprobar.
- Núcleo: sin matriz que corresponda (plantilla sin `matrixBy`, sin selección, sin vigente) la regla es la de hoy y
  `unusedFields` queda vacío.
- Núcleo: un campo de criterio profesional (`humanReview`) que la matriz no usa sigue pidiendo confirmación (ADR-010);
  se puede confirmar vacío.
- Núcleo: `FieldDef.keepDecimals` conserva los ceros a la derecha con que el valor se leyó o se escribió (en el valor
  guardado y en la etiqueta); `_palabras` no cambia.
- Núcleo: cada campo `money` produce además la etiqueta `<clave>_corto`: sin decimales cuando el monto es entero; si no,
  el mismo texto que `<clave>`. Una matriz que la usa no la tiene como «sobra» ni deja su campo como «falta».
- Núcleo: `FieldDef.valueMap` (equivalencias fijas del pack): al leer o escribir, un valor igual a una clave (sin
  distinguir mayúsculas, tildes ni espacios de los bordes) se guarda como su valor.
- Jurídico (`lib/pack.ts`): las reglas `suma-precio`, `desglose-subsidio`, `rut-distintos` y `rangos` declaran sus campos;
  bodega y estacionamiento con «No», «No tiene», «Sin», «N/A», «No aplica», «-» o «Ninguno» cuentan como que no hay;
  `credito.dividendo` y `credito.ultimoDividendo` con `keepDecimals`; la nacionalidad del comprador, del segundo comprador
  y del fiador con `valueMap` `chileno → chilena`, `venezolano → venezolana`, y la ayuda «Gentilicio en femenino y
  minúsculas: chilena, venezolana…».
- Jurídico: el modelo de ejemplo (`scripts/construir-plantilla.mjs` y el `.docx` que genera) dice «de nacionalidad
  {…nacionalidad}» para el comprador, el segundo comprador y el fiador.
- Jurídico, pantalla de revisión: los campos de `unusedFields` salen de sus grupos y se muestran aparte, bajo el título
  «Tu matriz no usa estos datos», con la misma fila editable de hoy.

**NO**
- El nicho genérico y las plantillas sin `matrixBy` (`informe-final`, `informe-final-cierre`): siguen igual.
- Quitar la confirmación de los campos `humanReview` que la matriz no usa: lo impide ADR-010 (P1).
- Cambiar cómo se calculan `missingTags` y `extraTags` al subir una matriz, el panel de matrices o sus textos (RF-58, #65).
- Cambiar `parseNumber` o `formatNumber` para los campos sin `keepDecimals`: los demás montos salen como hoy.
- Cambiar la variante `_palabras` de un monto, o crear `_corto` para campos `number` o `percent`.
- Tratar «No» o «Sin» en otros datos (`bancoAlzante`, `mandatario.nombre`, `inmueble.particularidades`).
- Reescribir los valores ya guardados (nacionalidad, dividendos): cambian al volver a leer o al editarlos.
- Contar los cruces de RF-64 (`crossCheck`) como reglas que exigen un dato.
- Textos nuevos en la revisión fuera del título «Tu matriz no usa estos datos»; el botón Aprobar y su feedback no cambian.
- Editar la Spec (`docs/_md/`), un ADR o el brain.
- El pedido hermano «de datos que faltan» (issue.md línea 48) no tiene número ni spec: nada de este alcance queda a él.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `FieldDef.keepDecimals`, `FieldDef.valueMap`, `ValidationRule.fields`, `Job.unusedFields` |
| `capabase_core/src/util/chile.ts` | modificar | lectura y formato de un número sin quitar ceros a la derecha, solo si se pide (C7) |
| `capabase_core/src/engine/values.ts` | modificar | `normalizeValue` con `keepDecimals` y `valueMap` (C7, C10) |
| `capabase_core/src/engine/data.ts` | modificar | `validate` sin «Falta» para los campos fuera de la matriz; `buildTemplateData` con `_corto` y `keepDecimals` (C1, C7, C8) |
| `capabase_core/src/engine/capabase.ts` | modificar | cálculo de `unusedFields` y del obligatorio efectivo al leer, al revisar y al aprobar (C1–C6) |
| `capabase_core/src/plantillas/matrices.ts` | modificar | dar la matriz que se usaría (sin bytes) con su `missingTags` |
| `capabase_core/test/obligatorios-por-matriz.test.ts` | crear | C1–C6 |
| `capabase_core/test/valores-del-pack.test.ts` | crear | C7–C10 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `fields` de las reglas, bodega y estacionamiento, `keepDecimals`, `valueMap` y ayuda de nacionalidad (C13–C18) |
| `capausuario_nicho_juridico/lib/revision-grupos.ts` | crear | separa los campos de la revisión en los de la matriz y los de `unusedFields` (C20) |
| `capausuario_nicho_juridico/lib/revision-grupos.test.ts` | crear | C20 |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | sección «Tu matriz no usa estos datos» (C20) |
| `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` | modificar | «de nacionalidad {…}» en el modelo de ejemplo (C19) |
| `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` | modificar | regenerado con `pnpm --filter capausuario_nicho_juridico plantilla` (C18, C19) |
| `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` | crear | C11–C18 |
| `capausuario_nicho_juridico/tests/datos-personas.test.ts` | modificar | la expectativa de la línea 185 pasa a «de nacionalidad chilena» (C18, C21) |
| `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` | modificar | la expectativa de la línea 240 pasa a «de nacionalidad chilena» (C18, C21) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 95`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/95/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio**

Datos comunes del núcleo (C1–C6): un pack de prueba como el de `capabase_core/test/matrices.test.ts` (mantenedores
«Emisor» y «Lugar», `MemoryStore`, `LocalGateway`, carpeta temporal), con una plantilla fija `doc` con
`matrixBy: { catalog: "emisores" }`, `fields: ["nombre", "rut"]`, el campo `nombre` (texto) y el campo `rut` (tipo `rut`,
rótulo «RUT», `required: true`); un trabajo de `doc` con el emisor «Emisor Uno», `nombre` = «Nombre Prueba» y `rut` vacío.
Las matrices son Word armados en la prueba con `docx`.

- **C1** · Dado una matriz vigente de «Emisor Uno» cuyo Word dice solo `{nombre}` (su `missingTags` trae `rut`) · Cuando
  se lee el trabajo y se llama a `approve` sin confirmar `rut` · Entonces `job.issues` no trae ningún aviso con
  `field: "rut"` y `code: "requerido"`, `job.fields.rut.requiresConfirmation` es `false`, `job.unusedFields` es `["rut"]`
  y `approve` no lanza (el trabajo pasa a `generando`)
  · **Verifica:** `capabase_core/test/obligatorios-por-matriz.test.ts` › «C1 · un obligatorio que la matriz no usa no impide aprobar»
- **C2** · Dado la matriz vigente con el Word `{nombre} {rut}` · Cuando se lee y se llama a `approve` · Entonces lanza
  409 con código `revision_incompleta` y un mensaje que contiene «Falta rut», y `job.unusedFields` no contiene `rut`
  · **Verifica:** `capabase_core/test/obligatorios-por-matriz.test.ts` › «C2 · un obligatorio que la matriz usa sigue exigido»
- **C3** · Dado la matriz de C1 y el pack con la regla `{ id: "usa-rut", description: "Usa el RUT", fields: ["rut"],
  check: () => [] }` · Cuando se lee y se llama a `approve` · Entonces lanza 409 con un mensaje que contiene «Falta rut»
  y `job.unusedFields` no contiene `rut`
  · **Verifica:** `capabase_core/test/obligatorios-por-matriz.test.ts` › «C3 · lo que una regla necesita sigue obligatorio»
- **C4** · Dado el mismo trabajo sin matriz vigente (la de C1 queda en `borrador`) y, aparte, un trabajo de una plantilla
  `libre` (igual a `doc` pero sin `matrixBy`) con `rut` vacío · Cuando se lee cada uno · Entonces cada uno trae el aviso
  `code: "requerido"` de `rut` con el mensaje «Falta rut» y su `unusedFields` está vacío o ausente
  · **Verifica:** `capabase_core/test/obligatorios-por-matriz.test.ts` › «C4 · sin matriz la regla es la de hoy»
- **C5** · Dado el pack con `rut` además `humanReview: true` y la matriz de C1 · Cuando se llama a `approve` sin confirmar
  `rut` · Entonces lanza 409 con un mensaje que contiene «Falta confirmar: RUT»; y tras `reviewFields({ rut: { confirmed:
  true } })`, con `rut` aún vacío, `approve` no lanza y `job.fields.rut.value` sigue `null`
  · **Verifica:** `capabase_core/test/obligatorios-por-matriz.test.ts` › «C5 · criterio profesional fuera de la matriz se confirma vacío»
- **C6** · Dado el trabajo leído con la matriz de C1 vigente (`unusedFields` = `["rut"]`) · Cuando después se sube y se
  deja vigente para «Emisor Uno» una matriz con el Word `{nombre} {rut}` y se llama a `approve` · Entonces lanza 409 con un
  mensaje que contiene «Falta rut»
  · **Verifica:** `capabase_core/test/obligatorios-por-matriz.test.ts` › «C6 · aprobar mira la matriz vigente al aprobar»
- **C7** · Dado un campo `{ key: "cuota", type: "money", unit: "UF", keepDecimals: true }` y otro igual sin `keepDecimals`
  · Cuando se normaliza «10,02566400» y se arma `buildTemplateData` · Entonces con `keepDecimals` el valor guardado es
  «10.02566400», `cuota` es «10,02566400», `cuota_raw` es «10.02566400» y `cuota_palabras` es igual al que da «10,025664»;
  sin `keepDecimals` el valor guardado es «10.025664» y la etiqueta «10,025664» (como hoy)
  · **Verifica:** `capabase_core/test/valores-del-pack.test.ts` › «C7 · conservar los decimales leídos»
- **C8** · Dado un campo `{ key: "monto", type: "money", unit: "UF", decimals: 2 }` y un campo `number` · Cuando se arma
  `buildTemplateData` con `monto` = «250», «250.5», «2400» y vacío · Entonces `monto`/`monto_corto` valen «250,00»/«250»,
  «250,50»/«250,50», «2.400,00»/«2.400» y `null`/`null`; el campo `number` no trae `_corto`
  · **Verifica:** `capabase_core/test/valores-del-pack.test.ts` › «C8 · etiqueta corta de un monto entero»
- **C9** · Dado un pack de prueba con un campo `money` `precio` en una plantilla con `matrixBy` · Cuando se sube una matriz
  cuyo Word es `{precio_corto}` · Entonces la respuesta 201 trae `extraTags` sin `precio_corto` y `missingTags` sin `precio`
  · **Verifica:** `capabase_core/test/valores-del-pack.test.ts` › «C9 · la etiqueta corta no sobra ni deja faltante»
- **C10** · Dado un campo texto con `valueMap: { chileno: "chilena" }` · Cuando se normaliza « CHILENO », «Chilenó» y
  «peruano», y cuando `reviewFields` guarda «chileno» · Entonces se obtiene «chilena», «chilena» y «peruano», y el valor
  guardado es «chilena»; un campo sin `valueMap` guarda «chileno»
  · **Verifica:** `capabase_core/test/valores-del-pack.test.ts` › «C10 · equivalencias fijas al guardar»

Datos comunes del jurídico (C11–C18): el pack de `capausuario_nicho_juridico/lib/pack.ts`, `MemoryStore`, `LocalGateway`,
la mutuaria y el proyecto de la semilla y datos inventados («Cliente Prueba», `11.111.111-1`); las matrices son Word
armados en la prueba con `docx` (o el modelo de ejemplo) y dejados vigentes por la API, como `subirMatriz` de
`tests/datos-personas.test.ts`. Los datos que piden las reglas (C13) se completan con valores que cuadran.

- **C11** · Dado un departamento (`inmueble.tipo` «Departamento») con `inmueble.deslindes`, `inmueble.superficieTerreno`
  e `inmueble.superficieConstruida` vacíos y una matriz vigente cuyo Word no tiene etiquetas de deslindes ni superficies
  (sí `{comprador.nombre}`, `{inmueble.tipo}` y `{precio}`) · Cuando se confirman los pendientes (los tres vacíos incluidos),
  se aprueba y corre la generación · Entonces el trabajo queda `generada`, sus `issues` no traen «Falta deslindes», «Falta
  superficie del terreno» ni «Falta superficie construida», `unusedFields` contiene las tres claves y sus valores siguen `null`
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C11 · sin deslindes ni superficies en la matriz se aprueba y genera»
- **C12** · Dado lo mismo con una matriz cuyo Word sí trae `{inmueble.deslindes}`, `{inmueble.superficieTerreno}` e
  `{inmueble.superficieConstruida}` · Cuando se aprueba · Entonces lanza 409 con un mensaje que contiene «Falta deslindes»,
  «Falta superficie del terreno» y «Falta superficie construida»
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C12 · la matriz que los usa los exige como hoy»
- **C13** · Dado el pack jurídico · Cuando se leen sus `validations` · Entonces `suma-precio.fields` contiene `precio`,
  `credito.monto`, `ahorro` y `subsidio.total`; `desglose-subsidio.fields`, `subsidio.total`; `rut-distintos.fields`,
  `comprador.rut` y `vendedor.rut`; `rangos.fields`, `credito.tasa` y `credito.plazo`; y con la matriz de C11 (sin `{ahorro}`)
  y `ahorro` vacío, `approve` lanza 409 con un mensaje que contiene «Falta ahorro previo»
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C13 · los datos de las reglas siguen obligatorios»
- **C14** · Dado `prepare` de la plantilla `escritura` · Cuando `inmueble.bodega` e `inmueble.estacionamiento` valen cada uno
  de «No», «No tiene», «NO TIENE», «Sin», «N/A», «No aplica», «No Aplicá», «-», «Ninguno» y « ninguno » · Entonces
  `inmueble.tieneBodega` e `inmueble.tieneEstacionamiento` son `false` y `n` es igual al de esos datos vacíos; con «B-12»
  son `true`
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C14 · No tiene cuenta como que no hay»
- **C15** · Dado el modelo de ejemplo como matriz vigente · Cuando se genera una operación con bodega y estacionamiento
  «No tiene» y otra con los mismos datos y ambos vacíos · Entonces el texto de las dos escrituras (`renderOutput` en `md`)
  es idéntico y no contiene «Se incluye la bodega» ni «Se incluye el estacionamiento»
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C15 · sin la cláusula de bodega y con la numeración continua»
- **C16** · Dado el modelo de ejemplo como matriz vigente · Cuando `reviewFields` guarda `credito.dividendo` = «10,02566400»
  y se genera · Entonces el valor guardado es «10.02566400» y la escritura contiene «10,02566400 Unidades de Fomento»; los
  campos `credito.dividendo` y `credito.ultimoDividendo` del pack traen `keepDecimals: true`
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C16 · el dividendo conserva sus decimales»
- **C17** · Dado una matriz vigente cuyo Word dice «Precio: {precio} / {precio_corto}», `credito.monto` 200, `ahorro` 10 y
  `subsidio.total` 40 · Cuando se genera con `precio` 250 y, en otra operación, con `subsidio.total` 40,5 y `precio` 250,5
  · Entonces la primera escritura contiene «Precio: 250,00 / 250» y la segunda «Precio: 250,50 / 250,50»
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C17 · etiqueta corta del monto en UF»
- **C18** · Dado el modelo de ejemplo regenerado como matriz vigente, una operación con segundo comprador y fiador ·
  Cuando `reviewFields` guarda «chileno» en `comprador.nacionalidad`, «Chileno» en `comprador2.nacionalidad`, «peruano»
  en `fiador.nacionalidad` y se genera · Entonces las dos primeras quedan guardadas «chilena», la del fiador «peruano», y
  la escritura contiene «de nacionalidad chilena» dos veces y «de nacionalidad peruano» una; la ayuda (`hint`) de
  `comprador.nacionalidad`, `comprador2.nacionalidad` y `fiador.nacionalidad` es «Gentilicio en femenino y minúsculas:
  chilena, venezolana…»
  · **Verifica:** `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` › «C18 · la nacionalidad calza con la frase notarial»
- **C19** · Dado el script del modelo de ejemplo · Cuando se corren
  `grep -o "{[a-z0-9]*\.nacionalidad}" capausuario_nicho_juridico/scripts/construir-plantilla.mjs | wc -l` y
  `grep -o "de nacionalidad {[a-z0-9]*\.nacionalidad}" capausuario_nicho_juridico/scripts/construir-plantilla.mjs | wc -l`
  · Entonces los dos imprimen `3` (comprador, segundo comprador y fiador: cada etiqueta de nacionalidad va precedida de
  «de nacionalidad»). Hoy imprimen `3` y `0`
  · **Verifica:** los dos comandos de arriba (texto de un script, sin vitest); el `.docx` regenerado lo prueba C18
- **C20** · Dado los campos de la plantilla `escritura` y un trabajo con `unusedFields` = `["inmueble.deslindes"]` ·
  Cuando se separan con la función que exporta `lib/revision-grupos.ts` · Entonces `inmueble.deslindes` queda solo en la
  lista fuera de la matriz y no en el grupo «Inmueble»; con `unusedFields` ausente, la lista fuera de la matriz es vacía y
  los grupos son los de hoy
  · **Verifica:** `capausuario_nicho_juridico/lib/revision-grupos.test.ts` › «C20 · los datos fuera de la matriz se ven aparte»;
  y `grep -c "Tu matriz no usa estos datos" 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx'`
  imprime `1` y `grep -c "@/lib/revision-grupos" 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx'`
  imprime `1` (hoy, `0` y `0`)
- **C21** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test`, `pnpm --filter
  capausuario_nicho_juridico test` y `pnpm typecheck` · Entonces los tres terminan con código 0; y de las pruebas viejas solo
  cambian las dos expectativas de nacionalidad: la salida de este comando, filtrada con `grep -E '^-[^-]' | grep -v chilen`, no imprime nada:
  `git diff origin/dev...HEAD -- 'capabase_core/test' 'capausuario_nicho_juridico/tests' 'capausuario_nicho_juridico/lib/*.test.ts' ':(exclude).fabrica'`
  · **Verifica:** los tres comandos y el comando de arriba con su filtro (C7 del issue: con la misma matriz y los mismos
  datos el Word no cambia, salvo lo de C14–C18)

## 6. Riesgos y supuestos
- **Riesgo de datos:** no hay escrituras nuevas en la base ni en un orquestador: solo cambia cómo se calcula lo que el
  trabajo ya guarda (`issues`, `requiresConfirmation`, `unusedFields`) y el valor normalizado de dos clases de dato. Lo
  guardado antes no se migra (S9).
- **Riesgo de aprobar de menos:** si `missingTags` de una matriz estuviera mal calculado, un dato que sí va al Word
  quedaría sin exigir. Lo acotan C2 y C6 (la matriz se mira al aprobar) y que `humanReview` sigue pidiendo confirmación (C5).
- **Nivel esperado: alto.** `capabase_core/src/engine/**` (`values.ts`, `data.ts`, `capabase.ts`) es alto por
  `riesgo.reglas_proyecto` de `factory.config.json` y la skill `reglas-proyecto` (revisor-riesgo); además el diff de código
  puede pasar de 400 líneas (medio). Sin auto-merge: lo revisa el responsable.
- **Pruebas viejas (RO-99):** varias pruebas del jurídico suben el modelo de ejemplo como matriz; si su `missingTags`
  trae algún obligatorio, ese campo deja de exigirse y una prueba que esperara su «Falta …» cambiaría. C21 lo detecta.
- **S1** · La matriz «que se va a usar» es la que hoy elige `Matrices.elegir` (`matrices.ts:248-262`); su `missingTags`
  ya se guarda desde RF-58 (#65), así que las matrices ya subidas sirven sin volver a subirlas · Fuente: RN-10, RF-58.
- **S2** · «Sin matriz elegida, la regla es la de hoy» (issue.md línea 27) incluye la plantilla sin `matrixBy`, el trabajo
  sin selección y el que no tiene vigente (también el de muestra con el modelo de ejemplo).
- **S3** · ADR-010 manda sobre «no impiden aprobar» (issue.md línea 27): un `humanReview` fuera de la matriz se confirma,
  aunque sea vacío; lo que se quita es solo el obligatorio vacío. Ver P1.
- **S4** · «Lo exige una regla de cálculo o de validación» se lee como las `validations` del pack que declaran `fields`;
  lo que arma `prepare` ya cuenta por `derivedTags` en `missingTags`. Los cruces de RF-64 no cuentan.
- **S5** · `unusedFields` se recalcula al leer, al guardar la revisión y al aprobar; una matriz que cambia entre medio se
  ve al aprobar (C6) o en el siguiente guardado.
- **S6** · La etiqueta nueva se llama `<clave>_corto` (el issue no da nombre; recepción, «Dudas»); con decimales distintos
  de cero da el mismo texto que `<clave>` («250,50»), que es lo que hoy lleva el Word.
- **S7** · «Los dividendos» son `credito.dividendo` y `credito.ultimoDividendo`; un número que llega como número de
  planilla no trae ceros a la derecha que conservar.
- **S8** · La lista de bodega y estacionamiento se compara con el valor entero (sin bordes, mayúsculas ni tildes): «Sin
  bodega» no está en la lista y cuenta como que hay.
- **S9** · Lista corta de gentilicios: los que nombra la ayuda actual (`lib/pack.ts:32`): chileno → chilena, venezolano →
  venezolana. Se aplica al leer y al escribir; lo guardado antes cambia al volver a leer o al editarlo.
- **S10** · El modelo de ejemplo pasa a «de nacionalidad {…}»: con la nacionalidad en femenino, el texto de hoy («don …,
  chileno, soltero», `datos-personas.test.ts:185`) quedaría «don …, chilena, soltero». El modelo sirve solo para la
  operación de muestra (RF-58).
- **S11** · Una sola tarea, como pide el issue (la recepción propuso partirla; ver P2).

## 7. Preguntas abiertas
- P1 · ¿Un dato de criterio profesional que la matriz no usa debe dejar de pedir confirmación? Hoy ADR-010 dice
  «siempre», y esta spec lo mantiene · **Bloquea:** no · **Se resuelve con:** respuesta del responsable y, si es sí, una
  enmienda de ADR-010.
- P2 · ¿Se prefería partir el issue en dos tareas (obligatorios por matriz / números y nacionalidad)? · **Bloquea:** no ·
  **Se resuelve con:** issue.md línea 48 («sin dejar preguntas que bloqueen»).
- P3 · ¿La lista de gentilicios suma otros (peruano, colombiano, boliviano, haitiano…)? · **Bloquea:** no · **Se
  resuelve con:** respuesta del responsable (S9).
- P4 · ¿Sirven el nombre `<clave>_corto` y «250,50» para el monto no entero, o se quiere «250,5»? · **Bloquea:** no ·
  **Se resuelve con:** respuesta del responsable (S6).

## 8. Fuera de la Spec
- La Spec no tiene regla de obligatoriedad por matriz, ni de «No tiene» en bodega y estacionamiento, ni de precisión de
  los dividendos, ni de la etiqueta corta de un monto, ni de la nacionalidad en femenino: RF-60 y RF-61, que cita el issue,
  tratan otra cosa. Se construye por el pedido y por ADR-010 / `CLAUDE.md` (montos exactos); conviene que una sesión de
  la Spec lo sume a RF-58 y RF-60 (no en esta tarea: la Spec no se toca aquí).
- Quitar la confirmación de criterio profesional a los datos fuera de la matriz (P1): necesita cambiar ADR-010.
