# Spec · tarea 66 · INT-1 · Integración de la tanda «cierre 4 · visto bueno, informe final y seguimiento» (bloque 7)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 (tanda, `· solo INT-1`, bloque 7 de 7)

## 1. Objetivo
Probar juntos, sobre un mismo motor y con el pack jurídico real, los caminos que los bloques 1 a 6 construyen por
separado: una operación que nace, se lee y se genera, recibe el visto bueno por correo, se responde en la misma cadena,
pasa por todas sus etapas hasta «Informe final listo» con el informe definitivo en la misma operación, avisa sus plazos al
responsable, se sigue por enlace sin datos personales, se exporta y se reporta por etapa, y al final se borra o se
anonimiza llevándose sus correos, enlaces y archivos. Une además lo que dos bloques se dejan el uno al otro con nombre
(§3 SÍ). Lo notan los abogados (admin, editor y lector) del nicho jurídico y quien recibe el enlace de seguimiento.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, fase «solo specs», leídas completas el 24-dic-2026): `01-spec-RF-67.md` y
  `01-spec-RF-71.md` (bloque 1, base), `01-spec-RF-68.md` (2), `01-spec-RF-69.md` y `01-spec-RF-70.md` (3),
  `01-spec-RF-72.md` (4), `01-spec-RF-73.md` (5), `01-spec-RF-74.md` y `01-spec-RF-75.md` (6). Cada criterio de abajo cita
  los que une («RF-xx · Cn»).
- **Spec §1.14** (por el mapa: línea 198, 14 líneas; RF-67 a RF-75 en 202–210, sin ⚠). En particular RF-67: «La etapa solo
  avanza por un hecho registrado o por una persona» (una restricción: no dice qué hecho mueve cada etapa, ver P1).
  **Spec §1.13** (línea 178): RN-11 (nada sale de la app sin aprobación de una persona con rol para aprobar) y RN-12 (solo
  muestras ficticias). **Spec §1.15** RF-77 («nunca borra ni pisa un archivo que no creó»). **Spec §1.4** RF-13 (toda
  mutación de trabajos con la cuenta suspendida responde 402).
- **Pedido** (Notas del issue, línea 16): ningún correo sale sin confirmación de una persona; la app no se conecta a la
  casilla del abogado; supuesto más simple escrito en la spec; los informes finales ya creados aparte siguen abriendo; lo
  genérico en el núcleo sin términos del rubro; solo muestras ficticias; 375 px. Sin «Respuestas» (fase specs). Sin adjuntos.
- **Lo que las hermanas dejan a esta** (Grep `INT-1` y `→ #66` en `01-spec-RF-*.md`, 24-dic-2026):
  - `01-spec-RF-70.md` §3 SÍ («`CompareResult` admite `correo?` … Lo llena RF-69») y S4 («Si la spec de RF-69 los nombra
    distinto … INT-1 lo une»): `01-spec-RF-69.md` §3 SÍ guarda `messageId` e `inReplyTo` en su colección y pone solo
    `mailId` en el cotejo; ninguna de las dos lee `ReplyTo` ni la cabecera `References` del aviso
    (`capa_estructura_sass/referencias/brevo-correo-entrada.md:24-29`). Entra al SÍ de esta (C1).
  - `01-spec-RF-71.md` §6 («si su spec usa otros hechos, INT-1 los une»), `01-spec-RF-70.md` §3 NO y S8 (mover la etapa al
    enviar «lo decide RF-67») y `01-spec-RF-69.md` §3 NO (las etapas «en visto bueno» o «con reparos» son de RF-67), frente a
    `01-spec-RF-67.md` §3 NO (esos hechos «los registran el correo de visto bueno, la respuesta y el informe final … esas
    RF solo emiten su hecho»): se los dejan unos a otros. El mecanismo de RF-67 solo avanza por `status` del trabajo (§3 SÍ,
    forma `enters: { status }`), y el cierre de RF-71 no cambia `job.status` (§3 SÍ (b)). La Spec se cumple con el cambio por
    una persona (RF-67 · C6): qué hecho mueve cada etapa es decisión de producto (P1), no se construye aquí (§3 NO).
  - `01-spec-RF-72.md` S3 (el aviso al responsable asignado se prueba en INT-1), `01-spec-RF-73.md` S9 (la etapa real en la
    vista pública), `01-spec-RF-74.md` S10 (columnas de etapa, filtro `stage` y vista mensual con etapas) y
    `01-spec-RF-75.md` C9 y S6 (correos y enlaces de la operación borrados con ella, «INT-1 lo une»).
- **Costuras medidas entre specs (FA-48, 24-dic-2026; técnicas, para el director):**
  - `capabase_core/test/solo-lectura.test.ts:217-222` arma la lista desde `RUTAS` (mutaciones con sesión de los grupos
    `jobs`, `catalogs`, `templates` y `team`) y fija `toHaveLength(29)`. Suman RF-71 (3), RF-69 (2, con `inbox` en `GRUPOS`),
    RF-70 (1), RF-72 (`PUT jobs/:id/plazos`, 1) y RF-73 (`POST jobs/:id/seguimiento` y `DELETE jobs/:id/seguimiento/:enlace`,
    2): la cuenta final es 38. `01-spec-RF-72.md` §4 y `01-spec-RF-73.md` §4 no listan ese archivo.
  - `capabase_core/test/avisos-catalogo.test.ts:68` compara el catálogo con la lista exacta `EVENTOS`: RF-72 suma
    `vencimiento_proximo` y su §4 no lista ese archivo (RF-74 sí, para `resumen_mensual`).
  - `01-spec-RF-72.md` C8 («el último elemento de `TAREAS` es `vencimientos`») y C12 («`catalogoAvisos` tiene 24 eventos»,
    en `capabase_core/test/tareas-vencimientos.test.ts`) dejan de cumplirse con `01-spec-RF-74.md` C11 (`resumen_mensual`
    al final) y C14 (25 eventos); RF-74 §4 no lista `tareas-vencimientos.test.ts`.
  - `01-spec-RF-74.md` C4 (acción «reporte exportado») y `01-spec-RF-75.md` C5 (acción «lista exportada») fijan dos textos
    distintos para la misma línea de bitácora, en el mismo bloque 6: P2.
  - `01-spec-RF-73.md` §3 SÍ guarda los enlaces en una colección **global** (`enlaces_seguimiento`, con `oid`) y los borra en
    `deleteJob`; `01-spec-RF-75.md` define `COLECCIONES_DE_TRABAJO` como colecciones **por empresa**: C7 y C8 miden el
    comportamiento (el enlace deja de abrir) sin fijar dónde vive.
