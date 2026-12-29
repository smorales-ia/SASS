# Spec · bloque 3/8 · carpeta vigilada (tarea 67)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-78 · C1». -->

- **Bloque:** 3/8 · **RF:** RF-78 · **Base:** no

---

<!-- 01-spec-RF-78.md -->
# Spec · tarea 67 · RF-78 · Carpeta vigilada (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 3/8 «carpeta vigilada»
- **Versión:** reescrita entera con las «Respuestas» del issue (`· respuestas: issue.md`, DF-047): RF-78 · P1, P2 y P3, e
  INT-1 · P2 y P3. Además se alinea con `01-spec-RF-77.md` reescrita (S20 y C27: `listar` entrega `{ nombre, id, tamano }`,
  sin fecha), que resuelve la P1 técnica de la versión anterior y la P1 de `01-spec-INT-1.md`. La numeración C1–C26 se
  conserva, porque INT-1 cita estos criterios por número.

## 1. Objetivo
Un admin de la empresa puede activar la carpeta vigilada. Desde ese momento el servidor revisa cada 15 minutos la carpeta
de entrada elegida, en OneDrive si la empresa lo conectó o en la carpeta interna si no, y solo la lee. Con los archivos
que se pueden asociar por RUT (la misma propuesta de RF-66) crea o completa operaciones en borrador y avisa a los admins.
Nunca procesa dos veces el mismo archivo ni aprueba nada. Así el equipo no sube a mano lo que ya deja en su carpeta.

## 2. Contexto (fuentes)
- **Spec §1.15 · RF-78** (la fuente del requisito): si la empresa lo activa, una tarea revisa cada 15 minutos la carpeta de
  entrada elegida, crea o completa operaciones en borrador con lo que se pueda asociar (RF-66) y avisa. No procesa el
  mismo archivo dos veces ni aprueba nada.
- **Spec §1.13 · RF-66** (crear desde insumos y en lote: agrupa por RUT, hasta 30 operaciones; lo que no se asocia queda a
  la vista, sin adivinar). Hoy la propuesta está en `capabase_core/src/ingreso/propuesta.ts` (`buildIntakeProposal`) y en
  `proposeFromFile` (`capabase_core/src/engine/capabase.ts:1342`). La agrupación del lote vive en el nicho:
  `capausuario_nicho_juridico/lib/lote.ts:102` (`agruparLote`), `:130` (`grupoListo`) y `:11` (`LIMITE_LOTE = 30`).
- **Spec §1.13 · RN-11** (ningún documento llega a la carpeta del cliente ni sale de la app sin la aprobación de una
  persona) · **RN-12** (datos ficticios en las pruebas) · **ADR-010** (nada se aprueba sin una persona).
- **Spec §1.15 · RF-77** (carpeta del cliente por conector `interna`, `onedrive` o `google_drive`, elegida por empresa,
  con permiso mínimo; si el acceso vence, avisa). La construye el bloque 2 de esta tanda (`01-spec-RF-77.md`). De ella
  esta spec usa: la carpeta efectiva de la empresa (§3 SÍ), `listar` y `leer` en `interna` y `onedrive` (S20 y C27:
  `listar(ruta)` devuelve los archivos del primer nivel como `{ nombre, id, tamano }`; `leer(id, tope)` rechaza con 413
  al pasar el tope; `google_drive` no los trae), el error `AccesoVencidoCarpeta`, el paso a `vencida` y el aviso
  `carpeta_vencida` (C18 y S7 de RF-77). **RF-79** (cola persistente, bloque 1): esta ronda no encola nada.
- **RF-28** (tareas del propio servidor con candado en `tareas_corridas`: `capabase_core/src/tareas/tareas.ts:11-12`; el
  temporizador de una hora vive en `capabase_core/src/engine/capabase.ts`) · **RF-25, RF-29 y RF-30** (avisos con clave de
  idempotencia y texto fijo: `capabase_core/src/avisos/catalogo.ts` y `capabase_core/src/avisos/textos.ts`) · **RF-48**
  (`avisarError`) · **RF-13** (cuenta suspendida, solo lectura).
- **ADR-050** (cola y tareas en el propio servidor, sin servicio nuevo; lo externo, apagado sin sus variables y probado
  con respuestas simuladas) · **ADR-045** (núcleo y pantallas comunes sin términos del rubro) · **ADR-002** (lo que sirve
  a más de un nicho va al núcleo).
- **RO-106** (los tres almacenes, mismo contrato; la idempotencia no se apoya en que `insert` lance «Duplicado») ·
  **RO-118** (rol antes de escribir) · **RO-99** (un agregado no rompe pruebas viejas: §4 lista las que cuentan eventos).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-78 · P1, P2 y P3: los textos del aviso, los motivos de lo no asociado y los textos del bloque de la pantalla
    quedan como los proponía la versión anterior (C10, C12, C18, C19, C21).
  - INT-1 · P2: el criterio de «sin rutas nuevas» se reescribe como «RF-78 no suma filas a `RUTAS`», más el `git diff`
    de los `package.json` y el lockfile (C22).
  - INT-1 · P3: con OneDrive conectado, la carpeta de entrada se lee en OneDrive, dentro de la carpeta elegida, solo
    lectura: la app no mueve, cambia ni borra lo que dejó el cliente. El conector de RF-77 incluye listar y leer para
    OneDrive. Con Google Drive no se ofrece en esta tanda: la pantalla muestra «La carpeta vigilada todavía no funciona
    con Google Drive.» y no deja activarla. Sin carpeta externa, se lee la interna (C23–C26).
  - Las demás respuestas (RF-77 · P2 y P3, RF-79, RF-80, RF-81, RF-82, RF-43, RF-44) no cambian este bloque; S10 explica
    por qué RF-77 · P3 (copias de insumos a la carpeta externa) no alcanza a lo que toma la ronda.
