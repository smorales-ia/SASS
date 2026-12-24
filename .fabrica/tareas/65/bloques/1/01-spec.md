# Spec · bloque 1/9 · matrices y mantenedores (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-58 · C1». -->

- **Bloque:** 1/9 · **RF:** RF-58, RF-61 · **Base:** sí

---

<!-- 01-spec-RF-58.md -->
# Spec · tarea 65 · RF-58 · Matrices por mutuaria y proyecto (tanda «cierre 3», bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 · **Bloque:** 1 (matrices y mantenedores, base)
- **Rehecha con las respuestas del issue** (`issue.md` §Respuestas: RF-58 · P1, RF-58 · P2 e INT-1 · P1, que cambia la
  regla de «faltan» que vive en esta RF). Reemplaza entera a la versión de la fase «solo specs».

## 1. Objetivo
Cada empresa mantiene en Plantillas varias matrices Word de una plantilla fija, cada una atada a un ítem de un
mantenedor (la mutuaria) y, si quiere, a otro (el proyecto), con versión, estado y autor. Al generar, el núcleo usa solo la
matriz vigente que corresponde a la operación y, si no hay, no genera nada y lo dice; la salida guarda qué matriz y qué
versión usó. Lo usa la persona administradora (sube y cambia el estado) y lo ve todo el equipo.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-58** (línea 188) y **RN-10** (línea 182); RN-12 (línea 184: solo muestras ficticias). Leídas por el mapa.
- **⚠ del mapa:** `docs/brain/spec-mapa.md` marca RF-58 «retirada». Es un falso positivo: la palabra está dentro de la lista
  de estados de la matriz (`borrador`, `vigente`, `retirada`); el texto de la Spec no la retira. Se trata como vigente
  (lo mismo dice la recepción, «Dudas» 1).
- ADR-009 (plantilla fija: la IA solo lee) · ADR-010 (`______`, nada sin persona) · ADR-045 (sin términos del rubro en lo
  común) · ADR-002 (lo genérico en el núcleo, lo del nicho en `lib/pack.ts`).
- RO-110 (cuerpo acotado antes de leerlo) · RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de escribir, lo ajeno
  404) en `docs/brain/reglas/capa-servidor.md` · RO-86 (usar `muestras/`, nunca `idea_base/`).
- Issue #65, «Notas»: lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec; matrices solo
  ficticias; lo genérico en el núcleo; los datos guardados siguen abriendo sin migración manual; componentes existentes;
  375 px sin desborde.
- **Respuestas** (`issue.md` §Respuestas):
  - RF-58 · P1: la plantilla propia anterior no se convierte ni se borra; se vuelve a subir como matriz → S6, C11, C26.
  - RF-58 · P2: los textos de interfaz de S8 quedan así → C6, C18–C23.
  - INT-1 · P1: una etiqueta derivada da por presente el campo del que sale y no aparece como faltante → S4, C5, C24, C27.
    La regla de «faltan» es de esta RF (validación al subir); por eso la respuesta entra aquí.
- Skills de proyecto: `reglas-proyecto` (§Mensajes, §Regla D, núcleo con prueba en `capabase_core/test/`), `stack-app`
  (primitivas propias, tablas → tarjetas a 375 px).
- Código medido (FA-48, 23-dic-2026): hoy hay **una** plantilla Word propia por empresa y por plantilla
  (`orgs/<org>/plantillas/<id>.docx`, `capabase_core/src/engine/capabase.ts` `setTemplateDocx` línea 1817 /
  `generateOne` línea 1612), sin mutuaria, sin versión ni estado; `generateOne` usa esa o el modelo del repo (`docxPath`)
  para cualquier operación. No existe `capabase_core/src/plantillas/` ni `OutputTemplate.matrixBy`. RF-58 no está hecho.
  La validación de hoy solo rechaza etiquetas mal escritas (`capabase.ts:1823-1829`); `prepareEscritura`
  (`capausuario_nicho_juridico/lib/pack.ts:200-247`) arma etiquetas derivadas (`comprador.don`,
  `comprador.estadoCivilTexto`, `inmueble.esDepartamento`…) que la plantilla de ejemplo usa en lugar de su campo de origen
  (`scripts/construir-plantilla.mjs:39-77`).
- Specs hermanas leídas: `01-spec-RF-61.md` (mismo bloque; también toca `types.ts`, `capabase.ts` y `lib/pack.ts`),
  `01-spec-RF-59.md` §6 y `01-spec-RF-60.md` §6 «Para el bloque 1 (RF-58) y la integración (INT-1)», `01-spec-INT-1.md`
  (C11, C18 y §6 «Choques»). Grep `→ #65` en las specs: ninguna deja alcance a esta.

## 3. Alcance
**SÍ**
- Núcleo genérico: una plantilla fija puede declarar `matrixBy: { catalog, optionalCatalog? }` (ids de mantenedor). El
  nicho jurídico la declara en `escritura` con `{ catalog: "mutuarias", optionalCatalog: "proyectos" }`.
- Núcleo genérico: una plantilla fija puede declarar `derivedTags: Record<etiqueta, claves de campo[]>`, las etiquetas que
  arma su `prepare` y los campos de los que salen. El nicho jurídico la declara en `escritura` para las etiquetas que arma
  hoy `prepareEscritura` (`pack.ts:204-225`).
- Subir una matriz (solo admin): archivo Word + ítem del mantenedor principal (obligatorio) + ítem del opcional
  (opcional). Queda `borrador`, con versión correlativa por plantilla y combinación de ítems, autor, fecha y huella.
- Al subir se validan las etiquetas: mal escritas → se rechaza (como hoy); las que faltan y las que sobran se informan,
  con la regla de S4 (una etiqueta derivada da por presente su campo de origen).
- Cambiar el estado (solo admin): `vigente` o `retirada`. Dejar una vigente retira la que estaba vigente en la misma
  combinación.
- Listar las matrices de una plantilla (todo rol de la empresa).
- Generar con la vigente de la mutuaria y el proyecto de la operación o, si no hay, la de la mutuaria sin proyecto
  (RN-10); si no hay ninguna, error literal de RF-58 y ninguna salida. Nunca la de otra mutuaria ni de otro proyecto.
- La plantilla propia subida antes por `PUT templates/:id/docx` no se usa para generar una plantilla con `matrixBy`, no se
  convierte en matriz y no se borra; sigue descargable para volver a subirla como matriz.
- La salida guarda matriz, versión y huella; una versión nueva no altera lo ya generado.
- El modelo de ejemplo del repo (`docxPath`) sirve solo para el trabajo de muestra (RF-32), marcado por el servidor.
- Plantillas sin `matrixBy` (nicho genérico, informes) siguen igual que hoy.
- SDK, rutas, aislamiento, solo lectura, baja de la empresa y `packInfo` al día con lo anterior.
- Pantalla: un panel genérico de matrices en `@capabase/estructura` (lista en tarjetas, subir, cambiar estado) que la
  página Plantillas del nicho jurídico monta para cada plantilla con `matrixBy`.
- Contrato de la UI y documento de privacidad: las rutas nuevas y la colección nueva.

**NO**
- RF-61 (mantenedores: bancos alzantes, apoderados, datos de proyectos): tiene su propia spec en esta tanda
  (`01-spec-RF-61.md`, mismo bloque 1 · Spec §1.13 RF-61).
- Declarar en `derivedTags` las etiquetas `*.cedulaTexto` de RF-60 y las `comprador2.*` de RF-59: sus campos de origen no
  existen hasta el bloque 2 (Spec §1.13 RF-59 y RF-60). Aquí queda el mecanismo genérico (C5); el registro de esas
  etiquetas lo anota §6 «Para el bloque 2 y la integración».
- Convertir o subir las matrices reales del cliente: es del responsable en su PC (plan `capa_estructura_sass/06-plan-cierre-tandas.md` §5 C), nunca de la factory (RN-12).
- Convertir en matriz, migrar o borrar la plantilla propia que una empresa ya subió (`issue.md` §Respuestas RF-58 · P1);
  cambiar o quitar las rutas `templates/:id/docx`, el botón «Descargar Word …» y la tarjeta de las plantillas sin `matrixBy`.
- Descargar o borrar una matriz subida; exportarla en `GET org/export`.
- Matrices para el informe final u otra plantilla que no sea `escritura`.
- Tocar el nicho genérico, `capa_estructura_sass/package.json`, `capausuario_nicho_juridico/package.json` o agregar una
  dependencia.
