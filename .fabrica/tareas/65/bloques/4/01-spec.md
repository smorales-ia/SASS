# Spec · bloque 4/9 · validaciones cruzadas (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-64 · C1». -->

- **Bloque:** 4/9 · **RF:** RF-64 · **Base:** no

---

<!-- 01-spec-RF-64.md -->
# Spec · tarea 65 · bloque 4 · RF-64 Validaciones cruzadas

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, bloque 4 «validaciones cruzadas») · rehecha con las «Respuestas» de `issue.md` (DF-047)

## 1. Objetivo
Después de leer los insumos, el núcleo compara con reglas fijas (sin IA) los datos que se repiten en varios documentos,
también los del segundo comprador cuando existe, y detecta los insumos de otra persona. El editor del nicho jurídico ve
en la revisión cada diferencia con sus valores y documentos y elige uno; un insumo de otra persona bloquea la aprobación
hasta que lo quita o lo confirma con un motivo. Cuando las reglas fijas no pueden saber de qué comprador es un dato, no
avisan ni adivinan.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-64** (mapa `docs/brain/spec-mapa.md`, fila RF-64 → línea 194, sin ⚠).
- Spec §1.13 · **RN-11** (nada se aprueba sin una persona con rol para aprobar) · **RN-12** (solo muestras ficticias) ·
  **RF-59** (segundo comprador: campos `comprador2.*`, bloque 2 de esta tanda, `01-spec-RF-59.md` §3 SÍ y S3: sin
  `aliases`) · **RF-13** (cuenta suspendida: toda mutación de trabajos responde 402).
- **Respuestas** (`issue.md` §Respuestas, mandan sobre la versión anterior de esta spec):
  - RF-64 · P1: «sí, los textos quedan así» → los literales de C4, C6, C9 y C18 son definitivos.
  - RF-64 · P2: «sí. Se comparan también RUT, nombre y estado civil del segundo comprador cuando exista. Si las reglas
    fijas no pueden distinguir de qué comprador es el dato, no se avisa ni se adivina» → `people` del cruce, C15 y
    C21–C26.
- ADR-009 (plantilla fija: la IA solo lee; «reglas fijas» = lector local por rótulos) · ADR-010 (nada sin persona; nada
  se inventa) · ADR-045 (el núcleo y lo común sin términos del rubro) · ADR-002 (lo genérico al núcleo; el dominio al
  `lib/pack.ts` del nicho).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS`, caso de aislamiento, rol antes de buscar o escribir) ·
  RO-99 (`docs/brain/reglas/tests.md`) · RO-86 (no leer `idea_base/`).
- Pedido: `issue.md:16` (supuesto más simple escrito en la spec; montos con `sumDecimals`/`equalDecimals`; los datos
  guardados abren sin migración; componentes existentes y 375 px sin desborde; lo genérico en el núcleo). Sin adjuntos.
- Código medido (FA-48, 23-dic-2026). RF-64 **no existe** (no hay `capabase_core/src/engine/cross-check.ts`). Hoy:
  `extractFields` deja un valor por dato (`capabase_core/src/engine/capabase.ts:1409`) y conserva lo que corrigió una
  persona (`:1450`); `findField` (`capabase_core/src/ai/heuristic.ts:34`) junta una lectura por línea con su confianza
  (0,7 «Rótulo: valor», 0,6 sin separador) y solo baja la confianza si dos lecturas difieren (`:96`); `validate`
  (`capabase_core/src/engine/data.ts:86`) arma `job.issues` y se llama tras leer (`capabase.ts:1390`) y en
  `reviewFields` (`:1501`); `approve` rechaza con 409 `revision_incompleta` si hay un aviso `error` (`:1533`); cada
  mutación llama `exigirCuentaActiva` (p. ej. `removeFile`, `:1184`); `isFieldActive` (`values.ts:84`). La revisión ya
  lista avisos y deshabilita «Aprobar» con errores (`app/(app)/operaciones/[id]/revision/page.tsx`). La matriz de
  aislamiento descubre sola los `capabase_core/test/aislamiento/casos-*.ts` (`aislamiento.test.ts:165`);
  `capabase_core/test/solo-lectura.test.ts:212-217` arma la lista desde `RUTAS` y fija su largo.
- Specs hermanas: `01-spec-RF-59.md` (crea `comprador2.tiene`, `.nombre`, `.rut`, `.estadoCivil` con `showIf` sobre
  `comprador2.tiene`, sin alias); `01-spec-RF-63.md` §3 NO y `01-spec-RF-65.md` §3 NO dejan a este bloque las
  diferencias y el insumo de otra persona (están en el SÍ). `01-spec-INT-1.md` (versión anterior) dejaba aquí el 402 y la
  fila de `solo-lectura.test.ts`: entran en el SÍ (C27). Grep `→ #65` en las specs: nada más para RF-64.

