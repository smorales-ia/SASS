# Spec · tarea 67 · RF-78 · Carpeta vigilada (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 3/8 «carpeta vigilada»

## 1. Objetivo
Un admin de la empresa puede activar la carpeta vigilada. Desde ese momento el servidor revisa cada 15 minutos la carpeta
de entrada que eligió, crea o completa operaciones en borrador con los archivos que se pueden asociar por RUT (con la
misma propuesta de RF-66) y avisa a los admins. Nunca procesa dos veces el mismo archivo ni aprueba nada. Así el equipo
no tiene que subir a mano lo que ya deja en su carpeta.

## 2. Contexto (fuentes)
- **Spec §1.15 · RF-78** (carpeta vigilada: la empresa la activa, revisión cada 15 minutos de la carpeta de entrada
  elegida, crea o completa operaciones en borrador con lo que se pueda asociar, avisa, no procesa dos veces un archivo y
  no aprueba nada).
- **Spec §1.13 · RF-66** (crear desde insumos y en lote: agrupa por RUT, hasta 30 operaciones, lo que no se asocia
  queda a la vista, sin adivinar). Hoy: propuesta en `capabase_core/src/ingreso/propuesta.ts` (`buildIntakeProposal`),
  `proposeFromFile` en `capabase_core/src/engine/capabase.ts:1342`, y la agrupación del lote en el nicho
  (`capausuario_nicho_juridico/lib/lote.ts:102`, `agruparLote`; `grupoListo` en `:130`; `LIMITE_LOTE = 30` en `:11`).
- **Spec §1.13 · RN-11** (ningún documento llega a la carpeta del cliente ni sale de la app sin aprobación de una
  persona) · **ADR-010** (nada se aprueba sin una persona).
- **Spec §1.15 · RF-77** (carpeta del cliente por conector `interna`, `onedrive`, `google_drive`, elegida por empresa;
  la construye el bloque 2 de esta misma tanda) · **RF-79** (cola persistente, bloque 1).
- **RF-28** (tareas del propio servidor con candado en `tareas_corridas`: `capabase_core/src/tareas/tareas.ts`; el
  temporizador de una hora vive en `capabase_core/src/engine/capabase.ts:395`) · **RF-29/RF-30** (catálogo y textos de
  avisos: `capabase_core/src/avisos/catalogo.ts`, `capabase_core/src/avisos/textos.ts`) · **RF-48** (`avisarError`).
- **ADR-050** (cola y tareas en el propio servidor, sin servicio nuevo; lo externo se construye apagado) · **ADR-045**
  (núcleo y pantallas comunes sin términos del rubro) · **ADR-002** (lo que sirve a más de un nicho va al núcleo).
- **RO-106** (los tres almacenes, mismo contrato; la idempotencia no se apoya en que `insert` lance «Duplicado») ·
  **RO-118** (rol antes de escribir) · **RO-99** (un agregado no rompe pruebas viejas: §4 lista las que cuentan eventos).
- Plan de cierre `capa_estructura_sass/06-plan-cierre-tandas.md` §1 (tanda 5) y §4 («Pantallas nuevas con los
  componentes existentes»). Issue #67: lo que la Spec no dice va con el supuesto más simple, escrito aquí; sin
  dependencias nuevas.
- Mapa de la Spec: RF-78, RF-66 y RN-11 sin ⚠.

## 3. Alcance
**SÍ**
- Ajuste de empresa `carpetaVigilada` (`activa` y `ruta` de la carpeta de entrada), apagado por omisión, que solo un
  admin cambia con la ruta que ya existe (`PATCH settings`), con su línea en la bitácora de la empresa.
- Una ronda cada 15 minutos dentro del propio proceso, con candado en `tareas_corridas` por cuarto de hora de America/
  Santiago: dos servidores no corren la misma ronda. Sin ninguna empresa activa, la ronda no escribe nada.