- Un refactor de `generateOne`, de `createJob`, de `prepareEscritura` o de la página Plantillas más allá de lo que piden
  los criterios.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OutputTemplate.matrixBy` y `OutputTemplate.derivedTags`; tipo `Matrix`; `GeneratedOutput.matrix`; `Job.sample`; `matrixBy` en `PackInfo.templates` |
| `capabase_core/src/plantillas/matrices.ts` | crear | subir, validar etiquetas (faltan con `derivedTags`, sobran), listar, cambiar estado y elegir la matriz de un trabajo (colección `matrices` solo por `paraEmpresa`) |
| `capabase_core/src/engine/capabase.ts` | modificar | métodos `listMatrices` · `uploadMatrix` · `setMatrixStatus`; `generateOne` usa la matriz elegida; `packInfo` expone `matrixBy`; `deleteOrg` borra la colección `matrices` |
| `capabase_core/src/bienvenida/muestra.ts` | modificar | marca `sample: true` en el trabajo de muestra, solo desde el servidor |
| `capabase_core/src/api/rutas.ts` | modificar | `GET` y `POST templates/:id/matrices`, `PATCH templates/:id/matrices/:matriz` (con sesión de empresa) |
| `capabase_core/src/api/handler.ts` | modificar | casos de las tres rutas (subida con `formularioConTope`) |
| `capabase_core/src/client.ts` | modificar | `listMatrices` · `uploadMatrix` · `setMatrixStatus` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de las rutas y métodos del SDK nuevos |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | fila de la colección `matrices` |
| `capabase_core/test/matrices.test.ts` | crear | C1–C6, C9–C17, C29 |
| `capabase_core/test/aislamiento.test.ts` | modificar | casos de las tres rutas y `matrices` en `POR_EMPRESA` (C7) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | las dos rutas que escriben en la tabla (C8) |
| `capa_estructura_sass/src/rutas/matrices.tsx` | crear | panel genérico de matrices (contenedor con el SDK) |
| `capa_estructura_sass/src/rutas/matrices.test.tsx` | crear | C18–C23 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `matrixBy` y `derivedTags` en la plantilla `escritura` |
| `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` | modificar | monta el panel en cada plantilla con `matrixBy` y le quita a esa tarjeta «Subir mi matriz (.docx)» y «Restaurar la base» (deja «Descargar Word …») |
| `capausuario_nicho_juridico/tests/matrices.test.ts` | crear | C24, C26, C27 |
| `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` | modificar | la operación de punta a punta sube antes su matriz ficticia (C25) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba del núcleo (inventados): pack de prueba con campos `nombre` y `rut`, mantenedores
`emisores` (singular «Emisor», título `nombre`) y `lugares` («Lugar»), plantilla fija `doc` con
`fields: ["nombre","rut"]`, `requires` de los dos mantenedores (etiquetas «Emisor» y «Lugar»), `review: "optional"`,
`matrixBy: { catalog: "emisores", optionalCatalog: "lugares" }`, un `prepare` que agrega `saludo`,
`derivedTags: { saludo: ["nombre"] }` y un modelo de ejemplo `docxPath` con el texto «EJEMPLO {nombre}»; y una plantilla
`doc2` igual a `doc` pero sin `derivedTags`. Ítems «Emisor Uno», «Emisor Dos», «Lugar Uno», «Lugar Dos». Admin
`admin@ejemplo.cl`. Las rutas se llaman por el handler con cookie y `Origin`.

*Subir y validar*
- **C1** · Dado una empresa con «Emisor Uno» y «Lugar Uno» y la sesión de su admin · Cuando hace `POST templates/doc/matrices`
  con `file` = Word con el texto «{nombre} {saludo} {hoy} {otro}», `emisores` = id de «Emisor Uno» y `lugares` = id de
  «Lugar Uno» · Entonces responde 201 con `status: "borrador"`, `version: 1`, `uploadedBy: "admin@ejemplo.cl"`,
  `selections: { emisores: <id Emisor Uno>, lugares: <id Lugar Uno> }`, `hash` igual al sha256 en hexadecimal (64
  caracteres) de los bytes subidos, `missingTags: ["rut"]` y `extraTags: ["otro"]` (`saludo` y `hoy` no sobran porque
  la plantilla los produce)
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C1 · subir deja borrador con versión, autor, huella y etiquetas que faltan y sobran»
- **C2** · Dado la matriz de C1 · Cuando el admin sube otra para «Emisor Uno» + «Lugar Uno» y otra para «Emisor Uno» sin
  `lugares` · Entonces la segunda trae `version: 2` y la tercera `version: 1` y `selections` sin la clave `lugares`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C2 · la versión corre por plantilla y combinación de ítems»
- **C3** · Dado la sesión del admin · Cuando sube (a) sin `file`, (b) un archivo que no es Word, (c) un Word con «{nombre»,
  (d) sin `emisores`, (e) con un id de «Emisor» de otra empresa · Entonces responde 400 con, respectivamente, «Adjunta el
  archivo Word», «El archivo debe ser un Word (.docx)», un mensaje que empieza por «La plantilla tiene etiquetas mal
  escritas», «Elige emisor» y «Emisor: la opción elegida no existe»; y `GET templates/doc/matrices` sigue con las mismas
  matrices que antes
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C3 · los errores de subida no crean matriz»
- **C4** · Dado una matriz `borrador` y sesiones de rol `editor` y `lector` · Cuando cada una hace `POST templates/doc/matrices`
  y `PATCH templates/doc/matrices/<id>` con `{ "status": "vigente" }` · Entonces responde 403 «Tu rol no permite esta
  acción», no se crea ninguna matriz y la existente sigue `borrador`; y `GET templates/doc/matrices` con `lector`
  responde 200 con la lista
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C4 · solo admin sube y cambia el estado; todos listan»
- **C5** · Dado la sesión del admin y un Word con el texto «{saludo} {otro}» · Cuando lo sube para «Emisor Uno» en `doc`
  (`POST templates/doc/matrices`) y en `doc2` (`POST templates/doc2/matrices`) · Entonces en `doc` responde 201 con
  `missingTags: ["rut"]` (`nombre` queda presente por `saludo`) y `extraTags: ["otro"]`; en `doc2` responde 201 con
  `missingTags: ["nombre","rut"]` y `extraTags: ["otro"]` (sin la declaración, `saludo` no cubre a `nombre`, pero tampoco
  sobra)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C5 · una etiqueta derivada da por presente su campo de origen»

*Estados*
- **C6** · Dado las matrices v1 y v2 de «Emisor Uno» + «Lugar Uno» y la v1 `vigente` · Cuando el admin hace
  `PATCH …/<v2>` con `{ "status": "vigente" }`, luego `PATCH …/<v2>` con `{ "status": "retirada" }`, y luego
  `PATCH …/<v1>` con `{ "status": "borrador" }` · Entonces tras el primero la v2 queda `vigente` y la v1 `retirada`; tras el
  segundo la v2 queda `retirada`; el tercero responde 400 «El estado debe ser vigente o retirada» sin cambiar nada; una
  matriz `vigente` de «Emisor Uno» sin lugar no cambia en ninguno de los tres
  · **Respuesta:** issue.md §Respuestas RF-58 · P2 (texto del 400)
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C6 · una vigente por combinación; estados permitidos»
- **C7** · Dado una matriz de la empresa A · Cuando la empresa B hace `GET templates/doc/matrices` y
  `PATCH templates/doc/matrices/<id de A>` · Entonces la lista de B no la trae, el `PATCH` responde 404 y la matriz de A no
  cambia; y la prueba de aislamiento tiene un caso para cada una de las tres rutas nuevas y `matrices` en `POR_EMPRESA`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C7 · lo ajeno es 404» y `pnpm --filter @capabase/core test -- aislamiento` en verde
- **C8** · Dado una empresa en solo lectura (la de `solo-lectura.test.ts`) · Cuando hace `POST templates/escritura/matrices` y
  `PATCH templates/escritura/matrices/<id>` · Entonces las dos responden 402 con el mismo cuerpo que las demás rutas de
  escritura, y la cuenta de rutas de esa prueba sube en 2 (de 24 a 26 en `origin/dev` al 23-dic-2026,
  `solo-lectura.test.ts:217`)
  · **Verifica:** `pnpm --filter @capabase/core test -- solo-lectura` en verde

*Generar*
- **C9** · Dado un trabajo de `doc` con «Emisor Uno» + «Lugar Uno», el dato `nombre` = «Ana», y vigentes: «PAR {nombre}»
  (Emisor Uno + Lugar Uno), «GENERAL {nombre}» (Emisor Uno sin lugar) y «OTRA {nombre}» (Emisor Dos + Lugar Uno) · Cuando se
  procesa hasta `generada` · Entonces la salida en `md` contiene «PAR Ana» y `outputs[0].matrix` es
  `{ id: <id de PAR>, version: 1, hash: <hash de PAR> }`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C9 · usa la vigente de la mutuaria y el proyecto»
- **C10** · Dado lo de C9 con «PAR» `retirada` y una vigente «LUGAR DOS {nombre}» de Emisor Uno + Lugar Dos · Cuando se
  procesa · Entonces la salida contiene «GENERAL Ana» y no «LUGAR DOS» ni «OTRA»
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C10 · sin la del proyecto usa la de la mutuaria sin proyecto»
- **C11** · Dado un trabajo de «Emisor Uno» + «Lugar Uno», una vigente solo de «Emisor Dos», un `borrador` de «Emisor Uno» y
  una plantilla propia «PROPIA {nombre}» subida antes por `PUT templates/doc/docx` · Cuando se procesa · Entonces el
  trabajo queda `status: "error_generacion"`, `error` = «No hay una matriz vigente para Emisor Uno y Lugar Uno. Súbela en
  Plantillas.» y `outputs` vacío (ni el modelo de ejemplo ni la plantilla propia se usan); y después
  `GET templates/doc/matrices` sigue con las mismas dos matrices (la propia no se convirtió) y `app.templateDocx(s, "doc")`
  devuelve `custom: true` con los mismos bytes de la propia (no se borró)
  · **Respuesta:** issue.md §Respuestas RF-58 · P1
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C11 · sin matriz que corresponda no genera nada y la propia queda intacta (RN-10)»
- **C12** · Dado un trabajo generado con la v1 vigente «V1 {nombre}» · Cuando el admin sube la v2 «V2 {nombre}», la deja
  vigente y se pide `POST jobs/<id>/regenerate` · Entonces la primera salida sigue dando «V1 Ana» con `matrix.version: 1` y
  la nueva da «V2 Ana» con `matrix.version: 2`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C12 · una versión nueva no altera lo ya generado»
- **C13** · Dado el pack de prueba con `muestras` (un `.txt` ficticio) y ninguna matriz · Cuando se crea el trabajo con
  `POST onboarding/sample-job` y se procesa · Entonces se genera con «EJEMPLO Ana» y `outputs[0].matrix` es
  `{ id: "ejemplo", version: 0, hash: <sha256 del archivo del modelo> }`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C13 · el modelo de ejemplo sirve solo para la muestra»
- **C14** · Dado ninguna matriz · Cuando se crea un trabajo con `POST jobs` y cuerpo `{ "templateId": "doc", "sample": true, … }`
  y se procesa · Entonces el trabajo no trae `sample` y termina en `error_generacion` con el mensaje de C11
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C14 · la marca de muestra no se pone desde la petición»
- **C15** · Dado una plantilla fija sin `matrixBy` · Cuando se genera · Entonces se comporta como hoy y su salida no tiene la
  propiedad `matrix`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C15 · sin matrixBy nada cambia» y `pnpm --filter @capabase/core test -- plantillas` en verde sin tocar `plantillas.test.ts`

*Lo demás del núcleo*
- **C16** · Dado matrices en las empresas A y B · Cuando A se da de baja (`DELETE org` con su nombre) · Entonces la colección
  `matrices` no tiene registros de A y conserva los de B
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C16 · la baja borra las matrices de la empresa»
- **C17** · Dado el pack de prueba · Cuando se pide `GET pack` · Entonces la plantilla `doc` trae
  `matrixBy: { catalog: "emisores", optionalCatalog: "lugares" }`; y con `fetch` simulado, `api.listMatrices("doc")` pide
  `GET /api/templates/doc/matrices`, `api.uploadMatrix("doc", archivo, { emisores: "e1" })` pide
  `POST /api/templates/doc/matrices` con un `FormData` que trae `file` y `emisores` = «e1», y
  `api.setMatrixStatus("doc", "m1", "vigente")` pide `PATCH /api/templates/doc/matrices/m1` con el cuerpo
  `{"status":"vigente"}`
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C17 · packInfo y SDK»

*Panel de matrices* (`capa_estructura_sass/src/rutas/matrices.tsx`, export `default`, montado con
`templateId="doc"`, `catalogo={{ id: "emisores", label: "Emisor", campoTitulo: "nombre" }}`,
`catalogoOpcional={{ id: "lugares", label: "Lugar", campoTitulo: "nombre" }}` y `isAdmin`; SDK simulado)
- **C18** · Dado `api.listMatrices` con dos matrices: v2 `vigente` de «Emisor Uno» + «Lugar Uno» subida por
  `ana@ejemplo.cl`, y v1 `borrador` de «Emisor Uno» sin lugar · Cuando se monta · Entonces hay dos `listitem`: el primero
  con «Emisor Uno», «Lugar Uno», «Versión 2», «Vigente» y «Subida por ana@ejemplo.cl»; el segundo con «Sin lugar» y
  «Borrador»; y no hay ningún elemento `table`
  · **Respuesta:** issue.md §Respuestas RF-58 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/matrices.test.tsx` › «C18 · lista en tarjetas con mutuaria, proyecto, versión, estado y autor»