## 3. Alcance
**SÍ**
- Núcleo, genérico: el pack puede declarar `crossCheck` (qué campos se comparan y en qué tipos de documento; qué campo
  identifica a la persona principal; y `people`: personas adicionales, cada una con su campo de identidad y qué dato de
  la principal corresponde a cuál de ella). Sin declaración nada cambia (nicho genérico y operaciones viejas).
- **Lectura por documento:** cada campo declarado que está en la plantilla de la operación se lee en **cada** documento
  de sus tipos por separado con el lector local (sin IA). Si en un documento las lecturas de mayor confianza de un campo
  dan dos o más valores distintos, ese documento **no aporta** ese campo (lectura ambigua: no se adivina); si el campo es
  el de identidad, el documento queda sin `identityValue`.
- **Dueño de cada documento** por su RUT de identidad (`identityValue`, comparado en forma limpia) frente a los valores
  actuales: igual al del campo de identidad principal → de la principal; igual al de una persona adicional **que existe**
  (su campo de identidad activo y con valor) → de esa persona; igual a otro RUT de la operación (campos `rut` activos con
  valor) → de otra persona de la operación (no se compara ni se avisa); distinto de todos, con al menos un RUT en la
  operación → **insumo de otra persona**; sin identidad → sin dueño.
- **Qué aporta cada documento:** el de la principal, todos sus campos; el de una persona adicional, sus lecturas de cada
  dato mapeado van al dato de esa persona (p. ej. «Estado civil» → `comprador2.estadoCivil`, si está activo en la
  plantilla) y las demás, a su propio campo; el sin dueño, todos sus campos, **salvo** los datos mapeados de `people`
  cuando existe alguna persona adicional (no se sabe de quién son); el de otra persona (de la operación o ajena), nada.
- **Igualdad sin falsos avisos:** montos, números y porcentajes con `equalDecimals`; RUT por su forma limpia; textos sin
  mayúsculas, tildes ni espacios repetidos; lo demás, igual exacto en forma canónica.
- Una diferencia (un campo con dos o más valores distintos entre los aportes) se guarda en `job.crossChecks` con el
  valor, el archivo y la cita de cada documento; sin elegir es un aviso `error` con código `cruce` que bloquea `approve`.
- La persona elige: guardar un valor de ese campo con `PATCH jobs/:id/fields` la deja resuelta (valor, quién, cuándo).
- Insumo de otra persona: aviso `error` con código `otra-persona` y el id del archivo; bloquea `approve` hasta quitarlo o
  confirmarlo con motivo: ruta nueva `POST jobs/:id/files/:archivo/confirm-identity` `{ reason }` (editor, cuenta
  activa: 402 si está suspendida), con evento en la bitácora; método del SDK `api.confirmFileIdentity`.
- Diferencias y avisos se recalculan con los valores actuales al leer, al guardar en la revisión (p. ej. al marcar que
  hay segundo comprador y escribir su RUT), al quitar un archivo y al confirmar; una elección o confirmación se conserva
  si sus valores o su archivo no cambiaron.
- Nicho jurídico: `pack.crossCheck` con los datos de RF-64 y `people` del segundo comprador (RUT, nombre y estado civil);
  en la revisión, una sección con las diferencias («Usar este valor») y otra con los insumos de otra persona («Ir a los
  insumos» y «Confirmar que corresponde» con motivo), con Regla D y a 375 px.
- La ruta nueva en `capabase_core/docs/CONTRATO-UI.md`, en la matriz de aislamiento y en `solo-lectura.test.ts`.

