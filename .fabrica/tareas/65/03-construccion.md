# Construcción · tarea 65 · bloque 7/9 (RF-66) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `OutputTemplate.intake?: { titleField, groupField }`; `intake` en el `Pick` de `PackInfo.templates`; tipos `IntakeUnmatched` e `IntakeProposal` |
| capabase_core/src/ingreso/propuesta.ts | A | `buildIntakeProposal` puro: `group` (RUT válido de `groupField` con `findField`, por línea o por par de celdas, distintos con la lectura más segura → `ambiguous`; sin válido → `missing`; sin texto o con error del lector → `unreadable`), `title` (`findField` de `titleField`) y `selections` (único ítem cuyo título, normalizado y como palabras completas, o cuyo campo `rut`, en forma limpia, aparece en el texto). Sin términos del rubro |
| capabase_core/src/engine/capabase.ts | M | `intakeTemplate(s, id)` (cuenta activa, editor, 404 de plantilla, 400 «Esta plantilla no admite crear desde un documento.») y `proposeFromFile(s, id, file)` (formato, tope, `readDocument` local, ítems solo de `paraEmpresa(s.org.id)`; nunca `gateway`, no escribe); `packInfo` expone `intake` solo si existe |
| capabase_core/src/api/rutas.ts | M | `emp("POST", "templates/:id/intake")` |
| capabase_core/src/api/handler.ts | M | la ruta: `intakeTemplate` antes de leer el cuerpo (RO-118), `formularioConTope` (RO-110), 400 «No llegó ningún archivo» sin `file` |
| capabase_core/src/client.ts | M | `api.proposeFromFile(templateId, file)` (FormData `file`) |
| capabase_core/docs/CONTRATO-UI.md | M | fila de `POST templates/:id/intake` |
| capabase_core/test/aislamiento/casos-ingreso.ts | A | caso `propio` con el archivo en `file` (lo pedía 02-pruebas.md) |
| capausuario_nicho_juridico/lib/pack.ts | M | `intake: { titleField: "comprador.nombre", groupField: "comprador.rut" }` en `escritura` |
| capausuario_nicho_juridico/lib/lote.ts | A | `LIMITE_LOTE`, `ETIQUETA_NOMBRE`, `agruparLote`, `grupoListo`, `puedeCrearLote`, textos (`textoMotivo`, `textoBotonCrear`, `textoLeyendo`, `textoExcesoLote`, `textoResultadoLote`, `textoPendientesPropuesta`), `aplicarPropuesta`, `pendientesPropuesta`, `crearLote` (errores con `errorMessage` de `lib/format`) |
| capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx | M | zona «Crear desde la ODE» (solo con plantilla con `intake`): `<label>` + `input type=file` con `aria-label` «Suelta aquí la ODE o elígela», arrastrar y soltar, «Leyendo la ODE…» deshabilitada, error junto a la zona, pendientes; al crear sube la ODE con `api.uploadFiles` y si falla o la rechaza avisa «La operación se creó, pero la ODE no se subió. Súbela en Insumos.» y pasa igual a Insumos; enlace «Crear varias en lote»; el botón de crear queda deshabilitado mientras se lee. Selector «Unidad» y `selectionRows` intactos |
| capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx | A | pantalla del lote: tarjetas por grupo (RUT, nombre editable, mutuaria y proyecto con la propuesta, archivos, «Creada» y lo no subido), «Sin asociar» con su texto y motivos, exceso, «Crear N operaciones» con `puedeCrearLote`, «Creando operaciones…», resultado y error junto al botón, «Empezar de nuevo», aviso de solo lectura sin zona. Solo `api.proposeFromFile` y `api.listCatalog` (+ `api` inyectado a `crearLote`) |

## Criterios → test que lo cubre
- C1, C2, C3, C4, C5, C6, C8, C9, C10 → `capabase_core/test/ingreso.test.ts` (9/9 en verde: `pnpm exec vitest run test/ingreso.test.ts`)
- C7 → `capabase_core/test/solo-lectura.test.ts` › «C1 · C8 · cuenta suspendida…» (29 rutas, verde)
- C8 (matriz) → `capabase_core/test/aislamiento.test.ts` en verde con `casos-ingreso.ts`
- C11 → `rg … CONTRATO-UI.md` da 1 línea (79)
- C12, C13, C14 → `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` (3/3 verde)
- C15–C20 → `capausuario_nicho_juridico/lib/lote.test.ts` (6/6 verde)
- C21 → el `rg` de la spec sobre `nueva/page.tsx`: cada patrón da ≥ 1 línea
- C22 → el `rg` sobre `lote/page.tsx`: cada patrón da ≥ 1 línea
- C23 → `rg -c '<Table'` sale 1 sin salida; `rg -o 'api\.[a-zA-Z]+'` da solo `api.listCatalog` y `api.proposeFromFile`; sin anchos en px ni colores fuera del tema en las líneas agregadas
- C24 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico` vacío
- Suites completas: núcleo 90 archivos / 1079 pruebas en verde; jurídico 26 / 97 en verde; `pnpm typecheck` sin errores en los 4 paquetes; eslint sin avisos en los 3 archivos del nicho; `base-vigente.mjs revisar` sale 0 (SIN PLANTILLAS)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Grupo con la lectura más segura:** «dos RUT distintos» se mide entre los candidatos con la confianza más alta de `findField` (rótulo con «:» antes que sin él). Sin esto, el rótulo «RUT» del lector local calza también con «RUT Vendedor: …» en un PDF o Word y casi toda hoja de texto saldría `ambiguous`. C4 (c) (dos «RUT:» iguales de confianza) sigue `ambiguous`.
- **Textos de pantalla que la spec no fija** (mínimos, en el tono de los existentes): en el lote, título «Crear varias en lote» (el del enlace), descripción «Suelta los archivos de varios compradores: se agrupan por el RUT del comprador y creas hasta 30 operaciones de una vez.», etiqueta de la zona «Suelta aquí los archivos o elígelos», encabezado «Operaciones del lote», «RUT {rut}» y «Salir» (a `/operaciones`, como «Salir» de Nueva operación). Se reutilizan los de «Nueva operación» para cargar mantenedores y su error.
- **Archivos rechazados con el lote completo:** C22 pide pasar a `/operaciones` con todo creado; si algún archivo quedó rechazado (sin error de la API), el aviso es `toast.error(textoResultadoLote, { description: "<archivo>: <motivo> · …" })` antes de pasar, para que no se pierda qué subir a mano.
- **Nombres repetidos en el lote** (nota de 02-pruebas.md): la pantalla da a cada archivo una clave única («ODE.xlsx», «ODE (2).xlsx») y la pone como `fileName` de su lectura antes de `agruparLote`.

## Notas fuera de alcance (FA-128)
- `alcance.mjs verificar 65` marca CE1 por `.gitleaksignore`, que trajo el bloque 1 (está en `estado.json` › bloque 1 › archivos), no este bloque. CE3 avisa `.claude/agents/revisor-ux.md` con 61 líneas (archivo de la fábrica; no lo toco).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