- **Código medido (FA-48):** no está construido. Fuera de la Spec y su mapa no aparece `carpetaVigilada`,
  `carpeta_vigilada` ni «vigilad», y `capabase_core/src/carpeta/` aún no existe (lo crea el bloque 2). Ya existen
  `importFromFolder` (`capabase.ts:1897-1917`, acción «archivos tomados de la carpeta»), `updateSettings` (`:991`),
  `deleteOrg` (`:3066-3097`) y `paraEmpresa` (`capabase_core/src/datos/para-empresa.ts:17`).
- Plan de cierre `capa_estructura_sass/06-plan-cierre-tandas.md` §1 (tanda 5) y §4 («Pantallas nuevas con los
  componentes existentes»). Issue #67: lo que la Spec no dice va con el supuesto más simple, escrito aquí; sin
  dependencias nuevas. Pedido: sin adjuntos.
- Mapa de la Spec: RF-78, RF-77, RF-66 y RN-11 sin ⚠.
- Lo que otras specs dejan a esta (Grep `→ #67` y `RF-78`): `01-spec-RF-79.md:115` («La carpeta vigilada (→ #67 RF-78,
  bloque 3 · Spec §1.15 RF-78)») y `01-spec-RF-77.md:118-119` (la ronda, su ajuste, su pantalla y el texto de Google
  Drive son de RF-78). Todo eso está en el SÍ de abajo.

## 3. Alcance
**SÍ**
- Ajuste de empresa `carpetaVigilada` (`activa` y `ruta` de la carpeta de entrada), apagado por omisión, que solo un
  admin cambia con la ruta que ya existe (`PATCH settings`), con su línea en la bitácora de la empresa.
- Una ronda cada 15 minutos dentro del propio proceso, con candado en `tareas_corridas` por cuarto de hora de
  America/Santiago: dos servidores no corren la misma ronda. Sin ninguna empresa activa, la ronda no escribe nada.
- Dónde se lee la carpeta de entrada (Respuesta INT-1 · P3):
  - con OneDrive conectado (`conectada` y con sus variables), en OneDrive, dentro de la carpeta elegida en RF-77, por el
    `listar` y `leer` del conector de RF-77, solo con lecturas;
  - sin carpeta externa, en la interna (`orgs/<org>/carpeta/<ruta>`, como hoy «desde mi carpeta»), por el `listar` y
    `leer` de la implementación `interna`;
  - con Google Drive, no se lee: el ajuste no se puede activar (400) y una empresa que lo tenía activo se salta;
  - con OneDrive `vencida`, la empresa se salta sin llamar al proveedor; si el acceso vence al listar o leer, la conexión
    pasa a `vencida` y se avisa como en RF-77.
- Por empresa activa con cuenta no suspendida: lista los archivos de la carpeta de entrada (sin subcarpetas), lee cada
  archivo nuevo con el lector local y arma la propuesta de RF-66 con la primera plantilla del pack que tiene `intake`.
- Agrupa por RUT y, por grupo, **completa** la operación que la carpeta vigilada ya creó para ese RUT si sigue existiendo
  y sin procesar, o **crea** una operación nueva en borrador (con nombre de 2 o más letras y cada mantenedor obligatorio
  propuesto), hasta 30 creaciones por empresa y ronda.
- Lo que no se puede asociar (sin RUT, ilegible, RUT ambiguo, formato no soportado, sobre el tope de tamaño, sin nombre o
  sin mantenedor obligatorio) no crea nada y queda en la bitácora de la empresa con el archivo y su motivo, con los textos
  de la Respuesta RF-78 · P2.
- Registro de archivos ya vistos en la colección por empresa `vistos_carpeta` (abierta con `paraEmpresa`), con id
  determinista y sin el nombre del archivo ni el RUT en claro: ningún archivo se procesa dos veces. La baja de la empresa
  borra ese registro.
- Aviso nuevo `carpeta_vigilada` a los admins (app y correo, apagable), una vez por ronda, solo si la ronda asoció o dejó
  sin asociar al menos un archivo, con el texto de la Respuesta RF-78 · P1.
- Errores: un conector que falla o una creación que falla se registran (`console.error` y `avisarError`), no dejan
  archivos marcados como vistos y no frenan a las demás empresas.
- Pantalla `/configuracion/empresa` (paquete común): para un admin, con un pack que tiene una plantilla con `intake`, el
  bloque «Carpeta vigilada» para activar o apagar y elegir la ruta, con la Regla D y los textos de la Respuesta RF-78 ·
  P3; con Google Drive conectado, el texto «La carpeta vigilada todavía no funciona con Google Drive.» y el interruptor
  deshabilitado.
- El rótulo del aviso nuevo en las preferencias de avisos.

**NO**
- Procesar (leer con la cola, extraer, validar), aprobar o generar algo: la ronda solo crea o completa operaciones sin
  procesar. La cola es de RF-79 (bloque 1, `01-spec-RF-79.md`) y el trabajo nocturno, de RF-80 (bloque 4,
  `01-spec-RF-80.md`).
