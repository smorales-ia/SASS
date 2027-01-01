# Spec · tarea 94 · Lector local: no tomar signos ni rótulos como datos

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #94

## 1. Objetivo
El lector local del núcleo (sin IA) deja de aceptar como dato un valor hecho solo de signos, el rótulo de otro campo o
un dato que está debajo de un rótulo más largo de otro campo. Afecta a toda empresa que procesa sin IA y a los cruces
entre documentos: hoy esos datos salen llenos y equivocados; con el cambio salen con su valor o vacíos.

## 2. Contexto (fuentes)
- CLAUDE.md «Reglas de oro»: lo que no está en los documentos queda vacío; nunca se inventa. ADR-010 (dato ausente =
  `______`).
- ADR-013 · el lector local lee «rótulo → valor» en texto y planillas, sin IA.
- RF-65 (Spec §1.13) · cada dato leído guarda documento, página, fragmento y nivel; el nivel cuenta el **acuerdo entre
  documentos**, que el núcleo mide releyendo cada documento con el lector local (`capabase_core/src/engine/capabase.ts:2901-2905`).
- RF-64 (Spec §1.13) · las validaciones cruzadas leen cada dato en cada documento con el mismo lector
  (`capabase_core/src/engine/cross-check.ts:38-66`).
- ADR-045 · el núcleo no lleva términos de un rubro; los rótulos salen de los `aliases` de cada `FieldDef` del pack
  (issue #94 «Qué se pide», 5.º punto).
- Issue #94 «Qué se pide» y «Criterios» C1–C6: las cuatro reglas del lector y sus casos.
- RN-10 y RF-63, citadas por el issue, **no** describen este cambio (RN-10 trata de la matriz vigente y RF-63 de los
  archivos dañados o con clave, Spec §1.13); la regla «ante la duda, vacío» sale de CLAUDE.md. Ver §7 P1.
- RO-99 (`docs/brain/reglas/tests.md`): la prueba nueva no fija listas a mano que otra tarea pueda ampliar.
- Sin ⚠ en el mapa para RF-63, RF-65 ni RN-10 (recepción).

## 3. Alcance
**SÍ**
- `findField` recibe, opcional, los campos de la plantilla: `findField(field: FieldDef, docs: SourceDoc[], fields?: FieldDef[]): Found | null`.
  «Rótulo de otro campo» = un alias (`aliases`) de un campo de `fields` con `key` distinto de `field.key`, buscado como
  palabras completas con `aliasRegex`. Sin `fields`, las reglas R1 y R4 rigen igual y R2 y R3 no se aplican.
- **R1 · signos:** un valor candidato sin ninguna letra ni dígito (blanco, «:», «·», «-», «*»…) nunca es dato. En una
  planilla se sigue con la celda siguiente de la misma fila; en el texto, con el tramo siguiente de la línea (separados
  por tabulación, « | » o 3 o más espacios); si no queda tramo, se sigue como hoy con la línea siguiente.
- **R2 · rótulo más largo de otro campo:** un calce de un alias del campo se descarta si, en esa misma línea o celda,
  un alias más largo de otro campo cubre ese calce (lo contiene en la misma posición). «Valor Último Dividendo» no da
  dato a un campo cuyo alias es «Dividendo»; «No. Resolución del Subsidio» no da dato a uno cuyo alias es «Subsidio».
- **R3 · el valor es un rótulo:** si el valor candidato es, o empieza con, un rótulo de otro campo, ese renglón o esa
  fila no da dato al campo (lo que sigue al rótulo es del otro campo).
- **R4 · rótulo extendido:** si el valor candidato empieza con una o dos palabras sin dígitos seguidas de «:» y
  después hay texto, esas palabras son parte del rótulo y el valor es lo que sigue a «:», con `confidence` menor
  que 0,7 (pide confirmación, `capabase.ts:2882`).
- Orden de las reglas sobre cada calce: R2, R1, R3, R4.
- El núcleo pasa los campos de la plantilla al lector local en la extracción (`capabase.ts:2863`), en el acuerdo
  del nivel de RF-65 (`capabase.ts:2903`) y en las lecturas de los cruces de RF-64 (`cross-check.ts`, `readings`).
- Prueba nueva `capabase_core/test/lector-local.test.ts` con datos inventados.

**NO**
- Cotejo (`capabase_core/src/engine/cotejo.ts:39`) y propuesta de ingreso (`capabase_core/src/ingreso/propuesta.ts`):
  siguen llamando `findField` con dos argumentos; R1 y R4 les llegan solas. Tampoco se refactoriza `otherLabel` de
  `propuesta.ts` para usar R2.
- `discoverPairs`, `splitSentences` y `localDraft` de `heuristic.ts`.
- La lectura con IA (`extractFields`, `capabase.ts:2852-2861`) y la fórmula del nivel (`engine/provenance`).
- Los `aliases` del pack jurídico (`capausuario_nicho_juridico/lib/pack.ts`) y cualquier archivo de
  `capausuario_nicho_*`: el arreglo es del núcleo.
- Cambiar `quote`, la página o las confianzas que hoy da el lector a una lectura que ninguna regla de este cambio toca
  (0,75 planilla; 0,7 con «:»; 0,6 sin separador; 0,5 en la línea siguiente).
- Muestras del nicho genérico: `capausuario_nicho_generico/muestras/` no existe (Glob sin resultados); no se crea.
- Textos visibles: el cambio no toca ninguna pantalla.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/ai/heuristic.ts` | modificar | `findField` con el tercer parámetro opcional y las reglas R1–R4 |
| `capabase_core/src/engine/capabase.ts` | modificar | pasar los campos de la plantilla a `findField` en la extracción (`:2863`) y en `provenance` (`:2895-2905`) |
| `capabase_core/src/engine/cross-check.ts` | modificar | `readings`/`readOne` reciben los `fields` de `crossCheck` y los pasan a `findField` |
| `capabase_core/test/lector-local.test.ts` | crear | pruebas de C1–C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 94`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Campos de la prueba** (todos los criterios de `lector-local.test.ts` usan esta lista como `fields`, inventada a imagen
de los casos del issue):
`estado` enum `["Soltero","Casado"]` alias `["Estado Civil"]` · `nacionalidad` text alias `["Nacionalidad"]` ·
`nombre` text alias `["Nombre","Nombre Cliente"]` · `resolucion` text alias `["No. Resolución del Subsidio","N° Resolución"]` ·
`subsidio` money UF alias `["Monto Subsidio","Subsidio"]` · `dividendo` money UF alias `["Valor Dividendo n° 1","Dividendo"]` ·
`ultimo` money UF alias `["Valor Último Dividendo","Último Dividendo"]`. Un documento de texto es
`{ fileId: "d1", name: "datos.txt", text }`; uno de planilla, `{ fileId: "p1", name: "datos.xlsx", text: "", tables }`.

**Del cambio**
- **C1** · Dada la planilla `tables: [[["Estado civil", ":", "Soltero"]]]` · Cuando se llama `findField(estado, [doc], fields)`
  · Entonces el valor es `"Soltero"`; y para cada campo de la lista, `findField(campo, [doc], fields)?.value` no es `":"`.
  La fila `[["Estado civil", " ", "-", "Soltero"]]` da también `"Soltero"`.
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C1 · una celda de signos se salta y vale la siguiente»
- **C2** · Dado el texto `"Estado civil\t·\tSoltero"` · Cuando se llama `findField(estado, [doc], fields)` · Entonces el
  valor es `"Soltero"`, también sin el tercer argumento (`findField(estado, [doc])`).
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C2 · un tramo de signos en una línea se salta»
- **C3** · Dado el texto `"No. Resolución del Subsidio 795"` · Cuando se llama `findField` con `fields` para
  `resolucion` y para `subsidio` · Entonces `resolucion` vale `"795"` y `subsidio` devuelve `null`.
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C3 · el rótulo de resolución no llena un monto»
- **C4** · Dados los textos `"Valor Dividendo 9,50\nValor Último Dividendo 10,02"` y `"Valor Último Dividendo 10,02\nValor Dividendo 9,50"`
  · Cuando se llama `findField` con `fields` para `dividendo` y para `ultimo` en cada texto · Entonces en los dos
  órdenes `dividendo` vale `"9.5"` con `confidence` 0,6 y `ultimo` vale `"10.02"`.
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C4 · gana el rótulo más largo en cualquier orden»
- **C5** · Dado el texto `"Nombre titular: Ana Ejemplo"` · Cuando se llama `findField(nombre, [doc], fields)` · Entonces el
  valor es `"Ana Ejemplo"` y su `confidence` es menor que 0,7.
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C5 · el rótulo extendido hasta los dos puntos no es dato»
- **C6** · Dados tres documentos, cada uno por separado: el texto `"Estado civil\nNacionalidad: chilena"`, el texto
  `"Estado civil      Nacionalidad: chilena"` y la planilla `[[["Estado civil", "Nacionalidad", "chilena"]]]`
  · Cuando se llama `findField` con `fields` para `estado` y para `nacionalidad` en cada uno · Entonces `estado`
  devuelve `null` en los tres y `nacionalidad` vale `"chilena"` en los tres.
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C6 · un rótulo seguido de otro rótulo deja el campo vacío»
- **C7** · Dados los textos `"Monto Subsidio: 400 UF"` y `"Nombre: Ana Ejemplo"` y la planilla `[[["Estado civil", "Casado"]]]`
  · Cuando se llama `findField` para `subsidio`, `nombre` y `estado`, con `fields` y sin él · Entonces dan
  `{ value: "400", confidence: 0.7 }`, `{ value: "Ana Ejemplo", confidence: 0.7 }` y `{ value: "Casado", confidence: 0.75 }`
  en las dos llamadas (las lecturas que ninguna regla toca no cambian).
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C7 · las lecturas normales siguen igual»
- **C8** · Dado un pack de prueba con esos campos en una plantilla `fixed`, `MemoryStore`, `LocalGateway` (sin IA) y un
  trabajo con el archivo `datos.txt` = `"No. Resolución del Subsidio 795\nValor Último Dividendo 10,02\nValor Dividendo 9,50\nNombre titular: Ana Ejemplo"`
  · Cuando se procesa hasta `pendiente_revision` · Entonces `job.fields` trae `resolucion` = `"795"`, `subsidio` con
  `value: null`, `dividendo` = `"9.5"`, `ultimo` = `"10.02"` y `nombre` = `"Ana Ejemplo"` con `requiresConfirmation: true`.
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C8 · el núcleo pasa los campos de la plantilla al lector»
- **C9** · Dado el mismo pack y un trabajo con `a.txt` = `"Valor Dividendo: 9,50"` y `b.txt` = `"Valor Último Dividendo: 10,02"`
  · Cuando se procesa hasta `pendiente_revision` · Entonces `dividendo` vale `"9.5"` con `sourceName: "a.txt"` y
  `level: "alto"` (el renglón de `b.txt` no cuenta como desacuerdo, RF-65).
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C9 · el rótulo de otro campo no rompe el acuerdo entre documentos»
- **C10** · Dados `crossCheck({ fields: [{ key: "subsidio", documentTypes: ["a", "b"] }] }, fields, docs, { subsidio: "400" })`
  con `docs` = `{ fileId: "a1", name: "a.txt", documentType: "a", text: "Monto Subsidio: 400 UF" }` y
  `{ fileId: "b1", name: "b.txt", documentType: "b", text: "No. Resolución del Subsidio: 795" }` · Cuando se llama
  · Entonces `checks` no trae ningún elemento con `field: "subsidio"` (RF-64: sin diferencia inventada).
  · **Verifica:** `capabase_core/test/lector-local.test.ts` › «C10 · los cruces no comparan el rótulo de otro campo»
- **C11** · Dado el diff de la rama · Cuando se corre
  `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica' | grep '^+' | grep -ciE 'subsidio|dividendo|resoluci|titular|estado civil|mutuaria'`
  · Entonces imprime `0` (las reglas del núcleo no nombran términos de un rubro, ADR-045).
  · **Verifica:** ese comando; no es vitest porque mide el texto del diff.
- **C12** · Dadas las muestras de `capausuario_nicho_juridico/muestras/Operación de ejemplo/` y las pruebas del jurídico que
  ya afirman lo que hoy se lee de ellas (p. ej. `tests/flujo-escritura.test.ts` › C25) · Cuando se corren
  `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test` · Entonces las dos terminan con
  0 pruebas fallidas, y `git diff --stat origin/dev...HEAD -- capausuario_nicho_juridico ':(exclude).fabrica'` no imprime
  nada (ninguna prueba del jurídico se ajustó para pasar).
  · **Verifica:** esos tres comandos (el gate corre las dos suites).

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` y `capabase_core/src/engine/cross-check.ts`
  son `engine/**`, riesgo alto del proyecto (skill `reglas-proyecto` §Qué mira cada agente): nunca auto-merge. La
  recepción estimó bajo porque solo contaba `ai/**`; sin pasar los campos desde el motor, R2 y R3 no llegan a la
  extracción y el error del issue sigue en `dev`.
- **Riesgo de datos:** ninguna escritura nueva a la base ni al orquestador; el trabajo guarda sus `fields` como hoy al
  procesar. Un trabajo ya procesado no cambia hasta que se vuelve a procesar.
- **Riesgo de regresión:** R1 hace que una celda en blanco ya no corte la fila: un rótulo seguido de celdas vacías y
  luego un texto que no es rótulo toma ese texto (hoy queda vacío). R4 puede leer «Nombre Otro: Pedro» como nombre si
  «Nombre Otro» no es alias de ningún campo de la plantilla (hoy lee «Otro: Pedro»); por eso sale con confianza < 0,7 y
  pide confirmación. C12 mide que las muestras no empeoren.
- **S1** · «Hoy se lee bien» (issue C6) = lo que las pruebas del jurídico ya afirman sobre sus muestras; no se congela una
  foto nueva de todos los campos. Fuente: issue «Notas» (supuesto más simple) y RO-99.
- **S2** · Los rótulos de otro campo salen solo de `aliases`, no de `label` (issue «Qué se pide», 5.º punto).
- **S3** · R3 deja el campo vacío y no «quita el rótulo»: lo que sigue al rótulo de otro campo es dato de ese otro campo.
  «Quitar el rótulo si lo que sigue es el dato» del issue queda en R4, cuando el rótulo extra no es de ningún campo.
  Fuente: issue «Qué se pide», 2.º y 4.º punto («ante la duda, vacío»).
- **S4** · Los datos de la prueba del núcleo copian las líneas inventadas del issue («Ana Ejemplo», 795, 9,50, 10,02); ADR-045
  rige el código del núcleo (C11), no sus datos de prueba.
- **S5** · Dos alias idénticos en dos campos distintos (mismo largo y misma posición) no se descartan entre sí: queda como hoy.

## 7. Preguntas abiertas
- P1 · El issue cita RN-10 y RF-63, que tratan de otra cosa (matriz vigente; archivos dañados). ¿Se corrige la cita
  del issue o se pidieron por otro motivo? · **Bloquea:** no · **Se resuelve con:** Spec §1.13 (RN-10, RF-63) y
  CLAUDE.md «Reglas de oro».
- P2 · ¿Conviene, en otra tarea, una foto de todos los campos que se leen de las muestras para medir «no empeora» más
  allá de lo que ya afirman las pruebas del jurídico (S1)? · **Bloquea:** no · **Se resuelve con:** issue #94 C6.

## 8. Fuera de la Spec
- Las reglas R1–R4 no están escritas en ninguna RF: salen del issue #94 («Qué se pide») y de la regla de CLAUDE.md
  «nunca se inventa». No se agregan a la Spec en esta tarea.
- Muestras del nicho genérico (issue C6): la carpeta no existe.