**NO**
- IA en las comparaciones, o cambiar cómo `extractFields` elige el valor principal de cada dato.
- Alias de lectura para `comprador2.*` (RF-59 S3: no se conocen los rótulos reales; RO-86). Sin ellos, del segundo
  comprador solo se comparan los documentos que su RUT identifica (§6, riesgo funcional).
- Comparar datos del cónyuge, fiador o mandatario: RF-64 nombra al comprador y la respuesta P2 suma solo al segundo
  comprador (sus RUT sí cuentan como «RUT de la operación» para no marcar sus documentos como ajenos).
- Página del documento, fragmento resaltado o nivel de confianza por dato (RF-65 · Spec §1.13, bloque 5 de esta tanda,
  `01-spec-RF-65.md` §3 SÍ).
- Tocar la pantalla de Insumos (`insumos/page.tsx`): ahí ya se quita un archivo; tipo corregible y faltantes son RF-63
  (Spec §1.13, bloque 3 de esta tanda, `01-spec-RF-63.md` §3 SÍ).
- Cambiar el cotejo del visto bueno (`compare`, `pack.compare`) ni las validaciones que ya existen (`suma-precio`,
  `desglose-subsidio`, `rut-distintos`, `rangos`, `inscripciones-cbr`).
- Dependencias nuevas (p. ej. `jsdom` o `@testing-library/*` en el nicho), migraciones de datos guardados, cambios en el
  nicho genérico o en `capa_estructura_sass/`.
- Refactor de `FieldRow`, `SourceViewer` u otra parte de la revisión que no sea montar la sección nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `CrossCheckConfig` (con `people`) y `Pack.crossCheck?`; `CrossCheck` y `Job.crossChecks?`; `StoredFile.identityValue?` e `identityConfirmed?`; `Issue.fileId?` |
| `capabase_core/src/engine/cross-check.ts` | crear | `crossCheck(config, fields, docs, values)` puro (lectura por documento, dueño, aportes, igualdad) y los avisos `cruce` / `otra-persona` |
| `capabase_core/src/engine/data.ts` | modificar | `validate` agrega los avisos de `cross-check.ts` |
| `capabase_core/src/engine/capabase.ts` | modificar | cruce tras leer; recalcular y resolver en `reviewFields`; recalcular en `removeFile`; `confirmFileIdentity` |
| `capabase_core/src/api/handler.ts` | modificar | `POST jobs/:id/files/:archivo/confirm-identity` |
| `capabase_core/src/api/rutas.ts` | modificar | fila `emp("POST", "jobs/:id/files/:archivo/confirm-identity")` |
| `capabase_core/src/client.ts` | modificar | `api.confirmFileIdentity(id, fileId, reason)` |
| `capabase_core/src/server.ts` | modificar | exportar `crossCheck` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de la ruta nueva y `crossChecks` en el paso 4 «Revisión» |
| `capabase_core/test/cruces.test.ts` | crear | C1 a C12, C14 y C21 a C25 |
| `capabase_core/test/aislamiento/casos-cruces.ts` | crear | caso `ajeno` de la ruta nueva (C13) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | fila de la ruta nueva en `peticiones` y largo fijo + 1 (C27) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `crossCheck` del nicho con `people` (C15) |
| `capausuario_nicho_juridico/lib/pack-cruces.test.ts` | crear | C15, C16 y C26 |
| `capausuario_nicho_juridico/lib/cruces.ts` | crear | lógica y textos de la sección de la revisión |
| `capausuario_nicho_juridico/lib/cruces.test.ts` | crear | C17 y C18 |
| `capausuario_nicho_juridico/components/review/cross-checks.tsx` | crear | sección «Diferencias entre documentos» e «Insumos de otra persona» |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | montar `cross-checks.tsx` sobre los grupos de datos |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Forma fijada para que el probador escriba las pruebas antes de construir (nombres en `types.ts`):
`CrossCheckConfig = { fields: Array<{ key: string; documentTypes: string[] }>; identityField?: string; people?: Array<{ identityField: string; fields: Record<string, string> }> }`
(`people[i].fields`: clave de un dato de la principal → clave del mismo dato de esa persona) ·
`CrossCheck = { field: string; values: Array<{ value: string; fileId: string; fileName: string; quote: string }>; chosen?: { value: string | null; by: string; at: string } }` ·
`crossCheck(config, fields: FieldDef[], docs: SourceDoc[], values: Record<string, FieldValue>) → { checks: CrossCheck[]; identities: Record<string, string> }`
(`identities`: id de archivo → RUT de identidad leído, solo de documentos de un tipo declarado y con lectura no
ambigua). «Valor mostrado» = `displayValue(campo, valor)` más `" " + unit` si el campo tiene `unit` y no es `percent`.
«Los `field` de `checks` son exactamente X» = como conjunto, sin importar el orden. Todos los datos son inventados (RN-12).