- Construir o cambiar el contrato de la carpeta del cliente, sus implementaciones (`interna`, `onedrive`,
  `google_drive`), su `listar` y `leer`, su conexión, su batería de contrato, la renovación del token o el aviso
  `carpeta_vencida`: son de RF-77 (bloque 2 de esta tanda, `01-spec-RF-77.md` §3 SÍ y §4; Respuesta INT-1 · P3). Este
  bloque solo los usa (S2).
- Leer la carpeta de entrada en Google Drive, o pedir a Google un permiso mayor que el de RF-77 (Respuesta INT-1 · P3).
- Borrar, mover, renombrar, subir, copiar o cambiar un archivo en la carpeta de entrada o en cualquier lugar de OneDrive,
  ni en la carpeta interna de entrada (S10).
- Recorrer subcarpetas de la carpeta de entrada.
- Completar operaciones creadas a mano o por el lote de RF-66 (solo las que creó la carpeta vigilada, S6).
- Agregar la tarea a la lista de RF-28 (`TAREAS`) o a `POST plataforma/tareas`, o cambiar el temporizador de una hora.
- Una fila nueva en `RUTAS` (`capabase_core/src/api/rutas.ts`) o un caso nuevo en `capabase_core/src/api/handler.ts`.
- Pantallas del nicho, cambios en `capausuario_nicho_juridico/lib/lote.ts` o en el lote de RF-66.
- La fila del aviso en la tabla de RF-30 de la Spec (los agentes no editan `docs/_md/`).
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/tareas/carpeta-vigilada.ts` | crear | la ronda: empresas activas, dónde leer (interna u OneDrive), listar, leer, proponer, agrupar, crear o completar, registro de vistos, bitácora y aviso |
| `capabase_core/src/tareas/tareas.ts` | modificar | solo si hace falta: la clave del candado por cuarto de hora (`<tarea>:<AAAA-MM-DD>T<HH>:<MM>`) |
| `capabase_core/src/carpeta/conexion.ts` | modificar | solo si hace falta: exponer a la ronda el estado de la conexión y la carpeta de la empresa para leer, y el paso a `vencida` que construye RF-77, sin cambiar su comportamiento |
| `capabase_core/src/engine/capabase.ts` | modificar | temporizador de 15 minutos, cuerpo de la ronda, creación y completado sin sesión, validación del ajuste en `updateSettings` (ruta y Google Drive) y su rótulo en la bitácora, borrar `vistos_carpeta` en `deleteOrg` |
| `capabase_core/src/types.ts` | modificar | `OrgSettings.carpetaVigilada`, la constante de la ruta por omisión y la del texto de Google Drive |
| `capabase_core/src/client.ts` | modificar | exportar las dos constantes para la pantalla |
| `capabase_core/src/avisos/textos.ts` | modificar | asunto y cuerpo de `carpeta_vigilada` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `carpeta_vigilada`: admins, app y correo, apagable |
| `capabase_core/test/carpeta-vigilada.test.ts` | crear | C1 a C17 y C23 a C25 |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | RO-99: la lista `EVENTOS`, `APAGABLES` y el conteo de C1 suman `carpeta_vigilada` |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | RO-99: `toHaveLength(25)` de la línea 230 (el número que deje el bloque 2, más 1) y `APAGABLES` |
| `capabase_core/test/avisos-textos.test.ts` | modificar | RO-99: la lista de eventos |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | RO-99: las listas exactas de apagables de las líneas 435 y 452 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | modificar | bloque «Carpeta vigilada» por props |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | modificar | lo muestra al admin con un pack que tiene `intake`, le pasa el proveedor de la carpeta que ya carga RF-77 y guarda con `api.updateSettings` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` | modificar | C18 a C20 y C26 |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | modificar | rótulo de `carpeta_vigilada` (C21) |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` | modificar | C21 |

Si para leer OneDrive o la interna falta algo en el conector de RF-77 (`listar` o `leer`), no se construye aquí: es un
pendiente del bloque 2 (§3 NO). El constructor lo avisa antes de tocar otro archivo (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas** (inventados, RN-12):
- **Pack de prueba**, sin términos de un rubro: campos `persona.nombre` (`text`, alias «Nombre») y `persona.rut` (`rut`,
  alias «RUT»); plantilla `t-intake` con `intake: { titleField: "persona.nombre", groupField: "persona.rut" }` y el
  mantenedor obligatorio `grupos` (nombre «Grupos») con el ítem «Grupo Prueba».
- **Empresa** «Empresa Prueba» (E) con admin `admin@prueba.test` y editor `editor@prueba.test`.
- **Carpeta interna** sobre `LocalStorage` en un directorio temporal. Los archivos `.txt` van en
  `<raíz de la carpeta de la empresa>/Entrada/` con el texto `Nombre: Cliente Prueba` · `RUT: 11.111.111-1` · `Grupo
  Prueba`, salvo que el criterio diga otra cosa.
- **OneDrive simulado** (C23–C25): `fetch` sin red, como en `01-spec-RF-77.md` §5. Los tokens son `rt-prueba-1` y
  `at-prueba`, y `vi.stubEnv` fija con valores de prueba `CAPABASE_CLAVE_CIFRADO`, `CARPETA_ONEDRIVE_CLIENT_ID`,
  `CARPETA_ONEDRIVE_CLIENT_SECRET` y `CAPABASE_APP_URL=https://app.ejemplo.cl`. «Conectada a OneDrive» = el registro que
  deja el camino de RF-77 · C8–C9 con la carpeta «Documentos Prueba». «Conectada a Google Drive» = ese mismo registro
  con `proveedor: "google_drive"` y las variables `CARPETA_GOOGLE_*` de prueba.
