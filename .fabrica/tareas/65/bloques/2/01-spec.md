# Spec · bloque 2/9 · personas: segundo comprador y datos (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-59 · C1». -->

- **Bloque:** 2/9 · **RF:** RF-59, RF-60 · **Base:** no

---

<!-- 01-spec-RF-59.md -->
# Spec · tarea 65 · RF-59 · Segundo comprador (bloque 2 «personas: segundo comprador y datos»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, bloque 2 de 9, junto con RF-60) · reescrita con `issue.md` §Respuestas

## 1. Objetivo
Una operación del nicho jurídico admite un segundo comprador con los mismos datos y las mismas reglas de confirmación
que el primero. La plantilla de ejemplo de la escritura, los dos cotejos, el informe final (borrador y cierre) y el
nombre de los archivos lo incluyen; sin segundo comprador, el documento queda igual que hoy. Lo usan los abogados que
revisan y aprueban operaciones (editor y admin), sin pantallas nuevas.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-59** (fila 189, sin ⚠ en el mapa): segundo comprador con los mismos datos y reglas de confirmación
  que el primero; la plantilla de ejemplo, el cotejo, el informe final y el nombre de los archivos lo consideran; sin
  segundo comprador, el documento queda igual que hoy.
- Spec §1.13 · RN-10 (la escritura sale de una matriz vigente; la de ejemplo sirve solo para la muestra, RF-58) ·
  RN-12 (solo muestras ficticias en repo, issue y pruebas) · RF-60 (mismo bloque: tipo de cédula, RUT en palabras,
  régimen y cónyuge del fiador) · RF-58 (bloque 1: matrices por mutuaria, validación de etiquetas al subir).
- Spec §1.14 · RF-68 (cotejo configurable por mutuaria, cuyo valor por omisión ya nombra «segundo comprador»): otra RF,
  fuera de esta tanda.
- ADR-009 (plantilla fija: la IA solo lee) · ADR-010 (nada sin confirmación humana; lo ausente sale `______`) ·
  ADR-045 (lo del rubro vive en el nicho, no en el núcleo) · ADR-050 y `capa_estructura_sass/06-plan-cierre-tandas.md`
  §5 C (la conversión de las matrices reales y su redacción final es del responsable, después de la tanda 3) · RO-86
  (`idea_base/` no se lee; se usa `muestras/`) · RO-99 (no fijar a mano lo que otra tarea puede ampliar).
- Notas del issue #65: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» · «Los datos
  ya guardados siguen abriendo sin migración manual» · «El nicho genérico sigue igual».
- **Respuestas** (`issue.md` §Respuestas). Ninguna pregunta era de RF-59; estas tocan su borde y se aplican aquí:
  - RF-64 · P2: «Se comparan también RUT, nombre y estado civil del segundo comprador cuando exista. Si las reglas fijas
    no pueden distinguir de qué comprador es el dato, no se avisa ni se adivina.» → la comparación entre documentos del
    segundo comprador es de RF-64 (bloque 4) y usa las claves `comprador2.nombre`, `.rut` y `.estadoCivil` que fija C1
    (§3 NO, §6).
  - INT-1 · P1: «Una etiqueta derivada da por presente el campo del que sale y no aparece como faltante.» → vale para las
    etiquetas que este bloque arma para el segundo comprador (§6).
  - RF-65 · P2: un dato de nivel bajo exige confirmación. Un `comprador2.*` sin valor no recibe nivel
    (`01-spec-RF-65.md` §3 SÍ, «sin valor no reciben `level`»), así que C3 sigue igual (§6).
- Código medido (FA-48, 23-dic-2026). La premisa es cierta: nada está hecho. Grep `comprador2|segundo comprador` fuera
  de `.fabrica` y `docs/_md` solo encuentra el mapa de la Spec, `.gitleaksignore` y el plan de cierre.
  - `capausuario_nicho_juridico/lib/pack.ts:26-37`: 11 campos `comprador.*` (grupo «Comprador»); `:40-47`: patrón del
    fiador con el interruptor `fiador.tiene` (boolean, `humanReview`, `defaultValue: "false"`) y `showIf` en los demás;
    `:108` `ESCRITURA_FIELDS` = todas las claves de `fields`; `:149` `INFORME_CIERRE_FIELDS` (solo
    `comprador.nombre` y `comprador.rut`); `:200` `prepareEscritura` (don/doña, estado civil en texto, comparecencia
    del cónyuge con sociedad conyugal, numeración de cláusulas); `:249` `fileNameComprador`; `:259`
    `informeFinalBlocks` («I. Deudor», tabla Nombre/RUT); `:587` y `:595` los dos cotejos (`visto-bueno` con
    `comprador.nombre`, `.rut` y `.estadoCivil`; `inscripciones-cbr` con `.nombre` y `.rut`).
  - `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` arma la plantilla de ejemplo
    `plantillas/escritura-compraventa-mutuo.docx` (`pnpm --filter capausuario_nicho_juridico plantilla`): portada,
    comparecencia, cláusulas COMPRAVENTA y MUTUO, firmas. Hoy el fiador usa `p("{#fiador.tiene}…{/fiador.tiene}")`,
    que deja un párrafo vacío cuando no hay fiador.
  - `capabase_core/src/render/docx.ts:90-93`: docxtemplater con `paragraphLoop: true` (si la apertura y el cierre de
    una condición están solos en su párrafo, esos párrafos desaparecen) y `nullGetter` → `______`.
  - `capabase_core/src/engine/data.ts:35-41`: un campo inactivo por `showIf` llega a la plantilla como `null` y un
    boolean como `true`/`false` real; `values.ts:84-89` `isFieldActive` mira una sola condición (sin cadena).
  - `capabase_core/src/engine/capabase.ts:1519`: `pendingApproval` lee `job.fields[f.key]?.` → una operación guardada
    sin las claves nuevas no pide confirmarlas; `:1534` `approve` responde 409 «Falta confirmar: …» / «Corrige: …»;
    `data.ts:93` mensaje «Falta {label en minúsculas}»; `data.ts:97` RUT con dígito verificador inválido.
  - `capabase_core/src/engine/capabase.ts:1736-1740`: el cotejo descarta los campos sin valor (sin segundo comprador
    la lista de ítems queda como hoy; `tests/informe-final.test.ts` fija los 4 ítems del cotejo del Conservador).
  - `capabase_core/src/ai/heuristic.ts:36-37`: el lector local solo busca por `aliases`; un campo sin alias queda vacío.
  - `app/(app)/operaciones/[id]/revision/page.tsx:106-118` agrupa los campos activos por `group` sin lista fija, y
    `components/review/field-row.tsx:20,36` admite un `state` indefinido («Sin dato»): el grupo nuevo aparece solo.
