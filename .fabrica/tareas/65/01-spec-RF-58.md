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
