# Spec · tarea 96 · Escritura: datos que faltan de mandatario, crédito, inmueble y proyecto

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #96

## 1. Objetivo
Quien prepara una escritura en el nicho jurídico tiene dónde poner los datos que las matrices piden y hoy salen
`______`: más datos del mandatario (con «don/doña» y «el mandatario/la mandataria» según su tratamiento), del crédito,
del período de gracia, del inmueble y del subsidio. Cada unidad del proyecto guarda sus propios datos, el proyecto guarda
los de la vendedora, el representante de la mutuaria guarda tratamiento, nacionalidad, estado civil y profesión, y el
banco alzante y el apoderado se eligen en la operación. Así la matriz los imprime sin completarlos a mano en Word.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-60**: datos de las personas, incluido el mandatario. **RF-61**: Bancos alzantes y Apoderados; datos
  por unidad del proyecto que «se proponen con origen «mantenedor»»; «cada cambio queda versionado». **RF-63**: insumos
  (ODE y hoja resumen). **RF-65**: origen por dato. **RN-10**: la escritura sale solo de la matriz vigente de la
  mutuaria. **RN-12**: solo muestras ficticias. **RF-58**: matriz con etiquetas, etiquetas derivadas y «la salida guarda
  matriz, versión y huella». Ninguna de estas filas tiene ⚠ en el mapa.
- **Cómo usa la Spec esta tarea.** La Spec no enumera los campos de la escritura. Los ~100 campos que el pack ya
  tiene (`lib/pack.ts:27-165`) tampoco están en ella. Esta spec sigue esa práctica: el detalle de cada campo sale del
  pedido del responsable (`issue.md:22-37` y `:56-60`), dentro de las RF anteriores. Ver §8 y P4.
- ADR-002 y ADR-045: lo común va al núcleo, sin términos del rubro. ADR-009: plantilla fija, la IA solo lee.
  ADR-010: lo que falta queda `______`, nada se inventa. RO-86 y RO-99: las pruebas que fijan listas se listan en §4.
  RO-118: no hay rutas nuevas.
- Pedido: `issue.md:14` (requisitos), `:22-28` (campos de la operación), `:30-33` (Proyectos), `:35` (bancos y
  apoderados), `:37` (pantalla), `:41-48` (criterios C1–C8 del issue), `:50` (sumas y muestras ficticias), `:54`
  (supuesto más simple). Sin adjuntos.
- **Cambio del pedido** (`issue.md:56-60`, «Agregado el 29-dic-2026»): el representante de la mutuaria guarda
  nacionalidad, estado civil, profesión y tratamiento, con su etiqueta (`:58`); el costo total de un seguro nunca llena
  `credito.costoTotal` (`:59`); criterio C9 del issue (`:60`). El issue no trae una sección «Respuestas»: esta spec se
  rehízo entera con el agregado, y lo que el agregado no toca sigue como en la spec del 29-dic-2026.
