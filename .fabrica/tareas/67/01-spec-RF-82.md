# Spec · tarea 67 · RF-82 · Correcciones que se repiten

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 5 de 8 (con RF-81)

## 1. Objetivo
Cuando una misma persona corrige tres veces, en la revisión de datos, el mismo valor leído de un campo por el mismo valor
nuevo, la app le propone guardarlo como equivalencia de la empresa. Si la acepta, las lecturas futuras de la empresa
aplican ese reemplazo con origen «equivalencia», que se ve en la revisión y se puede corregir. El núcleo lo resuelve de
forma genérica: excluye RUT, montos y fechas por tipo, y el pack nombra los demás campos excluidos. El nicho jurídico
excluye nombres, deslindes y superficies, y muestra la propuesta y el origen en la revisión.

## 2. Contexto (fuentes)
- Spec §1.15 · RF-82 (requisito completo). Spec §1.13 · RN-12 (solo datos ficticios en las pruebas). Spec §1.1 · RF-13
  (cuenta suspendida, solo lectura) y RF-01 (acceso filtrado por empresa). Spec §1.13 · RF-65 (origen y confianza por
  dato: la equivalencia conserva la cita del dato leído). Sin ⚠ en el mapa para RF-82 (`docs/brain/spec-mapa.md:135`;
  recepción, «Sin ⚠»).
- ADR-045 (núcleo sin términos del rubro) · ADR-010 (nada se aprueba sin una persona: la equivalencia no confirma ni
  aprueba nada).
- RO-106 (los tres almacenes cumplen el mismo contrato) · RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de
  buscar o escribir) · RO-110 (cuerpo JSON con sesión: resto conocido de `body()`) · RO-99 (las pruebas que fijan rutas o
  listas van en §4).
- Skills de proyecto: `reglas-proyecto` §Mensajes, §Regla D y riesgo alto de `src/engine/**` y `src/api/**`; `stack-app`
  (primitivas existentes, variables de tema, 375 px); `plataforma-datos` (no hay tabla de auditoría propia: el rastro es
  `org_audit`).
- Issue #67, Notas (issue.md:16): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»,
  «Sin dependencias nuevas», «Lo genérico va en el núcleo sin términos del rubro (ADR-045)».
- **Specs hermanas:** `01-spec-RF-81.md` (mismo bloque) toca `types.ts`, `capabase.ts`, `handler.ts`, `rutas.ts`,
  `client.ts`, `CONTRATO-UI.md` y `solo-lectura.test.ts`, y su C19 cuenta las rutas de RF-82. `01-spec-RF-80.md` toca
  la página de revisión (vista previa nocturna). Un Grep de `→ #67` en `.fabrica/tareas/` no trae nada para RF-82.
- **Premisa medida (FA-48, 25-dic-2026):** no existe nada de RF-82.
  - Orígenes de un dato: `FieldOrigin = "ai" | "heuristic" | "catalog" | "user" | "default"` (`capabase_core/src/types.ts:64`).
  - Una corrección pasa por `reviewFields` (`capabase_core/src/engine/capabase.ts:2239-2300`). Pide cuenta activa y rol
    editor (`:2240-2241`). Al cambiar un valor guarda `history` y deja `origin: "user"` (`:2258-2265`). La respuesta es el
    `Job` (`PATCH jobs/:id/fields`, `capabase_core/src/api/handler.ts:673`).
  - Toda lectura, la principal y la del cierre, pasa por `extractFields` (`capabase.ts:2116`, `:2391`, cuerpo en
    `:2150-2217`). Una corrección previa de la persona prevalece (`:2199-2200`). `provenance` calcula página y nivel del
    dato leído (`:2202`). Un dato que no viene de una persona ni de un mantenedor pide confirmación si es dudoso (`:2211`).
  - Las colecciones de empresa se abren con `this.store.paraEmpresa(orgId).collection(...)` (`capabase.ts:405-413`).
    Postgres guarda toda colección en una sola tabla genérica (`capabase_core/src/store/postgres-store.ts:75-86`), así
    que una colección nueva no cambia los almacenes.
  - `aislamiento.test.ts:41` lista las colecciones por empresa (`POR_EMPRESA`) y `:440-455` las rutas con sesión
    (`CON_SESION`). Los casos se cargan de `test/aislamiento/casos-*.ts` (`:198-200`).
  - `solo-lectura.test.ts:227` solo cuenta los grupos `jobs`, `catalogs`, `templates`, `team` e `inbox`, y `:239` fija 38
    mutaciones.
  - `deleteOrg` borra colección por colección (`capabase.ts:3066-3096`).
  - La pantalla de revisión del jurídico guarda con `api.reviewFields` (`capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx:146-153`).
    `OriginBadge` no tiene caso para un origen nuevo (`capausuario_nicho_juridico/components/review/field-row.tsx:37-78`).
  - El pack genérico no tiene campos (`capausuario_nicho_generico/lib/pack.ts:22`, `fields: []`).

