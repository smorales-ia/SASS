# Spec · tarea 65 · INT-1 · Integración de la tanda «cierre 3 · escritura con matrices por mutuaria» (bloque 9)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, `· solo INT-1`, bloque 9 de 9)

## 1. Objetivo
Probar juntos, sobre un mismo motor y con el pack jurídico real, los caminos que los bloques 1 a 8 construyen por
separado: una operación creada desde la ODE con proyecto y unidad del mantenedor, leída con origen y nivel por dato,
cruzada entre documentos, revisada con segundo comprador y tipo de cédula, generada desde la matriz vigente de su
mutuaria en una carpeta propia, encontrada en la lista y archivada; y el cobro que pasa de «no se puede reanudar» a
«vuelve a contratar». Une además lo poco que ningún bloque une (§3 SÍ, filas condicionales de §4). No agrega
comportamiento propio. Lo notan los abogados (editor y admin) del nicho jurídico y el admin que paga.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, leídas completas el 23-dic-2026): `01-spec-RF-58.md` y
  `01-spec-RF-61.md` (bloque 1), `01-spec-RF-59.md` y `01-spec-RF-60.md` (bloque 2), `01-spec-RF-63.md` (3),
  `01-spec-RF-64.md` (4), `01-spec-RF-65.md` (5), `01-spec-RF-62.md` (6), `01-spec-RF-66.md` (7), `01-spec-RF-21.md` y
  `01-spec-RF-23.md` (8). Cada criterio de abajo cita los que une («RF-xx · Cn»).
- **Spec §1.13** (por el mapa: línea 178, 20 líneas; el ⚠ de RF-58 «retirada» es un falso positivo, ver
  `01-spec-RF-58.md` §2): RN-10, RN-11, RN-12 y RF-58 a RF-66. **Spec §1.6** (línea 73): RF-21 y RF-23. **Spec §1.4**
  RF-13 (línea 62): «toda mutación de trabajos, mantenedores, plantillas y equipo … responde 402» (C5).
- **Pedido:** `issue.md:16` (Notas: supuesto más simple escrito en la spec; solo `muestras/` y datos ficticios; lo
  genérico en el núcleo; el nicho genérico sigue igual; los datos guardados abren sin migración; 375 px) y `issue.md:17`
  (cobro (a)–(d)). Sin adjuntos ni «Respuestas» (la sección está vacía).
- **Lo que las hermanas dejan a esta** (Grep `INT-1` en `01-spec-RF-*.md`, 23-dic-2026):
  - `01-spec-RF-59.md` §6: «las `comprador2.*` aparecerán [como faltantes] para una matriz sin segundo comprador; INT-1
    decide cómo calzan» → S4 y C11 (INT-1 no decide: mide la regla que ya fija RF-58 S4; P1).
  - `01-spec-RF-60.md` §6 «Para el bloque 1 (RF-58) y la integración (INT-1)»: la validación de etiquetas acepta las
    derivadas `*.cedulaTexto` y las `<campo rut>_palabras` → C11.
  - `01-spec-RF-23.md` §6: los puntos (a) y (c) de `issue.md:17` son de RF-21; comprobado: están en el SÍ de
    `01-spec-RF-21.md` (§3, C1–C5), y (b) y (d) en el de `01-spec-RF-23.md` (§3, C1–C7). Nada queda sin dueño.
  - Grep `→ #65` en `.fabrica/tareas/`: solo el reparto entre RF-21 y RF-23 de arriba.
- **Código medido (FA-48), 23-dic-2026.** Ningún bloque construido (fase de specs):
  - `capabase_core/test/solo-lectura.test.ts:212-217` arma la lista desde `RUTAS` (mutaciones con sesión de `jobs`,
    `catalogs`, `templates` y `team`), exige que cada una tenga su fila en `peticiones` y fija `toHaveLength(24)`.
    Suman filas RF-58 (2), RF-63 (1) y RF-66 (1) en su §4; **RF-64 agrega `POST jobs/:id/files/:archivo/confirm-identity`
    y no trae `solo-lectura.test.ts` en su §4 ni pide el 402** (S5). La cuenta final es 24 + 2 + 1 + 1 + 1 = 29.
  - `capabase_core/src/engine/capabase.ts:809-1334`: cada mutación llama `exigirCuentaActiva` en su método; acciones de
    la bitácora del trabajo: «creado» (`:1086`), «archivos agregados» (`:1180`), «proceso iniciado» (`:1346`), «datos
    leídos» (`:1399`), «revisión» (`:1496`), «aprobado» (`:1541`), «generado» (`:1606`).
  - `capausuario_nicho_juridico/scripts/construir-plantilla.mjs:30,40,41,53,86`: la escritura de ejemplo usa
    `{vendedor.nombre}`, `{inmueble.unidad}`, `{inmueble.direccion}`, `{inmueble.rol}` y, para el comprador,
    «cédula nacional de identidad número {comprador.rut}» (RF-60 la cambia por `{comprador.cedulaTexto}`).
  - `capausuario_nicho_juridico/scripts/generar-muestras.mjs:26-28`: todas las muestras salen de un solo `MUESTRA`
    (comprador «CAMILA ANDREA ROJAS MUÑOZ», RUT 15.678.234-3; el vendedor tiene un RUT distinto de 76.111.111-6): son
    coherentes entre sí.
  - `capausuario_nicho_juridico/middleware.ts:24-26`: todo lo que no es público pide sesión.
  - El nicho no tiene entorno DOM (`package.json` sin `jsdom`); sí `docx`, `exceljs` y `pdfkit`. Arneses de referencia:
    `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` y `capausuario_nicho_juridico/cierre2-integracion.test.ts`.
- **Skills:** `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`; mensajes canónicos; `src/engine/**` y
  `src/api/**` riesgo alto) · `stack-app` (375 px, primitivas y tema) · `plataforma-datos` y `plataforma-automatizacion`
  vacías: el rastro de cada paso es `job.audit` (S2).
