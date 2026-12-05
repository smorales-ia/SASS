# Spec · tarea 18 · RF-17 Entrar como soporte (bloque 7 · consola y soporte)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-17`,
  reescrita con `· respuestas: issue.md`, primera y segunda ronda) · **Tanda:** bloque 7/8 «consola y soporte» (RF-15,
  RF-16, RF-17)

## 1. Objetivo
Un operador de la plataforma, con su sesión de operador, puede entrar a la cuenta de una empresa como soporte: con un
motivo obligatorio se le abre una sesión de la app de 30 minutos, que no se renueva, de solo lectura (rol efectivo
lector) y marcada como soporte. El ingreso queda en la bitácora de plataforma y en la de la empresa, se avisa a sus
admins, y `GET account` entrega la franja que la app mostrará. Solo núcleo (motor, API y pruebas).

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-17** (mapa: línea 77, 1 línea). Sin ⚠ en el mapa.
- Spec §1.1 · **RN-04** (toda acción de un operador sobre una empresa exige motivo y queda en la bitácora de plataforma
  y en la de esa empresa) · **RN-01** (un dato de otra empresa responde 404) · **RN-06** (textos fijos sobrios) ·
  **RN-09** (sin proveedor de correo, el sistema funciona igual).
- Spec §1.5 · RF-14 (operadores separados de los usuarios, su cookie y sesión de 8 h, IP permitidas: bloque 6).
  `01-spec-RF-14.md` §3 SÍ: una sola función de `plataforma/operadores.ts` resuelve la sesión de operador y «RF-15…RF-17 la
  reutilizan»; el filtro de `CAPABASE_OPERADOR_IPS` va «antes de mirar la ruta»; el ayudante de prueba
  `capabase_core/test/ayudantes/operador.ts` (`entrarComoOperador`) deja la cookie de un operador «para las pruebas de este
  bloque, del 7 y de INT-1»; su §3 NO deja aquí «entrar como soporte».
- Spec §1.5 · RF-16 (acciones de la consola con `motivo`): `01-spec-RF-16.md` §3 SÍ y §4 crean
  `capabase_core/src/plataforma/bitacora.ts`, «única puerta a `bitacora_plataforma` (anotar, listar) y anotación en la
  bitácora de la empresa», que «RF-17 también usa»; su §3 NO deja `impersonate` y la sesión de soporte a esta RF.
- Spec §1.3 · RF-04 (registro en `sesiones`, token con `sid`, 401 «Tu sesión terminó. Vuelve a entrar.»):
  `01-spec-RF-04.md` §3 NO deja aquí «la sesión de soporte de 30 minutos» (`01-spec-RF-17.md` §4 amplía
  `auth/sesiones.ts`) y su C18 fija que `sesiones` se abre solo en `capabase_core/src/auth/sesiones.ts`.
- Spec §1.4 · RF-11 (`GET account` entrega `franjas`, lista de `{ tipo, texto, accion? }`): `01-spec-RF-11.md` §3 NO deja
  la franja `soporte` a esta RF, en `plataforma/cuenta.ts`. RF-13: `01-spec-RF-13.md` §3 NO dice que la sesión de soporte
  de solo lectura «es otra regla (rol efectivo lector)», de esta RF.
- Spec §1.7 · tabla «Textos de avisos (RF-30)», fila `soporte_ingreso` (Spec línea 120: a admins; asunto y cuerpo; sin
  `{enlace}`) · RF-25 (`avisos.emitir`; `01-spec-RF-25.md` §3 NO deja a la RF que dispara cada evento «emitir los avisos
  reales de … soporte») · RF-26 (`htmlCorreo`, `botonCorreo`) · RF-29 (catálogo) · `01-spec-RF-30.md` §3 NO deja aquí
  emitir `soporte_ingreso`.
- `01-spec-RF-27.md` S6: en una sesión de soporte el `PUT notifications/preferences` responde como lo fije este bloque
  (403 «Tu rol no permite esta acción»).