- **Registro de vistos** = `store.paraEmpresa(<id de E>).collection("vistos_carpeta")`.
- **Reloj** simulado en `2026-11-20T15:10:00.000Z` (12:10 en Santiago). «Ronda» = una corrida del cuerpo de la carpeta
  vigilada.

**Del cambio**
- **C1** · Dado la empresa sin la clave `carpetaVigilada` y el admin con sesión · Cuando hace `PATCH settings` con
  `{ "carpetaVigilada": { "activa": true, "ruta": " Entrada/ODE ", "activadaPor": "usr_otro" } }` · Entonces responde
  200, `orgs.settings.carpetaVigilada` queda `{ activa: true, ruta: "Entrada/ODE", activadaPor: <id del admin> }` (el
  `activadaPor` del cuerpo se ignora) y `org_audit` suma una fila `ajustes cambiados` cuyo `detail` contiene «carpeta
  vigilada» y no contiene «[object Object]».
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C1 · el admin activa la carpeta vigilada»
- **C2** · Dado la empresa sin la clave · Cuando el editor hace el mismo `PATCH settings` · Entonces responde 403 y
  `orgs.settings` no tiene `carpetaVigilada`; cuando el admin manda `"ruta": "../otra"` responde 400
  `{"error":"Ruta no permitida"}` sin cambiar los ajustes; con `"ruta": ""` o sin `ruta` se guarda `"Entrada"`.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C2 · rol y ruta del ajuste»
- **C3** · Dado ninguna empresa con `carpetaVigilada.activa: true` y un archivo en `Entrada/` · Cuando el reloj avanza 60
  minutos con el motor creado · Entonces `tareas_corridas` no tiene ningún id que empiece con `carpeta_vigilada:`, `jobs`
  sigue vacío y el registro de vistos está vacío.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C3 · apagada por omisión no escribe nada»
- **C4** · Dado la empresa activa · Cuando el reloj avanza 15 minutos y luego otros 15 · Entonces `tareas_corridas`
  tiene `carpeta_vigilada:2026-11-20T12:15` después del primer avance y además `carpeta_vigilada:2026-11-20T12:30`
  después del segundo, sin que nadie llame a una ruta.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C4 · una ronda cada 15 minutos»
- **C5** · Dado dos motores (o dos instancias de la ronda) sobre la misma base `PostgresStore` (PGlite) y la empresa
  activa con un archivo nuevo · Cuando los dos corren la ronda en el mismo instante · Entonces se crea exactamente 1
  operación y se emite exactamente 1 aviso `carpeta_vigilada` por canal y por admin.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C5 · dos servidores no repiten la ronda»
- **C6** · Dado la empresa activa sin carpeta externa y `Entrada/ode-a.txt` con los datos de prueba · Cuando corre una
  ronda · Entonces `jobs` tiene 1 operación con `templateId: "t-intake"`, `name: "Cliente Prueba"`, `selections.grupos`
  = id de «Grupo Prueba», `createdBy` = id del admin de `activadaPor`, `status` `borrador` o `documentos_cargados`, sin
  `startedAt`, `outputs: []`, un archivo `{ name: "ode-a.txt", via: "folder" }` y una línea de `audit` con
  `by: "carpeta vigilada"` y `action: "archivos tomados de la carpeta"`.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C6 · crea una operación en borrador»
- **C7** · Dado `Entrada/ode-a.txt` y `Entrada/anexo-a.txt` con el mismo RUT `11.111.111-1` · Cuando corre una ronda ·
  Entonces hay 1 sola operación y trae los 2 archivos.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C7 · agrupa por RUT»
- **C8** · Dado una ronda anterior que creó la operación de `11.111.111-1`, todavía sin `startedAt` · Cuando aparece
  `Entrada/anexo-b.txt` con ese RUT y corre otra ronda · Entonces no se crea otra operación y la existente suma
  `anexo-b.txt`. Si esa operación ya tenía `startedAt` (procesada), o si el admin la dio de baja con `DELETE jobs/:id`
  antes de la segunda ronda, la ronda crea una operación nueva con `anexo-b.txt` (y nombre y mantenedor propuestos en ese
  archivo).
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C8 · completa la operación sin procesar»
- **C9** · Dado una ronda que ya tomó `Entrada/ode-a.txt`, en `MemoryStore`, `FileStore` y `PostgresStore` (PGlite) ·
  Cuando corre otra ronda sin cambios en la carpeta · Entonces no se crea ni completa ninguna operación, no se emite aviso
  y el registro de vistos sigue con 1 fila por archivo (RO-106: sin apoyarse en que `insert` lance «Duplicado»).
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C9 · no procesa el mismo archivo dos veces»
- **C10** · Dado en `Entrada/` los archivos `sin-rut.txt` (nombre y grupo, sin RUT), `dos-rut.txt` (RUT `11.111.111-1` y
  `22.222.222-2`), `comprimido.zip` y `sin-grupo.txt` (RUT `33.333.333-3`, nombre y ningún ítem de `grupos`) · Cuando
  corre una ronda · Entonces no se crea ninguna operación; `org_audit` suma 4 filas con `action: "archivo de la carpeta
  sin asociar"` y cada `detail` empieza con el nombre de su archivo y contiene su motivo:
  - `sin-rut.txt`: «No encontramos el RUT.»;
  - `dos-rut.txt`: «Trae más de un RUT y no sabemos a cuál corresponde.»;
  - `comprimido.zip`: «Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto.» (`MOTIVO_FORMATO`,
    `capabase_core/src/readers/index.ts:23`);
  - `sin-grupo.txt`: «Falta completar a mano: Grupos.».

  Ningún `detail` contiene `22.222.222-2` ni `33.333.333-3`, y una ronda siguiente sin cambios no suma filas.
  · **Respuesta:** issue.md §Respuestas RF-78 · P2
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C10 · lo que no se asocia queda a la vista»
- **C11** · Dado la ronda de C6 terminada · Cuando se mira la operación y la carpeta · Entonces ninguna operación tiene
  `status` `pendiente_revision`, `aprobada`, `generando` ni `generada`, todos sus `steps` siguen `pendiente`, y
  `Entrada/ode-a.txt` sigue existiendo con los mismos bytes.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C11 · no procesa ni aprueba ni toca el archivo»