- Specs hermanas leídas: `01-spec-RF-60.md` (mismo bloque) deja a esta spec los datos del segundo comprador (§3 NO:
  «Los datos del segundo comprador no son de esta spec … su spec los toma de aquí»; §6: «el segundo comprador lleva su
  propio `tipoCedula` con la misma regla que el primero») → en el SÍ y en C1 y C15. `01-spec-RF-62.md` usa
  `comprador2.tiene`, `.nombre` y `.rut` (búsqueda y lista). `01-spec-INT-1.md` S3 une la cédula del segundo comprador
  con filas condicionales que este bloque deja sin trabajo (C15). Grep `→ #65` en `.fabrica/tareas/`: nada dejado a RF-59.

## 3. Alcance
**SÍ**
- Campos `comprador2.*` en el pack jurídico, uno por cada campo `comprador.*` (los 11 de hoy y los que RF-60 agrega al
  comprador en este mismo bloque: `comprador.tipoCedula` y `comprador.conyugeTipoCedula`), con el mismo tipo,
  opciones, unidad, decimales, `required` y `humanReview`, grupo «Segundo comprador», sin `aliases`; las 11 de hoy con
  estas etiquetas (S1, S3): «Nombre del segundo comprador», «RUT del segundo comprador», «Tratamiento del segundo
  comprador», «Nacionalidad del segundo comprador», «Estado civil del segundo comprador», «Régimen matrimonial del
  segundo comprador», «Nombre del cónyuge del segundo comprador», «RUT del cónyuge del segundo comprador», «Profesión u
  oficio del segundo comprador», «Domicilio del segundo comprador», «Comuna del segundo comprador».
- Interruptor `comprador2.tiene` «¿Hay segundo comprador?» (boolean, `humanReview`, `defaultValue: "false"`, como
  `fiador.tiene`); los campos del segundo comprador solo se activan con él en «true», y los de cónyuge y régimen además
  con su estado civil «Casado(a)», igual que los del primero (S2).
- Orden: el grupo «Segundo comprador» va justo después de los campos `comprador.*` y antes de `fiador.tiene`; todas las
  claves `comprador2.*` entran a la escritura; `comprador2.tiene`, `.nombre` y `.rut` entran al informe final de cierre.
- `prepareEscritura` calcula para el segundo comprador lo mismo que para el primero (don/doña, domiciliado/a, estado
  civil en texto con régimen, comparecencia del cónyuge con sociedad conyugal y, con RF-60, el texto de su cédula
  `comprador2.cedulaTexto` y el de la cédula de su cónyuge `comprador2.conyugeCedulaTexto`).
- Plantilla de ejemplo (`construir-plantilla.mjs` y el `.docx` regenerado): el segundo comprador aparece en la portada,
  la comparecencia (con los mismos datos que el primero, su cédula como `{comprador2.cedulaTexto} número
  {comprador2.rut}`), la comparecencia de su cónyuge si corresponde, las cláusulas COMPRAVENTA y MUTUO y las firmas,
  todo dentro de condiciones sobre `comprador2.tiene` que no dejan párrafos vacíos.
- Informe final (borrador y cierre): con segundo comprador, «I. Deudores» y dos filas más (S5); sin él, igual que hoy.
- Nombre de los archivos de escritura, borrador del informe e informe final: «… {nombre 1} y {nombre 2}» con segundo
  comprador; igual que hoy sin él (S4).
- Cotejos `visto-bueno` e `inscripciones-cbr`: cada dato `comprador.X` que cotejan hoy tiene su `comprador2.X` (S8).
- Datos ya guardados sin las claves nuevas: se revisan, aprueban y generan igual que hoy, sin migración.

**NO**
- Tipo de cédula del comprador y de su cónyuge, RUT en palabras, y régimen y cónyuge del fiador (→ #65 RF-60 · Spec
  §1.13; `01-spec-RF-60.md` §3 SÍ): mismo bloque 2. Esta spec solo agrega sus gemelos `comprador2.*` (C1, C15).
- Comparar RUT, nombre y estado civil del segundo comprador entre los documentos de la operación (→ #65 RF-64 · Spec
  §1.13 · `issue.md` §Respuestas RF-64 · P2): bloque 4 de esta tanda; usa las claves de C1.
- Validación de etiquetas al subir una matriz y la elección de la matriz por mutuaria y proyecto (→ #65 RF-58 · Spec
  §1.13, bloque 1 de esta tanda).
- Mostrar o buscar el segundo comprador en la lista, la búsqueda o Inicio (→ #65 RF-62 · Spec §1.13;
  `01-spec-RF-62.md` §3 SÍ (b), bloque 6 de esta tanda).
- Cotejo configurable por mutuaria (RF-68 · Spec §1.14): no está entre los requisitos de #65; el plan de cierre lo
  pone en la tanda 4 (`capa_estructura_sass/06-plan-cierre-tandas.md:14`).
- Alias de lectura y una muestra ficticia con dos compradores: «Fuera de la Spec».
- Cambios en el núcleo (`capabase_core/**`), en la pantalla de revisión, en `muestras/`, en
  `scripts/generar-muestras.mjs`, en `tests/informe-final.test.ts`, en el nicho genérico, rutas o dependencias nuevas.
  (`tests/flujo-escritura.test.ts` solo lo toca RF-60, por su §4.)
- Rehacer la redacción legal de la plantilla fuera de lo que agrega el segundo comprador (S6).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | campos `comprador2.*` e interruptor; `prepareEscritura`; nombre de archivos; `informeFinalBlocks`; `INFORME_CIERRE_FIELDS`; campos de los dos cotejos |
| `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` | modificar | segundo comprador en portada, comparecencia, cónyuge, COMPRAVENTA, MUTUO y firmas, dentro de condiciones |
| `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` | modificar | regenerada con `pnpm --filter capausuario_nicho_juridico plantilla` |
| `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` | crear | pruebas de C1–C13 y C15 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (la plantilla de ejemplo no está en `plantillas/produccion/**`).

**Datos de las pruebas** (todos inventados, RN-12), salvo que el criterio diga otro:
- **Operación M**: `Capabase` con `MemoryStore`, `LocalStorage` en una carpeta temporal y `LocalGateway` (sin IA ni
  red), una empresa registrada, el primer registro de `mutuarias` y de `proyectos`; trabajo `escritura` «Camila Rojas
  Muñoz» con los 4 archivos de `muestras/Operación de ejemplo` que no empiezan con «Borrador» ni «Inscripciones»,
  procesado, con las mismas correcciones que `tests/flujo-escritura.test.ts` (que, por RF-60, incluyen
  `comprador.tipoCedula` «Nacional») y luego todo lo pendiente confirmado.
