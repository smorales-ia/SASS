# Spec · tarea 65 · bloque 4 · RF-64 Validaciones cruzadas

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, bloque 4 «validaciones cruzadas»)

## 1. Objetivo
Después de leer los insumos, el núcleo compara con reglas fijas (sin IA) los datos que se repiten en varios documentos y
detecta los insumos de otra persona. El editor del nicho jurídico ve en la revisión cada diferencia con los valores y sus
documentos y elige uno. Un insumo de otra persona bloquea la aprobación hasta que lo quita o confirma con un motivo. Así
la escritura no se arma con un dato que dos documentos dan distinto.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-64** (leída por el mapa: `docs/brain/spec-mapa.md`, fila RF-64 → línea 194, sin ⚠).
- Spec §1.13 · **RN-11** (nada se aprueba sin una persona con rol para aprobar) · **RN-12** (solo muestras ficticias en pruebas).
- ADR-009 (plantilla fija: la IA solo lee; «reglas fijas» = lector local por rótulos) · ADR-010 (nada sin persona; nada se
  inventa) · ADR-045 (el núcleo y lo común sin términos del rubro) · ADR-002 (lo genérico va al núcleo; el dominio, al
  `lib/pack.ts` del nicho).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS`, caso de aislamiento, rol antes de buscar o escribir) ·
  RO-99 (`docs/brain/reglas/tests.md`: lo que solo agrega no rompe pruebas viejas) · RO-86 (no leer `idea_base/`).
- Pedido: `issue.md:16` (Notas: supuesto más simple escrito en la spec; montos con `sumDecimals`/`equalDecimals`; los
  datos guardados abren sin migración; pantallas con componentes existentes y a 375 px sin desborde; lo genérico en el
  núcleo). Sin adjuntos.
- Código medido (FA-48): RF-64 **no existe**. Hoy el motor deja un solo valor por dato (`extractFields`,
  `capabase_core/src/engine/capabase.ts:1409`); el lector local ya busca por documento y solo baja la confianza si dos
  lecturas difieren (`findField`, `capabase_core/src/ai/heuristic.ts:96`), sin mostrar los dos valores ni bloquear nada.
  `validate` (`capabase_core/src/engine/data.ts:86`) arma `job.issues`; `approve` ya rechaza con 409
  `revision_incompleta` si hay un aviso `error` (`capabase.ts:1532`); la revisión ya lista los avisos y deshabilita
  «Aprobar» con errores (`app/(app)/operaciones/[id]/revision/page.tsx:213`). Quitar un archivo ya existe
  (`removeFile`, `capabase.ts:1184`; botón en Insumos).

## 3. Alcance
**SÍ**
- Núcleo, genérico: el pack puede declarar `crossCheck` (qué campos se comparan, en qué tipos de documento, y qué campo
  identifica a la persona de cada documento). Sin esa declaración nada cambia (nicho genérico y operaciones viejas).
- Tras leer (`process`), por cada campo declarado que esté en la plantilla de la operación, el lector local lee el valor
  en **cada** documento de esos tipos por separado y guarda las diferencias en `job.crossChecks`, con el valor, el archivo
  y la cita de cada documento.
- Igualdad sin falsos avisos: montos, números y porcentajes con `equalDecimals`; RUT por su forma limpia; textos sin
  mayúsculas, tildes ni espacios repetidos; lo demás, igual exacto en forma canónica.
- Una diferencia sin elegir es un aviso `error` con código `cruce` en `job.issues`, que bloquea `approve` (409).
- La persona elige: guardar un valor de ese campo con `PATCH jobs/:id/fields` deja la diferencia resuelta, con el valor,
  quién y cuándo; el aviso desaparece.
- Insumo de otra persona: el RUT que el lector local lee en un documento (campo de identidad) que no es ninguno de los RUT
  actuales de la operación es un aviso `error` con código `otra-persona` y el id del archivo; bloquea `approve`.
- Ese documento, y el de otra persona de la operación (p. ej. un fiador), no entra en las comparaciones de los demás
  campos.
- Confirmar con motivo: ruta nueva `POST jobs/:id/files/:archivo/confirm-identity` `{ reason }` (editor), con registro en
  la bitácora de la operación; método del SDK `api.confirmFileIdentity`.
- Quitar el archivo (ruta existente) recalcula las diferencias y los avisos.
- Volver a leer conserva una elección o una confirmación si los valores no cambiaron.
- Nicho jurídico: `pack.crossCheck` con los datos de RF-64 y, en la revisión, una sección con las diferencias (cada valor
  con sus documentos y «Usar este valor») y otra con los insumos de otra persona («Ir a los insumos» y «Confirmar que
  corresponde» con motivo), con Regla D y a 375 px.
- Documentar la ruta nueva en `capabase_core/docs/CONTRATO-UI.md`.

**NO**
- IA en las comparaciones, o cambiar cómo `extractFields` elige el valor principal de cada dato.
- Página del documento, fragmento resaltado o nivel de confianza por dato: es RF-65 (bloque 5 de esta tanda), no RF-64.
- Comparar datos del segundo comprador, cónyuge, fiador o mandatario: RF-64 nombra solo al comprador (sus RUT sí cuentan
  como «personas de la operación» para no marcar sus documentos como ajenos).
- Tocar la pantalla de Insumos (`insumos/page.tsx`): ahí ya se quita un archivo; tipo corregible y lista de faltantes son
  RF-63 (bloque 3 de esta tanda).
- Cambiar el cotejo del visto bueno (`compare`, `pack.compare`) ni las validaciones que ya existen (`suma-precio`,
  `desglose-subsidio`, `rut-distintos`, `rangos`, `inscripciones-cbr`).
- Dependencias nuevas (p. ej. `@testing-library/*` o `jsdom` en el nicho), migraciones de datos guardados, cambios en el
  nicho genérico o en `capa_estructura_sass/`.
- Refactor de `FieldRow`, `SourceViewer` u otra parte de la revisión que no sea montar la sección nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `CrossCheckConfig` y `Pack.crossCheck?`; `CrossCheck` y `Job.crossChecks?`; `StoredFile.identityValue?` e `identityConfirmed?`; `Issue.fileId?` |
| `capabase_core/src/engine/cross-check.ts` | crear | `crossCheck(config, fields, docs, values)` puro y los avisos `cruce` / `otra-persona` |
| `capabase_core/src/engine/data.ts` | modificar | `validate` agrega los avisos de `cross-check.ts` |
| `capabase_core/src/engine/capabase.ts` | modificar | correr el cruce tras leer; resolver en `reviewFields`; recalcular en `removeFile`; `confirmFileIdentity` |
| `capabase_core/src/api/handler.ts` | modificar | `POST jobs/:id/files/:archivo/confirm-identity` |
| `capabase_core/src/api/rutas.ts` | modificar | fila `emp("POST", "jobs/:id/files/:archivo/confirm-identity")` |
| `capabase_core/src/client.ts` | modificar | `api.confirmFileIdentity(id, fileId, reason)` |
| `capabase_core/src/server.ts` | modificar | exportar `crossCheck` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de la ruta nueva y `crossChecks` en el paso 4 «Revisión» |
| `capabase_core/test/cruces.test.ts` | crear | C1 a C12 y C14 |
| `capabase_core/test/aislamiento/casos-cruces.ts` | crear | caso `ajeno` de la ruta nueva (C13) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `crossCheck` del nicho (C15) |
| `capausuario_nicho_juridico/lib/pack-cruces.test.ts` | crear | C15 y C16 |
| `capausuario_nicho_juridico/lib/cruces.ts` | crear | lógica y textos de la sección de la revisión |
| `capausuario_nicho_juridico/lib/cruces.test.ts` | crear | C17 y C18 |
| `capausuario_nicho_juridico/components/review/cross-checks.tsx` | crear | sección «Diferencias entre documentos» e «Insumos de otra persona» |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | montar `cross-checks.tsx` sobre los grupos de datos |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Forma fijada para que el probador escriba las pruebas antes de construir (nombres en `types.ts`):
`CrossCheckConfig = { fields: Array<{ key: string; documentTypes: string[] }>; identityField?: string }` ·
`CrossCheck = { field: string; values: Array<{ value: string; fileId: string; fileName: string; quote: string }>; chosen?: { value: string | null; by: string; at: string } }` ·
`crossCheck(config, fields: FieldDef[], docs: SourceDoc[], values: Record<string, FieldValue>) → { checks: CrossCheck[]; identities: Record<string, string> }`
(`identities`: id de archivo → RUT leído con `identityField`). «Valor mostrado» = `displayValue(campo, valor)` más
`" " + unit` si el campo tiene `unit` y no es `percent`. Todos los datos de prueba son inventados (RN-12).

Pack de prueba de los criterios del núcleo: tipos `orden`, `resumen`, `certificado`, `otro` (keywords iguales al id);
campos `cliente.nombre` (text, alias «Nombre»), `cliente.rut` (rut, alias «RUT»), `fiador.rut` (rut, alias «RUT fiador»),
`precio` (money, `unit` «UF», `decimals` 2, alias «Precio»), `tasa` (percent, alias «Tasa»), `estadoCivil` (enum
«Soltero(a)», «Casado(a)», alias «Estado civil»); `crossCheck` = `cliente.nombre`, `cliente.rut`, `precio`, `tasa` en
`["orden","resumen"]`, `estadoCivil` en `["orden","certificado"]`, `identityField: "cliente.rut"`.

- **C1** · Dado `orden.txt` (tipo `orden`) con «Precio: 2.400,00 UF» y `resumen.txt` (tipo `resumen`) con «Precio:
  2.450,00 UF», y `values` vacío · Cuando se llama `crossCheck(config, fields, docs, {})` · Entonces `checks` es
  `[{ field: "precio", values: [{ value: "2400", fileId: <id de orden>, fileName: "orden.txt", quote: "Precio: 2.400,00 UF" }, { value: "2450", fileId: <id de resumen>, fileName: "resumen.txt", quote: "Precio: 2.450,00 UF" }] }]`
  (un elemento por documento con valor, en el orden de `docs`).
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C1 · dos documentos con distinto precio dan una diferencia»
- **C2** · Dado `orden.txt` con «Precio: 2.400 UF», «Nombre: MARÍA PÉREZ SOTO», «RUT: 12.345.678-5», «Tasa: 4,5%» y
  `resumen.txt` con «Precio: 2.400,00 UF», «Nombre: María  Pérez Soto», «RUT: 12345678-5», «Tasa: 4,50%» · Cuando se
  llama `crossCheck` · Entonces `checks` es `[]` (mismo valor en otra forma no es diferencia; montos con `equalDecimals`).
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C2 · el mismo valor escrito distinto no es diferencia»
- **C3** · Dado `orden.txt` con «Precio: 2.400,00 UF», `otro.txt` (tipo `otro`, fuera de la declaración) con «Precio:
  9.999,00 UF» y `resumen.txt` sin la línea «Precio» · Cuando se llama `crossCheck` · Entonces `checks` es `[]`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C3 · documentos fuera de la declaración o sin el dato no se comparan»
- **C4** · Dado una operación de la plantilla de revisión obligatoria con `orden.txt` y `resumen.txt` de C1, sin IA
  (`LocalGateway`) · Cuando `app.process` termina en `pendiente_revision` · Entonces `job.crossChecks` tiene una sola
  entrada, `field: "precio"`, con los dos valores y sin `chosen`; `job.issues` contiene
  `{ level: "error", field: "precio", code: "cruce", message: "Precio: los documentos no coinciden (2.400,00 UF en orden.txt; 2.450,00 UF en resumen.txt). Elige el valor que corresponde." }`
  (si dos documentos comparten un valor, sus nombres van juntos separados por «, »); y `app.approve` rechaza con
  `HttpError` 409 cuyo mensaje contiene «Precio: los documentos no coinciden».
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C4 · tras leer, la diferencia queda guardada y bloquea aprobar»
- **C5** · Dado la operación de C4 y la sesión de un editor con correo `ana@example.com` · Cuando llama
  `app.reviewFields(s, id, { precio: { value: "2450" } })` · Entonces `job.fields.precio` queda con `value` «2450» y
  `origin` «user»; `job.crossChecks[0].chosen` es `{ value: "2450", by: "ana@example.com", at: <ISO> }`; ningún aviso de
  `job.issues` tiene `code` «cruce». Lo mismo con el valor que ya tenía el dato (`{ precio: { value: "2400" } }` en otra
  operación igual): `chosen.value` «2400» y sin aviso `cruce`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C5 · guardar un valor resuelve la diferencia»
- **C6** · Dado una operación con `orden.txt` («RUT: 12.345.678-5», «Estado civil: Soltero(a)») y `certificado.txt`
  («RUT: 11.111.111-1», «Estado civil: Casado(a)»), y `job.fields["cliente.rut"].value` «12.345.678-5» tras leer ·
  Cuando `app.process` termina · Entonces el archivo `certificado.txt` tiene `identityValue` «11.111.111-1»; `job.issues`
  contiene `{ level: "error", code: "otra-persona", fileId: <id de certificado>, message: "certificado.txt parece ser de otra persona (RUT 11.111.111-1). Quítalo de los insumos o confirma que corresponde y escribe el motivo." }`;
  `job.crossChecks` no tiene entrada `estadoCivil` (el certificado ajeno no se compara); y `app.approve` rechaza con 409.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C6 · un insumo con otro RUT bloquea la aprobación»
- **C7** · Dado `orden.txt` («RUT: 12.345.678-5», «Estado civil: Soltero(a)», «RUT fiador: 22.222.222-2») y
  `certificado.txt` («RUT: 22.222.222-2», «Estado civil: Casado(a)»), con `fiador.rut` en la plantilla · Cuando
  `app.process` termina · Entonces ningún aviso tiene `code` «otra-persona» (22.222.222-2 es un RUT de la operación) y
  `job.crossChecks` no tiene entrada `estadoCivil` (el documento de otra persona de la operación no se compara).
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C7 · el documento de otra persona de la operación no se marca ni se compara»
- **C8** · Dado la operación de C6 y un editor `ana@example.com` · Cuando llama
  `app.confirmFileIdentity(s, id, <id de certificado>, "  Es de la misma persona; el RUT está mal escrito  ")` ·
  Entonces el archivo queda con `identityConfirmed` `{ reason: "Es de la misma persona; el RUT está mal escrito", by: "ana@example.com", at: <ISO> }`;
  ningún aviso tiene `code` «otra-persona»; el último evento de `job.audit` es `{ by: "ana@example.com", action: "insumo de otra persona confirmado", detail: "certificado.txt · Es de la misma persona; el RUT está mal escrito" }`;
  un motivo de 600 caracteres se guarda con los primeros 500.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C8 · confirmar con motivo desbloquea y queda en la bitácora»
- **C9** · Dado la operación de C6 · Cuando se llama `confirmFileIdentity` (a) con motivo «   », (b) con la sesión de un
  `lector`, (c) con un id de archivo que no existe · Entonces lanza (a) `HttpError` 400 «Escribe el motivo.», (b) 403 «Tu
  rol no permite esta acción», (c) 404 «El archivo no existe»; en los tres el archivo sigue sin `identityConfirmed` y el
  largo de `job.audit` no cambia.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C9 · motivo vacío, lector y archivo inexistente no escriben nada»
- **C10** · Dado la operación de C4 · Cuando `app.removeFile(s, id, <id de resumen>)` · Entonces `job.crossChecks` no
  tiene entrada `precio` y ningún aviso tiene `code` «cruce». Y dado la de C6, al quitar `certificado.txt` ningún aviso
  tiene `code` «otra-persona».
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C10 · quitar el archivo recalcula diferencias y avisos»
- **C11** · Dado una operación con la diferencia de C4 ya elegida (C5) y un `certificado.txt` ajeno ya confirmado (C8) ·
  Cuando se vuelve a llamar `app.process` y termina · Entonces `crossChecks` de `precio` conserva su `chosen`, el
  certificado conserva su `identityConfirmed` y no hay avisos `cruce` ni `otra-persona`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C11 · volver a leer conserva elecciones y confirmaciones»
- **C12** · Dado (a) el pack de prueba **sin** `crossCheck` y una operación con `orden.txt` y `resumen.txt` de C1, y (b)
  una operación guardada en el almacén sin `crossChecks` y con archivos sin `identityValue` (registro anterior a RF-64),
  en `pendiente_revision` · Cuando (a) `app.process` termina y (b) se llama `app.reviewFields` con un cambio · Entonces
  (a) `job.crossChecks` es `[]` y ningún archivo tiene `identityValue`; (b) no lanza y ningún aviso tiene `code` «cruce»
  ni «otra-persona».
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C12 · sin declaración y con datos viejos nada cambia»
- **C13** · Dado `RUTAS` con la fila `emp("POST", "jobs/:id/files/:archivo/confirm-identity")` y el caso `ajeno` de
  `capabase_core/test/aislamiento/casos-cruces.ts` · Cuando corre la matriz de aislamiento · Entonces la empresa B recibe
  404 sobre el archivo de A, nada de A cambia y `rutasSinCaso` devuelve `[]`.
  · **Verifica:** `pnpm --filter @capabase/core test -- aislamiento` → todas las pruebas en verde.
- **C14** · Dado `fetch` simulado · Cuando se llama `api.confirmFileIdentity("job_1", "fil_1", "Motivo de prueba")` ·
  Entonces `fetch` recibe `/api/jobs/job_1/files/fil_1/confirm-identity` con método `POST` y cuerpo
  `{"reason":"Motivo de prueba"}`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C14 · el SDK llama la ruta de confirmar»
- **C15** · Dado el pack del nicho jurídico · Cuando se lee `pack.crossCheck` · Entonces es
  `{ fields: [ { key: "comprador.rut", documentTypes: D }, { key: "comprador.nombre", documentTypes: D }, { key: "precio", documentTypes: D }, { key: "credito.monto", documentTypes: D }, { key: "ahorro", documentTypes: D }, { key: "subsidio.total", documentTypes: D }, { key: "credito.plazo", documentTypes: D }, { key: "credito.tasa", documentTypes: D }, { key: "resolucion.numero", documentTypes: D }, { key: "resolucion.fecha", documentTypes: D }, { key: "comprador.estadoCivil", documentTypes: ["ode", "hoja-resumen", "certificado"] } ], identityField: "comprador.rut" }`
  con `D = ["ode", "hoja-resumen", "resolucion-subsidio"]`.
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-cruces.test.ts` › «C15 · el nicho declara los datos de RF-64»
- **C16** · Dado documentos inventados con los rótulos del pack: ODE (tipo `ode`) con «Precio Compraventa: 2.400,00 UF» y
  «Estado Civil: Soltero(a)», hoja resumen (tipo `hoja-resumen`) con «Precio Compraventa: 2.450,00 UF», y certificado
  (tipo `certificado`, sin RUT) con «Estado Civil: Casado(a)» · Cuando se llama
  `crossCheck(pack.crossCheck!, pack.fields, docs, {})` (de `@capabase/core/server`) · Entonces los `field` de `checks`
  son exactamente `precio` y `comprador.estadoCivil`.
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-cruces.test.ts` › «C16 · con los rótulos del nicho, precio y estado civil se cruzan»
- **C17** · Dado un `Job` con `crossChecks` `[{ field: "precio", values: [2400 en «ODE.xlsx», 2450 en «Hoja.pdf», 2400 en
  «Resolución.pdf»] }]` sin `chosen` y otra entrada con `chosen` · Cuando se llama `diferenciasPendientes(job, campos)` de
  `lib/cruces.ts` · Entonces devuelve solo la de `precio`:
  `[{ campo: "precio", etiqueta: "Precio de compraventa", opciones: [{ valor: "2400", mostrado: shownValue(campo, "2400"), archivos: ["ODE.xlsx", "Resolución.pdf"] }, { valor: "2450", mostrado: shownValue(campo, "2450"), archivos: ["Hoja.pdf"] }] }]`
  (valores distintos en el orden en que aparecen); y `valorParaGuardar(campo, valor)` es igual a
  `toSubmit(campo, toEditable(campo, valor))` (un porcentaje sale con «%», así el servidor no lo multiplica).
  · **Verifica:** `capausuario_nicho_juridico/lib/cruces.test.ts` › «C17 · agrupa los valores de cada diferencia sin elegir»
- **C18** · Dado un `Job` cuyo `issues` trae `{ code: "otra-persona", fileId: "fil_2", level: "error", message: "…" }` y
  cuyo archivo `fil_2` se llama «certificado.pdf» con `identityValue` «11.111.111-1» · Cuando se llama
  `insumosDeOtraPersona(job)` · Entonces devuelve `[{ fileId: "fil_2", archivo: "certificado.pdf", rut: "11.111.111-1" }]`;
  y `TEXTOS_CRUCES` es exactamente: `tituloDiferencias` «Diferencias entre documentos», `ayudaDiferencias` «Los documentos
  no dicen lo mismo. Elige el valor que corresponde para cada dato.», `usar` «Usar este valor», `usando` «Guardando…»,
  `tituloOtraPersona` «Insumos de otra persona», `ayudaOtraPersona` «Quítalos en Insumos o confirma que corresponden, con
  el motivo.», `irInsumos` «Ir a los insumos», `confirmarAbrir` «Confirmar que corresponde», `dialogoTitulo` «Confirmar
  que el archivo corresponde», `motivo` «Motivo», `confirmar` «Confirmar», `confirmando` «Confirmando…», `cancelar`
  «Cancelar».
  · **Verifica:** `capausuario_nicho_juridico/lib/cruces.test.ts` › «C18 · insumos de otra persona y textos de la sección»
- **C19** · Dado la revisión de una operación con una diferencia y un insumo de otra persona, y una persona con rol
  `editor` · Cuando pulsa «Usar este valor» o envía el diálogo de motivo · Entonces: la sección se monta en `revision/page.tsx`
  sobre los grupos de datos; «Usar este valor» llama `api.reviewFields(id, { [campo]: { value: valorParaGuardar(…), confirmed: true } })`
  y, en vuelo, los botones de esa diferencia quedan deshabilitados y el pulsado dice «Guardando…»; el diálogo tiene
  título, `Textarea` con etiqueta «Motivo», «Confirmar» deshabilitado con el motivo vacío o en vuelo («Confirmando…») y
  llama `api.confirmFileIdentity`; «Ir a los insumos» lleva a `/operaciones/{id}/insumos`; un error (p. ej. «No hay
  conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.») se muestra con `errorMessage` de `@/lib/format` en
  un párrafo junto a la diferencia o en el diálogo, y el botón vuelve a habilitarse; con `canEdit` falso no hay botones.
  · **Verifica:** no se prueba con vitest: el nicho no tiene entorno DOM y agregarlo es una dependencia nueva (§3 NO).
  Comandos: `pnpm --filter capausuario_nicho_juridico typecheck` sin errores; Grep de `TEXTOS_CRUCES\.`,
  `valorParaGuardar`, `confirmFileIdentity`, `errorMessage` y `disabled=` en
  `capausuario_nicho_juridico/components/review/cross-checks.tsx` → al menos una línea cada uno; Grep de `CrossChecks` en
  `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` → al menos una línea. Lo demás lo mira el
  revisor de UI en las capturas.
- **C20** · Dado los archivos nuevos o tocados de la pantalla · Cuando se busca color fijo o ancho fijo · Entonces Grep
  de `\b(bg|text|border)-(red|green|blue|yellow|gray|slate|zinc|neutral|amber|emerald|rose|white|black)(-\d+)?\b|w-\[\d{3,}px\]`
  en `capausuario_nicho_juridico/components/review/cross-checks.tsx` y en
  `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` → sin coincidencias (colores del tema, nada
  que desborde a 375 px; hoy la página da 0).
  · **Verifica:** el Grep indicado.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/**` y `capabase_core/src/api/**` (skill
  `reglas-proyecto` §Qué mira cada agente y `riesgo.reglas_proyecto` de `factory.config.json`): nunca auto-merge. Además,
  probable sobre `frenos.limite_lineas_riesgo` (400). Ningún archivo de despliegue, `package.json` ni lockfile.
- **Riesgo · datos:** escribe en la base solo dentro del registro de la operación (`crossChecks`, `identityValue`,
  `identityConfirmed`, un evento de `job.audit`). No borra nada propio (quitar archivo ya existía). Sin orquestador ni
  correo. Los registros viejos abren igual (C12): los campos nuevos son opcionales.
- **Riesgo · seguridad:** ruta nueva con rol `editor` exigido antes de buscar o escribir (RO-118, C9) y caso de
  aislamiento (C13). El motivo se recorta a 500 caracteres; el cuerpo es JSON chico como en `PATCH jobs/:id/fields`.
- **Riesgo · funcional:** el lector local busca por rótulo; un documento escaneado que solo lee la IA no aporta valores
  al cruce (sin falsos avisos, pero sin aviso). Lo declara S3.
- **S1** · «crédito» = `credito.monto` y «subsidio» = `subsidio.total` · fuente: etiquetas «Monto del mutuo» y «Subsidio
  total» del pack (`lib/pack.ts:72`, `:76`) y RF-64.
- **S2** · Los certificados se comparan solo en estado civil; RUT, nombre, montos, plazo, tasa y resolución se comparan
  entre ODE, hoja resumen y resolución · fuente: RF-64 «… y estado civil contra el certificado».
- **S3** · «Reglas fijas» = el lector local por rótulos (`findField`) aplicado a cada documento por separado, sin IA,
  aunque la IA esté configurada · fuente: RF-64 «reglas fijas» y ADR-009.
- **S4** · «Elegir» = guardar un valor de ese dato (el de un documento con «Usar este valor» o uno escrito a mano); queda
  quién y cuándo · fuente: RF-64 «exige que la persona elija» y ADR-010.
- **S5** · «Insumo de otra persona» = documento de un tipo declarado cuyo RUT de identidad no es ninguno de los RUT
  actuales de la operación (campos `rut` de su plantilla); si la operación no tiene ningún RUT, no se marca nada. Ese
  documento y el de otra persona de la operación no entran a los demás cruces · fuente: RF-64 y `issue.md:15-16`
  (supuesto más simple).
- **S6** · Quitar = el botón que ya existe en Insumos; la revisión enlaza ahí · fuente: `insumos/page.tsx:330`.
- **S7** · Los textos nuevos (C4, C6, C9, C18) no tienen literal en la Spec; siguen la skill `reglas-proyecto` §Mensajes
  (tuteo, sin exclamaciones, qué pasó y qué hacer) · fuente: `issue.md:16`.
- **S8** · El tipo de documento usado es el final de cada archivo tras la lectura (`job.files[].documentType`, incluida
  la clasificación de la IA) · fuente: `capabase.ts:1385`.

## 7. Preguntas abiertas
- P1 · ¿Los textos de S7 (aviso de diferencia, aviso de otra persona, «Escribe el motivo.» y los de la sección) quedan
  así? · **Bloquea:** no · **Se resuelve con:** revisión del responsable en el PR (Spec §1.13 no trae literales).
- P2 · ¿Comparar también los datos del segundo comprador (RF-59) cuando exista? · **Bloquea:** no · **Se resuelve con:**
  Spec RF-64 (hoy nombra solo al comprador; queda fuera).

## 8. Fuera de la Spec
- Nada: lo que el issue pide para RF-64 está en RF-64; las notas generales del issue (montos, 375 px, datos guardados)
  entran como restricciones citadas en §2.