- `01-spec-INT-1.md` cita C1, C2, C3, C6, C8, C10, C12, C14, C16 y C19 de esta spec: la numeración se conserva.
- **Respuestas** (`issue.md` §Respuestas), aplicadas en los criterios con `**Respuesta:**`:
  - Primera ronda (`issue.md:18-35`):
    - RF-14 (`issue.md:21`): IP fuera de `CAPABASE_OPERADOR_IPS` → 404 «Ruta no encontrada» en toda ruta `plataforma/…` (C15).
    - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan su propia marca en `RUTAS` (`operador: true`); no son
      públicas ni de sesión de empresa y la matriz de RF-03 no las cubre (C16; sin archivo de casos de la matriz en §4).
    - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` salen de los `git diff` de «sin cambios»; basta con
      que pasen en verde (C19).
    - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado (§4).
    - INT-1 · P9 (`issue.md:30`): `soporte_ingreso` no se puede apagar (§3 NO; C10 no depende de preferencias).
    - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra sus `sesiones`, también las de soporte (lo construye RF-04,
      §3 NO).
    - `issue.md:35` («se acepta el supuesto»): las P1–P5 de la primera versión de esta spec quedan con su supuesto (C6, C8,
      C9, C13 y §3 NO).
  - Segunda ronda (`issue.md:38-49`):
    - RF-26 · P1 (`issue.md:41`): `htmlCorreo(asunto, cuerpo, boton?, producto?)` con `producto` =
      `pack.branding.productName` en todo `emitir`; «así `pago_recibido` y `soporte_ingreso` llevan el nombre del
      producto»; sin enlace, sin botón (INT-1 · P6, `issue.md:27`) → C10.
    - RF-27 · P1 (`issue.md:42`): `soporte_ingreso` es `apagable: false` en `catalogo.ts` (de RF-29, §3 NO).
    - RF-16 · P1 (`issue.md:48`): la bitácora de plataforma lleva ids, nunca correos ni nombres de personas de la empresa,
      y se conserva tras la baja de la empresa (eso lo mide RF-16) → C9.
    - RF-05 · P1 (`issue.md:39`): el servidor guarda un registro por sesión en `sesiones`, sin el token → C1 (sin cambio).
    - RF-14 · P1–P3 (`issue.md:45-47`): rutas `plataforma/operators` y correo `alta_operador` de RF-14; no tocan esta RF.
    - `issue.md:49` («se acepta el supuesto»): esta spec no tenía preguntas abiertas en esa ronda.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (campo `soporte? { operadorId, motivo, hasta }` de `sesiones`; campos de `bitacora_plataforma`), §5 (30 minutos, no
  se renueva), §8.4 (franja «… termina a las HH:MM»; bitácora de la empresa: quién, cuándo y por qué), §14 (`impersonate`
  entre las acciones con `motivo`), §16.
- Código actual medido (FA-48, esta vuelta; la tanda está en fase de specs): `capabase_core/src` no tiene `plataforma/`,
  `auth/sesiones.ts` ni `api/rutas.ts` (Glob de `capabase_core/src/**/*.ts`); Grep de `["'](sesiones|bitacora_plataforma)["']`
  sobre `capabase_core/src`: sin coincidencias. Literales reutilizados: `handler.ts:83` (401 «Tu sesión terminó. Vuelve a
  entrar.»), `handler.ts:226` (404 «Ruta no encontrada»), `capabase.ts:296` (403 «Tu rol no permite esta acción»),
  `capabase.ts:1317` (404 «La organización no existe»). `handler.ts:85-89`: la protección de origen solo actúa si viene
  `Origin`. `logOrg(orgId, by, action, detail)` en `capabase.ts:139` escribe `org_audit`. `formatDateLong` en
  `capabase_core/src/util/chile.ts:264` toma la fecha del texto ISO tal cual (no convierte zona). `sessionCookieName` en
  `capabase_core/src/index.ts:13`.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos inventados).