- ADR-002 · ADR-009 · ADR-010 · ADR-045 · RO-86 · RO-99 · RO-118.

## 3. Alcance
**SÍ**
- Tres archivos de prueba de integración: uno nuevo del núcleo (pack de prueba sin términos de un rubro), un `describe`
  nuevo en la prueba de Mercado Pago que ya usa el bloque 8, y uno nuevo del nicho jurídico con su pack real.
- **Estados:** C1–C3, C6, C7, C9, C10, C12, C13. **Permisos:** C4, C5, C16. **Navegación:** C15. **Documentos:** C8, C11,
  C14. **Coherencia de la tanda:** C17–C19.
- **Unir la solo lectura con RF-64** (S5): la ruta de confirmar un insumo de otra persona responde 402 con la cuenta
  suspendida y tiene su fila en `solo-lectura.test.ts` (filas condicionales de §4).
- **Unir RF-59 con RF-60 en la escritura de ejemplo** (S3): la comparecencia del segundo comprador escribe su texto de
  cédula (`comprador2.cedulaTexto`), como la del primero (filas condicionales de §4).
- **Unir RF-58 con RF-59 y RF-60** (S4): las etiquetas que arman `prepare` y el núcleo (`*.cedulaTexto`,
  `<campo rut>_palabras`, las de `comprador2.*`) no salen como «sobran» al subir una matriz (fila condicional de §4).

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su archivo. Un criterio de aquí que
  falla por un bloque se informa como de ese bloque (S6), salvo lo del SÍ de arriba.
