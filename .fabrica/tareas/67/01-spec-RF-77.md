# Spec · tarea 67 · RF-77 · Carpeta del cliente: interna, OneDrive y Google Drive

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Tanda:** bloque 2 de 8
  («carpeta: volver a guardar y conectores», junto con RF-76)

## 1. Objetivo
Hoy la carpeta de entrega vive dentro del almacenamiento interno (`orgs/<org>/carpeta` en el bucket). Con este cambio,
el administrador de una empresa puede conectar su OneDrive o su Google Drive desde `/configuracion/empresa`, y los
documentos aprobados y las copias de los insumos se guardan ahí, bajo la carpeta que eligió. Si no conecta nada, todo
sigue igual que hoy. Si el acceso vence, la app avisa y vuelve a guardar en la carpeta interna. Los dos conectores
externos quedan apagados mientras falten sus variables (ADR-050).

## 2. Contexto (fuentes)
- **Spec §1.15 · RF-77** (la fuente del requisito): la carpeta de entrega queda separada del almacenamiento interno,
  detrás de una interfaz con tres implementaciones (`interna`, que es la actual, `onedrive` y `google_drive`). La
  implementación se elige por empresa. Un admin conecta su cuenta con el permiso mínimo y puede desconectarla. Las
  credenciales se guardan cifradas con `CAPABASE_CLAVE_CIFRADO` y nunca se muestran. La app escribe solo bajo la carpeta
  elegida, con la estructura mutuaria, proyecto y operación, y nunca borra ni pisa un archivo que no creó. Si el acceso
  vence, avisa y sigue guardando en la interna. Las tres pasan una misma batería de contrato.
- **Spec §1.15 · RF-76** (mismo bloque): pone el límite de esta spec. Una falla de la carpeta que no sea de acceso
  (reintentos, «No se pudo guardar en la carpeta», «Volver a guardar», falla al copiar un insumo) es de RF-76.
- **Spec §1.13 · RN-11**: ningún documento llega a la carpeta del cliente sin la aprobación de una persona con rol para
  aprobar. Hoy la entrega ocurre solo en `generateOne`, que corre después de `approve` (`capabase.ts:2514-2531`,
  `:2662-2672`).
- **Spec §1.13 · RN-12**: solo datos ficticios en las pruebas.
- **Spec §1.7 · RF-25 / RF-27 / RF-29 / RF-30**: avisos con clave de idempotencia y texto fijo para cada evento.
  Pueden apagarse todos menos los de seguridad y los de cobro. **RN-06**: textos sobrios.
- **Spec §1.9 · RF-34 / RF-35**: las pantallas comunes viven en el paquete y `/configuracion/empresa` está montada en
  los nichos.
- **ADR-050**: carpeta de entrega separada del almacenamiento, un conector por empresa, los dos externos construidos y
  todo lo externo apagado y probado con respuestas simuladas. **ADR-030**: el bucket sigue siendo el almacenamiento
  interno. **ADR-045**: nada del rubro en el núcleo; la estructura de carpetas sale de `deliveryPath` del pack.
  **ADR-002**: lo que sirve a todos los nichos va en el núcleo.
- **RO-106** (tres almacenes, mismo contrato), **RO-110** (cuerpos acotados), **RO-118** (sesión y rol en cada ruta,
  con su caso de aislamiento) y **RO-99** (un agregado no rompe pruebas viejas: §4 lista las pruebas que cuentan
  eventos, rutas o colecciones).
- **Referencia de API:** `capa_estructura_sass/referencias/onedrive.md` trae el ingreso, los permisos `offline_access` y
  `Files.ReadWrite`, la renovación con rotación del token, la creación de carpetas y su tabla «Por confirmar». Google
  Drive no tiene referencia: todos sus datos quedan por confirmar (`issue.md:16`; `onedrive.md:30-31`).