- **C12** · Dado la ronda de C6 (1 archivo asociado) · Cuando termina · Entonces `avisos` tiene, para cada admin de la
  empresa, 1 registro `evento: "carpeta_vigilada"` por canal (`app` y `correo`) con `periodo` igual al id del candado de
  esa ronda, asunto «Llegaron archivos a la carpeta de entrada» y cuerpo «Revisamos la carpeta de entrada de Empresa
  Prueba. Archivos asociados: 1. Archivos sin asociar: 0. Nada se aprobó: revisa los borradores en {enlace}.», con un
  `{enlace}` que termina en `/inicio`; el editor no lo recibe; y `catalogoAvisos.carpeta_vigilada` es
  `{ destinatarios: "admins", canales: ["app", "correo"], apagable: true }`. Una ronda sin archivos nuevos no emite.
  · **Respuesta:** issue.md §Respuestas RF-78 · P1
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C12 · avisa a los admins una vez por ronda»
- **C13** · Dado la empresa activa con la suscripción `suspendida` y un archivo nuevo · Cuando corre una ronda · Entonces
  no se lista su carpeta (el espía del listado no se llama para esa empresa) y no se escribe nada; y dado la empresa con
  el cupo del mes agotado · Cuando corre una ronda · Entonces no se crea la operación y el archivo no queda en el registro
  de vistos (la ronda siguiente lo vuelve a intentar).
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C13 · cuenta suspendida y cupo agotado»
- **C14** · Dado 31 archivos con 31 RUT válidos distintos, nombre y «Grupo Prueba» · Cuando corre una ronda · Entonces se
  crean 30 operaciones, el archivo restante no queda en el registro de vistos y la ronda siguiente crea la 31.ª.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C14 · hasta 30 operaciones por ronda»
- **C15** · Dado dos empresas activas y el listado de la carpeta de la primera que lanza `Error("conector caído 321")` ·
  Cuando corre una ronda · Entonces `console.error` recibe una línea que contiene `carpeta_vigilada`, el `reportarError`
  de la configuración del motor se llama con un contexto que incluye `{ origen: "tarea", ruta: "tarea carpeta_vigilada" }`,
  la primera empresa no suma filas al registro de vistos, la segunda crea su operación y ningún registro de `avisos`
  contiene «conector caído 321».
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C15 · un conector que falla no frena a las demás»
- **C16** · Dado la creación de la operación que lanza un error una vez · Cuando corre una ronda y después otra · Entonces
  tras la primera el registro de vistos no tiene filas de esos archivos y tras la segunda la operación existe con sus
  archivos.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C16 · una creación que falla se reintenta»
- **C17** · Dado la ronda de C6 · Cuando se lee el registro de vistos y luego el admin da de baja la empresa (`DELETE org`
  con el nombre exacto) · Entonces antes de la baja `JSON.stringify` de sus filas no contiene `ode-a.txt`, `Entrada`,
  `11.111.111-1` ni `111111111`, y después de la baja el registro de esa empresa está vacío.
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C17 · registro sin datos en claro y borrado en la baja»
- **C18** · Dado el admin en `/configuracion/empresa` con `api.pack()` que trae una plantilla con `intake`, ajustes sin
  `carpetaVigilada` y `api.folderConnection()` que responde `{ proveedor: "interna", estado: null, disponibles: [] }` ·
  Cuando la página carga · Entonces se ven el título «Carpeta vigilada», la descripción «Cada 15 minutos revisamos la
  carpeta de entrada y creamos o completamos borradores con los archivos que se pueden asociar. Nada se aprueba solo.»,
  el interruptor «Revisar la carpeta de entrada» apagado y habilitado, y el campo «Carpeta de entrada» con el valor
  «Entrada» (la constante del SDK) y la ayuda «Ruta dentro de la carpeta de la empresa.»; con el editor, o con un pack
  sin plantillas con `intake`, el bloque no aparece.
  · **Respuesta:** issue.md §Respuestas RF-78 · P3
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C18 · el bloque solo para el admin con intake»
- **C19** · Dado el bloque de C18 · Cuando el admin enciende el interruptor y pulsa «Guardar» · Entonces
  `api.updateSettings` se llama una vez con `{ carpetaVigilada: { activa: true, ruta: "Entrada" } }`; mientras la
  llamada está en vuelo el botón está deshabilitado con el texto «Guardando…» (U+2026) y un segundo clic no hace otra
  llamada; al resolver, aparece el aviso «Carpeta vigilada guardada» y el botón vuelve a «Guardar».
  · **Respuesta:** issue.md §Respuestas RF-78 · P3
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C19 · guardar con Regla D»
- **C20** · Dado el bloque de C18 · Cuando `api.updateSettings` rechaza como el SDK sin red
  (`new ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`,
  `capabase_core/src/client.ts:108`) · Entonces junto al bloque se muestra «No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.» y el botón «Guardar» vuelve a estar habilitado; y cuando rechaza con
  `new ApiError(400, "Ruta no permitida")` se muestra «Ruta no permitida».
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C20 · error al guardar»
- **C21** · Dado las preferencias de avisos con el evento `carpeta_vigilada` · Cuando se muestran · Entonces su rótulo
  es «Llegaron archivos a la carpeta de entrada» (no el nombre legible «Carpeta vigilada»).
  · **Respuesta:** issue.md §Respuestas RF-78 · P1
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C21 · rótulo del aviso de la carpeta vigilada»
- **C22** · Dado la rama terminada · Cuando se corren, cada uno en su propia llamada,
  `git diff origin/dev...HEAD -U0 -- capabase_core/src/api ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json capausuario_nicho_juridico/package.json capausuario_nicho_generico/package.json pnpm-lock.yaml ':(exclude).fabrica'`
  · Entonces en la salida del primero las líneas que empiezan con `+` tienen 0 coincidencias, sin distinguir mayúsculas,
  de `vigilad` (RF-78 no suma filas a `RUTAS` ni casos al handler; la lista final de `RUTAS` la fija INT-1), y el
  segundo no imprime nada (sin dependencias nuevas).
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** los dos comandos; el primero filtrado con `grep -E '^\+' | grep -ci vigilad` imprime `0` y el segundo,
  salida vacía.