- Por empresa activa con cuenta no suspendida: lista los archivos de la carpeta de entrada (sin subcarpetas) por el
  conector de su carpeta (RF-77), lee cada archivo nuevo con el lector local y arma la propuesta de RF-66 con la primera
  plantilla del pack que tiene `intake`.
- Agrupa por RUT y, por grupo, **completa** la operación que la carpeta vigilada ya creó para ese RUT si sigue sin
  procesar, o **crea** una operación nueva en borrador (con nombre de 2 o más letras y cada mantenedor obligatorio
  propuesto), hasta 30 creaciones por empresa y ronda.
- Lo que no se puede asociar (sin RUT, ilegible, RUT ambiguo, formato no soportado, sobre el tope de tamaño, sin
  nombre o sin mantenedor obligatorio) no crea nada y queda en la bitácora de la empresa con el archivo y su motivo.
- Registro de archivos ya vistos, con id determinista y sin el nombre del archivo ni el RUT en claro: ningún archivo se
  procesa dos veces. La baja de la empresa borra ese registro.
- Aviso nuevo `carpeta_vigilada` a los admins (app y correo, apagable) una vez por ronda, solo si la ronda asoció o
  dejó sin asociar al menos un archivo.
- Errores: un conector que falla o una creación que falla se registran (`console.error` y `avisarError`), no dejan
  archivos marcados como vistos y no frenan a las demás empresas.
- Pantalla `/configuracion/empresa` (paquete común): para un admin, con un pack que tiene una plantilla con `intake`,
  el bloque «Carpeta vigilada» para activar o apagar y elegir la ruta, con la Regla D.
- El rótulo del aviso nuevo en las preferencias de avisos.

**NO**
- Procesar (leer con la cola, extraer, validar), aprobar o generar algo: la ronda solo crea o completa operaciones sin
  procesar. La lectura del trabajo y su cola son de RF-79 (bloque 1) y el trabajo nocturno de RF-80 (bloque 4).
- Cambiar la interfaz o las implementaciones de la carpeta del cliente (`interna`, `onedrive`, `google_drive`), su
  conexión, su batería de contrato ni el aviso de acceso vencido: son de RF-77 (bloque 2 de esta tanda). Este bloque
  solo usa listar y leer de esa interfaz (S2).