**Pack de prueba de los criterios del núcleo.** Tipos `orden`, `resumen`, `certificado`, `otro` (keywords iguales al
id). Campos (etiqueta igual al alias salvo que se diga): `cliente.nombre` (text, alias «Nombre»), `cliente.rut` (rut,
«RUT»), `fiador.rut` (rut, «RUT fiador»), `precio` (money, `unit` «UF», `decimals` 2, «Precio»), `tasa` (percent,
«Tasa»), `estadoCivil` (enum «Soltero(a)», «Casado(a)», «Estado civil»), `cliente2.tiene` (boolean, etiqueta «¿Hay
segundo cliente?», `defaultValue` «false», sin alias) y, sin alias y con `showIf: { key: "cliente2.tiene", equals: "true" }`,
`cliente2.nombre` (text, «Nombre del segundo cliente»), `cliente2.rut` (rut, «RUT del segundo cliente») y
`cliente2.estadoCivil` (enum como `estadoCivil`, «Estado civil del segundo cliente»). Plantilla de revisión
obligatoria con todos. `crossCheck` = `cliente.nombre`, `cliente.rut`, `precio`, `tasa` en `["orden","resumen"]`,
`estadoCivil` en `["orden","certificado"]`, `identityField: "cliente.rut"` y
`people: [{ identityField: "cliente2.rut", fields: { "cliente.rut": "cliente2.rut", "cliente.nombre": "cliente2.nombre", "estadoCivil": "cliente2.estadoCivil" } }]`.
Cada documento de texto lleva sus líneas en el orden escrito; los archivos se agregan en el orden escrito.

- **C1** · Dado `orden.txt` (tipo `orden`) con «Precio: 2.400,00 UF» y `resumen.txt` (tipo `resumen`) con «Precio:
  2.450,00 UF», y `values` vacío · Cuando se llama `crossCheck(config, fields, docs, {})` · Entonces `checks` es
  `[{ field: "precio", values: [{ value: "2400", fileId: <id de orden>, fileName: "orden.txt", quote: "Precio: 2.400,00 UF" }, { value: "2450", fileId: <id de resumen>, fileName: "resumen.txt", quote: "Precio: 2.450,00 UF" }] }]`
  (un elemento por documento con valor, en el orden de `docs`).
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C1 · dos documentos con distinto precio dan una diferencia»
- **C2** · Dado `orden.txt` con «Precio: 2.400 UF», «Nombre: MARÍA PÉREZ SOTO», «RUT: 12.345.678-5», «Tasa: 4,5%» y
  `resumen.txt` con «Precio: 2.400,00 UF», «Nombre: María  Pérez Soto», «RUT: 12345678-5», «Tasa: 4,50%» · Cuando se
  llama `crossCheck` con `values` vacío · Entonces `checks` es `[]` (mismo valor en otra forma no es diferencia; montos
  con `equalDecimals`).
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C2 · el mismo valor escrito distinto no es diferencia»
- **C3** · Dado `orden.txt` con «Precio: 2.400,00 UF», `otro.txt` (tipo `otro`, fuera de la declaración) con «Precio:
  9.999,00 UF» y `resumen.txt` sin la línea «Precio» · Cuando se llama `crossCheck` · Entonces `checks` es `[]`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C3 · documentos fuera de la declaración o sin el dato no se comparan»