- **Plan de cierre** `capa_estructura_sass/06-plan-cierre-tandas.md` §4 («se construyen OneDrive y Google Drive») y §5 B
  (las variables de la carpeta «las que defina la tanda 5»; `CAPABASE_CLAVE_CIFRADO` sale del generador de Doppler).
- **Código medido (FA-48):** el requisito no está construido. `storage/storage.ts:5-8` anuncia OneDrive y Google Drive
  como trabajo futuro. `CAPABASE_CLAVE_CIFRADO` no aparece en el código. El cifrado AES-256-GCM ya existe en
  `plataforma/totp.ts:102-126` (`encryptSecret` y `decryptSecret`). El ingreso con Google (`auth/google.ts`) ya usa
  `state`, PKCE S256, `fetch` sin dependencias y una tabla `POR_CONFIRMAR_GOOGLE`. El patrón de batería compartida está
  en `cobro/contrato.test-kit.ts`.
- Sin ⚠ en el mapa para RF-77, RF-76 ni RN-11.

## 3. Alcance
**SÍ**
- Un contrato `CarpetaCliente` en el núcleo, con tres implementaciones: `interna` (la carpeta actual
  `orgs/<org>/carpeta` sobre `FileStorage`, con las mismas rutas y nombres que hoy), `onedrive` (Microsoft Graph con
  `fetch`) y `google_drive` (API de Drive con `fetch`). Cada externo exporta su tabla «por confirmar» con los extremos,
  los permisos y los supuestos.
- Una batería de contrato compartida (`contrato.test-kit.ts`) que corren las tres. Mide cuatro cosas: escribe bajo la
  raíz con la ruta pedida; un nombre ocupado da «(2)» y el archivo previo no se toca; `..` se rechaza; y, solo en los
  externos, el acceso vencido sale como un error propio y el token rotado se entrega para guardarlo.
- La conexión por empresa (colección por empresa `conexiones_carpeta`, abierta con `paraEmpresa`), solo para un admin:
  ver el estado, conectar (OAuth con `state` y PKCE S256 y la carpeta raíz elegida), volver del proveedor y
  desconectar. La credencial va cifrada con `CAPABASE_CLAVE_CIFRADO` y no sale en ninguna respuesta, exportación,
  bitácora ni log.
- Interruptor: un proveedor queda disponible solo si `CAPABASE_CLAVE_CIFRADO` y sus dos variables propias tienen texto.
  Sin ellas, conectar responde 404 y la empresa usa la interna.
- Las entregas del motor pasan por la carpeta de la empresa: el documento generado en `generateOne` y la copia del
  insumo en `acceptUploads`. Lo entregado fuera queda marcado con `deliveredIn` o `folderCopyIn`.
- Acceso vencido (la renovación responde `invalid_grant` o el proveedor responde 401 después de renovar): la conexión
  pasa a `vencida`, cada admin recibe una vez el aviso `carpeta_vencida` (app y correo) y el documento se guarda en la
  interna. El trabajo no falla. Mientras siga vencida, no se llama al proveedor.
- La baja de un trabajo (`deleteJob`), la retención y el cierre (RF-71) no tocan lo entregado en una carpeta externa:
  ninguna petición al proveedor y ningún borrado en la interna con esa ruta (S6).
- La baja de la empresa (`deleteOrg`) borra el registro de `conexiones_carpeta` (credencial incluida).
- La sección «Carpeta de entrega» en `/configuracion/empresa` del paquete, solo para un admin: estado interna,
  conectada o vencida, el campo del nombre de la carpeta, «Conectar OneDrive» y «Conectar Google Drive» (solo los
  disponibles), «Desconectar» y «Conectar de nuevo». Sigue la Regla D y muestra el resultado de la vuelta
  (`?carpeta=conectada|error`).
- El evento `carpeta_vencida` en el catálogo y en los textos, con su rótulo en las preferencias.
- Las variables nuevas, documentadas en `capabase_core/README.md` §Variables de entorno.