- **Código medido:** `capausuario_nicho_juridico/tests/flujo-escritura.test.ts:58-72` (revisión de muestra; corrige
  `comprador.profesion` de «CONDUCTOR» a «empleada») · `capausuario_nicho_juridico/tests/informe-final.test.ts:135-147` (el
  cotejo `inscripciones-cbr` de la operación aparte da `match` en `comprador.nombre`, `comprador.rut`, `inmueble.rol` y
  `credito.monto`) · `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` (arnés de referencia: motor con el pack
  real, `createHandlers`, `unstable_doesMiddlewareMatch`) · `capausuario_nicho_juridico/components/app/app-sidebar.tsx:23-38`
  (`WORK_LINKS`, `isActive`) · `capabase_core/src/plataforma/bitacora.ts`, `tareas/tareas.ts` y `cobro/aplicar.ts` (rastros
  que nombra la skill `plataforma-datos`). El nicho no tiene entorno DOM (sin `jsdom`).
- **Skills:** `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`; mensajes canónicos; `src/engine/**` y
  `src/api/**` riesgo alto) · `plataforma-datos` (sin tabla de auditoría propia: el rastro es `job.audit`, la bitácora de
  la empresa, `avisos` y `tareas_corridas`) · `stack-app` (375 px; Sentry: ruta como patrón).
- ADR-002 · ADR-009 · ADR-010 · ADR-045 · ADR-050 · RO-106 · RO-110 · RO-118.

## 3. Alcance
**SÍ**
- Dos archivos de prueba de integración: uno nuevo del núcleo (pack de prueba sin términos de un rubro) y uno nuevo del
  nicho jurídico con su pack real.
- **Estados:** C2, C7, C8, C9. **Documentos:** C1, C3, C4, C5, C14. **Permisos:** C6, C10, C11. **Navegación:** C12, C13.
  **Coherencia de la tanda:** C15–C18.
- **Unir RF-69 con RF-70 (lo deja RF-70 · S4 con nombre a INT-1):** el cotejo que nace de un correo recibido (asociado solo
  o a mano) lleva los datos de origen que lee la respuesta: `MessageId`, asunto, remitente, `ReplyTo` y la cabecera
  `References` del aviso; así la respuesta preparada va a quien corresponde y sale en la misma cadena (C1). Si el bloque 3
  ya lo dejó, las filas condicionales de §4 no cambian nada y C1 solo lo comprueba.
- **Dejar al día las pruebas que dos bloques fijan al revés** (filas condicionales de §4): la cuenta de solo lectura con
  las mutaciones de los bloques 4 y 5, la lista `EVENTOS` con `vencimiento_proximo`, y las comprobaciones de
  `tareas-vencimientos.test.ts` que fijan el último lugar de `TAREAS` y el total del catálogo (C16).

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su archivo. Un criterio de aquí que
  falla por un bloque se informa como de ese bloque (S5), salvo lo del SÍ de arriba.
- Que el correo recibido, la respuesta enviada, la carátula guardada o el informe definitivo muevan solos la etapa: ningún
  bloque lo tiene en su SÍ (RF-67 §3 SÍ avanza por `status`; RF-71 §3 SÍ (b)) y la Spec no dice qué hecho mueve cada etapa
  (P1). Aquí esas etapas las cambia una persona (RF-67 · C6), como ya permite la Spec.
- Elegir el texto de la línea de bitácora de la exportación a Excel (P2) o el destinatario del aviso del correo de
  visto bueno (P3).
- Rutas, textos de pantalla, colecciones, eventos de aviso o dependencias nuevas; cambios en `package.json`, lockfile,
  `middleware.ts`, `next.config.ts` o `railway.json`.
- Pruebas de pantalla con DOM en el nicho (agregar `jsdom` es una dependencia nueva): las pantallas se miden por su fuente
  (C13) y su lógica ya está en los `lib/*.test.ts` de cada bloque.
