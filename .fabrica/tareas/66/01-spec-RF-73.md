# Spec · tarea 66 · RF-73 · Seguimiento por enlace (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 5 «seguimiento por enlace»

## 1. Objetivo
Un editor o admin crea, desde una operación, un enlace público de solo lectura que muestra la etapa, las fechas de las
etapas y el próximo paso a quien no tiene cuenta (mutuaria, inmobiliaria o comprador). No muestra documentos, montos, RUT ni
datos de contacto. El enlace es de 32 bytes aleatorios, vence a los 90 días, se puede anular y los buscadores no lo indexan.
El mecanismo va al núcleo sin términos del rubro (ADR-045) y las pantallas, al nicho jurídico, igual que las etapas (RF-67).

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-73** (fila completa: crear por operación, solo lectura con etapa, fechas y próximo paso; sin documentos,
  montos, RUT ni datos de contacto; 32 bytes aleatorios; vence a los 90 días; se puede anular; no lo indexan los
  buscadores). Sin ⚠ en el mapa (`docs/brain/spec-mapa.md`, fila RF-73).
- Spec §1.14 · RF-67: etapas, próximo paso e historia de etapas (`Pack.stages`, `Job.stage`, `Job.stageHistory`, etapa
  calculada de lo antiguo). Las construye el bloque 1 de esta tanda (`01-spec-RF-67.md` §3 SÍ y C10; su §3 NO deja «Etapa
  en el enlace de seguimiento (→ #66 RF-73, bloque 5)»).
- Spec §1.14 · RF-75: «Eliminar una operación borra además […] sus enlaces» (ver S6: lo hace este bloque, que crea el dato).
- Spec §1.11 · RF-46 (`Referrer-Policy: strict-origin-when-cross-origin` en toda ruta: el token del camino no sale a
  terceros) · RF-47 (límites por IP) · RF-48 (el aviso de error lleva la ruta como patrón).
- Spec §1.13 · RN-12 (solo muestras ficticias en las pruebas).
- ADR-010 (nada se envía solo: la app no manda el enlace a nadie; la persona lo copia) · ADR-045 (núcleo sin términos del
  rubro) · ADR-002 (lo genérico al núcleo; el nicho monta).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS` y caso de aislamiento por ruta nueva; rol antes de buscar
  o escribir; lo ajeno responde 404 igual que lo inexistente; la sesión de soporte es lector) · RO-106 (sin apoyarse en
  que `insert` falle por duplicado).
- Skill `reglas-proyecto` §Mensajes y §Regla D (lo que no se deshace pide confirmación) · skill `stack-app` §Móvil (375 px,
  sin tablas) y §Sentry (ruta como patrón).
- issue.md Notas: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» · «Pantallas con los
  componentes existentes, a 375 px sin desborde» · «Solo muestras ficticias».
- Código medido (FA-48), 24-dic-2026: no existe nada de RF-73. Grep `seguimiento` en `capabase_core/src` solo da un
  comentario de `avisos/correo.ts:126`, y en `capausuario_nicho_juridico` no da nada; no hay `app/seguimiento/`. El patrón
  de token del repo es `capabase_core/src/auth/tokens.ts:112-116` (32 bytes `randomBytes` en base64url; se guarda solo su
  SHA-256). Las rutas públicas viven en `RUTAS` (`capabase_core/src/api/rutas.ts:24-47`) y la prueba de aislamiento las
  limita con `PUBLICAS_PERMITIDAS` (`capabase_core/test/aislamiento.test.ts:375`). Una colección global (no en
  `POR_EMPRESA`, `aislamiento.test.ts:41`) puede abrirse con `store.collection("…")`, como `tokens`. El middleware del
  jurídico manda a `/entrar` toda ruta fuera de su lista pública (`capausuario_nicho_juridico/middleware.ts:25`).
  `deleteJob` (`capabase_core/src/engine/capabase.ts:1307`) y `deleteOrg` (`:2330`) no conocen enlaces. `enlaceApp`
  (`capabase_core/src/plataforma/acciones.ts:26`) arma `CAPABASE_APP_URL` + ruta. El nicho no tiene pruebas de componentes
  (`*.test.tsx`; vitest sin jsdom en `capausuario_nicho_juridico/package.json`).

## 3. Alcance
**SÍ**
- Núcleo: colección global `enlaces_seguimiento` con `{ id, oid, jobId, hash, creado, vence, creadoPor, anulado?,
  anuladoEn?, anuladoPor? }`. El token en claro (32 bytes aleatorios, base64url) sale solo en la respuesta de crear; se
  guarda su SHA-256 (S2). `vence` = `creado` + 90 días.
- Rutas con sesión: `GET jobs/:id/seguimiento` (todo rol: los enlaces vigentes, sin token), `POST jobs/:id/seguimiento`
  (editor o admin con la cuenta activa: crea y devuelve el enlace con su `url`) y `DELETE jobs/:id/seguimiento/:enlace`
  (editor o admin con la cuenta activa: anula). Cada una con su fila en `RUTAS` y su caso de aislamiento.
- Ruta pública `GET seguimiento/:token`: con un enlace vigente de una operación que existe, devuelve solo empresa, código
  de la operación, etapa, próximo paso, fecha de inicio, la fecha en que entró a cada etapa y el vencimiento del enlace;
  con cabeceras `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`. Vencido, anulado, inexistente o de una
  operación borrada: 410 con un solo mensaje (P1). No escribe nada.
- Historia de la operación: crear y anular suman un evento a `Job.audit` con el correo de quien lo hizo.
- Borrar una operación (`DELETE jobs/:id`) borra sus enlaces; dar de baja la empresa (`DELETE org`) borra los de la
  empresa (S6).
- SDK: `api.trackingLinks`, `api.createTrackingLink`, `api.revokeTrackingLink`, `api.trackingView`, y sus tipos.
- Nicho jurídico: sección «Seguimiento por enlace» en el detalle de la operación (lista de vigentes; crear, copiar y anular
  con Regla D y confirmación, solo editor y admin); página pública `/seguimiento/<token>` sin sesión, con metadatos
  `robots` noindex/nofollow; el middleware la deja pasar sin cookie.

**NO**
- Enviar el enlace por correo o por otro canal: la persona lo copia (ADR-010; RF-73 no pide envío).
- Mostrar el nombre de la operación, datos leídos, archivos, salidas, montos, RUT, correos, teléfonos o el id interno del
  trabajo en la vista pública (RF-73 y S3).
- Mostrar los plazos de RF-72 en la vista pública: las fechas son las de las etapas (S4). Los plazos son de
  `01-spec-RF-72.md` y no se tocan aquí.
- El enlace de seguimiento del Conservador que registra el informe final (Spec §1.14 RF-71) es otro dato: este bloque no
  lo lee ni lo muestra.
- Crear las etapas, el próximo paso o la historia de etapas, ni cambiar el pack: es RF-67 (→ #66 RF-67 · Spec §1.14,
  `01-spec-RF-67.md` §3 SÍ). Aquí solo se leen.
- Un `robots.txt` o cabeceras nuevas en `next.config.ts` (configuración del framework); registrar quién abrió el enlace;
  límite por IP para la ruta pública (S7); tope de enlaces por operación; volver a mostrar el token de un enlace ya creado.
- Incluir los enlaces en `GET org/export`; pantallas del nicho genérico o de `capa_estructura_sass/`; dependencias nuevas;
  refactor de `capabase.ts` fuera de lo que toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `TrackingLink` (`{ id, creado, vence }`), `NewTrackingLink` (`TrackingLink & { url }`), `TrackingView` |
| `capabase_core/src/seguimiento/enlaces.ts` | crear | módulo del enlace: crear (token, hash, vence), listar vigentes de un trabajo, anular, leer por token, borrar de un trabajo y de una empresa, armar la vista pública |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar el módulo; métodos de las 4 rutas con rol, cuenta activa y `getJob`; evento en `Job.audit`; borrar enlaces en `deleteJob` y `deleteOrg` |
| `capabase_core/src/api/handler.ts` | modificar | las 3 rutas con sesión y la pública con `X-Robots-Tag` |
| `capabase_core/src/api/rutas.ts` | modificar | 3 filas `emp` y 1 `pub` |
| `capabase_core/src/client.ts` | modificar | `api.trackingLinks`, `api.createTrackingLink`, `api.revokeTrackingLink`, `api.trackingView` |
| `capabase_core/test/seguimiento.test.ts` | crear | C1–C10 |
| `capabase_core/test/aislamiento.test.ts` | modificar | la pública en `PUBLICAS_PERMITIDAS`, las 3 con sesión en `CON_SESION` y sus casos de ajeno (C12) |
| `capausuario_nicho_juridico/lib/seguimiento.ts` | crear | funciones puras: url completa, fila de un enlace, vista pública, textos en vuelo |
| `capausuario_nicho_juridico/lib/seguimiento.test.ts` | crear | C13–C15 |
| `capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx` | crear | sección de la operación |
| `capausuario_nicho_juridico/components/app/seguimiento-publico.tsx` | crear | vista pública (cliente) |
| `capausuario_nicho_juridico/app/seguimiento/[token]/page.tsx` | crear | página pública con `metadata.robots` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | montar `SeguimientoEnlaces` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `seguimiento` en la lista pública del `matcher` |
| `capausuario_nicho_juridico/middleware.test.ts` | modificar | C16 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Forma fijada por esta spec** (el probador escribe contra ella; nombres de código en inglés):
```ts
interface TrackingLink { id: string; creado: string; vence: string }          // GET jobs/:id/seguimiento → { items: TrackingLink[] }
interface NewTrackingLink extends TrackingLink { url: string }                // POST jobs/:id/seguimiento → 201 NewTrackingLink
interface TrackingView {                                                      // GET seguimiento/:token → 200 TrackingView
  empresa: string; operacion: string /* jobCode */; etapa: string | null; proximoPaso: string | null;
  inicio: string /* Job.createdAt */; etapas: { etapa: string; desde: string }[]; vence: string;
}
// DELETE jobs/:id/seguimiento/:enlace → 200 { ok: true }
```

**Datos de las pruebas del núcleo** (`capabase_core/test/seguimiento.test.ts`): `MemoryStore`, `LocalStorage` temporal y
`LocalGateway`; empresa «Empresa Prueba» con `admin@example.com`, `editor@example.com` y `lector@example.com`; otra empresa
con `otra@example.com`. Pack de prueba con etapas `uno` «Uno» (next `dos`), `dos` «Dos» (next `tres`, enters `{ status:
"pendiente_revision" }`), `tres` «Tres». Trabajo «Compraventa Cliente Prueba» con un campo de RUT `11.111.111-1`, un campo
de monto `1500.50` y un archivo `ode-prueba.txt`, guardado con `stage: "dos"` y `stageHistory` `[{ stage: "uno", at:
"2027-01-04T15:00:00.000Z", by: "editor@example.com" }, { stage: "dos", at: "2027-01-10T15:00:00.000Z", by: "sistema" }]`
(RN-12). `CAPABASE_APP_URL` = `https://app.ejemplo.test`.

**Del cambio — núcleo**
- **C1** · Dado ese trabajo y el editor con sesión · Cuando llama `POST jobs/:id/seguimiento` · Entonces responde 201 con
  `{ id, creado, vence, url }`, donde `url` es `https://app.ejemplo.test/seguimiento/<token>`, `<token>` calza con
  `/^[A-Za-z0-9_-]{43}$/` (32 bytes en base64url) y `Date.parse(vence) - Date.parse(creado)` = `90 * 86_400_000`; la
  colección `enlaces_seguimiento` tiene un registro con `oid` de la empresa, `jobId` del trabajo y `hash` = SHA-256
  hexadecimal del token, y `JSON.stringify` del registro no contiene el token; el último evento de `Job.audit` es
  `{ by: "editor@example.com", action: "enlace de seguimiento creado" }` (P1). Dos creaciones dan dos tokens distintos.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C1 · crear un enlace de 32 bytes que vence a los 90 días»
- **C2** · Dado el enlace de C1 · Cuando cualquiera llama sin cookie `GET seguimiento/<token>` · Entonces responde 200
  con exactamente las claves de `TrackingView`: `{ empresa: "Empresa Prueba", operacion: <jobCode del trabajo>, etapa:
  "Dos", proximoPaso: "Tres", inicio: <createdAt del trabajo>, etapas: [{ etapa: "Uno", desde:
  "2027-01-04T15:00:00.000Z" }, { etapa: "Dos", desde: "2027-01-10T15:00:00.000Z" }], vence: <vence de C1> }`, con las
  cabeceras `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`, y la operación y la colección quedan iguales
  (mismo `updatedAt`, mismo `audit`, mismos registros).
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C2 · la vista pública trae etapa, fechas y próximo paso»
- **C3** · Dado el enlace de C1 · Cuando se lee el texto de la respuesta de `GET seguimiento/<token>` · Entonces no
  contiene «Compraventa Cliente Prueba», «11.111.111-1», «1500.50», «ode-prueba», «@», «sistema» ni el `id` del trabajo.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C3 · sin documentos, montos, RUT ni contacto»
- **C4** · Dado un trabajo sin `stage` ni `stageHistory` con `status: "pendiente_revision"` y, en otro caso, un pack sin
  `stages` · Cuando se crea un enlace y se lee `GET seguimiento/<token>` · Entonces responde 200; en el primero `etapa` es
  «Dos» (la etapa calculada de `01-spec-RF-67.md` C10) y `etapas` es `[]`; en el segundo `etapa` y `proximoPaso` son
  `null` y `etapas` es `[]`.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C4 · operación antigua y pack sin etapas»
- **C5** · Dado un enlace (a) anulado, (b) cuyo `vence` se cambia en el almacén a un instante ya pasado, (c) de un
  trabajo borrado directo del almacén, y (d) un token inventado de 43 caracteres · Cuando se llama `GET seguimiento/<token>`
  · Entonces los cuatro responden 410 con el mismo cuerpo `{ error: "Este enlace de seguimiento venció o fue anulado. Pide
  uno nuevo a quien te lo envió." }` (P1) y ninguno escribe en la base.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C5 · vencido, anulado, sin operación o inexistente responde 410»
- **C6** · Dado dos enlaces vigentes del trabajo, uno anulado y uno vencido · Cuando el lector llama `GET
  jobs/:id/seguimiento` · Entonces responde 200 con `{ items }` de 2 entradas, del más nuevo al más antiguo, cada una con
  exactamente `{ id, creado, vence }` (sin `hash`, `url` ni token).
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C6 · la lista trae solo los vigentes, sin token»
- **C7** · Dado un enlace vigente · Cuando el admin llama `DELETE jobs/:id/seguimiento/:enlace` · Entonces responde 200
  `{ ok: true }`, el registro queda con `anulado: true`, `anuladoEn` y `anuladoPor` = id del admin, `GET
  seguimiento/<token>` responde 410 (C5) y `Job.audit` suma `{ by: "admin@example.com", action: "enlace de seguimiento
  anulado" }` (P1). Repetir el `DELETE` responde 404 `{ error: "El enlace no existe" }` (P1) sin sumar eventos.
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
  jobs/:id` del primero · Entonces `enlaces_seguimiento` queda solo con el del otro trabajo. Cuando el admin da de baja la
  empresa (`DELETE org` con su nombre exacto), queda sin registros con su `oid`, y un enlace de la otra empresa sigue.
  · **Verifica:** `capabase_core/test/seguimiento.test.ts` › «C10 · borrar la operación o la empresa borra sus enlaces»
- **C11** · Dado el código agregado al núcleo · Cuando se busca un término del rubro · Entonces Grep (sin distinguir
  mayúsculas) `conservador|subsidio|personer|escritura|mutuaria|inmobiliaria|comprador|visto bueno` en
  `capabase_core/src/seguimiento/` no da coincidencias (ADR-045).
  · **Verifica:** el Grep indicado; salida esperada: sin coincidencias.
- **C12** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `GET seguimiento/:token` es pública y está en
  `PUBLICAS_PERMITIDAS`; `GET jobs/:id/seguimiento`, `POST jobs/:id/seguimiento` y `DELETE jobs/:id/seguimiento/:enlace`
  tienen `sesion: true`, están en `CON_SESION` y tienen su caso `ajeno` con el trabajo de A y la sesión de B (404, y A queda
  igual en «C8 · A queda igual después de la matriz»).
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera
  de la lista», «C4 · una ruta con sesión sin caso hace fallar la matriz» y «C6 · B recibe 404 con cada id de A»

**Del cambio — nicho jurídico** (funciones puras de `lib/seguimiento.ts`; las fechas esperadas se calculan en la prueba con
`formatDate` de `lib/format.ts`)
- **C13** · Dado `url` = `/seguimiento/abc` y origen `https://app.ejemplo.test` (y otro caso con `url` =
  `https://otra.ejemplo.test/seguimiento/abc`) · Cuando se arma la url completa · Entonces da
  `https://app.ejemplo.test/seguimiento/abc` (y en el otro caso la misma `url` sin cambios). Dado `{ creado:
  "2027-01-04T15:00:00.000Z", vence: "2027-04-04T15:00:00.000Z" }` · la fila del enlace es «Creado el {formatDate(creado)}
  · Vence el {formatDate(vence)}» (P1).
  · **Verifica:** `capausuario_nicho_juridico/lib/seguimiento.test.ts` › «C13 · url completa y fila del enlace»
- **C14** · Dado la `TrackingView` de C2 · Cuando se arma la vista pública · Entonces da título «Seguimiento de la
  operación», «Empresa Prueba», «Operación {código}», «Etapa actual: Dos», «Próximo paso: Tres» (formato de
  `01-spec-RF-67.md` S3), «Inicio: {formatDate(inicio)}», las etapas «Uno · desde el {formatDate}» y «Dos · desde el
  {formatDate}» en ese orden y «Este enlace vence el {formatDate(vence)}.». Con `etapa: null` da «Etapa actual: Sin dato»,
  sin línea de próximo paso y sin lista de etapas (P1).
  · **Verifica:** `capausuario_nicho_juridico/lib/seguimiento.test.ts` › «C14 · vista pública»
- **C15** · Dado el módulo · Cuando se leen los textos en vuelo · Entonces crear dice «Creando…» y anular «Anulando…» (con
  U+2026), y el texto de lista vacía es «No hay enlaces vigentes.» (P1).
  · **Verifica:** `capausuario_nicho_juridico/lib/seguimiento.test.ts` › «C15 · textos en vuelo y lista vacía»
- **C16** · Dado el `matcher` del middleware · Cuando se evalúan rutas · Entonces `/seguimiento/abc` no se intercepta (y
  sin cookie no redirige a `/entrar`), mientras `/operaciones/abc`, `/inicio` y `/seguimientos` siguen interceptadas y las
  públicas de hoy siguen sin interceptar.
  · **Verifica:** `capausuario_nicho_juridico/middleware.test.ts` › «C16 · el seguimiento por enlace es público»

**Del cambio — pantallas** (el nicho no tiene pruebas de componentes: se verifican con Grep sobre el archivo, desde la raíz
del repo, y con las fotos del robot de capturas del PR, DF-038; la lógica está probada en C13–C15). Hoy todos dan 0
porque los archivos no existen o no tienen esos textos (Grep `seguimiento|Seguimiento` en `capausuario_nicho_juridico`,
24-dic-2026: sin coincidencias).
- **C17** · Dado un editor o admin en el detalle de una operación · Cuando pulsa «Crear enlace» · Entonces, mientras
  `api.createTrackingLink` está en vuelo, el botón queda deshabilitado con el texto en vuelo de C15; al responder, aparece
  la url completa (C13) en un campo de solo lectura con su etiqueta «Enlace» y el botón «Copiar enlace»
  (`navigator.clipboard`); con error, el botón vuelve a habilitarse y junto a él sale `errorMessage` de `lib/format.ts`.
  Un lector ve la lista sin «Crear enlace» ni «Anular».
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx`: `grep -c "api.createTrackingLink"` ≥ 1 ·
  `grep -c "canEdit"` ≥ 1 · `grep -c "disabled"` ≥ 1 · `grep -c "errorMessage"` ≥ 1 · `grep -c "navigator.clipboard"` ≥ 1 ·
  `grep -c "<Label"` ≥ 1 · `grep -c "<table"` = 0
- **C18** · Dado un editor o admin con un enlace vigente · Cuando pulsa «Anular» · Entonces se abre un diálogo de
  confirmación con título «¿Anular este enlace?» antes de llamar `api.revokeTrackingLink`; mientras está en vuelo, su botón
  dice el texto en vuelo de C15 y está deshabilitado; con error, el mensaje queda en el diálogo.
  · **Verifica:** sobre el mismo archivo: `grep -c "AlertDialog"` ≥ 1 · `grep -c "api.revokeTrackingLink"` ≥ 1 ·
  `grep -c "¿Anular este enlace?"` = 1
- **C19** · Dado cualquier rol en el detalle · Cuando la lista carga · Entonces ve la tarjeta «Seguimiento por enlace» con
  una fila por enlace vigente (C13) o «No hay enlaces vigentes.»; si `api.trackingLinks` falla, ve `ErrorState` con
  «Reintentar» y no el texto de lista vacía.
  · **Verifica:** sobre el mismo archivo: `grep -c "api.trackingLinks"` ≥ 1 · `grep -c "ErrorState"` ≥ 1; y
  `grep -c "SeguimientoEnlaces" "capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx"` ≥ 1
- **C20** · Dado alguien sin sesión en `/seguimiento/<token>` · Cuando la página carga · Entonces ve la vista de C14; mientras
  carga, `LoadingState`; con el 410 de C5 o un error de red, `ErrorState` con el mensaje de la API o el canónico del SDK
  «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.»; la página no usa la sesión y su HTML lleva
  `robots` noindex, nofollow.
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/seguimiento-publico.tsx`: `grep -c "api.trackingView"` ≥ 1 ·
  `grep -c "LoadingState"` ≥ 1 · `grep -c "ErrorState"` ≥ 1 · `grep -c "useSession"` = 0 · `grep -c "<table"` = 0; y sobre
  `capausuario_nicho_juridico/app/seguimiento/[token]/page.tsx`: `grep -c "robots"` ≥ 1 · `grep -c "index: false"` ≥ 1 ·
  `grep -c "follow: false"` ≥ 1
- **C21** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test` y `pnpm --filter
  capausuario_nicho_juridico test` · Entonces las dos suites terminan en verde (incluidas `aislamiento.test.ts` y
  `middleware.test.ts`).
  · **Verifica:** los dos comandos, salida sin `failed`.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto`,
  `capabase_core/src/engine/**`), `capabase_core/src/api/**` (skill `reglas-proyecto` §Qué mira cada agente) y
  `capausuario_nicho_juridico/middleware.ts` (middleware de autenticación, contrato de riesgo). Nada lo baja.
