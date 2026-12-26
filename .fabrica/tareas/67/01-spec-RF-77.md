# Spec · tarea 67 · RF-77 · Carpeta del cliente: interna, OneDrive y Google Drive

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Tanda:** bloque 2 de 8
  («carpeta: volver a guardar y conectores», junto con RF-76)
- **Reescrita con las respuestas** de `issue.md` §Respuestas (RF-77 · P1, P2 y P3; INT-1 · P3). La numeración de C1 a
  C26 se mantiene para que las specs hermanas sigan citando lo mismo. C19 cambia de sentido (P2) y C27 a C35 son nuevos.

## 1. Objetivo
Hoy la carpeta de entrega vive dentro del almacenamiento interno (`orgs/<org>/carpeta` en el bucket). Con este cambio,
el administrador de una empresa puede conectar su OneDrive o su Google Drive desde `/configuracion/empresa`. Desde ahí,
los documentos aprobados y las copias de los insumos se guardan bajo la carpeta que eligió. Al dar de baja una operación,
al vencer la retención o al reemplazar el borrador por el informe definitivo, la app borra fuera solo lo que ella creó y
nadie cambió. Si no hay conexión, todo sigue como hoy. Si el acceso vence, la app avisa y guarda en la carpeta interna.
Los conectores externos quedan apagados mientras falten sus variables (ADR-050).

## 2. Contexto (fuentes)
- **Spec §1.15 · RF-77** (la fuente del requisito): la carpeta de entrega queda separada del almacenamiento interno,
  detrás de una interfaz con tres implementaciones (`interna`, que es la actual, `onedrive` y `google_drive`). Se elige
  por empresa. Un admin conecta su cuenta con el permiso mínimo y puede desconectarla. Las credenciales se guardan
  cifradas con `CAPABASE_CLAVE_CIFRADO` y nunca se muestran. La app escribe solo bajo la carpeta elegida, con la
  estructura mutuaria, proyecto y operación, y nunca borra ni pisa un archivo que no creó. Si el acceso vence, avisa y
  sigue guardando en la interna. Las tres pasan una misma batería de contrato.
- **Respuestas de `smorales-ia`** (`issue.md` §Respuestas, mandan sobre la spec anterior):
  - RF-77 · P1: los textos propuestos quedan así (C20 a C25).
  - RF-77 · P2: en la baja de una operación, la retención, la anonimización y el informe definitivo, la app borra en
    OneDrive o Google Drive solo lo que creó y sigue sin cambios, identificado por el id que guardó al crearlo. Deja lo
    que alguien cambió, lo que no creó y lo que está en una carpeta desconectada o con el acceso vencido, y la bitácora
    lo informa. Se corrige S6. La política de privacidad suma una frase literal (C19, C29 a C35).
  - RF-77 · P3: las copias de los insumos también van a la carpeta externa (C17).
  - INT-1 · P3: el conector de RF-77 incluye listar y leer para OneDrive. Google Drive no los ofrece en esta tanda (C27 y
    C28).
- **Spec §1.15 · RF-76** (mismo bloque) pone el límite de esta spec. Una falla de la carpeta que no sea de acceso
  (reintentos, «No se pudo guardar en la carpeta», «Volver a guardar», falla al copiar un insumo) es de RF-76.
- **Spec §1.15 · RF-78** (bloque 3) usa listar y leer de este conector para la carpeta vigilada.
- **Spec §1.14 · RF-75** (baja de la operación, retención por plazo, indefinida o anonimizar) y **RF-71** (el informe
  definitivo reemplaza al borrador en la carpeta). Hoy los cumple `limpiarTrabajo` (`capabase.ts:1642-1675`), que
  llaman `deleteJob` (`:1623-1633`) y `purgeExpired` (`:3100-3124`), y `removeDeliveredCopy` (`:2482-2491`) en el cierre
  (`:2456-2476`), todo sobre la interna.
- **Spec §1.13 · RN-11**: ningún documento llega a la carpeta del cliente sin la aprobación de una persona con rol para
  aprobar. Hoy la entrega ocurre solo en `generateOne` (`capabase.ts:2662-2672`), que corre después de `approve`.
- **Spec §1.13 · RN-12**: solo datos ficticios en las pruebas.
- **Spec §1.7 · RF-25 / RF-27 / RF-29 / RF-30**: avisos con clave de idempotencia y texto fijo por evento; todos se
  pueden apagar salvo los de seguridad y de cobro. **RN-06**: textos sobrios.
- **Spec §1.9 · RF-34 / RF-35**: las pantallas comunes viven en el paquete y los nichos montan `/configuracion/empresa`.
- **ADR-050**: carpeta de entrega separada del almacenamiento, un conector por empresa, los dos externos construidos y
  todo lo externo apagado y probado con respuestas simuladas. **ADR-030**: el bucket sigue siendo el almacenamiento
  interno. **ADR-045**: nada del rubro en el núcleo; la estructura de carpetas sale de `deliveryPath` del pack.
  **ADR-002**: lo que sirve a todos los nichos va en el núcleo.
- **RO-106** (tres almacenes, mismo contrato), **RO-110** (todo cuerpo que llega de internet se acota antes de leerlo),
  **RO-118** (sesión y rol en cada ruta, con su caso de aislamiento) y **RO-99** (un agregado no rompe pruebas viejas:
  §4 lista las pruebas que cuentan eventos, rutas o colecciones).
- **Referencia de API:** `capa_estructura_sass/referencias/onedrive.md`: ingreso, permisos `offline_access` y
  `Files.ReadWrite` (`:11`), renovación con rotación (`:12-14`), listar con `@odata.nextLink` (`:15-16`), crear
  carpeta (`:17-18`), descargar con un 302 que se pide sin `Authorization` (`:19-20`) y la tabla «Por confirmar»
  (`:22-28`). Borrar y la marca de cambio no están en la referencia: van por confirmar. Google Drive no tiene
  referencia, así que todos sus datos quedan por confirmar (`issue.md:16`; `onedrive.md:30-31`).
- **Plan de cierre** `capa_estructura_sass/06-plan-cierre-tandas.md` §4 («se construyen OneDrive y Google Drive») y §5 B
  (las variables de la carpeta son «las que defina la tanda 5»; `CAPABASE_CLAVE_CIFRADO` sale del generador de Doppler).
- **Código medido (FA-48):** el requisito no está construido. No existe `capabase_core/src/carpeta/` y
  `CAPABASE_CLAVE_CIFRADO` no aparece en `capabase_core/`. `storage/storage.ts:5-8` anuncia OneDrive y Google Drive como
  trabajo futuro. Ya existen: el cifrado (`plataforma/totp.ts:112`, `encryptSecret`, y su par `decryptSecret`); el
  ingreso con Google (`auth/google.ts`), que usa `state`, PKCE S256, `fetch` sin dependencias y una tabla
  `POR_CONFIRMAR_GOOGLE`; y el patrón de batería compartida (`cobro/contrato.test-kit.ts`). La bitácora de la empresa
  es `org_audit` (`capabase.ts:411-424`, `logOrg`). `limpiarTrabajo` borra las líneas que llevan `jobId` del trabajo
  (`:1674`). La política de privacidad del nicho jurídico vive en `capausuario_nicho_juridico/lib/legal.ts:88-92`.