## 3. Alcance
**SÍ**
- Núcleo, configuración: `Pack.equivalences?` = `{ exclude: string[] }`. Sin el campo, no se cuenta, no se propone ni se
  aplica nada. Con él, un campo es elegible si su tipo no es `rut`, `money` ni `date` y su clave no está en `exclude`.
- Núcleo, conteo: en `reviewFields`, un cambio cuenta si:
  - el campo es elegible;
  - el valor anterior es leído (`origin` `ai` o `heuristic`) y no nulo;
  - el valor nuevo no es nulo y es distinto del anterior.

  Cada cambio que cuenta suma el trabajo, sin repetir, al registro de la colección de empresa `equivalencias` con la
  clave persona, campo, valor leído y valor nuevo. Al llegar a 3 trabajos, el registro pasa de `contando` a `propuesta`.
  La respuesta de `PATCH jobs/:id/fields` no cambia.
- Núcleo, propuestas:
  - `GET equivalences` (solo sesión) devuelve `{ proposals }` con las de la persona de la sesión en `propuesta`, cuyo
    campo sigue elegible y sin una `aceptada` igual (S6);
  - `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss` piden cuenta activa y rol editor antes de buscar.
    Dejan el registro en `aceptada` o `descartada` y escriben una línea en la bitácora de la empresa, sin valores.
- Núcleo, aplicación: en `extractFields`, un dato leído no nulo de un campo elegible, igual al valor leído de una
  equivalencia `aceptada` de la empresa para ese campo, toma el valor nuevo con `origin: "equivalence"` y
  `equivalence: { id, from }`. Conserva la cita, el archivo, la página y el nivel de la lectura. Una corrección de la
  persona sigue prevaleciendo.
- Núcleo, errores: 403, 404 y 409, con sus textos (C10). Ninguno escribe.
- Núcleo, baja de la empresa: `deleteOrg` borra también sus `equivalencias`.
- SDK: `api.equivalenceProposals()`, `api.acceptEquivalence(id)` y `api.dismissEquivalence(id)`.
  `capabase_core/docs/CONTRATO-UI.md` suma las tres filas.
- Pack jurídico: `equivalences.exclude` con los nombres, los deslindes y las superficies (S3).
- Revisión de datos (jurídico):
  - el bloque «Correcciones que se repiten» muestra las propuestas, con «Guardar equivalencia» y «Descartar» (Regla D);
  - un dato con origen equivalencia muestra la insignia «Equivalencia de la empresa» y el valor que se leyó.
- Rutas en `RUTAS` con sesión, su caso de aislamiento y la tabla de solo lectura (RO-118, RO-99).

**NO**
- Una pantalla para listar, editar o borrar las equivalencias guardadas (S5, P2).
- Sumar las equivalencias a `GET org/export`.
- Aplicar una equivalencia a trabajos ya leídos sin volver a leerlos, o volver a leerlos solos.
- Comparar valores parecidos (mayúsculas, tildes, espacios): solo valores canónicos iguales (S2).
- Contar correcciones de valores que vienen de un mantenedor, de un valor por defecto, de otra corrección o de una
  equivalencia (S2).
- Cambiar la respuesta de `PATCH jobs/:id/fields`, el reporte mensual de correcciones (`MonthlyReport.corrections`,
  RF-74, en `dev`) o las reglas de confirmación y aprobación.
- La lectura nocturna (RF-80, bloque 4 de esta tanda · Spec §1.15) y la cola (RF-79, bloque 1 de esta tanda · Spec §1.15):
  aquí solo se toca `extractFields`, por donde pasan las dos.