- **Riesgo · datos:** escribe en la colección nueva `enlaces_seguimiento` y en `Job.audit`; borra los enlaces de una
  operación o empresa al borrarlas (irreversible, pero solo del dato que crea este bloque). Sin correos ni orquestador. Las
  pruebas usan `MemoryStore` y los almacenes de prueba de `aislamiento.test.ts`, nunca la base de un ambiente.
- **Riesgo · seguridad:** una ruta pública nueva que no escribe; el token solo existe en claro en la respuesta de crear y
  en el camino del enlace (el `Referrer-Policy` de RF-46 no lo pasa a terceros; el aviso de error lleva el patrón
  `seguimiento/:token`, `handler.ts:746`). La vista pública entrega solo lo de `TrackingView` (C3). Rol antes de buscar
  (RO-118); lo ajeno, 404.
- **Choque reportado:** el issue pide no dejar preguntas de producto; la skill `reglas-proyecto` §Mensajes prohíbe inventar
  textos. Gana la skill: los textos nuevos van como propuesta en P1, con el mismo trato que `01-spec-RF-72.md` §7 P1.
- **S1** · Crear y anular: editor o admin con la cuenta activa; ver la lista, todo rol (la sesión de soporte es lector).
  Fuente: RF-73 «una persona puede crear» y el modelo de permisos de hoy (`updateJob`, `capabase.ts:1266`); RO-118.