- **Segundo comprador P**, cargado con `reviewFields` sobre M: `comprador2.tiene` «true», `.nombre` «PEDRO PRUEBA
  DOS», `.rut` «12.345.678-5», `.genero` «Masculino», `.nacionalidad` «chileno», `.estadoCivil` «Soltero(a)»,
  `.tipoCedula` «Nacional», `.profesion` «profesor», `.domicilio` «Calle Inventada 123», `.comuna` «Rancagua».
- **D**: un `TemplateData` con `comprador` `{ nombre: "CAMILA ANDREA ROJAS MUÑOZ", rut: "11.111.111-1", genero:
  "Femenino", estadoCivil: "Soltero(a)" }`, `hoy` fijo y sin la clave `comprador2` (como una operación guardada antes
  del cambio).
- «Párrafo de comparecencia» = el párrafo del Markdown de la escritura que contiene «ante mí».

**Del cambio** (todos citan Spec §1.13 RF-59):
- **C1** · Dado `pack.fields` · Cuando se recorre cada campo cuya clave empieza con `comprador.` · Entonces existe
  `comprador2.<mismo sufijo>` con el mismo `type`, `options`, `unit`, `decimals`, `required` y `humanReview`, `group`
  «Segundo comprador», sin `aliases` y una etiqueta que contiene «segundo comprador» y no repite la de otro campo; si el
  original no tiene `showIf`, el gemelo tiene `showIf: { key: "comprador2.tiene", equals: "true" }`; si lo tiene sobre
  `comprador.Y`, el gemelo lo tiene sobre `comprador2.Y` con el mismo `equals`; las 11 etiquetas de §3 SÍ están; y
  existen `comprador2.tipoCedula` y `comprador2.conyugeTipoCedula` · **Verifica:**
  `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C1 · el segundo comprador tiene los mismos datos y
  reglas que el primero»
- **C2** · Dado `pack` · Cuando se busca `comprador2.tiene` · Entonces es `type: "boolean"`, `label` «¿Hay segundo
  comprador?», `group` «Segundo comprador», `humanReview: true`, `defaultValue: "false"` y sin `showIf`; en
  `pack.fields` todos los `comprador2.*` quedan después del último `comprador.*` y antes de `fiador.tiene`; la plantilla
  `escritura` incluye todas las claves `comprador2.*` y `informe-final-cierre` incluye `comprador2.tiene`, `.nombre` y
  `.rut` · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C2 · interruptor, orden y
  plantillas»
- **C3** · Dado la operación M recién procesada (antes de corregir y confirmar) · Cuando se lee `job.fields` y
  `app.pendingApproval(job)` · Entonces `comprador2.tiene` vale «false» con `requiresConfirmation: true`, todo otro
  `comprador2.*` vale `null` con `requiresConfirmation: false`, y `unconfirmed` contiene «¿Hay segundo comprador?» y
  ninguna otra etiqueta con «segundo comprador» · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts`
  › «C3 · la muestra no tiene segundo comprador y se confirma»
- **C4** · Dado la operación M con solo `comprador2.tiene` «true» · Cuando se llama `app.pendingApproval(job)` y luego
  `app.approve` · Entonces `errors` contiene «Falta nombre del segundo comprador», «Falta rut del segundo comprador»,
  «Falta tratamiento del segundo comprador», «Falta nacionalidad del segundo comprador», «Falta estado civil del
  segundo comprador», «Falta profesión u oficio del segundo comprador» y «Falta domicilio del segundo comprador», y
  `approve` se rechaza con 409 y un mensaje que contiene «Corrige: »; con `comprador2.rut` «12.345.678-9», `errors`
  contiene «RUT del segundo comprador: el RUT 12.345.678-9 no es válido (dígito verificador)»; con
  `comprador2.estadoCivil` «Casado(a)», contiene «Falta régimen matrimonial del segundo comprador» · **Verifica:**
  `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C4 · faltan datos del segundo comprador y no se
  aprueba»
- **C5** · Dado la operación M con el segundo comprador P · Cuando se aprueba y se lee el Markdown de la escritura ·
  Entonces el párrafo de comparecencia contiene «doña CAMILA ANDREA ROJAS MUÑOZ**, chilena, soltera, empleada»,
  «don PEDRO PRUEBA DOS», «chileno, soltero, profesor», «12.345.678-5» y «domiciliado en Calle Inventada 123, comuna
  de Rancagua»; el texto anterior a «ante mí» contiene «PEDRO PRUEBA DOS»; los párrafos que contienen «: COMPRAVENTA.»
  y «: MUTUO HIPOTECARIO ENDOSABLE.» contienen «PEDRO PRUEBA DOS»; después de «Doy fe.» hay una línea igual a
  «PEDRO PRUEBA DOS»; y el número de «______» es el mismo que en la escritura de M sin segundo comprador
  · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C5 · la escritura de ejemplo incluye
  al segundo comprador»
- **C6** · Dado M con P cambiado a `.estadoCivil` «Casado(a)», `.regimen` «Sociedad conyugal», `.conyuge` «ANA CONYUGE
  PRUEBA» y `.conyugeRut` «22.222.222-2» · Cuando se aprueba · Entonces el párrafo de comparecencia contiene «casado y
  bajo el régimen de sociedad conyugal» y un párrafo contiene «Comparece además don(ña) ANA CONYUGE PRUEBA» y
  «22.222.222-2»; con `.regimen` «Separación total de bienes», el Markdown contiene «casado y separado totalmente de
  bienes» y no contiene «ANA CONYUGE PRUEBA» · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts`
  › «C6 · el cónyuge del segundo comprador comparece con sociedad conyugal»
- **C7** · Dado M con `comprador2.nombre` «PEDRO PRUEBA DOS» y `comprador2.rut` «12.345.678-5» cargados en una revisión
  anterior y después `comprador2.tiene` puesto en «false» · Cuando se aprueba · Entonces ni el Markdown de la escritura
  ni el del borrador del informe final contienen «PEDRO PRUEBA DOS» ni «segundo deudor», y `job.outputs[0].deliveredTo`
  termina en «/Compraventa CAMILA ANDREA ROJAS MUÑOZ.docx» · **Verifica:**
  `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C7 · sin segundo comprador nada suyo llega al
  documento»
- **C8** · Dado D y D' = D más `comprador2: { tiene: false, nombre: "PEDRO PRUEBA DOS" }` · Cuando se llaman, cada vez
  sobre una copia, `prepare` de `escritura`, `fileName` de `escritura`, `informe-final` e `informe-final-cierre` y
  `renderBlocks` de `informe-final` e `informe-final-cierre` con D y con D' · Entonces nada lanza error; `fileName` y
  `renderBlocks` dan lo mismo con D que con D'; el resultado de `prepare` con D y con D' es igual en todo salvo la clave
  `comprador2`; los nombres son «Compraventa CAMILA ANDREA ROJAS MUÑOZ», «Informe final (borrador) CAMILA ANDREA ROJAS
  MUÑOZ» e «Informe final CAMILA ANDREA ROJAS MUÑOZ»; y los bloques traen el título «I. Deudor» seguido de una tabla
  con exactamente 2 filas («Nombre», «RUT») · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts`
  › «C8 · datos guardados sin segundo comprador salen igual»