- Tocar el nicho genérico: su pack no tiene campos ni declara `equivalences`.
- Dependencias nuevas, cambios a los almacenes (`store/**`) o refactorizar `capabase.ts` y la pantalla de revisión.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `FieldOrigin` suma `"equivalence"`; `FieldState.equivalence?`; `Pack.equivalences?`; `FieldEquivalence` (registro) y `EquivalenceProposal` |
| `capabase_core/src/engine/equivalencias.ts` | crear | funciones puras: umbral 3, tipos excluidos, campo elegible, id del registro, cambio que cuenta y aplicación a un estado (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | conteo en `reviewFields`; aplicación en `extractFields`; `equivalenceProposals`, `acceptEquivalence` y `dismissEquivalence`; borrado en `deleteOrg` |
| `capabase_core/src/api/handler.ts` | modificar | `GET equivalences`, `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss` |
| `capabase_core/src/api/rutas.ts` | modificar | las tres filas `emp(...)` |
| `capabase_core/src/client.ts` | modificar | `api.equivalenceProposals`, `api.acceptEquivalence` y `api.dismissEquivalence` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | las tres filas de las rutas nuevas |
| `capabase_core/test/equivalencias.test.ts` | crear | C1–C10, C13 y C14 |
| `capabase_core/test/aislamiento/casos-equivalencias.ts` | crear | caso `propio` de `GET equivalences`, casos `ajeno` de las dos rutas `POST`, `sembrar` y `fotoA` (C11) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `POR_EMPRESA` suma `equivalencias` y `CON_SESION` suma las tres rutas (C11, RO-99) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | `GRUPOS` suma `equivalences`; la tabla y el conteo suman las dos rutas `POST` (C12) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `equivalences: { exclude: [...] }` (C15) |
| `capausuario_nicho_juridico/tests/equivalencias.test.ts` | crear | C15 y C16 |
| `capausuario_nicho_juridico/components/review/field-row.tsx` | modificar | caso `"equivalence"` de `OriginBadge` y la línea del valor leído (C17) |
| `capausuario_nicho_juridico/components/review/equivalence-proposals.tsx` | crear | bloque de propuestas con sus botones (C18–C20) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | monta `equivalence-proposals.tsx` y lo vuelve a leer tras guardar una corrección (C18) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos del núcleo**, inventados (RN-12):
- Empresa «Estudio Prueba», con:
  - la editora `editora@prueba.test` (rol editor);
  - el editor `editor2@prueba.test` (rol editor);
  - la admin `admin@prueba.test`;
  - el lector `lector@prueba.test`.
- El pack de prueba tiene estos campos, todos con alias para el lector local, y la plantilla fija `doc` con revisión
  obligatoria que los lee:
  - `cliente.profesion` («Profesión», `text`, alias «Profesión»);
  - `cliente.nombre` («Nombre», `text`, alias «Nombre»);
  - `cliente.rut` («RUT», `rut`, alias «RUT»);
  - `precio` («Precio», `money`, alias «Precio»);
  - `fecha` («Fecha», `date`, alias «Fecha»).

  El pack declara `equivalences: { exclude: ["cliente.nombre"] }`.
- «Un trabajo leído» es un trabajo nuevo de `doc` con el archivo `ficha.txt`, con las líneas «Profesión: ING
  COMERCIAL», «Nombre: Persona Inventada», «RUT: 11.111.111-1», «Precio: 2400» y «Fecha: 01-02-2026». Se procesa con
  el lector local (sin IA configurada) y queda en `pendiente_revision`, con `cliente.profesion` = «ING COMERCIAL» y
  `origin: "heuristic"`.
- «Corregir» es `reviewFields(<sesión>, <trabajo>, { "cliente.profesion": { value: "Ingeniero comercial" } })`.

**Del cambio**

*Conteo y propuesta*
- **C1** · Dado tres trabajos leídos · Cuando la editora corrige en el primero, en el segundo y en el tercero ·
  Entonces:
  - tras la primera y la segunda corrección, `GET equivalences` con su sesión responde 200 con `{ proposals: [] }`;
  - tras la tercera, responde 200 con `{ proposals: [{ id, field: "cliente.profesion", label: "Profesión", from: "ING
    COMERCIAL", to: "Ingeniero comercial" }] }`;
  - la colección de empresa `equivalencias` tiene un solo registro, con `status: "propuesta"`, el `userId` de la editora
    y `jobIds` = los ids de los tres trabajos en orden de corrección.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C1 · tres correcciones iguales proponen la equivalencia»
- **C2** · Dado tres trabajos leídos · Cuando se corrige en cada uno, con una variante por caso:
  - (a) la editora corrige en el primero y el segundo, y `editor2` en el tercero;
  - (b) la tercera corrección de la editora pone «Ing. comercial»;
  - (c) en el tercero, la editora primero pone «Contador» y luego «Ingeniero comercial»;
  - (d) en el tercero, el archivo no trae «Profesión:» (valor leído nulo) y la editora escribe «Ingeniero comercial».

  · Entonces `GET equivalences` de la editora y de `editor2` responde `{ proposals: [] }` en los cuatro casos, y ningún
  registro de `equivalencias` queda en `propuesta`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C2 · solo cuenta la misma persona, desde el valor leído y hacia el mismo valor nuevo»
- **C3** · Dado tres trabajos leídos · Cuando la editora corrige en cada uno `cliente.rut` a «22.222.222-2», `precio` a
  «2500», `fecha` a «2026-03-01» y `cliente.nombre` a «Otra Persona» · Entonces `equivalencias` no tiene ningún
  registro con esos campos y `GET equivalences` responde `{ proposals: [] }`. Con un pack igual pero sin `equivalences`,
  tres correcciones de `cliente.profesion` no dejan ningún registro en `equivalencias`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C3 · RUT, montos, fechas y campos excluidos nunca cuentan»

*Aceptar y aplicar*
- **C4** · Dado la propuesta de C1 · Cuando la editora llama a `POST equivalences/<id>/accept` · Entonces:
  - responde 200 con `{ id: <id>, status: "aceptada" }`;
  - el registro queda con `status: "aceptada"`, `decidedBy: "editora@prueba.test"` y `decidedAt` (instante ISO);
  - la bitácora de la empresa (`org_audit`) suma `{ by: "editora@prueba.test", action: "equivalencia guardada",
    detail: "Profesión" }`, sin «ING COMERCIAL» ni «Ingeniero comercial»;
  - `GET equivalences` responde `{ proposals: [] }`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C4 · aceptar guarda la equivalencia de la empresa»
- **C5** · Dado la equivalencia aceptada de C4 · Cuando se lee un trabajo nuevo · Entonces `fields["cliente.profesion"]`
  queda así:
  - `value: "Ingeniero comercial"`, `origin: "equivalence"` y `equivalence: { id: <id>, from: "ING COMERCIAL" }`;
  - `sourceFileId` es el de `ficha.txt` y `quote` contiene «ING COMERCIAL».

  Además:
  - un trabajo leído con «Profesión: CONTADOR» queda con `value: "CONTADOR"` y `origin: "heuristic"`;
  - el trabajo leído antes de aceptar conserva su valor hasta que se vuelve a procesar;
  - al volver a procesarlo, toma la equivalencia, salvo si su `cliente.profesion` ya tenía `origin: "user"`, que se
    conserva.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C5 · las lecturas futuras aplican la equivalencia con su origen»
- **C6** · Dado un trabajo con el dato de C5 · Cuando la editora corrige `cliente.profesion` a «Ingeniera comercial» ·
  Entonces el dato queda con `origin: "user"` y `history` suma `{ from: "Ingeniero comercial", to: "Ingeniera
  comercial" }`. Esa corrección no crea ni suma ningún registro en `equivalencias`, porque el valor anterior no es leído.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C6 · el dato con equivalencia se corrige como cualquier otro»
- **C7** · Dado la equivalencia aceptada de C4 · Cuando un dato aplicado queda dudoso según la regla de hoy (confianza bajo
  0,7 o nivel «bajo») · Entonces `requiresConfirmation` es `true` y `confirmed` es `false`. La equivalencia no confirma
  ni aprueba nada (ADR-010).
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C7 · la equivalencia no confirma el dato»

*Descartar y reemplazar*
- **C8** · Dado la propuesta de C1 · Cuando la editora llama a `POST equivalences/<id>/dismiss` · Entonces:
  - responde 200 con `{ id: <id>, status: "descartada" }`;
  - `org_audit` suma `{ action: "equivalencia descartada", detail: "Profesión" }`;
  - `GET equivalences` responde `{ proposals: [] }`;
  - un trabajo leído después conserva «ING COMERCIAL» con `origin: "heuristic"`.

  Tres correcciones más iguales de la editora en trabajos nuevos no vuelven a proponerla: el registro sigue en
  `descartada`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C8 · una propuesta descartada no vuelve»
- **C9** · Dado la equivalencia aceptada de C4 y una propuesta de `editor2` de «ING COMERCIAL» a «Ingeniera comercial»
  en `cliente.profesion` · Cuando `editor2` la acepta · Entonces su registro queda `aceptada`, el de C4 queda `descartada`,
  y el siguiente trabajo leído toma «Ingeniera comercial». Además, una propuesta de `editor2` igual a la aceptada de C4
  (mismo campo, valor leído y valor nuevo) no aparece en su `GET equivalences`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C9 · una sola equivalencia aceptada por campo y valor leído»

*Errores* (en todos: los registros de `equivalencias` y `org_audit` quedan iguales a los de antes)
- **C10** · Dado la propuesta de C1 · Cuando se llama a `POST equivalences/<id>/accept`:
  - (a) con el lector;
  - (b) con `editor2`, de la misma empresa, sobre la propuesta de la editora;
  - (c) con la editora, con `eqv_inventada`;
  - (d) con la editora, sobre la misma propuesta ya aceptada o ya descartada.

  · Entonces:
  - (a) responde 403 con `{ error: "Tu rol no permite esta acción" }`;
  - (b) y (c) responden 404 con `{ error: "No encontramos lo que buscas" }`;
  - (d) responde 409 con `{ error: "Esta propuesta ya se respondió." }`.

  `POST equivalences/<id>/dismiss` responde igual en los cuatro casos. El lector recibe 200 con `{ proposals: [] }` en
  `GET equivalences`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C10 · rol, propuesta ajena, inexistente o ya respondida»

*Rutas, solo lectura y baja*
- **C11** · Dado `RUTAS` y la matriz de aislamiento · Cuando corre `capabase_core/test/aislamiento.test.ts` · Entonces:
  - `GET equivalences`, `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss` están en `RUTAS` y en
    `CON_SESION` con `sesion: true`;
  - `capabase_core/test/aislamiento/casos-equivalencias.ts` trae un caso `propio` de lectura para el `GET` y un caso
    `ajeno` para cada `POST`;
  - con la sesión de la empresa B sobre la propuesta sembrada de A, los dos `POST` responden 404 y la foto de A (con sus
    `equivalencias`) no cambia;
  - `POR_EMPRESA` incluye `equivalencias`.
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` en verde
- **C12** · Dado una cuenta suspendida · Cuando corre la prueba de solo lectura · Entonces la lista de mutaciones llamadas
  incluye `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss`, con id `eqv_inventada`. Las dos responden 402
  con el cuerpo de las demás mutaciones y no escriben. El conteo es 2 más que el que dejen los bloques 1 a 4 y RF-81
  (hoy 38).
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts` en verde, con `equivalences`
  en `GRUPOS` y las dos rutas en su tabla
- **C13** · Dado dos empresas, cada una con un registro en `equivalencias` · Cuando la admin de la primera da de baja su
  empresa (`deleteOrg`) · Entonces `equivalencias` ya no tiene registros de la primera y conserva el de la segunda.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C13 · la baja de la empresa borra sus equivalencias»

*Rubro*
- **C14** · Dado el módulo nuevo del núcleo · Cuando la prueba lee la fuente de `capabase_core/src/engine/equivalencias.ts`
  y busca `/notar|escritura|mutuari|conservador|abogad|comprador|deslinde|superficie|profesi/i` · Entonces no hay
  coincidencias (ADR-045).
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C14 · sin términos del rubro en lo común», y
  `rg -n -i -g '!.fabrica' 'notar|escritura|mutuari|conservador|abogad|comprador|deslinde|superficie|profesi' capabase_core/src/engine/equivalencias.ts`
  sin salida

*Pack jurídico*
- **C15** · Dado el pack jurídico · Cuando la prueba lo lee · Entonces `equivalences.exclude`, ordenado, es igual a la
  lista ordenada de S3. Además:
  - cada clave de la lista existe en `pack.fields`;
  - `comprador.profesion`, `comprador2.profesion` y `fiador.profesion` no están en la lista, y su tipo no es `rut`,
    `money` ni `date`.
  · **Verifica:** `capausuario_nicho_juridico/tests/equivalencias.test.ts` › «C15 · nombres, deslindes y superficies excluidos»
- **C16** · Dado la app con el pack jurídico y tres operaciones de escritura leídas con el lector local, cada una con un
  insumo inventado `orden.txt` con las líneas «Profesión: ING. COMERCIAL» y «Nombre: Persona Inventada» · Cuando la
  editora corrige en cada una:
  - `comprador.profesion` a «ingeniero comercial»;
  - `comprador.nombre` a «Persona Corregida».

  · Entonces:
  - `GET equivalences` trae una sola propuesta, la de `comprador.profesion` con `label` «Profesión u oficio»;
  - tras aceptarla, una cuarta operación leída queda con `comprador.profesion` = «ingeniero comercial» y
    `origin: "equivalence"`, y `comprador.nombre` sigue leído («Persona Inventada»).
  · **Verifica:** `capausuario_nicho_juridico/tests/equivalencias.test.ts` › «C16 · la profesión corregida tres veces se vuelve equivalencia»

*Pantalla de revisión* (el nicho no monta componentes con vitest: no hay `*.test.tsx` en `capausuario_nicho_juridico/`;
se mide por la fuente y las capturas del PR)
- **C17** · Dado un dato con `origin: "equivalence"` · Cuando se ve su fila en la revisión · Entonces muestra la insignia
  «Equivalencia de la empresa» y la línea «Se leyó «<equivalence.from>» y se aplicó la equivalencia de la empresa.». La
  fila sigue editable con rol de edición y conserva «Ver cita».
  · **Verifica:** `rg -n -g '!.fabrica' 'case "equivalence"|Equivalencia de la empresa|se aplicó la equivalencia de la empresa' capausuario_nicho_juridico/components/review/field-row.tsx`
  da los tres patrones
- **C18** · Dado la revisión de una operación con rol de edición y una propuesta en `GET equivalences` · Cuando se abre la
  página, o se guarda una corrección de valor · Entonces el componente llama a `api.equivalenceProposals()` y muestra el
  bloque «Correcciones que se repiten». Cada propuesta dice:
  - «Corregiste tres veces «<from>» por «<to>» en <label>.»;
  - «Guárdalo como equivalencia de la empresa y se aplicará en las próximas lecturas.»;
  - los botones «Guardar equivalencia» y «Descartar».

  Sin propuestas, con rol lector o si la lectura falla, el bloque no aparece, y nunca dice que no hay propuestas.
  · **Verifica:** `rg -n -g '!.fabrica' 'Correcciones que se repiten|Corregiste tres veces|Guárdalo como equivalencia de la empresa|Guardar equivalencia|Descartar|equivalenceProposals' capausuario_nicho_juridico/components/review/equivalence-proposals.tsx`
  da los seis patrones; `rg -n -g '!.fabrica' 'equivalence-proposals' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx'`
  da al menos 1; una lectura muestra que la página lo vuelve a leer tras un `api.reviewFields` con `value` que terminó
  bien
- **C19** · Dado una propuesta a la vista · Cuando la persona pulsa «Guardar equivalencia» o «Descartar» · Entonces:
  - en vuelo, el botón pulsado dice «Guardando…» o «Descartando…» (U+2026), y los dos botones quedan deshabilitados;
  - si sale bien, la propuesta desaparece y aparece el aviso «Equivalencia guardada. Se aplicará en las próximas
    lecturas.» o «Propuesta descartada.»;
  - si falla, los botones vuelven a su texto habilitados y el mensaje del servidor (por ejemplo el 409 de C10) se muestra
    en un `Alert` junto a la propuesta, sin texto técnico (`errorMessage`; skill `reglas-proyecto` §Regla D y
    §Mensajes).
  · **Verifica:** `rg -n -g '!.fabrica' 'Guardando…|Descartando…|Equivalencia guardada\. Se aplicará en las próximas lecturas\.|Propuesta descartada\.|acceptEquivalence|dismissEquivalence|errorMessage|Alert|disabled=' capausuario_nicho_juridico/components/review/equivalence-proposals.tsx`
  da los nueve patrones, con `disabled=` ligado al estado en vuelo
- **C20** · Dado el bloque de C18 a 375 px · Cuando se mira · Entonces no se desborda en horizontal: botones en
  `flex-wrap` y valores con quiebre de línea (`break-words`). Usa solo las primitivas de `components/ui/` y los colores
  del tema.
  · **Verifica:** `rg -n -g '!.fabrica' 'flex-wrap|break-words' capausuario_nicho_juridico/components/review/equivalence-proposals.tsx`
  da los dos; `git diff origin/dev...HEAD -- capausuario_nicho_juridico/components/review/equivalence-proposals.tsx capausuario_nicho_juridico/components/review/field-row.tsx ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`;
  el ancho se mira en las capturas del PR a 375 px

*SDK y contrato*
- **C21** · Dado el SDK y el contrato de la interfaz · Cuando se leen · Entonces `client.ts` define
  `equivalenceProposals`, `acceptEquivalence` y `dismissEquivalence`, contra `/equivalences`,
  `/equivalences/<id>/accept` y `/equivalences/<id>/dismiss`. `CONTRATO-UI.md` tiene una fila por cada una de las tres
  rutas, con su rol.
  · **Verifica:** `rg -n -g '!.fabrica' 'equivalenceProposals|acceptEquivalence|dismissEquivalence' capabase_core/src/client.ts`
  da los tres; `rg -n -g '!.fabrica' 'equivalences' capabase_core/docs/CONTRATO-UI.md` da al menos 3 líneas

**Camino de error:** C10 cubre el 403, el 404 y el 409 con sus textos, sin escribir. C12 cubre el 402 con la cuenta
suspendida. En pantalla está el `Alert` de la propuesta (C19), y una lectura fallida de las propuestas no inventa un
resumen (C18). **Regla D:** «Guardando…» y «Descartando…», con los dos botones deshabilitados en vuelo. Aceptar no
envía ni aprueba nada, y el dato aplicado queda visible y corregible (C5–C7): no pide un diálogo aparte (ADR-010).

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - Escribe en la base:
    - un registro de `equivalencias` por cada corrección que cuenta (alta o suma de un trabajo);
    - el cambio de estado al aceptar o descartar, con su línea en `org_audit`;
    - el valor aplicado en los datos del trabajo al leer.

    No escribe en el orquestador ni envía nada.
  - Una equivalencia aceptada cambia los valores de las lecturas futuras de toda la empresa. Lo acotan cuatro cosas:
    - el origen y el valor leído quedan a la vista (C17);
    - el dato se corrige como cualquier otro (C6);
    - las reglas de confirmación no cambian (C7);
    - nada se genera sin la aprobación de RN-11.

    No hay forma de borrar una equivalencia aceptada desde la app (P2). Sí se puede reemplazar por otra (C9).
  - Un registro guarda el valor leído y el valor nuevo, por ejemplo un domicilio, porque la Spec no lo excluye. Nunca
    guarda nombres, RUT, montos, fechas, deslindes ni superficies, por tipo o por la lista del pack. No vence con la
    retención del trabajo (RF-75), y se borra con la baja de la empresa (C13) (P3).
  - Dos correcciones simultáneas de la misma clave pueden leer el registro a la vez. El id del registro sale de la clave
    (empresa, persona, campo, valor leído y valor nuevo), así que las dos apuntan al mismo registro. Es un riesgo
    conocido y menor: a lo más se pierde una suma y la propuesta llega una corrección más tarde.
  - Las pruebas usan almacenes de prueba, datos inventados y el lector local, nunca la base de producción.
- **Seguridad:**
  - rol antes de buscar el registro (RO-118);
  - lo de otra empresa y lo de otra persona de la misma empresa responden 404, sin revelar si existe (`paraEmpresa`);
  - la bitácora y los errores no llevan valores;
  - el cuerpo de los `POST` es vacío.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/api/**` (skill
  `reglas-proyecto` §Qué mira cada agente; `riesgo.reglas_proyecto` de `factory.config.json`). No hay archivo de
  despliegue ni variable nueva. Tocar `store/**`, `railway.json` o el middleware lo mantendría alto y sería un hallazgo.
- **S1 · «Una persona corrige tres veces»** = la misma persona (`userId`) en tres trabajos distintos de la empresa. Es la
  lectura literal de RF-82 y el supuesto más simple (issue.md:16). Correcciones de personas distintas no se suman
  (C2 a).
- **S2 · «El mismo valor leído … por el mismo valor nuevo»:**
  - el valor anterior tiene `origin` `ai` o `heuristic` y no es nulo;
  - el nuevo no es nulo;
  - los dos se comparan como valores canónicos (`normalizeValue`), con igualdad exacta.

  No cuentan los valores que vienen de un mantenedor (`catalog`), de un valor por defecto (`default`), de una
  corrección (`user`) ni de una equivalencia (`equivalence`). Dentro de un mismo trabajo, la primera corrección deja el
  dato en `user`, así que cada trabajo suma a lo más una vez (C2 c).
- **S3 · Campos excluidos.** El núcleo excluye por tipo `rut` («RUT»), `money` («montos») y `date` («fechas»). El pack
  jurídico excluye por clave «nombres, deslindes ni superficies»:
  - nombres de personas: `comprador.nombre`, `comprador.conyuge`, `comprador2.nombre`, `comprador2.conyuge`,
    `fiador.nombre`, `fiador.conyuge`, `mandatario.nombre`, `notario.nombre`, `abogado.nombre`,
    `mutuaria.representante` y `proyecto.representanteVendedor`;
  - nombres de entidades: `vendedor.nombre`, `mutuaria.nombre`, `proyecto.nombre`, `proyecto.conservador` y
    `bancoAlzante`;
  - deslindes: `inmueble.deslindes`;
  - superficies: `inmueble.superficieTerreno` e `inmueble.superficieConstruida`.

  Claves medidas en `capausuario_nicho_juridico/lib/pack.ts:27-204`. Varias vienen de un mantenedor y nunca se leen,
  pero se listan igual para que la exclusión no dependa de eso.
- **S4 · Encendido por el pack:** sin `Pack.equivalences` no se cuenta ni se aplica nada. El pack genérico no tiene
  campos (`capausuario_nicho_generico/lib/pack.ts:22`), así que no lo declara.
- **S5 · «Visible y editable»:** el dato aplicado muestra su origen y el valor que se leyó (C17), y se corrige como
  cualquier dato (C6). No hay pantalla para listar, editar o borrar las equivalencias guardadas (P2).
- **S6 · Decidir una propuesta:**
  - se acepta o se descarta;
  - una descartada no se vuelve a proponer para la misma persona, campo, valor leído y valor nuevo;
  - hay a lo más una `aceptada` por campo y valor leído: aceptar otra deja la anterior en `descartada` (C9);
  - una propuesta igual a una `aceptada` no se lista.
- **S7 · Rol:** aceptar o descartar pide rol editor o admin y cuenta activa, igual que corregir (`capabase.ts:2240-2241`).
  `GET equivalences` pide solo sesión y devuelve las propuestas de la persona de la sesión. El lector no corrige, así
  que no tiene propuestas.
- **S8 · Dónde se aplica:** en `extractFields`, por donde pasan la lectura principal y la del cierre (`capabase.ts:2116`,
  `:2391`), y también la de la cola (RF-79) y la nocturna (RF-80). Va después de `provenance`, para conservar la cita,
  la página y el nivel de lo leído, y antes de las validaciones y los cruces. Los trabajos ya leídos no cambian hasta
  que se vuelven a leer.
- **S9 · Almacén:** la colección de empresa `equivalencias` se abre con `paraEmpresa`. Los tres almacenes la guardan
  sin cambios: Postgres usa una sola tabla genérica (`postgres-store.ts:75-86`, RO-106). Un registro (`FieldEquivalence`)
  tiene `{ id, orgId, userId, field, from, to, jobIds, status: "contando" | "propuesta" | "aceptada" | "descartada",
  createdAt, updatedAt, decidedBy?, decidedAt? }`.
- **S10 · Textos nuevos** (la Spec no los fija; tuteo y sin exclamaciones, skill `reglas-proyecto` §Mensajes):
  - error: «Esta propuesta ya se respondió.»; el 403 y el 404 son los textos que el núcleo ya usa;
  - bitácora: «equivalencia guardada» y «equivalencia descartada»;
  - pantalla: «Correcciones que se repiten», «Corregiste tres veces «…» por «…» en ….», «Guárdalo como equivalencia de la
    empresa y se aplicará en las próximas lecturas.», «Guardar equivalencia», «Descartar», «Guardando…»,
    «Descartando…», «Equivalencia guardada. Se aplicará en las próximas lecturas.», «Propuesta descartada.»,
    «Equivalencia de la empresa» y «Se leyó «…» y se aplicó la equivalencia de la empresa.».

  En código, el origen se llama `"equivalence"` (código en inglés), y en pantalla dice «Equivalencia».

## 7. Preguntas abiertas
Ninguna que bloquee. Lo que la Spec no dice va como supuesto S1–S10 (issue.md:16: «no dejes preguntas de producto salvo
que cambien el alcance»):
- P1 · ¿Se excluyen también números, porcentajes o identificadores (plazo, tasa, rol de avalúo, N° de operación)?
  RF-82 solo nombra RUT, montos, fechas, nombres, deslindes y superficies · **Bloquea:** no · **Se resuelve con:** S3;
  sumar una clave a `equivalences.exclude` del pack no cambia el núcleo.
- P2 · ¿Hace falta una pantalla para ver, editar o borrar las equivalencias guardadas? · **Bloquea:** no · **Se resuelve
  con:** S5; hoy una aceptada solo se reemplaza por otra (C9).
- P3 · ¿Un registro de `equivalencias` debe vencer con la retención de la empresa (RF-75)? · **Bloquea:** no · **Se
  resuelve con:** riesgo de datos de §6; hoy se borra con la baja de la empresa (C13).

## 8. Fuera de la Spec
- Una pantalla de administración de equivalencias (listar, editar, borrar).
- Comparar valores parecidos (mayúsculas, tildes, abreviaturas) para contar una corrección como igual.
- Exportar las equivalencias con los datos de la empresa (`GET org/export`).
- Contar como corrección repetida el cambio de un valor que propuso un mantenedor.