- **S2** · Se guarda solo el SHA-256 del token, como `auth/tokens.ts`; por eso el enlace se muestra una sola vez al crearlo
  y no se vuelve a mostrar (para compartirlo de nuevo se crea otro). Fuente: patrón RF-09 del núcleo; issue Notas
  («supuesto más simple»).
- **S3** · La vista pública identifica la operación por su código (`jobCode`, el identificador de RF-62) y la empresa por su
  nombre; no lleva el nombre de la operación, que suele traer el del comprador. Fuente: RF-73 (sin datos de contacto) ·
  RN-12 · issue Notas.
- **S4** · «Fechas» = la fecha de inicio de la operación y la fecha en que entró a cada etapa (`stageHistory`, RF-67); no
  los plazos de RF-72, cuyos nombres agregados a mano son texto libre. Fuente: RF-73 y RF-67; issue Notas.
- **S5** · Vencido, anulado, inexistente u operación borrada responden igual (410, un mensaje), como los enlaces de
  `auth/tokens.ts`: no se revela si un token existió. Una operación archivada o una empresa suspendida siguen mostrando el
  seguimiento mientras el enlace esté vigente. Fuente: `auth/tokens.ts:11`; supuesto más simple.
- **S6** · Este bloque crea los enlaces, así que también los borra al borrar la operación (RF-75 lo nombra) o la empresa
  (`deleteOrg` borra todo lo de la empresa, `capabase.ts:2326`). La spec de RF-75 (bloque 6, aún sin escribir) puede dar
  por hecho el borrado de enlaces.
