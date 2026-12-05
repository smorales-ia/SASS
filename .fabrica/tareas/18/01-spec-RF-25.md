# Spec · tarea 18 · RF-25 · Avisos: registro, canal app y reintentos de correo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)

## 1. Objetivo
El núcleo gana el registro de avisos: `avisos.emitir(evento, datos)` deja un aviso por destinatario y canal (app y
correo) sin duplicar, cada persona con sesión lista y marca como leídos sus avisos de la app, y un correo que no salió
se reintenta con espera creciente hasta quedar `fallido`. Es la base que usan la verificación, la recuperación, las
invitaciones y la consola de esta tanda (solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-25** (fila del mapa: línea 95, sin ⚠).
- Spec §1.1 · **RN-01** (un dato de otra empresa responde 404 como si no existiera) · **RN-09** (sin proveedor de correo,
  los avisos quedan en la app y el sistema funciona igual).
- Spec §1.2 · **RF-01** («avisos» es colección por empresa: solo por `store.paraEmpresa(orgId)`) · **RF-02** (filtro de
  igualdad) · **RF-03 (b)** (ninguna colección por empresa se abre con `store.collection` fuera de
  `capabase_core/src/datos/`). Las construye el bloque 1 de esta tanda, que va antes.
- Vecinas del mismo bloque (se construyen juntas): **RF-26** adaptador `Correo.enviar` · **RF-27** preferencias ·
  **RF-29** catálogo (destinatarios, canales, si se apaga) · **RF-30** textos. Spec §1.5 **RF-16** (consola de avisos,
  bloque 7) y Spec §1.7 **RF-28** (tarea horaria, no está en este issue).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §3
  (campos de la colección `avisos`), §10 (avisos: «espera creciente»), §14 (rutas `notifications`).
- ADR-002 (núcleo y packs: el cambio va en `capabase_core`, no en un nicho) · ADR-034 (capa estructural propia).
- RO-26 (pnpm desde la raíz) · RO-86 (fixtures inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: textos en español sobrio; la prueba del núcleo va en `capabase_core/test/` (gana sobre la
  regla genérica de tests co-ubicados de la skill `spec-factory`; se reporta).

## 3. Alcance
**SÍ**
- `avisos.emitir(evento, datos)` crea un registro en la colección `avisos` por cada destinatario que el catálogo del
  evento da y por cada canal del evento (`app`, `correo`), con `orgId`, `uid`, `evento`, `canal`, `estado`, `intentos`,
  `asunto`, `cuerpo`, `clave` y `creado` (RF-25 · diseño §3).
- Clave de idempotencia evento + empresa + usuario + período: emitir de nuevo con la misma clave no crea registros ni
  vuelve a enviar el correo, también con dos llamadas simultáneas; otro período sí crea registros (RF-25).
- Primer envío del correo al emitir, por el adaptador de RF-26: si sale, `estado: "enviado"`; si falla, queda
  `pendiente` con `error` y `emitir` no lanza (RF-25 · RN-09).
- Reintentos de correo: una función del módulo, `avisos.reintentar(ahora)`, que la tarea horaria llamará, reenvía cada
  correo `pendiente` cuya espera venció, con esperas de 1, 2, 4, 8 y 16 h entre intentos; tras el 5.º reintento fallido
  queda `fallido` y no se vuelve a intentar (RF-25).
- Canal app por HTTP, con sesión de cualquier rol: `GET notifications` (avisos de la app de la persona y contador de no
  leídos), `POST notifications/:id/read` y `POST notifications/read-all` (RF-25).
- Aviso de otra empresa o de otra persona: 404 y nada cambia (RN-01 · RF-01).
- La colección `avisos` solo se abre por el acceso filtrado de `capabase_core/src/datos/` (RF-01 · RF-03 b).
- El motor expone el módulo como `app.avisos` (armado con su store, el adaptador de correo y el catálogo reales), para
  que el handler y las RF que emiten lo usen sin que `capabase.ts` crezca (issue #18, «Notas»).

**NO**
- El adaptador de correo (`consola`, `brevo`, `webhook`), su HTML y su log (RF-26 · Spec §1.7, mismo bloque 3 de esta
  tanda).
- Apagar un evento por correo y los eventos que no se apagan (RF-27 · Spec §1.7, mismo bloque); las rutas
  `GET/PUT notifications/preferences` tampoco son de esta RF.
- El contenido del catálogo (a quién va cada evento, sus canales) y los textos con sus variables (RF-29 y RF-30 · Spec
  §1.7, mismo bloque).
- Emitir los avisos reales de verificación, recuperación, invitación, contraseña cambiada, soporte o pago: lo hace la RF
  que dispara cada evento (RF-04, RF-06…RF-08, RF-17 · Spec §1.3 y §1.5, otros bloques de esta tanda).
- La tarea horaria `avisos` y el endpoint `POST plataforma/tareas` que la corre (RF-28 · Spec §1.7): el issue #18 no la
  lista en «Requisitos» y el plan `capa_estructura_sass/02-plan-construccion-tandas.md` §4 la pone en la tanda B, que
  aún no tiene número. Aquí solo la función `avisos.reintentar(ahora)`.
- Ver los avisos `fallido` y reintentarlos a mano desde la consola (`GET plataforma/notifications`,
  `POST plataforma/notifications/:id/retry`: RF-16 · Spec §1.5, bloque 7 de esta tanda).
- Pantallas: campana, contador y página de avisos (el issue #18 pide «Solo backend»; la interfaz es de la tanda C,
  Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` y cambios a `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Refactor de `capabase.ts` o del enrutador fuera de lo que esta RF agrega; dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/avisos.ts` | crear | el módulo: se arma con store, correo y catálogo; `emitir`, `reintentar`, listar y marcar leídos los avisos de la app; `avisos` solo por `paraEmpresa` |
| `capabase_core/src/engine/capabase.ts` | modificar | expone `app.avisos` (el módulo armado con lo real); sin lógica de avisos aquí |
| `capabase_core/src/api/handler.ts` | modificar | `GET notifications`, `POST notifications/:id/read`, `POST notifications/read-all` en la zona con sesión |
| `capabase_core/src/types.ts` | modificar | tipo `Aviso` (solo si no vive en `avisos.ts`) |
| `capabase_core/test/avisos-registro.test.ts` | crear | pruebas de C1..C14 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Datos inventados. En C1–C8, `avisos` = el módulo de `capabase_core/src/avisos/avisos.ts` armado en la
prueba con el store indicado, un doble de `Correo.enviar` (RF-26) que cuenta sus llamadas y un catálogo con un «evento
de prueba» de la forma que fija RF-29 (destinatarios: admins; canales: `app` y `correo`). En C9–C14 se usa el handler
(`createHandlers(app)`) con avisos sembrados directo en la colección `avisos` de un `MemoryStore`.

- **C1** · Dado un `FileStore` en una carpeta temporal con la empresa «Empresa Prueba» que tiene dos admins
  (`admin1@prueba.test`, `admin2@prueba.test`) y un editor, y el doble de correo que responde bien · Cuando se llama
  `await avisos.emitir("<evento de prueba>", { orgId, periodo: "2026-12" })` · Entonces la colección `avisos` tiene
  exactamente 4 registros: por cada admin, uno con `canal: "app"` y uno con `canal: "correo"`, todos con ese `orgId`,
  ese `evento`, una `clave` no vacía y `creado`; ninguno con el `uid` del editor; los 2 de correo con
  `estado: "enviado"` y el doble llamado 2 veces
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C1 · un registro por destinatario y canal»
- **C2** · Dado el estado final de C1 · Cuando se repite la misma llamada a `emitir` (mismo evento, empresa y
  `periodo: "2026-12"`) · Entonces la colección sigue con 4 registros y el doble de correo sigue en 2 llamadas
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C2 · la misma clave no duplica»
- **C3** · Dado una empresa con un admin y sin avisos, en un caso con `FileStore` y en otro con `PostgresStore` sobre
  PGlite · Cuando se llaman dos `emitir` iguales a la vez (`Promise.all`) · Entonces en cada store quedan 2 registros
  (app y correo), el doble de correo se llamó 1 vez y ninguna de las dos promesas rechaza
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C3 · dos emisiones simultáneas no duplican»
- **C4** · Dado el estado final de C1 · Cuando se emite el mismo evento con `periodo: "2027-01"` · Entonces la colección
  tiene 8 registros y el doble de correo suma 4 llamadas
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C4 · otro período crea avisos nuevos»
- **C5** · Dado una empresa con un admin y un doble de correo que lanza `Error("falla de prueba")` · Cuando se llama
  `await avisos.emitir(...)` · Entonces la promesa se cumple sin lanzar, el registro de app existe y el de correo queda
  con `estado: "pendiente"`, `intentos: 1` y `error` no vacío
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C5 · un correo que falla no rompe la emisión»
- **C6** · Dado el reloj fijo en t0 = `2026-12-01T10:00:00Z` (`vi.setSystemTime`), una emisión a un admin hecha en t0 y
  un doble de correo que siempre lanza · Cuando se llama `avisos.reintentar(ahora)` con `ahora` = t0+59 min, t0+1 h,
  t0+2 h 59 min, t0+3 h, t0+7 h, t0+15 h, t0+31 h y t0+100 h, en ese orden · Entonces el doble suma una llamada en
  t0+1 h, t0+3 h, t0+7 h, t0+15 h y t0+31 h y ninguna en las demás (6 llamadas contando la de la emisión); el registro
  de correo sigue `pendiente` hasta t0+15 h y desde t0+31 h queda `estado: "fallido"` con `intentos: 6`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C6 · reintentos a 1, 2, 4, 8 y 16 h y después fallido»
- **C7** · Dado el escenario de C6 con un doble que lanza solo en la primera llamada · Cuando se llama
  `avisos.reintentar(t0+1 h)` y después `avisos.reintentar(t0+5 h)` · Entonces tras la primera el registro de correo
  tiene `estado: "enviado"` y la segunda no llama al doble (2 llamadas en total)
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C7 · un reintento que sale deja el correo enviado»
- **C8** · Dado dos empresas A y B, cada una con un correo `pendiente` con su espera vencida, y en A además un correo
  `enviado`, un correo `fallido` y un aviso de app · Cuando se llama `avisos.reintentar(t0+1 h)` · Entonces el doble
  recibe exactamente 2 llamadas (los pendientes de A y de B) y los registros `enviado`, `fallido` y de app no cambian
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C8 · reintentar solo toca correos pendientes, de toda empresa»
- **C9** · Dado en la colección `avisos`, para `admin1@prueba.test`: 3 avisos de app (uno con `estado: "leido"`) con
  `creado` distintos y 1 de correo; 1 aviso de app de `admin2@prueba.test`; 1 aviso de app de una persona de otra
  empresa · Cuando admin1 con sesión llama `GET /api/notifications` · Entonces responde 200 con `items` = los 3 avisos
  de app de admin1, del más nuevo al más viejo por `creado`, y `unread: 2`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C9 · GET notifications lista lo propio con no leídos»
- **C10** · Dado el estado de C9 · Cuando admin1 llama `POST /api/notifications/<id de uno suyo no leído>/read` ·
  Entonces responde 200 y un `GET /api/notifications` posterior trae ese aviso con `estado: "leido"` y `unread: 1`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C10 · marcar un aviso como leído»
- **C11** · Dado el estado de C9 · Cuando admin1 llama `POST /api/notifications/<id>/read` con el id del aviso de
  admin2 y después con el id del aviso de la otra empresa · Entonces ambas responden 404 y los dos avisos conservan su
  `estado` en el store
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C11 · un aviso ajeno responde 404 y no cambia»
- **C12** · Dado el estado de C9 · Cuando admin1 llama `POST /api/notifications/read-all` · Entonces responde 200, un
  `GET /api/notifications` posterior da `unread: 0` y los avisos de admin2 y de la otra empresa conservan su `estado`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C12 · marcar todo como leído solo toca lo propio»
- **C13** · Dado ninguna cookie de sesión · Cuando se llama `GET /api/notifications`, `POST /api/notifications/<id>/read`
  y `POST /api/notifications/read-all` · Entonces las tres responden 401 con el mensaje «Tu sesión terminó. Vuelve a
  entrar.»
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C13 · sin sesión responde 401»
- **C14** · Dado una persona con rol `lector` y otra con rol `editor`, cada una con un aviso de app no leído · Cuando
  cada una llama `GET /api/notifications` y después `POST /api/notifications/read-all` · Entonces las cuatro llamadas
  responden 200 y un `GET /api/notifications` final de cada una da `unread: 0`
  · **Verifica:** `capabase_core/test/avisos-registro.test.ts` › «C14 · editor y lector usan sus avisos»
- **C15** · Dado el código del cambio · Cuando se corre, desde la raíz,
  `grep -rnE "collection(<[^>]*>)?\(\s*.avisos." capabase_core/src | grep -v "^capabase_core/src/datos/"` · Entonces la
  salida es vacía: la colección `avisos` no se abre con `store.collection` fuera de `datos/` (grep y no vitest porque es
  una regla de forma del código; la prueba de RF-03 b del bloque 1 la cubre también)
  · **Verifica:** ese comando, salida vacía (hoy, sin el cambio, el mismo patrón con `orgs` encuentra
  `capabase_core/src/engine/capabase.ts:123`, y con `avisos` no encuentra nada)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts` y `capabase_core/src/engine/capabase.ts`
  (`riesgo.reglas_proyecto` de `factory.config.json`: `api/**` y `engine/**` son alto; la skill `reglas-proyecto` dice
  lo mismo). `capabase_core/src/avisos/**` no está en esa lista; el nivel ya es el máximo y no lo sube nada más.
- **Riesgo de datos:** escribe en la base (colección `avisos`: inserciones y cambios de `estado`), reversible. Lo
  irreversible es un correo enviado: las pruebas usan solo el doble de `Correo.enviar`, nunca Brevo ni un webhook real;
  en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no envía nada.
- **Riesgo de privacidad:** `asunto` y `cuerpo` guardan nombres y, en los eventos de seguridad, un enlace con token (ver
  P1). La baja de una empresa hoy borra sus colecciones una por una (`capabase.ts`, `deleteOrg`) y no conoce `avisos`
  (ver P2).
- **S1** · La forma del registro sigue el diseño §3: `id, orgId, uid?, evento, canal (app·correo), estado
  (pendiente·enviado·fallido·leido), intentos, asunto, cuerpo, clave, creado, enviado?, error?`. Un aviso de app nace
  con un estado distinto de `leido`; «no leído» = canal `app` y `estado` ≠ `leido`.
- **S2** · El primer intento de correo ocurre al emitir y `await emitir(...)` se cumple cuando ese intento terminó: RF-25
  habla de «reintentos de correo fallido», que presupone un primer envío (diseño §10: «un envío fallido se reintenta en
  la tarea horaria»).
- **S3** · «1, 2, 4, 8 y 16 h» son las esperas entre un intento y el siguiente (diseño §10: «espera creciente»), no
  horas contadas desde la emisión: los reintentos vencen en t0+1, +3, +7, +15 y +31 h. `intentos` cuenta también el
  primer envío (6 al quedar `fallido`).
- **S4** · `periodo` lo pone quien emite, dentro de `datos` (RF-25 lo nombra en la clave sin decir quién lo calcula); un
  evento sin período natural pasa un valor propio de cada ocurrencia. Es decisión técnica de las RF que emiten.
- **S5** · Respuesta de `GET notifications`: `{ items, unread }` (claves en inglés, como `{ items, total }` de
  `GET audit`). `read` y `read-all` responden `{ ok: true }`, como las demás acciones de `handler.ts`.
- **S6** · Un aviso de app es de su destinatario: el de otra persona de la misma empresa responde 404 igual que uno de
  otra empresa (RF-25 «un registro por destinatario»; RN-01 por analogía).
- **S7** · Un destinatario sin cuenta (invitado, quien pide recuperar sin sesión) solo puede tener registro de correo;
  qué destinatarios tiene cada evento lo fija RF-29 en el mismo bloque.
- **S8** · `reintentar` es de plataforma y recorre todas las empresas: puede iterar `orgs` y usar `paraEmpresa` en cada
  una con el filtro de igualdad de RF-02, sin abrir `avisos` fuera de `datos/`.
- **S9** · El módulo se puede armar con un store, un correo y un catálogo dados (así lo arma la prueba); `app.avisos` es
  ese mismo módulo armado con lo real. Cómo recibe esas piezas lo decide el constructor junto con RF-26 y RF-29.

## 7. Preguntas abiertas
- P1 · ¿El cuerpo de un correo de seguridad (verificación, recuperación, invitación), que lleva el enlace con el token,
  se guarda en `avisos` para poder reintentarlo, aunque RF-09 diga que del token «se guarda solo su SHA-256»? Si la
  respuesta es no, esos eventos no se reintentan (se pide otro enlace) y se agrega un criterio · **Bloquea:** no (para
  RF-25; conviene resolverla antes del bloque 4, RF-06…RF-09) · **Se resuelve con:** Spec §1.3 RF-09 y §1.7 RF-25.
- P2 · ¿Dar de baja la empresa borra también sus `avisos`, y los avisos viejos se purgan con la retención de la
  empresa? La Spec §1.7 no dice cuánto se guardan · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-25 y la baja
  actual (`capabase_core/src/engine/capabase.ts`, `deleteOrg`).
- P3 · ¿`GET notifications` pagina o limita la cantidad? RF-25 no lo dice; esta spec lista todos, del más nuevo al más
  viejo · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-25 y la pantalla de la tanda C (Spec §1.9).

## 8. Fuera de la Spec
- Un método tipado del SDK por endpoint y las rutas nuevas en `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño
  §14, no la Spec; no entra en esta RF (la tanda C los necesitará).
- El formato del contador en pantalla («9+») y los textos de la campana: `capa_estructura_sass/04-prompts-v0.md`, de la
  interfaz (tanda C).
