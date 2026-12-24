# Spec · bloque 5/7 · seguimiento por enlace (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-73 · C1». -->

- **Bloque:** 5/7 · **RF:** RF-73 · **Base:** no

---

<!-- 01-spec-RF-73.md -->
# Spec · tarea 66 · RF-73 · Seguimiento por enlace (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 5 «seguimiento por enlace»
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas RF-73 · P1 y P2, DF-047): los textos propuestos quedan
  aprobados y el enlace no muestra los plazos de RF-72.

## 1. Objetivo
Un editor o admin crea, desde una operación, un enlace público de solo lectura que muestra la etapa, las fechas de las
etapas y el próximo paso a quien no tiene cuenta (mutuaria, inmobiliaria o comprador). No muestra documentos, montos, RUT,
datos de contacto ni los plazos de RF-72. El enlace es de 32 bytes aleatorios, vence a los 90 días, se puede anular y los
buscadores no lo indexan. El mecanismo va al núcleo sin términos del rubro (ADR-045) y las pantallas, al nicho jurídico.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-73** (fila completa: crear por operación, solo lectura con etapa, fechas y próximo paso; sin documentos,
  montos, RUT ni datos de contacto; 32 bytes aleatorios; vence a los 90 días; se puede anular; no lo indexan los
  buscadores). Sin ⚠ en el mapa (`00-recepcion.md`: «Sin ⚠ en el mapa para estos IDs»).
- **Respuestas** (`issue.md` §Respuestas): RF-73 · P1 «sí, los textos quedan así» (tabla «Textos» de §5) · RF-73 · P2 «no.
  El enlace no muestra los plazos de RF-72» (§3 NO y C3).