- **S7** · Sin límite por IP para `GET seguimiento/:token`: un token de 32 bytes no se adivina y RF-47 fija los límites por
  IP sin incluir esta ruta. Fuente: RF-47 · RF-73.
- **S8** · «No lo indexan los buscadores» = `X-Robots-Tag: noindex, nofollow` en la API y `robots` noindex/nofollow en la
  página; sin `robots.txt` (un `Disallow` impediría a los buscadores leer el noindex). Fuente: RF-73; supuesto más simple.
- **S9** · Si el bloque 1 (RF-67) queda parcial, la vista sale con `etapa: null` (C4) y C2 se prueba en INT-1.

## 7. Preguntas abiertas
- P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Error público: «Este enlace de seguimiento venció o fue anulado.
  Pide uno nuevo a quien te lo envió.»; «El enlace no existe». Historia: «enlace de seguimiento creado» y «enlace de
  seguimiento anulado». Operación: título «Seguimiento por enlace» (nombre de RF-73), descripción «Un enlace de solo lectura
  con la etapa, las fechas y el próximo paso. No muestra documentos, montos, RUT ni datos de contacto. Vence a los 90
  días.», «Crear enlace» / «Creando…», aviso «Enlace creado», etiqueta «Enlace», «Copiar enlace», aviso «Enlace copiado»,
  ayuda «Copia el enlace ahora: no se vuelve a mostrar.», fila «Creado el {fecha} · Vence el {fecha}», «No hay enlaces
  vigentes.», «Anular», diálogo «¿Anular este enlace?» con «Quien lo tenga dejará de ver el seguimiento. No se puede
  deshacer.», «Cancelar» y «Anular enlace» / «Anulando…», aviso «Enlace anulado», error de carga «No pudimos cargar los
  enlaces». Página pública: «Seguimiento de la operación», «Operación {código}», «Etapa actual: {etapa}» («Sin dato» si
  falta), «Próximo paso: {etapa}», «Inicio: {fecha}», «{etapa} · desde el {fecha}», «Este enlace vence el {fecha}.»,
  «Cargando el seguimiento…», «No pudimos mostrar el seguimiento».
  · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-73 · P1; skill `reglas-proyecto` §Mensajes.
- P2 · ¿El enlace muestra también los plazos de RF-72 (nombre y fecha) además de las fechas de las etapas (S4)? Hoy no.
  · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-73 · P2; Spec §1.14 RF-73 («fechas» sin precisar).

## 8. Fuera de la Spec
- Enviar el enlace desde la app o registrar quién lo abrió: RF-73 no lo pide.
- Elegir para quién es el enlace (mutuaria, inmobiliaria o comprador) o ponerle una nota: RF-73 nombra los destinatarios,
  pero no un dato que los distinga; todos ven lo mismo.