- El nicho genérico, la carpeta del cliente por conector (RF-77, tanda 5), editar las specs de los bloques o la Spec
  (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cierre4.test.ts` | crear | C1 y C16 |
| `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` | crear | C2–C14 |
| `capabase_core/src/entrada/brevo.ts` | modificar | solo si el bloque 3 no lee `ReplyTo` ni la cabecera `References` del aviso (C1) |
| `capabase_core/src/entrada/correo-entrada.ts` | modificar | solo si el cotejo que arma el correo recibido no lleva sus datos de origen (C1) |
| `capabase_core/src/engine/capabase.ts` | modificar | solo si el cotejo del correo se arma ahí y no pasa los datos de origen al resultado (C1) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | solo si faltan en la tabla `PUT jobs/:id/plazos`, `POST jobs/:id/seguimiento` o `DELETE jobs/:id/seguimiento/:enlace`; la cuenta queda en 38 (C16) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | solo si `EVENTOS` no trae `vencimiento_proximo` (C16) |
| `capabase_core/test/tareas-vencimientos.test.ts` | modificar | solo si sigue fijando que `vencimientos` es la última tarea o que el catálogo tiene 24 eventos (C16) |

C15, C17 y C18 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos del núcleo (C1, C16)**, inventados (RN-12): el entorno, el pack de prueba, la empresa, la operación «Operación
Prueba» (y «Operación Prueba Dos», con el mismo `cliente.rut`), `aviso(x)` y el `fetch` simulado de `01-spec-RF-69.md` §5
(dominio `entrada.prueba`, secreto `"s".repeat(40)`, `BREVO_API_KEY` `"k".repeat(20)`, `CAPABASE_APP_URL`
`https://app.prueba`, emisor `vb@emisor.prueba`), más el correo del motor inyectado como doble con `proveedor: "brevo"` y
`enviar` espiado (`01-spec-RF-70.md` §5). Nunca un envío real.

*Núcleo (`capabase_core/test/integracion-cierre4.test.ts`)*
- **C1** · Dado (a) `aviso({ ReplyTo: { Address: "respuestas@emisor.prueba" }, Headers: { References:
  "<hilo-0@emisor.prueba>" } })` con solo «Operación Prueba» como candidata, que se asocia solo (RF-69 · C7), y (b) un
  segundo aviso con `MessageId` `<m2@emisor.prueba>`, sin `ReplyTo` ni `Headers`, cuyo adjunto coincide con las dos
  operaciones y que el editor asocia a mano a «Operación Prueba» con `POST inbox/:id/associate` (RF-69 · C10 (c) y C12) ·
  Cuando el editor pide `GET jobs/:id/compare/<cotejo>/reply` de cada cotejo y después `POST
  jobs/:id/compare/<cotejo>/reply` con `{ "texto": "Texto de prueba." }` · Entonces:
  - en (a) el `GET` responde 200 con `enviable: true`, `para` «respuestas@emisor.prueba», `asunto` «Re: Borrador»,
    `enCadena: true` y `remitente` «Empresa Prueba»; y la llamada a `enviar` cuyo `asunto` empieza con «Re: » trae
    `cabeceras` `{ "In-Reply-To": "<m1@emisor.prueba>", "References": "<hilo-0@emisor.prueba> <m1@emisor.prueba>" }`, y `cc`
    y `responderA` iguales al correo del editor;
  - en (b) `para` es «vb@emisor.prueba», `enCadena: true` y `References` es «<m2@emisor.prueba>»;
  - un cotejo de la misma operación subido a mano (`POST jobs/:id/compare` con `borrador.txt`) da `enCadena: false` y su
    envío no trae `cabeceras`;
  - cada cotejo enviado suma un elemento en `envios`, y ninguna respuesta del servidor contiene `"s".repeat(40)`.

  · **Integración:** documentos — une RF-69 · C7, C10 y C12 con RF-70 · C1, C2, C5, C6 y S4 (el correo recibido y su
  respuesta en la misma cadena)
  · **Verifica:** `capabase_core/test/integracion-cierre4.test.ts` › «C1 · el visto bueno recibido se responde en la misma cadena»

**Datos del nicho (C2–C14)**, con `capausuario_nicho_juridico/lib/pack.ts` real: `Capabase` con `MemoryStore`,
`LocalStorage` en carpeta temporal, `LocalGateway` (sin IA ni red) y el correo doble de arriba; el entorno de C1 con
`vb@mutuaria.prueba` como remitente. «Empresa Prueba» registrada con `app.register` por su admin `admin@prueba.test`; en
C5 y C10 se suman `editora@prueba.test` (editor) y `lector@prueba.test` (lector) y la empresa B «Otra Prueba» con
`admin-b@prueba.test` (invitación aceptada o usuario sembrado en `users`, como en las pruebas del núcleo). **Mutuaria** = la
de la semilla («Administradora de Mutuos Ejemplo S.A.»), editada por el admin **antes** de crear operaciones con
`correoVistoBueno` «vb@mutuaria.prueba» (RF-69 · C21). **Muestras** = los 4 archivos de `muestras/Operación de ejemplo`
que no empiezan con «Borrador» ni «Inscripciones». **Revisión de muestra** = `tests/flujo-escritura.test.ts:58-72`.
**Matriz** = `plantillas/escritura-compraventa-mutuo.docx` subida para la mutuaria y dejada `vigente`. **CBR** =
`muestras/Operación de ejemplo/Inscripciones CBR ejemplo - Rojas Muñoz.pdf`. **Borrador** = `muestras/Operación de
ejemplo/Borrador notaría con diferencia - Rojas Muñoz.pdf`. Las rutas, por `createHandlers(app)` con la cookie de cada
sesión y `Origin`; «sin cookie» responde 401 `{ "error": "Tu sesión terminó. Vuelve a entrar." }`.

*Nicho jurídico*
- **C2** · Dado la matriz vigente · Cuando el admin, en este orden: (1) crea la operación M `escritura` con la mutuaria y
  el proyecto de la semilla; (2) le agrega las muestras y la procesa hasta `pendiente_revision`; (3) aplica la revisión de
  muestra y la aprueba hasta `generada`; (4) llega `POST entrada/correo/<secreto>` desde `vb@mutuaria.prueba` con
  `MessageId` `<m1@mutuaria.prueba>`, `Subject` «Borrador Rojas» y el adjunto `borrador.pdf` (el `fetch` de su
  `DownloadToken` responde los bytes de Borrador); (5) el admin hace `PATCH jobs/<M>` `{ "stage": "en_visto_bueno" }`;
  (6) envía la respuesta del cotejo de (4) con `POST jobs/<M>/compare/<cotejo>/reply` (texto = su `reply`) y hace `PATCH`
  a `con_reparos`; (7) `PATCH` a `visto_bueno_dado`; (8) guarda `conservador.caratula` «123456» y
  `conservador.enlaceSeguimiento` «https://conservador.example/caratula/123456» con `PATCH jobs/<M>/fields` y hace `PATCH`
  a `en_conservador`; (9) sube CBR con `POST jobs/<M>/closing/files`, lo lee con `POST jobs/<M>/closing/process`, completa
  `informe.fechaOtorgamiento` «12-11-2026», `informe.lugar` «Rancagua» y `abogado.nombre` «Abogada de Ejemplo», confirma lo
  pendiente del cierre, aprueba con `POST jobs/<M>/closing/approve` hasta `job.closing.status` «generada» y hace `PATCH` a
  `informe_final_listo` · Entonces:
  - tras (1) `stage` «en_preparacion» con `assignee` = id del admin; tras (2) «por_revisar»; tras (3) «escritura_lista»;
    tras (4) sigue «escritura_lista» (S3), M tiene 1 cotejo `visto-bueno` con `mailId`, todas sus claves están en la lista
    de RF-68 · C10 y `credito.monto` no es `match`;
  - tras (5) `GET stats` trae `byStage.en_visto_bueno` 1 y `gruposInicio` de `lib/etapas.ts` con ese `byStage` da
    «Vistos buenos pendientes» con 1; tras (6) el `GET` de la respuesta da `enCadena: true` y la llamada a `enviar` con
    `asunto` «Re: Borrador Rojas» trae `"In-Reply-To": "<m1@mutuaria.prueba>"`; tras (8) «Informes por cerrar» da 1;
  - al final `job.status` es «generada», `stageHistory.map(e => e.stage)` es `["en_preparacion", "por_revisar",
    "escritura_lista", "en_visto_bueno", "con_reparos", "visto_bueno_dado", "en_conservador", "informe_final_listo"]`, con
    `by` «admin@prueba.test» en la 1.ª y de la 4.ª a la 8.ª y «sistema» en la 2.ª y la 3.ª;
  - las entradas de `job.audit` con `action` «etapa» tienen, en orden, los `detail` «En preparación → Por revisar», «Por
    revisar → Escritura lista», «Escritura lista → En visto bueno», «En visto bueno → Con reparos», «Con reparos → Visto
    bueno dado», «Visto bueno dado → En el Conservador» y «En el Conservador → Informe final listo»; entre la 2.ª y la 3.ª
    hay un evento «cotejo» con `by` «correo de entrada», entre la 3.ª y la 4.ª uno «respuesta enviada», y antes de la 7.ª
    uno cuyo `detail` contiene «Informe final CAMILA ANDREA ROJAS MUÑOZ (v1)»;
  - `GET jobs?stage=informe_final_listo` trae `total` 1 con M; `filaOperacion` de ese resumen da `etapa` «Informe final
    listo»; `GET stats` trae `byStage.informe_final_listo` 1 y `byStage.en_visto_bueno` y `byStage.en_conservador` 0.

  · **Integración:** estados — une RF-67 · C2, C3, C4, C6, C11, C13, C16 y C20 con RF-69 · C21, RF-68 · C10 y C13, RF-70 ·
  C5 y C6 y RF-71 · C10, C18, C19 y C20 (el servidor decide la etapa y la UI la muestra)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C2 · la operación recorre sus ocho etapas con el visto bueno por correo y el informe final en la misma operación»
- **C3** · Dado M al final de C2 · Cuando el admin pide `GET jobs/<M>/outputs/<id del definitivo>?format=docx` y `GET
  jobs/<M>/outputs/<id del borrador reemplazado>?format=blocks` · Entonces las dos responden 200 y la bitácora de la
  empresa suma, en ese orden, `{ by: "admin@prueba.test", action: "documento descargado", detail: "Informe final CAMILA
  ANDREA ROJAS MUÑOZ.docx", jobId: <M> }` y una línea «documento visto» cuyo `detail` empieza con «Informe final (borrador)
  CAMILA ANDREA ROJAS MUÑOZ» y termina en «.json», con `jobId` M; `job.updatedAt` y el largo de `job.audit` no cambian
  · **Integración:** documentos — une RF-71 · C10 y C19 (definitivo y borrador conservados) con RF-75 · C2 y S3
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C3 · descargar el definitivo y ver el borrador quedan en la bitácora»
- **C4** · Dado M al final de C2 y una segunda operación de la empresa en «escritura_lista» · Cuando el admin pide `GET
  jobs/export?stage=informe_final_listo` y lo carga con `exceljs` · Entonces responde 200 con un `.xlsx` cuya fila 1 es
  «Identificador, Comprador, Mutuaria, Proyecto, Etapa, Creada, En preparación, Por revisar, Escritura lista, En visto
  bueno, Con reparos, Visto bueno dado, En el Conservador, Informe final listo» y una sola fila de datos: «Identificador» =
  `code` de M, «Comprador» «CAMILA ANDREA ROJAS MUÑOZ», «Mutuaria» «Administradora de Mutuos Ejemplo S.A.», «Etapa»
  «Informe final listo» y las 8 columnas de etapa con un texto `AAAA-MM-DD`; y la bitácora de la empresa suma exactamente
  una línea, sin `jobId`, con `by` «admin@prueba.test», `detail` «1 fila» y `action` «reporte exportado» o «lista
  exportada» (P2)
  · **Integración:** documentos — une RF-67 · C11 y C13 con RF-74 · C1, C2, C4 y C18 y RF-75 · C5
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C4 · el Excel filtrado por etapa trae las fechas de cada etapa»
- **C5** · Dado M de C2, la editora en la empresa y `ahora` = mediodía de Santiago del día D · Cuando el admin hace `PATCH
  jobs/<M>` `{ "assignee": <id de la editora> }`, guarda con `PUT jobs/<M>/plazos` el tipo «Certificados del Conservador»
  con fecha D + 7 días y corre `app.tareas.correr(ahora)` con la tarea `vencimientos` pendiente · Entonces `avisos` suma 2
  registros `vencimiento_proximo` para el `uid` de la editora (canales `app` y `correo`) y ninguno para el admin, que creó
  M; la llamada a `enviar` de ese aviso va a «editora@prueba.test» y su texto contiene «Certificados del Conservador», el
  nombre de M y «https://app.prueba/inicio»; y `GET plazos/proximos` del lector trae esa fecha con `dias: 7` y `jobId` M
  · **Integración:** documentos — une RF-67 · C9 y S4 con RF-72 · C6, C9, C11 (tercer caso) y C23
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C5 · el vencimiento avisa al responsable asignado»
- **C6** · Dado M al final de C2 · Cuando el admin crea un enlace con `POST jobs/<M>/seguimiento` y alguien sin cookie pide
  `GET seguimiento/<token>` · Entonces responde 200 con `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`,
  `etapa` «Informe final listo», `proximoPaso` `null`, `operacion` = `code` de M y `etapas` de 8 elementos que empiezan
  con «En preparación» y terminan con «Informe final listo»; y el texto de la respuesta no contiene «CAMILA», «ROJAS»,
  «15.678.234-3», «15678234», «1.650», «@», «123456», «conservador.example» ni el `id` de M
  · **Integración:** permisos — une RF-73 · C2, C3 y S3 (lo que ve quien no tiene cuenta) con RF-67 · C13 y S3 y RF-71 ·
  C20 (la carátula y el enlace del Conservador no salen)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C6 · el seguimiento público muestra la etapa real sin datos personales»
- **C7** · Dado M después de C3, C5 y C6 (con el enlace de C6 y el correo asociado de C2 (4) con su adjunto guardado) y,
  en la misma empresa, un correo `por_asociar` con adjunto «RUT 99.999.999-9» (RF-69 · C10 (b)) · Cuando el admin hace
  `DELETE jobs/<M>` · Entonces responde 200; `GET jobs/<M>` responde 404; `GET seguimiento/<token>` responde 410 con el
  mensaje de RF-73 · C5; el registro del correo asociado ya no está en la colección de correos de RF-69 y su adjunto ya no
  existe en el almacenamiento; el correo `por_asociar` sigue en `GET inbox` y su adjunto sigue; en el almacenamiento ya no
  existen `orgs/<org>/trabajos/<M>` ni la carpeta de entrega de M (la del `deliveredTo` del definitivo, sin el archivo); y
  la bitácora de la empresa ya no tiene líneas con `jobId` M
  · **Integración:** estados — une RF-75 · C6, C8 y S4 con RF-69 · C7 y C10, RF-73 · C5 y C10 y RF-71 · C10 (borrar no
  falla por la copia del borrador que el cierre ya quitó)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C7 · borrar la operación se lleva sus correos, enlaces, archivos y accesos»
- **C8** · Dado otro motor con solo `Date` simulado en `2027-02-10T15:00:00Z`, la operación N creada, leída, revisada y
  generada como M en C2 (1)–(3), con `PATCH` a «en_visto_bueno», un plazo agregado «Póliza CAMILA ANDREA ROJAS MUÑOZ» con
  `PUT jobs/<N>/plazos` y un enlace de seguimiento; y la empresa con `PATCH settings` `{ "retentionMode": "anonimizar",
  "retentionDays": 30 }` · Cuando el lector pide `GET reports/monthly?month=2027-02`, el reloj pasa a
  `2027-03-15T12:00:00Z`, corre `purgeExpired` y el lector vuelve a pedir el reporte · Entonces:
  - antes de la purga `corrections` trae `comprador.profesion` con `jobs: 1`;
  - después, `GET jobs/<N>` responde 200 con `name` = `code` de N, `stage` «en_visto_bueno», `stageHistory` de 4
    elementos con `by: ""`, `anonymizedAt` y `archivedAt`; `JSON.stringify` de N no contiene «CAMILA», «15.678.234-3»,
    «admin@prueba.test» ni «Póliza»; `GET seguimiento/<token>` responde 410;
  - el reporte de `2027-02` trae `total` 1, `byGroup` `[{ group: "Administradora de Mutuos Ejemplo S.A.", total: 1,
    counts }]` con `counts.en_visto_bueno` 1 y las otras 7 etapas en 0, el elemento de `stageTimes` de `en_visto_bueno`
    con `jobs: 1`, y `corrections` `[]`.

  · **Integración:** estados — une RF-75 · C14 y S9 con RF-74 · C7, C8, C9 y S5, RF-72 · C2, RF-73 · C10 y RF-67 · C6
  (anonimizar conserva lo que el reporte cuenta y nada más)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C8 · la operación anonimizada sigue en el reporte mensual sin datos personales»
- **C9** · Dado M en C2 tras leer el cierre (paso (9), antes de aprobarlo) · Cuando se mira el último de `job.comparisons` ·
  Entonces su `configId` es «inscripciones-cbr», su `fileName` es el nombre de CBR, `comprador.nombre`, `comprador.rut` e
  `inmueble.rol` tienen `status` «match» (lo mismo que `tests/informe-final.test.ts:136-141` da a la operación aparte) y
  todas sus claves son campos del cotejo `inscripciones-cbr` del pack
  · **Integración:** estados — une RF-71 · C18 y S10 con RF-68 · C13 y R3 (el nombre al final de la línea del certificado
  calza con la regla de «completo»)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C9 · el cotejo del cierre usa la regla de calce de la tanda»
- **C10** · Dado M generada (C2 (3)), un cotejo suyo `c`, un correo `por_asociar` `i` de la empresa y un enlace vigente `e`
  de M · Cuando se hacen estas llamadas, primero las que deben rechazarse y después las permitidas · Entonces:

  | Llamada | lector | admin de B | sin cookie | permitida |
  |---|---|---|---|---|
  | `PATCH jobs/<M>` `{ "stage": "en_visto_bueno" }` | 403 | 404 | 401 | editora: 200 |
  | `PATCH jobs/<M>` `{ "assignee": <id del lector> }` | 403 | 404 | 401 | admin: 200 |
  | `POST jobs/<M>/closing/process` | 403 | 404 | 401 | — |
  | `POST inbox/<i>/associate` `{ "jobId": <M> }` | 403 | 404 | 401 | — |
  | `DELETE inbox/<i>` | 403 | 404 | 401 | — |
  | `POST jobs/<M>/compare/<c>/reply` `{ "texto": "x" }` | 403 | 404 | 401 | — |
  | `PUT jobs/<M>/plazos` `{ "plazos": [] }` | 403 | 404 | 401 | editora: 200 |
  | `POST jobs/<M>/seguimiento` | 403 | 404 | 401 | editora: 201 |
  | `DELETE jobs/<M>/seguimiento/<e>` | 403 | 404 | 401 | — |
  | `GET jobs/export` | 403 | 200 sin filas de A | 401 | editora: 200 |
  | `GET audit` | 403 (también la editora) | 200 sin líneas de A | 401 | admin: 200 |
  | `PATCH settings` `{ "diasAvisoVencimiento": [3], "retentionMode": "anonimizar", "retentionDays": 730 }` | 403 (también la editora) | — | 401 | admin: 200 |

  - todo 403 trae `{ "error": "Tu rol no permite esta acción" }`;
  - después de las rechazadas y antes de las permitidas: M tiene el mismo `updatedAt`, `stage`, `assignee` y largo de
    `job.audit`; `GET inbox` trae `i`; `GET jobs/<M>/seguimiento` trae `e`; `enviar` no recibió ninguna llamada con
    `asunto` que empiece con «Re: »; y la bitácora de la empresa no suma líneas;
  - el lector recibe 200 en `GET jobs?stage=escritura_lista`, `GET stats`, `GET inbox`, `GET jobs/<M>/compare/<c>/reply`,
    `GET jobs/<M>/plazos`, `GET plazos/proximos`, `GET jobs/<M>/seguimiento` y `GET reports/monthly`.

  · **Integración:** permisos — une RF-67 · C7 y C9, RF-71 · C14, RF-69 · C14, RF-70 · C8, RF-72 · C5 y C7, RF-73 · C8 y C9,
  RF-74 · C5 y C10 y RF-75 · C4 y C11 con RO-118 (rol antes de buscar; lo ajeno, 404)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C10 · roles y empresa en las rutas de la tanda»
- **C11** · Dado `config` y `middleware` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueban con
  `unstable_doesMiddlewareMatch` `/seguimiento/abc`, `/operaciones/por-asociar`, `/operaciones/abc/informe-final`,
  `/operaciones/abc/visto-bueno`, `/reportes`, `/inicio` y `/configuracion`, y sin cookie
  `middleware(new NextRequest("http://localhost/reportes"))` · Entonces `/seguimiento/abc` no se intercepta, todas las demás
  sí, y la última responde con una `location` de ruta `/entrar` y consulta `volver=/reportes`
  · **Integración:** permisos — une RF-73 · C16 (la única pantalla pública) con las pantallas nuevas de RF-69 · C23,
  RF-71 · C29 y RF-74 · C24
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C11 · solo el seguimiento es público»
- **C12** · Dado `pack` y `stats.byStage` `{ en_visto_bueno: 2, en_conservador: 1 }` · Cuando se toma el enlace de cada
  tarjeta de `gruposInicio` (`lib/etapas.ts`), se lee su `etapa` con `URLSearchParams` y se pasa a los filtros de la lista;
  y cuando se toma el enlace del aviso `resumen_mensual` de RF-74 · C12 («https://app.ejemplo.test/reportes?mes=2027-02»)
  · Entonces cada `etapa` es un `value` de las opciones del filtro de RF-67 · C18; `consultaOperaciones` con ella trae
  `stage` igual a ese valor y `consultaExportacion` (`lib/reportes.ts`) con los mismos filtros trae ese `stage` y no trae
  `page` ni `pageSize`; y `mesInicial` con la consulta del enlace del resumen da «2027-02»
  · **Integración:** navegación — une RF-67 · C16, C18, C19 y C24 con RF-74 · C12, C19, C20 y C23 (de Inicio a la lista
  filtrada y a su exportación; del correo mensual a la vista del mes)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C12 · de Inicio a la lista por etapa y del resumen al mes»
- **C13** · Dado la tanda construida · Cuando la prueba lee las fuentes de `capausuario_nicho_juridico/` (por la fuente: el
  nicho no tiene entorno DOM) · Entonces:
  - `pack.inbound.reviewPath` es `/operaciones/{id}/visto-bueno` y `app/(app)/operaciones/[id]/visto-bueno/page.tsx`
    contiene «Enviar respuesta», «Revísalo tú» y «decides cuándo sale»; `app/(app)/operaciones/por-asociar/page.tsx`
    contiene `/visto-bueno`;
  - `components/app/operation-header.tsx` contiene `/informe-final`, `canEdit` y «Responsable», y existe
    `app/(app)/operaciones/[id]/informe-final/page.tsx`;
  - `app/(app)/operaciones/[id]/page.tsx` contiene «Tiempo en cada etapa», «Ir al informe final», `PlazosOperacion` y
    `SeguimientoEnlaces`;
  - `app/(app)/inicio/page.tsx` contiene `gruposInicio` o «Vistos buenos pendientes», `ProximosVencimientos` y
    `/operaciones/`, y una sola vez «No pudimos cargar el resumen»;
  - `app/(app)/operaciones/page.tsx` contiene `etapa`, `consultaExportacion` y `exportJobs`;
  - `components/app/app-sidebar.tsx` contiene `/operaciones/por-asociar` y `href: "/reportes", label: "Reportes"`; existe
    `app/(app)/reportes/page.tsx` y contiene `mesInicial`; `pack.reports.path` es `/reportes` y `pack.plazos.enlace`
    `/inicio`; existe `app/seguimiento/[token]/page.tsx`.

  · **Integración:** navegación — une RF-69 · C21, C23 y C24, RF-70 · C20 y C22, RF-68 · C15, RF-71 · C27 y C34, RF-67 ·
  C21–C25, RF-72 · C23, RF-73 · C19 y C20 y RF-74 · C23–C25 (las pantallas que cambian varios bloques conservan lo de cada
  uno y cada enlace lleva a una pantalla que existe)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C13 · los enlaces de la tanda llevan a pantallas que existen y las pantallas compartidas conservan cada bloque»
- **C14** · Dado `pack` · Cuando se leen juntas sus declaraciones · Entonces trae a la vez: `stages` con los 8 ids de
  RF-67 · C13 y todo `next` es un id de `stages`; el cotejo `visto-bueno` con los 25 campos de RF-68 · C10, `fieldsBy` `{
  catalog: "mutuarias", field: "datosCotejo" }` y `destinatario` «mutuarias.correoVistoBueno» (RF-70 · C19); los campos de
  `mutuarias` de RF-68 · C12; `inbound` de RF-69 · C20, con `compareId` un cotejo del pack, `senderCatalog` un mantenedor del
  pack y cada `templates` una plantilla; `escritura.closing` de RF-71 · C17, con `templateId`, `replaces` y `compare` que
  existen; `plazos` de RF-72 · C23; `reports` de RF-74 · C18 con `groupBy` un mantenedor del pack; y `defaultRetentionDays`
  730 y `anonymizeKeeps` de RF-75 · C20
  · **Integración:** documentos — une las declaraciones del pack de RF-67, RF-68, RF-69, RF-70, RF-71, RF-72, RF-74 y RF-75
  (ningún bloque pisó lo de otro en `lib/pack.ts`)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C14 · el pack final trae lo de cada bloque y sus referencias existen»

*Coherencia de la tanda*
- **C15** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0
  · **Integración:** coherencia — une las suites de los bloques 1–6 con los dos archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- capabase_core/test/integracion-cierre4.test.ts capausuario_nicho_juridico/tests/cierre4-integracion.test.ts ':(exclude).fabrica'`
- **C16** · Dado `RUTAS`, `TAREAS` y `catalogoAvisos` con la tanda construida · Cuando se leen en la prueba y se corre
  `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/solo-lectura.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/tareas-vencimientos.test.ts test/tareas-resumen-mensual.test.ts` ·
  Entonces:
  - las mutaciones con sesión de `RUTAS` contienen `POST jobs/:id/closing/files`, `POST jobs/:id/closing/process`,
    `POST jobs/:id/closing/approve`, `POST inbox/:id/associate`, `DELETE inbox/:id`, `POST jobs/:id/compare/:cotejo/reply`,
    `PUT jobs/:id/plazos`, `POST jobs/:id/seguimiento` y `DELETE jobs/:id/seguimiento/:enlace`; y las rutas sin sesión que
    suma la tanda son exactamente `POST entrada/correo/:secreto` y `GET seguimiento/:token`;
  - `TAREAS.slice(-2)` es `[{ nombre: "vencimientos", frecuencia: "diaria" }, { nombre: "resumen_mensual", frecuencia:
    "diaria" }]` y `catalogoAvisos` trae `vencimiento_proximo` y `resumen_mensual`;
  - el comando termina con código 0, con «C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas
    y equipo responde 402» en verde; `grep -c "toHaveLength(38)" capabase_core/test/solo-lectura.test.ts` imprime `1`
    (hoy `0`: la línea 222 dice `toHaveLength(29)`).

  · **Integración:** coherencia — une RF-71 · C14, RF-69 · C17 y C18, RF-70 · C17 y C18, RF-72 · C5, C8, C12 y C22, RF-73 ·
  C8 y C12 y RF-74 · C11, C14 y C16 con RF-13 (Spec §1.4) y RO-118 (29 + 3 + 2 + 1 + 1 + 2 = 38)
  · **Verifica:** `capabase_core/test/integracion-cierre4.test.ts` › «C16 · rutas, tareas y avisos finales de la tanda», el comando y el `grep`
- **C17** · Dado la tanda construida · Cuando se corren, cada uno en su propia llamada,
  `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` · Entonces en la salida del primero
  las líneas que empiezan con `+` tienen 0 coincidencias, sin distinguir mayúsculas, de `visto bueno`, `conservador`,
  `reparos`, `escritura`, `mutuari`, `informe final`, `comprador`, `inmobiliaria`, `notar[ií]a`, `abogad`, `subsidio` y
  `personer`; y el segundo no imprime nada
  · **Integración:** coherencia — une RF-67 · C26, RF-69 · C19, RF-70 · C25, RF-72 · C21, RF-73 · C11, RF-74 · C17 y RF-75 ·
  C15 sobre todo el núcleo de la tanda, no solo sobre los módulos nuevos (ADR-045)
  · **Verifica:** los dos comandos y su salida
- **C18** · Dado la tanda construida · Cuando se corre
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_juridico/tests/informe-final.test.ts capausuario_nicho_juridico/lib/segundo-comprador.test.ts ':(exclude).fabrica'` ·
  Entonces no imprime nada
  · **Integración:** coherencia — une RF-71 · C22 (las operaciones de informe final aparte siguen abriendo) con RF-68 · C13
  («pasan sin cambios»), medido sobre la tanda entera
  · **Verifica:** el comando y su salida vacía

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-cierre4.test.ts` y
`pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre4-integracion.test.ts`.

Camino de error: C6 y C7 (410 del enlace vencido o borrado), C10 (403, 404 y 401 con los textos del núcleo), C11
(redirección a `/entrar`). Regla D: este bloque no agrega botones; la de cada pantalla la fija su RF.

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `LocalGateway`, `fetch` simulado y el correo
  doble, con datos inventados o de `muestras/`; nunca la base, el bucket, Brevo ni un correo reales. **Irreversible con
  código real, en la tanda:** correos a terceros (respuesta del visto bueno RF-70, vencimientos RF-72, resumen mensual
  RF-74, aviso del correo recibido RF-69 según las preferencias), borrados (descartar y limpieza de 30 días RF-69, anular
  RF-73, baja, purga y anonimización RF-75, la copia del borrador que quita el cierre RF-71). Este bloque solo agrega, si
  falta, los datos de origen del correo dentro del cotejo (direcciones de la mutuaria, que se borran con la operación,
  C7). Sin orquestador.
- **Riesgo de seguridad:** C10 fija rol, empresa y sesión en las rutas nuevas; C11, que solo el seguimiento es público;
  C6, que la vista pública no trae datos personales ni del Conservador; C1, que el destinatario lo decide el servidor y que
  el secreto de la ruta no vuelve en ninguna respuesta.
- **Nivel esperado: alto.** Lo suben, en la tanda, `capabase_core/src/engine/**`, `src/api/**`, `src/tareas/**` y
  `src/avisos/**` (`riesgo.reglas_proyecto` de `factory.config.json`) y `capausuario_nicho_juridico/middleware.ts` (RF-73,
  middleware de autenticación). Este bloque toca pruebas (bajo) y, solo si falta, `capabase_core/src/entrada/**` y
  `capabase_core/src/engine/capabase.ts` (alto). Sin auto-merge.
- **Reparto entre hermanas (para el director; técnico, no de producto):** (a) `01-spec-RF-72.md` §4 y `01-spec-RF-73.md` §4
  no listan `capabase_core/test/solo-lectura.test.ts`, y `01-spec-RF-72.md` §4 tampoco `capabase_core/test/avisos-catalogo.test.ts`,
  que comparan listas exactas: sin ellos, el gate de los bloques 4 y 5 queda rojo; (b) `01-spec-RF-72.md` C8 y C12 fijan el
  último lugar de `TAREAS` y 24 eventos, que `01-spec-RF-74.md` C11 y C14 cambian sin listar `tareas-vencimientos.test.ts`:
  el gate del bloque 6 queda rojo. Lo sano es sumar esas filas a las specs de los bloques 4, 5 y 6 antes de construirlos;
  las filas condicionales de §4 lo cubren al final si no se hizo. Si el candado niega tocar la prueba de un bloque
  anterior, queda como pendiente para `<responsable>`.
- **S1** · Las pruebas del núcleo van en `capabase_core/test/` y las del nicho en `tests/` (gana la skill `reglas-proyecto`
  sobre la prueba co-ubicada de `spec-factory`; se reporta), como en la tanda #65.
- **S2** · El rastro de cada paso es `job.audit` (etapas, cotejo, respuesta, cierre, plazos, enlaces), la bitácora de la
  empresa (accesos, exportación, ajustes), `avisos` y `tareas_corridas` (skill `plataforma-datos`: no hay otra tabla).
- **S3** · Con lo que construyen los bloques, el correo recibido, la respuesta, la carátula y el informe definitivo no
  mueven la etapa (RF-67 §3 SÍ: avance por `status`; RF-71 §3 SÍ (b): el cierre no cambia `job.status`); en C2 esas etapas
  las cambia la persona. Si P1 se responde distinto, C2 se rehace con la respuesta.
- **S4** · M y N salen de las muestras ficticias, coherentes entre sí (`scripts/generar-muestras.mjs`): el Borrador trae
  la diferencia de `credito.monto` (RF-68 · C13) y CBR los datos de inscripción de RF-71 · C18–C19.
- **S5** · Si un bloque quedó parcial o bloqueado, sus criterios de aquí quedan en rojo y se informan como de ese bloque;
  este bloque solo construye las filas condicionales de §4.
- **S6** · Los `envios` de RF-70 viven en el cotejo del trabajo: salen con la baja (C7) y con la anonimización
  (`comparisons` vacío, RF-75 · C14).
- **S7** · En C8 solo se simula `Date` (los temporizadores siguen reales), para que la lectura y la generación en segundo
  plano terminen.
- **Choque reportado (skill contra issue):** el issue pide no dejar preguntas de producto; la skill `spec-factory` §Tanda
  dice que INT-1 no agrega comportamiento y que la regla que falta para unir dos bloques es una pregunta. Gana la skill:
  P1 a P3 van con «Bloquea: no» y el alcance no las construye.
- **Comandos sin correr:** este redactor no tiene consola en esta pasada; los `grep` y `git diff` de C15–C18 siguen la forma
  de los que ya usan las specs hermanas (`01-spec-RF-67.md` C26, `01-spec-RF-71.md` C22) y el probador los corre antes de
  construir. Lo medido con Grep: `toHaveLength(29)` en `solo-lectura.test.ts:222` y `EVENTOS` en
  `avisos-catalogo.test.ts:68`.

## 7. Preguntas abiertas
- P1 · ¿Qué hecho registrado mueve solo cada etapa: el correo de visto bueno cotejado → «En visto bueno», la respuesta
  enviada → «Visto bueno dado» si todo calza o «Con reparos» si no, la carátula guardada → «En el Conservador» y el informe
  definitivo → «Informe final listo»? Hoy ninguno: las cambia la persona (S3). · **Bloquea:** no · **Se resuelve con:**
  Spec §1.14 RF-67 («La etapa solo avanza por un hecho registrado o por una persona»); `01-spec-RF-67.md` §3 NO,
  `01-spec-RF-70.md` S8 y `01-spec-RF-71.md` §6.
- P2 · ¿La línea de bitácora de la exportación a Excel dice «reporte exportado» (`01-spec-RF-74.md` C4) o «lista
  exportada» (`01-spec-RF-75.md` C5)? Las dos están en el bloque 6 y no pueden cumplirse juntas; C4 de aquí acepta
  cualquiera de las dos, pero exige una sola línea. · **Bloquea:** no (para esta spec; el bloque 6 necesita la respuesta)
  · **Se resuelve con:** Spec §1.14 RF-75 («registra también … exportar documentos»), sin texto fijo; skill
  `reglas-proyecto` §Mensajes.
- P3 · ¿El aviso del visto bueno recibido (`trabajo_listo`, RF-69 · S6) va al responsable asignado de RF-67, como el de
  vencimientos (RF-72 · S3), o a quien creó la operación, como dice hoy su spec? · **Bloquea:** no · **Se resuelve con:**
  Spec §1.14 RF-69 («se avisa», sin destinatario) y RF-67 («responsable asignado»).

## 8. Fuera de la Spec
- Nada nuevo: P1 cabe en RF-67 («hecho registrado») y P2 y P3 son textos y destinatarios que la Spec no fija.