- **C4** · Dado una operación de la plantilla de prueba con `orden.txt` y `resumen.txt` de C1, sin IA (`LocalGateway`)
  · Cuando `app.process` termina en `pendiente_revision` · Entonces `job.crossChecks` tiene una sola entrada,
  `field: "precio"`, con los dos valores y sin `chosen`; `job.issues` contiene
  `{ level: "error", field: "precio", code: "cruce", message: "Precio: los documentos no coinciden (2.400,00 UF en orden.txt; 2.450,00 UF en resumen.txt). Elige el valor que corresponde." }`
  (si dos documentos comparten un valor, sus nombres van juntos separados por «, »); y `app.approve` rechaza con
  `HttpError` 409 cuyo mensaje contiene «Precio: los documentos no coinciden».
  · **Respuesta:** issue.md §Respuestas RF-64 · P1
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C4 · tras leer, la diferencia queda guardada y bloquea aprobar»
- **C5** · Dado la operación de C4 y la sesión de un editor con correo `ana@example.com` · Cuando llama
  `app.reviewFields(s, id, { precio: { value: "2450" } })` · Entonces `job.fields.precio` queda con `value` «2450» y
  `origin` «user»; `job.crossChecks[0].chosen` es `{ value: "2450", by: "ana@example.com", at: <ISO> }`; ningún aviso de
  `job.issues` tiene `code` «cruce». Lo mismo con el valor que ya tenía el dato (`{ precio: { value: "2400" } }` en otra
  operación igual): `chosen.value` «2400» y sin aviso `cruce`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C5 · guardar un valor resuelve la diferencia»
- **C6** · Dado una operación con `orden.txt` («RUT: 12.345.678-5», «Estado civil: Soltero(a)») y `certificado.txt`
  («RUT: 11.111.111-1», «Estado civil: Casado(a)»), y `job.fields["cliente.rut"].value` «12.345.678-5» tras leer ·
  Cuando `app.process` termina · Entonces `certificado.txt` tiene `identityValue` «11.111.111-1»; `job.issues` contiene
  `{ level: "error", code: "otra-persona", fileId: <id de certificado>, message: "certificado.txt parece ser de otra persona (RUT 11.111.111-1). Quítalo de los insumos o confirma que corresponde y escribe el motivo." }`;
  `job.crossChecks` no tiene entrada `estadoCivil` (el certificado ajeno no se compara); y `app.approve` rechaza con 409.
  · **Respuesta:** issue.md §Respuestas RF-64 · P1
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C6 · un insumo con otro RUT bloquea la aprobación»
- **C7** · Dado `orden.txt` («RUT: 12.345.678-5», «Estado civil: Soltero(a)», «RUT fiador: 22.222.222-2») y
  `certificado.txt` («RUT: 22.222.222-2», «Estado civil: Casado(a)») · Cuando `app.process` termina · Entonces ningún
  aviso tiene `code` «otra-persona» (22.222.222-2 es un RUT de la operación) y `job.crossChecks` no tiene entrada
  `estadoCivil` (el documento de otra persona de la operación no se compara).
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
  · **Respuesta:** issue.md §Respuestas RF-64 · P1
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
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` → todas las pruebas en verde.
- **C14** · Dado `fetch` simulado · Cuando se llama `api.confirmFileIdentity("job_1", "fil_1", "Motivo de prueba")` ·
  Entonces `fetch` recibe `/api/jobs/job_1/files/fil_1/confirm-identity` con método `POST` y cuerpo
  `{"reason":"Motivo de prueba"}`.
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C14 · el SDK llama la ruta de confirmar»
- **C15** · Dado el pack del nicho jurídico · Cuando se lee `pack.crossCheck` · Entonces es
  `{ fields: [ { key: "comprador.rut", documentTypes: D }, { key: "comprador.nombre", documentTypes: D }, { key: "precio", documentTypes: D }, { key: "credito.monto", documentTypes: D }, { key: "ahorro", documentTypes: D }, { key: "subsidio.total", documentTypes: D }, { key: "credito.plazo", documentTypes: D }, { key: "credito.tasa", documentTypes: D }, { key: "resolucion.numero", documentTypes: D }, { key: "resolucion.fecha", documentTypes: D }, { key: "comprador.estadoCivil", documentTypes: ["ode", "hoja-resumen", "certificado"] } ], identityField: "comprador.rut", people: [ { identityField: "comprador2.rut", fields: { "comprador.rut": "comprador2.rut", "comprador.nombre": "comprador2.nombre", "comprador.estadoCivil": "comprador2.estadoCivil" } } ] }`
  con `D = ["ode", "hoja-resumen", "resolucion-subsidio"]`; y `comprador2.rut`, `comprador2.nombre` y
  `comprador2.estadoCivil` existen en `pack.fields`.
  · **Respuesta:** issue.md §Respuestas RF-64 · P2
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-cruces.test.ts` › «C15 · el nicho declara los datos de RF-64 y del segundo comprador»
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
  · **Respuesta:** issue.md §Respuestas RF-64 · P1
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
  que desborde a 375 px; hoy la página da 0, medido el 23-dic-2026).
  · **Verifica:** el Grep indicado.