- Sin ⚠ en el mapa para RF-77, RF-75, RF-76, RF-71 ni RN-11.

## 3. Alcance
**SÍ**
- Un contrato `CarpetaCliente` en el núcleo, con tres implementaciones: `interna` (la carpeta actual
  `orgs/<org>/carpeta` sobre `FileStorage`, con las mismas rutas y nombres que hoy), `onedrive` (Microsoft Graph con
  `fetch`) y `google_drive` (API de Drive con `fetch`). Operaciones: `guardar` y `existe` en las tres. `borrar` (por el
  id guardado) en los dos externos. `listar` y `leer` en `interna` y `onedrive`; `google_drive` no los trae
  (Respuesta INT-1 · P3). Cada externo exporta su tabla «por confirmar» con los extremos, los permisos, la marca de
  cambio y los supuestos.
- Una batería de contrato compartida (`contrato.test-kit.ts`) que corren las tres. Mide: que escribe bajo la raíz con
  la ruta pedida; que un nombre ocupado da «(2)» sin tocar el archivo previo; que `..` se rechaza; en los externos, el
  acceso vencido como error propio, el token rotado entregado para guardarlo y el borrado que solo prospera sin cambios;
  y en `interna` y `onedrive`, listar y leer con tope.
- La conexión por empresa (colección por empresa `conexiones_carpeta`, abierta con `paraEmpresa`), solo para un admin:
  ver el estado, conectar (OAuth con `state`, PKCE S256 y la carpeta raíz elegida), volver del proveedor y
  desconectar. La credencial va cifrada con `CAPABASE_CLAVE_CIFRADO` y no sale en ninguna respuesta, exportación,
  bitácora ni log.
- Interruptor: un proveedor queda disponible solo si `CAPABASE_CLAVE_CIFRADO` y sus dos variables propias tienen texto.
  Sin ellas, conectar responde 404 y la empresa usa la interna.
- El motor expone la carpeta efectiva de una empresa (la conectada o, si no hay, si está vencida o si su proveedor está
  apagado, la interna). La usan la entrega y RF-78.
- Las entregas del motor pasan por la carpeta de la empresa: el documento generado en `generateOne` y la copia del
  insumo en `acceptUploads` (Respuesta P3). Lo entregado fuera queda marcado con el proveedor y el id y la marca de
  cambio del ítem creado (`deliveredIn` y `deliveredItem`; `folderCopyIn` y `folderCopyItem`). Una copia externa de un
  insumo que se quita queda en `copiasExternasSueltas` del trabajo.
- Acceso vencido (la renovación responde `invalid_grant` o el proveedor responde 401 después de renovar): la conexión
  pasa a `vencida`, cada admin recibe una vez el aviso `carpeta_vencida` (app y correo) y el documento se guarda en la
  interna. El trabajo no falla. Mientras siga vencida, no se llama al proveedor.
- Borrado fuera (Respuesta P2): en la baja de una operación (`deleteJob`) y en la retención con «borrar» o
  «anonimizar» (`purgeExpired`), la app borra en la carpeta externa cada ítem que creó para ese trabajo y que sigue sin
  cambios, por su id. Deja el ítem cambiado, todo lo que no tiene registrado y todo lo que está en una carpeta
  desconectada o con el acceso vencido, y deja una línea en la bitácora de la empresa (S14). Lo entregado en la interna
  sigue con la limpieza de hoy, y una ruta externa nunca borra un archivo de la interna.
- Informe definitivo (RF-71, Respuesta P2): si el borrador que el cierre reemplaza se entregó fuera, la app lo borra
  allá solo si sigue sin cambios y la carpeta sigue conectada. Si no, lo deja y la bitácora del trabajo lo dice.
- La baja de la empresa (`deleteOrg`) borra el registro de `conexiones_carpeta` (credencial incluida).
- La sección «Carpeta de entrega» en `/configuracion/empresa` del paquete, solo para un admin. Muestra el estado
  (interna, conectada o vencida), el campo del nombre de la carpeta, «Conectar OneDrive» y «Conectar Google Drive» (solo
  los disponibles), «Desconectar» y «Conectar de nuevo». Sigue la Regla D y muestra el resultado de la vuelta
  (`?carpeta=conectada|error`). Los textos son los de la Respuesta P1.
- El evento `carpeta_vencida` en el catálogo y en los textos, con su rótulo en las preferencias.
- La frase nueva de la política de privacidad del nicho jurídico, literal de la Respuesta P2.
- Las variables nuevas, documentadas en `capabase_core/README.md` §Variables de entorno.

**NO**
- La falla de la carpeta que no es de acceso (5xx, red, tope del proveedor) al guardar. Aquí no se reintenta 5 veces, no
  aparece «No se pudo guardar en la carpeta» ni el botón «Volver a guardar», y la falla al copiar un insumo no se
  informa. Todo eso es de RF-76 (misma tanda, bloque 2 · Spec §1.15, `01-spec-RF-76.md`). Aquí solo se distingue
  «acceso vencido» de lo demás.
- La ronda de la carpeta vigilada, su ajuste, su pantalla y el texto «La carpeta vigilada todavía no funciona con Google
  Drive.»: son de RF-78 (misma tanda, bloque 3 · Spec §1.15). Aquí solo se construyen listar y leer en el conector.
- «Desde mi carpeta» (`GET folder`, `GET jobs/:id/folder`, `POST jobs/:id/folder/import`) sigue leyendo la interna.
- La decisión del sufijo de carpeta de RF-62 (`deliveryFolderTaken`) y el `ensureDir` de `createJob` siguen sobre la
  interna (S10).
- Mover, renombrar o reemplazar algo en OneDrive o Google Drive, o borrar fuera algo que no está en `deliveredItem`,
  `folderCopyItem` o `copiasExternasSueltas`. Tampoco se borra fuera en la baja de la empresa (S18 · P1).
- Cambiar la limpieza de la interna: lo que se entregó en `orgs/<org>/carpeta` se sigue borrando como hoy.
- Revocar el token en el proveedor al desconectar (S9) · elegir la carpeta con un explorador de la unidad · un
  conector distinto de los tres.
- Dependencias nuevas (`issue.md:16`): sin SDK de Microsoft ni de Google. Tampoco se tocan `package.json` ni el lockfile.
- La cola persistente (RF-79, bloque 1), el trabajo nocturno y su vista previa (RF-80), Flow y Lemon Squeezy.
- En los nichos, solo cambia `capausuario_nicho_juridico/lib/legal.ts` y su prueba. No cambia la portada
  (`capausuario_nicho_juridico/lib/pack.ts:490`, P2), ni `version` ni `fecha` de los textos legales (S19), ni las páginas
  que re-exportan la pantalla del paquete (RF-35). Tampoco `storage/s3-storage.ts`, `storage/storage-env.ts` ni la Spec.