- **C23** · Dado E conectada a OneDrive, con `carpetaVigilada` `{ activa: true, ruta: "Entrada" }` y el simulador que,
  dentro de la carpeta «Documentos Prueba», lista en `Entrada` el archivo `ode-a.txt` (ítem `od-entrada-1`, con su
  tamaño) y una subcarpeta `Sub` con `otro.txt`, y entrega el contenido de `ode-a.txt` con los datos de prueba · Cuando
  corre una ronda y después otra sin cambios en el simulador · Entonces:
  - tras la primera, hay 1 operación como la de C6 con el archivo `{ name: "ode-a.txt", via: "folder" }`, y ninguna con
    `otro.txt`;
  - toda petición del simulador a `graph.microsoft.com` y a la descarga temporal tiene método `GET`, y ninguna pide el
    contenido de `otro.txt`;
  - el almacenamiento no registra ningún `list` ni `put` bajo `orgs/<E>/carpeta/Entrada`;
  - tras la segunda, no se crea ni completa ninguna operación, no se emite otro aviso `carpeta_vigilada` y el simulador
    no registra otra petición del contenido de `od-entrada-1`.

  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C23 · con OneDrive lee la carpeta de entrada sin escribir en ella»
- **C24** · Dado E conectada a OneDrive y activa como en C23, con la renovación del token que responde 400
  `{"error":"invalid_grant"}` · Cuando corre una ronda y después otra · Entonces tras la primera la conexión queda
  `estado: "vencida"`, `avisos` tiene un registro `carpeta_vencida` por admin y canal (`app` y `correo`, como RF-77 ·
  C18), no hay registros `carpeta_vigilada`, el registro de vistos y `jobs` siguen vacíos y `reportarError` no se llamó;
  en la segunda, el simulador no registra ninguna petición.
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C24 · el acceso vencido al listar avisa como RF-77»
- **C25** · Dado:
  - (a) E conectada a Google Drive y sin `carpetaVigilada`;
  - (b) E con `carpetaVigilada` `{ activa: true, ruta: "Entrada" }` guardada sin carpeta externa, que después se conecta
    a Google Drive, y `Entrada/ode-a.txt` en la interna;
  - (c) E activa con la conexión de OneDrive en `estado: "vencida"` y `Entrada/ode-a.txt` en la interna.

  · Cuando en (a) el admin hace `PATCH settings` con `{ "carpetaVigilada": { "activa": true } }` y después con
  `{ "carpetaVigilada": { "activa": false } }`, y en (b) y (c) corre una ronda · Entonces:
  - en (a), el primero responde 400 `{"error":"La carpeta vigilada todavía no funciona con Google Drive."}` y
    `orgs.settings` sigue sin `carpetaVigilada`; el segundo responde 200;
  - en (b) y (c), el simulador no registra ninguna petición, el almacenamiento no registra `list` bajo
    `orgs/<E>/carpeta/Entrada`, y `jobs`, el registro de vistos, `org_audit` y `avisos` no suman nada.

  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/carpeta-vigilada.test.ts` › «C25 · con Google Drive no se activa y con acceso vencido no se lee»
- **C26** · Dado el admin en `/configuracion/empresa` como en C18, pero con `api.folderConnection()` que responde
  `{ proveedor: "google_drive", estado: "conectada", carpeta: "Documentos Prueba", disponibles: ["google_drive"] }` ·
  Cuando la página carga y el admin hace clic en el interruptor «Revisar la carpeta de entrada» · Entonces el bloque
  «Carpeta vigilada» muestra «La carpeta vigilada todavía no funciona con Google Drive.», el interruptor está
  deshabilitado y sigue apagado, y `api.updateSettings` no se llama con `activa: true`; con `proveedor: "onedrive"` y
  `estado: "conectada"`, ese texto no aparece y el interruptor está habilitado.
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C26 · con Google Drive el bloque no deja activar»

Camino de error: C2 (403 y 400), C13, C15, C16, C20 (sin red, mensaje canónico), C24 y C25 (400). Regla D: C19.

## 6. Riesgos y supuestos
- **Riesgo de datos:** la ronda escribe en la base de cada empresa activa (`jobs`, `vistos_carpeta`, `tareas_corridas`,
  `org_audit`, `avisos`) y envía correos a los admins; en producción eso no se deshace solo. Por eso:
  - queda apagada por omisión (C3);
  - no genera documentos ni borra, mueve, copia o cambia archivos de la carpeta de entrada (C11, C23);
  - el registro guarda solo huellas (C17);
  - en OneDrive solo hace lecturas (C23). La renovación del token puede rotar la credencial guardada en
    `conexiones_carpeta`, pero eso lo hace el conector de RF-77, no esta ronda.

  Las pruebas usan `MemoryStore`, `FileStore`, PGlite, `fetch` simulado y un correo doble; nunca la base de `dev` ni de
  producción, ni un OneDrive real. Sin orquestador.
- **Riesgo de seguridad:**
  - el ajuste solo lo cambia un admin (C1 y C2, ya exigido por `updateSettings`);
  - la ruta pasa por `joinRel` (sin `..`);
  - ningún error crudo del conector llega a un aviso (C15);
  - el token de OneDrive no sale de RF-77: esta ronda no lo lee ni lo escribe en claro (skill `stack-app` §Doppler).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`: `engine/**` es riesgo
  alto), y también `src/tareas/**` y `src/avisos/**` según `riesgo.reglas_proyecto`. No toca `src/api/**` con nada de
  RF-78 (C22), `.claude/`, `.github/` ni la configuración del despliegue. Lo subiría más (y rompería el NO) tocar el
  contrato de la carpeta o `package.json`.