- **C21** · Dado `values` `{ "cliente.rut": "12.345.678-5", "cliente2.tiene": "true", "cliente2.rut": "33.333.333-3" }`,
  `orden.txt` («RUT: 12.345.678-5», «Estado civil: Soltero(a)»), `certificado-a.txt` (tipo `certificado`, «RUT:
  33.333.333-3», «Estado civil: Casado(a)») y `certificado-b.txt` (tipo `certificado`, «RUT: 33.333.333-3», «Estado
  civil: Soltero(a)») · Cuando se llama `crossCheck` · Entonces `identities` da «33.333.333-3» para los dos certificados;
  `checks` es exactamente una entrada `{ field: "cliente2.estadoCivil", values: [{ value: "Casado(a)", fileName: "certificado-a.txt", … }, { value: "Soltero(a)", fileName: "certificado-b.txt", … }] }`
  (los certificados del segundo cliente no se mezclan con el estado civil de `orden.txt` ni dan entrada `estadoCivil`).
  · **Respuesta:** issue.md §Respuestas RF-64 · P2
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C21 · los documentos del segundo cliente cruzan sus propios datos»
- **C22** · Dado los documentos de C21 y `values` con `"cliente2.tiene": "false"` (y `cliente2.rut` «33.333.333-3»
  guardado de antes) · Cuando se llama `crossCheck` · Entonces `checks` es `[]` (sin segundo cliente, sus datos no se
  comparan y esos certificados son de otra persona).
  · **Respuesta:** issue.md §Respuestas RF-64 · P2 («cuando exista»)
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C22 · sin segundo cliente no se cruzan sus datos»
- **C23** · Dado `orden.txt` («Nombre: Ana Prueba Uno», «RUT: 12.345.678-5», «Precio: 2.400,00 UF») y `resumen.txt` sin
  RUT («Nombre: Berta Prueba Dos», «Precio: 2.450,00 UF») · Cuando se llama `crossCheck` (a) con `values`
  `{ "cliente.rut": "12.345.678-5", "cliente2.tiene": "false" }` y (b) con `{ "cliente.rut": "12.345.678-5", "cliente2.tiene": "true", "cliente2.rut": "33.333.333-3" }`
  · Entonces los `field` de `checks` son exactamente (a) `cliente.nombre` y `precio`; (b) `precio` (con segundo cliente,
  el nombre de un documento sin RUT no se sabe de quién es: no se compara).
  · **Respuesta:** issue.md §Respuestas RF-64 · P2 («no se avisa ni se adivina»)
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C23 · con segundo cliente, un documento sin RUT no aporta datos de persona»
- **C24** · Dado `values` `{ "cliente.rut": "12.345.678-5", "cliente2.tiene": "true", "cliente2.rut": "33.333.333-3" }`,
  `orden.txt` con «Nombre: Ana Prueba Uno», «RUT: 12.345.678-5», «Nombre: Berta Prueba Dos», «RUT: 33.333.333-3»,
  «Precio: 2.400,00 UF» y `resumen.txt` con «RUT: 12.345.678-5», «Nombre: Berta Prueba Dos», «Precio: 2.450,00 UF» ·
  Cuando se llama `crossCheck` · Entonces `identities` no tiene clave para `orden.txt` y da «12.345.678-5» para
  `resumen.txt`; y los `field` de `checks` son exactamente `precio` (`orden.txt` trae dos nombres y dos RUT con el mismo
  rótulo: no aporta ninguno y no tiene dueño, así no se marca como de otra persona).
  · **Respuesta:** issue.md §Respuestas RF-64 · P2 («no se avisa ni se adivina»)
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C24 · un dato que se lee dos veces distinto en un documento no se usa»
- **C25** · Dado una operación de la plantilla de prueba con `orden.txt`, `certificado-a.txt` y `certificado-b.txt` de
  C21, procesada sin IA (queda `cliente2.tiene` «false») y un editor `ana@example.com` · Cuando llama
  `app.reviewFields(s, id, { "cliente2.tiene": { value: "true" }, "cliente2.rut": { value: "33.333.333-3" } })` ·
  Entonces ningún aviso tiene `code` «otra-persona» (antes de la llamada había dos, uno por certificado);
  `job.crossChecks` tiene la entrada `cliente2.estadoCivil` sin `chosen`; `job.issues` contiene
  `{ level: "error", field: "cliente2.estadoCivil", code: "cruce", message: "Estado civil del segundo cliente: los documentos no coinciden (Casado(a) en certificado-a.txt; Soltero(a) en certificado-b.txt). Elige el valor que corresponde." }`;
  `app.approve` rechaza con 409; y después `app.reviewFields(s, id, { "cliente2.estadoCivil": { value: "Casado(a)" } })`
  deja `chosen.value` «Casado(a)» y ningún aviso `cruce`.
  · **Respuesta:** issue.md §Respuestas RF-64 · P1 y P2
  · **Verifica:** `capabase_core/test/cruces.test.ts` › «C25 · al agregar el segundo cliente en la revisión se cruzan sus datos»
