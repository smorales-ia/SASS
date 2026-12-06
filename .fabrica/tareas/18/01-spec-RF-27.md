# Spec · tarea 18 · RF-27 · Preferencias de avisos por correo (tanda A, bloque 3)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3/8 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas (primera y segunda ronda)

## 1. Objetivo
Cada persona con sesión (admin, editor o lector) puede ver y cambiar qué eventos recibe por correo con
`GET/PUT notifications/preferences`, y `avisos.emitir` deja de crear el correo de un evento que esa persona apagó. Los
avisos de seguridad y de cobro no se pueden apagar, y nadie ve las preferencias de otro en `GET team`. Solo API y motor
del núcleo, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-27** (fila del mapa: línea 97, sin ⚠): `GET/PUT notifications/preferences`; cada persona elige qué
  eventos recibe por correo; los de seguridad (verificar correo, recuperar contraseña, contraseña cambiada, invitación)
  y los de cobro no se pueden apagar.
- Spec §1.7 · **RF-25** (`avisos.emitir` crea un registro por destinatario y canal) · **RF-29** (cada evento del
  catálogo tiene destinatarios, canales y «si se puede apagar») · **RF-30** (tabla «Textos de avisos»: los 17 eventos y
  su columna «A quién»). Las tres son del mismo bloque 3.
- Spec §1.6 · **RF-18** (pago confirmado → aviso; rechazo → aviso): `pago_recibido` y `pago_fallido` son de cobro.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde como si no existiera) · **RN-09** (sin proveedor de correo
  los avisos quedan en la app).
- Spec §1.2 · **RF-03** (matriz de aislamiento; `RUTAS` de `capabase_core/src/api/rutas.ts` y los archivos
  `capabase_core/test/aislamiento/casos-*.ts` con `casos`, `sembrar` y `fotoA`, que la matriz junta todos: los crea el
  bloque 1, según `01-spec-RF-03.md` §3).
- Spec §1.3 · **RF-08** (`GET team`): en el bloque 4 cambia a `{ miembros, invitaciones }` y también omite
  `preferenciasAvisos` (`01-spec-RF-08.md` §3 SÍ); esta RF lo omite desde el bloque 3, donde nace el campo.
- Specs hermanas leídas: `01-spec-RF-25.md` §3 NO deja a esta RF las rutas de preferencias, apagar un evento y su archivo
  de casos (lo llama `casos-avisos.ts`; aquí es `casos-preferencias.ts`, ver §6); `01-spec-RF-29.md` §3 NO deja a esta RF
  rechazar el apagado y saltar el correo apagado, y su C4 fija los mismos valores `apagable` que §3 de aquí;
  `01-spec-RF-13.md` C4 y `01-spec-RF-17.md` §3 SÍ usan el `PUT` de esta RF (S6).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §3
  (`users` gana `preferenciasAvisos`), §10 («Preferencias») y §14 (rutas `GET/PUT notifications/preferences` con sesión
  de usuario); `capa_estructura_sass/04-prompts-v0.md` línea 77 (`PreferenciaAviso { evento, …, correo, bloqueado }`).
