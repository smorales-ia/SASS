# Spec · tarea 18 · RF-27 · Preferencias de avisos por correo (tanda A, bloque 3)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3/8 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)

## 1. Objetivo
Cada persona con sesión (admin, editor o lector) puede ver y cambiar qué eventos recibe por correo con
`GET/PUT notifications/preferences`, y `avisos.emitir` deja de crear el correo de un evento que esa persona apagó. Los
avisos de seguridad y de cobro no se pueden apagar. Solo API y motor del núcleo, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-27** (fila del mapa: línea 97, sin ⚠): `GET/PUT notifications/preferences`; cada persona elige qué
  eventos recibe por correo; los de seguridad (verificar correo, recuperar contraseña, contraseña cambiada, invitación)
  y los de cobro no se pueden apagar.
- Spec §1.7 · **RF-25** (`avisos.emitir` crea un registro por destinatario y canal) · **RF-29** (cada evento del
  catálogo tiene destinatarios, canales y «si se puede apagar») · **RF-30** (tabla «Textos de avisos»: nombres de los
  eventos, `verificar_correo`, `invitacion`, `recuperar_contrasena`, `contrasena_cambiada`, `pago_recibido`,
  `pago_fallido`, `trabajo_listo`, `bienvenida_recordatorio`, `operador_pago_manual`…). Las tres son del mismo bloque 3.
- Spec §1.6 · **RF-18** (pago confirmado → aviso; rechazo → aviso) y **RF-23** (morosidad: avisos día 0, 3 y 7): de ahí
  sale qué es «de cobro» con certeza (`pago_recibido`, `pago_fallido`). Ver P1.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde como si no existiera) · **RN-09** (sin proveedor de correo
  los avisos quedan en la app).