- **C26** · Dado `values` `{ "comprador.rut": "12.345.678-5", "comprador2.tiene": "true", "comprador2.rut": "33.333.333-3" }`
  y (a) una ODE (tipo `ode`, «RUT: 12.345.678-5», «Estado Civil: Soltero(a)») y dos certificados (tipo `certificado`)
  con «RUT: 33.333.333-3» y «Estado Civil: Casado(a)» uno y «Estado Civil: Soltero(a)» el otro; (b) la misma ODE y el
  certificado sin RUT de C16 · Cuando se llama `crossCheck(pack.crossCheck!, pack.fields, docs, values)` · Entonces los
  `field` de `checks` son exactamente (a) `comprador2.estadoCivil`; (b) ninguno (`[]`).
  · **Respuesta:** issue.md §Respuestas RF-64 · P2
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-cruces.test.ts` › «C26 · el segundo comprador se cruza solo cuando su RUT lo identifica»
- **C27** · Dado `capabase_core/test/solo-lectura.test.ts` con la fila `"POST jobs/:id/files/:archivo/confirm-identity"`
  en `peticiones` (ruta `jobs/${jobId}/files/${fileId}/confirm-identity`, cuerpo `{ reason: "Motivo de prueba" }`) y su
  `toHaveLength` subido en 1 respecto del que trae la rama al empezar el bloque · Cuando corre
  `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts` · Entonces todas las pruebas pasan (con la
  cuenta suspendida la ruta nueva responde 402 `cuenta_suspendida` y no escribe nada, RF-13).
  · **Verifica:** el comando indicado; y `git diff origin/dev...HEAD -- capabase_core/test/solo-lectura.test.ts ':(exclude).fabrica'`
  solo agrega la fila y cambia el número de `toHaveLength`.

Camino de error: C4, C6 y C25 (409 al aprobar), C9 (400, 403, 404), C13 (404 de otra empresa), C19 (mensaje canónico
del SDK), C27 (402). Regla D: C19.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/**` y `capabase_core/src/api/**` (skill
  `reglas-proyecto` §Qué mira cada agente y `riesgo.reglas_proyecto` de `factory.config.json`): nunca auto-merge. Además,
  probable sobre `frenos.limite_lineas_riesgo`. Ningún archivo de despliegue, `package.json` ni lockfile.
- **Riesgo · datos:** escribe solo dentro del registro de la operación (`crossChecks`, `identityValue`,
  `identityConfirmed`, un evento de `job.audit`). No borra nada propio (quitar archivo ya existía). Sin orquestador ni
  correo. Los registros viejos abren igual (C12): los campos nuevos son opcionales.
- **Riesgo · seguridad:** ruta nueva con cuenta activa y rol `editor` antes de buscar o escribir (RO-118, C9, C27) y
  caso de aislamiento (C13). El motivo se recorta a 500 caracteres.