- **C9** · Dado `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` · Cuando se lee su
  `word/document.xml` (texto de cada `<w:p>` = sus `<w:t>` unidos) y se recorren sus etiquetas `{…}` en orden ·
  Entonces (a) toda etiqueta que nombra `comprador2.`, salvo las propias `{#comprador2.tiene}` y `{/comprador2.tiene}`,
  queda entre un `{#comprador2.tiene}` y su `{/comprador2.tiene}`; (b) si una apertura y su cierre están en el mismo
  párrafo, ese párrafo sin ese tramo conserva texto que no es espacio; (c) si están en párrafos distintos, cada uno
  está solo en su párrafo; y hay al menos un `{comprador2.nombre}` · **Verifica:**
  `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C9 · la plantilla no deja párrafos vacíos sin segundo
  comprador»
- **C10** · Dado M con el segundo comprador P · Cuando se aprueba · Entonces `job.outputs[0].deliveredTo` termina en
  «/Compraventa CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS.docx» y el `fileName` que devuelve `app.renderOutput` del
  borrador del informe (`job.outputs[1]`, formato «md») empieza con «Informe final (borrador) CAMILA ANDREA ROJAS MUÑOZ
  y PEDRO PRUEBA DOS» · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C10 · el nombre de
  los archivos incluye al segundo comprador»
- **C11** · Dado D'' = D más `comprador2: { tiene: true, nombre: "PEDRO PRUEBA DOS", rut: "12.345.678-5" }` · Cuando se
  llama `renderBlocks` de `informe-final` y de `informe-final-cierre` · Entonces cada uno trae un título de nivel 2
  «I. Deudores» seguido de una tabla cuyas filas son, en orden, `["Nombre", "CAMILA ANDREA ROJAS MUÑOZ"]`, `["RUT",
  "11.111.111-1"]`, `["Nombre del segundo deudor", "PEDRO PRUEBA DOS"]` y `["RUT del segundo deudor", "12.345.678-5"]`;
  y `fileName` de `informe-final-cierre` con D'' da «Informe final CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS» ·
  **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C11 · el informe final nombra a los dos
  deudores»
- **C12** · Dado M con el segundo comprador P · Cuando se llama `app.compare(s, id, "visto-bueno", …)` con
  «borrador.txt» cuyo texto incluye «PEDRO PRUEBA DOS» y «12.345.678-5» · Entonces `items` trae `comprador2.nombre`,
  `comprador2.rut` y `comprador2.estadoCivil`, y los dos primeros con `status: "match"`; con un «borrador.txt» sin esos
  dos textos, esos dos ítems no son «match» y `allMatch` es `false`; y en M sin segundo comprador ninguna clave de
  `items` empieza con `comprador2.` · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C12 ·
  el cotejo del visto bueno revisa al segundo comprador»
- **C13** · Dado `pack.compare` · Cuando se recorre cada cotejo · Entonces por cada clave `comprador.X` de su lista
  está también `comprador2.X` (en `inscripciones-cbr`: `comprador2.nombre` y `comprador2.rut`; en `visto-bueno`, además,
  `comprador2.estadoCivil`) · **Verifica:** `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C13 · los dos
  cotejos incluyen al segundo comprador»
- **C14** · Dado la rama del bloque terminada · Cuando se corre `pnpm --filter capausuario_nicho_juridico exec vitest
  run tests/flujo-escritura.test.ts tests/informe-final.test.ts` · Entonces termina con código 0 y 3 pruebas pasadas
  (fijan la escritura, el informe, los nombres de archivo y los 4 ítems del cotejo del Conservador de una operación sin
  segundo comprador: «igual que hoy») · **Verifica:** el comando y su salida (es un comando porque mide pruebas que ya
  existen y que esta RF no toca; hoy son 1 + 2 pruebas, medido con Grep).