- Spec §1.2 · **RF-03** (la matriz de aislamiento: un endpoint con sesión sin caso hace fallar la prueba; la tabla
  `RUTAS` de `capabase_core/src/api/rutas.ts` la crea el bloque 1, según `01-spec-RF-03.md` §3).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §3
  (`users` gana `preferenciasAvisos`), §10 («Preferencias») y §14 (rutas `GET/PUT notifications/preferences` con sesión
  de usuario); `capa_estructura_sass/04-prompts-v0.md` línea 77 (`PreferenciaAviso { evento, …, correo, bloqueado }`).
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/api/**` y `src/engine/**` son riesgo alto.
- Pedido: sin adjuntos. Respuestas: el issue trae la sección vacía.

## 3. Alcance
**SÍ**
- `GET notifications/preferences` con sesión de cualquier rol: responde `{ items }`, una entrada
  `{ evento, correo, bloqueado }` por cada evento del catálogo (RF-29) que tiene canal `correo` y destinatarios que son
  personas de una empresa (no operadores), en el orden del catálogo. `correo` = la persona lo recibe por correo;
  `bloqueado` = el evento no se puede apagar.
- `PUT notifications/preferences` con sesión de cualquier rol, cuerpo `{ correo: { <evento>: boolean } }`: guarda
  solo para la persona de la sesión los eventos nombrados; los no nombrados quedan como estaban. Responde 200 con el
  mismo cuerpo que el `GET` posterior.
- Lo que se guarda vive en el registro de la persona en `users`, campo `preferenciasAvisos` (`Record<string, boolean>`,
  diseño §3). Sin nada guardado, cada evento se recibe por correo (`correo: true`).
- Eventos que no se pueden apagar: los 4 de seguridad (`verificar_correo`, `recuperar_contrasena`,
  `contrasena_cambiada`, `invitacion`) y los de cobro (`pago_recibido`, `pago_fallido` y los que fije P1). Un `PUT` que
  intenta apagarlos no cambia nada y la respuesta los trae con `correo: true` y `bloqueado: true`.
- Un `PUT` con un evento que no está en la lista del `GET`, con un valor que no es booleano o sin el objeto `correo`
  se ignora en esa parte (no se guarda) y responde 200.
- El valor «se puede apagar» de cada evento queda en el catálogo de RF-29 (`capabase_core/src/avisos/catalogo.ts`),
  con los valores de esta RF.
- `avisos.emitir` (RF-25) no crea el registro de canal `correo` (ni llama a `Correo.enviar`) para una persona que
  apagó ese evento; el registro de canal `app` se crea igual. Para un evento que no se puede apagar, el correo sale
  aunque en `preferenciasAvisos` hubiera un `false` guardado.
- Sin sesión, las dos rutas responden 401 «Tu sesión terminó. Vuelve a entrar.».
- Las dos rutas entran en `RUTAS` con `sesion: true` y tienen su caso en la matriz de aislamiento
  (`capabase_core/test/aislamiento/casos-avisos.ts`): el `PUT` de la sesión de B no cambia las preferencias de nadie de
  A y el `GET` de B no trae nada de A (RF-03 · RN-01).

**NO**
- Crear el registro de avisos, la clave de idempotencia, los reintentos y las rutas `notifications`,
  `notifications/:id/read` y `notifications/read-all` (RF-25 · Spec §1.7, mismo bloque 3 de esta tanda: `01-spec-RF-25.md`
  §3 SÍ).
- El adaptador `Correo.enviar` (RF-26 · Spec §1.7, mismo bloque 3).
- El resto del catálogo: destinatarios, canales y textos de cada evento (RF-29 y RF-30 · Spec §1.7, mismo bloque 3).
  Esta RF solo fija el valor «se puede apagar».
- Apagar el canal `app` de un evento: RF-27 habla solo del correo.
- El ajuste de empresa `notifyByEmail` de `trabajo_listo` (`OrgSettings`): no cambia ni se mezcla con la preferencia
  de la persona aquí; cómo se combinan en `trabajo_listo` es del catálogo (RF-29 · RF-30).
- Rótulos y descripciones visibles de cada evento (`etiqueta`, `descripcion` de `04-prompts-v0.md`): ver §8.
- Pantalla «Avisos» de Configuración (Spec §1.9 RF-38, tanda C: el issue #18 pide «Solo backend»).
- Métodos del SDK `capabase_core/src/client.ts` y cambios a `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Preferencias de los operadores (`operador_pago_manual` y demás avisos a operadores): RF-27 habla de «cada persona»
  de la app.
- Dependencias nuevas; refactor de `capabase.ts` o del enrutador; cambiar `GET team` o `GET auth/me` mientras P3 no
  tenga respuesta.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/preferencias.ts` | crear | leer y guardar `preferenciasAvisos` de la persona; lista para el `GET`; «recibe por correo» para `emitir` |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) `emitir` consulta la preferencia antes de crear el registro de correo |
| `capabase_core/src/avisos/catalogo.ts` | modificar | (lo crea RF-29 en este bloque) valor «se puede apagar» de cada evento según RF-27 |
| `capabase_core/src/api/handler.ts` | modificar | `GET notifications/preferences` y `PUT notifications/preferences` en la zona con sesión |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03, bloque 1) dos entradas con `sesion: true` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo el cableado de las preferencias en `app.avisos`, sin lógica nueva |
| `capabase_core/src/types.ts` | modificar | `User.preferenciasAvisos?: Record<string, boolean>` |
| `capabase_core/test/avisos-preferencias.test.ts` | crear | pruebas de C1…C11 |
| `capabase_core/test/aislamiento/casos-avisos.ts` | crear | casos de la matriz para las dos rutas de esta RF (C12) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (datos inventados: «Empresa Prueba» con `admin1@prueba.test`, `admin2@prueba.test`,
`editor@prueba.test`, `lector@prueba.test`; «Otra Empresa» con `otro@prueba.test`; sesiones por `POST /api/auth/login`;
el correo es un doble de `Correo.enviar` de RF-26 que cuenta sus llamadas):

- **C1** · Dado `admin1@prueba.test` con sesión y sin `preferenciasAvisos` en su registro de `users` · Cuando llama
  `GET /api/notifications/preferences` · Entonces responde 200 con `items` donde `verificar_correo`,
  `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido` y `pago_fallido` vienen con
  `correo: true` y `bloqueado: true`; `trabajo_listo` y `bienvenida_recordatorio` con `correo: true` y
  `bloqueado: false`; y ninguna entrada tiene `evento: "operador_pago_manual"`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C1 · GET lista los eventos con lo que se puede apagar»
- **C2** · Dado el estado de C1 · Cuando admin1 llama `PUT /api/notifications/preferences` con
  `{ "correo": { "trabajo_listo": false } }` · Entonces responde 200 con `trabajo_listo` en `correo: false`, un
  `GET /api/notifications/preferences` posterior trae lo mismo y el registro de admin1 en `users` tiene
  `preferenciasAvisos.trabajo_listo === false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C2 · apagar un evento por correo»
- **C3** · Dado el estado de C2 · Cuando admin1 llama `PUT` con `{ "correo": { "bienvenida_recordatorio": false } }` y
  después con `{ "correo": { "trabajo_listo": true } }` · Entonces tras el primero `trabajo_listo` y
  `bienvenida_recordatorio` están en `correo: false`; tras el segundo `trabajo_listo` vuelve a `correo: true` y
  `bienvenida_recordatorio` sigue en `correo: false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C3 · un PUT solo cambia los eventos que nombra»
- **C4** · Dado admin1 sin preferencias guardadas · Cuando llama `PUT` con `{ "correo": { "verificar_correo": false,
  "recuperar_contrasena": false, "contrasena_cambiada": false, "invitacion": false, "pago_recibido": false,
  "pago_fallido": false } }` · Entonces responde 200, esos 6 eventos vienen con `correo: true` y `bloqueado: true`, y
  `preferenciasAvisos` de admin1 en `users` no tiene ninguno de ellos en `false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C4 · los de seguridad y cobro no se apagan»
- **C5** · Dado admin1 sin preferencias guardadas · Cuando llama `PUT` con
  `{ "correo": { "evento_inexistente": false, "trabajo_listo": "no" } }`, después con `{}` y después con
  `{ "correo": "nada" }` · Entonces las tres responden 200, el `items` de cada respuesta es igual (`toEqual`) al del
  `GET` de C1 y `preferenciasAvisos` de admin1 no tiene la clave `evento_inexistente` ni `trabajo_listo`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C5 · lo que no es un evento ni un booleano se ignora»
- **C6** · Dado admin1 con `trabajo_listo` apagado (C2) · Cuando admin2 y `otro@prueba.test` llaman
  `GET /api/notifications/preferences` · Entonces ambos reciben `trabajo_listo` con `correo: true` y sus registros de
  `users` no cambiaron
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C6 · la preferencia es de cada persona»
- **C7** · Dado un evento de prueba del catálogo (destinatarios «admins», canales `app` y `correo`, se puede apagar),
  admin1 con ese evento apagado y admin2 sin preferencias, y el doble de correo que responde bien · Cuando se llama
  `await app.avisos.emitir("<evento de prueba>", { orgId, periodo: "2026-12" })` · Entonces la colección `avisos` de la
  empresa tiene 3 registros: `app` de admin1, `app` de admin2 y `correo` de admin2; ninguno `correo` de admin1; el doble
  se llamó 1 vez
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C7 · emitir no crea el correo que la persona apagó»
- **C8** · Dado un evento de prueba igual al de C7 pero que no se puede apagar, y `preferenciasAvisos` de admin1 con ese
  evento en `false` escrito directo en el store · Cuando se llama `emitir` como en C7 · Entonces hay 4 registros (app y
  correo de admin1 y de admin2) y el doble se llamó 2 veces
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C8 · un evento que no se apaga sale igual por correo»
- **C9** · Dado `editor@prueba.test` y `lector@prueba.test` con sesión · Cuando cada uno llama `GET` y después `PUT` con
  `{ "correo": { "trabajo_listo": false } }` · Entonces las cuatro respuestas son 200 y cada uno termina con
  `trabajo_listo` en `correo: false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C9 · editor y lector eligen sus avisos»
- **C10** · Dado ninguna cookie de sesión ni cabecera `Authorization` · Cuando se llama
  `GET /api/notifications/preferences` y `PUT /api/notifications/preferences` con `{ "correo": { "trabajo_listo": false } }`
  · Entonces ambas responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.» en el cuerpo JSON (como las demás
  401 del handler) y ningún registro de `users` cambió
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C10 · sin sesión responde 401»
- **C11** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces trae
  `{ metodo: "GET", patron: "notifications/preferences", sesion: true }` y
  `{ metodo: "PUT", patron: "notifications/preferences", sesion: true }`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C11 · las rutas de preferencias están en RUTAS con sesión»
- **C12** · Dado las empresas A y B de la matriz de aislamiento y una persona de A con `trabajo_listo` apagado · Cuando la
  sesión de B corre los casos de `capabase_core/test/aislamiento/casos-avisos.ts` (`GET` y `PUT` de
  `notifications/preferences`, el `PUT` con `{ "correo": { "trabajo_listo": true, "bienvenida_recordatorio": false } }`)
  · Entonces la respuesta del `GET` de B no contiene los marcadores de A de la matriz, los registros de `users` de A son
  iguales (`toEqual`) a los de antes, y `rutasSinCaso` no devuelve ninguna de las dos rutas de esta RF
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › los casos de «notifications/preferences» con «FileStore» y
  con «PostgresStore» en su título (`pnpm --filter @capabase/core test -- aislamiento --reporter=verbose`)

Camino de error y Regla D: el camino de error es el 401 de C10 con su mensaje de hoy; un cuerpo inválido no da error
(C5, ver P2). No hay pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de `factory.config.json` y la skill
  `reglas-proyecto`: `api/**` y `engine/**` son alto). Ya es el máximo; nada lo baja.
- **Riesgo de datos:** escribe en la base solo el campo `preferenciasAvisos` del registro de la persona en `users`
  (reversible con otro `PUT`). Nada irreversible: no envía correos (el doble de `Correo.enviar` en las pruebas; en `dev`
  sin `CORREO_PROVEEDOR` el adaptador es `consola`, RF-26). Pruebas con carpeta temporal y PGlite, datos inventados
  (RO-86, RO-45).
- **Riesgo de seguridad:** un evento de seguridad apagado por error dejaría a una persona sin el enlace de recuperar o
  verificar; lo cubren C4 (el `PUT` no lo apaga) y C8 (`emitir` no obedece un `false` guardado). El `PUT` es una
  mutación con cookie: pasa por la comprobación de origen que el handler ya hace para toda ruta no `GET`.
- **Choque de alcance entre specs del bloque 3:** `01-spec-RF-25.md` §4 no lista `capabase_core/src/api/rutas.ts` ni
  un archivo `capabase_core/test/aislamiento/casos-*.ts` para sus tres rutas `notifications`; sin sus casos, C4 de
  RF-03 falla en este bloque. Esta spec crea `casos-avisos.ts` para sus dos rutas; los casos de RF-25 son de RF-25.
- **S1** · «De cobro» con certeza = `pago_recibido` y `pago_fallido`: son los avisos que §1.6 nombra al confirmar o
  rechazar un pago (RF-18) y en la morosidad (RF-23). Los dudosos están en P1 y, mientras no se respondan, se pueden
  apagar (un solo valor por evento en `catalogo.ts`, fácil de cambiar).
- **S2** · Sin nada guardado, la persona recibe por correo cada evento (`correo: true`): RF-27 dice que cada persona
  «elige qué eventos recibe», sin un valor de partida; el diseño §10 tampoco lo fija.
- **S3** · La lista del `GET` muestra a todo rol todos los eventos con canal `correo` dirigidos a personas de la empresa
  (también los que solo van a admins), en el orden del catálogo. Ver P4.
- **S4** · Forma del `GET`: `{ items: [{ evento, correo, bloqueado }] }`, como `{ items, unread }` de `GET notifications`
  (`01-spec-RF-25.md` S5) y `PreferenciaAviso` de `04-prompts-v0.md` línea 77 sin `etiqueta` ni `descripcion` (§8).
  Forma del `PUT`: `{ correo: { <evento>: boolean } }`, parcial (`04-prompts-v0.md` línea 179 pide «guardado
  inmediato» por interruptor).
- **S5** · `preferenciasAvisos` va en `users` (diseño §3): es colección global, no por empresa, así que no cae en la
  lista blanca de RF-03 (b). La persona solo puede tocar su propio registro (el `uid` de la sesión).
- **S6** · Con la cuenta suspendida (RF-13, bloque 5) las preferencias siguen editables: RF-13 deja disponibles
  «ajustes» y solo bloquea trabajos, mantenedores, plantillas y equipo. En una sesión de soporte (RF-17, bloque 7) el
  `PUT` sigue la regla de solo lectura que construya ese bloque.

## 7. Preguntas abiertas
- P1 · ¿Cuáles de `prueba_por_terminar`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `cuota_80` y
  `cuota_100` son «de cobro» y no se pueden apagar? RF-27 no da la lista de cobro como sí da la de seguridad · **Bloquea:**
  no (S1: se pueden apagar hasta que se responda; cambia un valor por evento) · **Se resuelve con:** Spec §1.7 RF-27 y la
  tabla de RF-30, §1.6 RF-18 y RF-23.
- P2 · ¿Un `PUT` con un evento desconocido o que no se puede apagar debe responder 400 con un mensaje, en vez de
  ignorarse (C4, C5)? La Spec no trae un mensaje para eso · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-27.
- P3 · `GET team` y `GET auth/me` devuelven el registro de `users` sin `passwordHash` (`publicUser` en
  `capabase_core/src/engine/capabase.ts` línea 233): con este cambio también llevarían `preferenciasAvisos`, y un
  compañero vería las preferencias de otro. ¿Se quita ese campo de `GET team`? · **Bloquea:** no · **Se resuelve con:**
  Spec §1.7 RF-27 («cada persona elige») y §1.3 RF-08 (`GET team`).
- P4 · ¿Un editor o lector debe ver en la lista los eventos que solo van a admins (`pago_fallido`, `cuota_80`…)? S3
  dice que sí · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-27 y la tabla de RF-30 (columna «A quién»).

## 8. Fuera de la Spec
- Rótulo y descripción visibles de cada evento en la lista de preferencias (`etiqueta`, `descripcion` de
  `capa_estructura_sass/04-prompts-v0.md` línea 77) y el texto «Siempre se envía: es de seguridad o de cobro» (línea
  178): la Spec no trae esos textos; son de la pantalla de la tanda C (Spec §1.9 RF-38).
- Un método tipado del SDK por endpoint y las rutas nuevas en `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño
  §14, no la Spec.