**NO**
- La falla de la carpeta que no es de acceso (5xx, red, tope del proveedor): no se reintenta 5 veces, no aparece «No se
  pudo guardar en la carpeta» ni el botón «Volver a guardar», y la falla al copiar un insumo no se informa. Todo eso es
  de RF-76 (misma tanda, mismo bloque 2 · Spec §1.15, `01-spec-RF-76.md`). Aquí solo se distingue «acceso vencido» de
  lo demás.
- Listar o leer la carpeta de entrada vigilada, o crear operaciones desde ella: es RF-78 (misma tanda, bloque 3 · Spec
  §1.15). Aquí el contrato solo escribe y consulta si un nombre existe.
- «Desde mi carpeta» (`GET folder`, `GET jobs/:id/folder`, `POST jobs/:id/folder/import`) sigue leyendo la interna.
- La decisión del sufijo de carpeta de RF-62 (`deliveryFolderTaken`) y el `ensureDir` de `createJob` siguen sobre la
  interna (S10).
- Borrar, mover o reemplazar algo en OneDrive o Google Drive, también lo que la app creó (S6 · P2).
- Revocar el token en el proveedor al desconectar (S9) · elegir la carpeta con un explorador de la unidad · un
  conector distinto de los tres.
- Dependencias nuevas (`issue.md:16`): sin SDK de Microsoft ni de Google. Tampoco se tocan `package.json` ni el lockfile.
- La cola persistente (RF-79, bloque 1), el trabajo nocturno (RF-80) y la vista previa nocturna, Flow y Lemon Squeezy.
- El nicho genérico y el jurídico: no se tocan sus archivos (re-exportan la página del paquete, RF-35). Tampoco
  `storage/s3-storage.ts`, `storage/storage-env.ts` ni la Spec.