- **C15** · Dado D'' más `comprador2.tipoCedula` «De extranjería», `comprador2.estadoCivil` «Casado(a)» y
  `comprador2.conyugeTipoCedula` «Nacional» · Cuando se llama `prepare` de `escritura` · Entonces
  `comprador2.cedulaTexto` es «cédula de identidad para extranjeros» y `comprador2.conyugeCedulaTexto` es «cédula
  nacional de identidad» (los textos de RF-60 · S1); sin `tipoCedula` en `comprador2`, `comprador2.cedulaTexto` es
  «______»; y en M con P aprobada, el párrafo de comparecencia contiene «PEDRO PRUEBA DOS» seguido, antes de
  «12.345.678-5», de «cédula nacional de identidad número » · **Verifica:**
  `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C15 · la cédula del segundo comprador sigue la regla
  del primero»

Camino de error: C4 (mensajes literales del núcleo, `data.ts:93,97`, y el 409 de `approve`). Regla D: esta RF no agrega
botones ni mutaciones; la revisión usa los controles y el guardado que ya existen.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura nueva a la base ni al orquestador: los campos nuevos se guardan en el trabajo
  como los demás, y solo cuando una persona los carga o los lee la IA. Las pruebas usan `MemoryStore` y datos
  inventados. Una operación guardada sin las claves nuevas no pide confirmarlas (`capabase.ts:1519`) y genera igual (C8).
- **Nivel esperado: alto.** Lo sube `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx`
  (`factory.config.json` → `riesgo.reglas_proyecto`, patrón `capausuario_nicho_juridico/plantillas/**`, «plantilla fija
  de la escritura: texto legal que llega a notaría»). `lib/pack.ts`, el script y la prueba son bajo. Tocar
  `capabase_core/src/engine/**` o `src/api/**` también sería alto (fuera de alcance). La tanda ya es alta por su núcleo.
- **RF-60 en el mismo bloque:** C1 recorre los `comprador.*` que haya al construir, así que los campos que RF-60 agrega
  al comprador exigen su gemelo `comprador2.*` (y C1 los nombra). C15 usa los textos de cédula de RF-60 (S1 de su spec):
  si su revisión los cambia, C15 los sigue. C5 no fija «cédula nacional de identidad»; C15 sí, para el segundo comprador.
- **INT-1:** con C15 cumplido, sus filas condicionales de `pack.ts` y `construir-plantilla.mjs` (S3 de
  `01-spec-INT-1.md`) quedan sin trabajo.
- **RF-58 (bloque 1) e INT-1 · P1:** si la validación de etiquetas al subir una matriz lista las que «faltan», las
  `comprador2.*` aparecerán para una matriz sin segundo comprador (solo informa). Por la respuesta INT-1 · P1, una
  etiqueta derivada que arma este bloque (`comprador2.cedulaTexto`, `comprador2.conyugeCedulaTexto`) da por presente el
  campo del que sale; cómo calza lo prueba INT-1.
- **RF-64 · P2 (bloque 4):** compara el segundo comprador entre documentos con las claves de C1. Su spec se rehace con
  esa respuesta en esta misma ronda; si al construir el bloque 4 no lo trae en su SÍ, es alcance sin dueño para INT-1.
- **RF-65 · P2 (bloque 5):** un dato de nivel bajo exige confirmación, pero los `comprador2.*` sin valor no reciben
  nivel, así que C3 («todo otro `comprador2.*` … `requiresConfirmation: false`») sigue valiendo después del bloque 5.
- **Cotejo con datos inactivos:** el cotejo del núcleo usa el valor guardado aunque el campo esté inactivo
  (`capabase.ts:1736-1740`): si alguien carga un segundo comprador y luego pone el interruptor en «false», el cotejo
  igual lo revisa. Corregirlo es del núcleo (riesgo alto) y queda fuera.
- **S1** · Clave `comprador2.` y grupo «Segundo comprador»; las etiquetas siguen la del primero con «del segundo
  comprador» (§3 SÍ), para que «Falta …» y «Falta confirmar: …» no se confundan con las del primero (`data.ts:93`,
  `capabase.ts:1534`).
- **S2** · El interruptor copia a `fiador.tiene` (`pack.ts:40`): confirmación obligatoria y «false» por omisión, porque
  que haya o no un segundo comprador cambia las partes de la escritura y no se supone (ADR-010). Agrega una confirmación
  a cada operación nueva.
- **S3** · Sin `aliases`: con los del primero, el lector local copiaría sus datos al segundo (`heuristic.ts:36-37`). La
  lectura con IA usa etiqueta y grupo; el lector local deja el segundo comprador vacío.
- **S4** · Nombre de archivo: «{nombre 1} y {nombre 2}» solo si `comprador2.tiene` es verdadero y hay nombre; si no, el
  de hoy. La carpeta de entrega (`deliveryPath`, con el nombre del trabajo) no cambia.
- **S5** · Informe final: con segundo comprador, título «I. Deudores» y filas «Nombre del segundo deudor» y «RUT del
  segundo deudor» después de las del primero; sin él, «I. Deudor» y la tabla de hoy. El resto del informe no cambia.
- **S6** · La redacción de lo que se agrega a la plantilla de ejemplo la decide el constructor, siempre dentro de las
  condiciones sobre `comprador2.tiene` (C9). Puede usar plural («quienes compran») solo dentro de ellas. La plantilla
  sirve solo para la muestra (RF-58); las matrices reales y su texto las convierte el responsable (plan §5 C).
- **S7** · «Igual que hoy» se mide así: C7 (nada del segundo llega al documento), C8 (los datos guardados dan lo mismo),
  C9 (sin párrafos vacíos nuevos en Word) y C14 (las pruebas que ya fijan la escritura y el informe siguen en verde).
- **S8** · «El cotejo lo considera» = los dos cotejos de `pack.compare` revisan del segundo comprador los mismos datos
  que del primero: nombre, RUT y estado civil en el visto bueno; nombre y RUT en el del Conservador. Los textos de
  aprobación fijos de los cotejos no cambian. Coincide con lo que la respuesta RF-64 · P2 pide comparar entre documentos.

## 7. Preguntas abiertas
- Ninguna. Ninguna respuesta del issue era de RF-59; lo que la Spec no dice va como supuesto (S1–S8), como pide el issue.

## 8. Fuera de la Spec
- Validar que el RUT del segundo comprador sea distinto del vendedor y del primer comprador: RF-59 no lo pide; RF-64
  compara entre documentos (respuesta RF-64 · P2), no exige que dos personas tengan RUT distintos.
- Alias de lectura para una ODE con dos compradores y una muestra ficticia con dos compradores: RF-59 no los pide y no
  se conocen los rótulos reales (están en `idea_base/`, RO-86).
- Que el cotejo ignore los datos de un segundo comprador desactivado: es del núcleo (§6).

---

<!-- 01-spec-RF-60.md -->
# Spec · tarea 65 · RF-60 · Datos de las personas (tanda 3, bloque 2)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 · **Bloque:** 2 «personas: segundo comprador y datos» (con RF-59)

## 1. Objetivo
En la revisión de una operación del nicho jurídico, quien revisa elige el tipo de cédula (nacional o de extranjería) del
comprador, del cónyuge, del fiador y del mandatario. La escritura escribe el texto de cada una. Cada matriz puede usar
el RUT en palabras como etiqueta. Si el fiador es casado, su régimen y su cónyuge se piden y quedan de confirmación
obligatoria, como ya pasa con el estado civil.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-60** (línea 190; sin ⚠ en el mapa). Reglas del tramo: RN-10 (la escritura sale solo de una
  matriz), RN-12 (en las pruebas solo van muestras ficticias).
- ADR-009 (la plantilla es fija y la IA solo lee) · ADR-010 (nada se inventa: un dato ausente sale `______`) · ADR-045
  (el núcleo no usa términos del rubro) · ADR-002 (el dominio va en `lib/pack.ts`; lo que sirve a todos, al núcleo).
- RO-86 (las pruebas no usan `idea_base/`, sino `muestras/`) · RO-99 (un campo obligatorio nuevo obliga a revisar las
  pruebas que exigen una revisión sin errores: §4).
- `issue.md:16` «Notas»: los datos ya guardados siguen abriendo sin migración manual; lo que la Spec no dice se resuelve
  con el supuesto más simple, escrito aquí (§6).
- **Respuestas** (`issue.md:19-31`, 23-dic-2026). Ninguna es para RF-60 y ninguna contradice un criterio de esta spec.
  Una toca las etiquetas que esta spec agrega:
  - **INT-1 · P1** (`issue.md:31`): «Una etiqueta derivada da por presente el campo del que sale y no aparece como
    faltante». Las etiquetas `*.cedulaTexto` y `fiador.estadoCivilTexto` de esta spec son derivadas: §3 NO y §6
    «Para el bloque 1 (RF-58) y la integración (INT-1)» dejan el campo de origen de cada una.
  - RF-64 · P2 (`issue.md:24`) compara RUT, nombre y estado civil del segundo comprador: es del bloque 4, no cambia nada
    aquí.
- Código medido (FA-48, 23-dic-2026), **nada de RF-60 existe hoy**:
  - `capausuario_nicho_juridico/lib/pack.ts:21-52` no tiene un campo de tipo de cédula. El fiador no tiene régimen ni cónyuge.
  - `pack.ts:214` arma el estado civil del fiador sin régimen (`estadoCivilTexto(f.estadoCivil, null, …)`).
  - `scripts/construir-plantilla.mjs:40,46,47,76` deja escrito «cédula nacional de identidad número {…rut}» para las 4
    personas; `:42` y `:44` lo dejan para los representantes del vendedor y del acreedor.
  - `capabase_core/src/engine/data.ts:39-58` arma `x_palabras` solo para los tipos número, monto, porcentaje y fecha. Un RUT no lo tiene.
  - `capabase_core/src/engine/capabase.ts:1504-1510`: tras `reviewFields`, un campo activo con `humanReview` vuelve a
    pedir confirmación; así un campo que se activa al revisar (el régimen del fiador) queda pendiente (C7).
- Sin adjuntos.

## 3. Alcance
**SÍ**
- Se agregan 4 campos enum en el pack, con las opciones «Nacional» y «De extranjería»:
  - `comprador.tipoCedula`, obligatorio;
  - `comprador.conyugeTipoCedula`, visible si el comprador es «Casado(a)»;
  - `fiador.tipoCedula`, obligatorio y visible si hay fiador;
  - `mandatario.tipoCedula`, opcional.
- La regla de cada uno es la misma que la del RUT de esa persona en `pack.ts:28,34,42,51`.
- La preparación de la escritura arma para cada persona el texto de su cédula:
  - en `comprador.cedulaTexto`, `comprador.conyugeCedulaTexto`, `fiador.cedulaTexto` y `mandatario.cedulaTexto`;
  - «Nacional» da «cédula nacional de identidad» y «De extranjería» da «cédula de identidad para extranjeros»;
  - sin dato, el texto es `______` (ADR-010). Esto vale también para una operación guardada antes de este cambio.
- En la plantilla de ejemplo, las 4 menciones «cédula nacional de identidad número {…rut}» de esas personas pasan a la
  etiqueta de texto de cada una. Se regenera `plantillas/escritura-compraventa-mutuo.docx` con
  `scripts/construir-plantilla.mjs`. Las menciones de los representantes del vendedor y del acreedor no cambian.
- Etiqueta `{<campo rut>_palabras}` en los datos de cualquier plantilla:
  - vale para todo campo de tipo `rut`; queda en el núcleo porque el tipo `rut` y `util/chile.ts` ya viven ahí;
  - el cuerpo del RUT se escribe en palabras, sigue «guion» y después el dígito verificador en palabras («k» si es K);
  - un RUT vacío o con dígito verificador inválido da `null`, que sale `______`.
- Fiador casado: tres campos nuevos, visibles si `fiador.estadoCivil` es «Casado(a)»:
  - `fiador.regimen`: enum con las opciones de `REGIMENES`, obligatorio y de confirmación obligatoria;
  - `fiador.conyuge` (nombre) y `fiador.conyugeRut`: los dos de confirmación obligatoria.
- El estado civil del fiador en la escritura incluye su régimen. Usa la misma función que el del comprador (`pack.ts:207`).
- Ayuda de etiquetas en Plantillas: nombra `{comprador.cedulaTexto}` entre las etiquetas derivadas y `{comprador.rut_palabras}` entre las de palabras.
- `capabase_core/README.md` nombra los RUT en la línea de `{clave_palabras}`.

**NO**
- Lo siguiente sigue igual y no se agrega:
  - el tipo de cédula del cónyuge del fiador, y su texto en la escritura;
  - la comparecencia del cónyuge del fiador en la escritura (§8).
- No se toca la cédula de los representantes del vendedor, del acreedor ni del banco alzante. RF-61 se encarga de los mantenedores.
- No se usa `{…rut_palabras}` en la plantilla de ejemplo: RF-60 pide solo que esté disponible.
- No se cambia `isFieldActive` del núcleo para encadenar condiciones (§6, riesgo R3).
- No se agregan alias de lectura ni reglas que deduzcan el tipo de cédula desde la nacionalidad. Eso sería inventar (ADR-010).
- Los datos del segundo comprador no son de esta spec. RF-59 es del mismo bloque 2 de esta tanda y pide «los mismos datos y reglas de confirmación que el primero» (Spec §1.13 RF-59): su spec los toma de aquí.
- La validación de etiquetas al subir una matriz, su lista de etiquetas válidas y la regla de «faltan» que da por
  presente el campo de origen de una etiqueta derivada (→ #65 RF-58, bloque 1, e INT-1, bloque 9 · Spec §1.13 RF-58 ·
  `issue.md:31` Respuesta INT-1 · P1). §6 deja el origen de cada etiqueta que agrega esta spec.
- El cotejo (`comparisons` del pack) y el informe final no cambian. El cotejo de régimen y fiador es RF-68, fuera de esta tanda.
- No se toca el nicho genérico, no se agregan dependencias y no se refactoriza `estadoCivilTexto` ni el resto de `prepareEscritura`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | 7 campos nuevos, `TIPOS_CEDULA`, textos de cédula en `prepareEscritura` y régimen del fiador en su estado civil |
| `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` | modificar | 4 menciones de cédula → etiquetas `…cedulaTexto` |
| `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` | modificar | regenerada con `pnpm --filter capausuario_nicho_juridico plantilla` |
| `capabase_core/src/engine/data.ts` | modificar | `x_palabras` para campos `rut` |
| `capabase_core/src/util/chile.ts` | modificar | ayudante puro del RUT en palabras (si el constructor lo pone aquí) |
| `capabase_core/README.md` | modificar | línea de `{clave_palabras}` |
| `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` | modificar | ayuda de etiquetas: `{comprador.cedulaTexto}` y `{comprador.rut_palabras}` |
| `capabase_core/test/rut-palabras.test.ts` | crear | C9 |
| `capausuario_nicho_juridico/tests/datos-personas.test.ts` | crear | C1–C8 y C10 |
| `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` | modificar | la revisión elige `comprador.tipoCedula` «Nacional» para que siga en verde, porque el campo nuevo es obligatorio (RO-99); no se quita ninguna comprobación |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/65/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (la plantilla del nicho no está en `plantillas/produccion/**`).

**Del cambio** (todos citan Spec §1.13 RF-60):
- **C1** · Dado el `pack` del nicho jurídico · Cuando se leen sus `fields` · Entonces los 4 campos de tipo de cédula
  cumplen lo siguiente:
  - los 4 son `type: "enum"` con `options` exactamente `["Nacional", "De extranjería"]`;
  - `comprador.tipoCedula` tiene `required: true` y no tiene `showIf`;
  - `comprador.conyugeTipoCedula` tiene `showIf {key:"comprador.estadoCivil", equals:"Casado(a)"}` y no es obligatorio;
  - `fiador.tipoCedula` tiene `required: true` y `showIf {key:"fiador.tiene", equals:"true"}`;
  - `mandatario.tipoCedula` no es obligatorio y no tiene `showIf`;
  - los 4 están en `fields` de la plantilla `escritura`.

  · **Verifica:** `capausuario_nicho_juridico/tests/datos-personas.test.ts` › «C1 · tipo de cédula de las cuatro personas»
- **C2** · Dado un objeto de datos con estos valores:
  - comprador `{tipoCedula:"Nacional", conyugeTipoCedula:"De extranjería", estadoCivil:"Casado(a)", genero:"Femenino"}`;
  - fiador `{tiene:true, genero:"Masculino", tipoCedula:"De extranjería"}`;
  - mandatario `{nombre:"Mandatario Prueba", tipoCedula:"Nacional"}`.

  · Cuando se llama a `prepare` de la plantilla `escritura` · Entonces se cumple:
  - `comprador.cedulaTexto` es «cédula nacional de identidad»;
  - `comprador.conyugeCedulaTexto` es «cédula de identidad para extranjeros»;
  - `fiador.cedulaTexto` es «cédula de identidad para extranjeros»;
  - `mandatario.cedulaTexto` es «cédula nacional de identidad».

  · **Verifica:** `datos-personas.test.ts` › «C2 · texto de cada cédula»
- **C3** · Dado el mismo objeto de C2 pero sin `tipoCedula` ni `conyugeTipoCedula` en ninguna persona (es lo que trae
  una operación guardada antes de este cambio) · Cuando se llama a `prepare` · Entonces los 4 textos de cédula valen
  `"______"` · **Verifica:** `datos-personas.test.ts` › «C3 · cédula sin dato queda en blanco»
- **C4** · Dado `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` · Cuando se corren 2 comandos ·
  Entonces la salida es la siguiente:
  - `grep -c "cédula nacional de identidad número {" capausuario_nicho_juridico/scripts/construir-plantilla.mjs`
    imprime `2`. Hoy imprime `6` (medido: líneas 40, 42, 44, 46, 47 y 76). Quedan solo las líneas de
    `proyecto.representanteVendedorRut` y `mutuaria.representanteRut`;
  - `grep -cE "\{(comprador\.cedulaTexto\} número \{comprador\.rut|comprador\.conyugeCedulaTexto\} número \{comprador\.conyugeRut|fiador\.cedulaTexto\} número \{fiador\.rut|mandatario\.cedulaTexto\} número \{mandatario\.rut)\}" capausuario_nicho_juridico/scripts/construir-plantilla.mjs`
    imprime `4`.

  · **Verifica:** los dos comandos y su salida.
- **C5** · Dado lo siguiente:
  - una operación `escritura` con los 4 archivos de `muestras/Operación de ejemplo` (sin «Borrador» ni «Inscripciones»),
    con `MemoryStore`, `LocalStorage` temporal y `LocalGateway`, procesada;
  - revisada con los mismos valores que `tests/flujo-escritura.test.ts`, más `comprador.tipoCedula` «De extranjería»
    y `mandatario.tipoCedula` «Nacional»;
  - todo lo pendiente confirmado.

  · Cuando se aprueba y se lee la salida `escritura` en `md` · Entonces el texto cumple lo siguiente:
  - contiene «empleada, cédula de identidad para extranjeros número »;
  - calza con `/MANDATARIO[^\n]*cédula nacional de identidad número/`;
  - no contiene la secuencia `cedulaTexto`.

  · **Verifica:** `datos-personas.test.ts` › «C5 · la escritura de ejemplo escribe la cédula elegida»
- **C6** · Dado el `pack` · Cuando se leen sus `fields` · Entonces existen tres campos nuevos, los tres con
  `showIf {key:"fiador.estadoCivil", equals:"Casado(a)"}`, en la plantilla `escritura`:
  - `fiador.regimen`: `enum`, con `label` «Régimen matrimonial del fiador», `options` igual a `REGIMENES`,
    `required: true` y `humanReview: true`;
  - `fiador.conyuge`: `text`, con `label` «Nombre del cónyuge del fiador» y `humanReview: true`;
  - `fiador.conyugeRut`: `rut`, con `label` «RUT del cónyuge del fiador» y `humanReview: true`.

  · **Verifica:** `datos-personas.test.ts` › «C6 · régimen y cónyuge del fiador»
- **C7** · Dado lo siguiente:
  - la operación de C5 revisada y confirmada;
  - además, `reviewFields` con fiador `tiene` «true», `nombre` «Fiador Prueba», `rut` «11.111.111-1», `genero`
    «Masculino», `nacionalidad` «chileno», `profesion` «contador», `domicilio` «Calle Prueba 123», `tipoCedula`
    «Nacional» y `estadoCivil` «Casado(a)»;
  - sin régimen ni cónyuge del fiador.

  · Cuando se llama a `pendingApproval(job)` · Entonces se cumple:
  - `errors` contiene «Falta régimen matrimonial del fiador», el mensaje canónico del núcleo (`data.ts:93`);
  - `unconfirmed` contiene «Régimen matrimonial del fiador», «Nombre del cónyuge del fiador» y «RUT del cónyuge del fiador»;
  - `approve` rechaza la operación con 409.

  · **Verifica:** `datos-personas.test.ts` › «C7 · fiador casado exige régimen y confirmar al cónyuge»
- **C8** · Dado el estado de C7 · Cuando se hace lo siguiente:
  - se revisan `fiador.regimen` «Separación total de bienes», `fiador.conyuge` «Cónyuge Prueba» y `fiador.conyugeRut` «22.222.222-2»;
  - se confirma todo lo pendiente;
  - se aprueba.

  · Entonces el resultado es el siguiente:
  - antes de aprobar, `pendingApproval` es `{ unconfirmed: [], errors: [] }`;
  - el `md` de la escritura contiene «don Fiador Prueba, chileno, casado y separado totalmente de bienes, contador,
    cédula nacional de identidad número 11.111.111-1».

  · **Verifica:** `datos-personas.test.ts` › «C8 · la escritura escribe el régimen del fiador»
- **C9** · Dado un `Job` con 4 valores en el campo `persona.rut` (tipo `rut`, sin términos del rubro) · Cuando se
  llama a `buildTemplateData(job, [campo], ctx)` · Entonces `persona.rut_palabras` da lo siguiente:
  - con «11.111.111-1»: «once millones ciento once mil ciento once guion uno»;
  - con «10.000.030-K»: «diez millones treinta guion k»;
  - con `null`: `null`;
  - con «11.111.111-2» (dígito inválido): `null`.

  En los 4 casos `persona.rut` sigue siendo el valor formateado de hoy.
  · **Verifica:** `capabase_core/test/rut-palabras.test.ts` › «C9 · RUT en palabras»
- **C10** · Dado un `Job` de la plantilla `escritura` con estos valores:
  - `comprador.rut` «11.111.111-1» y `fiador.rut` «22.222.222-2»;
  - `fiador.tiene` «true» y `mandatario.rut` «11.111.111-1».

  · Cuando se llama a `buildTemplateData(job, templateFields(pack, escritura), ctx)` · Entonces
  `comprador.rut_palabras`, `fiador.rut_palabras` y `mandatario.rut_palabras` son textos que terminan en «guion uno»,
  «guion dos» y «guion uno». Así la etiqueta queda disponible para la matriz del nicho.
  · **Verifica:** `datos-personas.test.ts` › «C10 · RUT en palabras disponible en la escritura»
- **C11** · Dado `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` y `capabase_core/README.md` · Cuando se
  corren 3 comandos · Entonces la salida es la siguiente:
  - `grep -c "{comprador.cedulaTexto}" "capausuario_nicho_juridico/app/(app)/plantillas/page.tsx"` imprime un número
    `≥ 1`. Hoy imprime `0` (medido);
  - `grep -c "{comprador.rut_palabras}" "capausuario_nicho_juridico/app/(app)/plantillas/page.tsx"` imprime un número `≥ 1`;
  - `grep -n "clave_palabras" capabase_core/README.md` muestra una línea que contiene «RUT» (hoy la línea 36 dice
    «montos y fechas en palabras», sin «RUT»).

  · **Verifica:** los tres comandos. Es un texto de ayuda estático y no necesita un test de vitest.

No aplica la Regla D: no hay mutación nueva, porque los datos se guardan con la revisión existente (`reviewFields`).
El camino de error es el mensaje canónico del núcleo, `Falta <etiqueta>` (`data.ts:93`), y el 409 de `approve`
(`capabase.ts:1534`), cubiertos en C7.

## 6. Riesgos y supuestos
- **Riesgo de datos:** no hay escrituras irreversibles.
  - Los campos nuevos viajan en `job.fields`, el JSON que ya guarda el store, sin migración ni tabla nueva. No hay orquestador ni envío.
  - Una operación guardada abre igual: la revisión tolera un campo sin estado (`components/review/field-row.tsx:36`) y
    `reviewFields` lo crea al editarlo (`capabase.ts:1477`).
  - Si esa operación está en revisión, no se aprueba hasta elegir el tipo de cédula del comprador. Es lo esperado por ADR-010.
- **Riesgo de seguridad:** ninguno nuevo; no hay rutas ni permisos nuevos.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/data.ts` (`riesgo.reglas_proyecto`: «motor común») y
  `capausuario_nicho_juridico/plantillas/**` («texto legal que llega a notaría»). La tanda ya es alta por el núcleo de
  cobro y el resto: no entra sola.
- **R3:** `isFieldActive` mira una sola condición. Puede quedar un `fiador.estadoCivil` «Casado(a)» guardado con
  `fiador.tiene` «false», leído de un documento. En ese caso `fiador.regimen` quedaría activo y pediría el dato sin
  haber fiador. Es improbable con las muestras y no se corrige aquí (NO).
- **S1** · «Nacional» → «cédula nacional de identidad»: es el texto que la plantilla de ejemplo ya usa (`construir-plantilla.mjs:40`).
  «De extranjería» → «cédula de identidad para extranjeros»: es el nombre del documento que emite el Registro Civil.
  Es el supuesto más simple (`issue.md:16` «Notas») y lo corrige `smorales-ia` en la revisión. Cada matriz puede escribir su
  propio texto con `{#comprador.tipoCedula_es.de_extranjeria}`, que el núcleo ya arma para los enum (`data.ts:57`).
- **S2** · Cada tipo de cédula es obligatorio solo donde el RUT de esa persona lo es (`pack.ts:28,34,42,51`). No hay
  valor por omisión, porque suponer «Nacional» sería inventar (ADR-010).
- **S3** · «cónyuge» en la lista de RF-60 es el cónyuge del comprador, el único que comparece en la escritura
  (`construir-plantilla.mjs:46`). El cónyuge del fiador es nombre y RUT, igual que el del comprador (`pack.ts:33-34`).
- **S4** · El RUT en palabras se escribe así: el cuerpo con `integerToWords` del núcleo (`util/chile.ts:171`), «guion» y
  después el dígito en palabras («k» para K). Es el supuesto más simple (`issue.md:16`). Con un dígito inválido sale
  `______`, porque la validación ya marca ese RUT como error (`data.ts:97`).
- **S5** · El régimen del fiador entra en su estado civil de la escritura con la función del comprador (`pack.ts:169-196`).
  Sin régimen, el texto sigue siendo «casado/a» como hoy.
- **Para el bloque 1 (RF-58) y la integración (INT-1):** al subir una matriz, las etiquetas de esta spec no «sobran» y,
  por la Respuesta INT-1 · P1 (`issue.md:31`), cada derivada da por presente su campo de origen en «faltan»:

  | Etiqueta que arma esta spec | Campo de origen |
  |---|---|
  | `comprador.cedulaTexto` | `comprador.tipoCedula` |
  | `comprador.conyugeCedulaTexto` | `comprador.conyugeTipoCedula` |
  | `fiador.cedulaTexto` | `fiador.tipoCedula` |
  | `mandatario.cedulaTexto` | `mandatario.tipoCedula` |
  | `fiador.estadoCivilTexto` (ya existe; desde aquí suma el régimen) | `fiador.estadoCivil` y `fiador.regimen` |
  | `<campo rut>_palabras` (núcleo) | `<campo rut>`; ya lo cubre la regla de prefijo `<clave>_` de `01-spec-RF-58.md` S4 |

- **Para RF-59 (mismo bloque):** el segundo comprador lleva su propio `tipoCedula` y `conyugeTipoCedula` con la misma
  regla que el primero (RF-59 «los mismos datos y reglas de confirmación que el primero»).

## 7. Preguntas abiertas
- Ninguna. Las respuestas del issue no tocan RF-60; S1, S2, S4 y S5 siguen como supuesto más simple (`issue.md:16`) y
  `smorales-ia` los corrige en la revisión del PR.

## 8. Fuera de la Spec
- No se agrega lo siguiente porque la Spec no lo dice:
  - si el cónyuge del fiador comparece en la escritura para autorizar la fianza;
  - con qué texto lo haría.

  Hoy solo comparece el cónyuge del comprador en sociedad conyugal, una regla «a confirmar con el abogado» (`pack.ts:208`).
- No se agrega el tipo de cédula del cónyuge del fiador.