- Borrar, mover, renombrar o cambiar un archivo de la carpeta de entrada.
- Recorrer subcarpetas de la carpeta de entrada.
- Completar operaciones creadas a mano o por el lote de RF-66 (solo las que creó la carpeta vigilada, S6).
- Agregar la tarea a la lista de RF-28 (`TAREAS`) o a `POST plataforma/tareas`, o cambiar el temporizador de una hora.
- Una ruta nueva en `capabase_core/src/api/handler.ts` o `capabase_core/src/api/rutas.ts`.
- Pantallas del nicho, cambios en `capausuario_nicho_juridico/lib/lote.ts` o en el lote de RF-66.
- La fila del aviso en la tabla de RF-30 de la Spec (los agentes no editan `docs/_md/`).
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/tareas/carpeta-vigilada.ts` | crear | la ronda: empresas activas, listar, leer, proponer, agrupar, crear o completar, registro de vistos, bitácora y aviso |
| `capabase_core/src/tareas/tareas.ts` | modificar | solo si hace falta: la clave del candado por cuarto de hora (`<tarea>:<AAAA-MM-DD>T<HH>:<MM>`) |
| `capabase_core/src/engine/capabase.ts` | modificar | temporizador de 15 minutos, cuerpo de la ronda, creación y completado sin sesión, validación del ajuste en `updateSettings` y su rótulo en la bitácora, borrar el registro en `deleteOrg` |
| `capabase_core/src/types.ts` | modificar | `OrgSettings.carpetaVigilada` y la constante de la ruta por omisión |
| `capabase_core/src/client.ts` | modificar | exportar la constante de la ruta por omisión para la pantalla |
| `capabase_core/src/avisos/textos.ts` | modificar | asunto y cuerpo de `carpeta_vigilada` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `carpeta_vigilada`: admins, app y correo, apagable |
| `capabase_core/test/carpeta-vigilada.test.ts` | crear | C1 a C17 |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | RO-99: la lista `EVENTOS`, `APAGABLES` y el conteo de C1 suman `carpeta_vigilada` |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | RO-99: `toHaveLength(25)` de la línea 230 y `APAGABLES` |
| `capabase_core/test/avisos-textos.test.ts` | modificar | RO-99: la lista de eventos |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | RO-99: las listas exactas de apagables de las líneas 435 y 452 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | modificar | bloque «Carpeta vigilada» por props |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | modificar | lo muestra al admin con un pack que tiene `intake` y guarda con `api.updateSettings` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` | modificar | C18 a C20 |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | modificar | rótulo de `carpeta_vigilada` (C21) |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` | modificar | C21 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/67/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas** (inventados, RN-12): pack de prueba con una plantilla `t-intake` con
`intake: { titleField: "persona.nombre", groupField: "persona.rut" }` y un mantenedor obligatorio `grupos` con el ítem
`Grupo Prueba`; empresa «Empresa Prueba» con admin `admin@prueba.test` y editor `editor@prueba.test`; carpeta `interna`
sobre `LocalStorage` en un directorio temporal; archivos `.txt` en `<raíz de la carpeta de la empresa>/Entrada/` con
el texto `Nombre: Cliente Prueba` · `RUT: 11.111.111-1` · `Grupo Prueba` (o lo que diga cada criterio). Reloj simulado
en `2026-11-20T15:10:00.000Z` (12:10 en Santiago). «Ronda» = una corrida del cuerpo de la carpeta vigilada.

**Del cambio**
- **C1** · Dado la empresa sin la clave `carpetaVigilada` y el admin con sesión · Cuando hace
  `PATCH settings` con `{ "carpetaVigilada": { "activa": true, "ruta": " Entrada/ODE ", "activadaPor": "usr_otro" } }`
  · Entonces responde 200, `orgs.settings.carpetaVigilada` queda `{ activa: true, ruta: "Entrada/ODE", activadaPor:
  <id del admin> }` (el `activadaPor` del cuerpo se ignora) y `org_audit` suma una fila `ajustes cambiados` cuyo
  `detail` contiene «carpeta vigilada» y no contiene «[object Object]».
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C1 · el admin activa la carpeta vigilada»
- **C2** · Dado la empresa sin la clave · Cuando el editor hace el mismo `PATCH settings` · Entonces responde 403 y
  `orgs.settings` no tiene `carpetaVigilada`; y cuando el admin manda `"ruta": "../otra"` responde 400
  `{"error":"Ruta no permitida"}` sin cambiar los ajustes; con `"ruta": ""` o sin `ruta` se guarda `"Entrada"`.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C2 · rol y ruta del ajuste»
- **C3** · Dado ninguna empresa con `carpetaVigilada.activa: true` y un archivo en `Entrada/` · Cuando el reloj avanza
  60 minutos con el motor creado · Entonces `tareas_corridas` no tiene ningún id que empiece con `carpeta_vigilada:`,
  `jobs` sigue vacío y la colección del registro de vistos está vacía.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C3 · apagada por omisión no escribe nada»
- **C4** · Dado la empresa activa · Cuando el reloj avanza 15 minutos y luego otros 15 · Entonces `tareas_corridas`
  tiene `carpeta_vigilada:2026-11-20T12:15` después del primer avance y además `carpeta_vigilada:2026-11-20T12:30`
  después del segundo, sin que nadie llame a una ruta.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C4 · una ronda cada 15 minutos»
- **C5** · Dado dos motores (o dos instancias de la ronda) sobre la misma base `PostgresStore` (PGlite) y la empresa
  activa con un archivo nuevo · Cuando los dos corren la ronda en el mismo instante · Entonces se crea exactamente 1
  operación y se emite exactamente 1 aviso `carpeta_vigilada` por canal y por admin.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C5 · dos servidores no repiten la ronda»
- **C6** · Dado la empresa activa y `Entrada/ode-a.txt` con los datos de prueba · Cuando corre una ronda · Entonces
  `jobs` tiene 1 operación con `templateId: "t-intake"`, `name: "Cliente Prueba"`, `selections.grupos` = id de
  `Grupo Prueba`, `createdBy` = id del admin de `activadaPor`, `status` `borrador` o `documentos_cargados`, sin
  `startedAt`, `outputs: []`, un archivo `{ name: "ode-a.txt", via: "folder" }` y una línea de `audit` con
  `by: "carpeta vigilada"` y `action: "archivos tomados de la carpeta"`.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C6 · crea una operación en borrador»
- **C7** · Dado `Entrada/ode-a.txt` y `Entrada/anexo-a.txt` con el mismo RUT `11.111.111-1` · Cuando corre una ronda
  · Entonces hay 1 sola operación y trae los 2 archivos.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C7 · agrupa por RUT»
- **C8** · Dado una ronda anterior que creó la operación de `11.111.111-1`, todavía sin `startedAt` · Cuando aparece
  `Entrada/anexo-b.txt` con ese RUT y corre otra ronda · Entonces no se crea otra operación y la existente suma
  `anexo-b.txt`; y si esa operación ya tenía `startedAt` (procesada), la ronda crea una operación nueva con
  `anexo-b.txt` (y nombre y mantenedor propuestos en ese archivo).
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C8 · completa la operación sin procesar»
- **C9** · Dado una ronda que ya tomó `Entrada/ode-a.txt`, en `MemoryStore`, `FileStore` y `PostgresStore` (PGlite)
  · Cuando corre otra ronda sin cambios en la carpeta · Entonces no se crea ni completa ninguna operación, no se emite
  aviso y el registro de vistos sigue con 1 fila por archivo (RO-106: sin apoyarse en que `insert` lance «Duplicado»).
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C9 · no procesa el mismo archivo dos veces»
- **C10** · Dado `Entrada/sin-rut.txt` (sin RUT), `Entrada/comprimido.zip` y `Entrada/sin-grupo.txt` (RUT
  `22.222.222-2`, nombre y ningún ítem de `grupos`) · Cuando corre una ronda · Entonces no se crea ninguna operación;
  `org_audit` suma 3 filas con `action: "archivo de la carpeta sin asociar"`, cada `detail` empieza con el nombre de su
  archivo y el de `comprimido.zip` contiene «Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto.»;
  y una ronda siguiente sin cambios no suma filas.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C10 · lo que no se asocia queda a la vista»
- **C11** · Dado la ronda de C6 terminada · Cuando se mira la operación y la carpeta · Entonces ninguna operación
  tiene `status` `pendiente_revision`, `aprobada`, `generando` ni `generada`, todos sus `steps` siguen `pendiente`, y
  `Entrada/ode-a.txt` sigue existiendo con los mismos bytes.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C11 · no procesa ni aprueba ni toca el archivo»
- **C12** · Dado la ronda de C6 (1 archivo asociado) · Cuando termina · Entonces `avisos` tiene, para cada admin de la
  empresa, 1 registro `evento: "carpeta_vigilada"` por canal (`app` y `correo`) con `periodo` igual al id del candado de
  esa ronda, asunto «Llegaron archivos a la carpeta de entrada» y un cuerpo que contiene «Archivos asociados: 1» y
  «Archivos sin asociar: 0»; el editor no lo recibe; y en `catalogoAvisos.carpeta_vigilada` queda
  `{ destinatarios: "admins", canales: ["app", "correo"], apagable: true }`. Una ronda sin archivos nuevos no emite.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C12 · avisa a los admins una vez por ronda»
- **C13** · Dado la empresa activa con la suscripción `suspendida` y un archivo nuevo · Cuando corre una ronda ·
  Entonces no se lista su carpeta (el espía del listado no se llama para esa empresa) y no se escribe nada; y dado la
  empresa con el cupo del mes agotado · Cuando corre una ronda · Entonces no se crea la operación y el archivo no queda
  en el registro de vistos (la ronda siguiente lo vuelve a intentar).
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C13 · cuenta suspendida y cupo agotado»
- **C14** · Dado 31 archivos con 31 RUT válidos distintos, nombre y `Grupo Prueba` · Cuando corre una ronda · Entonces
  se crean 30 operaciones, el archivo restante no queda en el registro de vistos y la ronda siguiente crea la 31.ª.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C14 · hasta 30 operaciones por ronda»
- **C15** · Dado dos empresas activas y el listado de la carpeta de la primera que lanza `Error("conector caído 321")`
  · Cuando corre una ronda · Entonces `console.error` recibe una línea que contiene `carpeta_vigilada`, el
  `reportarError` de la configuración del motor se llama con un contexto que incluye
  `{ origen: "tarea", ruta: "tarea carpeta_vigilada" }`, la primera empresa no suma filas al registro de vistos, la
  segunda crea su operación y ningún registro de `avisos` contiene «conector caído 321».
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C15 · un conector que falla no frena a las demás»
- **C16** · Dado la creación de la operación que lanza un error una vez · Cuando corre una ronda y después otra ·
  Entonces tras la primera el registro de vistos no tiene filas de esos archivos y tras la segunda la operación existe
  con sus archivos.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C16 · una creación que falla se reintenta»
- **C17** · Dado la ronda de C6 · Cuando se lee el registro de vistos y luego el admin da de baja la empresa
  (`DELETE org` con el nombre exacto) · Entonces antes de la baja `JSON.stringify` de sus filas no contiene `ode-a.txt`,
  `11.111.111-1` ni `111111111`, y después de la baja el registro de esa empresa está vacío.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C17 · registro sin datos en claro y borrado en la baja»
- **C18** · Dado el admin en `/configuracion/empresa` con `api.pack()` que trae una plantilla con `intake` y ajustes sin
  `carpetaVigilada` · Cuando la página carga · Entonces se ve el título «Carpeta vigilada», el interruptor «Revisar la
  carpeta de entrada» apagado y el campo «Carpeta de entrada» con el valor «Entrada» (la constante del SDK); con el
  editor, o con un pack sin plantillas con `intake`, el bloque no aparece.
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C18 · el bloque solo para el admin con intake»
- **C19** · Dado el bloque de C18 · Cuando el admin enciende el interruptor y pulsa «Guardar» · Entonces
  `api.updateSettings` se llama una vez con `{ carpetaVigilada: { activa: true, ruta: "Entrada" } }`; mientras la
  llamada está en vuelo el botón está deshabilitado con el texto «Guardando…» y un segundo clic no hace otra llamada; al
  resolver, aparece el aviso «Carpeta vigilada guardada» y el botón vuelve a «Guardar».
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C19 · guardar con Regla D»
- **C20** · Dado el bloque de C18 · Cuando `api.updateSettings` rechaza como el SDK sin red
  (`new ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`,
  `capabase_core/src/client.ts:108`) · Entonces junto al bloque se muestra «No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.» y el botón «Guardar» vuelve a estar habilitado; y cuando rechaza con
  `new ApiError(400, "Ruta no permitida")` se muestra «Ruta no permitida».
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C20 · error al guardar»
- **C21** · Dado las preferencias de avisos con el evento `carpeta_vigilada` · Cuando se muestran · Entonces su rótulo
  es «Llegaron archivos a la carpeta de entrada» (no el nombre legible «Carpeta vigilada»).
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C21 · rótulo del aviso de la carpeta vigilada»
- **C22** · Dado la rama terminada · Cuando se corre
  `git diff origin/dev...HEAD -- 'package.json' '**/package.json' 'pnpm-lock.yaml' 'capabase_core/src/api' ':(exclude).fabrica'`
  · Entonces la salida está vacía (sin dependencias nuevas ni rutas nuevas).
  · **Verifica:** ese comando, salida vacía.

## 6. Riesgos y supuestos
- **Riesgo de datos:** la ronda escribe en la base de cada empresa activa (`jobs`, el registro de vistos,
  `tareas_corridas`, `org_audit`, `avisos`) y envía correos a los admins; en producción eso no se deshace solo. Por eso
  queda apagada por omisión (C3), no genera documentos ni borra o cambia archivos de entrada (C11) y el registro guarda
  solo huellas (C17). Las pruebas usan `MemoryStore`, `FileStore`, PGlite y un correo doble; nunca la base de `dev` ni
  de producción.
- **Riesgo de seguridad:** el ajuste solo lo cambia un admin (C1, C2, ya exigido por `updateSettings`); la ruta pasa por
  `joinRel` (sin `..`). Ningún error crudo del conector llega a un aviso (C15).
- **Nivel esperado: alto** — toca `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`: `engine/**` es
  riesgo alto). No toca `src/api/**` (C22), `.claude/`, `.github/` ni configuración de despliegue.
- **S1 · Activación y ruta** — RF-78 dice «si la empresa lo activa» y «la carpeta de entrada elegida» sin más: se guarda
  en `OrgSettings.carpetaVigilada = { activa, ruta, activadaPor }` por `PATCH settings` (solo admin, como los demás
  ajustes, `capabase.ts:991`); la ruta es relativa a la raíz de la carpeta de la empresa, sin `..` (literal «Ruta no
  permitida» de `capabase_core/src/storage/storage.ts:33`), vacía = «Entrada»; `activadaPor` lo pone el servidor.
- **S2 · Conector** — la ronda lista y lee por la carpeta de la empresa que deja RF-77 (bloque 2). Hoy la carpeta
  `interna` es `orgs/<id>/carpeta` del almacenamiento (`capabase.ts:1692`) y las funciones existentes de «desde mi
  carpeta» ya listan y leen (`folderListing`, `browseFolder`, `importFromFolder`, `capabase.ts:1876-1918`), así que la
  interfaz de RF-77 tiene que conservar listar y leer. Las pruebas de este bloque usan `interna`; `onedrive` y
  `google_drive` los cubre la batería de RF-77.
- **S3 · Ronda propia** — la ronda no entra a la lista de RF-28: tiene su propio temporizador de 15 minutos con el mismo
  candado en `tareas_corridas` (`carpeta_vigilada:<AAAA-MM-DD>T<HH>:<MM>`, MM = 00, 15, 30 o 45 de Santiago) y no
  escribe nada si no hay empresas activas. Así no cambian las pruebas de RF-28 que fijan la lista y los ids
  (`capabase_core/test/tareas-hora.test.ts` C5, C6 y C8; `capabase_core/test/tareas.test.ts`).
- **S4 · Plantilla y propuesta** — la primera plantilla del pack con `intake` (hoy solo la del nicho jurídico,
  `capausuario_nicho_juridico/lib/pack.ts:672`); la propuesta es la de `buildIntakeProposal`, con el lector local y
  nunca la IA (respuesta RF-66 · P1, `capabase.ts:1339`). Sin plantilla con `intake`, la ronda no hace nada en ese pack.
- **S5 · «En borrador» y «lo que se pueda asociar»** — un grupo crea operación si tiene RUT, un nombre de 2 o más letras
  y cada mantenedor obligatorio propuesto, la misma regla que el lote (`grupoListo`, `lote.ts:130`). La operación queda
  sin procesar (`borrador` o `documentos_cargados`, como deja hoy `importFromFolder`, `capabase.ts:1916`).
- **S6 · Completar** — solo la operación que la propia carpeta vigilada creó para ese RUT y que aún no tiene
  `startedAt`, buscada por la huella del RUT en el registro de vistos. No se buscan operaciones creadas a mano.
- **S7 · Mismo archivo** — un archivo es «el mismo» si coinciden su ruta, su tamaño y su fecha de modificación del
  listado: la huella SHA-256 de esos datos (con el id de la empresa) es el id del registro. Un archivo reemplazado con
  otro contenido cuenta como nuevo.
- **S8 · Límites** — hasta 30 operaciones nuevas por empresa y ronda (RF-66 · `LIMITE_LOTE`); con cuenta suspendida la
  empresa se salta; con el cupo agotado no se crea y el archivo se reintenta en la ronda siguiente. Un archivo se marca
  como visto solo cuando quedó asociado o sin asociar; un error lo deja para la ronda siguiente.
- **S9 · Aviso** — el evento `carpeta_vigilada` va a los admins por app y correo, apagable (como `vencimiento_proximo`
  y `resumen_mensual`), con `periodo` = id del candado de la ronda. Su texto es propuesto (P1).
- **S10 · Quién figura** — `createdBy` (y el responsable por omisión) es `activadaPor`; la línea de `audit` dice
  `by: "carpeta vigilada"` y reutiliza la acción `archivos tomados de la carpeta` (`capabase.ts:1917`).

## 7. Preguntas abiertas
- P1 · ¿El aviso dice asunto «Llegaron archivos a la carpeta de entrada» y cuerpo «Revisamos la carpeta de entrada de
  {empresa}. Archivos asociados: {asociados}. Archivos sin asociar: {sin_asociar}. Nada se aprobó: revisa los borradores
  en {enlace}.» (enlace a Inicio)? · **Bloquea:** no (se construye con este texto; RF-78 dice «avisa» sin texto y RF-30
  no lo tiene) · **Se resuelve con:** «Respuestas» del issue #67; Spec §1.15 RF-78.
- P2 · ¿Los motivos de la bitácora para lo no asociado son «No pudimos leer este archivo.», «No encontramos el {rótulo
  del campo que agrupa}.», «Trae más de un {rótulo del campo que agrupa} y no sabemos a cuál corresponde.», «Falta
  completar a mano: {rótulos}.» (sin nombre o sin mantenedor), el de formato del núcleo (`MOTIVO_FORMATO`) y el del tope
  de tamaño (`textoTope`)? Los tres primeros salen del lote del nicho (`lote.ts:67-71`) sin el término del rubro
  (ADR-045). · **Bloquea:** no · **Se resuelve con:** «Respuestas» del issue #67.
- P3 · ¿El bloque de la pantalla dice título «Carpeta vigilada», descripción «Cada 15 minutos revisamos la carpeta de
  entrada y creamos o completamos borradores con los archivos que se pueden asociar. Nada se aprueba solo.», interruptor
  «Revisar la carpeta de entrada», campo «Carpeta de entrada» (ayuda «Ruta dentro de la carpeta de la empresa.»), botón
  «Guardar» y aviso de éxito «Carpeta vigilada guardada»? · **Bloquea:** no · **Se resuelve con:** «Respuestas» del
  issue #67; plan de cierre §4 («Pantallas nuevas con los componentes existentes»).

## 8. Fuera de la Spec
- La fila del aviso `carpeta_vigilada` en la tabla «Textos de avisos» de RF-30: el texto queda en el núcleo, como los
  avisos de #63, #64 y #66 que «aún no están en la tabla de RF-30» (`capabase_core/src/avisos/textos.ts:94-131`).
- Una vista propia de los archivos «sin asociar» de la carpeta: la Spec no la pide; quedan en la bitácora (C10) y en la
  propia carpeta de entrada, que la app no toca.
- Cada cuánto se borra el registro de vistos fuera de la baja de la empresa: la Spec no lo dice; se conserva.