- Skill `reglas-proyecto`: `src/engine/**`, `src/auth/**` y `src/api/**` son riesgo alto; prueba del núcleo en
  `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la skill `spec-factory`; se reporta); la prueba del
  jurídico sigue en verde.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece» · «Sin
  dependencias nuevas». Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Ruta `POST plataforma/orgs/:id/impersonate { motivo }`, solo con sesión de operador vigente (la función de RF-14); en
  `RUTAS` (`capabase_core/src/api/rutas.ts`) una sola vez y con la marca `operador: true` (Respuesta INT-1 · P3).
- Desde una IP fuera de `CAPABASE_OPERADOR_IPS` (si la variable existe) responde 404 «Ruta no encontrada» y no crea nada
  (Respuesta RF-14).
- Sin sesión de operador (sin cookie de operador, o solo con una cookie de usuario de la app) responde 401 «Tu sesión
  terminó. Vuelve a entrar.» y no crea nada.
- `motivo` ausente, vacío o solo espacios responde 400 con un `error` no vacío y no crea nada (RN-04).
- Un `:id` que no es una empresa responde 404 «La organización no existe» y no crea nada.
- Con todo en orden: crea un registro en `sesiones` con `oid` = la empresa, sin persona de `users` como dueña,
  `expira` = creada + 30 minutos y `soporte { operadorId, motivo, hasta }` (`hasta` = `expira`); responde 200 con
  `Set-Cookie` de la cookie de usuario de la app (`sessionCookieName(pack.id)`) con un token con `sid` de ese registro y
  `Max-Age=1800`. El registro no guarda el token (RF-04 · Respuesta RF-05 · P1).
- La sesión de soporte vale hasta `hasta` y nunca se extiende con el uso («no renovable»); después responde 401
  «Tu sesión terminó. Vuelve a entrar.» (RF-04).
- Con la sesión de soporte, `GET auth/me` responde la empresa, `user.role` = `"lector"` y una marca
  `soporte { operador, hasta }` (nombre del operador y fin); nunca datos de acceso del operador.
- Solo lectura: con la sesión de soporte, toda ruta de la app con sesión (sin `operador: true`) y método distinto de `GET`
  responde 403 «Tu rol no permite esta acción», antes de leer el cuerpo y de buscar el registro, y sin cambiar nada,
  incluidas las que un lector sí puede hacer (perfil, contraseña, preferencias de avisos, marcar avisos, cerrar sesiones);
  las rutas `GET` responden como para un lector de esa empresa, solo con datos de esa empresa (RN-01). La regla vive en un
  solo lugar. `POST auth/logout` (ruta pública) sigue cerrando la sesión.
- Bitácora de la empresa: una entrada con acción «ingreso de soporte», el nombre del operador en el autor (`by`) y el
  motivo en el detalle, visible en `GET audit` del admin de esa empresa (RF-17 · RN-04).
- Bitácora de plataforma: un registro en `bitacora_plataforma` con `operadorId`, `accion` = `"impersonate"`, `orgId`,
  `motivo` y `fecha`, sin correos ni nombres de las personas de la empresa (RF-17 · RN-04 · Respuesta RF-16 · P1). Las dos
  bitácoras se escriben por `capabase_core/src/plataforma/bitacora.ts` de RF-16 (`soporte.ts` no abre
  `bitacora_plataforma`).
- Aviso `soporte_ingreso` a los admins de la empresa por `app.avisos.emitir`, con `{operador}`, `{empresa}`, `{fecha}`
  (día del ingreso en America/Santiago, escrito con `formatDateLong`) y `{motivo}`; cada ingreso avisa; el correo lleva el
  nombre del producto y ningún botón (no hay enlace); un correo que falla no hace fallar el ingreso (Spec §1.7 tabla ·
  RN-09 · Respuestas RF-26 · P1 e INT-1 · P6).
- `GET account` con la sesión de soporte trae en `franjas` el ítem `{ tipo: "soporte", texto: "Sesión de soporte de
  {operador} · solo lectura · termina a las {hora}" }`, con `{hora}` = `hasta` en America/Santiago como `HH:MM` de 24
  horas; una sesión normal no lo trae (RF-17 · RF-11).
- La lógica vive en un módulo nuevo `capabase_core/src/plataforma/soporte.ts`; la colección `sesiones` se sigue abriendo
  solo en `capabase_core/src/auth/sesiones.ts` (`01-spec-RF-04.md` C18); `capabase.ts` solo cablea y `handler.ts` delega.

**NO**
- El login del operador, su cookie `sameSite=strict`, su sesión de 8 h, el filtro de IP en sí, el TOTP, el ayudante de
  prueba `entrarComoOperador` y las rutas `plataforma/operators` (→ #18 RF-14 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ,
  bloque 6). Aquí solo se exige que la ruta nueva pida esa sesión y quede detrás de ese filtro.
- Las demás acciones de la consola (`suspend`, `reactivate`, `change-plan`, `extend-trial`, `payments`, `sync`),
  `GET plataforma/audit` y el módulo `plataforma/bitacora.ts` (→ #18 RF-16 · Spec §1.5 · `01-spec-RF-16.md` §3 SÍ y §4,
  mismo bloque 7); el resumen y el detalle de empresas (→ #18 RF-15 · Spec §1.5 · `01-spec-RF-15.md` §3 SÍ, mismo bloque 7).
- Que la fila `impersonate` de `bitacora_plataforma` siga ahí tras la baja de la empresa y la línea de
  `capabase_core/docs/PRIVACIDAD.md` sobre la bitácora de plataforma (→ #18 RF-16 · Spec §1.5 · Respuesta RF-16 · P1,
  `issue.md:48`).
- Borrar las sesiones de soporte en la baja de la empresa (→ #18 RF-04 · Spec §1.3 · `01-spec-RF-04.md` §4 «borrar las de
  una empresa» · Respuesta RF-25 · P2).
- La regla 402 `cuenta_suspendida` de la cuenta suspendida (→ #18 RF-13 · Spec §1.4 · `01-spec-RF-13.md` §3 SÍ, bloque 5).
- Mostrar la franja en pantalla y el botón «Entrar como soporte» de la consola (Spec §1.9 RF-40 y RF-41 → tanda C sin
  número · recepción «Pedidos hermanos» · `issue.md:16` «Solo backend»).
- Las franjas de RF-11 (prueba, pago pendiente, suspendida, correo sin verificar), su orden ni la forma de `GET account`.
- El texto del aviso, `htmlCorreo`/`botonCorreo` y que `soporte_ingreso` no se pueda apagar (→ #18 RF-30, RF-26 y RF-29 ·
  Spec §1.7 · `01-spec-RF-30.md`, `01-spec-RF-26.md` y `01-spec-RF-29.md` §3 SÍ, bloque 3; Respuestas INT-1 · P9 y
  RF-27 · P1).
- Cerrar una sesión de soporte antes de tiempo desde la empresa o desde la consola, mostrarla en `GET auth/sessions`, y
  cerrar las sesiones de soporte vigentes al desactivar al operador: la Spec no lo pide y la respuesta acepta el
  supuesto de esta spec (`issue.md:35`).
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/docs/PRIVACIDAD.md`,
  `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas, refactor de otras funciones de `capabase.ts`,
  archivos de casos de la matriz de RF-03 y cambios a tests existentes o de bloques cerrados.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/soporte.ts` | crear | entrar como soporte: valida motivo y empresa, pide la sesión a `auth/sesiones.ts`, anota las dos bitácoras por `plataforma/bitacora.ts`, emite `soporte_ingreso`; arma la vista de la sesión de soporte (rol `lector`, marca `soporte`) y el texto de la franja |
| `capabase_core/src/auth/sesiones.ts` | modificar | (lo crea RF-04) crear la sesión de soporte de 30 min con su marca `soporte`; validarla con `expira` fijo y sin persona de `users` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado (Respuesta INT-1 · P8): `session()` y un método nuevo delegan en `auth/sesiones.ts` y `plataforma/soporte.ts`; sin lógica propia |
| `capabase_core/src/api/handler.ts` | modificar | ruta `POST plataforma/orgs/:id/impersonate` tras la sesión de operador de RF-14, con `Set-Cookie`; regla única de solo lectura para la sesión de soporte, antes de leer el cuerpo |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) entrada `POST plataforma/orgs/:id/impersonate` con `operador: true` |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | (lo crea RF-11) la franja `soporte` en `GET account` |
| `capabase_core/src/types.ts` | modificar | marca `soporte?: { operador, hasta }` en `Session` y el campo `soporte` del registro de sesión |
| `capabase_core/test/soporte.test.ts` | crear | pruebas de C1..C16 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-17). Datos de prueba comunes: `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName` «Producto Prueba» y un mantenedor; hora fijada con `vi.setSystemTime` en
T = `2026-12-02T02:00:00.000Z` (23:00 del 1 de diciembre en America/Santiago). Empresa A «Empresa Prueba» creada con
`POST auth/register` (admin «Ana Prueba», `ana@example.com` / `secreta123`), con un editor «Beto Prueba»
`beto@example.com` insertado directo en `users`, un trabajo y un ítem de mantenedor; empresa B «Empresa Otra» (admin
«Carla Prueba», `carla@example.com`) con un trabajo. Un operador «Operador Prueba» (`operador@prueba.test`) activo, con su
cookie de operador obtenida por `entrarComoOperador(app, handlers, { email: "operador@prueba.test", nombre: "Operador
Prueba" })` de `capabase_core/test/ayudantes/operador.ts` (RF-14). Toda llamada lleva `x-forwarded-for: 203.0.113.7` y,
salvo en C15, `CAPABASE_OPERADOR_IPS` no está definida. «Entrar» = `POST /api/plataforma/orgs/<id de A>/impersonate` con
la cookie de operador y `{ motivo: "Revisar un trabajo con error" }`; «cookie de soporte» = la del `Set-Cookie` de esa
respuesta. El adaptador de correo es un doble que guarda cada llamada (`para`, `asunto`, `texto`, `html`; la misma
inyección que usan las pruebas de RF-25 y RF-26). Las llamadas van por `createHandlers(app)` con `Request` estándar.
M = 60 000 ms.

- **C1** · Dado lo común y ningún registro de soporte en `sesiones` · Cuando el operador entra · Entonces responde 200;
  su `Set-Cookie` empieza con `sessionCookieName(app.pack.id) + "="` y contiene `Max-Age=1800` y `HttpOnly`;
  `sesiones` gana exactamente un registro, con `oid` = id de A, `soporte.operadorId` = id del operador,
  `soporte.motivo` = «Revisar un trabajo con error», `new Date(soporte.hasta).getTime()` = T + 30·M y
  `new Date(expira).getTime()` = T + 30·M; su `uid`, si lo trae, no es el id de ningún registro de `users`; y
  `JSON.stringify` del registro no contiene el valor del token de la cookie
  · **Respuesta:** issue.md §Respuestas RF-05 · P1 (`issue.md:39`: un registro por sesión en `sesiones`, sin el token)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C1 · entrar como soporte crea la sesión marcada»
- **C2** · Dado la cookie de soporte de C1 · Cuando `GET auth/me` con ella a T · Entonces responde 200 con `org.id` = id
  de A, `user.role` = `"lector"`, `soporte.operador` = «Operador Prueba» y `new Date(soporte.hasta).getTime()` = T + 30·M;
  y el texto del cuerpo no contiene `passwordHash`, `totpSecretoCifrado` ni `codigosRespaldo`
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C2 · la sesión de soporte es lector de la empresa»
- **C3** · Dado la cookie de soporte · Cuando `GET jobs`, `GET jobs/<id del trabajo de A>` y `GET catalogs/<mantenedor>`
  · Entonces las tres responden 200; `GET jobs` trae el id del trabajo de A y no el del trabajo de B
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C3 · soporte ve los datos de la empresa»
- **C4** · Dado la cookie de soporte · Cuando `GET jobs/<id del trabajo de B>` y `GET team` · Entonces la primera responde
  404 y el cuerpo de `GET team` no contiene `carla@example.com` (RN-01)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C4 · soporte no ve otra empresa»
- **C5** · Dado la cookie de soporte de un ingreso a T · Cuando `GET auth/me` a T + 10·M, a T + 29·M y a
  T + 30·M + 1 000 ms · Entonces las dos primeras responden 200, la tercera 401 con cuerpo
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`, y tras la de T + 29·M el `expira` del registro sigue en T + 30·M
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C5 · 30 minutos sin renovar»
- **C6** · Dado la cookie de soporte y una foto de A (sus registros en `orgs`, `users`, `jobs`, `catalog_items`,
  `org_audit`, `avisos` y `suscripciones`) tomada después de entrar · Cuando, sin cabecera `Origin`, se llama cada entrada
  de `RUTAS` con `sesion: true`, sin `operador: true` y método distinto de `GET`, con cada `:nombre` cambiado por
  `x_no_existe` y cuerpo `{}`, y además `DELETE jobs/<id del trabajo de A>` y `PATCH settings { notifyByEmail: true }` ·
  Entonces cada respuesta es 403 con cuerpo `{"error":"Tu rol no permite esta acción"}` y la foto de A queda igual
  (`toEqual`)
  · **Respuesta:** issue.md §Respuestas «Todas las demás» (`issue.md:35`: se acepta el supuesto del 403 de rol lector y
  del rechazo también de lo que un lector sí puede hacer)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C6 · solo lectura en toda mutación»
- **C7** · Dado una sesión normal de Ana (admin de A) por `POST auth/login` · Cuando se repite la llamada
  `PATCH settings { notifyByEmail: true }` de C6 con su cookie · Entonces responde 200 (la regla de C6 es solo de la
  sesión de soporte)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C7 · una sesión normal no queda en solo lectura»
- **C8** · Dado un ingreso a T · Cuando Ana llama `GET audit` con su sesión normal y Carla llama `GET audit` con la suya
  · Entonces la de Ana trae un ítem con `action` = «ingreso de soporte», `by` que contiene «Operador Prueba» y `detail` que
  contiene «Revisar un trabajo con error»; ningún ítem de la de Carla contiene «Operador Prueba»
  · **Respuesta:** issue.md §Respuestas «Todas las demás» (`issue.md:35`: se acepta el texto «ingreso de soporte», en
  minúsculas como las acciones de hoy, `capabase.ts:253` y `:280`)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C8 · el ingreso queda en la bitácora de la empresa»
- **C9** · Dado un ingreso a T · Cuando se lee `app.store.collection("bitacora_plataforma").find()` · Entonces trae
  exactamente un registro, con `operadorId` = id del operador, `orgId` = id de A, `accion` = `"impersonate"`,
  `motivo` = «Revisar un trabajo con error» y `new Date(fecha).getTime()` = T; y `JSON.stringify` de ese registro no
  contiene `ana@example.com`, `beto@example.com`, «Ana Prueba» ni «Beto Prueba»
  · **Respuesta:** issue.md §Respuestas «Todas las demás» (`issue.md:35`: `accion` = el nombre de la acción en la ruta,
  como en `01-spec-RF-16.md` §3) y RF-16 · P1 (`issue.md:48`: ids, nunca correos ni nombres de personas de la empresa)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C9 · el ingreso queda en la bitácora de plataforma»
- **C10** · Dado un ingreso a T · Cuando se leen los registros de `avisos` de A con `evento: "soporte_ingreso"` y las
  llamadas del doble de correo · Entonces son 2 registros, uno `canal: "app"` y otro `canal: "correo"`, ambos con el
  `uid` de Ana, `asunto` «Ingreso de soporte en tu cuenta» y `cuerpo` «Operador Prueba ingresó a Empresa Prueba en modo
  solo lectura el 1 de diciembre de 2026 por este motivo: Revisar un trabajo con error.»; ninguno tiene el `uid` de Beto;
  el doble tiene exactamente una llamada, con `para: "ana@example.com"`, `asunto` «Ingreso de soporte en tu cuenta» y
  `html` que contiene «Producto Prueba» y no contiene `<a `. Un segundo ingreso a T + 5·M suma otros 2 registros
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 (`issue.md:41`: `soporte_ingreso` lleva el nombre del producto) e
  INT-1 · P6 (`issue.md:27`: sin enlace, sin botón)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C10 · se avisa a los admins»
- **C11** · Dado el doble de correo cambiado por uno que lanza `Error("falla de prueba")` · Cuando el operador entra ·
  Entonces responde 200 y `GET auth/me` con la cookie de soporte responde 200 (RN-09)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C11 · un correo que falla no frena el ingreso»
- **C12** · Dado un ingreso a T · Cuando `GET account` con la cookie de soporte y luego con la sesión normal de Ana ·
  Entonces la primera responde 200 y su `franjas` contiene (`toContainEqual`)
  `{ tipo: "soporte", texto: "Sesión de soporte de Operador Prueba · solo lectura · termina a las 23:30" }`; la segunda
  no tiene ningún ítem con `tipo: "soporte"`
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C12 · franja de la sesión de soporte»
- **C13** · Dado lo común · Cuando con la cookie de operador se llama entrar con cuerpo `{}`, con `{ motivo: "" }` y con
  `{ motivo: "   " }`, y entrar a `plataforma/orgs/org_no_existe/impersonate` con el motivo de siempre · Entonces las
  tres primeras responden 400 con un `error` de texto no vacío, la cuarta 404 con cuerpo
  `{"error":"La organización no existe"}`, y después `sesiones` no tiene registros con `soporte`, `bitacora_plataforma`
  está vacía y no hay avisos `soporte_ingreso`
  · **Respuesta:** issue.md §Respuestas «Todas las demás» (`issue.md:35`: el 400 no fija un literal; basta un `error` no
  vacío)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C13 · sin motivo o sin empresa no entra»
- **C14** · Dado lo común · Cuando se llama entrar sin ninguna cookie, y luego con la cookie de usuario de Ana (admin de
  A, de `POST auth/login`) en lugar de la de operador · Entonces ambas responden 401 con cuerpo
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`, sin `Set-Cookie` de la cookie de usuario, y no se crea ningún
  registro con `soporte` en `sesiones`, ninguna fila en `bitacora_plataforma` ni avisos `soporte_ingreso`
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C14 · solo un operador entra como soporte»
- **C15** · Dado la cookie de operador obtenida sin la variable y después `vi.stubEnv("CAPABASE_OPERADOR_IPS",
  "198.51.100.9")` · Cuando el operador entra desde `x-forwarded-for: 203.0.113.7` y luego desde
  `x-forwarded-for: 198.51.100.9` · Entonces la primera responde 404 con cuerpo `{"error":"Ruta no encontrada"}`, sin
  `Set-Cookie`, sin registros con `soporte` en `sesiones`, sin filas en `bitacora_plataforma` y sin avisos
  `soporte_ingreso`; la segunda responde 200
  · **Respuesta:** issue.md §Respuestas RF-14 (`issue.md:21`: IP fuera de `CAPABASE_OPERADOR_IPS`, 404 «Ruta no
  encontrada» en toda ruta `plataforma/…`)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C15 · fuera de las IP permitidas no hay consola»
- **C16** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa y filtra las entradas con
  método `POST` y patrón `plataforma/orgs/:id/impersonate` · Entonces hay exactamente una y tiene `operador: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 (`issue.md:24`: marca propia de operador en `RUTAS`, fuera de la
  matriz de RF-03)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C16 · la ruta de soporte está en RUTAS como ruta de operador»
- **C17** · Dado el cambio construido · Cuando se corre `grep -rlE "[\"']sesiones[\"']" capabase_core/src` desde la raíz
  · Entonces la salida es exactamente la línea `capabase_core/src/auth/sesiones.ts` (la sesión de soporte no abre la
  colección por otro lado; sigue el C18 de `01-spec-RF-04.md`)
  · **Verifica:** el comando, con salida de una sola línea (hoy la salida es vacía: Grep de `["'](sesiones)["']` sobre
  `capabase_core/src` sin coincidencias). No es vitest: mide dónde se abre la colección.
- **C18** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -rlE "[\"']bitacora_plataforma[\"']" capabase_core/src --exclude-dir=datos` · Entonces la salida es exactamente
  la línea `capabase_core/src/plataforma/bitacora.ts` (`soporte.ts` anota por el módulo de RF-16; mismo fin que el C25
  de `01-spec-RF-16.md`)
  · **Verifica:** el comando, con salida de una sola línea (hoy la salida es vacía: Grep de `["'](bitacora_plataforma)["']`
  sobre `capabase_core/src` sin coincidencias). No es vitest: mide dónde se abre la colección.
- **C19** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`,
  `pnpm --filter capausuario_nicho_juridico test` y
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los dos primeros salen con código 0 (incluidas `core.test.ts`, `privacidad.test.ts` y la matriz de
  aislamiento de RF-03 con su completitud en `[]`) y el tercero no imprime nada
  · **Respuesta:** issue.md §Respuestas INT-1 · P5 (`issue.md:26`: `core.test.ts` y `privacidad.test.ts` salen del diff;
  basta con que pasen en verde)
  · **Verifica:** los tres comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`): los dos primeros
  con código 0, el tercero sin salida

Camino de error y Regla D: los caminos de error son C5 y C14 (401 con el literal de `handler.ts:83`), C6 (403 con el
literal de `capabase.ts:296`), C13 (400 y 404 con el literal de `capabase.ts:1317`) y C15 (404 con el literal de
`handler.ts:226`). No hay pantalla en esta RF: el feedback de progreso (botón deshabilitado, «Entrando…») es de la
consola de la tanda C (RF-41).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base un registro en `sesiones`, uno en `bitacora_plataforma`, uno en `org_audit` y
  los avisos de `avisos` por cada ingreso; no modifica ni borra datos de la empresa (C6). La fila de
  `bitacora_plataforma` se conserva tras la baja de la empresa (Respuesta RF-16 · P1): por eso no lleva correos ni
  nombres de personas (C9); el `motivo` lo escribe el operador y es texto libre. Lo irreversible es el correo a los
  admins: las pruebas usan el doble de correo; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no
  envía nada. Sin escrituras al orquestador.
- **Riesgo de seguridad:** es la puerta de un operador a los datos de una empresa. Lo acotan: solo con sesión de
  operador (C14), solo desde las IP permitidas (C15), solo lectura con la regla antes de leer el cuerpo y de buscar el
  registro (C6), solo esa empresa (C4), 30 minutos sin renovar (C5), sin datos de acceso del operador en la respuesta
  (C2), el token nunca guardado (C1) y el registro en las dos bitácoras y el aviso a los admins (C8–C10). Un error en la
  regla de solo lectura deja escribir a un operador en una empresa ajena: lo cubre C6 sobre toda la tabla `RUTAS`. Por la
  respuesta (`issue.md:35`), desactivar al operador no corta una sesión de soporte ya abierta: dura a lo más 30 minutos.
- **Nivel esperado: alto.** Toca `capabase_core/src/auth/**`, `capabase_core/src/api/**`, `capabase_core/src/engine/**`
  y `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`). Ya es
  el máximo; nunca auto-merge.
- **Dependencia de bloques:** necesita la sesión de operador, su filtro de IP, la marca `operador: true` y el ayudante
  `entrarComoOperador` de RF-14 (bloque 6), `sesiones` de RF-04 (bloque 2), `avisos.emitir`, `htmlCorreo` y el catálogo de
  RF-25/RF-26/RF-29 (bloque 3), `GET account` de RF-11 (bloque 5), `RUTAS` de RF-03 (bloque 1) y `plataforma/bitacora.ts`
  de RF-16 (mismo bloque 7). Si el bloque 6 queda PARCIAL, C1–C16 no se pueden preparar.
- **S1** · La sesión de soporte no tiene una persona de `users` como dueña (el operador «no es un usuario de una
  empresa», diseño §8.1) y su validación omite «el usuario sigue en esa empresa» de RF-04; vale si existe, no está
  revocada, no venció y la empresa existe. Campos `soporte { operadorId, motivo, hasta }`: diseño §3. Aceptado en
  `issue.md:35`.
- **S2** · La sesión llega al navegador del operador como la cookie de usuario de la app (mismo dominio: cada nicho monta
  `/plataforma`, Spec §1.9 RF-35), con `Max-Age` = 30 minutos. El código 200 sigue a `POST auth/login` (`handler.ts:69`).
- **S3** · La marca `soporte { operador, hasta }` en `GET auth/me`: RF-17 «marcada como soporte»; los nombres salen del
  diseño §3 y del texto de la franja (`{operador}`, `{hora}`).
- **S4** · `{fecha}` del aviso = día del ingreso en America/Santiago con `formatDateLong` («1 de diciembre de 2026»), como
  `01-spec-RF-30.md` S1 (`formatDateLong` no convierte zona: el día se calcula antes); `{hora}` de la franja = `hasta` en
  America/Santiago, `HH:MM` de 24 horas (diseño §8.4). `periodo` del aviso = id de la sesión de soporte, para que cada
  ingreso avise (C10; `01-spec-RF-25.md` S4).
- **S5** · La franja de soporte vive fuera de `avisos/textos.ts` (en `soporte.ts` o `cuenta.ts`): las franjas pueden
  repetir frases cortas fuera de ese archivo (Respuesta INT-1 · P4, `issue.md:25`).
- **S6** · El autor (`by`) de la entrada de la bitácora de la empresa contiene el nombre del operador; la forma exacta
  (con o sin una marca de operador) la fija `plataforma/bitacora.ts` de RF-16, cuyo C3 mide «`by` contiene» igual que C8.

## 7. Preguntas abiertas
Ninguna. Las P1–P5 de la primera versión quedan resueltas por `issue.md:35` y aplicadas en C6, C8, C9, C13 y §3 NO; en
la segunda ronda esta spec no tenía preguntas (`issue.md:49`) y las respuestas que la tocan están en C1, C9 y C10.

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para `impersonate` y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Si un ingreso de soporte cuenta como «último ingreso» de la empresa en la consola (RF-15): la Spec no lo dice; esta RF
  no toca `lastLoginAt`.