- **Código medido** (FA-48, 1-ene-2027, rama `fabrica/96-escritura-datos-faltan-mandatario`). RF-60 y RF-61 ya están
  construidos (tarea #65). Nada de lo que pide este issue existe: Grep de `blankOk`, `elMandatario`, `bancosAlzantes`,
  `tipoCasa` y `proposedRef` fuera de `.fabrica/` y `docs/` no encuentra nada.
  - `capausuario_nicho_juridico/lib/pack.ts`. Mandatario: solo nombre, RUT, tipo de cédula y domicilio
    (`:107-110`). Superficies y deslindes vienen solo del proyecto, sin lectura (`:123-125`). `credito.costoTotal` tiene
    los alias «Costo Total del Crédito» y «Costo Total» (`:139`). `bancoAlzante` es texto leído (`:144`) y de él sale
    `tieneAlzamiento` (`:386`). Mutuarias tiene 9 campos y el representante solo nombre y RUT (`:597-609`). El proyecto
    tiene 14 campos y la unidad 3 columnas (`:627-651`). Bancos y apoderados «solo se mantienen» (`:669`). `requires` de
    `escritura`: mutuarias y proyectos (`:720-723`). Etiquetas derivadas: `:326-342`; `estadoCivilTexto`: `:280-307`.
    Validaciones con `sumDecimals`/`equalDecimals`: `:777-800`.
  - `capabase_core/src/ai/heuristic.ts:59-90`: en el texto, un rótulo se busca como palabras completas en cualquier
    parte de la línea. Por eso «Costo Total» calza con «Costo Total Seguro de Desgravamen: 12,5 UF», y el dato se toma
    aunque con confianza menor (`:83-86`).
  - `capabase_core/src/engine/capabase.ts:2849`: `fromCatalog.field` es una sola clave.
    `:2882-2883`: un campo sin valor, de origen `heuristic` y con confianza 0, cuenta como «dudoso» y pide
    confirmación aunque sea opcional. Pasa también con un campo `fromCatalog` sin `readIfMissing` cuyo mantenedor no trae
    el dato. Por eso los ~56 campos opcionales nuevos pedirían otras tantas confirmaciones (S3). `:2823-2847`: un campo
    `manual` no se lee ni toma datos del mantenedor, así que no sirve para estos campos. `:1686`: un `requires` con
    `required: false` ya es opcional en el núcleo. `:1363`: un `refs` ajeno responde 400 «{rótulo}: la opción elegida no
    existe». `:1383`: al guardar un ítem, un campo `enum` se ajusta a su opción (`engine/values.ts:37-44`).
  - `capabase_core/src/types.ts:49` `fromCatalog` · `:54-58` `manual` · `:157-161` `TemplateRequirement.required?`.
  - `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx`. `:122` exige elegir todo `requires`. `:300` ya
    tiene el patrón «Sin {rótulo}» para lo opcional. `lib/lote.ts` (`mantenedoresFaltantes` y `pendientesPropuesta`) no
    distingue lo opcional; `grupoListo` sí.
  - `app/(app)/mantenedores/page.tsx:290-310`: el editor de un ítem no tiene rama para `enum` (cae en un `Input` de
    texto). `components/review/field-row.tsx:128-145` ya tiene el `Select` de un `enum`.
  - `components/app/catalog-rows-field.tsx`: cada columna de una fila es un `Input`, sin `Textarea`.
  - `app/(app)/plantillas/page.tsx`. `:287-291` lista sola cada campo del pack. `:32-39` (`DERIVED`) es una lista
    escrita a mano.
  - Pruebas que fijan lo que esta tarea amplía (RO-99, Grep de `requires?.map`, `mutuarias")?.fields` y de las listas de
    claves en `*.test.ts`): `tests/mantenedores-completos.test.ts:73,81-86` (claves de proyectos y columnas de la unidad)
    y `:155-164` (C22 «bancos y apoderados solo se mantienen»); `tests/envio-notaria.test.ts:50` y
    `lib/lote.test.ts:102` (`requires` de la escritura igual a `["mutuarias","proyectos"]`); `lib/insumos.test.ts:105` y
    `tests/cierre4-integracion.test.ts:769` (claves de Mutuarias, lista entera). Las demás que recorren `pack.fields` o
    `derivedTags` comprueban pertenencia, no la lista entera. Ninguna prueba nombra `costoTotal`.
  - El nicho no tiene entorno de pruebas de pantallas (no hay `jsdom` ni Testing Library en su `package.json`). Por
    eso la lógica de pantalla va a `lib/` con su prueba, y la página se mide con grep.
- **Specs hermanas.** El «issue hermano» «exigir solo lo que usa la matriz» (`issue.md:37,54`) no tiene número en el
  issue ni spec en `.fabrica/tareas/` de esta rama, y Grep de «Tu matriz no usa» fuera de esta carpeta no encuentra nada.
  Por el nombre de la rama remota `fabrica/95-escritura-exigir-matriz-numeros`, probablemente es #95, que avanza en
  paralelo (historial del estado, 1-ene-2027); no pude leer su `01-spec.md` (S11). La Spec no pide esa regla en ninguna
  pantalla, así que va a §8 y no se bloquea. Grep de `→ #96` en `.fabrica/tareas/`: ninguna otra spec deja algo a esta.

## 3. Alcance
**SÍ**
- **Núcleo, campo de respaldo:** `fromCatalog.field` acepta una lista de claves y usa la primera que tenga valor en el
  ítem elegido. Con una sola clave (texto), el comportamiento es el de hoy. Sirve para usar el dato de la unidad y, si
  la unidad no lo trae, el del proyecto.
- **Núcleo, vacío opcional:** un `FieldDef` con `blankOk: true` que queda sin valor no pide confirmación. Con valor, se
  confirma igual que hoy (nivel bajo, `humanReview`, `required`). Sin `blankOk`, todo sigue igual.
- **Campos nuevos de la operación** (pack, plantilla `escritura`, todos opcionales y con `blankOk: true`). Cada uno lleva
  al menos este alias de lectura; el constructor puede agregar otros si no rompe C14:

  | Clave | Rótulo | Tipo | Alias | Grupo |
  |---|---|---|---|---|
  | `mandatario.genero` | Tratamiento del mandatario | enum `Femenino`/`Masculino` | Tratamiento Mandatario | Mandatario |
  | `mandatario.nacionalidad` | Nacionalidad del mandatario | text | Nacionalidad Mandatario | Mandatario |
  | `mandatario.estadoCivil` | Estado civil del mandatario | enum `ESTADOS_CIVILES` | Estado Civil Mandatario | Mandatario |
  | `mandatario.profesion` | Profesión del mandatario | text | Profesión Mandatario | Mandatario |
  | `credito.tablaFecha` | Fecha de protocolización de la tabla de desarrollo | date | Fecha Protocolización Tabla | Precio y crédito |
  | `credito.tablaNotaria` | Notaría de protocolización de la tabla de desarrollo | text | Notaría Protocolización Tabla | Precio y crédito |
  | `credito.impuesto` | Impuesto al mutuo | money UF, 2 decimales | Impuesto al Mutuo | Precio y crédito |
  | `credito.gastosOperacionales` | Gastos operacionales | money UF, 2 decimales | Gastos Operacionales | Precio y crédito |
  | `seguros.desgravamenPrima` | Prima del seguro de desgravamen | money UF | Prima Desgravamen | Precio y crédito |
  | `seguros.incendioPrima` | Prima del seguro de incendio | money UF | Prima Incendio | Precio y crédito |
  | `seguros.cesantiaPrima` | Prima del seguro de cesantía | money UF | Prima Cesantía | Precio y crédito |
  | `gracia.meses` | Meses de gracia | number, unidad meses | Meses de Gracia | Período de gracia |
  | `gracia.interes` | Interés del período de gracia | money UF, 2 decimales | Interés Período de Gracia | Período de gracia |
  | `gracia.montoTotal` | Monto total del mutuo | money UF, 2 decimales | Monto Total del Mutuo | Período de gracia |
  | `gracia.plazoTotal` | Plazo total | number, unidad meses | Plazo Total | Período de gracia |
  | `gracia.primerDividendoMes` | Mes del primer dividendo | text | Mes Primer Dividendo | Período de gracia |
  | `inmueble.precioVivienda` | Precio de la vivienda | money UF, 2 decimales | Precio Vivienda | Inmueble |
  | `inmueble.precioEstacionamiento` | Precio del estacionamiento | money UF, 2 decimales | Precio Estacionamiento | Inmueble |
  | `inmueble.precioBodega` | Precio de la bodega | money UF, 2 decimales | Precio Bodega | Inmueble |
  | `inmueble.rolEstacionamiento` | Rol del estacionamiento | text | Rol del Estacionamiento | Inmueble |
  | `inmueble.rolBodega` | Rol de la bodega | text | Rol de la Bodega | Inmueble |
  | `inmueble.piso` | Piso | text | Piso | Inmueble |
  | `inmueble.torre` | Torre | text | Torre | Inmueble |
  | `inmueble.manzana` | Manzana | text | Manzana | Inmueble |
  | `inmueble.tipoCasa` | Tipo de casa | text | Tipo de Casa | Inmueble |
  | `inmueble.lamina` | Número de lámina | text | Lámina | Inmueble |
  | `subsidio.cantidad` | Cantidad de subsidios de la resolución | number | Cantidad de Subsidios | Precio y crédito |

- **Concordancia del mandatario** (`prepare` de `escritura`, etiquetas derivadas declaradas en `derivedTags`):
  - `mandatario.don`: «don» o «doña»;
  - `mandatario.elMandatario`: «el mandatario» o «la mandataria»;
  - `mandatario.estadoCivilTexto`: el estado civil en masculino o femenino, con la función `estadoCivilTexto` y sin
    régimen.
  - Sin tratamiento, las tres valen `______` (ADR-010).
- **Representante de la mutuaria** (`issue.md:58,60`):
  - El mantenedor `mutuarias` suma, justo después de `representanteRut` y en este orden: `representanteGenero`
    «Tratamiento del representante» enum `Femenino`/`Masculino`, `representanteNacionalidad` «Nacionalidad del
    representante» text, `representanteEstadoCivil` «Estado civil del representante» enum `ESTADOS_CIVILES` y
    `representanteProfesion` «Profesión del representante» text. Los cuatro son opcionales; la semilla no cambia.
  - La escritura suma, después de `mutuaria.representanteRut`, los campos `mutuaria.representanteGenero` «Tratamiento del
    representante del acreedor», `mutuaria.representanteNacionalidad` «Nacionalidad del representante del acreedor»,
    `mutuaria.representanteEstadoCivil` «Estado civil del representante del acreedor» y `mutuaria.representanteProfesion`
    «Profesión del representante del acreedor». Tienen el tipo (y las `options`) de su columna, `fromCatalog` de
    `mutuarias` con la misma clave, sin `readIfMissing` ni alias, `blankOk: true` y el grupo «Partes institucionales».
  - Etiquetas derivadas en `prepare` y `derivedTags`: `mutuaria.representanteDon` («don» o «doña») y
    `mutuaria.representanteEstadoCivilTexto` (el estado civil en masculino o femenino, con `estadoCivilTexto` y sin
    régimen). Sin tratamiento, las dos valen `______`.
  - Como el dato sale del mantenedor al crear la operación, cambiar el representante no pide otra versión de la matriz.
- **Costo total del crédito** (`issue.md:59`): el lector nunca llena `credito.costoTotal` con el costo total de un seguro;
  ante la duda, queda vacío. Su `hint` (lo que recibe el lector de IA) pasa a ser el literal «Solo el costo total del
  crédito; nunca el costo total de un seguro. Si no está claro, déjalo vacío.». El lector local lo cumple con un cambio
  en el pack (alias), sin tocar `heuristic.ts` (S10).
- **Unidad del proyecto** (`proyectos.unidades`): suma, al final y en este orden, las columnas `superficieTerreno`
  «Superficie del terreno (m²)» number, `superficieConstruida` «Superficie construida (m²)» number, `deslindes`
  «Deslindes» longtext, `piso` «Piso» text, `torre` «Torre» text, `manzana` «Manzana» text, `tipo` «Tipo de casa» text,
  `rolEstacionamiento` «Rol del estacionamiento» text, `precioEstacionamiento` «Precio del estacionamiento» money,
  `rolBodega` «Rol de la bodega» text y `precioBodega` «Precio de la bodega» money. Elegida la unidad, el dato se propone
  con origen «mantenedor» (RF-61):
  - `inmueble.superficieTerreno`, `inmueble.superficieConstruida` e `inmueble.deslindes` toman la columna de la unidad y,
    si falta, el campo del proyecto, como hoy (lista de `fromCatalog.field`). Siguen siendo de confirmación obligatoria.
  - `inmueble.piso`, `torre`, `manzana`, `tipoCasa`, `rolEstacionamiento`, `precioEstacionamiento`, `rolBodega` y
    `precioBodega` toman su columna con `readIfMissing: true`. Si la unidad no la trae, se leen de los insumos.
- **Proyecto** (`proyectos`): suma, al final y en este orden, estos 14 campos:
  - `domicilioVendedor` «Domicilio de la vendedora»;
  - `representanteVendedorNacionalidad`, `representanteVendedorEstadoCivil` y `representanteVendedorProfesion`
    («Nacionalidad / Estado civil / Profesión del representante del vendedor»);
  - `representanteVendedor2` «Segundo representante del vendedor», `representanteVendedor2Rut` «RUT del segundo
    representante del vendedor» (rut);
  - `representanteVendedor2Nacionalidad`, `representanteVendedor2EstadoCivil` y `representanteVendedor2Profesion`;
  - `inscripcionesAlzan` «Inscripciones que se alzan», `prestamoEnlace` «Préstamo de enlace», `profesionales`
    «Profesionales» y `actaVenta` «Acta que aprueba la venta», los cuatro longtext;
  - `bancosAlzantes` «Bancos alzantes asociados», refs a `bancos-alzantes`.

  Todos son text salvo los que dicen otro tipo, y todos son opcionales.
  Cada uno, salvo `bancosAlzantes`, tiene en la escritura un campo con `fromCatalog` de `proyectos` y `blankOk: true`:
  `vendedor.domicilio` y `proyecto.<misma clave>` (p. ej. `proyecto.representanteVendedor2Rut`), en el grupo «Partes
  institucionales».
- **Banco alzante y apoderado en la operación:**
  - `escritura.requires` suma `{ catalog: "bancos-alzantes", label: "Banco alzante", required: false }` y
    `{ catalog: "apoderados", label: "Apoderado", required: false }`.
  - Campos con `blankOk: true`:
    - `bancoAlzante` conserva sus alias y gana `fromCatalog { bancos-alzantes, nombre, readIfMissing: true }`;
    - `alzante.rut`, `alzante.representante` y `alzante.personeria` salen de `bancos-alzantes`;
    - `apoderado.nombre`, `apoderado.rut`, `apoderado.representa`, `apoderado.personeria` y `apoderado.vigencia`
      (date) salen de `apoderados`, en el grupo «Apoderado».
  - `informe-final-cierre` no cambia.
- **Nueva operación:**
  - banco alzante y apoderado no son obligatorios para crear;
  - cada selector opcional ofrece «Sin banco alzante» o «Sin apoderado», con el patrón «Sin {rótulo}» de `:300`;
  - al elegir un proyecto con `bancosAlzantes`, si el selector del banco está vacío, se propone el primero que exista
    en la lista cargada. La persona lo puede cambiar.
  - `mantenedoresFaltantes` y `pendientesPropuesta` ignoran lo opcional.
- **Sumas** (validaciones del pack, nivel `warning`, con `sumDecimals`/`equalDecimals`):
  - `precio-por-unidad`: vivienda + estacionamiento + bodega contra `precio`;
  - `monto-total-mutuo`: `credito.monto` + `gracia.interes` contra `gracia.montoTotal`.
- **Mantenedores:**
  - en el editor de un ítem, un campo `enum` se elige con el `Select` de la app (placeholder «Elige una opción», como en
    `field-row.tsx`), de ancho completo;
  - en el editor de filas, una columna longtext usa `Textarea`. Sigue sin tabla, para que a 375 px nada se desborde.
- **Plantillas, ayuda de etiquetas:** los campos nuevos aparecen solos (`:287-291`). `DERIVED` suma
  `{mandatario.don}`, `{mandatario.elMandatario}`, `{mandatario.estadoCivilTexto}`, `{mutuaria.representanteDon}` y
  `{mutuaria.representanteEstadoCivilTexto}`.
- `capabase_core/README.md` documenta la lista en `fromCatalog.field` y `blankOk`.

**NO**
- La regla «Tu matriz no usa estos datos» del issue hermano (probablemente #95, sin spec leída; §8): no se ocultan ni se
  filtran campos según la matriz. Esta tarea solo evita que un vacío nuevo pida confirmación (`blankOk`).
- La plantilla de ejemplo del repo (`plantillas/**` y `scripts/construir-plantilla.mjs`) no cambia: los datos nuevos
  quedan disponibles como etiquetas y no se escriben en ella. La cláusula de alzamiento sigue como está.
- No se agregan ni cambian archivos de `muestras/` ni `scripts/generar-muestras.mjs`: los insumos y la matriz de prueba
  se generan en el código de la prueba (S6).
- El lector local del núcleo (`capabase_core/src/ai/heuristic.ts`) y las instrucciones de lectura del núcleo no cambian.
- El cotejo (`comparisons`, RF-68), los cruces (RF-64), el informe final y el lote (`operaciones/lote/page.tsx`) no
  cambian.
- Cambiar el banco o el apoderado después de crear la operación (§8).
- Concordancia por tratamiento de los representantes del vendedor: su estado civil sigue como texto libre (S5).
- Rutas nuevas, `handler.ts`, `rutas.ts`, almacenes, dependencias nuevas y el nicho genérico.
- La pantalla de revisión (`operaciones/[id]/revision/**` y `components/review/**`) no cambia: los campos nuevos usan
  las filas que ya existen.
- No se quitan ni cambian campos, alias, semillas ni validaciones existentes, salvo dos: `bancoAlzante` gana
  `fromCatalog` y conserva sus alias, y `credito.costoTotal` cambia su `hint` y los alias que hagan falta para C15.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `fromCatalog.field: string \| string[]`; `FieldDef.blankOk?` |
| `capabase_core/src/engine/capabase.ts` | modificar | primera clave con valor en `extractFields`; `blankOk` en el cálculo de `requiresConfirmation` |
| `capabase_core/README.md` | modificar | documenta la lista en `fromCatalog.field` y `blankOk` |
| `capabase_core/test/campos-respaldo.test.ts` | crear | C1–C2 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | campos, columnas, mantenedores, `requires`, `prepare`, `derivedTags`, `costoTotal` y validaciones de §3 |
| `capausuario_nicho_juridico/lib/catalog-fields.ts` | modificar | `proposedRef(item, campo, lista)` |
| `capausuario_nicho_juridico/lib/catalog-fields.test.ts` | modificar | C18 (agrega casos, no quita ninguno) |
| `capausuario_nicho_juridico/lib/lote.ts` | modificar | `mantenedoresFaltantes` y `pendientesPropuesta` ignoran `required: false` |
| `capausuario_nicho_juridico/lib/lote.test.ts` | modificar | C17; `:102` mira solo las dos primeras de `requires` (C22) |
| `capausuario_nicho_juridico/lib/insumos.test.ts` | modificar | `:105` comprueba el orden de las 9 claves anteriores, no la lista entera (C22) |
| `capausuario_nicho_juridico/components/app/catalog-rows-field.tsx` | modificar | `Textarea` para columnas longtext |
| `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx` | modificar | `Select` para campos `enum` |
| `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx` | modificar | opcionales con «Sin …», `ready` sin opcionales, banco propuesto |
| `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` | modificar | 5 etiquetas derivadas en `DERIVED` |
| `capausuario_nicho_juridico/tests/datos-escritura.test.ts` | crear | C3–C16 |
| `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` | modificar | C10 y C22 de #65 ampliados (C22) |
| `capausuario_nicho_juridico/tests/envio-notaria.test.ts` | modificar | `:50` mira solo las dos primeras de `requires` (C22) |
| `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` | modificar | `:769` comprueba el orden de las 9 claves anteriores de Mutuarias, no la lista entera (C22) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 96`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica: no toca plantillas de producción.

**Datos comunes de las pruebas del nicho (C3–C16).**
- Entorno: `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA). La empresa «Empresa Prueba» tiene su admin.
  Se usan la mutuaria y el proyecto de la semilla, como `tests/cierre3-integracion.test.ts:44-128`.
- Los «4 insumos de muestra» son los de `muestras/Operación de ejemplo`, sin «Borrador» ni «Inscripciones».
- La «revisión de muestra» es la de `cierre3-integracion.test.ts:100-115`: corrige y después confirma todo lo pendiente.
- La «matriz T» es un Word generado en la prueba con `docx`, una línea por etiqueta, de la forma `[<clave>]: {<clave>}`.
  Lleva todas las claves de la tabla de §3, los 13 campos de la escritura que vienen del proyecto, `bancoAlzante`, los 3
  `alzante.*`, los 5 `apoderado.*`, `mutuaria.representante`, los 4 `mutuaria.representante*` nuevos, las 3 etiquetas
  derivadas del mandatario y las 2 del representante de la mutuaria. Se sube y queda vigente con
  `POST templates/escritura/matrices` y `PATCH …/{id}` `{ status: "vigente" }`.
- La salida se lee con `renderOutput(s, job.id, job.outputs[0].id, "md")`.

**Del cambio:**
- **C1** · Dado un pack de prueba sin términos de un rubro. El mantenedor `sitios` tiene el campo `medida` (number) y
  el campo `filas` (rows) con columnas `codigo` (text, obligatoria) y `medida` (number). La plantilla tiene el campo
  `x.medida` con `fromCatalog { sitios, field: ["filas.medida", "medida"] }`. El sitio S tiene `medida: "50"` y las filas
  `{codigo:"A", medida:"10"}` y `{codigo:"B"}` · Cuando se procesan tres operaciones: con la fila A, con la fila B y sin
  fila · Entonces `x.medida` vale «10», «50» y «50», las tres con `origin: "catalog"` · **Verifica:**
  `capabase_core/test/campos-respaldo.test.ts` › «C1 · la primera clave con valor»
- **C2** · Dado el mismo pack con dos campos de texto opcionales, `x.a` (`blankOk: true`, alias «Dato A») y `x.b` (sin
  `blankOk`, alias «Dato B»), y un insumo `.txt` que no trae ninguno de los dos · Cuando se procesa y, después, se
  procesa otra operación cuyo insumo trae las líneas `Dato A: algo` y `Dato B: algo` · Entonces:
  - en la primera, `x.a` tiene `value: null` y `requiresConfirmation: false`, y `x.b` tiene `requiresConfirmation: true`
    (como hoy);
  - en la segunda, `x.a` y `x.b` valen «algo» y tienen el mismo `requiresConfirmation` y el mismo `level`. Con valor,
    `blankOk` no cambia nada.

  · **Verifica:** `capabase_core/test/campos-respaldo.test.ts` › «C2 · un vacío opcional no pide confirmación»
- **C3** · Dado el `pack` del nicho · Cuando se leen `pack.fields` y la plantilla `escritura` · Entonces:
  - cada fila de la tabla de §3 existe con su clave, rótulo, tipo (y `options` o `unit` si los dice), su alias dentro de
    `aliases`, `blankOk: true` y sin `required`; está en `escritura.fields`;
  - `vendedor.domicilio` y los 12 `proyecto.*` de §3 tienen `fromCatalog.catalog: "proyectos"` con la clave de §3;
  - `alzante.*` tiene `fromCatalog.catalog: "bancos-alzantes"`, y `apoderado.*` tiene `"apoderados"`;
  - los 4 `mutuaria.representante*` nuevos tienen el rótulo de §3, `fromCatalog { catalog: "mutuarias", field: <su
    clave sin «mutuaria.»> }` sin `readIfMissing`, `blankOk: true`, sin `required` y sin `aliases`;
    `mutuaria.representanteGenero` tiene `options` `["Femenino","Masculino"]` y `mutuaria.representanteEstadoCivil`,
    `ESTADOS_CIVILES`;
  - `bancoAlzante` tiene `fromCatalog { catalog: "bancos-alzantes", field: "nombre", readIfMissing: true }` y conserva
    el alias «Banco Alzante»;
  - `inmueble.superficieTerreno` tiene `fromCatalog.field` igual a `["unidades.superficieTerreno", "superficieTerreno"]`.
    Pasa lo mismo con `superficieConstruida` y `deslindes`, y los tres conservan `required: true` y `humanReview: true`;
  - `escritura.requires.map(r => [r.catalog, r.required !== false])` es `[["mutuarias",true],["proyectos",true],
    ["bancos-alzantes",false],["apoderados",false]]`;
  - `informe-final-cierre.requires` sigue siendo mutuarias y proyectos;
  - `derivedTags` trae `mandatario.don` y `mandatario.elMandatario` con `["mandatario.genero"]`,
    `mandatario.estadoCivilTexto` con `mandatario.estadoCivil` y `mandatario.genero`,
    `mutuaria.representanteDon` con `["mutuaria.representanteGenero"]` y `mutuaria.representanteEstadoCivilTexto` con
    `mutuaria.representanteEstadoCivil` y `mutuaria.representanteGenero`.

  · **Pedido:** `issue.md:22-35,58`
  · **Verifica:** `capausuario_nicho_juridico/tests/datos-escritura.test.ts` › «C3 · campos nuevos de la escritura»
- **C4** · Dado el `pack` · Cuando se lee el mantenedor `proyectos` · Entonces:
  - las claves de sus campos son las 14 actuales, en el mismo orden, y después las 14 de §3, en el orden de §3;
  - las columnas de `unidades` son `unidad`, `direccion`, `rol` y después las 11 de §3, con sus rótulos y tipos;
  - `bancosAlzantes` es `refs` con `ref.catalog: "bancos-alzantes"`;
  - la semilla no cambia.

  · **Pedido:** `issue.md:32-33`
  · **Verifica:** `datos-escritura.test.ts` › «C4 · proyecto y unidad completos»
- **C5** · Dado el `pack` y el admin de «Empresa Prueba» · Cuando se lee el mantenedor `mutuarias` y se edita la
  mutuaria de la semilla con `{ representanteGenero: "femenino", representanteEstadoCivil: "casado(a)" }` · Entonces:
  - las claves de sus campos son, en orden, `nombre`, `rut`, `domicilio`, `representante`, `representanteRut`,
    `representanteGenero`, `representanteNacionalidad`, `representanteEstadoCivil`, `representanteProfesion`,
    `personeria`, `correoVistoBueno`, `datosCotejo` e `insumosExigidos`;
  - los 4 nuevos tienen el rótulo y el tipo de §3, sin `required`; `representanteGenero` tiene `options`
    `["Femenino","Masculino"]` y `representanteEstadoCivil`, `ESTADOS_CIVILES`;
  - las claves de la semilla siguen siendo `nombre`, `rut`, `domicilio`, `representante`, `representanteRut` y
    `personeria`;
  - el ítem editado queda con `representanteGenero` «Femenino», `representanteEstadoCivil` «Casado(a)» y `version` 2.

  · **Pedido:** `issue.md:58`
  · **Verifica:** `datos-escritura.test.ts` › «C5 · representante de la mutuaria completo»
- **C6** · Dado la matriz T vigente y una operación con estos datos:
  - la mutuaria de la semilla editada con `representanteGenero` «Femenino», `representanteNacionalidad` «chilena»,
    `representanteEstadoCivil` «Casado(a)» y `representanteProfesion` «Profesión Prueba»;
  - el proyecto con los 13 campos de §3 completos, inventados: «Domicilio Prueba 100», «chilena», «Representante Dos
    Prueba», «22.222.222-2»…;
  - la unidad «Lote 1» con todas sus columnas completas, elegida;
  - un banco alzante y un apoderado (los datos de C12), elegidos;
  - los 4 insumos de muestra;
  - la revisión de muestra, más todos los campos de la tabla de §3 que no son de la unidad, completados con
    `reviewFields` y valores inventados (`mandatario.genero` «Masculino»).

  · Cuando se aprueba y se genera · Entonces la salida `md` no contiene `______`.
  · **Pedido:** `issue.md:41` (C1)
  · **Verifica:** `datos-escritura.test.ts` › «C6 · matriz completa sin blancos»
- **C7** · Dado la matriz T vigente y una operación con la mutuaria y el proyecto de la semilla sin cambios, sin unidad,
  sin banco ni apoderado, con los 4 insumos de muestra y la revisión de muestra · Cuando se aprueba y se genera ·
  Entonces:
  - cada línea de la salida `md` de una clave de la tabla de §3, de los 13 campos del proyecto, de `alzante.*`, de
    `apoderado.*`, de los 4 `mutuaria.representante*` nuevos y de las 5 derivadas (mandatario y representante de la
    mutuaria) termina en `]: ______`;
  - antes de aprobar, `pendingApproval(job).unconfirmed` no contiene el rótulo de ninguno de esos campos.

  · **Pedido:** `issue.md:42` (C2)
  · **Verifica:** `datos-escritura.test.ts` › «C7 · sin los datos quedan en blanco y no estorban»
- **C8** · Dado `prepare` de la plantilla `escritura` · Cuando se llama con `mandatario { nombre: "Pedro Ejemplo",
  genero: "Masculino", estadoCivil: "Casado(a)" }`, luego con `{ nombre: "Paula Ejemplo", genero: "Femenino",
  estadoCivil: "Casado(a)" }` y luego con `{ nombre: "Pedro Ejemplo" }` (sin tratamiento) · Entonces:
  - `mandatario.don`, `mandatario.elMandatario` y `mandatario.estadoCivilTexto` dan, en orden:
    - «don», «el mandatario», «casado»;
    - «doña», «la mandataria», «casada»;
    - `______`, `______`, `______`;
  - `mandatario.cedulaTexto` sigue con su regla de RF-60.

  · **Pedido:** `issue.md:24,43` (C3)
  · **Verifica:** `datos-escritura.test.ts` › «C8 · la frase del mandatario concuerda»
- **C9** · Dado `prepare` de la plantilla `escritura` · Cuando se llama con `mutuaria { representante: "Representante
  Prueba", representanteGenero: "Femenino", representanteEstadoCivil: "Soltero(a)" }`, luego con `{ representanteGenero:
  "Masculino", representanteEstadoCivil: "Viudo(a)" }`, luego con `{ representanteEstadoCivil: "Soltero(a)" }` (sin
  tratamiento) y luego sin `mutuaria` · Entonces `mutuaria.representanteDon` y `mutuaria.representanteEstadoCivilTexto`
  dan, en orden: «doña» y «soltera»; «don» y «viudo»; `______` y `______`; `______` y `______`
  · **Pedido:** `issue.md:58,60` (C9)
  · **Verifica:** `datos-escritura.test.ts` › «C9 · la frase del representante de la mutuaria concuerda»
- **C10** · Dado la matriz T vigente y la mutuaria de la semilla editada con `{ representanteGenero: "Femenino",
  representanteNacionalidad: "chilena", representanteEstadoCivil: "Soltero(a)", representanteProfesion: "Profesión
  Prueba" }` · Cuando se crea una operación con los 4 insumos de muestra, se procesa, se hace la revisión de muestra, se
  aprueba y se genera; después se edita la mutuaria con `{ representante: "Otro Representante Prueba",
  representanteGenero: "Masculino", representanteEstadoCivil: "Casado(a)" }` y se repite todo con una segunda operación
  · Entonces:
  - el `md` de la primera tiene las líneas `[mutuaria.representanteNacionalidad]: chilena`,
    `[mutuaria.representanteProfesion]: Profesión Prueba`, `[mutuaria.representanteDon]: doña` y
    `[mutuaria.representanteEstadoCivilTexto]: soltera`;
  - el de la segunda tiene `[mutuaria.representante]: Otro Representante Prueba`, `[mutuaria.representanteDon]: don` y
    `[mutuaria.representanteEstadoCivilTexto]: casado`;
  - `outputs[0].matrix` de las dos operaciones tiene el mismo `id` y la misma `version`: no se subió otra matriz;
  - en las dos, los 4 `mutuaria.representante*` tienen `origin: "catalog"`.

  · **Pedido:** `issue.md:58,60` (C9 del issue: «la matriz los imprime y la frase concuerda con el tratamiento»)
  · **Verifica:** `datos-escritura.test.ts` › «C10 · el representante de la mutuaria llega a la matriz»
- **C11** · Dado el proyecto de la semilla editado con las unidades `{ unidad: "Lote 1", superficieTerreno: "110" }`,
  `{ unidad: "Lote 2", superficieTerreno: "114" }` y `{ unidad: "Lote 3" }` · Cuando se crean y procesan tres
  operaciones con `selectionRows { "proyectos.unidades": "Lote 1" | "Lote 2" | "Lote 3" }` y los 4 insumos de muestra ·
  Entonces:
  - `inmueble.superficieTerreno` cumple `equalDecimals` con «110», «114» y «113.3» (el de la semilla, como hoy);
  - los tres tienen `origin: "catalog"`, `requiresConfirmation: true` y `confirmed: false`.

  · **Pedido:** `issue.md:32,44` (C4)
  · **Verifica:** `datos-escritura.test.ts` › «C11 · cada unidad propone su superficie»
- **C12** · Dado el banco alzante `{ nombre: "Banco Prueba S.A.", rut: "96.555.555-2", representante: "Representante
  Prueba", personeria: "Personería de prueba del banco" }`, el apoderado `{ nombre: "Apoderado Prueba", rut:
  "12.345.678-5", representa: "Administradora de Mutuos Ejemplo S.A.", personeria: "Personería de prueba del apoderado",
  vigencia: "31-12-2027" }` y la matriz T vigente · Cuando se crea la operación con los dos en `selections`, se procesa
  con los 4 insumos, se hace la revisión de muestra y se aprueba · Entonces:
  - `bancoAlzante` y los `alzante.*` y `apoderado.*` tienen `origin: "catalog"`;
  - `apoderado.vigencia` vale «2027-12-31»;
  - el `md` contiene «Banco Prueba S.A.», «96.555.555-2», «Representante Prueba», «Personería de prueba del banco»,
    «Apoderado Prueba», «12.345.678-5» y «Personería de prueba del apoderado».

  · **Pedido:** `issue.md:35,45` (C5)
  · **Verifica:** `datos-escritura.test.ts` › «C12 · banco alzante y apoderado elegidos»
- **C13** · Dado un banco alzante de una segunda empresa (`register` de otra empresa) · Cuando el admin de «Empresa
  Prueba» crea la operación con ese id en `selections["bancos-alzantes"]`, y también cuando edita el proyecto con
  `bancosAlzantes: [ese id]` · Entonces:
  - la primera responde 400 «Banco alzante: la opción elegida no existe» y no crea la operación;
  - la segunda responde 400 «Bancos alzantes asociados: la opción elegida no existe» y no sube la versión del proyecto.

  · **Verifica:** `datos-escritura.test.ts` › «C13 · un banco de otra empresa se rechaza»
- **C14** · Dado lo siguiente:
  - una ODE `.xlsx`, generada en la prueba con `exceljs` como `scripts/generar-muestras.mjs`, con las filas
    `Tratamiento Mandatario | Femenino`, `Nacionalidad Mandatario | chilena`, `Estado Civil Mandatario | Casado(a)`,
    `Profesión Mandatario | abogada`, `Precio Vivienda | 1900`, `Precio Estacionamiento | 80`, `Precio Bodega | 20`,
    `Rol del Estacionamiento | 100-201`, `Rol de la Bodega | 100-301`, `Piso | 3`, `Torre | B`, `Manzana | C`,
    `Tipo de Casa | Aromo`, `Cantidad de Subsidios | 2`, `Precio | 2000`, `Rol | 100-101`, `Bodega | 7` y
    `Estacionamiento | 12`;
  - una hoja resumen `.txt` con las líneas `Fecha Protocolización Tabla: 15-01-2026`, `Notaría Protocolización Tabla:
    Notaría Prueba`, `Impuesto al Mutuo: 8,5`, `Gastos Operacionales: 12,25`, `Prima Desgravamen: 0,1003`, `Prima
    Incendio: 0,25`, `Prima Cesantía: 0,3`, `Meses de Gracia: 6`, `Interés Período de Gracia: 30,5`, `Monto Total del
    Mutuo: 1530,5`, `Plazo Total: 246`, `Mes Primer Dividendo: julio de 2026`, `Plazo: 240` y `Monto del Crédito: 1500`;
  - una operación sin unidad, banco ni apoderado.

  · Cuando se procesa · Entonces:
  - cada campo nuevo tiene el valor de su fila: los montos y números comparados con `equalDecimals` («1900», «0.1003»,
    «246»…), y `credito.tablaFecha` vale «2026-01-15»;
  - `inmueble.lamina` queda con `value: null`;
  - `credito.plazo` cumple `equalDecimals` con «240», `credito.monto` con «1500» y `precio` con «2000», e `inmueble.rol`
    vale «100-101», `inmueble.bodega` «7» e `inmueble.estacionamiento` «12». Ningún dato cae en el campo de otro.

  · **Pedido:** `issue.md:22,46` (C6)
  · **Verifica:** `datos-escritura.test.ts` › «C14 · cada dato leído llega a su campo»
- **C15** · Dado una operación sin unidad, banco ni apoderado, con un solo insumo: una hoja resumen `.txt` con las líneas
  `Monto del Crédito: 1500`, `Costo Total Seguro de Desgravamen: 12,5 UF` y `Costo Total Seguro de Cesantía: 3,2 UF` ·
  Cuando se procesa, y después se procesa otra operación con los 4 insumos de muestra · Entonces:
  - en la primera, `credito.costoTotal` tiene `value: null` y `credito.monto` cumple `equalDecimals` con «1500»;
  - en la segunda, `credito.costoTotal` cumple `equalDecimals` con «3726.06» (como hoy);
  - en `pack.fields`, el `hint` de `credito.costoTotal` es «Solo el costo total del crédito; nunca el costo total de un
    seguro. Si no está claro, déjalo vacío.».

  · **Pedido:** `issue.md:59`
  · **Verifica:** `datos-escritura.test.ts` › «C15 · el costo de un seguro no llena el costo total del crédito»
- **C16** · Dado `validate` del pack con `precio` «2000», `inmueble.precioVivienda` «1900», `precioEstacionamiento`
  «80» y `precioBodega` «10», y `credito.monto` «1500», `gracia.interes` «30.5» y `gracia.montoTotal` «1500» · Cuando se
  validan · Entonces hay dos avisos `level: "warning"`:
  - código `precio-por-unidad`, en el campo `precio`, con el mensaje literal «La vivienda, el estacionamiento y la
    bodega suman 1990 UF y el precio es 2000 UF»;
  - código `monto-total-mutuo`, en el campo `gracia.montoTotal`, con el mensaje literal «El monto del mutuo y el interés
    del período de gracia suman 1530,5 UF y el monto total del mutuo es 1500 UF».

  Con `precioBodega` «20» y `gracia.montoTotal` «1530.5» no hay ningún aviso. Sin `inmueble.precioVivienda`, o sin
  `gracia.interes`, la regla correspondiente no da aviso.
  · **Pedido:** `issue.md:50`
  · **Verifica:** `datos-escritura.test.ts` › «C16 · sumas por unidad y del mutuo»
- **C17** · Dado `requires = [{ catalog: "mutuarias", label: "Mutuaria" }, { catalog: "bancos-alzantes", label: "Banco
  alzante", required: false }]` y mantenedores cargados sin ningún banco · Cuando se llaman `mantenedoresFaltantes` y
  `pendientesPropuesta` con una propuesta que trae solo la mutuaria y el nombre · Entonces:
  - `mantenedoresFaltantes` devuelve `[]`;
  - `pendientesPropuesta` devuelve `[]`, sin «Banco alzante»;
  - con la mutuaria vacía, siguen devolviendo la mutuaria como hoy.

  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C17 · lo opcional no falta»
- **C18** · Dado `proposedRef` de `lib/catalog-fields.ts` · Cuando se llama así:
  - con un proyecto cuyo `bancosAlzantes` es `'["b9","b2","b3"]'` y la lista `[{id:"b2"},{id:"b3"}]`;
  - con un proyecto sin `bancosAlzantes`;
  - con `'[]'`;
  - con `undefined` como proyecto.

  · Entonces devuelve `"b2"` en el primer caso y `null` en los otros tres.
  · **Pedido:** `issue.md:35`
  · **Verifica:** `capausuario_nicho_juridico/lib/catalog-fields.test.ts` › «C18 · banco propuesto por el proyecto»
- **C19** · Dada la rama terminada · Cuando se corren, sobre `'capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx'`,
  `grep -c "required !== false"` y `grep -c "proposedRef"` · Entonces cada uno imprime un número ≥ 1 (hoy, 0 los dos)
  · **Verifica:** los dos comandos. Es un grep porque el nicho no tiene entorno de pruebas de pantallas: la lógica
  está en C17 y C18.
- **C20** · Dada la rama terminada · Cuando se corren `grep -c "{mandatario.elMandatario}"`, `grep -c "{mandatario.don}"`,
  `grep -c "{mandatario.estadoCivilTexto}"`, `grep -c "{mutuaria.representanteDon}"` y
  `grep -c "{mutuaria.representanteEstadoCivilTexto}"` sobre `'capausuario_nicho_juridico/app/(app)/plantillas/page.tsx'`,
  y `grep -c "blankOk" capabase_core/README.md` · Entonces cada uno imprime un número ≥ 1 (hoy, 0 los seis)
  · **Pedido:** `issue.md:37` («la ayuda de etiquetas de la matriz lista las nuevas»)
  · **Verifica:** los seis comandos
- **C21** · Dada la rama terminada · Cuando se corren estos comandos:
  - `grep -c "Textarea" capausuario_nicho_juridico/components/app/catalog-rows-field.tsx`;
  - `grep -c "<Table" capausuario_nicho_juridico/components/app/catalog-rows-field.tsx`;
  - `grep -c '"enum"' 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'`;
  - `git diff --stat origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision' capausuario_nicho_juridico/components/review ':(exclude).fabrica'`.

  · Entonces:
  - el primero imprime ≥ 1 (hoy, 0);
  - el segundo imprime `0`;
  - el tercero imprime ≥ 1 (hoy, 0): el editor de Mantenedores elige un `enum` con `Select`;
  - el cuarto no imprime nada: la revisión no cambia su maquetación y las filas del mantenedor siguen apiladas.

  · **Pedido:** `issue.md:48` (C8)
  · **Verifica:** los cuatro comandos. Las fotos del robot a 375 px del PR ayudan a mirar, pero no lo reemplazan.
- **C22** · Dada la rama terminada · Cuando se corre `pnpm --filter capausuario_nicho_juridico test` y se leen las
  pruebas de §4 que fijaban listas · Entonces:
  - la suite queda en verde;
  - `tests/mantenedores-completos.test.ts` sigue comprobando, en orden, las 14 claves anteriores de proyectos y las
    columnas `unidad`, `direccion` y `rol`, con sus rótulos;
  - su C22 queda con el nombre «C22 · bancos y apoderados se eligen solo en la escritura» y comprueba lo que dice C3
    para `requires`;
  - `grep -c "solo se mantienen" capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` imprime `0`;
  - `tests/envio-notaria.test.ts:50` y `lib/lote.test.ts:102` siguen comprobando que las dos primeras de `requires`
    son mutuarias y proyectos;
  - `lib/insumos.test.ts:105` y `tests/cierre4-integracion.test.ts:769` siguen comprobando que `nombre`, `rut`,
    `domicilio`, `representante`, `representanteRut`, `personeria`, `correoVistoBueno`, `datosCotejo` e
    `insumosExigidos` están en ese orden, sin fijar la lista entera (RO-99); `insumos.test.ts:106` no cambia;
  - `flujo-escritura`, `cierre3-integracion`, `datos-personas`, `segundo-comprador`, `matrices` e `informe-final` no
    están en §4, así que CE1 las deja sin cambios, y pasan.

  · **Pedido:** `issue.md:47` (C7: lo guardado antes abre y genera igual)
  · **Verifica:** el comando, el grep y la lectura de los archivos

Camino de error: C13 usa los mensajes del núcleo (`capabase.ts:1363,1686`). En pantalla los muestra el manejo actual:
`errorMessage` junto al formulario de Nueva operación y de Mantenedores. Regla D: no hay mutación nueva. Crear la
operación y guardar un ítem conservan su botón en vuelo actual. Agregar o quitar una fila, elegir una opción de un
`enum` o elegir «Sin …» no llama al servidor.

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - solo hay escrituras que hace una persona desde la app: campos nuevos en ítems de `proyectos` y `mutuarias`
    (versionados como hoy) y `selections` con banco o apoderado en operaciones nuevas;
  - nada se migra: un proyecto, una mutuaria, una operación o una matriz guardados antes abren igual (C7, C11, C22);
  - sin escrituras al orquestador ni envíos;
  - en producción, proyectos y mutuarias guardarán datos reales de representantes, como ya lo hacen; las pruebas usan
    solo datos ficticios (RN-12).
  - `credito.costoTotal`: con el cambio de alias, un documento que solo lo traiga bajo el rótulo suelto «Costo Total»
    dejará el dato vacío para que la persona lo complete. Es lo que pide `issue.md:59` («ante la duda, queda vacío»).
- **Seguridad:** no hay rutas ni roles nuevos. Un banco de otra empresa se rechaza al crear la operación y al
  asociarlo al proyecto (C13; RF-01).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto`: «motor común»;
  skill `reglas-proyecto`: `src/engine/**` es riesgo alto). Sin ese archivo sería medio por el número de líneas (más de
  400 de código en `pack.ts` y las pantallas). Lo subiría igual tocar `plantillas/**`, `construir-plantilla.mjs` o
  `src/ai/heuristic.ts`, que están fuera de alcance.
- **Con los pedidos en paralelo:** #95 y #108 comparten `capabase.ts`, `types.ts`, `pack.ts` y `capabase_core/README.md`
  (historial del estado, 1-ene-2027). El constructor junta los cambios sin pisarlos. `blankOk` no choca con ocultar
  campos por matriz.
- **S1** · Los tipos y las unidades de la tabla de §3 son el supuesto más simple (`issue.md:54`):
  - impuesto, gastos e interés de gracia en UF con 2 decimales;
  - primas en UF con todos sus decimales, como `credito.dividendo` y como la muestra «Desgravamen: 0,10032 UF
    mensuales» (`generar-muestras.mjs:120`);
  - el «interés» del período de gracia es un monto, no una tasa;
  - el «mes del primer dividendo» es un texto («julio de 2026»).

  Los alias son el rótulo más probable. Son lo bastante largos para no chocar con `Rol`, `Bodega`, `Plazo` o
  `Precio`, que ya existen, y C14 lo comprueba.
- **S2** · Concordancia: sin tratamiento, `______`. No se deduce «Masculino», porque sería inventar (ADR-010). Vale para
  el mandatario y para el representante de la mutuaria; es distinto del comprador, cuyo tratamiento es obligatorio.
- **S3** · Con ~56 campos opcionales nuevos, cada vacío pediría confirmación (`capabase.ts:2882-2883`). `issue.md:37`
  pide que «no estorban en la revisión», y la regla del hermano aún no está en esta rama. Por eso, un vacío con
  `blankOk` no pide confirmación. El campo sigue a la vista, sale `______` en el Word, y la aprobación de la revisión es
  la confirmación humana (ADR-010). Los campos existentes no cambian.
- **S4** · Datos de la unidad:
  - Superficies y deslindes siguen siendo de confirmación obligatoria (`pack.ts:123-125`, `issue.md:44`).
  - Piso, torre, manzana, tipo, roles y precios de la unidad no piden confirmación aparte: se confirman al aprobar la
    revisión, como los demás datos del mantenedor (RF-61).
  - El «tipo» de la unidad es el tipo de casa (`issue.md:27`), no `inmueble.tipo` (Casa o Departamento).
- **S5** · El segundo representante del vendedor lleva nombre, RUT, nacionalidad, estado civil y profesión
  (`issue.md:33`, «con los mismos datos y su RUT»). La personería del vendedor sigue siendo una sola
  (`personeriaVendedor`). El estado civil de los representantes del vendedor es texto libre, sin concordancia: el
  issue pide concordancia solo para el mandatario (`:24`) y el representante de la mutuaria (`:58`).
- **S6** · «Las muestras nuevas se generan por script» (`issue.md:50`): la ODE, la hoja resumen y la matriz T se
  generan en el código de la prueba, sin archivos nuevos en `muestras/`. Así la operación de ejemplo y sus pruebas no
  cambian (C22).
- **S7** · «Si el proyecto ya tiene asociado un banco alzante, se propone» (`issue.md:35`). El proyecto guarda una
  lista (`refs`, como `mutuarias`) y se propone el primero que exista. Con el selector ya elegido, no se cambia.
- **S8** · Las sumas son avisos (`warning`), no errores: «se avisan» (`issue.md:50`). La fórmula del monto total
  (monto del mutuo + interés de gracia) es el supuesto más simple. El formato del mensaje es el de `suma-precio`
  (`pack.ts:787`): coma decimal y «UF».
- **S9** · Banco y apoderado se eligen solo al crear la operación, igual que la mutuaria y el proyecto, porque hoy no
  hay cómo cambiar `selections` después.
- **S10** · El representante de la mutuaria (`issue.md:58`) va en el mantenedor, no en la operación: «si cambia el
  representante, no hay que subir otra versión de la matriz». Tratamiento y estado civil son `enum` para que la
  concordancia no dependa de cómo se escribió; por eso el editor de Mantenedores gana el `Select` de un `enum`, que hoy
  no tiene. Para `credito.costoTotal`, lo más simple que cumple C15 es quitar el alias suelto «Costo Total» y dejar «Costo
  Total del Crédito»: la muestra sigue leyéndolo de la hoja resumen (`generar-muestras.mjs:116`). El constructor puede
  elegir otra forma dentro del pack si cumple C14 y C15.
- **S11** · El issue hermano es probablemente #95 (rama remota `fabrica/95-escritura-exigir-matriz-numeros`). No pude
  leer su spec (no está en esta rama y el redactor no corre `git show`), así que no le dejo nada con `→ #95`: la regla
  queda en el NO y en §8 porque la Spec no la pide.
- **S12** · La tarea sigue sin esperar la reserva de archivos por orden del responsable (smorales-ia, 1-ene-2027,
  sesión de control): trabaja en paralelo con #95 y #108, con quienes comparte `capabase_core/src/engine/capabase.ts`,
  `capabase_core/src/types.ts`, `capausuario_nicho_juridico/lib/pack.ts` y `capabase_core/README.md`. Si una de ellas
  entra antes a `dev`, el conflicto se resuelve con la mezcla (reanudador.md §1.3).

## 7. Preguntas abiertas
- P1 · El pedido junta RF-60, RF-61 y RF-63 y unos 56 campos. ¿Se construye en una tarea o en las tres que propone la
  recepción? · **Bloquea:** no · **Se resuelve con:** esta spec lo cubre como un bloque. Partirlo solo cambia el reparto.
- P2 · Cuando la regla del issue hermano («Tu matriz no usa estos datos», probablemente #95) llegue a `dev`, ¿reemplaza a
  `blankOk` o convive con él? · **Bloquea:** no · **Se resuelve con:** la spec de #95 (S3, S11).
- P3 · ¿Están bien los tipos y unidades de S1 (impuesto, gastos, primas e interés de gracia en UF; mes del primer
  dividendo como texto)? · **Bloquea:** no · **Se resuelve con:** una ODE y una hoja resumen reales, que no están en el
  repo (RN-12).
- P4 · ¿Se agregan a la Spec (RF-60 y RF-61) los datos nuevos del mandatario, del representante de la mutuaria, de la
  unidad, del proyecto y el uso de banco y apoderado en la operación? · **Bloquea:** no · **Se resuelve con:**
  `smorales-ia` en `docs/_md/`. Esta spec no lo toca.

## 8. Fuera de la Spec
- La regla «Tu matriz no usa estos datos»: ocultar o no exigir lo que la matriz elegida no usa (`issue.md:37,54`). La
  Spec no la tiene y el issue hermano no trae número; su spec no se pudo leer (S11).
- Cambiar el banco alzante o el apoderado de una operación ya creada, o avisar que la vigencia de un apoderado venció.
- Escribir los datos nuevos en la plantilla de ejemplo del repo o en el informe final.
- El detalle de campos de este pedido (mandatario, representante de la mutuaria, crédito, período de gracia, inmueble,
  subsidio, proyecto y unidad), el uso de banco y apoderado en la operación y la regla del costo total salen de
  `issue.md:22-35,58-59`: RF-60, RF-61 y RF-63 no los enumeran. Entran por decisión explícita del responsable en el
  issue (P4).