- **S1 · Activación y ruta** — RF-78 dice «si la empresa lo activa» y «la carpeta de entrada elegida» sin más. Se guarda
  en `OrgSettings.carpetaVigilada = { activa, ruta, activadaPor }` por `PATCH settings` (solo admin, como los demás
  ajustes, `capabase.ts:991-992`). La ruta es relativa a la raíz de la carpeta de la empresa (la interna, o la carpeta
  elegida en OneDrive), sin `..` (literal «Ruta no permitida» de `capabase_core/src/storage/storage.ts:33`); vacía =
  «Entrada». `activadaPor` lo pone el servidor.
- **S2 · Dónde se lee** (Respuesta INT-1 · P3) — la ronda lee donde RF-77 entregaría a esa empresa:
  - en OneDrive si la conexión está `conectada` con sus variables, por el `listar` y `leer` del conector de RF-77;
  - en la interna si no hay conexión, o si es un registro `conectada` sin las variables del proveedor (RF-77 S12).

  Hay dos excepciones, porque la carpeta efectiva de RF-77 devuelve la interna también con la conexión `vencida`, y
  devuelve Google Drive sin `listar`:
  - con Google Drive, el ajuste no se activa: 400 con el texto de la respuesta, que la pantalla también muestra. Una
    empresa que lo tenía activo de antes se salta en cada ronda;
  - con OneDrive `vencida`, la empresa se salta sin llamar al proveedor. Los archivos que dejó el cliente están en
    OneDrive, y RF-77 ya avisó con `carpeta_vencida`.

  Si `listar` o `leer` de OneDrive rechaza con `AccesoVencidoCarpeta`, la ronda usa el mismo paso a `vencida` y el mismo
  aviso de RF-77 (C24). No es una falla de la ronda: no llama a `avisarError`. De cada entrada del listado usa los campos
  que fija `01-spec-RF-77.md` S20 y C27: `nombre`, `id` y `tamano`; el listado ya trae solo los archivos del primer
  nivel.
- **S3 · Ronda propia** — la ronda no entra a la lista de RF-28: tiene su propio temporizador de 15 minutos con el mismo
  candado en `tareas_corridas` (`carpeta_vigilada:<AAAA-MM-DD>T<HH>:<MM>`, MM = 00, 15, 30 o 45 de Santiago) y no escribe
  nada si no hay empresas activas. Así no cambian las pruebas de RF-28 que fijan la lista y los ids
  (`capabase_core/test/tareas-hora.test.ts` C5, C6 y C8; `capabase_core/test/tareas.test.ts`).
- **S4 · Plantilla y propuesta** — la primera plantilla del pack con `intake` (hoy solo la del nicho jurídico,
  `capausuario_nicho_juridico/lib/pack.ts:672`). La propuesta es la de `buildIntakeProposal`, con el lector local y nunca
  la IA (respuesta RF-66 · P1 de la tanda 3, `capabase.ts:1339`). Sin plantilla con `intake`, la ronda no hace nada en
  ese pack.
- **S5 · «En borrador» y «lo que se pueda asociar»** — un grupo crea operación si tiene RUT, un nombre de 2 o más letras
  y cada mantenedor obligatorio propuesto, la misma regla que el lote (`grupoListo`, `lote.ts:130`). La operación queda
  sin procesar (`borrador` o `documentos_cargados`, como deja hoy `importFromFolder`, `capabase.ts:1916`).
- **S6 · Completar** — solo la operación que la propia carpeta vigilada creó para ese RUT, que todavía existe y no tiene
  `startedAt`. Se busca por la huella del RUT guardada en `vistos_carpeta` junto con el id de la operación. Si esa
  operación ya no existe o ya se procesó, se crea otra (C8). No se buscan operaciones creadas a mano. La baja de una
  operación no borra sus filas de `vistos_carpeta`: si las borrara, la ronda siguiente volvería a importar los archivos
  de una operación que alguien dio de baja.