- Código medido (FA-48, esta vuelta): `capabase_core/src/avisos/` y `capabase_core/src/api/rutas.ts` no existen aún (los
  crean RF-25/RF-29 en este bloque y RF-03 en el bloque 1); `publicUser` de `capabase_core/src/engine/capabase.ts`
  (línea 233) quita solo `passwordHash` y lo usan `team` (línea 318), `session`, login, registro y la exportación (línea
  1326); `PublicUser` = `Omit<User, "passwordHash">` (`capabase_core/src/types.ts` línea 480); el 401 sin sesión del
  handler es «Tu sesión terminó. Vuelve a entrar.» (`capabase_core/src/api/handler.ts` línea 83); hoy ningún `.ts` de
  `capabase_core/src/` contiene `apagable`. Nada de esta RF está hecho.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/api/**` y `src/engine/**` son riesgo alto.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - RF-27 · P1, segunda ronda (`issue.md:42`): regla única en `catalogo.ts`. `apagable: true` solo en `bienvenida`,
    `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`; `apagable: false` en
    `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`, `pago_fallido`,
    `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y `operador_pago_manual`.
    `operador_pago_manual` no entra en `GET notifications/preferences` y su `false` solo deja constancia de que siempre
    sale. Completa INT-1 · P9 → C1, C4, C5, C7, C8, C14, C15. Reemplaza el S1 y la P1 de la versión anterior.
  - INT-1 · P9 (`issue.md:30`): no se pueden apagar los cuatro de seguridad ni los de cobro; sí `prueba_por_terminar`,
    `cuota_80`, `cuota_100` y `trabajo_listo` → C1, C4, C7, C8.
  - RF-27 · P3 (`issue.md:33`): `GET team` no devuelve `preferenciasAvisos` de nadie; cada persona ve las suyas en su
    propio endpoint → C13.
  - INT-1 · P1 (`issue.md:22`): toda ruta con sesión de empresa necesita su caso en la matriz → C12.
  - INT-1 · P2 (`issue.md:23`): RF-25 lleva `casos-notificaciones.ts` en su §4; esta RF lleva el suyo para sus dos rutas.
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan `operador: true`; las de esta RF no → C11.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4, C15.
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): RF-27 · P2 → un `PUT` inválido se ignora y responde 200
    (C5); RF-27 · P4 → S3 (todo rol ve todos los eventos de la lista, C9); S2, S4…S7 de esta spec.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `GET notifications/preferences` con sesión de cualquier rol: responde 200 con `{ items }`, una entrada
  `{ evento, correo, bloqueado }` por cada evento de `catalogoAvisos` (RF-29) que tiene `"correo"` en `canales` y
  `destinatarios` distinto de `"operadores"`, en el orden del catálogo (16 eventos; `operador_pago_manual` no entra).
  `correo` = la persona lo recibe por correo; `bloqueado` = `!apagable`.
- `PUT notifications/preferences` con sesión de cualquier rol, cuerpo `{ correo: { <evento>: boolean } }`: guarda
  solo para la persona de la sesión los eventos nombrados; los no nombrados quedan como estaban. Responde 200 con el
  mismo cuerpo que el `GET` posterior.
- Lo que se guarda vive en el registro de la persona en `users`, campo `preferenciasAvisos` (`Record<string, boolean>`,
  diseño §3). Sin nada guardado, cada evento se recibe por correo (`correo: true`).
- El valor `apagable` de cada evento en `capabase_core/src/avisos/catalogo.ts` es la regla única (respuesta RF-27 · P1):
  `true` en `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`;
  `false` en `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`,
  `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y
  `operador_pago_manual`. Las rutas y `emitir` leen ese valor; ni `capabase.ts` ni `handler.ts` lo leen o repiten.
- Un `PUT` que intenta apagar un evento con `apagable: false` no cambia nada y la respuesta lo trae con `correo: true` y
  `bloqueado: true`.
- Un `PUT` con un evento que no está en la lista del `GET` (incluido `operador_pago_manual`), con un valor que no es
  booleano o sin el objeto `correo` se ignora en esa parte (no se guarda) y responde 200 (supuesto aceptado de
  RF-27 · P2).
- `avisos.emitir` (RF-25) no crea el registro de canal `correo` (ni llama a `Correo.enviar`) para una persona que
  apagó ese evento; el registro de canal `app` se crea igual. Para un evento con `apagable: false`, el correo sale
  aunque en `preferenciasAvisos` hubiera un `false` guardado.
- `GET team` no trae la clave `preferenciasAvisos` de ninguna persona, tampoco la de quien llama (respuesta RF-27 · P3).
- Sin sesión, las dos rutas responden 401 «Tu sesión terminó. Vuelve a entrar.».
- Las dos rutas entran en `RUTAS` con `sesion: true` (sin `operador`) y tienen su caso en la matriz de aislamiento
  (`capabase_core/test/aislamiento/casos-preferencias.ts`): el `PUT` de la sesión de B no cambia las preferencias de
  nadie de A y el `GET` de B no trae nada de A (RF-03 · RN-01; respuesta INT-1 · P1).

**NO**
- Crear el registro de avisos, la clave de idempotencia, los reintentos, las rutas `notifications`,
  `notifications/:id/read` y `notifications/read-all` y sus casos de matriz en `casos-notificaciones.ts` (→ #18 RF-25 ·
  Spec §1.7, mismo bloque 3; respuesta INT-1 · P2).
- El adaptador `Correo.enviar` y `htmlCorreo` (→ #18 RF-26 · Spec §1.7, mismo bloque 3).
- Crear el catálogo y el resto de sus datos: destinatarios, canales y textos de cada evento (→ #18 RF-29 y RF-30 ·
  Spec §1.7, mismo bloque 3). Esta RF solo comprueba el valor `apagable` y lo hace cumplir.
- Apagar el canal `app` de un evento: RF-27 habla solo del correo.
- El ajuste de empresa `notifyByEmail` de `trabajo_listo` (`OrgSettings`): no cambia ni se mezcla con la preferencia
  de la persona aquí.
- La forma nueva `{ miembros, invitaciones }` de `GET team` (→ #18 RF-08 · Spec §1.3, bloque 4): aquí solo se omite el
  campo, con la forma de hoy.
- Quitar `preferenciasAvisos` de las demás respuestas que arman `publicUser` (`GET auth/me`, login, registro,
  `GET org/export`): la respuesta RF-27 · P3 nombra solo `GET team`; esta RF ni lo exige ni lo prohíbe (S7).
- Rótulos y descripciones visibles de cada evento (`etiqueta`, `descripcion` de `04-prompts-v0.md`): ver §8.
- Pantalla «Avisos» de Configuración (Spec §1.9 RF-38, tanda C sin número: el issue #18 pide «Solo backend»).
- Métodos del SDK `capabase_core/src/client.ts` y cambios a `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Preferencias de los operadores (`operador_pago_manual`, `alta_operador`): RF-27 habla de «cada persona» de la app y
  la respuesta RF-27 · P1 deja `operador_pago_manual` fuera del `GET`.
- La regla de solo lectura de la cuenta suspendida (→ #18 RF-13 · Spec §1.4, bloque 5) y de la sesión de soporte
  (→ #18 RF-17 · Spec §1.5, bloque 7) sobre el `PUT`.
- Dependencias nuevas; refactor de `capabase.ts` o del enrutador; lógica propia en `capabase.ts` (respuesta INT-1 · P8).
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`) o las pruebas existentes de
  `capabase_core/test/` (`api`, `core`, `privacidad`, `plantillas`, `postgres-store`, `s3-storage`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/preferencias.ts` | crear | leer y guardar `preferenciasAvisos` de la persona; lista para el `GET`; «recibe por correo» para `emitir`, con `apagable` del catálogo |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) `emitir` consulta la preferencia antes de crear el registro de correo |
| `capabase_core/src/avisos/catalogo.ts` | modificar | (lo crea RF-29 en este bloque) solo si hace falta: valor `apagable` de cada evento según §3 |
| `capabase_core/src/api/handler.ts` | modificar | `GET notifications/preferences` y `PUT notifications/preferences` en la zona con sesión, delegando en el módulo |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03, bloque 1) dos entradas con `sesion: true` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado de las preferencias en `app.avisos`; `publicUser` omite `preferenciasAvisos` (o `team` lo omite), sin crecer con lógica propia |
| `capabase_core/src/types.ts` | modificar | `User.preferenciasAvisos?: Record<string, boolean>`; `PublicUser` sin ese campo si `publicUser` lo omite |
| `capabase_core/test/avisos-preferencias.test.ts` | crear | pruebas de C1…C11, C13 y C14 |
| `capabase_core/test/aislamiento/casos-preferencias.ts` | crear | casos, `sembrar` y `fotoA` de la matriz para las dos rutas de esta RF (C12) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos inventados. En `capabase_core/test/avisos-preferencias.test.ts`: un `Capabase` con `MemoryStore`
y `createHandlers`; «Empresa Prueba» (A) creada con `POST /api/auth/register` por `admin1@prueba.test`;
`admin2@prueba.test` (admin), `editor@prueba.test` (editor) y `lector@prueba.test` (lector) insertados directo en
`users` de esa empresa con `hashPassword("secreta123")`; «Otra Empresa» creada con `POST /api/auth/register` por
`otro@prueba.test`; cada sesión por `POST /api/auth/login`. «Catálogo» = `catalogoAvisos` de
`capabase_core/src/avisos/catalogo.ts`. En C7 y C8, `avisos` = el módulo de `capabase_core/src/avisos/avisos.ts`
armado en la prueba con un `MemoryStore`, el catálogo real, `producto: "Producto Prueba"` y un doble de `Correo.enviar`
(RF-26) que responde bien y guarda sus llamadas; la empresa A tiene `admin1@prueba.test` y `admin2@prueba.test`
(admins) en `users`.

- **C1** · Dado `admin1@prueba.test` con sesión y sin `preferenciasAvisos` en su registro de `users` · Cuando llama
  `GET /api/notifications/preferences` · Entonces responde 200; `items.map(i => i.evento)` es igual (`toEqual`) a
  `Object.keys(catalogoAvisos)` filtrado por `"correo"` en `canales` y `destinatarios !== "operadores"`, y ese conjunto
  son exactamente estos 16: `bienvenida`, `verificar_correo`, `invitacion`, `recuperar_contrasena`,
  `contrasena_cambiada`, `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `pago_recibido`,
  `pago_fallido`, `cuenta_suspendida`, `cuenta_reactivada`, `cuota_80`, `cuota_100`, `trabajo_listo`,
  `soporte_ingreso`; todas las entradas traen `correo: true`; traen `bloqueado: true` `verificar_correo`,
  `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`, `pago_fallido`, `prueba_terminada`,
  `cuenta_suspendida`, `cuenta_reactivada` y `soporte_ingreso` (10), y `bloqueado: false` `bienvenida`,
  `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo` (6); en cada entrada
  `bloqueado === !catalogoAvisos[evento].apagable`; ninguna tiene `evento: "operador_pago_manual"`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda) e INT-1 · P9
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C1 · GET lista los eventos con lo que se puede apagar»
- **C2** · Dado el estado de C1 · Cuando admin1 llama `PUT /api/notifications/preferences` con
  `{ "correo": { "trabajo_listo": false } }` · Entonces responde 200 con `trabajo_listo` en `correo: false`, un
  `GET /api/notifications/preferences` posterior trae el mismo `items` y el registro de admin1 en `users` tiene
  `preferenciasAvisos.trabajo_listo === false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C2 · apagar un evento por correo»
- **C3** · Dado el estado de C2 · Cuando admin1 llama `PUT` con `{ "correo": { "cuota_80": false } }` y después con
  `{ "correo": { "trabajo_listo": true } }` · Entonces tras el primero `trabajo_listo` y `cuota_80` están en
  `correo: false`; tras el segundo `trabajo_listo` vuelve a `correo: true` y `cuota_80` sigue en `correo: false`
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C3 · un PUT solo cambia los eventos que nombra»
- **C4** · Dado admin1 sin preferencias guardadas · Cuando llama `PUT` con `{ "correo": { "verificar_correo": false,
  "recuperar_contrasena": false, "contrasena_cambiada": false, "invitacion": false, "pago_recibido": false,
  "pago_fallido": false, "prueba_terminada": false, "cuenta_suspendida": false, "cuenta_reactivada": false,
  "soporte_ingreso": false } }` · Entonces responde 200, esos 10 eventos vienen con `correo: true` y `bloqueado: true`,
  y `preferenciasAvisos` de admin1 en `users` no tiene ninguno de ellos en `false`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda: `pago_recibido` es de cobro y no se apaga) e INT-1 · P9
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C4 · los de seguridad y cobro no se apagan»
- **C5** · Dado admin1 sin preferencias guardadas · Cuando llama `PUT` con
  `{ "correo": { "evento_inexistente": false, "trabajo_listo": "no", "operador_pago_manual": false } }`, después con
  `{}` y después con `{ "correo": "nada" }` · Entonces las tres responden 200, el `items` de cada respuesta es igual
  (`toEqual`) al del `GET` de C1 y `preferenciasAvisos` de admin1 no tiene la clave `evento_inexistente`, ni
  `trabajo_listo`, ni `operador_pago_manual`
  · **Respuesta:** issue.md §Respuestas, supuesto aceptado de RF-27 · P2; RF-27 · P1 (segunda ronda: `operador_pago_manual`
  no entra en las preferencias)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C5 · lo que no es un evento de la lista ni un booleano se ignora»
- **C6** · Dado admin1 con `trabajo_listo` apagado (C2) · Cuando `admin2@prueba.test` y `otro@prueba.test` llaman
  `GET /api/notifications/preferences` · Entonces ambos reciben `trabajo_listo` con `correo: true` y sus registros de
  `users` no cambiaron (`toEqual` con los de antes)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C6 · la preferencia es de cada persona»
- **C7** · Dado `avisos` sin registros, admin1 con `preferenciasAvisos: { cuota_80: false }` en `users` y admin2 sin
  preferencias · Cuando se llama `await avisos.emitir("cuota_80", { orgId: <A>, periodo: "2026-12", empresa: "Empresa
  Prueba", usados: "24", limite: "30", plan: "Inicial", porcentaje: "80", enlace: "https://app.prueba.test/cuenta" })` ·
  Entonces la colección `avisos` tiene exactamente 3 registros: `canal: "app"` de admin1, `canal: "app"` de admin2 y
  `canal: "correo"` de admin2; ninguno `canal: "correo"` con el `uid` de admin1; el doble de correo se llamó 1 vez, con
  `para: "admin2@prueba.test"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P9 y RF-27 · P1 (segunda ronda: `cuota_80` se puede apagar)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C7 · emitir no crea el correo que la persona apagó»
- **C8** · Dado `avisos` sin registros y `preferenciasAvisos: { pago_fallido: false }` de admin1 escrito directo en
  `users` · Cuando se llama `await avisos.emitir("pago_fallido", { orgId: <A>, periodo: "2026-12", empresa: "Empresa
  Prueba", plan: "Inicial", motivo: "tarjeta rechazada", fecha: "10-12-2026", enlace: "https://app.prueba.test/cuenta" })`
  · Entonces la colección `avisos` tiene exactamente 4 registros (`app` y `correo` de admin1 y de admin2) y el doble de
  correo se llamó 2 veces, una con `para: "admin1@prueba.test"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P9 y RF-27 · P1 (segunda ronda: `pago_fallido` no se puede apagar)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C8 · un evento que no se apaga sale igual por correo»
- **C9** · Dado `editor@prueba.test` y `lector@prueba.test` con sesión · Cuando cada uno llama `GET` y después `PUT` con
  `{ "correo": { "trabajo_listo": false } }` · Entonces las cuatro respuestas son 200, cada `GET` trae los mismos 16
  eventos de C1 y cada uno termina con `trabajo_listo` en `correo: false`
  · **Respuesta:** issue.md §Respuestas, supuesto S3 aceptado de RF-27 · P4
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C9 · editor y lector eligen sus avisos»
- **C10** · Dado ninguna cookie de sesión ni cabecera `Authorization` · Cuando se llama
  `GET /api/notifications/preferences` y `PUT /api/notifications/preferences` con `{ "correo": { "trabajo_listo": false } }`
  · Entonces ambas responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.» en el cuerpo JSON (como las demás
  401 del handler) y ningún registro de `users` cambió
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C10 · sin sesión responde 401»
- **C11** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces trae
  `{ metodo: "GET", patron: "notifications/preferences", sesion: true }` y
  `{ metodo: "PUT", patron: "notifications/preferences", sesion: true }`, ninguna de las dos con `operador: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C11 · las rutas de preferencias están en RUTAS con sesión»
- **C12** · Dado las empresas A y B de la matriz de aislamiento y una persona de A con `trabajo_listo` apagado (sembrada
  por `sembrar` de `capabase_core/test/aislamiento/casos-preferencias.ts`) · Cuando la sesión de B corre los casos de
  ese archivo (`GET` y `PUT` de `notifications/preferences`, el `PUT` con
  `{ "correo": { "trabajo_listo": true, "cuota_80": false } }`) · Entonces la respuesta del `GET` de B no contiene los
  marcadores de A de la matriz, los registros de `users` de A son iguales (`toEqual`, vía `fotoA`) a los de antes, y
  `rutasSinCaso` no devuelve ninguna de las dos rutas de esta RF
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › los casos de «notifications/preferences» con «FileStore» y
  con «PostgresStore» en su título (`pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`, código 0)
- **C13** · Dado admin1 con `trabajo_listo` apagado (C2) y `editor@prueba.test` con `cuota_80` apagado, ambos con
  sesión · Cuando cada uno llama `GET /api/team` · Entonces las dos responden 200 y `JSON.stringify` del cuerpo de cada
  una no contiene el texto `preferenciasAvisos` (vale igual para la lista de hoy y para `{ miembros, invitaciones }` de
  RF-08)
  · **Respuesta:** issue.md §Respuestas RF-27 · P3
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C13 · GET team no muestra las preferencias de nadie»
- **C14** · Dado el catálogo · Cuando la prueba lee `apagable` de sus 17 eventos · Entonces es `true` en exactamente
  `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`, y `false`
  en los otros 11: `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`,
  `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y
  `operador_pago_manual`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda)
  · **Verifica:** `capabase_core/test/avisos-preferencias.test.ts` › «C14 · apagable de cada evento según la regla única»
- **C15** · Dado la rama del bloque 3 construida · Cuando se corre `grep -rlE "apagable" capabase_core/src --include=*.ts`
  · Entonces cada ruta que imprime empieza con `capabase_core/src/avisos/` (ni `capabase_core/src/engine/capabase.ts` ni
  `capabase_core/src/api/handler.ts` aparecen): la regla vive en el catálogo y en lo que lo lee dentro de `avisos/`
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (segunda ronda: «regla única en `catalogo.ts`») e INT-1 · P8
  · **Verifica:** el comando de «Cuando», sin vitest porque mide dónde vive el código y no un comportamiento; salida
  esperada: una o más rutas, todas bajo `capabase_core/src/avisos/` (hoy, sin construir, no imprime nada)

Camino de error y Regla D: el camino de error es el 401 de C10 con su mensaje de hoy; un cuerpo inválido no da error
(C5, supuesto aceptado de P2). No hay pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de `factory.config.json` y la skill
  `reglas-proyecto`: `api/**` y `engine/**` son alto). Ya es el máximo; nada lo baja. Nunca auto-merge.
- **Riesgo de datos:** escribe en la base solo el campo `preferenciasAvisos` del registro de la persona en `users`
  (reversible con otro `PUT`). Las personas que ya existen al desplegar no tienen el campo: reciben todo por correo (S2).
  Nada irreversible: no envía correos (el doble de `Correo.enviar` en las pruebas; en `dev` sin `CORREO_PROVEEDOR` el
  adaptador es `consola`, RF-26). Pruebas con `MemoryStore`, carpeta temporal y PGlite, datos inventados (RO-86, RO-45).
  Sin escrituras al orquestador.
- **Riesgo de seguridad:** un evento de seguridad apagado por error dejaría a una persona sin el enlace de recuperar o
  verificar; lo cubren C4 (el `PUT` no lo apaga) y C8 (`emitir` no obedece un `false` guardado). Las preferencias de
  una persona no salen en `GET team` (C13). El `PUT` es una mutación con cookie: pasa por la comprobación de origen que
  el handler ya hace para toda ruta no `GET`.
- **Coordinación en el bloque:** `01-spec-RF-29.md` crea `catalogo.ts` y su C4 fija los mismos valores `apagable` que
  C14 de aquí (respuesta RF-27 · P1); `01-spec-INT-1.md` C7 (`bloqueado === !apagable`) une ambas. `01-spec-RF-25.md`
  §3 NO llama `casos-avisos.ts` al archivo de casos de esta RF; aquí es
  `capabase_core/test/aislamiento/casos-preferencias.ts`: la matriz de RF-03 junta todo `casos-*.ts`, así que el nombre
  no cambia lo que se prueba.
- **C15 y los comentarios:** si alguien nombra `apagable` en un comentario de `capabase.ts` o `handler.ts`, C15 falla;
  basta con no nombrarlo ahí (el cableado de INT-1 · P8 no lo necesita).
- **S1** · Ya no es supuesto: `pago_recibido` no se apaga y `operador_pago_manual` queda fuera del `GET` por la respuesta
  RF-27 · P1 de la segunda ronda (`issue.md:42`). El número se conserva para no mover las citas de otras specs.
- **S2** · Sin nada guardado, la persona recibe por correo cada evento (`correo: true`): RF-27 dice que cada persona
  «elige qué eventos recibe», sin un valor de partida; el diseño §10 tampoco lo fija (supuesto aceptado, `issue.md:35`).
- **S3** · La lista del `GET` muestra a todo rol los 16 eventos (también los que solo van a admins), en el orden del
  catálogo (supuesto aceptado de RF-27 · P4, `issue.md:35`).
- **S4** · Forma del `GET`: `{ items: [{ evento, correo, bloqueado }] }`, como `{ items, unread }` de `GET notifications`
  (`01-spec-RF-25.md`) y `PreferenciaAviso` de `04-prompts-v0.md` línea 77 sin `etiqueta` ni `descripcion` (§8).
  Forma del `PUT`: `{ correo: { <evento>: boolean } }`, parcial (`04-prompts-v0.md` línea 179 pide «guardado
  inmediato» por interruptor). Supuesto aceptado (`issue.md:35`).
- **S5** · `preferenciasAvisos` va en `users` (diseño §3): es colección global, no por empresa, así que no cae en la
  lista blanca de RF-03 (b). La persona solo puede tocar su propio registro (el `uid` de la sesión).
- **S6** · Con la cuenta suspendida (RF-13, bloque 5) las preferencias siguen editables: RF-13 deja disponibles
  «ajustes» (`01-spec-RF-13.md` C4 lo mide). En una sesión de soporte (RF-17, bloque 7) el `PUT` responde como lo fije
  ese bloque (`01-spec-RF-17.md` §3 SÍ: 403 «Tu rol no permite esta acción»).
- **S7** · Si el constructor omite el campo en `publicUser`, también deja de salir en `GET auth/me`, login, registro y la
  exportación: es coherente con «cada persona ve las suyas en su propio endpoint» (respuesta RF-27 · P3), y ningún
  criterio de esta RF lo pide ahí.

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior (`pago_recibido`) la respondió `issue.md:42` (RF-27 · P1, segunda ronda) y está
  aplicada en C1, C4, C5, C14 y C15.

## 8. Fuera de la Spec
- Rótulo y descripción visibles de cada evento en la lista de preferencias (`etiqueta`, `descripcion` de
  `capa_estructura_sass/04-prompts-v0.md` línea 77) y el texto «Siempre se envía: es de seguridad o de cobro» (línea
  178): la Spec no trae esos textos; son de la pantalla de la tanda C (Spec §1.9 RF-38).
- Un método tipado del SDK por endpoint y las rutas nuevas en `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño
  §14, no la Spec.
- Las columnas «Canales» y «Se apaga» en la tabla «Textos de avisos» de Spec §1.7: hoy la regla vive en las respuestas
  del issue (INT-1 · P9 y RF-27 · P1), no en la Spec.
