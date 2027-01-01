# Construcción · tarea 96 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `fromCatalog.field: string \| string[]` y `FieldDef.blankOk?`, con su comentario (§3 «Núcleo») |
| capabase_core/src/engine/capabase.ts | M | `extractFields`: con varias claves vale la primera con valor en la copia del ítem; `blankOk` sin valor deja `requiresConfirmation: false` (con valor, igual que hoy) |
| capabase_core/README.md | M | documenta la lista en `fromCatalog.field` y `blankOk` (C20) |
| capausuario_nicho_juridico/lib/pack.ts | M | los 27 campos de la tabla de §3 (`blankOk`, sin `required`); 4 `mutuaria.representante*` después de `mutuaria.representanteRut`; `vendedor.domicilio` y 12 `proyecto.*` desde una sola constante `DEL_PROYECTO` (la usan la escritura y el mantenedor); `alzante.*`, `apoderado.*` (grupo «Apoderado»); `bancoAlzante` con `fromCatalog` y `readIfMissing`; superficies y deslindes con lista unidad → proyecto; 11 columnas de la unidad; 14 campos del proyecto; 4 campos del representante en `mutuarias`; `requires` con banco y apoderado opcionales; `prepare` y `derivedTags` con las 5 derivadas (sin tratamiento, `______`); `costoTotal` sin el alias suelto «Costo Total» y con el `hint` literal; validaciones `precio-por-unidad` y `monto-total-mutuo` (`warning`, `sumDecimals`/`equalDecimals`) |
| capausuario_nicho_juridico/lib/catalog-fields.ts | M | `proposedRef(item, campo, lista)`: primer id del `refs` que existe en la lista cargada |
| capausuario_nicho_juridico/lib/lote.ts | M | `mantenedoresFaltantes` y `pendientesPropuesta` ignoran `required: false` |
| capausuario_nicho_juridico/components/app/catalog-rows-field.tsx | M | columna `longtext` con `Textarea` a ancho de la fila; sigue sin tabla |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | campo `enum` con el `Select` de la app, placeholder «Elige una opción», trigger `w-full` |
| capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx | M | `ready` solo con lo obligatorio (`required !== false`); selector opcional con «Sin {rótulo}»; solo se envían las selecciones hechas; al elegir un ítem con un `refs` hacia un mantenedor opcional vacío, se propone el primero que exista (`proposedRef`) |
| capausuario_nicho_juridico/app/(app)/plantillas/page.tsx | M | `DERIVED` suma las 5 etiquetas derivadas |

Los archivos de test del candado no se tocaron.

## Criterios → test que lo cubre
Comandos corridos (verdes):
`capabase_core`: `pnpm exec vitest run test/campos-respaldo.test.ts` → 2/2. Suite entera del núcleo: 134 archivos y 1573 pruebas, todas verdes.
`capausuario_nicho_juridico`: `pnpm exec vitest run tests/datos-escritura.test.ts lib/catalog-fields.test.ts lib/lote.test.ts lib/insumos.test.ts tests/mantenedores-completos.test.ts tests/envio-notaria.test.ts tests/cierre4-integracion.test.ts` → 54/54. `pnpm --filter capausuario_nicho_juridico test` → 47 archivos y 202 pruebas, todas verdes. `pnpm typecheck` → sin errores en los 4 paquetes. `eslint` sobre los 7 archivos del nicho: sin avisos.
- C1 → `capabase_core/test/campos-respaldo.test.ts` › «C1 · la primera clave con valor»
- C2 → idem › «C2 · un vacío opcional no pide confirmación»
- C3 a C16 → `capausuario_nicho_juridico/tests/datos-escritura.test.ts` › «C3 … C16» (14 verdes)
- C17 → `capausuario_nicho_juridico/lib/lote.test.ts` › «C17 · lo opcional no falta»
- C18 → `capausuario_nicho_juridico/lib/catalog-fields.test.ts` › «C18 · banco propuesto por el proyecto»
- C19 → `grep -c "required !== false"` = 1 y `grep -c "proposedRef"` = 2 sobre `operaciones/nueva/page.tsx`
- C20 → los 5 `grep -c` de las etiquetas sobre `plantillas/page.tsx` = 1 cada uno; `grep -c "blankOk" capabase_core/README.md` = 2
- C21 → `Textarea` = 2 · `<Table` = 0 · `'"enum"'` en `mantenedores/page.tsx` = 1 · el `git diff --stat origin/dev...HEAD` de la revisión y `components/review` no imprime nada (tampoco hay cambios sin commit ahí)
- C22 → la suite del nicho queda verde; `grep -c "solo se mantienen" …/mantenedores-completos.test.ts` = 0
- CE1 a CE3 → `node scripts/fabrica/alcance.mjs verificar 96`: CE1 OK (17 archivos, todos en §4 o en la carpeta de la tarea), CE2 OK, CE3 OK. `base-vigente.mjs revisar` termina con 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Rótulos que la spec no fija, elegidos por mí: `alzante.*` en el grupo «Precio y crédito», junto a `bancoAlzante` («RUT del banco alzante», «Representante del banco alzante», «Personería del representante del banco alzante»). `apoderado.*`: «Nombre del apoderado», «RUT del apoderado», «Mutuaria o vendedor que representa el apoderado», «Personería del apoderado» y «Vigencia del apoderado». En la escritura, `vendedor.domicilio` y los `proyecto.*` usan el mismo rótulo que su campo del proyecto. Así el rótulo es único y C7 no confunde campos.
- `precio-por-unidad` suma solo las partes que traen valor y corre solo con precio y precio de la vivienda. `monto-total-mutuo` exige los tres datos. Así queda cubierto «sin vivienda o sin interés, no avisa» (C16).
- `prepare` deja `data.mandatario` y `data.mutuaria` como objetos aunque no vengan, para que las derivadas valgan `______` (C9 «sin `mutuaria`»).
- Ninguno más.

## Notas fuera de alcance (FA-128, no aplicadas)
- `SIN_EQUIVALENCIA` (RF-82 · S3: nombres e identificadores nunca se vuelven equivalencia) no suma los campos nuevos de nombre o identificador: `proyecto.representanteVendedor2`, `apoderado.nombre`, `apoderado.representa`, `alzante.representante`, `inmueble.rolEstacionamiento`, `inmueble.rolBodega` e `inmueble.lamina`. Los RUT, las fechas y los montos ya los excluye el núcleo por su tipo. La spec no lo pide. Propongo una tarea chica o que el aprobador lo sume.
- Un `enum` opcional del editor de Mantenedores, una vez elegido, no se puede vaciar desde el `Select` (Radix no acepta el valor vacío). Lo mismo pasa en la revisión (`field-row.tsx`). Si hace falta, sería una opción «Sin elegir».
- «Nueva operación» propone el banco solo cuando la persona elige el proyecto en el selector, no cuando el proyecto lo propone la ODE. Es lo que pide §3 («al elegir un proyecto»).
- `alcance.mjs verificar` informa el carril «sin-ui» aunque la rama toca 4 pantallas (`mantenedores`, `nueva`, `plantillas`, `catalog-rows-field`). Lo tiene que confirmar el director.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