- **S7 · Mismo archivo** — un archivo es «el mismo» si coinciden el proveedor (`interna` u `onedrive`), el `id` del
  listado (en la interna, la ruta relativa; en OneDrive, el id del ítem) y su `tamano`. El id de la fila de
  `vistos_carpeta` es la huella SHA-256 de esos datos junto con el id de la empresa. Un archivo reemplazado con otro
  tamaño cuenta como nuevo; uno reemplazado con el mismo tamaño y el mismo id no se vuelve a tomar. Es el supuesto más
  simple con lo que entrega RF-77 (S20, sin fecha de modificación); la Spec solo dice «no procesa el mismo archivo dos
  veces». Por eso un archivo ya visto no se vuelve a descargar de OneDrive (C23).
- **S8 · Límites** — hasta 30 operaciones nuevas por empresa y ronda (RF-66 · `LIMITE_LOTE`). Con la cuenta suspendida, la
  empresa se salta; con el cupo agotado, no se crea y el archivo se reintenta en la ronda siguiente. Un archivo se marca
  como visto solo cuando quedó asociado o sin asociar; un error lo deja para la ronda siguiente. El tope de tamaño de
  `leer` es `maxFileBytes` del motor, el mismo de `proposeFromFile` (`capabase.ts:1346`); lo que lo pasa queda sin
  asociar con `textoTope`.
- **S9 · Aviso** — el evento `carpeta_vigilada` va a los admins por app y correo, apagable (como `vencimiento_proximo` y
  `resumen_mensual`, `capabase_core/src/avisos/catalogo.ts:70-72`), con `periodo` = id del candado de la ronda. Su texto
  es el de la Respuesta RF-78 · P1, con `{enlace}` a Inicio.
- **S10 · Quién figura y cómo entra el archivo** — `createdBy` (y el responsable por omisión) es `activadaPor`. La línea
  de `audit` dice `by: "carpeta vigilada"` y reutiliza la acción `archivos tomados de la carpeta` (`capabase.ts:1917`).
  El archivo entra a la operación como `via: "folder"`, igual que «desde mi carpeta», y no pasa por `acceptUploads`: no
  se copia a la carpeta del cliente, porque ya está ahí. La Respuesta RF-77 · P3 (copias de los insumos subidos) no
  alcanza a lo que toma la ronda, y la Respuesta INT-1 · P3 pide solo lecturas (`01-spec-INT-1.md` S8 lo usa así).
- **S11 · Motivos** (Respuesta RF-78 · P2):
  - «No pudimos leer este archivo.»;
  - «No encontramos el {rótulo del campo que agrupa}.»;
  - «Trae más de un {rótulo del campo que agrupa} y no sabemos a cuál corresponde.»;
  - «Falta completar a mano: {rótulos}.», cuando falta el nombre o un mantenedor obligatorio; los rótulos son el alias
    del campo del título y el nombre de cada mantenedor que falta, separados por coma;
  - el de formato, `MOTIVO_FORMATO` (`capabase_core/src/readers/index.ts:23`);
  - el del tope de tamaño, `textoTope` (`capabase_core/src/util/misc.ts:97`).

  Los tres primeros son los del lote del nicho (`lote.ts:68-70`), sin el término del rubro (ADR-045).
- **S12 · Colección del registro** — `vistos_carpeta`, por empresa y abierta solo con `paraEmpresa` (RF-01 · RN-01,
  `capabase_core/src/datos/para-empresa.ts:1-7`), como `correos_entrada`. Cada fila guarda la huella del archivo, la
  huella del RUT (si se asoció), el id de la operación (si se asoció) y la fecha. La borra `deleteOrg`, como hace con
  las demás colecciones por empresa (`capabase.ts:3085-3089`).
- **Comandos sin correr:** en esta pasada no hay consola, así que los dos `git diff` de C22 no se corrieron. Siguen la
  forma de `01-spec-RF-77.md` C26 e INT-1. El probador los corre antes de construir: hoy el primero no tiene líneas con
  `vigilad` porque ningún bloque está construido.

## 7. Preguntas abiertas
Ninguna. Las tres de producto de la versión anterior las contestó `smorales-ia` (RF-78 · P1, P2 y P3) y quedan aplicadas
en C10, C12, C18, C19 y C21. La técnica (qué campos trae cada entrada del listado de OneDrive) quedó resuelta con
`01-spec-RF-77.md` S20 y C27 reescrita: esta spec usa `nombre`, `id` y `tamano` (S2 y S7), sin fecha de modificación. Así
también se cierra la P1 de `01-spec-INT-1.md`: su C5 puede seguir dando una fecha en el simulador, y esta ronda no la usa.

## 8. Fuera de la Spec
- La fila del aviso `carpeta_vigilada` en la tabla «Textos de avisos» de RF-30: el texto queda en el núcleo, como los
  avisos de #63, #64 y #66 que «aún no están en la tabla de RF-30» (`capabase_core/src/avisos/textos.ts`).
- Una vista propia de los archivos «sin asociar» de la carpeta: la Spec no la pide. Quedan en la bitácora (C10) y en la
  propia carpeta de entrada, que la app no toca.
- Cada cuánto se borra el registro de vistos fuera de la baja de la empresa: la Spec no lo dice, así que se conserva.
- Detectar un archivo reemplazado con el mismo tamaño (S7): haría falta la fecha de modificación o el contenido, y RF-77
  no la entrega en esta tanda.
- La carpeta vigilada sobre Google Drive y el permiso de Google que haría falta para ver los archivos del cliente
  (Respuesta INT-1 · P3: «no se ofrece en esta tanda»).