- Bitácora de conectar o desconectar (§8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/carpeta/contrato.ts` | crear | interfaz `CarpetaCliente` (`kind`, `guardar`, `existe`, `borrar?`, `listar?`, `leer?`), error `AccesoVencidoCarpeta`, tipos de proveedor, de ítem y de resultado del borrado |
| `capabase_core/src/carpeta/interna.ts` | crear | implementación `interna` sobre `FileStorage` en `orgs/<org>/carpeta` (las rutas de hoy), con `listar` y `leer` |
| `capabase_core/src/carpeta/onedrive.ts` | crear | implementación `onedrive` (Graph con `fetch`): renovación con rotación, `borrar` con la marca, `listar`, `leer` con tope y `POR_CONFIRMAR_ONEDRIVE` |
| `capabase_core/src/carpeta/google-drive.ts` | crear | implementación `google_drive` (Drive v3 con `fetch`), `borrar` con la marca y `POR_CONFIRMAR_GOOGLE_DRIVE`; sin `listar` ni `leer` |
| `capabase_core/src/carpeta/conexion.ts` | crear | conexión por empresa: estado, conectar, vuelta, desconectar, cifrado, carpeta efectiva, pasar a vencida y avisar |
| `capabase_core/src/carpeta/contrato.test-kit.ts` | crear | batería de contrato compartida (código de pruebas, como `cobro/contrato.test-kit.ts`) |
| `capabase_core/src/engine/capabase.ts` | modificar | `generateOne` y `acceptUploads` entregan por la carpeta de la empresa; `removeFile` guarda la copia externa suelta; `limpiarTrabajo` y `removeDeliveredCopy` borran fuera lo propio sin cambios y dejan la línea de bitácora; `deleteOrg` borra la conexión |
| `capabase_core/src/engine/retencion.ts` | modificar | `copiasRegistradas` deja fuera las entregas externas; lista de ítems externos de un trabajo |
| `capabase_core/src/api/rutas.ts` | modificar | filas `emp` de `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta` y `DELETE carpeta` |
| `capabase_core/src/api/handler.ts` | modificar | las cuatro rutas, con `requireRole(s, "admin")` antes de leer o escribir |
| `capabase_core/src/types.ts` | modificar | `EstadoCarpeta` (respuesta pública); `deliveredIn` y `deliveredItem` en `GeneratedOutput`; `folderCopyIn` y `folderCopyItem` en `StoredFile`; `copiasExternasSueltas` en `Job` |
| `capabase_core/src/client.ts` | modificar | `api.folderConnection()`, `api.connectFolder({ proveedor, carpeta })` y `api.disconnectFolder()` |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `carpeta_vencida` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `carpeta_vencida` (admins, app y correo, apagable) |
| `capabase_core/README.md` | modificar | variables nuevas en §Variables de entorno y su interruptor |
| `capabase_core/test/carpeta-contrato.test.ts` | crear | corre la batería con las tres implementaciones (C1 a C6, C27 a C29) |
| `capabase_core/test/carpeta-conexion.test.ts` | crear | rutas, roles, cifrado, vuelta, desconectar y baja de la empresa (C7 a C14) |
| `capabase_core/test/carpeta-entrega.test.ts` | crear | entregas del motor, acceso vencido y texto del aviso (C15 a C18, C20) |
| `capabase_core/test/carpeta-borrado.test.ts` | crear | borrado fuera en la baja, la retención y el cierre (C19, C30 a C34) |
| `capabase_core/test/aislamiento/casos-carpeta.ts` | crear | casos de la matriz para las cuatro rutas (C11) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `CON_SESION` suma las cuatro rutas; `POR_EMPRESA` suma `conexiones_carpeta` (RO-99) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | la lista `EVENTOS` y `APAGABLES` suman `carpeta_vencida` (RO-99) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | `EVENTOS`, `APAGABLES` y el largo del catálogo (hoy `toHaveLength(25)`, `:230`) (RO-99) |
| `capabase_core/test/avisos-textos.test.ts` | modificar | la lista `EVENTOS` suma `carpeta_vencida` (RO-99) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | las listas de apagables de `:435` y `:452` suman `carpeta_vencida` (RO-99) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.tsx` | crear | sección «Carpeta de entrega» por props |
| `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` | crear | C21 a C24 |
| `capa_estructura_sass/src/componentes/configuracion/index.ts` | modificar | exporta `SeccionCarpeta` |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | modificar | rótulo de `carpeta_vencida` en las preferencias |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | modificar | carga `api.folderConnection()` solo para un admin y monta la sección; lee `?carpeta=` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` | modificar | C25; su simulador del SDK suma `folderConnection` (RO-99) |
| `capausuario_nicho_juridico/lib/legal.ts` | modificar | frase nueva en «Cuánto tiempo los guardamos» (C35) |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | modificar | caso C35 (sus casos C19, C20 y C23 siguen en verde) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/67/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** En todas las pruebas, `fetch` es un simulador sin red que guarda los ítems que recibe y registra cada
petición (método, URL, cabeceras y cuerpo). Los tokens son inventados (`rt-prueba-1`, `rt-prueba-2`, `at-prueba`) y las
variables se fijan con `vi.stubEnv` usando valores de prueba. La empresa es «Empresa Prueba», el admin es
`admin@ejemplo.cl`, el editor es `editor@ejemplo.cl` y la carpeta elegida, «Documentos Prueba». «Bitácora de la
empresa» = la colección `org_audit` (`logOrg`); «bitácora del trabajo» = `job.audit`.

*Batería de contrato (`carpeta-contrato.test.ts`, que corre `contrato.test-kit.ts` con `interna` sobre
`LocalStorage` en un directorio temporal y con `onedrive` y `google_drive` sobre el simulador):*

- **C1** · Dado cada una de las tres implementaciones con su raíz elegida · Cuando `guardar("Mutuaria Uno/Proyecto
  Sur/Operación 1", "escritura.docx", <bytes>)` · Entonces devuelve la ruta relativa `Mutuaria Uno/Proyecto Sur/Operación
  1/escritura.docx`. En la interna, los bytes quedan en `orgs/<org>/carpeta/Mutuaria Uno/Proyecto Sur/Operación
  1/escritura.docx` y no devuelve ítem. En los externos, la petición de subida apunta a la carpeta raíz de la conexión
  (su id en la URL o en `parents`), ninguna petición de escritura apunta a otro ítem raíz y devuelve `item: { id, marca
  }` con el id y la marca de cambio que dio la respuesta simulada de la subida (S15).
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C1 · guarda bajo la raíz con la ruta pedida»
- **C2** · Dado que `escritura.docx` ya existe en esa ruta y la app no lo creó (sembrado por la prueba) · Cuando
  `guardar` del mismo nombre · Entonces devuelve `…/escritura (2).docx`. En la interna, el archivo previo conserva sus
  bytes. En los externos, el simulador no recibe ningún `PUT`, `PATCH` ni `DELETE` dirigido al ítem previo, y ninguna URL
  ni cuerpo lleva `conflictBehavior=replace`.
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C2 · un nombre ocupado da (2) y no toca el previo»
- **C3** · Dado cada implementación · Cuando `guardar("../otra", "x.docx", <bytes>)` · Entonces rechaza con un
  `HttpError` 400 «Ruta no permitida», el simulador no registra ninguna petición y la interna no escribe nada fuera de
  `orgs/<org>/carpeta`.
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C3 · rechaza una ruta que sale de la raíz»
- **C4** · Dado `onedrive` y `google_drive` con el simulador respondiendo la renovación del token con 400
  `{"error":"invalid_grant"}` · Cuando `guardar` · Entonces rechaza con `AccesoVencidoCarpeta` y el simulador no
  registra ninguna petición de subida. Con `interna`, el caso no aplica: la batería lo salta solo para ella.
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C4 · el acceso vencido sale como AccesoVencidoCarpeta»
- **C5** · Dado `onedrive` con la credencial `rt-prueba-1` y una renovación simulada que entrega `rt-prueba-2` ·
  Cuando `guardar` · Entonces la función de guardar la credencial que recibe el adaptador se llama con `rt-prueba-2`
  antes de la primera petición de subida (`onedrive.md:12`). Pasa igual en `google_drive` si la renovación trae un
  `refresh_token`.
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C5 · el token rotado se entrega para guardarlo»
- **C6** · Dado `POR_CONFIRMAR_ONEDRIVE` y `POR_CONFIRMAR_GOOGLE_DRIVE` · Cuando se leen · Entonces el permiso de
  OneDrive es exactamente `offline_access Files.ReadWrite` (`onedrive.md:11`) y el de Google Drive es exactamente
  `https://www.googleapis.com/auth/drive.file` (S4). Cada tabla trae `autorizacion`, `canje`, `vuelta` (=
  `/api/carpeta/vuelta`), `borrar` y `marca`. La de OneDrive trae además `listar` y `leer`.
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C6 · permiso mínimo y tabla por confirmar»

*Conexión (`carpeta-conexion.test.ts`, por el handler con `MemoryStore` o `FileStore`):*

- **C7** · Dado ninguna de las variables de la carpeta definida · Cuando el admin llama `GET carpeta` y luego `POST
  carpeta/conectar {"proveedor":"onedrive","carpeta":"Documentos Prueba"}` · Entonces `GET` responde 200 con
  `proveedor: "interna"`, `estado: null` y `disponibles: []`. `POST` responde 404 y `conexiones_carpeta` de la empresa
  sigue vacía.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C7 · sin variables, interna y conectar da 404»
- **C8** · Dado `CAPABASE_CLAVE_CIFRADO`, `CARPETA_ONEDRIVE_CLIENT_ID`, `CARPETA_ONEDRIVE_CLIENT_SECRET` y
  `CAPABASE_APP_URL=https://app.ejemplo.cl` con texto · Cuando el admin hace `POST carpeta/conectar
  {"proveedor":"onedrive","carpeta":"Documentos Prueba"}` · Entonces responde 200 con `url`, que empieza con
  `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?`. Sus parámetros traen `scope` = `offline_access
  Files.ReadWrite`, `state`, `code_challenge`, `code_challenge_method=S256` y `redirect_uri` =
  `https://app.ejemplo.cl/api/carpeta/vuelta`. `GET carpeta` responde `disponibles: ["onedrive"]` y todavía no se ha
  guardado ninguna credencial. Con `carpeta` vacía o solo espacios, responde 400 «Escribe el nombre de la carpeta.».
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C8 · conectar arma la autorización con PKCE»
- **C9** · Dado el `state` de C8 y un canje simulado que devuelve `refresh_token: "rt-prueba-1"` · Cuando el mismo
  admin llama `GET carpeta/vuelta?code=cod-prueba&state=<state>` · Entonces responde 303 a
  `/configuracion/empresa?carpeta=conectada`. `conexiones_carpeta` de la empresa tiene un registro con
  `proveedor: "onedrive"`, `estado: "conectada"`, `carpeta: "Documentos Prueba"`, `conectadaPor: "admin@ejemplo.cl"` y
  la credencial cifrada. `JSON.stringify` del registro no contiene `rt-prueba-1`, y `decryptSecret` de la credencial con
  la llave de `CAPABASE_CLAVE_CIFRADO` sí lo contiene.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C9 · la vuelta guarda la credencial cifrada»
- **C10** · Dado un `state` distinto del emitido, o el emitido después de más de 10 minutos · Cuando el admin llama
  `GET carpeta/vuelta?code=cod-prueba&state=<ese>` · Entonces responde 303 a `/configuracion/empresa?carpeta=error`, el
  simulador no registra ninguna petición de canje y `conexiones_carpeta` no cambia.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C10 · un state ajeno o vencido no conecta»
- **C11** · Dado una sesión de editor, una de lector y una de soporte de la misma empresa, y una petición sin sesión ·
  Cuando cada una llama `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta` y `DELETE carpeta` · Entonces las
  tres sesiones reciben 403 y sin sesión se recibe 401. `conexiones_carpeta` y el simulador no registran nada (RO-118).
  Además, la matriz de aislamiento corre los casos de `casos-carpeta.ts`: con la sesión de B, `GET carpeta` no trae
  nada de A y `DELETE carpeta` deja intacto el registro de A en la foto.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C11 · solo un admin» y `pnpm --filter
  @capabase/core exec vitest run test/aislamiento.test.ts` en verde
- **C12** · Dado la conexión de C9 · Cuando el admin llama `GET carpeta` y `GET org/export` · Entonces `GET carpeta`
  responde `proveedor: "onedrive"`, `estado: "conectada"`, `carpeta: "Documentos Prueba"`, `conectadaPor` y
  `conectadaEn`, sin un campo `credencial`. Ni ese cuerpo, ni el zip exportado (todas sus entradas), ni la bitácora de la
  empresa, ni lo escrito en `console.*` durante la prueba contienen `rt-prueba-1`.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C12 · la credencial nunca se muestra»
- **C13** · Dado la conexión de C9 · Cuando el admin llama `DELETE carpeta` · Entonces responde 200,
  `conexiones_carpeta` de la empresa queda vacía, `GET carpeta` responde `proveedor: "interna"` y el trabajo que se
  aprueba después entrega en `orgs/<org>/carpeta/…` sin ninguna petición al simulador.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C13 · desconectar vuelve a la interna»
- **C14** · Dado la conexión de C9 y un trabajo con una salida entregada en OneDrive · Cuando el admin da de baja la
  empresa (`DELETE org` con el nombre exacto) · Entonces `conexiones_carpeta` de esa empresa queda vacía y el simulador
  no registra ninguna petición durante la baja (S18).
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C14 · la baja de la empresa borra la conexión»

*Entregas del motor (`carpeta-entrega.test.ts`, pack de prueba con `deliveryPath`):*

- **C15** · Dado una empresa sin conexión · Cuando un editor aprueba un trabajo y termina la generación · Entonces el
  Word queda en `orgs/<org>/carpeta/<deliveryPath>/<nombre>.docx`, la salida trae el mismo `deliveredTo` que hoy, no
  trae `deliveredIn` ni `deliveredItem` y el simulador no registra peticiones. Las pruebas que ya existen de la carpeta
  (`encontrar-operacion.test.ts`, `registro-eliminacion.test.ts` y `cierre.test.ts`) siguen en verde.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C15 · sin conexión, igual que hoy» y `pnpm --filter
  @capabase/core test` en verde
- **C16** · Dado la empresa conectada a OneDrive (registro de C9) · Cuando un editor aprueba un trabajo · Entonces el
  simulador recibe una subida bajo la carpeta raíz con la ruta `<deliveryPath>/<nombre>.docx`. La salida guarda esa
  ruta en `deliveredTo` y trae `deliveredIn: "onedrive"` y `deliveredItem` con el id y la marca de la respuesta simulada.
  La interna no tiene ese archivo en `orgs/<org>/carpeta/<deliveryPath>/`, y el trabajo queda `generada`.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C16 · conectada, el documento aprobado va a OneDrive»
- **C17** · Dado la empresa conectada a OneDrive · Cuando un editor sube `ficha.txt` a un trabajo con `deliveryPath`
  (`POST jobs/:id/files`) · Entonces el simulador recibe la copia en `<deliveryPath>/ficha.txt`, y el archivo guardado
  trae `folderCopy` con esa ruta, `folderCopyIn: "onedrive"` y `folderCopyItem` con el id y la marca. El original sigue
  en `orgs/<org>/trabajos/<id>/fuentes/` y la interna no tiene `orgs/<org>/carpeta/<deliveryPath>/ficha.txt`.
  · **Respuesta:** issue.md §Respuestas RF-77 · P3
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C17 · la copia del insumo va a OneDrive»
- **C18** · Dado la empresa conectada a OneDrive con dos admins y la renovación simulada que responde 400
  `{"error":"invalid_grant"}` · Cuando un editor aprueba un trabajo · Entonces el trabajo queda `generada`, el Word
  queda en `orgs/<org>/carpeta/<deliveryPath>/` y la salida no trae `deliveredIn`. La conexión pasa a
  `estado: "vencida"` con `vencidaEn`, y `avisos` tiene un registro `carpeta_vencida` por admin y canal (`app` y
  `correo`). Después, otro trabajo aprobado entrega en la interna, el simulador no registra ninguna petición nueva y
  `avisos` no suma registros `carpeta_vencida`.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C18 · acceso vencido: avisa una vez y guarda en la interna»
- **C19** · Dado la empresa conectada a OneDrive y un trabajo con: una salida entregada fuera (`deliveredItem` id
  `od-1`), un insumo con copia fuera (`folderCopyItem` id `od-2`), un insumo quitado cuya copia fuera quedó en
  `copiasExternasSueltas` (id `od-3`), los tres sin cambios en el simulador; un ítem `od-ajeno` sembrado en la misma
  carpeta del simulador que la app no creó; y un archivo sembrado en la interna con la misma ruta relativa que la salida
  · Cuando un editor llama `DELETE jobs/:id` · Entonces responde 200 y el trabajo ya no existe. El simulador ya no tiene
  `od-1`, `od-2` ni `od-3`, sigue teniendo `od-ajeno`, y ninguna petición nombra `od-ajeno`. El archivo sembrado en la
  interna conserva sus bytes. La bitácora de la empresa no tiene líneas `archivos dejados en la carpeta`.
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-borrado.test.ts` › «C19 · la baja borra fuera solo lo propio sin cambios»
- **C20** · Dado el catálogo de avisos · Cuando se lee `catalogoAvisos.carpeta_vencida` · Entonces trae
  `destinatarios: "admins"`, `canales: ["app", "correo"]`, `apagable: true`, asunto «El acceso a tu carpeta venció» y
  cuerpo «El acceso de {empresa} a su carpeta en {proveedor} venció. Los documentos nuevos se guardan en la carpeta
  interna de {producto}. Conéctala de nuevo en {enlace}.». En el registro de C18, `{proveedor}` vale «OneDrive» y
  `{enlace}` termina en `/configuracion/empresa`.
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C20 · texto de carpeta_vencida»

*Pantalla (`seccion-carpeta.test.tsx` y `pagina-empresa.test.tsx`, con el SDK simulado):*

- **C21** · Dado `SeccionCarpeta` con `estado = { proveedor: "interna", estado: null, disponibles: ["onedrive",
  "google_drive"] }` · Cuando se monta · Entonces muestra el título «Carpeta de entrega», el texto «Los documentos se
  guardan en la carpeta interna.», un campo con etiqueta «Nombre de la carpeta» y los botones «Conectar OneDrive» y
  «Conectar Google Drive», deshabilitados mientras el campo está vacío. Con `disponibles: ["onedrive"]` no existe
  «Conectar Google Drive». Con `disponibles: []` y `proveedor: "interna"`, la sección no muestra nada.
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C21 · estado interna»
- **C22** · Dado C21 con «Documentos Prueba» escrito · Cuando se hace clic en «Conectar OneDrive» · Entonces
  `onConectar` recibe `("onedrive", "Documentos Prueba")`. Mientras está en vuelo, ese botón dice «Conectando…»
  (U+2026) y los dos botones quedan deshabilitados; un segundo clic no vuelve a llamar. Si se resuelve con la `url`, el
  botón sigue en vuelo (`mantenerTrasExito`) y se llama a `window.location.assign(url)`. Si rechaza sin red, los botones
  se rehabilitan y junto a la sección aparece «No hay conexión con el servidor. Revisa tu conexión e inténtalo de
  nuevo.».
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C22 · conectar con Regla D»
- **C23** · Dado `estado = { proveedor: "onedrive", estado: "conectada", carpeta: "Documentos Prueba", conectadaPor:
  "admin@ejemplo.cl", conectadaEn: <fecha>, disponibles: ["onedrive"] }` · Cuando se monta y se hace clic en
  «Desconectar» · Entonces antes del clic se ve un texto que contiene «Conectada a OneDrive en la carpeta «Documentos
  Prueba»» y «admin@ejemplo.cl». En vuelo, el botón dice «Desconectando…» (U+2026) y queda deshabilitado. Al
  resolver, `onDesconectar` se llamó una vez y la sección vuelve al estado de C21. Si rechaza con un error sin detalle,
  el botón se rehabilita y aparece «Algo no salió bien. Inténtalo de nuevo.».
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C23 · desconectar»
- **C24** · Dado `estado = { proveedor: "onedrive", estado: "vencida", carpeta: "Documentos Prueba", disponibles:
  ["onedrive"] }` · Cuando se monta · Entonces muestra «El acceso a OneDrive venció. Los documentos se guardan en la
  carpeta interna hasta que la conectes de nuevo.» y un botón «Conectar de nuevo». El clic en ese botón llama a
  `onConectar("onedrive", "Documentos Prueba")` con la Regla D de C22.
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C24 · acceso vencido»
- **C25** · Dado `PaginaEmpresa` con el SDK simulado · Cuando entra un admin, cuando entra un editor y cuando entra el
  admin con `?carpeta=conectada` y con `?carpeta=error` · Entonces con el admin se llama una vez a
  `api.folderConnection()` y se ve «Carpeta de entrega». Con el editor, `api.folderConnection` no se llama y «Carpeta de
  entrega» no aparece. Con `?carpeta=conectada` se ve «La carpeta quedó conectada.» y con `?carpeta=error`, «No se pudo
  conectar la carpeta. Inténtalo de nuevo.». Si `api.folderConnection()` rechaza por falta de red, la sección muestra
  «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» y el nombre de la empresa sigue a la
  vista.
  · **Respuesta:** issue.md §Respuestas RF-77 · P1
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C25 · la sección solo para un admin»
- **C26** · Dado la rama terminada · Cuando se corre `git diff origin/dev...HEAD -- 'capabase_core/package.json'
  'capa_estructura_sass/package.json' 'pnpm-lock.yaml' ':(exclude).fabrica'` · Entonces la salida es vacía (sin
  dependencias nuevas, `issue.md:16`).
  · **Verifica:** ese comando, con salida vacía

*Listar, leer y borrar en la batería (`carpeta-contrato.test.ts`):*

- **C27** · Dado `interna` y `onedrive` con la carpeta `Entrada` bajo la raíz, que tiene `a.pdf` (3 bytes) y una
  subcarpeta `sub` con `b.pdf` · Cuando `listar("Entrada")`, luego `leer(<id de a.pdf>, 10)` y luego `leer(<id de
  a.pdf>, 2)` · Entonces `listar` devuelve un solo elemento, `{ nombre: "a.pdf", tamano: 3, id: <texto> }`, sin `sub` ni
  `b.pdf`. El primer `leer` devuelve los 3 bytes. El segundo rechaza con `HttpError` 413, y en `onedrive` sin pedir el
  contenido (el tamaño listado ya pasa el tope). `listar("../x")` rechaza con 400 «Ruta no permitida» y
  `listar("No Existe")` devuelve `[]`. En `google_drive`, `listar` y `leer` son `undefined`.
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C27 · listar y leer, con tope»
- **C28** · Dado `onedrive` con una carpeta cuyo listado simulado llega en dos páginas (la primera con
  `@odata.nextLink`) y un `content` simulado que responde 302 a `https://descarga.ejemplo/tmp-1` · Cuando `listar` y
  luego `leer` de un archivo de la segunda página que el listado anunció de 4 bytes y cuyo contenido trae 20 · Entonces
  `listar` trae los archivos de las dos páginas. La petición a `https://descarga.ejemplo/tmp-1` no lleva la cabecera
  `Authorization` (`onedrive.md:19-20`). `leer` con tope 10 rechaza con `HttpError` 413 sin devolver bytes: el cuerpo se
  corta apenas pasa el tope (RO-110).
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C28 · OneDrive pagina y descarga sin Authorization»
- **C29** · Dado `onedrive` y `google_drive` con un ítem creado por `guardar` (su `item`) · Cuando `borrar(item)` en
  tres casos: el ítem sigue con la misma marca; el ítem cambió en el simulador (otra marca); el ítem ya no está
  (404) · Entonces devuelve `"borrado"` y el ítem ya no está en el simulador; devuelve `"cambiado"` y el ítem sigue en el
  simulador con sus bytes; devuelve `"no_esta"`. En OneDrive, el `DELETE` lleva `If-Match` con la marca (S15). Con la
  renovación en `invalid_grant`, rechaza con `AccesoVencidoCarpeta`. Con `interna`, el caso no aplica: la batería lo
  salta solo para ella.
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C29 · borrar solo lo que sigue sin cambios»

*Borrado fuera en la baja, la retención y el cierre (`carpeta-borrado.test.ts`, motor con el pack de prueba):*

- **C30** · Dado el trabajo de C19, pero con `od-2` cambiado en el simulador (otra marca) · Cuando el editor
  `editor@ejemplo.cl` llama `DELETE jobs/:id` · Entonces responde 200, el simulador ya no tiene `od-1` ni `od-3` y
  sigue teniendo `od-2` con sus bytes. La bitácora de la empresa tiene una línea con `by: "editor@ejemplo.cl"`,
  `action: "archivos dejados en la carpeta"`, `detail: "Se dejó 1 archivo en OneDrive. Motivo: cambios hechos fuera de
  la app."` y sin `jobId`, y esa línea sigue ahí después de la baja.
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-borrado.test.ts` › «C30 · lo cambiado se deja y la bitácora lo dice»
- **C31** · Dado el trabajo de C19 en dos empresas: en una, el admin desconectó la carpeta antes de la baja; en la
  otra, la conexión está `vencida` · Cuando el editor llama `DELETE jobs/:id` en cada una · Entonces las dos responden
  200 y el simulador no registra ninguna petición. El simulador sigue teniendo `od-1`, `od-2` y `od-3`. La bitácora de
  cada empresa tiene una línea `archivos dejados en la carpeta`: en la primera, con `detail` «Se dejaron 3 archivos en
  OneDrive. Motivo: carpeta desconectada.»; en la segunda, con «Se dejaron 3 archivos en OneDrive. Motivo: acceso a la
  carpeta vencido.».
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-borrado.test.ts` › «C31 · carpeta desconectada o vencida: no se toca»
- **C32** · Dado el trabajo de C19 y el simulador en dos casos: todo `DELETE` y toda consulta de un ítem responden 503;
  o la renovación responde `invalid_grant` · Cuando el editor llama `DELETE jobs/:id` · Entonces responde 200 y el
  trabajo ya no existe. El simulador sigue teniendo `od-1`, `od-2` y `od-3`. La bitácora de la empresa tiene
  una línea `archivos dejados en la carpeta`: con 503, «Se dejaron 3 archivos en OneDrive. Motivo: el proveedor no
  respondió.»; con `invalid_grant`, «Se dejaron 3 archivos en OneDrive. Motivo: acceso a la carpeta vencido.», y además
  la conexión queda `estado: "vencida"`.
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-borrado.test.ts` › «C32 · una falla del proveedor no frena la baja»
- **C33** · Dado dos empresas conectadas a OneDrive con un trabajo como el de C19 cuyo `updatedAt` pasó el plazo de
  retención: una con `retentionMode: "borrar"` y la otra con `"anonimizar"`; y en la segunda, un ítem `od-2` cambiado ·
  Cuando corre `purgeExpired()` · Entonces en la primera el trabajo ya no existe y el simulador ya no tiene sus `od-1`,
  `od-2` ni `od-3`. En la segunda, el trabajo queda con `anonymizedAt`, el simulador ya no tiene sus `od-1` ni `od-3` y
  sigue teniendo su `od-2`, y su bitácora tiene una línea con `by: "sistema"`, `action: "archivos dejados en la
  carpeta"` y `detail` «Se dejó 1 archivo en OneDrive. Motivo: cambios hechos fuera de la app.».
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-borrado.test.ts` › «C33 · la retención borra fuera lo propio sin cambios»
- **C34** · Dado un trabajo con cierre (plantilla con `closing.replaces`) cuyo borrador acompañante se entregó en
  OneDrive (`deliveredItem` id `od-b`), en tres casos: `od-b` sin cambios y la carpeta conectada; `od-b` cambiado (otra
  marca); la carpeta desconectada · Cuando se aprueba el cierre y termina su generación · Entonces en los tres casos el
  borrador queda con `replacedBy` = id de la salida nueva. Sin cambios: el simulador ya no tiene `od-b` y la salida
  nueva trae `deliveredIn: "onedrive"`. Cambiado: `od-b` sigue en el simulador y la línea `cierre generado` de la
  bitácora del trabajo termina en « · El borrador de la carpeta se modificó fuera de la app y se dejó donde estaba.»
  (el texto de hoy, `capabase.ts:2464`). Desconectada: el simulador no registra ninguna petición, la salida nueva queda
  en la interna y la línea termina en « · El borrador de la carpeta se dejó en OneDrive. Motivo: carpeta desconectada.».
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-borrado.test.ts` › «C34 · el informe definitivo reemplaza fuera solo lo propio sin cambios»

*Política de privacidad (`capausuario_nicho_juridico/lib/retencion.test.ts`):*

- **C35** · Dado `TEXTOS_LEGALES` · Cuando se lee la sección de `privacidad` con título «Cuánto tiempo los guardamos» ·
  Entonces sigue con 2 párrafos. El primero empieza igual que hoy («Las operaciones, con sus documentos, se conservan el
  plazo que elige el administrador de tu estudio;») y termina en «tiempos de cada etapa. En tu carpeta de OneDrive o
  Google Drive se borran solo los archivos que la app creó y que nadie cambió, mientras siga conectada; los demás los
  administras tú.». `version` sigue en `"0.1"` y `fecha` en `"2026-12-22"`. El caso C23 de ese archivo sigue en verde.
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capausuario_nicho_juridico/lib/retencion.test.ts` › «RF-77 · C35 · la política dice qué se borra en la carpeta externa»

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - En la base se escriben una colección nueva por empresa (`conexiones_carpeta`), los campos `deliveredIn`,
    `deliveredItem`, `folderCopyIn`, `folderCopyItem` y `copiasExternasSueltas` en `jobs`, registros en `avisos` y líneas
    en `org_audit`.
  - En la cuenta del cliente (OneDrive o Google Drive) la app escribe y, desde P2, **borra**. Ninguna de las dos cosas
    se puede deshacer desde la app. El borrado solo actúa sobre ids que la app guardó al crear el ítem y con la marca sin
    cambios (C19, C29 y C30).
  - No sale nada mientras el ambiente no tenga las variables de la carpeta. Las pega `smorales-ia` (plan §5 B). Las
    pruebas usan solo el simulador.
- **Riesgo de seguridad:** credenciales OAuth de terceros. Van cifradas (AES-256-GCM sobre la llave de
  `CAPABASE_CLAVE_CIFRADO`), nunca en una respuesta, un log, un aviso a Sentry ni la exportación (C12). La vuelta exige
  la sesión del admin y el `state` emitido (C10), y el PKCE va en S256. Ningún valor de secreto se lee, imprime ni
  escribe (skill `stack-app` §Doppler). La descarga temporal de OneDrive no recibe el token (C28).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts`, `capabase_core/src/engine/retencion.ts` y
  `capabase_core/src/api/**` (`rutas.ts`, `handler.ts`), que son riesgo alto según la skill `reglas-proyecto` («Qué mira
  cada agente») y `riesgo.reglas_proyecto`. No toca `.claude/`, `.github/`, `package.json` ni el despliegue. Si el
  constructor agregara una dependencia o tocara `railway.json`, seguiría alto y además rompería C26 o el NO.
- **S1** · Variables nuevas: `CARPETA_ONEDRIVE_CLIENT_ID`, `CARPETA_ONEDRIVE_CLIENT_SECRET`,
  `CARPETA_GOOGLE_CLIENT_ID` y `CARPETA_GOOGLE_CLIENT_SECRET`, más `CAPABASE_CLAVE_CIFRADO` (Spec RF-77) y
  `CAPABASE_APP_URL` (ya existe, diseño §15). Un proveedor está disponible solo si la llave y sus dos variables tienen
  texto. Se leen en cada petición, igual que `ingresoGoogleActivo`. Fuente: plan §5 B («las que defina la tanda 5»).
  Son variables aparte de `GOOGLE_CLIENT_ID` (RF-50), para que el ingreso con Google y la carpeta se prendan por
  separado.
- **S2** · Una sola vuelta, `GET carpeta/vuelta`, para los dos proveedores (el proveedor queda guardado con el `state`
  pendiente). Es una ruta `emp`, con la sesión del admin: la cookie de sesión de usuario es `SameSite=Lax`
  (`handler.ts:53-56`) y viaja en la redirección del proveedor. Así no se agrega ninguna ruta pública.
- **S3** · «Carpeta elegida» = un nombre que escribe el admin, saneado con `safeSegment` (`storage.ts:41`) y ubicado en
  la raíz de su unidad. Al volver del proveedor, la app la crea. En OneDrive, si ya existe, la usa: una carpeta no se
  «pisa», y lo nuevo cae dentro con «(2)» si el nombre está ocupado (C2). En Google Drive, con `drive.file`, la app solo
  ve lo que creó, así que crea la suya. La estructura dentro de esa carpeta es la del `deliveryPath` del pack.
- **S4** · Permiso mínimo: OneDrive `offline_access Files.ReadWrite` (`onedrive.md:11`), que también permite listar y
  leer la carpeta de entrada. Google Drive `https://www.googleapis.com/auth/drive.file`, con `access_type=offline` y
  `prompt=consent` para recibir el token de renovación. Con ese permiso, Google Drive no ve los archivos que deja el
  cliente, por eso no trae `listar` ni `leer` (Respuesta INT-1 · P3). Los datos de Google quedan **por confirmar**.
- **S5** · Las copias de los insumos van a la carpeta conectada, igual que los documentos aprobados (Respuesta P3).
- **S6** · Borrado fuera (Respuesta P2, corrige el S6 anterior): la baja de un trabajo, la retención con «borrar» y con
  «anonimizar» y el cierre (RF-71) borran en la carpeta externa solo los ítems registrados en `deliveredItem`,
  `folderCopyItem` y `copiasExternasSueltas`, uno por uno por su id y solo si su marca no cambió. Nada se busca por
  nombre ni por ruta en la carpeta externa: lo que la app no registró, no lo toca.
- **S7** · «Acceso vencido» = la renovación responde 400 `invalid_grant`, o el proveedor responde 401 justo después de
  renovar (`onedrive.md:12-14`, «se revocan al cambiar la contraseña»). Cualquier otra falla al guardar es de RF-76.
  Al borrar, el acceso vencido pasa la conexión a `vencida` con el mismo aviso de C18 (C32).
- **S8** · El aviso `carpeta_vencida` usa como período el `conectadaEn` de la conexión: un aviso por admin y canal por
  cada conexión que vence (RF-25, clave evento + empresa + persona + período). Una reconexión trae otro período.
  Puede apagarse porque no es de seguridad ni de cobro (RF-27).
- **S9** · Desconectar borra el registro y la credencial. No llama al proveedor para revocar el token (no hay dato en
  `onedrive.md`, por confirmar).
- **S10** · El sufijo de carpeta de RF-62 (`deliveryFolderTaken`, `capabase.ts:1431`) y el `ensureDir` de `createJob`
  siguen mirando la interna. En la externa, un nombre repetido da «(2)» (C2), así que nunca se pisa nada.
- **S11** · Conectar y desconectar no exigen la cuenta activa, igual que `PATCH settings` (`capabase.ts:991-992`: solo
  `requireRole(s, "admin")`).
- **S12** · Un registro `conectada` con las variables del proveedor ya borradas se trata como la interna: se entrega en
  la interna, sin aviso ni petición (ADR-050, «apagado sin sus variables»). Al borrar, cuenta como «carpeta
  desconectada».
- **S13** · Un `state` vence a los 10 minutos, como la cookie del ingreso con Google (`auth/google.ts:29`).
- **S14** · Lo que se deja fuera queda en la **bitácora de la empresa** (`org_audit`, la que Privacidad muestra a los
  admins, RF-75), sin `jobId`: así sobrevive a la limpieza del trabajo (`capabase.ts:1674`). Es una línea por trabajo,
  proveedor y motivo: `action` «archivos dejados en la carpeta» y `detail` «Se dejó 1 archivo en {proveedor}. Motivo:
  {motivo}.», o «Se dejaron {n} archivos en {proveedor}. Motivo: {motivo}.». `{proveedor}` es «OneDrive» o «Google
  Drive». Los motivos son «cambios hechos fuera de la app», «carpeta desconectada», «acceso a la carpeta vencido» y «el
  proveedor no respondió». `by` es el correo de quien borra o «sistema» en la retención (`stages.ts:11`). No lleva
  nombres de archivos ni rutas, porque la ruta nombra la operación que se está borrando (RF-75). En el cierre, la nota
  va en la línea `cierre generado` del trabajo, como hoy (`capabase.ts:2464`). Fuente: `issue.md:16` («el supuesto más
  simple, escrito en la spec») y Respuesta P1 (textos sobrios del mismo estilo).
- **S15** · «Sin cambios» = la marca de cambio que el proveedor dio al crear el ítem sigue igual: en OneDrive, el
  `eTag` (el `DELETE` va con `If-Match`; un 412 es «cambiado»); en Google Drive, `version` (se consulta antes de
  borrar). Las dos marcas cambian con cualquier cambio, también al renombrar o mover el archivo: ante la duda, se
  deja. Las dos van **por confirmar**.
- **S16** · «Carpeta desconectada» = al borrar, la empresa no tiene conexión, la tiene con otro proveedor o el
  proveedor está apagado (S12). «Acceso vencido» = la conexión del mismo proveedor está `vencida`. En los dos casos no
  se llama al proveedor.
- **S17** · Un ítem que ya no está (404) cuenta como borrado y no deja línea. Cualquier otra falla al borrar deja el
  ítem con el motivo «el proveedor no respondió» y no frena la baja ni la purga (C32).
- **S18** · La baja de la empresa borra la conexión y no llama al proveedor: la Respuesta P2 nombra la baja de una
  operación, la retención, la anonimización y el informe definitivo, no la baja de la empresa (P1).
- **S19** · La frase de privacidad se suma sin subir `version` ni cambiar `fecha`: los textos siguen
  `preliminar: true` (`legal.ts:19`) y los sube el responsable al aprobarlos (`legal.ts:2-5`). Así lo hizo #66 RF-75.
- **S20** · Forma de listar y leer para RF-78: `listar(rutaRelativa)` devuelve solo los archivos del primer nivel como
  `{ nombre, id, tamano }`. `leer(id, tope)` devuelve los bytes o rechaza con 413 al pasar el tope. En la interna, `id`
  es la ruta relativa. Una carpeta que no existe da `[]`.

## 7. Preguntas abiertas
- P1 · ¿La baja de la empresa (`DELETE org`) también borra en OneDrive o Google Drive lo que la app creó sin cambios?
  Se construye que no (S18), porque la Respuesta P2 no la nombra. · **Bloquea:** no · **Se resuelve con:** `issue.md`
  §Respuestas (RF-77 · P2 nombra los cuatro casos).
- P2 · ¿La portada del nicho jurídico (`capausuario_nicho_juridico/lib/pack.ts:490`, «al vencer el plazo se borran con
  los archivos que la app guardó en tu carpeta») suma la misma salvedad que la política de privacidad? Se deja igual,
  porque la Respuesta P2 solo cambia la política. La skill `reglas-proyecto` §Mensajes pide que un texto público solo
  prometa lo que el código hace, y con P2 un archivo cambiado fuera ya no se borra. · **Bloquea:** no · **Se resuelve
  con:** `issue.md` §Respuestas.

## 8. Fuera de la Spec
- Dejar en la bitácora de la empresa quién conectó o desconectó la carpeta: RF-75 lista lo que registra la bitácora y
  no incluye esto. Puede pedirse aparte.
- Elegir la carpeta navegando la unidad del cliente (explorador o selector de Google): la Spec dice «la carpeta
  elegida» sin decir cómo. Aquí se escribe su nombre (S3).
- Revocar el token en el proveedor al desconectar (S9) y confirmar con las cuentas reales los campos «por confirmar»
  (subida, borrado, marca, listado y descarga): plan §5 C.3, etapa del responsable (#68).
- Nombrar a Microsoft y Google en «Quién más los procesa» de la política de privacidad cuando una empresa conecta su
  carpeta: la Respuesta P2 fija solo la frase de la retención.
- Documentar las variables en `docs/brain/despliegue.md` y en el diseño §15: el README del núcleo basta para esta tanda,
  y `smorales-ia` las pega en Doppler (plan §5 B).