- Spec §1.14 · RF-67: etapas, próximo paso e historia de etapas (`Pack.stages`, `Job.stage`, `Job.stageHistory`, etapa
  calculada de lo antiguo). Las construye el bloque 1 (`01-spec-RF-67.md` §3 SÍ y C10; su §3 NO deja «Etapa en el enlace de
  seguimiento (→ #66 RF-73, bloque 5)», que está en el SÍ de abajo).
- Spec §1.14 · RF-72: plazos de la operación (`Job.plazos`, `01-spec-RF-72.md` §4); su §3 NO deja «Mostrar los plazos en el
  enlace de seguimiento (→ #66 RF-73 …; Respuesta RF-73 · P2: no)»: aquí queda en el NO por la misma respuesta.
- Spec §1.14 · RF-75: «Eliminar una operación borra además […] sus enlaces». `01-spec-RF-75.md` §3 SÍ borra en `deleteJob`
  los registros de `COLECCIONES_DE_TRABAJO` («colecciones por empresa cuyos registros llevan `jobId`», §5) y su C9 espera ahí
  la colección de los enlaces de RF-73 (ver S6).
- Spec §1.11 · RF-46 (`Referrer-Policy: strict-origin-when-cross-origin` en toda ruta: el token del camino no sale a
  terceros) · RF-47 (límites por IP) · RF-48 (el aviso de error lleva la ruta como patrón).
- Spec §1.13 · RN-12 (solo muestras ficticias en las pruebas).
- ADR-010 (nada se envía solo: la app no manda el enlace a nadie; la persona lo copia) · ADR-045 (núcleo sin términos del
  rubro) · ADR-002 (lo genérico al núcleo; el nicho monta).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS` y caso de aislamiento por ruta nueva; rol antes de buscar
  o escribir; lo ajeno responde 404 igual que lo inexistente; la sesión de soporte es lector) · RO-106 (sin apoyarse en
  que `insert` falle por duplicado).
- Skill `reglas-proyecto` §Mensajes y §Regla D (lo que no se deshace pide confirmación) · skill `stack-app` §Móvil (375 px,
  sin tablas) y §Sentry (ruta como patrón) · skill `plataforma-datos` (el rastro va en `Job.audit`).
- issue.md Notas: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» · «Pantallas con los
  componentes existentes, a 375 px sin desborde» · «Solo muestras ficticias».
- **Código medido (FA-48), 24-dic-2026:** no existe nada de RF-73. Grep `seguimiento|Seguimiento` en `capabase_core/src`
  solo da un comentario de `avisos/correo.ts:126`; en `capausuario_nicho_juridico/{app,lib,components,middleware*}` no da
  nada; no hay `app/seguimiento/`. Patrón de token: `capabase_core/src/auth/tokens.ts:112-116` (32 bytes `randomBytes` en
  base64url; se guarda solo su SHA-256). Rutas: `RUTAS` (`capabase_core/src/api/rutas.ts`); la prueba de aislamiento limita
  las públicas con `PUBLICAS_PERMITIDAS` (`capabase_core/test/aislamiento.test.ts:375`) y las con sesión con `CON_SESION`
  (`:386`). Las colecciones por empresa (`POR_EMPRESA`, `aislamiento.test.ts:41`) solo se abren con
  `store.paraEmpresa(orgId)` (pone y filtra `orgId`, `capabase_core/src/datos/para-empresa.ts:1-20`); una lectura que cruza
  empresas vive en `capabase_core/src/datos/`, como `datos/cobros-plataforma.ts` (`aislamiento.test.ts:44-59`,
  «C10 · ninguna colección por empresa se abre fuera de datos»). El respaldo vuelca toda colección sin lista fija
  (`datos/todas-las-colecciones.ts:13-16`). `capabase_core/test/solo-lectura.test.ts:217-222` arma desde `RUTAS` las
  mutaciones con sesión del grupo `jobs` y fija su número (`toHaveLength(29)` hoy). El middleware del jurídico manda a
  `/entrar` toda ruta fuera de su lista pública (`capausuario_nicho_juridico/middleware.ts:25`). `deleteJob`
  (`capabase_core/src/engine/capabase.ts:1307`) y `deleteOrg` (`:2330`, con módulos que exponen `borrarDeEmpresa`) no conocen
  enlaces. El aviso de error de la API lleva `ruta.patron` (`capabase_core/src/api/handler.ts:746`). El detalle de la
  operación lee `canEdit` de `useSession` (`app/(app)/operaciones/[id]/page.tsx:136`). El nicho no tiene pruebas de
  componentes (vitest sin jsdom).

## 3. Alcance
**SÍ**
- Núcleo: colección **por empresa** `enlaces_seguimiento` (se abre solo con `paraEmpresa`) con `{ id, orgId, jobId, hash,
  creado, vence, creadoPor, anulado?, anuladoEn?, anuladoPor? }`. El token en claro (32 bytes aleatorios, base64url) sale
  solo en la respuesta de crear; se guarda su SHA-256 (S2). `vence` = `creado` + 90 días.
- Núcleo, `capabase_core/src/datos/`: la única lectura que cruza empresas, buscar un enlace por su `hash` (solo lee), para la
  ruta pública.
- Rutas con sesión: `GET jobs/:id/seguimiento` (todo rol: los enlaces vigentes, sin token), `POST jobs/:id/seguimiento`
  (editor o admin con la cuenta activa: crea y devuelve el enlace con su `url`) y `DELETE jobs/:id/seguimiento/:enlace`
  (editor o admin con la cuenta activa: anula). Cada una con su fila en `RUTAS`, su caso de aislamiento y, las dos
  mutaciones, su fila en la prueba de cuenta suspendida.
- Ruta pública `GET seguimiento/:token`: con un enlace vigente de una operación que existe, devuelve solo empresa, código
  de la operación, etapa, próximo paso, fecha de inicio, la fecha en que entró a cada etapa y el vencimiento del enlace;
  con cabeceras `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`. Vencido, anulado, inexistente o de una
  operación borrada: 410 con un solo mensaje. No escribe nada.
- Historia de la operación: crear y anular suman un evento a `Job.audit` con el correo de quien lo hizo.
- Borrar una operación (`DELETE jobs/:id`) borra sus enlaces; dar de baja la empresa (`DELETE org`) borra los de la
  empresa (S6).
- SDK: `api.trackingLinks`, `api.createTrackingLink`, `api.revokeTrackingLink`, `api.trackingView`, y sus tipos.
- Nicho jurídico: sección «Seguimiento por enlace» en el detalle de la operación (lista de vigentes; crear, copiar y anular
  con Regla D y confirmación, solo editor y admin); página pública `/seguimiento/<token>` sin sesión, con metadatos
  `robots` noindex/nofollow; el middleware la deja pasar sin cookie. Todos los textos, los de la tabla «Textos» de §5.

**NO**
- Enviar el enlace por correo o por otro canal: la persona lo copia (ADR-010; RF-73 no pide envío).
- Mostrar el nombre de la operación, datos leídos, archivos, salidas, montos, RUT, correos, teléfonos o el id interno del
  trabajo en la vista pública (RF-73 y S3).
- Mostrar los plazos de RF-72 (nombre, tipo o fecha) en la vista pública: las fechas son las de las etapas (Respuesta
  RF-73 · P2). Crear o cambiar los plazos es de `01-spec-RF-72.md` y no se toca aquí.
- El enlace de seguimiento del Conservador que registra el informe final (Spec §1.14 RF-71, `01-spec-RF-71.md` §3 NO) es
  otro dato: este bloque no lo lee ni lo muestra.
- Crear las etapas, el próximo paso o la historia de etapas, ni cambiar el pack (→ #66 RF-67 · Spec §1.14,
  `01-spec-RF-67.md` §3 SÍ). Aquí solo se leen.
- Agregar `enlaces_seguimiento` a `COLECCIONES_DE_TRABAJO` ni crear `capabase_core/src/engine/retencion.ts` (→ #66 RF-75 ·
  Spec §1.14, `01-spec-RF-75.md` §3 SÍ «baja de una operación» y §4); la purga y la anonimización de RF-75 tampoco.
- Un `robots.txt` o cabeceras nuevas en `next.config.ts` (configuración del framework); registrar quién abrió el enlace;
  límite por IP para la ruta pública (S7); tope de enlaces por operación; volver a mostrar el token de un enlace ya creado.
- Incluir los enlaces en `GET org/export`; pantallas del nicho genérico o de `capa_estructura_sass/`; dependencias nuevas;
  refactor de `capabase.ts` fuera de lo que toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `TrackingLink` (`{ id, creado, vence }`), `NewTrackingLink` (`TrackingLink & { url }`), `TrackingView` |
| `capabase_core/src/seguimiento/enlaces.ts` | crear | módulo del enlace: crear (token, hash, vence), listar vigentes de un trabajo, anular, borrar de un trabajo y de una empresa (`borrarDeEmpresa`), armar la vista pública; abre la colección con `paraEmpresa` |
| `capabase_core/src/datos/enlaces-seguimiento.ts` | crear | lectura de un enlace por su `hash` sin conocer la empresa (solo lee) |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar el módulo; métodos de las 4 rutas con rol, cuenta activa y `getJob`; evento en `Job.audit`; borrar enlaces en `deleteJob` y `deleteOrg` |
| `capabase_core/src/api/handler.ts` | modificar | las 3 rutas con sesión y la pública con `X-Robots-Tag` y `Cache-Control` |
| `capabase_core/src/api/rutas.ts` | modificar | 3 filas con sesión y 1 pública |
| `capabase_core/src/client.ts` | modificar | `api.trackingLinks`, `api.createTrackingLink`, `api.revokeTrackingLink`, `api.trackingView` |
| `capabase_core/test/seguimiento.test.ts` | crear | C1–C10 |
| `capabase_core/test/aislamiento.test.ts` | modificar | `enlaces_seguimiento` en `POR_EMPRESA`; la pública en `PUBLICAS_PERMITIDAS`; las 3 con sesión en `CON_SESION` y sus casos de ajeno (C12) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | las 2 mutaciones en la tabla de peticiones y el número de rutas (C22) |
| `capausuario_nicho_juridico/lib/seguimiento.ts` | crear | funciones puras: url completa, fila de un enlace, vista pública, textos de §5 |
| `capausuario_nicho_juridico/lib/seguimiento.test.ts` | crear | C13–C15 |
| `capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx` | crear | sección de la operación |
| `capausuario_nicho_juridico/components/app/seguimiento-publico.tsx` | crear | vista pública (cliente) |
| `capausuario_nicho_juridico/app/seguimiento/[token]/page.tsx` | crear | página pública con `metadata.robots` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | montar `SeguimientoEnlaces` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `seguimiento` en la lista pública del `matcher` |
| `capausuario_nicho_juridico/middleware.test.ts` | modificar | C16 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Forma fijada por esta spec** (el probador escribe contra ella; nombres de código en inglés):
```ts
interface TrackingLink { id: string; creado: string; vence: string }          // GET jobs/:id/seguimiento → { items: TrackingLink[] }
interface NewTrackingLink extends TrackingLink { url: string }                // POST jobs/:id/seguimiento → 201 NewTrackingLink
interface TrackingView {                                                      // GET seguimiento/:token → 200 TrackingView
  empresa: string; operacion: string /* jobCode */; etapa: string | null; proximoPaso: string | null;
  inicio: string /* Job.createdAt */; etapas: { etapa: string; desde: string }[]; vence: string;
}
// DELETE jobs/:id/seguimiento/:enlace → 200 { ok: true }
// registro guardado (colección por empresa "enlaces_seguimiento"):
// { id, orgId, jobId, hash /* SHA-256 hex del token */, creado, vence, creadoPor /* id de usuario */, anulado?, anuladoEn?, anuladoPor? }
```

**Textos** (aprobados: **Respuesta:** `issue.md` §Respuestas RF-73 · P1; `{…}` es un valor)
| Dónde | Texto |
|---|---|
| API, 410 de la pública | «Este enlace de seguimiento venció o fue anulado. Pide uno nuevo a quien te lo envió.» |
| API, 404 del enlace | «El enlace no existe» |
| `Job.audit` | «enlace de seguimiento creado» · «enlace de seguimiento anulado» |
| Sección, título y descripción | «Seguimiento por enlace» · «Un enlace de solo lectura con la etapa, las fechas y el próximo paso. No muestra documentos, montos, RUT ni datos de contacto. Vence a los 90 días.» |
| Sección, crear | «Crear enlace» / «Creando…» · aviso «Enlace creado» · etiqueta «Enlace» · «Copiar enlace» · aviso «Enlace copiado» · ayuda «Copia el enlace ahora: no se vuelve a mostrar.» |
| Sección, lista | fila «Creado el {fecha} · Vence el {fecha}» · vacío «No hay enlaces vigentes.» · error de carga «No pudimos cargar los enlaces» |
| Sección, anular | «Anular» · diálogo «¿Anular este enlace?» con «Quien lo tenga dejará de ver el seguimiento. No se puede deshacer.», «Cancelar» y «Anular enlace» / «Anulando…» · aviso «Enlace anulado» |
| Página pública | «Seguimiento de la operación» · «Operación {código}» · «Etapa actual: {etapa}» («Sin dato» si falta) · «Próximo paso: {etapa}» · «Inicio: {fecha}» · «{etapa} · desde el {fecha}» · «Este enlace vence el {fecha}.» · «Cargando el seguimiento…» · «No pudimos mostrar el seguimiento» |

**Datos de las pruebas del núcleo** (`capabase_core/test/seguimiento.test.ts`): `MemoryStore`, `LocalStorage` temporal y
`LocalGateway`; empresa «Empresa Prueba» con `admin@example.com`, `editor@example.com` y `lector@example.com`; otra empresa
con `otra@example.com`. Pack de prueba con etapas `uno` «Uno» (next `dos`), `dos` «Dos» (next `tres`, enters `{ status:
"pendiente_revision" }`), `tres` «Tres». Trabajo «Compraventa Cliente Prueba» con un campo de RUT `11.111.111-1`, un campo
de monto `1500.50` y un archivo `ode-prueba.txt`, guardado con `stage: "dos"`, `stageHistory` `[{ stage: "uno", at:
"2027-01-04T15:00:00.000Z", by: "editor@example.com" }, { stage: "dos", at: "2027-01-10T15:00:00.000Z", by: "sistema" }]`
y `plazos: [{ nombre: "Plazo Prueba", fecha: "2027-03-10" }]` (forma de `01-spec-RF-72.md`; RN-12).
`CAPABASE_APP_URL` = `https://app.ejemplo.test`.

**Del cambio — núcleo**
- **C1** · Dado ese trabajo y el editor con sesión · Cuando llama `POST jobs/:id/seguimiento` · Entonces responde 201 con
  `{ id, creado, vence, url }`, donde `url` es `https://app.ejemplo.test/seguimiento/<token>`, `<token>` calza con
  `/^[A-Za-z0-9_-]{43}$/` (32 bytes en base64url) y `Date.parse(vence) - Date.parse(creado)` = `90 * 86_400_000`;
  `store.paraEmpresa(<id de la empresa>).collection("enlaces_seguimiento")` tiene un registro con `orgId` de la empresa,
  `jobId` del trabajo y `hash` = SHA-256 hexadecimal del token, y `JSON.stringify` del registro no contiene el token; el
  último evento de `Job.audit` es `{ by: "editor@example.com", action: "enlace de seguimiento creado" }`. Dos creaciones
  dan dos tokens distintos. · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C1 · crear un enlace de 32 bytes que vence a los 90 días»
- **C2** · Dado el enlace de C1 · Cuando cualquiera llama sin cookie `GET seguimiento/<token>` · Entonces responde 200
  con exactamente las claves de `TrackingView`: `{ empresa: "Empresa Prueba", operacion: <jobCode del trabajo>, etapa:
  "Dos", proximoPaso: "Tres", inicio: <createdAt del trabajo>, etapas: [{ etapa: "Uno", desde:
  "2027-01-04T15:00:00.000Z" }, { etapa: "Dos", desde: "2027-01-10T15:00:00.000Z" }], vence: <vence de C1> }`, con las
  cabeceras `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`, y la operación y la colección quedan iguales
  (mismo `updatedAt`, mismo `audit`, mismos registros).
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C2 · la vista pública trae etapa, fechas y próximo paso»
- **C3** · Dado el enlace de C1 · Cuando se lee el texto de la respuesta de `GET seguimiento/<token>` · Entonces no
  contiene «Compraventa Cliente Prueba», «11.111.111-1», «1500.50», «ode-prueba», «@», «sistema», el `id` del trabajo,
  «Plazo Prueba» ni «2027-03-10». · **Respuesta:** issue.md §Respuestas RF-73 · P2 (sin los plazos de RF-72)
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C3 · sin documentos, montos, RUT, contacto ni plazos»
- **C4** · Dado un trabajo sin `stage` ni `stageHistory` con `status: "pendiente_revision"` y, en otro caso, un pack sin
  `stages` · Cuando se crea un enlace y se lee `GET seguimiento/<token>` · Entonces responde 200; en el primero `etapa` es
  «Dos» (la etapa calculada de `01-spec-RF-67.md` C10) y `etapas` es `[]`; en el segundo `etapa` y `proximoPaso` son
  `null` y `etapas` es `[]`.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C4 · operación antigua y pack sin etapas»
- **C5** · Dado un enlace (a) anulado, (b) cuyo `vence` se cambia en el almacén a un instante ya pasado, (c) de un
  trabajo borrado directo del almacén, y (d) un token inventado de 43 caracteres · Cuando se llama `GET seguimiento/<token>`
  · Entonces los cuatro responden 410 con el mismo cuerpo `{ error: "Este enlace de seguimiento venció o fue anulado. Pide
  uno nuevo a quien te lo envió." }` y ninguno escribe en la base. · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C5 · vencido, anulado, sin operación o inexistente responde 410»
- **C6** · Dado dos enlaces vigentes del trabajo, uno anulado y uno vencido · Cuando el lector llama `GET
  jobs/:id/seguimiento` · Entonces responde 200 con `{ items }` de 2 entradas, del más nuevo al más antiguo, cada una con
  exactamente `{ id, creado, vence }` (sin `hash`, `url` ni token).
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C6 · la lista trae solo los vigentes, sin token»
- **C7** · Dado un enlace vigente · Cuando el admin llama `DELETE jobs/:id/seguimiento/:enlace` · Entonces responde 200
  `{ ok: true }`, el registro queda con `anulado: true`, `anuladoEn` y `anuladoPor` = id del admin, `GET
  seguimiento/<token>` responde 410 (C5) y `Job.audit` suma `{ by: "admin@example.com", action: "enlace de seguimiento
  anulado" }`. Repetir el `DELETE` responde 404 `{ error: "El enlace no existe" }` sin sumar eventos.
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C7 · anular un enlace»
- **C8** · Dado el trabajo y un enlace vigente · Cuando llaman `POST jobs/:id/seguimiento` y `DELETE
  jobs/:id/seguimiento/:enlace` (a) el lector, (b) una sesión de soporte, (c) un editor con la empresa `suspendida` ·
  Entonces (a) y (b) responden 403 `{ error: "Tu rol no permite esta acción" }` y (c) 402 con código
  `cuenta_suspendida`; en los tres, la colección y `Job.audit` quedan iguales. `GET jobs/:id/seguimiento` del lector
  responde 200.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C8 · rol y cuenta suspendida»
- **C9** · Dado un enlace del trabajo de «Empresa Prueba» · Cuando `otra@example.com` (admin de la otra empresa) llama
  `GET`, `POST jobs/<id del trabajo>/seguimiento` y `DELETE jobs/<id del trabajo>/seguimiento/<id del enlace>`, y luego
  `DELETE jobs/<id de un trabajo propio>/seguimiento/<id del enlace ajeno>` · Entonces los cuatro responden 404 (los tres
  primeros `{ error: "No encontramos este documento" }`, igual que con un id de trabajo inexistente; el cuarto `{ error:
  "El enlace no existe" }`) y la colección queda igual.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C9 · lo ajeno responde 404»
- **C10** · Dado dos enlaces del trabajo y uno de otro trabajo de la misma empresa · Cuando el editor llama `DELETE
  jobs/:id` del primero · Entonces `enlaces_seguimiento` de la empresa queda solo con el del otro trabajo. Cuando el admin
  da de baja la empresa (`DELETE org` con su nombre exacto), `store.collection("enlaces_seguimiento").find()` (leída en la
  prueba) no tiene registros con su `orgId`, y un enlace de la otra empresa sigue.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C10 · borrar la operación o la empresa borra sus enlaces»
- **C11** · Dado el código agregado al núcleo · Cuando se busca un término del rubro · Entonces
  `grep -riE --exclude-dir=.fabrica "conservador|subsidio|personer|escritura|mutuaria|inmobiliaria|comprador|visto bueno" capabase_core/src/seguimiento/ capabase_core/src/datos/enlaces-seguimiento.ts`
  no imprime nada (ADR-045).
  · **Verifica:** ese comando, desde la raíz del repo; salida esperada: vacía.
- **C12** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `GET seguimiento/:token` es pública y está en
  `PUBLICAS_PERMITIDAS`; `GET jobs/:id/seguimiento`, `POST jobs/:id/seguimiento` y `DELETE jobs/:id/seguimiento/:enlace`
  tienen `sesion: true`, están en `CON_SESION` y tienen su caso `ajeno` con el trabajo de A y la sesión de B (404, y A queda
  igual en «C8 · A queda igual después de la matriz»); `POR_EMPRESA` incluye `"enlaces_seguimiento"` y ningún archivo fuera
  de `capabase_core/src/datos/` la abre sin `paraEmpresa`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera
  de la lista», «C4 · una ruta con sesión sin caso hace fallar la matriz», «C6 · B recibe 404 con cada id de A» y «C10 ·
  ninguna colección por empresa se abre fuera de datos»

**Del cambio — nicho jurídico** (funciones puras de `lib/seguimiento.ts`; las fechas esperadas se calculan en la prueba con
`formatDate` de `lib/format.ts`)
- **C13** · Dado `url` = `/seguimiento/abc` y origen `https://app.ejemplo.test` (y otro caso con `url` =
  `https://otra.ejemplo.test/seguimiento/abc`) · Cuando se arma la url completa · Entonces da
  `https://app.ejemplo.test/seguimiento/abc` (y en el otro caso la misma `url` sin cambios). Dado `{ creado:
  "2027-01-04T15:00:00.000Z", vence: "2027-04-04T15:00:00.000Z" }` · la fila del enlace es «Creado el {formatDate(creado)}
  · Vence el {formatDate(vence)}». · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/seguimiento.test.ts` › «C13 · url completa y fila del enlace»
- **C14** · Dado la `TrackingView` de C2 · Cuando se arma la vista pública · Entonces da título «Seguimiento de la
  operación», «Empresa Prueba», «Operación {código}», «Etapa actual: Dos», «Próximo paso: Tres» (formato de
  `01-spec-RF-67.md` S3), «Inicio: {formatDate(inicio)}», las etapas «Uno · desde el {formatDate}» y «Dos · desde el
  {formatDate}» en ese orden y «Este enlace vence el {formatDate(vence)}.». Con `etapa: null` da «Etapa actual: Sin dato»,
  sin línea de próximo paso y sin lista de etapas. · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/seguimiento.test.ts` › «C14 · vista pública»
- **C15** · Dado el módulo · Cuando se leen los textos en vuelo · Entonces crear dice «Creando…» y anular «Anulando…» (con
  U+2026), y el texto de lista vacía es «No hay enlaces vigentes.». · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/seguimiento.test.ts` › «C15 · textos en vuelo y lista vacía»
- **C16** · Dado el `matcher` del middleware · Cuando se evalúan rutas · Entonces `/seguimiento/abc` no se intercepta (y
  sin cookie no redirige a `/entrar`), mientras `/operaciones/abc`, `/inicio` y `/seguimientos` siguen interceptadas y las
  públicas de hoy siguen sin interceptar.
  · **Verifica:** `capausuario_nicho_juridico/middleware.test.ts` › «C16 · el seguimiento por enlace es público»

**Del cambio — pantallas** (el nicho no tiene pruebas de componentes: se verifican con Grep desde la raíz del repo y con las
fotos del robot de capturas del PR, DF-038; la lógica está probada en C13–C15). Un texto «está en L+S» = `grep -cF "<texto>"
capausuario_nicho_juridico/lib/seguimiento.ts capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx` da una suma
≥ 1; «en L+P», lo mismo con `capausuario_nicho_juridico/components/app/seguimiento-publico.tsx` en lugar del segundo archivo.
Hoy todos dan 0 porque los archivos no existen.
- **C17** · Dado un editor o admin en el detalle de una operación · Cuando pulsa «Crear enlace» · Entonces, mientras
  `api.createTrackingLink` está en vuelo, el botón queda deshabilitado con «Creando…»; al responder, aparece la url completa
  (C13) en un campo de solo lectura con su etiqueta «Enlace», la ayuda «Copia el enlace ahora: no se vuelve a mostrar.» y
  el botón «Copiar enlace» (`navigator.clipboard`); con error, el botón vuelve a habilitarse y junto a él sale
  `errorMessage` de `lib/format.ts`. Un lector ve la lista sin «Crear enlace» ni «Anular».
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx`: `grep -c "api.createTrackingLink"` ≥ 1 ·
  `grep -c "canEdit"` ≥ 1 · `grep -c "disabled"` ≥ 1 · `grep -c "errorMessage"` ≥ 1 · `grep -c "navigator.clipboard"` ≥ 1 ·
  `grep -c "<Label"` ≥ 1 · `grep -c "<table"` = 0; y «Crear enlace», «Enlace creado», «Copiar enlace», «Enlace copiado» y
  «Copia el enlace ahora: no se vuelve a mostrar.» están en L+S.
- **C18** · Dado un editor o admin con un enlace vigente · Cuando pulsa «Anular» · Entonces se abre un diálogo de
  confirmación con título «¿Anular este enlace?» y el texto «Quien lo tenga dejará de ver el seguimiento. No se puede
  deshacer.» antes de llamar `api.revokeTrackingLink`; mientras está en vuelo, su botón dice «Anulando…» y está
  deshabilitado; con error, el mensaje queda en el diálogo; con éxito, el aviso «Enlace anulado».
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** sobre el mismo archivo: `grep -c "AlertDialog"` ≥ 1 · `grep -c "api.revokeTrackingLink"` ≥ 1; y «¿Anular
  este enlace?», «Quien lo tenga dejará de ver el seguimiento. No se puede deshacer.», «Anular enlace» y «Enlace anulado»
  están en L+S.
- **C19** · Dado cualquier rol en el detalle · Cuando la lista carga · Entonces ve la tarjeta «Seguimiento por enlace» con
  su descripción y una fila por enlace vigente (C13) o «No hay enlaces vigentes.»; si `api.trackingLinks` falla, ve
  `ErrorState` con «No pudimos cargar los enlaces» y «Reintentar», y no el texto de lista vacía.
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** sobre el mismo archivo: `grep -c "api.trackingLinks"` ≥ 1 · `grep -c "ErrorState"` ≥ 1; «Seguimiento por
  enlace», «Vence a los 90 días.» y «No pudimos cargar los enlaces» están en L+S; y
  `grep -c "SeguimientoEnlaces" "capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx"` ≥ 1
- **C20** · Dado alguien sin sesión en `/seguimiento/<token>` · Cuando la página carga · Entonces ve la vista de C14; mientras
  carga, `LoadingState` con «Cargando el seguimiento…»; con el 410 de C5 o un error de red, `ErrorState` con «No pudimos
  mostrar el seguimiento» y el mensaje de la API o el canónico del SDK «No hay conexión con el servidor. Revisa tu conexión
  e inténtalo de nuevo.»; la página no usa la sesión y su HTML lleva `robots` noindex, nofollow.
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/seguimiento-publico.tsx`: `grep -c "api.trackingView"` ≥ 1 ·
  `grep -c "LoadingState"` ≥ 1 · `grep -c "ErrorState"` ≥ 1 · `grep -c "useSession"` = 0 · `grep -c "<table"` = 0;
  «Cargando el seguimiento…» y «No pudimos mostrar el seguimiento» están en L+P; y sobre
  `capausuario_nicho_juridico/app/seguimiento/[token]/page.tsx`: `grep -c "robots"` ≥ 1 · `grep -c "index: false"` ≥ 1 ·
  `grep -c "follow: false"` ≥ 1
- **C21** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test` y `pnpm --filter
  capausuario_nicho_juridico test` · Entonces las dos suites terminan en verde (incluidas `aislamiento.test.ts`,
  `solo-lectura.test.ts` y `middleware.test.ts`).
  · **Verifica:** los dos comandos, salida sin `failed`.
- **C22** · Dado la empresa suspendida de `solo-lectura.test.ts` · Cuando la prueba llama cada mutación con sesión del
  grupo `jobs` de `RUTAS` · Entonces la lista incluye `POST jobs/:id/seguimiento` y `DELETE jobs/:id/seguimiento/:enlace`,
  la tabla de peticiones trae una entrada para cada una (la de `DELETE` con un id de enlace inventado) y las dos responden
  402 con el mismo cuerpo que las demás; el número fijado en `toHaveLength` sube en exactamente 2 respecto del que tenía la
  rama al empezar este bloque (29 hoy en la rama de integración, más lo que sumen los bloques 1 a 4).
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C1 · C8 · cuenta suspendida: toda mutación de trabajos,
  mantenedores, plantillas y equipo responde 402»; y `grep -c "seguimiento" capabase_core/test/solo-lectura.test.ts` ≥ 2

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` (`capabase_core/src/engine/**`) y
  `capabase_core/src/api/handler.ts` y `rutas.ts` (`capabase_core/src/api/**`), los dos por la skill `reglas-proyecto` §Qué
  mira cada agente, y `capausuario_nicho_juridico/middleware.ts` (middleware de autenticación, contrato de riesgo). Nada lo
  baja.
- **Riesgo · datos:** escribe en la colección nueva `enlaces_seguimiento` y en `Job.audit`; borra los enlaces de una
  operación o empresa al borrarlas (irreversible, pero solo del dato que crea este bloque). El respaldo de RF-49 la vuelca
  sola (`datos/todas-las-colecciones.ts:15`): lleva hashes, no tokens. Sin correos ni orquestador. Las pruebas usan
  `MemoryStore` y los almacenes de prueba de `aislamiento.test.ts`, nunca la base de un ambiente.
- **Riesgo · seguridad:** una ruta pública nueva que no escribe; el token solo existe en claro en la respuesta de crear y
  en el camino del enlace (el `Referrer-Policy` de RF-46 no lo pasa a terceros; el aviso de error lleva el patrón
  `seguimiento/:token`, `handler.ts:746`). La vista pública entrega solo lo de `TrackingView` (C3). Rol antes de buscar
  (RO-118); lo ajeno, 404. La única lectura que cruza empresas busca por `hash` y vive en `datos/` (C12).
- **Cambio frente a la versión anterior de esta spec:** la colección pasa de global a **por empresa** (campo `orgId`, no
  `oid`), con la búsqueda por `hash` en `datos/`. Así calza con `01-spec-RF-75.md` (`COLECCIONES_DE_TRABAJO` = colecciones
  por empresa con `jobId`, su C8 y C9) y con la costura que anota `01-spec-INT-1.md` §2 («Costuras medidas»). Lo demás no
  cambia; C22 es nuevo (la cuenta de `solo-lectura.test.ts` que INT-1 anotaba y esta §4 no listaba).
- **Choque resuelto:** la versión anterior dejaba los textos nuevos como pregunta porque la skill `reglas-proyecto`
  §Mensajes prohíbe inventarlos y el issue pedía no dejar preguntas; la Respuesta RF-73 · P1 los aprueba (tabla «Textos»).
- **S1** · Crear y anular: editor o admin con la cuenta activa; ver la lista, todo rol (la sesión de soporte es lector).
  Fuente: RF-73 «una persona puede crear» y el modelo de permisos de hoy (`updateJob`, `capabase.ts:1266`); RO-118.
- **S2** · Se guarda solo el SHA-256 del token, como `auth/tokens.ts`; por eso el enlace se muestra una sola vez al crearlo
  y no se vuelve a mostrar (para compartirlo de nuevo se crea otro; la ayuda aprobada en P1 lo dice). Fuente: patrón RF-09
  del núcleo; issue Notas («supuesto más simple»).
- **S3** · La vista pública identifica la operación por su código (`jobCode`, el identificador de RF-62) y la empresa por su
  nombre; no lleva el nombre de la operación, que suele traer el del comprador. Fuente: RF-73 (sin datos de contacto) ·
  RN-12 · issue Notas.
- **S4** · (resuelto) «Fechas» = la fecha de inicio y la fecha en que entró a cada etapa (`stageHistory`, RF-67), sin los
  plazos de RF-72: ya no es supuesto, lo fija la Respuesta RF-73 · P2 (§3 NO y C3).
- **S5** · Vencido, anulado, inexistente u operación borrada responden igual (410, un mensaje), como los enlaces de
  `auth/tokens.ts`: no se revela si un token existió. Una operación archivada o una empresa suspendida siguen mostrando el
  seguimiento mientras el enlace esté vigente. Fuente: `auth/tokens.ts:11`; supuesto más simple (issue Notas).
- **S6** · Este bloque crea los enlaces, así que también los borra al borrar la operación (RF-75 lo nombra) o la empresa
  (`deleteOrg` borra todo lo de la empresa, `capabase.ts:2326`). El bloque 6 (`01-spec-RF-75.md` §3 SÍ y C9) agrega la
  colección a `COLECCIONES_DE_TRABAJO` y puede llevar este borrado a su limpieza común; el resultado medido (C10) no cambia.
- **S7** · Sin límite por IP para `GET seguimiento/:token`: un token de 32 bytes no se adivina y RF-47 fija los límites por
  IP sin incluir esta ruta. Fuente: RF-47 · RF-73.
- **S8** · «No lo indexan los buscadores» = `X-Robots-Tag: noindex, nofollow` en la API y `robots` noindex/nofollow en la
  página; sin `robots.txt` (un `Disallow` impediría a los buscadores leer el noindex). Fuente: RF-73; supuesto más simple.
- **S9** · Si el bloque 1 (RF-67) queda parcial, la vista sale con `etapa: null` (C4) y C2 se prueba en INT-1.

## 7. Preguntas abiertas
Ninguna. P1 (textos) y P2 (plazos en el enlace) las respondió `issue.md` §Respuestas RF-73 y están aplicadas en §5.

## 8. Fuera de la Spec
- Enviar el enlace desde la app o registrar quién lo abrió: RF-73 no lo pide.
- Elegir para quién es el enlace (mutuaria, inmobiliaria o comprador) o ponerle una nota: RF-73 nombra los destinatarios,
  pero no un dato que los distinga; todos ven lo mismo.