- Rutas, textos, colecciones o dependencias nuevas; cambios de `package.json`, lockfile, `middleware.ts` o `next.config.ts`.
- Decidir si una etiqueta derivada cubre su campo de origen en «faltan» (P1): queda la regla de RF-58 S4.
- Comparar los datos del segundo comprador entre documentos (→ #65 RF-64 · Spec §1.13; `01-spec-RF-64.md` §3 NO y P2).
- Permitir contratar con la cuenta `activa` o `pago_pendiente` cuando la pasarela ya canceló la suscripción
  (→ #65 RF-23 · Spec §1.6; `01-spec-RF-23.md` §3 NO y P1).
- Pruebas de pantalla con DOM en el nicho (sin `jsdom`; agregarlo es una dependencia nueva): las pantallas se miden por
  su fuente (C15) y su lógica ya está en los `lib/*.test.ts` de cada bloque.
- Matrices reales del cliente (RN-12; plan `capa_estructura_sass/06-plan-cierre-tandas.md` §5 C).
- El nicho genérico, editar las specs de los bloques o la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-escritura.test.ts` | crear | C1–C5 |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | `describe` «#65 INT-1» con C6 (usa los ayudantes de las líneas 211-276) |
| `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` | crear | C7–C16 |
| `capabase_core/test/solo-lectura.test.ts` | modificar | si los bloques no la dejaron: fila `POST jobs/:id/files/:archivo/confirm-identity` en `peticiones` y la cuenta en 29 (C5) |
| `capabase_core/src/engine/capabase.ts` | modificar | solo si `confirmFileIdentity` no exige la cuenta activa: `exigirCuentaActiva` antes de escribir (RF-13, C5) |
| `capabase_core/src/plantillas/matrices.ts` | modificar | solo si una etiqueta de C11 sale como «sobran» (RF-58 S4 con RF-60 §6) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | solo si `prepareEscritura` no arma `comprador2.cedulaTexto` (C8, S3) |
| `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` | modificar | solo si la comparecencia del segundo comprador no usa `{comprador2.cedulaTexto} número {comprador2.rut}` (C8, S3) |
| `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` | modificar | regenerada con `pnpm --filter capausuario_nicho_juridico plantilla` si cambia el script |

C17–C19 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (la plantilla del nicho no es copia de producción).

**Datos del núcleo (C1–C5)**, todos inventados (RO-86): `Capabase` con `MemoryStore`, `LocalStorage` en una carpeta
temporal y `LocalGateway`. Pack de prueba sin términos de un rubro = el de `01-spec-RF-64.md` §5 (tipos `orden`,
`resumen`, `certificado` y `otro`, con keywords iguales al id y nombres «Orden de prueba», «Resumen de prueba»,
«Certificado de prueba» y «Otro de prueba»; campos `cliente.nombre`, `cliente.rut`, `fiador.rut`, `precio`, `tasa` y
`estadoCivil`; su `crossCheck` con `identityField: "cliente.rut"`) más los mantenedores `emisores` (título `nombre`;
campos `nombre` y `rut`) con «Emisor Uno» (`rut` 76.543.210-3) y `lugares` (título `nombre`) con «Lugar Uno», y una
plantilla fija `doc` (`review: "required"`, esos seis campos, `requires` de los dos mantenedores con rótulos «Emisor» y
«Lugar», `matrixBy: { catalog: "emisores", optionalCatalog: "lugares" }`, `intake: { titleField: "cliente.nombre",
groupField: "cliente.rut" }` y `renderBlocks` simple). Empresa A «Empresa Prueba» con `admin@prueba.test`,
`editor@prueba.test` y `lector@prueba.test`; empresa B «Otra Prueba» con `admin-b@prueba.test` y `editor-b@prueba.test`.
Todo trabajo se crea con «Emisor Uno» y «Lugar Uno». Las rutas se llaman por `createHandlers(app)` con la cookie de la
sesión y `Origin`. «Sin cookie» responde 401 `{ "error": "Tu sesión terminó. Vuelve a entrar." }`.

*Núcleo*
- **C1** · Dado un trabajo de A con `orden.txt` = «Orden\nPrecio: 2.400,00 UF» y `notas.txt` = «Precio: 2.450,00 UF»,
  agregados por el editor y procesados hasta `pendiente_revision` · Cuando el editor pide
  `PATCH jobs/:id/files/<id de notas.txt>` con `{ "documentType": "resumen" }` y vuelve a procesar
  (`POST jobs/:id/process`) hasta `pendiente_revision` · Entonces:
  - antes del `PATCH`, `job.crossChecks` es `[]` y ningún aviso tiene `code` «cruce»;
  - después, `notas.txt` tiene `documentType: "resumen"` y `documentTypeManual: true`; `job.crossChecks` tiene una sola
    entrada, `field: "precio"`, con los valores «2400» de `orden.txt` y «2450» de `notas.txt`; `job.issues` trae un aviso
    `level: "error"`, `code: "cruce"`, `field: "precio"`;
  - `job.audit` trae «tipo de archivo corregido» con `detail` «notas.txt: Resumen de prueba» y, después, «proceso iniciado».

  · **Integración:** estados — une RF-63 · C5 y C7 con RF-64 · C1, C4 y S8 (el tipo corregido a mano es el que cruza)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C1 · el tipo corregido a mano entra al cruce de documentos»
- **C2** · Dado (a) un trabajo de A con los dos archivos de `01-spec-RF-64.md` C2 (`orden.txt` con «Precio: 2.400 UF»,
  «Nombre: MARÍA PÉREZ SOTO», «RUT: 12.345.678-5», «Tasa: 4,5%»; `resumen.txt` con «Precio: 2.400,00 UF», «Nombre:
  María  Pérez Soto», «RUT: 12345678-5», «Tasa: 4,50%») y (b) otro igual con «Precio: 2.450,00 UF» en `resumen.txt` ·
  Cuando cada uno se procesa hasta `pendiente_revision` y, en (b), el editor pide `PATCH jobs/:id/fields` con
  `{ "changes": { "precio": { "value": "2450" } } }` · Entonces:
  - en (a) `job.crossChecks` es `[]` y `precio`, `cliente.nombre`, `cliente.rut` y `tasa` tienen `level: "alto"`;
  - en (b), antes de elegir, `job.crossChecks` tiene solo la entrada `precio`, `job.fields.precio.level` es «medio»,
    `job.fields["cliente.rut"].level` es «alto» y hay un aviso `code: "cruce"`;
  - en (b), después de elegir, `job.fields.precio` tiene `value` «2450» y `origin: "user"`, la entrada `precio` de
    `crossChecks` tiene `chosen.value` «2450» y `chosen.by` «editor@prueba.test», y ningún aviso tiene `code` «cruce».

  · **Integración:** estados — une RF-64 · C2, C4 y C5 con RF-65 · C2, C4, C5 y S4 (lo que el cruce da por igual, el
  nivel lo da por acuerdo, y al revés)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C2 · cruce y nivel usan la misma igualdad»
- **C3** · Dado un trabajo de A sin archivos e `informe.pdf` de 3 páginas hecho con `pdfkit`: la página 1 con «Nombre: Ana
  Prueba» y la página 3 con «Precio: 2.400,00 UF», cada una seguida tres veces de la línea «Texto de relleno inventado
  para esta prueba.», y la página 2 sin texto · Cuando el editor lo sube por `POST jobs/:id/files` y se procesa hasta
  `pendiente_revision` · Entonces la subida responde 200 con `rejected` vacío; el archivo queda con `readStatus: "leido"`
  y `unreadablePages: [2]`; `job.fields.precio` tiene `value` «2400», `sourceName` «informe.pdf», `page` 3 y `level`
  «alto»; y `job.fields["cliente.nombre"]` tiene `page` 1
  · **Integración:** estados — une RF-63 · C1 y C8 con RF-65 · C1, C4 y S5 (los dos cambian la lectura de PDF: RF-63 en
  `readers/index.ts`, RF-65 con sus marcas `[Página N]`)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C3 · la página sin leer y la página del dato salen del mismo PDF»
- **C4** · Dado en A una matriz `borrador` M1 de `doc` para «Emisor Uno» subida por su admin, y un trabajo J en
  `pendiente_revision` con los dos archivos de `01-spec-RF-64.md` C6 (`orden.txt` con «RUT: 12.345.678-5» y
  `certificado.txt` con «RUT: 11.111.111-1»: el certificado queda como insumo de otra persona) · Cuando se hacen estas
  llamadas, primero las que deben rechazarse y después las permitidas · Entonces:

  | Llamada | lector A | editor A | admin o editor de B | sin cookie | permitida |
  |---|---|---|---|---|---|
  | `GET templates/doc/matrices` | 200 con M1 | 200 con M1 | admin B: 200 sin M1 | 401 | — |
  | `POST templates/doc/matrices` (Word válido, `emisores` = «Emisor Uno») | 403 | 403 | — | 401 | — |
  | `PATCH templates/doc/matrices/<M1>` `{ "status": "vigente" }` | 403 | 403 | admin B: 404 | 401 | admin A: 2xx |
  | `PATCH jobs/<J>/files/<orden.txt>` `{ "documentType": "orden" }` | 403 | — | editor B: 404 | 401 | editor A: 200 |
  | `POST jobs/<J>/files/<certificado.txt>/confirm-identity` `{ "reason": "Motivo de prueba" }` | 403 | — | editor B: 404 | 401 | editor A: 2xx |
  | `PATCH jobs/<J>` `{ "archived": true }` | 403 | — | editor B: 404 | 401 | editor A: 200 |
  | `POST templates/doc/intake` (`file` = `orden.txt`) | 403 | — | — | 401 | editor A: 200 |

  - todo 403 trae `{ "error": "Tu rol no permite esta acción" }`;
  - después de las rechazadas y antes de las permitidas: M1 sigue `borrador`, `GET templates/doc/matrices` de A trae
    las mismas matrices, J no tiene `archivedAt`, `certificado.txt` no tiene `identityConfirmed`, `orden.txt` no tiene
    `documentTypeManual` y `J.audit` tiene el mismo largo;
  - después de las permitidas: M1 está `vigente`, `certificado.txt` tiene `identityConfirmed.by` «editor@prueba.test» y
    J tiene `archivedAt`.

  · **Integración:** permisos — une RF-58 · C4 y C6, RF-63 · C6 y C11, RF-64 · C9 y C13, RF-62 · C7 y RF-66 · C6 y C8
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C4 · roles y empresa en las rutas nuevas de la tanda»
- **C5** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` con la tanda construida · Cuando se filtran las que tienen
  `sesion`, y se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/solo-lectura.test.ts` ·
  Entonces:
  - las de `sesion` contienen, sin `operador`, `GET templates/:id/matrices`, `POST templates/:id/matrices`,
    `PATCH templates/:id/matrices/:matriz`, `PATCH jobs/:id/files/:archivo`, `POST jobs/:id/files/:archivo/confirm-identity`
    y `POST templates/:id/intake`;
  - el comando termina con código 0, con «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y
    equipo responde 402» en verde;
  - `grep -c "toHaveLength(29)" capabase_core/test/solo-lectura.test.ts` imprime `1` y
    `grep -c '"POST jobs/:id/files/:archivo/confirm-identity"' capabase_core/test/solo-lectura.test.ts` imprime `1`
    (hoy `0` y `0`).

  · **Integración:** permisos — une RF-58 · C6 y C7, RF-63 · C11, RF-64 · C13 y RF-66 · C7 y C8 con RF-13 (Spec §1.4)
  y RO-118
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C5 · RUTAS final de la tanda», el comando y los dos `grep`

*Cobro* (en `capabase_core/test/cobro-mercadopago.test.ts`, con sus ayudantes `mundo`, `fijarSub`, `intento`,
`simular`, `preEn`, `putOk`, `subDe` y `subscribe`; base simulada «MP»)
- **C6** · Dado `mundo({ estado: "suspendida", suspendidaPor: "impago" })` con A fijada en `proveedor: "mercadopago"`,
  `suscripcionExterna: "pre-P"`, `suscripcionExternaCancelada: "pre-P"` e `intentos: [intento("pre-A", "inicial")]`, y
  `simular` con «pre-P cancelada», «pre-A pendiente» y «PUT pre-A ok» · Cuando Ana hace `POST /api/account/resume` y
  después `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - `resume` responde 409 con el cuerpo exacto `{"error":"Tu suscripción fue cancelada en el proveedor de cobro y ya no
    se puede reanudar. Vuelve a contratar un plan."}` y `fetch` no recibió ninguna llamada hasta ahí;
  - `subscribe` responde 200 con `tipo: "instrucciones"`; entre sus llamadas a `fetch` están `GET MP/preapproval/pre-A`
    y `PUT MP/preapproval/pre-A` con `{ "status": "canceled" }`, y no hay ningún `PUT MP/preapproval/pre-P` ni
    `POST MP/preapproval`;
  - `subDe(w)` queda `estado: "suspendida"`, `suspendidaPor: "impago"`, `planProximo: "empresa"`, y `pre-A` tiene
    `anulado: true`.

  · **Integración:** estados — une RF-23 · C1, C2 y C5 con RF-21 · C1, C2 y C4 (el 409 manda a volver a contratar y
  contratar un plan manual funciona sin tocar otra vez la suscripción ya cancelada)
  · **Pedido:** `issue.md:17` (a) y (b)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 INT-1 · C6 · tras el 409 de reanudar, contratar un plan manual anula lo vivo»

**Datos del nicho (C7–C16)**, con `capausuario_nicho_juridico/lib/pack.ts` real: `Capabase` con `MemoryStore`,
`LocalStorage` temporal y `LocalGateway` (sin IA ni red); «Empresa Prueba» registrada con `app.register` por su admin
`admin@prueba.test`. **M** = la mutuaria de la semilla («Administradora de Mutuos Ejemplo S.A.»). **P** = el proyecto de
la semilla («Condominio Los Aromos Etapa 1») editado por el admin (`PATCH catalogs/proyectos/:id` o el método del
motor) con `vendedor` «Inmobiliaria Prueba SpA», `vendedorRut` «76.111.111-6» y `unidades`
`[{ "unidad": "Lote 55", "direccion": "Pasaje Prueba 123", "rol": "999-55" }]` (RF-61 · C14). **M1** = la matriz que
el admin sube con `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` (la regenerada por los
bloques 1 y 2) para M sin proyecto y deja `vigente` (RF-58 · C24; por `POST templates/escritura/matrices` o el método
del motor). **Muestras** = los 4 archivos de `muestras/Operación de ejemplo` que no empiezan con «Borrador» ni
«Inscripciones». **Revisión de muestra** = las correcciones de `tests/flujo-escritura.test.ts:58-67` salvo
`inmueble.unidad`, más `comprador.tipoCedula` «Nacional», y después confirmar todo lo pendiente. **P2** = el segundo
comprador de `01-spec-RF-59.md` §5 (`comprador2.tiene` «true», `.nombre` «PEDRO PRUEBA DOS», `.rut` «12.345.678-5»,
`.genero` «Masculino», `.nacionalidad` «chileno», `.estadoCivil` «Soltero(a)», `.profesion` «profesor», `.domicilio`
«Calle Inventada 123», `.comuna` «Rancagua») más `.tipoCedula` «De extranjería». `MOTIVO_CLAVE` = «El archivo está
protegido con contraseña. Quítale la clave y vuelve a subirlo.» Las rutas, por `createHandlers(app)` con la cookie del
admin, o el método del motor que las atiende.

*Nicho jurídico*
- **C7** · Dado M, P y M1 · Cuando el admin (1) llama `app.proposeFromFile(s, "escritura", <ODE de muestra>)`; (2) crea la
  operación con `name` = `title` de la propuesta, `selections` `{ mutuarias: M, proyectos: P }` y `selectionRows`
  `{ "proyectos.unidades": "Lote 55" }`; (3) agrega las muestras con `app.addFiles`; (4) procesa hasta
  `pendiente_revision`; (5) aplica la revisión de muestra; (6) aprueba y espera `generada`; (7) archiva con
  `PATCH jobs/:id` `{ "archived": true }` · Entonces:
  - (1) la propuesta trae `group` «15.678.234-3», `title` «CAMILA ANDREA ROJAS MUÑOZ» y `selections` `{}`;
  - (3) `rejected` es `[]` y `job.files` tiene 4 archivos;
  - (4) `vendedor.nombre` «Inmobiliaria Prueba SpA», `inmueble.direccion` «Pasaje Prueba 123» e `inmueble.rol` «999-55»
    tienen `origin: "catalog"` y no tienen `level` ni `page`; todo campo con `origin: "heuristic"` y valor no nulo tiene
    `level` «alto», «medio» o «bajo»; `job.crossChecks` es `[]` y ningún aviso tiene `code` «cruce» ni «otra-persona»;
  - (5) `app.pendingApproval(job)` es `{ unconfirmed: [], errors: [] }`;
  - (6) `job.outputs[0].matrix` es `{ id: <id de M1>, version: 1, hash: <hash de M1> }`; `job.outputs[0].deliveredTo`
    termina en «/Operaciones individuales/CAMILA ANDREA ROJAS MUÑOZ/Compraventa CAMILA ANDREA ROJAS MUÑOZ.docx»; y el
    Markdown de la escritura contiene «Inmobiliaria Prueba SpA», «Pasaje Prueba 123», «999-55» y «empleada, cédula
    nacional de identidad número 15.678.234-3»;
  - (7) `GET jobs` no la trae, `GET jobs?archived=1` sí, y las acciones de `job.audit` contienen, en este orden y no
    necesariamente seguidas, «creado», «archivos agregados», «proceso iniciado», «datos leídos», «revisión», «aprobado»,
    «generado» y «archivada».

  · **Integración:** estados — une RF-66 · C13 con RF-61 · C6, C7 y C14, RF-65 · C4 y S6, RF-64 · C15 y C16, RF-60 · C5,
  RF-58 · C8 y C24 y RF-62 · C5 y C8 (las muestras, coherentes entre sí, no dan cruces falsos: S7)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C7 · de la ODE a la escritura archivada»
- **C8** · Dado el motor de C7 (con la de C7 ya generada y archivada) · Cuando el admin crea otra operación con el mismo
  `name` «CAMILA ANDREA ROJAS MUÑOZ», M y P, sin `selectionRows`, le agrega las muestras, la procesa, aplica la revisión
  de muestra con `comprador.tipoCedula` «De extranjería» y P2, confirma lo pendiente y la aprueba hasta `generada` ·
  Entonces:
  - la operación tiene `folderSuffix` igual a su `code` y `outputs[0].deliveredTo` termina en «/CAMILA ANDREA ROJAS MUÑOZ
    (<code>)/Compraventa CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS.docx»; el archivo que dejó C7 en su carpeta sigue
    con los mismos bytes;
  - `outputs[0].matrix.id` es el de M1;
  - el Markdown de la escritura contiene «empleada, cédula de identidad para extranjeros número 15.678.234-3» y su
    párrafo que contiene «ante mí» contiene «PEDRO PRUEBA DOS» y «cédula de identidad para extranjeros número
    12.345.678-5»;
  - el borrador del informe (`outputs[1]`, formato «md») contiene «I. Deudores» y «PEDRO PRUEBA DOS», y el `fileName` de
    `app.renderOutput` empieza con «Informe final (borrador) CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS».

  · **Integración:** documentos — une RF-58 · C8, RF-59 · C5, C10 y C11, RF-60 · C2 y C5 y RF-62 · C8 y S6 (S3)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C8 · la segunda escritura del mismo comprador sale con los dos compradores en su carpeta»
- **C9** · Dado M, P y una operación de M y P con las muestras y, agregado después de ellas, `Certificado de matrimonio
  prueba.txt` = «Certificado de matrimonio\nRUT: 12.345.678-5\nEstado Civil: Casado(a)», procesada hasta
  `pendiente_revision` · Cuando el admin revisa `comprador2.tiene` «true», `comprador2.nombre` «PEDRO PRUEBA DOS» y
  `comprador2.rut` «12.345.678-5» · Entonces:
  - antes de revisar, el certificado tiene `identityValue` «12.345.678-5», `job.issues` trae un aviso `code: "otra-persona"`
    con el `fileId` del certificado y `job.crossChecks` no tiene entrada `comprador.estadoCivil`;
  - después, ningún aviso tiene `code` «otra-persona», `job.crossChecks` sigue sin `comprador.estadoCivil` y el
    certificado no tiene `identityConfirmed` (no hizo falta confirmarlo).

  · **Integración:** estados — une RF-59 · C1 (el RUT del segundo comprador es un campo `rut` de la plantilla) con
  RF-64 · C6, C7 y S5 («ninguno de los RUT actuales de la operación»)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C9 · el insumo del segundo comprador deja de ser de otra persona»
- **C10** · Dado el motor de C7 y C8 (la de C7 archivada y la de C8 generada con P2) · Cuando el admin pide
  `GET jobs?q=123456785`, `GET jobs?q=pedro prueba` y `GET jobs?q=<code de la de C8>` (o `app.listJobs` con esos `q`) ·
  Entonces cada respuesta trae `total` 1 y el único ítem es la de C8, con `listValues`
  `{ "comprador2.tiene": "true", "comprador2.nombre": "PEDRO PRUEBA DOS" }` y `selectionTitles`
  `{ "mutuarias": "Administradora de Mutuos Ejemplo S.A.", "proyectos": "Condominio Los Aromos Etapa 1" }`; y
  `filaOperacion(<ese ítem>)` de `lib/lista-operaciones.ts` da `comprador` «CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS»,
  `mutuaria` «Administradora de Mutuos Ejemplo S.A.», `proyecto` «Condominio Los Aromos Etapa 1» e `identificador` igual
  a su `code`
  · **Integración:** estados — une RF-59 · C1 con RF-62 · C1, C4, C5, C14 y C15 (el servidor busca y resume; la lista
  muestra)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C10 · el segundo comprador se busca y se muestra en la lista»
- **C11** · Dado M · Cuando el admin sube como matriz de M (a) `plantillas/escritura-compraventa-mutuo.docx` y (b) un
  Word armado en la prueba con `docx` cuyo único párrafo es «{comprador.cedulaTexto} {comprador.rut_palabras}
  {comprador2.nombre} {comprador2.cedulaTexto} {comprador2.rut_palabras} {fiador.regimen} {fiador.conyugeRut_palabras}
  {mandatario.cedulaTexto}» · Entonces las dos responden 201 con `extraTags: []`; y en (b) `missingTags` no contiene
  `comprador.rut`, `comprador2.nombre`, `comprador2.rut`, `fiador.regimen` ni `fiador.conyugeRut`
  · **Integración:** documentos — une RF-58 · C1 y S4 con RF-59 · C1 y C9 y RF-60 · C2, C6, C9, C10 y §6 «Para el bloque 1»
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C11 · las etiquetas nuevas de la escritura no sobran al subir una matriz»
- **C12** · Dado M y P y dos ODE ficticias armadas con `exceljs`: (a) filas `Nombre | Persona Prueba`, `RUT |
  12.345.678-5`, `RUT Vendedor | 76.111.111-6`; (b) filas `Nombre | Persona Prueba`, `RUT | 12.345.678-5`, `Unidad |
  Lote 55` · Cuando el admin llama `app.proposeFromFile(s, "escritura", …)` con cada una · Entonces las dos traen `group`
  «12.345.678-5» y `title` «Persona Prueba»; (a) trae `selections` `{ "proyectos": <id de P> }` (P se reconoce por el
  campo `rut` que le suma RF-61) y (b) `selections` `{}` (una unidad no identifica al proyecto: solo el título y los
  campos `rut`)
  · **Integración:** estados — une RF-61 · C10 y C14 con RF-66 · C2, C14 y S2
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C12 · la propuesta reconoce el proyecto por el RUT del vendedor»
- **C13** · Dado M y P, una operación «Persona Prueba Uno» de M y P con `ficha.txt` ya agregado, y las lecturas que arma
  la pantalla del lote (`app.proposeFromFile` de cada archivo, como en RF-66 · C15) de `ode-a.xlsx` (con `exceljs`:
  `Nombre | Persona Prueba Uno`, `RUT | 11.111.111-1`, `Mutuaria | Administradora de Mutuos Ejemplo S.A.`, `Proyecto |
  Condominio Los Aromos Etapa 1`) y de `cifrado.docx` (los bytes `D0 CF 11 E0 A1 B1 1A E1` seguidos de 100 bytes `00`) ·
  Cuando se llama `crearLote({ templateId: "escritura", grupos: agruparLote(lecturas).grupos, archivos, api })` de
  `lib/lote.ts` con un `api` que pasa `createJob` a `app.createJob(s, …)` y `uploadFiles` a `app.addFiles(s, …)`
  (devuelve su `rejected`), y después el admin agrega `cifrado.docx` a mano a la operación creada · Entonces:
  - `agruparLote` da un solo grupo (`rut` «11.111.111-1», `nombre` «Persona Prueba Uno», `selections` con M y P) y
    `sinAsociar` `[{ "archivo": "cifrado.docx", "motivo": "No pudimos leer este archivo." }]`;
  - `crearLote` devuelve `{ creadas: [{ rut: "11.111.111-1", jobId: <id>, noSubidos: [] }], error: null }`; esa operación
    tiene un solo archivo, `ode-a.xlsx`, `folderSuffix` igual a su `code` y, en `job.audit`, «creado» y después
    «archivos agregados»;
  - agregarla a mano devuelve `rejected` `[{ "name": "cifrado.docx", "reason": MOTIVO_CLAVE }]` y la operación sigue con
    un archivo.

  · **Integración:** estados — une RF-66 · C4, C15, C18 y S3 con RF-63 · C2 y RF-62 · C8 y §6 («la creación en lote
  recibe el sufijo»)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C13 · el lote crea en una carpeta propia y lo ilegible queda fuera»
- **C14** · Dado M editada por el admin con `insumosExigidos` «ode,hoja-resumen,resolucion-subsidio» (queda con `version`
  2) y una operación de M y P con `ODE ejemplo - Rojas Muñoz.xlsx` de las muestras y `documento.txt` = «Texto de prueba
  sin tipo» · Cuando el admin corrige `documento.txt` con `PATCH jobs/:id/files/:archivo` `{ "documentType":
  "hoja-resumen" }` y se calculan, con `lib/insumos.ts`, `estadoInsumos(job.files, tipos, insumosExigidos(<campo de M>,
  tipos))` (`tipos` = los de `pack.documentTypes` de la plantilla `escritura`) y `correoInsumosFaltantes(job.name, <nombres
  de los faltantes>)` · Entonces `recibidos` son `ode` y `hoja-resumen`, `faltantes` solo `resolucion-subsidio` y
  `resumen` «Recibidos: 2 de 3»; el `asunto` es «Insumos pendientes: <nombre de la operación>», el `cuerpo` contiene
  «- Resolución del subsidio» y no contiene «Hoja resumen del crédito», y `mailto` empieza con «mailto:?subject=» (la
  app no envía nada: RN-11)
  · **Integración:** documentos — une RF-63 · C5, C13, C14, C15 y C19 con el mantenedor «Mutuarias» que también cambia
  RF-61 (bloque 1)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C14 · el correo de insumos sale de la mutuaria y del tipo corregido»
- **C15** · Dado la tanda construida · Cuando la prueba lee las fuentes de `capausuario_nicho_juridico/` (por la fuente:
  el nicho no tiene entorno DOM) · Entonces:
  - `app/(app)/operaciones/nueva/page.tsx` contiene `/operaciones/lote` y existe `app/(app)/operaciones/lote/page.tsx`,
    que contiene `"/operaciones"` (destino tras crear el lote);
  - `components/review/cross-checks.tsx` contiene `/insumos` (destino de «Ir a los insumos») y existe
    `app/(app)/operaciones/[id]/insumos/page.tsx`, que contiene `/revision` (destino de «Ir a la revisión») y existe
    `app/(app)/operaciones/[id]/revision/page.tsx`;
  - `app/(app)/plantillas/page.tsx` (adonde manda «Súbela en Plantillas.», RN-10) contiene
    `@capabase/estructura/rutas/matrices` y `{comprador.cedulaTexto}`;
  - las pantallas que cambian dos bloques conservan los dos: `revision/page.tsx` contiene `CrossChecks`,
    `ordenarPorNivel(` y `page={`; `nueva/page.tsx` contiene `rowChoices(`, `selectionRows`, `proposeFromFile(` y
    `aplicarPropuesta(`; `app/(app)/mantenedores/page.tsx` contiene `CatalogRowsField`, `tableColumns` y
    `CAMPO_INSUMOS_EXIGIDOS`.

  · **Integración:** navegación — une RF-66 · C21 y C22, RF-64 · C19, RF-63 · C21 y C24, RF-58 · C25 y RF-60 · C11 con
  RF-61 · C19 y C20 y RF-65 · C14
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C15 · los enlaces de la tanda llevan a pantallas que existen»
- **C16** · Dado `config` y `middleware` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueban con
  `unstable_doesMiddlewareMatch` `/operaciones/lote`, `/operaciones/nueva`, `/operaciones`, `/operaciones/abc/insumos`,
  `/operaciones/abc/revision`, `/mantenedores`, `/plantillas` e `/inicio`, y sin cookie
  `middleware(new NextRequest("http://localhost/operaciones/lote"))` · Entonces todas se interceptan y la última responde
  con una `location` de ruta `/entrar` y consulta `volver=/operaciones/lote`
  · **Integración:** permisos — une RF-66 · C22 (pantalla nueva) con las que cambian RF-58, RF-61, RF-62, RF-63, RF-64 y
  RF-65 (los roles dentro de cada pantalla los fija C4 en el servidor)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C16 · las pantallas de la tanda piden sesión»

*Coherencia de la tanda (comandos)*
- **C17** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0
  · **Integración:** coherencia — une las suites de los bloques 1–8 con los tres archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- capabase_core/test/integracion-escritura.test.ts capausuario_nicho_juridico/tests/cierre3-integracion.test.ts ':(exclude).fabrica'`
- **C18** · Dado la tanda construida · Cuando se corren
  `rg -n -i -g '!.fabrica' 'mutuari|proyecto|comprador|escritura|notar[ií]a|vendedor|fiador|inmueble|\bode\b' capabase_core/src/plantillas/matrices.ts capabase_core/src/engine/cross-check.ts capabase_core/src/engine/provenance.ts capabase_core/src/ingreso/propuesta.ts capa_estructura_sass/src/rutas/matrices.tsx`
  y `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` · Entonces los dos no imprimen
  nada
  · **Integración:** coherencia — une RF-58 · C27 y C28, RF-66 · C10 y C24 con los módulos nuevos de RF-64 y RF-65 (ADR-045)
  · **Verifica:** los dos comandos y su salida vacía
- **C19** · Dado la tanda construida · Cuando se corren
  `git diff origin/dev...HEAD -- capausuario_nicho_juridico/tests/flujo-escritura.test.ts ':(exclude).fabrica' | grep -cE '^-[^-].*expect\('`
  y `git diff origin/dev...HEAD --stat -- capausuario_nicho_juridico/tests/informe-final.test.ts ':(exclude).fabrica'` ·
  Entonces el primero imprime `0` (RF-58 · C24 y RF-60 §4 agregan pasos a esa prueba, pero ninguna comprobación vieja se
  quita) y el segundo no imprime nada
  · **Integración:** coherencia — une RF-58 · C24, RF-60 §4 (`flujo-escritura.test.ts`), RF-59 · C14 y RF-61 · C15 (RO-99)
  · **Verifica:** los dos comandos y su salida

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-escritura.test.ts test/cobro-mercadopago.test.ts`
y `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre3-integracion.test.ts`.

Camino de error: C4 (403, 404 y 401 con los textos del núcleo), C6 (409 literal de RF-23), C13 (`MOTIVO_CLAVE` y
«No pudimos leer este archivo.»). Regla D: este bloque no agrega botones; la de cada pantalla la fija su RF.

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `LocalGateway`, `fetch` simulado (solo la base
  «MP» de `cobro-mercadopago.test.ts`) y datos inventados o de `muestras/`; nunca la base, el correo ni Mercado Pago
  reales. Con código real, la tanda escribe en `jobs` (`crossChecks`, `archivedAt`, `folderSuffix`, tipos y páginas),
  `catalog_items` (bancos, apoderados, proyectos, insumos exigidos), `matrices` y el almacén (un `.docx` por matriz; nunca
  pisa un archivo de la carpeta). **Irreversible:** contratar un plan manual con Mercado Pago elegido hace
  `PUT /preapproval/{id}` `{ status: "canceled" }` en la pasarela (RF-21 §6); un lote crea hasta 30 operaciones (se
  borran una a una). Este bloque no agrega escrituras nuevas: solo pone el 402 a una mutación que ya existe (S5) y un
  texto de cédula en la escritura de ejemplo (S3). Sin orquestador.
- **Riesgo de seguridad:** C4 y C5 fijan rol, empresa, sesión y cuenta suspendida en las seis rutas nuevas; C16, que las
  pantallas nuevas piden sesión. El 409 de reanudar es un literal fijo (C6).
- **Nivel esperado: alto.** Lo suben, en la tanda, `capabase_core/src/{api,engine}/**` (skill `reglas-proyecto`),
  `capabase_core/src/cobro/**` y `capausuario_nicho_juridico/plantillas/**` (`riesgo.reglas_proyecto`); este bloque
  puede tocar además `capabase_core/src/engine/capabase.ts` y la plantilla del nicho (filas condicionales de §4). Nada de
  `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge.
- **Choques entre specs de la tanda** (para el director; no son de producto):
  - `01-spec-RF-61.md` C15 exige `git diff … flujo-escritura.test.ts` vacío, pero `01-spec-RF-58.md` (C24, mismo bloque
    1) y `01-spec-RF-60.md` (§4, bloque 2) modifican ese archivo por diseño: ese tramo de RF-61 · C15 no puede cumplirse.
    C19 mide lo que RF-61 quería proteger (ninguna comprobación vieja se quita).
  - `01-spec-RF-64.md` no trae `solo-lectura.test.ts` ni el 402 de su ruta: tras el bloque 4 esa prueba falla (arma su
    lista desde `RUTAS`). Lo une este bloque (S5, C5).
  - `01-spec-RF-66.md` C10 busca `ODE` sin distinguir mayúsculas: calza con «code», «node» o «mode» y puede dar un rojo
    falso; C18 usa `\bode\b`. Igual `01-spec-RF-58.md` C27 con `notar` (calza con «anotar»); C18 usa `notar[ií]a`.
- **S1** · Las pruebas del núcleo van en `capabase_core/test/` (gana la skill `reglas-proyecto` sobre la prueba
  co-ubicada de `spec-factory`; se reporta); las del nicho en `tests/`, como `flujo-escritura.test.ts`, porque usan el
  motor con el pack real.
- **S2** · El rastro de cada paso es `job.audit` (acciones de `capabase.ts` y las nuevas «tipo de archivo corregido»,
  «insumo de otra persona confirmado» y «archivada» de RF-63 · C5, RF-64 · C8 y RF-62 · C5). La skill `plataforma-datos`
  no define otro para este proyecto (se reporta).
- **S3** · La comparecencia del segundo comprador escribe su texto de cédula como la del primero: RF-59 §3 SÍ («la
  comparecencia (con los mismos datos que el primero)») + RF-60 §3 SÍ (texto de la cédula del comprador en la escritura)
  + RF-60 §6 («el segundo comprador lleva su propio `tipoCedula`»). Con `{comprador2.cedulaTexto} número {comprador2.rut}`
  los `grep` de RF-60 · C4 siguen dando `2` y `4`. Lo construye este bloque solo si el bloque 2 no lo dejó.
- **S4** · Al subir una matriz, una etiqueta que arman `prepare` o el núcleo (`*.cedulaTexto`, `<campo rut>_palabras`) no
  «sobra» (RF-58 S4, RF-60 §6); para «faltan» rige RF-58 S4 tal cual: `comprador.tipoCedula` sale como faltante en una
  matriz que solo usa `{comprador.cedulaTexto}`, y las `comprador2.*` en una matriz sin segundo comprador (informa, no
  impide subir). Ver P1.
- **S5** · `POST jobs/:id/files/:archivo/confirm-identity` es una mutación de trabajos: con la cuenta suspendida responde
  402 como las demás (Spec RF-13; `solo-lectura.test.ts:212`). La cuenta final de esa prueba es 29.
- **S6** · Si un bloque quedó parcial o bloqueado, sus criterios de aquí quedan en rojo y se informan como de ese bloque;
  este bloque solo construye las filas condicionales de §4.
- **S7** · Las muestras salen de un solo `MUESTRA` (`generar-muestras.mjs:26-28`): un aviso `cruce` u `otra-persona` en
  C7 es un falso aviso del bloque 4 (`cross-check.ts` o `pack.crossCheck`) y se arregla ahí.
- **S8** · En C9 se supone, como `01-spec-RF-64.md` C6, que el lector local toma el RUT del comprador del primer
  documento que lo trae (la ODE, agregada antes que el certificado).
- **Comandos sin correr:** este redactor no tiene consola en esta pasada; los `grep`, `rg` y `git diff` de C5, C17–C19
  siguen la forma de los que ya corren en las specs hermanas (`01-spec-RF-21.md` C7, `01-spec-RF-58.md` C28) y el
  probador los corre antes de construir.

## 7. Preguntas abiertas
- P1 · ¿Una matriz que usa una etiqueta derivada (p. ej. `{comprador.cedulaTexto}`) debe dar por presente el campo del
  que sale (`comprador.tipoCedula`) en «Faltan estas etiquetas»? · **Bloquea:** no (S4: hoy sale como faltante, solo
  informa) · **Se resuelve con:** Spec §1.13 RF-58 («muestra las que faltan o sobran», sin definir «faltan»);
  respuesta de `smorales-ia` en el issue.

## 8. Fuera de la Spec
- Nada nuevo: S3 y S5 aplican filas de la Spec (RF-59, RF-60 y RF-13). Lo de cobro (a)–(d) sale del pedido
  (`issue.md:17`) y ya está anotado en `01-spec-RF-21.md` §8 y `01-spec-RF-23.md` §8.