- **C19** · Dado `api.listMatrices` que resuelve `[]` y, en otro montaje, que rechaza con
  `new ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")` · Cuando se monta ·
  Entonces el primero muestra «Todavía no hay matrices.»; el segundo muestra el mensaje de conexión y no muestra
  «Todavía no hay matrices.»
  · **Respuesta:** issue.md §Respuestas RF-58 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/matrices.test.tsx` › «C19 · lista vacía y error de carga no se confunden»
- **C20** · Dado `isAdmin` y `api.uploadMatrix` controlada · Cuando elige «Emisor Uno» en el campo «Emisor», deja «Lugar» en
  «Sin lugar», adjunta un Word en el campo «Archivo Word de la matriz» y pulsa «Subir matriz» dos veces · Entonces
  `api.uploadMatrix` se llama una sola vez con `("doc", <archivo>, { emisores: <id Emisor Uno> })`; mientras está en vuelo
  el botón está deshabilitado y dice «Subiendo…»; al resolver con `missingTags: ["rut"]` y `extraTags: ["otro"]` se
  muestran «Faltan estas etiquetas: {rut}» y «Sobran estas etiquetas: {otro}», `api.listMatrices` se vuelve a llamar y el
  botón vuelve a «Subir matriz». Antes de elegir el emisor y el archivo, «Subir matriz» está deshabilitado
  · **Respuesta:** issue.md §Respuestas RF-58 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/matrices.test.tsx` › «C20 · subir con progreso y etiquetas que faltan y sobran»
- **C21** · Dado `api.uploadMatrix` que rechaza con `new ApiError(400, "El archivo debe ser un Word (.docx)")` · Cuando sube
  · Entonces «El archivo debe ser un Word (.docx)» se ve dentro del formulario de subida y el botón vuelve a habilitarse
  con «Subir matriz»
  · **Respuesta:** issue.md §Respuestas RF-58 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/matrices.test.tsx` › «C21 · error de subida junto al formulario»
- **C22** · Dado `isAdmin` y tres matrices `borrador`, `vigente` y `retirada` · Cuando pulsa «Dejar vigente» en la de
  `borrador` y, en otro caso, «Retirar» en la `vigente` · Entonces la `borrador` y la `retirada` muestran «Dejar vigente» y la
  `vigente` muestra «Retirar»; `api.setMatrixStatus` se llama una vez con `("doc", <id>, "vigente")` o
  `("doc", <id>, "retirada")`; en vuelo el botón está deshabilitado con «Dejando vigente…» o «Retirando…»; al resolver,
  `api.listMatrices` se vuelve a llamar; si rechaza con `new ApiError(409, "Mensaje de prueba")`, «Mensaje de prueba» se ve en
  esa tarjeta y el botón se rehabilita
  · **Respuesta:** issue.md §Respuestas RF-58 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/matrices.test.tsx` › «C22 · cambiar el estado con progreso y error en la tarjeta»