- **Riesgo · funcional:** el lector local busca por rótulo; un documento escaneado que solo lee la IA no aporta al cruce.
  `comprador2.*` no tiene alias (RF-59 S3), así que del segundo comprador solo se cruzan los documentos que su RUT
  identifica (en la práctica, sus certificados); una ODE con los dos compradores bajo el mismo rótulo no aporta datos de
  persona (C24). Sin avisos falsos, pero con menos avisos, como pide la respuesta P2.
- **Riesgo · recálculo en la revisión:** marcar el segundo comprador en la revisión cambia los dueños (C25); el
  constructor decide si guarda las lecturas por documento al leer o vuelve a leer los archivos al guardar. Ninguna de
  las dos llama a la IA (S3).
- **Dependencia:** C15 y C26 necesitan los campos `comprador2.*` del bloque 2 (`01-spec-RF-59.md` C1–C2). Si ese bloque
  queda parcial, esos dos quedan en rojo y se informan como de RF-59.
- **S1** · «crédito» = `credito.monto` y «subsidio» = `subsidio.total` · fuente: etiquetas «Monto del mutuo» y
  «Subsidio total» del pack (`lib/pack.ts:72`, `:76`) y RF-64.
- **S2** · Los certificados se comparan solo en estado civil; RUT, nombre, montos, plazo, tasa y resolución se comparan
  entre ODE, hoja resumen y resolución · fuente: RF-64 «… y estado civil contra el certificado».
- **S3** · «Reglas fijas» = el lector local por rótulos (`findField`) aplicado a cada documento por separado, sin IA,
  aunque la IA esté configurada · fuente: RF-64 «reglas fijas» y ADR-009.
- **S4** · «Elegir» = guardar un valor de ese dato (el de un documento con «Usar este valor» o uno escrito a mano); queda
  quién y cuándo · fuente: RF-64 «exige que la persona elija» y ADR-010.
- **S5** · «Insumo de otra persona» = documento de un tipo declarado cuyo RUT de identidad no es ninguno de los RUT de
  la operación (campos `rut` de su plantilla, activos y con valor); si la operación no tiene ningún RUT, o el documento
  no tiene identidad (no la trae o es ambigua), no se marca. Ese documento y el de otra persona de la operación no entran
  a los cruces · fuente: RF-64, `issue.md:16` (supuesto más simple) e `issue.md` §Respuestas RF-64 · P2.
- **S6** · Quitar = el botón que ya existe en Insumos; la revisión enlaza ahí · fuente: `insumos/page.tsx`.
- **S7** · «De qué comprador es el dato» se distingue solo por el RUT de identidad de cada documento; «lectura ambigua» =
  las lecturas de mayor confianza del lector local en ese documento dan valores distintos (C24); un documento sin dueño
  no aporta datos de persona si existe el segundo comprador (C23) · fuente: `issue.md` §Respuestas RF-64 · P2 y
  `heuristic.ts:34-98`.
- **S8** · El tipo de documento usado es el final de cada archivo tras la lectura (`job.files[].documentType`, incluida
  la clasificación de la IA) · fuente: `capabase.ts:1385`.
- **S9** · La fila de `solo-lectura.test.ts` entra en este bloque porque la prueba arma su lista desde `RUTAS` y quedaría
  en rojo al agregar la ruta (`solo-lectura.test.ts:212-217`); el número exacto depende de los bloques 1 y 3 que
  construyen antes (por eso C27 dice «+ 1») · fuente: Spec RF-13 y `01-spec-INT-1.md` (versión anterior, S5).
- **Comandos sin correr:** este redactor no tiene consola en esta pasada; los comandos de C13 y C27 siguen la forma de
  los de las specs hermanas y el probador los corre antes de construir. El Grep de C20 sí se midió (0 en `page.tsx`).

## 7. Preguntas abiertas
- Ninguna. P1 y P2 de la versión anterior quedaron respondidas en `issue.md` §Respuestas y aplicadas (C4, C6, C9, C18;
  C15, C21–C26).

## 8. Fuera de la Spec
- Nada: lo que el issue pide para RF-64 está en RF-64 y en sus respuestas; las notas generales del issue (montos,
  375 px, datos guardados) entran como restricciones citadas en §2.