- Bitácora de conectar o desconectar (§8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/carpeta/contrato.ts` | crear | interfaz `CarpetaCliente` (`kind`, `guardar`, `existe`), error `AccesoVencidoCarpeta`, tipos de proveedor |
| `capabase_core/src/carpeta/interna.ts` | crear | implementación `interna` sobre `FileStorage` en `orgs/<org>/carpeta` (las rutas de hoy) |
| `capabase_core/src/carpeta/onedrive.ts` | crear | implementación `onedrive` (Graph con `fetch`), renovación con rotación y `POR_CONFIRMAR_ONEDRIVE` |
| `capabase_core/src/carpeta/google-drive.ts` | crear | implementación `google_drive` (Drive v3 con `fetch`) y `POR_CONFIRMAR_GOOGLE_DRIVE` |
| `capabase_core/src/carpeta/conexion.ts` | crear | conexión por empresa: estado, conectar, vuelta, desconectar, cifrado, elegir la carpeta, pasar a vencida y avisar |
| `capabase_core/src/carpeta/contrato.test-kit.ts` | crear | batería de contrato compartida (código de pruebas, como `cobro/contrato.test-kit.ts`) |
| `capabase_core/src/engine/capabase.ts` | modificar | `generateOne` y `acceptUploads` entregan por la carpeta de la empresa; baja, retención y cierre saltan lo externo; `deleteOrg` borra la conexión |
| `capabase_core/src/api/rutas.ts` | modificar | filas `emp` de `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta` y `DELETE carpeta` |
| `capabase_core/src/api/handler.ts` | modificar | las cuatro rutas, con `requireRole(s, "admin")` antes de leer o escribir |
| `capabase_core/src/types.ts` | modificar | `EstadoCarpeta` (respuesta pública), `deliveredIn` en `GeneratedOutput`, `folderCopyIn` en `StoredFile` |
| `capabase_core/src/client.ts` | modificar | `api.folderConnection()`, `api.connectFolder({ proveedor, carpeta })` y `api.disconnectFolder()` |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `carpeta_vencida` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `carpeta_vencida` (admins, app y correo, apagable) |
| `capabase_core/README.md` | modificar | variables nuevas en §Variables de entorno y su interruptor |
| `capabase_core/test/carpeta-contrato.test.ts` | crear | corre la batería con las tres implementaciones (C1 a C6) |
| `capabase_core/test/carpeta-conexion.test.ts` | crear | rutas, roles, cifrado, vuelta y desconectar (C7 a C14) |
| `capabase_core/test/carpeta-entrega.test.ts` | crear | entregas del motor, acceso vencido y baja (C15 a C20) |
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

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/67/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** En todas las pruebas, `fetch` es un simulador sin red. Los tokens son inventados (`rt-prueba-1`,
`rt-prueba-2`, `at-prueba`) y las variables se fijan con `vi.stubEnv` usando valores de prueba. La empresa es «Empresa
Prueba», el admin es `admin@ejemplo.cl` y la carpeta elegida, «Documentos Prueba».

*Batería de contrato (`carpeta-contrato.test.ts`, que corre `contrato.test-kit.ts` con `interna` sobre
`LocalStorage` en un directorio temporal y con `onedrive` y `google_drive` sobre el simulador):*

- **C1** · Dado cada una de las tres implementaciones con su raíz elegida · Cuando `guardar("Mutuaria Uno/Proyecto
  Sur/Operación 1", "escritura.docx", <bytes>)` · Entonces devuelve la ruta relativa `Mutuaria Uno/Proyecto Sur/Operación
  1/escritura.docx`. En la interna, los bytes quedan en `orgs/<org>/carpeta/Mutuaria Uno/Proyecto Sur/Operación
  1/escritura.docx`. En los externos, la petición de subida del simulador apunta a la carpeta raíz de la conexión (su
  id en la URL o en `parents`) y ninguna petición de escritura apunta a otro ítem raíz.
  · **Verifica:** `capabase_core/test/carpeta-contrato.test.ts` › «C1 · guarda bajo la raíz con la ruta pedida»
- **C2** · Dado que `escritura.docx` ya existe en esa ruta y la app no lo creó (sembrado por la prueba) · Cuando
  `guardar` del mismo nombre · Entonces devuelve `…/escritura (2).docx`. En la interna, el archivo previo conserva sus
  bytes. En los externos, el simulador no recibe ningún `PUT`, `PATCH` ni `DELETE` dirigido al ítem previo y ninguna URL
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
  OneDrive es exactamente `offline_access Files.ReadWrite` (`onedrive.md:11`), el de Google Drive es exactamente
  `https://www.googleapis.com/auth/drive.file` (S4) y cada tabla trae `autorizacion`, `canje` y `vuelta` (=
  `/api/carpeta/vuelta`).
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
- **C14** · Dado la conexión de C9 · Cuando el admin da de baja la empresa (`DELETE org` con el nombre exacto) ·
  Entonces `conexiones_carpeta` de esa empresa queda vacía.
  · **Verifica:** `capabase_core/test/carpeta-conexion.test.ts` › «C14 · la baja de la empresa borra la conexión»

*Entregas del motor (`carpeta-entrega.test.ts`, pack de prueba con `deliveryPath`):*

- **C15** · Dado una empresa sin conexión · Cuando un editor aprueba un trabajo y termina la generación · Entonces el
  Word queda en `orgs/<org>/carpeta/<deliveryPath>/<nombre>.docx`, la salida trae el mismo `deliveredTo` que hoy, no
  trae `deliveredIn` y el simulador no registra peticiones. Las pruebas que ya existen de la carpeta
  (`encontrar-operacion.test.ts`, `registro-eliminacion.test.ts` y `cierre.test.ts`) siguen en verde.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C15 · sin conexión, igual que hoy» y `pnpm --filter
  @capabase/core test` en verde
- **C16** · Dado la empresa conectada a OneDrive (registro de C9) · Cuando un editor aprueba un trabajo · Entonces el
  simulador recibe una subida bajo la carpeta raíz con la ruta `<deliveryPath>/<nombre>.docx`. La salida guarda esa
  ruta en `deliveredTo` y trae `deliveredIn: "onedrive"`. La interna no tiene ese archivo en
  `orgs/<org>/carpeta/<deliveryPath>/`, y el trabajo queda `generada`.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C16 · conectada, el documento aprobado va a OneDrive»
- **C17** · Dado la empresa conectada a OneDrive · Cuando un editor sube `ficha.txt` a un trabajo con `deliveryPath`
  (`POST jobs/:id/files`) · Entonces el simulador recibe la copia en `<deliveryPath>/ficha.txt` y el archivo guardado
  trae `folderCopy` con esa ruta y `folderCopyIn: "onedrive"`. El original sigue en `orgs/<org>/trabajos/<id>/fuentes/`.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C17 · la copia del insumo va a OneDrive»
- **C18** · Dado la empresa conectada a OneDrive con dos admins y la renovación simulada que responde 400
  `{"error":"invalid_grant"}` · Cuando un editor aprueba un trabajo · Entonces el trabajo queda `generada`, el Word
  queda en `orgs/<org>/carpeta/<deliveryPath>/` y la salida no trae `deliveredIn`. La conexión pasa a
  `estado: "vencida"` con `vencidaEn`, y `avisos` tiene un registro `carpeta_vencida` por admin y canal (`app` y
  `correo`). Después, otro trabajo aprobado entrega en la interna, el simulador no registra ninguna petición nueva y
  `avisos` no suma registros `carpeta_vencida`.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C18 · acceso vencido: avisa una vez y guarda en la interna»
- **C19** · Dado un trabajo cuya salida y cuya copia de insumo se entregaron en OneDrive (`deliveredIn` y
  `folderCopyIn: "onedrive"`), y un archivo sembrado por la prueba en la interna con la misma ruta relativa · Cuando un
  editor lo borra (`DELETE jobs/:id`) · Entonces el simulador no registra ninguna petición y el archivo sembrado en la
  interna sigue con sus bytes.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C19 · la baja no toca lo entregado fuera»
- **C20** · Dado el catálogo de avisos · Cuando se lee `catalogoAvisos.carpeta_vencida` · Entonces trae
  `destinatarios: "admins"`, `canales: ["app", "correo"]`, `apagable: true`, asunto «El acceso a tu carpeta venció» y
  cuerpo «El acceso de {empresa} a su carpeta en {proveedor} venció. Los documentos nuevos se guardan en la carpeta
  interna de {producto}. Conéctala de nuevo en {enlace}.». En el registro de C18, `{proveedor}` vale «OneDrive» y
  `{enlace}` termina en `/configuracion/empresa`.
  · **Verifica:** `capabase_core/test/carpeta-entrega.test.ts` › «C20 · texto de carpeta_vencida»

*Pantalla (`seccion-carpeta.test.tsx` y `pagina-empresa.test.tsx`, con el SDK simulado):*

- **C21** · Dado `SeccionCarpeta` con `estado = { proveedor: "interna", estado: null, disponibles: ["onedrive",
  "google_drive"] }` · Cuando se monta · Entonces muestra el título «Carpeta de entrega», el texto «Los documentos se
  guardan en la carpeta interna.», un campo con etiqueta «Nombre de la carpeta» y los botones «Conectar OneDrive» y
  «Conectar Google Drive», deshabilitados mientras el campo está vacío. Con `disponibles: ["onedrive"]` no existe
  «Conectar Google Drive». Con `disponibles: []` y `proveedor: "interna"`, la sección no muestra nada.
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C21 · estado interna»
- **C22** · Dado C21 con «Documentos Prueba» escrito · Cuando se hace clic en «Conectar OneDrive» · Entonces
  `onConectar` recibe `("onedrive", "Documentos Prueba")`. Mientras está en vuelo, ese botón dice «Conectando…»
  (U+2026) y los dos botones quedan deshabilitados; un segundo clic no vuelve a llamar. Si se resuelve con la `url`, el
  botón sigue en vuelo (`mantenerTrasExito`) y se llama a `window.location.assign(url)`. Si rechaza sin red, los botones
  se rehabilitan y junto a la sección aparece «No hay conexión con el servidor. Revisa tu conexión e inténtalo de
  nuevo.».
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C22 · conectar con Regla D»
- **C23** · Dado `estado = { proveedor: "onedrive", estado: "conectada", carpeta: "Documentos Prueba", conectadaPor:
  "admin@ejemplo.cl", conectadaEn: <fecha>, disponibles: ["onedrive"] }` · Cuando se monta y se hace clic en
  «Desconectar» · Entonces antes del clic se ve un texto que contiene «Conectada a OneDrive en la carpeta «Documentos
  Prueba»» y «admin@ejemplo.cl». En vuelo, el botón dice «Desconectando…» (U+2026) y queda deshabilitado. Al
  resolver, `onDesconectar` se llamó una vez y la sección vuelve al estado de C21. Si rechaza con un error sin detalle,
  el botón se rehabilita y aparece «Algo no salió bien. Inténtalo de nuevo.».
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C23 · desconectar»
- **C24** · Dado `estado = { proveedor: "onedrive", estado: "vencida", carpeta: "Documentos Prueba", disponibles:
  ["onedrive"] }` · Cuando se monta · Entonces muestra «El acceso a OneDrive venció. Los documentos se guardan en la
  carpeta interna hasta que la conectes de nuevo.» y un botón «Conectar de nuevo». El clic en ese botón llama a
  `onConectar("onedrive", "Documentos Prueba")` con la Regla D de C22.
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › «C24 · acceso vencido»
- **C25** · Dado `PaginaEmpresa` con el SDK simulado · Cuando entra un admin, cuando entra un editor y cuando entra el
  admin con `?carpeta=conectada` y con `?carpeta=error` · Entonces con el admin se llama una vez a
  `api.folderConnection()` y se ve «Carpeta de entrega». Con el editor, `api.folderConnection` no se llama y «Carpeta de
  entrega» no aparece. Con `?carpeta=conectada` se ve «La carpeta quedó conectada.» y con `?carpeta=error`, «No se pudo
  conectar la carpeta. Inténtalo de nuevo.». Si `api.folderConnection()` rechaza por falta de red, la sección muestra
  «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» y el nombre de la empresa sigue a la
  vista.
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C25 · la sección solo para un admin»
- **C26** · Dado la rama terminada · Cuando se corre `git diff origin/dev...HEAD -- 'capabase_core/package.json'
  'capa_estructura_sass/package.json' 'pnpm-lock.yaml' ':(exclude).fabrica'` · Entonces la salida es vacía (sin
  dependencias nuevas, `issue.md:16`).
  · **Verifica:** ese comando, con salida vacía

## 6. Riesgos y supuestos
- **Riesgo de datos:** en la base se escriben una colección nueva por empresa (`conexiones_carpeta`), los campos
  `deliveredIn` y `folderCopyIn` en `jobs` y registros en `avisos`. En archivos externos del cliente (OneDrive o Google
  Drive) se escribe solo con una conexión real, y esa escritura no se puede deshacer desde la app, porque la app no
  borra fuera (S6). No sale nada mientras el ambiente no tenga las variables de la carpeta (las pega `smorales-ia`, plan
  §5 B). Las pruebas usan solo el simulador.
- **Riesgo de seguridad:** credenciales OAuth de terceros. Van cifradas (AES-256-GCM sobre la llave de
  `CAPABASE_CLAVE_CIFRADO`), nunca en una respuesta, un log, un aviso a Sentry ni la exportación (C12). La vuelta exige
  la sesión del admin y el `state` emitido (C10), y el PKCE va en S256. Ningún valor de secreto se lee, imprime ni
  escribe (skill `stack-app` §Doppler).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/api/**` (`rutas.ts`,
  `handler.ts`), que son riesgo alto según la skill `reglas-proyecto` («Qué mira cada agente») y `riesgo.reglas_proyecto`.
  No toca `.claude/`, `.github/`, `package.json` ni el despliegue. Si el constructor agregara una dependencia o tocara
  `railway.json`, seguiría alto y además rompería C26 o el NO.
- **S1** · Variables nuevas: `CARPETA_ONEDRIVE_CLIENT_ID`, `CARPETA_ONEDRIVE_CLIENT_SECRET`,
  `CARPETA_GOOGLE_CLIENT_ID` y `CARPETA_GOOGLE_CLIENT_SECRET`, más `CAPABASE_CLAVE_CIFRADO` (Spec RF-77) y
  `CAPABASE_APP_URL` (ya existe, diseño §15). Un proveedor está disponible solo si la llave y sus dos variables tienen
  texto. Se leen en cada petición, igual que `ingresoGoogleActivo`. Fuente: plan §5 B («las que defina la tanda 5»).
  Son variables aparte de `GOOGLE_CLIENT_ID` (RF-50), para que el ingreso con Google y la carpeta se prendan por
  separado.
- **S2** · Una sola vuelta, `GET carpeta/vuelta`, para los dos proveedores (el proveedor queda guardado con el `state`
  pendiente). Es una ruta `emp`, con la sesión del admin: la cookie de sesión es `SameSite=Lax` (`handler.ts:54`) y
  viaja en la redirección del proveedor. Así no se agrega ninguna ruta pública (`aislamiento.test.ts:425`).
- **S3** · «Carpeta elegida» = un nombre que escribe el admin, saneado con `safeSegment` (`storage.ts:41`) y ubicado en
  la raíz de su unidad. Al volver del proveedor, la app la crea. En OneDrive, si ya existe, la usa: una carpeta no se
  «pisa», y lo nuevo cae dentro con «(2)» si el nombre está ocupado (C2). En Google Drive, con `drive.file`, la app solo
  ve lo que creó, así que crea la suya. La estructura dentro de esa carpeta es la del `deliveryPath` del pack: en el
  jurídico, mutuaria, proyecto, «Operaciones individuales» y operación (`capausuario_nicho_juridico/lib/pack.ts:676`),
  la misma de la interna de hoy.
- **S4** · Permiso mínimo: OneDrive `offline_access Files.ReadWrite` (`onedrive.md:11`). Google Drive
  `https://www.googleapis.com/auth/drive.file`, con `access_type=offline` y `prompt=consent` para recibir el token de
  renovación. Los dos datos de Google quedan **por confirmar**. RF-78 (carpeta vigilada) puede necesitar leer archivos
  que la app no creó, y eso lo decide su spec.
- **S5** · Las copias de los insumos también van a la carpeta del cliente. RF-76 habla de «copiar un insumo» a la
  carpeta y hoy `acceptUploads` ya las deja en la de entrega (`capabase.ts:1770-1778`). RN-11 se lee sobre los
  documentos que la app genera: el insumo lo trajo la empresa. Si `smorales-ia` lo lee distinto, va a P3.
- **S6** · La app no borra, no mueve y no reemplaza nada en una carpeta externa, tampoco lo que creó: la baja de un
  trabajo, la retención (RF-75) y el cierre (RF-71, «reemplaza el borrador en la carpeta») solo actúan sobre la
  interna. En la carpeta externa, el informe definitivo queda junto al borrador. Es el supuesto más simple que cumple
  «nunca borra ni pisa un archivo que no creó» (`issue.md:16`). Lo que pide RF-75 para la carpeta externa queda en P2.
- **S7** · «Acceso vencido» = la renovación responde 400 `invalid_grant`, o el proveedor responde 401 justo después de
  renovar (`onedrive.md:12-14`, «se revocan al cambiar la contraseña»). Cualquier otra falla es de RF-76.
- **S8** · El aviso `carpeta_vencida` usa como período el `conectadaEn` de la conexión: un aviso por admin y canal por
  cada conexión que vence (RF-25, clave evento + empresa + persona + período). Una reconexión trae otro período.
  Puede apagarse porque no es de seguridad ni de cobro (RF-27).
- **S9** · Desconectar borra el registro y la credencial. No llama al proveedor para revocar el token (no hay dato en
  `onedrive.md`, por confirmar).
- **S10** · El sufijo de carpeta de RF-62 (`deliveryFolderTaken`, `capabase.ts:1431`) y el `ensureDir` de `createJob`
  siguen mirando la interna. Con una carpeta externa, dos operaciones con el mismo comprador y proyecto se distinguen
  por el sufijo que ya se decide desde la interna. En la externa, un nombre repetido da «(2)» (C2), así que nunca se
  pisa nada.
- **S11** · Conectar y desconectar no exigen la cuenta activa, igual que `PATCH settings` (`capabase.ts:991-992`: solo
  `requireRole(s, "admin")`).
- **S12** · Un registro `conectada` con las variables del proveedor ya borradas se trata como la interna: se entrega en
  la interna, sin aviso ni petición (ADR-050, «apagado sin sus variables»).
- **S13** · Un `state` vence a los 10 minutos, como la cookie del ingreso con Google (`auth/google.ts:29`).

## 7. Preguntas abiertas
- P1 · Textos nuevos que la Spec no fija (RF-29/RF-30 piden texto fijo; la skill `reglas-proyecto` §Mensajes prohíbe
  inventarlos). Propuesta, que el constructor usa tal cual mientras no haya respuesta:
  - sección: título «Carpeta de entrega».
  - estado interna: «Los documentos se guardan en la carpeta interna.».
  - campo: «Nombre de la carpeta».
  - botones: «Conectar OneDrive», «Conectar Google Drive», «Conectando…».
  - estado conectada: «Conectada a {proveedor} en la carpeta «{carpeta}». La conectó {correo} el {fecha}.», con los
    botones «Desconectar» y «Desconectando…».
  - estado vencida: «El acceso a {proveedor} venció. Los documentos se guardan en la carpeta interna hasta que la
    conectes de nuevo.», con el botón «Conectar de nuevo».
  - resultado de la vuelta: «La carpeta quedó conectada.» y «No se pudo conectar la carpeta. Inténtalo de nuevo.».
  - error del servidor: «Escribe el nombre de la carpeta.».
  - aviso `carpeta_vencida`: asunto «El acceso a tu carpeta venció» y cuerpo «El acceso de {empresa} a su carpeta en
    {proveedor} venció. Los documentos nuevos se guardan en la carpeta interna de {producto}. Conéctala de nuevo en
    {enlace}.».

  ¿Quedan así? · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas (precedente: #66 RF-72 · P1)
- P2 · Con una carpeta externa conectada, ¿la baja de una operación (RF-75) y el informe definitivo (RF-71) deben
  borrar en OneDrive o Google Drive lo que la app creó y sigue sin cambios, o lo externo se deja siempre (S6)? ·
  **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas. RF-75 dice «borra además sus archivos en la carpeta de
  la app» y RF-77 dice «nunca borra ni pisa un archivo que no creó».
- P3 · ¿Las copias de los insumos van a la carpeta externa (S5) o solo los documentos aprobados? · **Bloquea:** no ·
  **Se resuelve con:** `issue.md` §Respuestas (RN-11 y RF-76, Spec §1.13 y §1.15)

## 8. Fuera de la Spec
- Dejar en la bitácora de la empresa quién conectó o desconectó la carpeta: RF-75 lista lo que registra la bitácora y
  no incluye esto. Puede pedirse aparte.
- Elegir la carpeta navegando la unidad del cliente (explorador o selector de Google): la Spec dice «la carpeta
  elegida» sin decir cómo. Aquí se escribe su nombre (S3).
- Revocar el token en el proveedor al desconectar (S9) y confirmar con las cuentas reales los campos «por confirmar»:
  plan §5 C.3, etapa del responsable (#68).
- Documentar las variables en `docs/brain/despliegue.md` y en el diseño §15: el README del núcleo basta para esta tanda,
  y `smorales-ia` las pega en Doppler (plan §5 B).