- **C23** · Dado `isAdmin={false}` y las matrices de C18 · Cuando se monta · Entonces se ve la lista y no hay ningún botón
  «Subir matriz», «Dejar vigente» ni «Retirar» ni el campo «Archivo Word de la matriz»
  · **Respuesta:** issue.md §Respuestas RF-58 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/matrices.test.tsx` › «C23 · sin rol admin solo se mira»

*Nicho jurídico*
- **C24** · Dado `capausuario_nicho_juridico/lib/pack.ts` · Cuando se importa `pack` · Entonces la plantilla `escritura` trae
  `matrixBy: { catalog: "mutuarias", optionalCatalog: "proyectos" }` y un `derivedTags` en el que `comprador.don` contiene
  `comprador.genero`, `comprador.estadoCivilTexto` contiene `comprador.estadoCivil` y `comprador.regimen`,
  `fiador.estadoCivilTexto` contiene `fiador.estadoCivil`, `inmueble.esDepartamento` e `inmueble.esCasa` contienen
  `inmueble.tipo` y `subsidio.tieneDesglose` contiene `subsidio.base`; y toda clave de campo nombrada en `derivedTags` está
  en `fields` de `escritura`; e `informe-final` e `informe-final-cierre` no traen `matrixBy` ni `derivedTags`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (las etiquetas salen de `prepareEscritura`, `pack.ts:204-225`)
  · **Verifica:** `capausuario_nicho_juridico/tests/matrices.test.ts` › «C24 · la escritura se genera desde matrices por mutuaria y proyecto y declara sus etiquetas derivadas»
- **C25** · Dado una empresa nueva con los ítems de ejemplo del pack («Administradora de Mutuos Ejemplo S.A.» y «Condominio
  Los Aromos Etapa 1») y la operación de `muestras/` revisada y confirmada · Cuando se aprueba sin matrices · Entonces queda
  `error_generacion` con `error` = «No hay una matriz vigente para Administradora de Mutuos Ejemplo S.A. y Condominio Los
  Aromos Etapa 1. Súbela en Plantillas.»; y cuando el admin sube `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx`
  para esa mutuaria sin proyecto, la deja vigente y vuelve a aprobar, la operación queda `generada` con la escritura y el
  informe como hoy y la salida de la escritura trae `matrix.version: 1`
  · **Verifica:** `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` › «C25 · sin matriz vigente no genera y con la matriz de la mutuaria sí», y el caso que ya existía sigue en verde sin quitar ninguna de sus comprobaciones
- **C26** · Dado `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` · Cuando se lee su fuente · Entonces importa
  `@capabase/estructura/rutas/matrices`, usa `matrixBy` para decidir en qué plantilla montarlo, pasa `isAdmin` y sigue
  conteniendo `templateDocxUrl(` (la descarga de la plantilla propia queda para volver a subirla como matriz)
  · **Respuesta:** issue.md §Respuestas RF-58 · P1 (la descarga)
  · **Verifica:** `capausuario_nicho_juridico/tests/matrices.test.ts` › «C26 · Plantillas monta el panel de matrices» (sin DOM en el nicho: no tiene jsdom y agregarlo es una dependencia nueva)
- **C27** · Dado una empresa nueva con el pack jurídico (`new Capabase({ pack, … })` con `MemoryStore` y carpeta temporal,
  como `flujo-escritura.test.ts`) y su admin · Cuando sube con `app.uploadMatrix` la plantilla
  `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` para «Administradora de Mutuos Ejemplo S.A.» ·
  Entonces la respuesta trae `missingTags` sin `comprador.genero`, `comprador.estadoCivil`, `comprador.regimen`,
  `fiador.genero`, `fiador.estadoCivil` ni `inmueble.tipo` (la plantilla los usa por `comprador.don`,
  `comprador.estadoCivilTexto`, `fiador.don`, `fiador.estadoCivilTexto` e `inmueble.esCasa`; `construir-plantilla.mjs:39-53`)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capausuario_nicho_juridico/tests/matrices.test.ts` › «C27 · la plantilla de ejemplo no da faltantes por sus etiquetas derivadas»

*Documentos y límites*
- **C28** · Dado la rama · Cuando se corre `grep -c "templates/:id/matrices" capabase_core/docs/CONTRATO-UI.md` y
  `grep -c "colección \`matrices\`" capabase_core/docs/PRIVACIDAD.md` · Entonces los dos dan 1 o más (hoy los dos dan 0,
  medido el 23-dic-2026 en la fase «solo specs»; la fila nueva sigue la forma de la de `catalog_items`)
  · **Verifica:** los dos comandos
- **C29** · Dado `capabase_core/src/plantillas/matrices.ts` y `capa_estructura_sass/src/rutas/matrices.tsx` · Cuando se busca
  `mutuari|proyecto|escritura|notar[ií]a` sin distinguir mayúsculas · Entonces no hay coincidencias (ADR-045; `notar[ií]a`
  y no `notar`, que calza con «anotar», `01-spec-INT-1.md` §6 «Choques»)
  · **Verifica:** `capabase_core/test/matrices.test.ts` › «C29 · sin términos del rubro en lo común» y `pnpm --filter @capabase/estructura test -- paquete` en verde
- **C30** · Dado la rama · Cuando se corre `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` ·
  Entonces la salida está vacía
  · **Verifica:** ese comando

Camino de error: C3 (400 literales), C4 (403), C7 (404), C8 (402), C11 (literal de RF-58), C19 (mensaje canónico de
conexión), C21 y C22 (error junto al formulario o en la tarjeta). Regla D: C20 y C22.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`: `src/engine/**` y `src/api/**` afectan a todos los
  nichos). Nunca auto-merge.
- **Riesgo de datos:** escrituras nuevas en la base (colección `matrices`, por `paraEmpresa`) y en el almacén de archivos
  (un `.docx` por matriz bajo la carpeta de la empresa). `deleteOrg` las borra (irreversible, como el resto de la baja).
  Ninguna migración: lo ya guardado (trabajos, salidas, plantillas propias) no se reescribe ni se borra (Respuesta
  RF-58 · P1). Sin orquestador.
- **Riesgo de seguridad:** subida de archivo → tope de cuerpo con `formularioConTope` (RO-110); rol admin antes de leer o
  escribir y lo ajeno 404 (RO-118); la marca de muestra no puede venir de la petición (C14), si no RN-10 se saltaría.
- **Riesgo de flujo:** desde este cambio una operación jurídica que no es la muestra no genera sin matriz vigente; en `dev`
  hay que subir una matriz ficticia para probar (sin cliente real aún, ADR-048). La empresa que tenía una plantilla propia
  de la escritura deja de generar con ella hasta subirla como matriz (Respuesta RF-58 · P1).
- **S1** · Una matriz se ata a ítems de mantenedor por id (`selections`, la misma forma que `Job.selections`) y lo
  genérico no nombra el rubro · ADR-045, `capabase_core/src/types.ts:476` `Job.selections`.
- **S2** · Subir deja `borrador`; solo «Dejar vigente» la activa; hay una sola vigente por plantilla y combinación (la
  anterior pasa a `retirada`); todos los cambios de estado se pueden deshacer, por eso no piden confirmación · RF-58 («la
  vigente», en singular) e issue #65 «supuesto más simple».
- **S3** · La versión es correlativa por plantilla y combinación (mutuaria + proyecto, o mutuaria sin proyecto) · RF-58
  («versión»), issue #65 «supuesto más simple».
- **S4** · Faltan = claves de `fields` de la plantilla para las que la matriz no usa ninguna etiqueta igual, ninguna que
  empiece por `<clave>_`, ni ninguna etiqueta que `derivedTags` declare derivada de esa clave. Sobran = etiquetas que los
  datos de la plantilla no producen (campos del pack con sus variantes, lo que agrega `prepare`, `hoy` y `catalogos`); una
  etiqueta declarada en `derivedTags` nunca sobra. Faltan o sobran no impiden subir ni dejar vigente: solo se informan ·
  RF-58 («muestra las que faltan o sobran»); Respuesta INT-1 · P1 (la etiqueta derivada da por presente su campo de origen).
- **S5** · «Huella» = sha256 de los bytes de la matriz; la salida guarda `matrix: { id, version, hash }` además de su
  `hash` de siempre. Con el modelo de ejemplo, `id: "ejemplo"` y `version: 0` · RF-58 («guarda matriz, versión y huella»).
- **S6** · La plantilla propia subida antes por `PUT templates/:id/docx` no se usa para una plantilla con `matrixBy` (no
  tiene mutuaria: usarla rompería RN-10), no se convierte en matriz y no se borra; sigue descargable con «Descargar Word
  actual» para volver a subirla como matriz · RN-10; Respuesta RF-58 · P1.
- **S7** · El trabajo de muestra usa una matriz vigente si la hay y, si no, el modelo de ejemplo; la marca `sample` la pone
  solo `crearTrabajoDeMuestra` (`capabase_core/src/bienvenida/muestra.ts:24`) · RF-58 («el modelo de ejemplo sirve solo
  para la operación de muestra»), RF-32.
- **S8** · Textos de interfaz que la Spec no fija, confirmados por el responsable: «Subir matriz» / «Subiendo…»,
  «Dejar vigente» / «Dejando vigente…», «Retirar» / «Retirando…», «Borrador», «Vigente», «Retirada», «Versión N»,
  «Subida por <correo>», «Sin <opcional en minúscula>», «Archivo Word de la matriz», «Faltan estas etiquetas: …»,
  «Sobran estas etiquetas: …», «Todavía no hay matrices.» y el 400 «El estado debe ser vigente o retirada». Los demás
  mensajes son los que el núcleo ya usa (`createJob`, `setTemplateDocx`, `requireRole`) o el literal de RF-58 ·
  Respuesta RF-58 · P2.
- **S9** · Quién sube y cambia el estado: solo admin, como hoy con la plantilla propia
  (`capabase_core/src/engine/capabase.ts:1819` `setTemplateDocx`; la página dice «Solo la persona administradora del
  estudio puede cambiar las plantillas.», `plantillas/page.tsx:85`). Subir y cambiar el estado quedan en la bitácora de la
  empresa como hoy «plantilla Word subida» (patrón existente; no es criterio).
- **S10** · El panel se prueba con DOM en `@capabase/estructura` (tiene jsdom y Testing Library); en el nicho solo se
  comprueba la fuente de la página, como ya hace `capausuario_nicho_juridico/cierre2-integracion.test.ts`.
- **S11** · `derivedTags` del jurídico declara solo lo que hoy arma `prepareEscritura` (`pack.ts:204-225`): `comprador.don`,
  `comprador.domiciliado`, `comprador.elComprador` ← `comprador.genero`; `comprador.estadoCivilTexto` ←
  `comprador.estadoCivil`, `comprador.regimen`, `comprador.genero`; `comprador.compareceConyuge` ← `comprador.estadoCivil`,
  `comprador.regimen`, `comprador.conyuge`; `fiador.don`, `fiador.domiciliado` ← `fiador.genero`; `fiador.estadoCivilTexto`
  ← `fiador.estadoCivil`, `fiador.genero`; `inmueble.esDepartamento`, `inmueble.esCasa` ← `inmueble.tipo`;
  `inmueble.tieneEstacionamiento` ← `inmueble.estacionamiento`; `inmueble.tieneBodega` ← `inmueble.bodega`;
  `inmueble.tieneParticularidades` ← `inmueble.particularidades`; `tieneAlzamiento` ← `bancoAlzante`; `tieneMandatario` ←
  `mandatario.nombre`; `subsidio.tieneDesglose` ← `subsidio.base`, `subsidio.integracion`, `subsidio.captacion`. La
  numeración `n.*` no se declara (sale del orden de cláusulas, no de un campo) · código medido; Respuesta INT-1 · P1.
- **Para el bloque 2 y la integración (INT-1):** al agregar `comprador.tipoCedula` y las etiquetas `*.cedulaTexto`
  (RF-60) y los `comprador2.*` (RF-59), la plantilla `escritura` debe sumarlas a `derivedTags` (p. ej.
  `comprador.cedulaTexto` ← `comprador.tipoCedula`), para que la Respuesta INT-1 · P1 valga también para ellas
  (`01-spec-INT-1.md` C11). Las `<campo rut>_palabras` ya cubren su campo por la regla del prefijo `<clave>_` (S4).
- **Coordinación con RF-61 (mismo bloque):** las dos cambian `types.ts`, `capabase.ts` y `lib/pack.ts`; el constructor
  junta ambas en el mismo archivo sin rehacer lo de la otra.

## 7. Preguntas abiertas
- Ninguna. Las dos de la versión anterior (P1 plantilla propia, P2 textos) las contestó el responsable y están aplicadas
  (S6, S8; C11, C18–C23, C26). La de INT-1 · P1 cambia la regla de «faltan» de esta RF y también está aplicada (S4, S11;
  C5, C24, C27).

## 8. Fuera de la Spec
- Descargar, borrar o comparar versiones de una matriz: RF-58 no lo pide.
- Convertir las matrices reales del cliente: es del responsable en su PC (plan §5 C, RN-12).
- Convertir automáticamente la plantilla propia anterior en matriz: el responsable dijo que no (Respuesta RF-58 · P1).

---

<!-- 01-spec-RF-61.md -->
# Spec · tarea 65 · RF-61 · Mantenedores completos (bloque 1 «matrices y mantenedores»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, bloque 1 de 9, base)
- **Rehecha con las Respuestas del issue** (`issue.md:19-31`, DF-047): aplica «RF-61 · P1» (`issue.md:22`).

## 1. Objetivo
Los editores y administradores de cada empresa del nicho jurídico mantienen dos mantenedores nuevos, Bancos alzantes y
Apoderados (en esta tanda solo se mantienen: no se eligen en la operación), y los Proyectos suman mutuarias asociadas,
vendedor y unidades con su dirección y rol. Al crear una operación eligiendo proyecto y unidad, el vendedor y los datos
de la unidad entran a la revisión con origen «mantenedor»; sin esos datos se leen de los insumos como hoy. Lo genérico
(listas, referencias, unidad elegida, lectura de respaldo) va al núcleo sin términos del rubro.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-61** (fila 191, sin ⚠ en el mapa): Bancos alzantes (razón social, RUT, representante, personería);
  Apoderados (nombre, RUT, mutuaria o vendedor que representa, personería, vigencia); Proyectos suma mutuarias
  asociadas, vendedor, direcciones y roles por unidad; «Al elegir proyecto y unidad, esos datos se proponen con origen
  «mantenedor»»; «Cada cambio queda versionado, como hoy».
- Spec §1.13 · RN-10 (la escritura sale de la matriz de la mutuaria: no cambia aquí) · RN-12 (solo muestras ficticias
  en el repo y en las pruebas). Spec §1.1 · RF-01 (mantenedores solo de la propia empresa: `store.paraEmpresa`).
- ADR-002 y ADR-045 (lo común va al núcleo, sin términos de un rubro) · ADR-009 (plantilla fija: la IA solo lee) ·
  ADR-010 (nada se inventa: lo ausente queda `______`) · RO-99 (pruebas viejas) · RO-106 (tres almacenes) · RO-118.
- Issue #65, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Lo genérico va en el núcleo sin términos del rubro (ADR-045)»; «Los datos ya guardados siguen abriendo sin migración
  manual»; «Pantallas con los componentes existentes, a 375 px sin desborde»; solo `muestras/` y datos ficticios.
- **Respuesta** `issue.md:22` (RF-61 · P1): «en esta tanda solo se mantienen; no se eligen en la operación». Confirma lo
  que la spec anterior suponía; ahora es requisito y lo fija C22.
- Plan de cierre `capa_estructura_sass/06-plan-cierre-tandas.md:13` (tanda 3) y §5 D (`:85-87`: los datos reales de
  proyectos, representantes, personerías y apoderados los entrega el cliente en la última etapa, no esta tanda).
- Código medido (FA-48, 23-dic-2026; nada de RF-61 está construido: Grep de `readIfMissing`, `selectionRows`,
  `bancos-alzantes`, `rowChoices` y `tableColumns` fuera de `.fabrica/` no encuentra nada):
  - `capausuario_nicho_juridico/lib/pack.ts:389-450`: solo dos mantenedores, `mutuarias` (7 campos) y `proyectos`
    (10 campos, sin vendedor, mutuarias ni unidades); `:55-61` `vendedor.nombre`, `vendedor.rut`, `inmueble.unidad`,
    `inmueble.direccion`, `inmueble.rol` se leen de los insumos (alias, sin `fromCatalog`); `:85` `bancoAlzante` es
    texto leído; `:464-467` y `:499-502` `escritura` e `informe-final-cierre` exigen elegir Mutuaria y Proyecto.
  - `capabase_core/src/types.ts:24-50` `FieldDef` (tipos `text`…`boolean`, sin lista ni referencia); `:97-107`
    `CatalogDef`; `:109-117` `CatalogItem.data: Record<string, string>`; `:475-478` `Job.selections` (catálogo → id) y
    `selectionSnapshots`.
  - `capabase_core/src/engine/capabase.ts:935-946` `cleanCatalogData` normaliza cada campo con `normalizeValue`
    (`engine/values.ts:47-48`: un tipo desconocido se corta a 300 caracteres) y lanza 400 «Falta completar: {campos}»;
    `:957-972` editar sube `version` y deja en la bitácora «mantenedor: edición» con «{Singular}: {título} (v{n};
    campos: {rótulos})»; `:1054-1069` `createJob` solo guarda `selections` de `requires` y responde 400 «{rótulo}: la
    opción elegida no existe»; `:1374-1380` copia el ítem elegido en `selectionSnapshots` al leer; `:1414` los campos con
    `fromCatalog` nunca se leen de los insumos; `:1432-1434` su valor entra con `origin: "catalog"` y `sourceName`
    «Mantenedor: {singular}»; `:1846-1869` `audit(s)` devuelve `items` con `action` y `detail`.
  - `capausuario_nicho_juridico/components/review/field-row.tsx:57-61`: el origen `catalog` ya se muestra «Mantenedor ·
    Proyecto» (el origen «mantenedor» de RF-61 existe; RF-65 lo amplía, bloque 5).
  - `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx`: página genérica por `pack.catalogs` (pestañas
    `:55-62` sin `flex-wrap`; columnas `:80`; formulario `:209-313` solo con `Input` de texto o correo y `Textarea`;
    botón «Guardando…» `:305-307`; error junto al formulario `:248-250` y `:295-299`).
  - `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx:143-159` un `Select` por cada `requires`; `:75-76`
    `api.createJob({ templateId, name, selections })`; error `:80` con `errorMessage`.
  - `capausuario_nicho_juridico/components/app/operation-header.tsx:19-33` recorre `job.selections` como «catálogo →
    id»: por eso la unidad no va dentro de `selections` (S6).
  - `capabase_core/src/api/handler.ts:541,559` y `client.ts:261-262` pasan el cuerpo tal cual (`Record<string,
    string>` en el SDK): el handler no cambia.
  - `capausuario_nicho_juridico/tests/informe-final.test.ts:61` ya fija `inmueble.rol` «670-55» leído de las muestras.
  - El nicho jurídico no tiene entorno de pruebas de pantallas (sin `jsdom` ni Testing Library en
    `capausuario_nicho_juridico/package.json`): la lógica de pantalla va a un ayudante de `lib/` con prueba, y la
    página se mide con `grep`.
- Specs hermanas (todas las de la tanda están escritas; leídas las que tocan RF-61):
  - `01-spec-RF-58.md` (mismo bloque 1): cambia `lib/pack.ts`, `types.ts`, `capabase.ts` y además
    `tests/flujo-escritura.test.ts` (§4, C24); `01-spec-RF-60.md` (bloque 2) también modifica esa prueba (§4). Por eso C15
    ya no exige ese archivo intacto, sino que no se quite ninguna comprobación vieja, igual que `01-spec-INT-1.md` C19
    (que señaló el choque en su §6).
  - `01-spec-RF-66.md` (bloque 7) también cambia `nueva/page.tsx` y deja el selector «Unidad» de RF-61 igual (`:84-85`).
  - `01-spec-RF-62.md:95` deja en su NO «Filtrar los proyectos por la mutuaria elegida (mutuarias asociadas de RF-61)»:
    RF-61 no lo pide (Spec §1.13 solo nombra el dato), así que tampoco es de esta spec (§3 NO, S4, §8); no es alcance sin
    dueño porque la Spec no lo exige en ninguna pantalla.
  - Grep `→ #65` en `.fabrica/tareas/`: nada que otra spec deje a RF-61 (solo repartos entre RF-21, RF-23 y RF-64).

## 3. Alcance
**SÍ**
- Núcleo, campos de mantenedor (genéricos): un campo de `CatalogDef.fields` admite `type: "refs"` con
  `ref: { catalog }` (lista de ids de ítems de otro mantenedor de la misma empresa) y `type: "rows"` con
  `columns: FieldDef[]` (lista de filas). Se aceptan como lista o como su texto JSON y se guardan en `data` como texto
  JSON, completos (sin el corte de 300 caracteres). Los `FieldDef` de las operaciones no cambian.
- `refs`: sin ids repetidos, en el orden recibido; un id que no es un ítem del mantenedor referido en la empresa (otra
  empresa o inexistente) → 400 «{rótulo}: la opción elegida no existe» sin guardar.
- `rows`: cada fila conserva solo las claves de `columns`, con sus valores recortados y normalizados por columna; una
  fila con todas sus columnas vacías se descarta; una fila con datos y una columna obligatoria vacía → 400 «Falta
  completar: {rótulo de la columna}».
- Unidad elegida (genérico): `POST jobs` acepta `selectionRows: { "<catálogo>.<campo rows>": "<valor de la primera
  columna>" }` y lo guarda en `Job.selectionRows`; si el ítem elegido de ese catálogo no tiene una fila con ese valor →
  400 «{rótulo de la primera columna}: la opción elegida no existe» y no crea la operación; una clave cuyo catálogo no
  está elegido o cuyo campo no es `rows` se descarta.
- Al leer, la copia del ítem (`selectionSnapshots[catálogo]`) agrega las columnas de la fila elegida como
  `"<campo rows>.<columna>"` (primera fila que coincide); un `fromCatalog.field` puede apuntar a esas claves.
- Lectura de respaldo (genérico): un campo con `fromCatalog: { catalog, field, readIfMissing: true }` toma el valor del
  mantenedor si lo hay (`origin: "catalog"`) y, si el mantenedor no lo trae, se lee de los insumos como un campo común.
  Sin `readIfMissing` el comportamiento es el de hoy.
- Nicho jurídico, `lib/pack.ts`: mantenedores nuevos `bancos-alzantes` y `apoderados`; `proyectos` suma `mutuarias`
  (refs), `vendedor`, `vendedorRut` y `unidades` (rows) al final de sus campos (detalle en C10). `vendedor.nombre`,
  `vendedor.rut`, `inmueble.unidad`, `inmueble.direccion` e `inmueble.rol` pasan a `fromCatalog` de `proyectos` con
  `readIfMissing: true` y conservan sus alias.
- Bancos alzantes y Apoderados solo se mantienen: ninguna plantilla los pide en `requires` ni toma de ellos un campo
  (`fromCatalog`), y «Nueva operación» no ofrece elegirlos (C22; Respuesta `issue.md:22`).
- Pantalla Mantenedores: cuatro pestañas que se acomodan a 375 px sin desborde; el formulario edita `refs` con una
  casilla por ítem del mantenedor referido, `rows` con un bloque apilado por fila (agregar y quitar filas) y `date` con
  un campo de fecha; la tabla no muestra columnas `rows`, `refs` ni `longtext`. Guardar sigue la Regla D actual
  («Guardando…», error del servidor junto al formulario).
- Pantalla Nueva operación: con un proyecto que tiene unidades aparece un selector «Unidad» opcional con sus unidades;
  cambiar de proyecto lo limpia; la unidad elegida viaja en `selectionRows`.
- Ayudantes del nicho con prueba (`lib/catalog-fields.ts`) y documentación del contrato en `capabase_core/README.md`.

**NO**
- Elegir un banco alzante o un apoderado en una operación, o completar con ellos la cláusula de alzamiento de la
  escritura de ejemplo (`scripts/construir-plantilla.mjs:77`, «Presente en este acto don(ña) ______»): la Respuesta
  `issue.md:22` lo deja fuera de esta tanda.
- Filtrar o preseleccionar la mutuaria o el proyecto por las mutuarias asociadas del proyecto (S4, §8; RF-61 no lo
  pide y `01-spec-RF-62.md:95` también lo excluye).
- Matrices por mutuaria y proyecto (RF-58, mismo bloque 1 de esta tanda · Spec §1.13), tipo de cédula y RUT en palabras
  (RF-60, bloque 2), nivel de confianza y documento de origen por dato (RF-65, bloque 5), crear operación desde la ODE
  (RF-66, bloque 7): son otras RF de esta misma tanda, cada una con su spec.
- Mantenedor Notarías (RF-81, Spec §1.15): no es de RF-61.
- Cambiar la semilla de `mutuarias` o `proyectos`, sembrar bancos o apoderados, o migrar ítems guardados (S2).
- Cambiar textos actuales de la página Mantenedores (aviso de versiones, vacío, diálogo de eliminar, avisos `toast`) o
  de Nueva operación fuera del selector «Unidad».
- Rutas nuevas, cambios en `handler.ts`, `rutas.ts`, `app/api/[...path]/route.ts`, en los almacenes o dependencias
  nuevas. El nicho genérico no cambia.
- Tocar `tests/flujo-escritura.test.ts` o `tests/informe-final.test.ts` desde este cambio (los cambios de RF-58 y RF-60
  a la primera son de sus specs).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | campo de mantenedor `refs`/`rows` (`ref`, `columns`); `fromCatalog.readIfMissing`; `Job.selectionRows?` |
| `capabase_core/src/engine/capabase.ts` | modificar | `cleanCatalogData` con `refs` y `rows`; `createJob` valida y guarda `selectionRows`; copia de la fila elegida al leer; lectura de respaldo |
| `capabase_core/src/engine/values.ts` | modificar | normalización de `refs` y `rows` sin el corte de 300 (si el constructor la pone aquí) |
| `capabase_core/src/client.ts` | modificar | `createJob` acepta `selectionRows` |
| `capabase_core/README.md` | modificar | documenta `refs`, `rows`, `readIfMissing` y `selectionRows` |
| `capabase_core/test/mantenedores-filas.test.ts` | crear | C1–C9 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | mantenedores `bancos-alzantes` y `apoderados`; campos nuevos de `proyectos`; `fromCatalog` con `readIfMissing` en los cinco campos |
| `capausuario_nicho_juridico/lib/catalog-fields.ts` | crear | `parseRows`, `parseRefs`, `tableColumns`, `rowChoices` |
| `capausuario_nicho_juridico/lib/catalog-fields.test.ts` | crear | C16–C18 |
| `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` | crear | C10–C15 y C22 |
| `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx` | modificar | pestañas con `flex-wrap`; editores de `refs`, `rows` y `date`; columnas con `tableColumns` |
| `capausuario_nicho_juridico/components/app/catalog-rows-field.tsx` | crear | `CatalogRowsField`: editor de filas apilado (sin tabla) |
| `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx` | modificar | selector «Unidad» con `rowChoices`; envía `selectionRows` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos de las pruebas del núcleo (C1–C9):** `MemoryStore`, `LocalStorage` temporal, `LocalGateway` (sin IA), empresa
«Empresa Prueba» con su admin, y un pack de prueba sin términos de un rubro: mantenedor `entidades` (título `nombre`,
campo `nombre` texto obligatorio, sin semilla) y mantenedor `sitios` (singular «Sitio», título `nombre`) con campos
`nombre` (texto, obligatorio), `extra` (texto), `entidades` (`refs`, rótulo «Entidades asociadas», `ref: { catalog:
"entidades" }`) y `filas` (`rows`, rótulo «Filas», columnas `codigo` «Código» texto obligatorio y `calle` «Calle»
texto); plantilla fija `doc` (`review: "required"`, `requires: [{ catalog: "sitios", label: "Sitio" }]`) con los campos
`x.codigo` (alias «Código», `fromCatalog { sitios, "filas.codigo", readIfMissing: true }`), `x.calle` (alias «Calle»,
`fromCatalog { sitios, "filas.calle", readIfMissing: true }`) y `x.extra` (alias «Extra», `fromCatalog { sitios,
"extra" }`, sin `readIfMissing`). Insumo: una planilla `.xlsx` con las filas `Código | B-2`, `Calle | Calle Dos 20` y
`Extra | algo`, armada como `makeOde` de `capabase_core/test/core.test.ts:186-197`.

**Del cambio:**
- **C1** · Dado `entidades` con E1 «Entidad Uno» y E2 «Entidad Dos» · Cuando el admin crea un sitio con `{ nombre:
  "Sitio Uno", entidades: [E1.id, E2.id, E1.id] }` y otro con `{ nombre: "Sitio Dos", entidades:
  JSON.stringify([E2.id]) }` · Entonces el primero queda con `version: 1` y `data.entidades ===
  JSON.stringify([E1.id, E2.id])`, y el segundo con `data.entidades === JSON.stringify([E2.id])` · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C1 · referencias sin repetidos, como lista o texto»
- **C2** · Dado E1 de «Empresa Prueba» y EX, una entidad de una segunda empresa · Cuando el admin de «Empresa Prueba»
  crea un sitio con `entidades: [E1.id, EX.id]` y otro con `entidades: ["cat_no_existe"]` · Entonces ambos responden
  400 «Entidades asociadas: la opción elegida no existe» y `listCatalog("sitios")` no tiene ítems nuevos · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C2 · referencia ajena o inexistente se rechaza»
- **C3** · Dado el pack de prueba · Cuando el admin crea «Sitio Uno» con `filas: [{ codigo: " A-1 ", calle: "Calle Uno
  10", otra: "x" }, { codigo: "", calle: "" }]` y «Sitio Largo» con 20 filas `{ codigo: "L-<n>", calle: "Calle Larga
  número <n> de la comuna de prueba" }` · Entonces «Sitio Uno» guarda `data.filas === JSON.stringify([{ codigo: "A-1",
  calle: "Calle Uno 10" }])` y `JSON.parse` de las filas de «Sitio Largo» da 20 filas con `L-1`…`L-20` · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C3 · filas limpias y completas»
- **C4** · Dado el pack de prueba · Cuando el admin crea un sitio con `filas: [{ codigo: "", calle: "Calle Uno 10" }]` ·
  Entonces responde 400 «Falta completar: Código» y no se crea el ítem · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C4 · fila sin su columna obligatoria»
- **C5** · Dado «Sitio Uno» (versión 1) con la fila `A-1` · Cuando el admin lo edita con `filas: [{ codigo: "A-1", calle:
  "Calle Nueva 30" }]` · Entonces el ítem queda en `version: 2` y `(await app.audit(s)).items` trae un evento con
  `action` «mantenedor: edición» y `detail` «Sitio: Sitio Uno (v2; campos: Filas)» · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C5 · cambiar filas versiona como hoy»
- **C6** · Dado «Sitio Uno» con las filas `A-1` y `A-2` · Cuando se llama `createJob` con `selections: { sitios: <id> }`
  y `selectionRows: { "sitios.filas": "A-1", "otros.cosas": "z" }`, y luego con `selectionRows: { "sitios.filas": "Z-9"
  }` · Entonces la primera crea la operación con `selectionRows` igual a `{ "sitios.filas": "A-1" }` y la segunda
  responde 400 «Código: la opción elegida no existe» sin crear una segunda operación · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C6 · unidad elegida al crear»
- **C7** · Dado «Sitio Uno» con `extra: "valor del sitio"` y la fila `{ codigo: "A-1", calle: "Calle Uno 10" }`, y una
  operación con esa fila elegida y la planilla de insumo · Cuando se procesa y queda en `pendiente_revision` ·
  Entonces `selectionSnapshots.sitios["filas.codigo"] === "A-1"` y los campos `x.codigo` «A-1», `x.calle` «Calle Uno
  10» y `x.extra` «valor del sitio» tienen `origin: "catalog"` y `sourceName: "Mantenedor: Sitio"` · **Verifica:**
  `capabase_core/test/mantenedores-filas.test.ts` › «C7 · la fila elegida se propone con origen mantenedor»
- **C8** · Dado «Sitio Uno» sin `extra` y una operación sin `selectionRows`, con la misma planilla · Cuando se procesa ·
  Entonces `x.codigo` vale «B-2» y `x.calle` «Calle Dos 20», ambos con `origin: "heuristic"`, y `x.extra` queda con
  `value: null` (sin `readIfMissing` no se lee, como hoy) · **Verifica:** `capabase_core/test/mantenedores-filas.test.ts`
  › «C8 · sin dato del mantenedor se lee de los insumos»
- **C9** · Dada la operación de C7 ya leída · Cuando el admin edita la fila `A-1` del sitio a `calle: "Calle Nueva 30"`
  · Entonces `getJob` de esa operación sigue con `x.calle` «Calle Uno 10» y `selectionSnapshots.sitios["filas.calle"]`
  «Calle Uno 10» · **Verifica:** `capabase_core/test/mantenedores-filas.test.ts` › «C9 · la operación conserva su
  versión»
- **C10** · Dado el `pack` de `capausuario_nicho_juridico/lib/pack.ts` · Cuando se leen `pack.catalogs` · Entonces los
  ids son, en orden, `mutuarias`, `proyectos`, `bancos-alzantes`, `apoderados`, y:
  `bancos-alzantes` (nombre «Bancos alzantes», singular «Banco alzante», título `nombre`, sin semilla) tiene
  exactamente `nombre` «Razón social» text obligatorio, `rut` «RUT» rut obligatorio, `representante` «Representante»
  text obligatorio, `personeria` «Personería del representante» longtext; `apoderados` (nombre «Apoderados», singular
  «Apoderado», título `nombre`, sin semilla) tiene exactamente `nombre` «Nombre» text obligatorio, `rut` «RUT» rut
  obligatorio, `representa` «Mutuaria o vendedor que representa» text obligatorio, `personeria` «Personería» longtext,
  `vigencia` «Vigencia» date; `proyectos` conserva sus 10 campos actuales en el mismo orden y suma al final
  `mutuarias` «Mutuarias asociadas» refs (`ref.catalog: "mutuarias"`), `vendedor` «Vendedor (razón social)» text,
  `vendedorRut` «RUT del vendedor» rut y `unidades` «Unidades» rows con columnas `unidad` «Unidad» text obligatoria,
  `direccion` «Dirección» text, `rol` «Rol de avalúo» text; las semillas de `mutuarias` y `proyectos` no cambian ·
  **Verifica:** `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C10 · mantenedores del nicho»
- **C11** · Dada una empresa recién registrada con el pack jurídico · Cuando el admin crea el apoderado `{ nombre:
  "Apoderado Prueba", rut: "12.345.678-5", representa: "Administradora de Mutuos Ejemplo S.A.", vigencia: "31-12-2027"
  }` y luego otro sin `representa` · Entonces el primero guarda `vigencia: "2027-12-31"` y `version: 1`, y el segundo
  responde 400 «Falta completar: Mutuaria o vendedor que representa» · **Verifica:**
  `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C11 · apoderado con vigencia»
- **C12** · Dada la misma empresa · Cuando el admin crea el banco alzante `{ nombre: "Banco Prueba S.A.", rut:
  "96.555.555-2", representante: "Representante Prueba" }`, lo edita con `representante: "Otro Representante"` y
  después intenta crear otro sin `representante` · Entonces el banco queda en `version: 2`, `(await
  app.audit(s)).items` trae `action` «mantenedor: edición» con `detail` «Banco alzante: Banco Prueba S.A. (v2; campos:
  Representante)» y el último responde 400 «Falta completar: Representante» · **Verifica:**
  `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C12 · banco alzante versionado»
- **C13** · Dada la mutuaria de la semilla (M) y una mutuaria MX de una segunda empresa · Cuando el admin edita el
  proyecto de la semilla con `mutuarias: [M.id]` y luego con `mutuarias: [MX.id]` · Entonces la primera edición guarda
  `data.mutuarias === JSON.stringify([M.id])` y la segunda responde 400 «Mutuarias asociadas: la opción elegida no
  existe» sin subir la versión · **Verifica:** `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C13 ·
  mutuarias asociadas solo de la empresa»
- **C14** · Dado el proyecto de la semilla editado con `vendedor: "Inmobiliaria Prueba SpA"`, `vendedorRut:
  "76.111.111-6"` y `unidades: [{ unidad: "Lote 55", direccion: "Pasaje Prueba 123", rol: "999-55" }]`, y una operación
  `escritura` creada con `selectionRows: { "proyectos.unidades": "Lote 55" }` y los 4 insumos de
  `muestras/Operación de ejemplo` que usa `tests/flujo-escritura.test.ts:35` · Cuando se procesa · Entonces
  `vendedor.nombre` «Inmobiliaria Prueba SpA», `vendedor.rut` «76.111.111-6», `inmueble.unidad` «Lote 55»,
  `inmueble.direccion` «Pasaje Prueba 123» e `inmueble.rol` «999-55» tienen `origin: "catalog"` y `sourceName:
  "Mantenedor: Proyecto"` · **Verifica:** `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C14 ·
  proyecto y unidad proponen sus datos»
- **C15** · Dados (a) el proyecto de la semilla sin cambios y una operación sin `selectionRows`, y (b) el proyecto con la
  fila `{ unidad: "Lote 55", direccion: "Pasaje Prueba 123" }` (sin rol) elegida, ambos con los mismos 4 insumos ·
  Cuando se procesan · Entonces en (a) `inmueble.rol` vale «670-55» con `origin: "heuristic"` y `vendedor.nombre` tiene
  valor no nulo con `origin: "heuristic"`, y en (b) `inmueble.rol` vale «670-55» con `origin: "heuristic"` e
  `inmueble.direccion` «Pasaje Prueba 123» con `origin: "catalog"`; además, con la rama terminada,
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_juridico/tests/informe-final.test.ts ':(exclude).fabrica'`
  no imprime nada, y en la salida de
  `git diff origin/dev...HEAD -U0 -- capausuario_nicho_juridico/tests/flujo-escritura.test.ts ':(exclude).fabrica'`
  ninguna línea que empieza con un solo `-` (no `---`) contiene `expect(` (RF-58 · C24 y RF-60 §4 agregan pasos a esa
  prueba; ninguna comprobación vieja se quita, RO-99) · **Verifica:**
  `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C15 · sin dato del mantenedor se lee como hoy» y
  los dos comandos
- **C16** · Dado `parseRows` y `parseRefs` de `lib/catalog-fields.ts` · Cuando se llaman con
  `'[{"unidad":"Lote 1","direccion":"Pasaje 1"}]'` y `'["cat_1","cat_2"]'`, y con `undefined`, `""`, `"no es json"` y
  `'{"a":1}'` · Entonces devuelven `[{ unidad: "Lote 1", direccion: "Pasaje 1" }]` y `["cat_1", "cat_2"]`, y `[]` en los
  cuatro casos restantes · **Verifica:** `capausuario_nicho_juridico/lib/catalog-fields.test.ts` › «C16 · leer filas y
  referencias guardadas»
- **C17** · Dado `tableColumns` · Cuando se llama con la definición de `proyectos` y con la de `apoderados` del pack, y
  con una definición de prueba cuyos campos son `nombre` (título), `a` refs, `b` rows, `c` longtext, `d` text, `e` rut
  y `f` text · Entonces devuelve las claves `["comuna", "conservador"]`, `["rut", "representa"]` y `["d", "e"]` ·
  **Verifica:** `capausuario_nicho_juridico/lib/catalog-fields.test.ts` › «C17 · la tabla no muestra listas ni textos
  largos»
- **C18** · Dado `rowChoices` · Cuando se llama con la definición de `proyectos` y un ítem cuyas `unidades` son
  `[{ unidad: "Lote 1" }, { unidad: "Lote 2" }]`, con un ítem sin `unidades` o con `"[]"`, y con la definición de
  `mutuarias` · Entonces devuelve `{ key: "proyectos.unidades", label: "Unidad", options: ["Lote 1", "Lote 2"] }` y
  `null` en los otros tres casos · **Verifica:** `capausuario_nicho_juridico/lib/catalog-fields.test.ts` › «C18 ·
  unidades que se pueden elegir»
- **C19** · Dada la rama terminada · Cuando se corren
  `grep -c "rowChoices" 'capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx'` y
  `grep -c "selectionRows" 'capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx'` · Entonces cada uno
  imprime un número ≥ 1 (hoy 0) · **Verifica:** los dos comandos (grep porque el nicho no tiene entorno de pruebas de
  pantallas; la lógica está en C18)
- **C20** · Dada la rama terminada · Cuando se corren, sobre `'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'`,
  `grep -c "tableColumns"`, `grep -c "parseRefs"`, `grep -c "CatalogRowsField"`, `grep -c '"date"'` y
  `grep -c "TabsList className=.*flex-wrap"` · Entonces cada uno imprime un número ≥ 1 (hoy 0); y
  `grep -c "<Table" capausuario_nicho_juridico/components/app/catalog-rows-field.tsx` imprime `0` (filas apiladas, sin
  tabla, para 375 px) · **Verifica:** los comandos (grep por la misma razón que C19)
- **C21** · Dada la rama terminada · Cuando se corren `grep -c "readIfMissing" capabase_core/README.md` y
  `grep -c "selectionRows" capabase_core/README.md` · Entonces cada uno imprime un número ≥ 1 (hoy 0) · **Verifica:** los
  dos comandos
- **C22** · Dado el `pack` de `capausuario_nicho_juridico/lib/pack.ts` con los mantenedores de C10 · Cuando se recorren
  `pack.templates` · Entonces `requires.map((r) => r.catalog)` de `escritura` y de `informe-final-cierre` es
  exactamente `["mutuarias", "proyectos"]`, ninguna plantilla trae en `requires` `bancos-alzantes` ni `apoderados`, y
  ningún campo de ninguna plantilla tiene `fromCatalog.catalog` igual a `bancos-alzantes` o `apoderados` (por eso
  «Nueva operación», que muestra un selector por cada `requires`, no ofrece elegirlos); y
  `grep -cE "bancos-alzantes|apoderados" 'capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx'` imprime `0`
  · **Respuesta:** issue.md §Respuestas RF-61 · P1 («en esta tanda solo se mantienen; no se eligen en la operación»)
  · **Verifica:** `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` › «C22 · bancos y apoderados solo se
  mantienen» y el comando

Camino de error: C2, C4, C6, C11, C12 y C13 (mensajes con el patrón literal del núcleo, `capabase.ts:944` y `:1067`);
en pantalla los muestra el manejo actual (`errorMessage` junto al formulario, `mantenedores/page.tsx:248-250` y
`nueva/page.tsx:80`). Regla D: guardar un ítem y crear la operación conservan su botón en vuelo actual («Guardando…»,
«Creando la operación…»); agregar o quitar una fila o marcar una casilla no llama al servidor. Eliminar sigue pidiendo
confirmación (ADR-010).

## 6. Riesgos y supuestos
- **Riesgo de datos:** solo escrituras que hace una persona desde la app: ítems nuevos en `catalog_items` (bancos,
  apoderados) y campos nuevos en proyectos, cada cambio con versión y bitácora como hoy; `Job.selectionRows` en
  operaciones nuevas. Nada se migra: un proyecto guardado sin los campos nuevos abre igual y sus operaciones leen de los
  insumos (C15). Bancos y apoderados guardan nombres, RUT y personerías reales en producción, como ya lo hacen
  mutuarias y proyectos; las pruebas usan solo datos ficticios (RN-12). Sin escrituras al orquestador.
- **Seguridad:** una referencia a un ítem de otra empresa se rechaza (C2, C13; RF-01, RN-01). Las rutas y roles no
  cambian: crear, editar y borrar ítems sigue exigiendo editor (`capabase.ts:950,959,976`).
- **Nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` y `engine/values.ts` son riesgo alto (skill
  `reglas-proyecto`, «afectan a todos los nichos»); el resto (tipos, SDK, README, pack, pantallas, pruebas) es bajo. Lo
  subiría igual tocar `src/api/**` o `src/auth/**` (fuera de alcance).
- **Mismo bloque que RF-58:** las dos RF cambian `lib/pack.ts`, `types.ts` y `capabase.ts`; el constructor junta ambos
  cambios sin pisar el otro. RF-66 (bloque 7) vuelve a cambiar `nueva/page.tsx` y debe conservar el selector «Unidad».
- **Pruebas viejas (RO-99):** ninguna prueba cuenta los mantenedores del pack jurídico ni las claves de un ítem (Grep
  `catalogs` en `*.test.ts`); `flujo-escritura.test.ts` e `informe-final.test.ts` usan el proyecto de la semilla, sin
  unidades ni vendedor: con `readIfMissing` siguen leyendo de los insumos (C15). Si otra prueba falla, el constructor lo
  anota en `03-construccion.md` antes de tocarla (FA-128).
- **S1** · Campos y obligatoriedad de C10: los de RF-61, con los mismos criterios de `mutuarias` (`pack.ts:397-402`:
  razón social, RUT y representante obligatorios; personería opcional). «Vigencia» es la fecha hasta la que vale el
  poder (`date`, opcional); «mutuaria o vendedor que representa» es texto, porque el vendedor no es un mantenedor.
  Bancos y apoderados no traen descripción (no hay texto en la Spec).
- **S2** · Sin semilla para bancos ni apoderados y sin cambio en la semilla de proyectos: así la operación de muestra
  (RF-32) y las pruebas del flujo no cambian por este cambio.
- **S3** · Una unidad se identifica por su primera columna («Unidad»); si dos filas repiten el valor se usa la primera.
  Elegir unidad es opcional. Si la fila se borró del proyecto antes de leer, sus datos se leen de los insumos.
- **S4** · «Mutuarias asociadas» se guarda y se edita; no filtra ni elige la mutuaria al crear la operación (RF-61 no lo
  dice; `01-spec-RF-62.md:95` tampoco lo toma). Un id de una mutuaria borrada queda en la lista y la pantalla no lo
  muestra.
- **S5** · Si el proyecto y los insumos traen el dato, gana el del mantenedor (como hoy con los demás `fromCatalog`); la
  persona lo corrige en la revisión y su corrección prevalece (`capabase.ts:1448-1450`).
- **S6** · La unidad va en `Job.selectionRows` y no dentro de `selections`, porque `operation-header.tsx:19-33` y
  `capabase.ts:1376-1379` leen `selections` como «catálogo → id de ítem».
- **S7** · Textos nuevos de pantalla: el rótulo del selector es el de la primera columna («Unidad») con el patrón actual
  de marcador «Elige {rótulo en minúscula}» (`nueva/page.tsx:148`); agregar fila usa «Agregar {rótulo en minúscula}»
  como el botón actual de `mantenedores/page.tsx:101`.
- **Respuesta aplicada:** la antigua P1 (¿se eligen bancos y apoderados en la operación?) la contestó `issue.md:22`
  («solo se mantienen»); ahora es C22 y una línea del SÍ y del NO. La cláusula de alzamiento de la escritura de ejemplo
  sigue con «______» para quien alza (ADR-010).
- **Comandos de C15, C19–C22:** escritos con la misma forma que los de la spec anterior y de `01-spec-INT-1.md` C19; en
  esta vuelta el redactor no tuvo shell para volver a correrlos (solo Grep: hoy ningún archivo fuera de `.fabrica/`
  contiene `rowChoices`, `selectionRows`, `readIfMissing`, `tableColumns` ni `bancos-alzantes`).

## 7. Preguntas abiertas
- Ninguna. La única (P1) quedó resuelta por `issue.md:22` y aplicada en C22.

## 8. Fuera de la Spec
- Usar bancos alzantes y apoderados dentro de una operación o de la escritura, y avisar un apoderado con la vigencia
  vencida: RF-61 solo pide mantenerlos y la Respuesta `issue.md:22` lo deja fuera de esta tanda.
- Filtrar la mutuaria o el proyecto por las mutuarias asociadas del proyecto, o avisar si no está asociada (S4).
- Proponer la comuna del inmueble desde la comuna del proyecto: RF-61 nombra direcciones y roles por unidad, no comuna.
