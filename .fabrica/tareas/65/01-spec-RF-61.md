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
