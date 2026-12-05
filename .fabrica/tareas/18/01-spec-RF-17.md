# Spec · tarea 18 · RF-17 Entrar como soporte (bloque 7 · consola y soporte)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-17`)

## 1. Objetivo
Un operador de la plataforma, con su sesión de operador, puede entrar a la cuenta de una empresa como soporte: con un
motivo obligatorio se le abre una sesión de la app de 30 minutos, que no se renueva, de solo lectura (rol efectivo
lector) y marcada como soporte. El ingreso queda en la bitácora de plataforma y en la de la empresa, se avisa a sus
admins, y `GET account` entrega la franja que la app mostrará. Solo núcleo (motor, API y pruebas).

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-17** (fila 77 de la Spec, leída por el mapa: línea 77, 1 línea). Sin ⚠ en el mapa.
- Spec §1.1 · **RN-04** (toda acción de un operador sobre una empresa exige motivo y queda en la bitácora de plataforma
  y en la de esa empresa) · **RN-01** (un dato de otra empresa responde 404) · **RN-06** (textos fijos sobrios) ·
  **RN-09** (sin proveedor de correo, el sistema funciona igual).
- Spec §1.5 · RF-14 (operadores separados de los usuarios, su cookie y sesión de 8 h: bloque 6) · RF-16 (acciones de la
  consola con `motivo` y `GET plataforma/audit`: mismo bloque 7).
- Spec §1.3 · RF-04 (registro en `sesiones`, token con `sid`, 401 «Tu sesión terminó. Vuelve a entrar.»; su spec
  `01-spec-RF-04.md` §3 NO línea 50 deja «la sesión de soporte de 30 minutos (RF-17, bloque 7)» a esta RF).
- Spec §1.4 · RF-11 (`GET account` entrega «las franjas que corresponde mostrar»; su spec `01-spec-RF-11.md` §3 NO
  línea 71 deja «la franja `soporte` (la sesión de soporte nace en → #18 RF-17 · Spec §1.5, bloque 7)» a esta RF).
- Spec §1.7 · tabla «Textos de avisos (RF-30)», fila `soporte_ingreso` (a: admins; asunto y cuerpo) · RF-25
  (`avisos.emitir`) · RF-29 (catálogo). `01-spec-RF-30.md` §3 NO línea 55 y P3 dejan «emitir `soporte_ingreso` (RF-17)»
  a este bloque; `01-spec-RF-29.md` C2–C4 fija `soporte_ingreso` = admins, `["app", "correo"]`, apagable.
- `01-spec-RF-27.md` S6: «en una sesión de soporte (RF-17, bloque 7) el `PUT` sigue la regla de solo lectura que
  construya ese bloque».
- Spec §1.9 · RF-40 (tanda C): la franja «sesión de soporte» en pantalla; consumidor de `GET account`.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (campo `soporte? { operadorId, motivo, hasta }` de `sesiones`; campos de `bitacora_plataforma`), §5 línea 158
  (30 minutos, no se renueva), §8.4 (franja «… termina a las HH:MM»; bitácora de la empresa: quién, cuándo y por qué),
  §14 línea 576 (`impersonate` entre las acciones con `motivo`), §16 línea 619.
- `capa_estructura_sass/04-prompts-v0.md` línea 71 (tipo `Franja` con `tipo: "soporte"`) y línea 266 (la empresa ve el
  ingreso y su motivo en su bitácora).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos inventados).
- Skill `reglas-proyecto`: `src/engine/**`, `src/auth/**` y `src/api/**` son riesgo alto; prueba del núcleo en
  `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la skill `spec-factory`; se reporta).
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece» · «Sin
  dependencias nuevas».

## 3. Alcance
**SÍ**
- Ruta `POST plataforma/orgs/:id/impersonate { motivo }`, solo con sesión de operador vigente (RF-14); en `RUTAS`
  (`capabase_core/src/api/rutas.ts`) con la misma marca de ruta de operador que RF-14 da a las rutas `plataforma/…`.
- Sin sesión de operador (sin cookie de operador, o solo con una cookie de usuario de la app) responde 401 y no crea nada.
- `motivo` ausente, vacío o solo espacios responde 400 y no crea nada (RN-04).
- Un `:id` que no es una empresa responde 404 «La organización no existe» y no crea nada.
- Con todo en orden: crea un registro en `sesiones` con `oid` = la empresa, sin persona de `users` como dueña,
  `expira` = creada + 30 minutos y `soporte { operadorId, motivo, hasta }` (`hasta` = `expira`); responde 200 con
  `Set-Cookie` de la cookie de usuario de la app (`sessionCookieName(pack.id)`) con un token con `sid` de ese registro y
  `Max-Age=1800`. El registro no guarda el token (RF-04).
- La sesión de soporte vale hasta `hasta` y nunca se extiende con el uso («no renovable»); después responde 401
  «Tu sesión terminó. Vuelve a entrar.» (RF-04).
- Con la sesión de soporte, `GET auth/me` responde la empresa, `user.role` = `"lector"` y una marca
  `soporte { operador, hasta }` (nombre del operador y fin); nunca datos de acceso del operador.
- Solo lectura: con la sesión de soporte, toda ruta de la app con sesión y método distinto de `GET` responde 403
  «Tu rol no permite esta acción», antes de buscar el registro y sin cambiar nada; las rutas `GET` responden como para
  un lector de esa empresa, solo con datos de esa empresa (RN-01). La regla vive en un solo lugar.
- Bitácora de la empresa: una entrada «ingreso de soporte» con el nombre del operador como autor y el motivo en el
  detalle, visible en `GET audit` del admin de esa empresa (RF-17 · RN-04).
- Bitácora de plataforma: un registro en `bitacora_plataforma` con `operadorId`, `accion`, `orgId`, `motivo` y `fecha`
  (RF-17 · RN-04).
- Aviso `soporte_ingreso` a los admins de la empresa por `app.avisos.emitir`, con `{operador}`, `{empresa}`, `{fecha}`
  (día del ingreso en America/Santiago, con `formatDateLong`) y `{motivo}`; un correo que falla no hace fallar el ingreso
  (Spec §1.7 tabla · RN-09).
- `GET account` con la sesión de soporte trae en `franjas` el ítem `{ tipo: "soporte", texto: "Sesión de soporte de
  {operador} · solo lectura · termina a las {hora}" }`, con `{hora}` = `hasta` en America/Santiago como `HH:MM` de 24
  horas; una sesión normal no lo trae (RF-17 · RF-11).
- La lógica vive en un módulo nuevo `capabase_core/src/plataforma/soporte.ts`; la colección `sesiones` se sigue abriendo
  solo en `capabase_core/src/auth/sesiones.ts` (`01-spec-RF-04.md` C18); `capabase.ts` y `handler.ts` delegan.

**NO**
- El login del operador, su cookie `sameSite=strict`, su sesión de 8 h, las IP permitidas y el TOTP (→ #18 RF-14 · Spec
  §1.5, bloque 6). Aquí solo se exige que la ruta pida esa sesión.
- Las demás acciones de la consola (`suspend`, `reactivate`, `change-plan`, `extend-trial`, `payments`, `sync`) y
  `GET plataforma/audit` (→ #18 RF-16 · Spec §1.5, mismo bloque 7); el resumen y el detalle de empresas (→ #18 RF-15 ·
  Spec §1.5, mismo bloque 7).
- La regla 402 `cuenta_suspendida` de la cuenta suspendida (→ #18 RF-13 · Spec §1.4, bloque 5).
- Mostrar la franja en pantalla y el botón «Entrar como soporte» de la consola (Spec §1.9 RF-40 y RF-41 → tanda C sin
  número · recepción «Pedidos hermanos» · `issue.md:16` «Solo backend»).
- Las franjas de RF-11 (prueba, pago pendiente, suspendida, correo sin verificar), su orden ni la forma de `GET account`.
- El texto del aviso y si `soporte_ingreso` se puede apagar (→ #18 RF-30 y RF-29 · Spec §1.7, bloque 3).
- Cerrar una sesión de soporte antes de tiempo desde la empresa o desde la consola (la Spec no lo pide; §7 P4).
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capausuario_nicho_*/app/api/[...path]/route.ts`,
  dependencias nuevas, refactor de otras funciones de `capabase.ts` y cambios a tests existentes o de bloques cerrados.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/soporte.ts` | crear | entrar como soporte: valida motivo y empresa, pide la sesión a `auth/sesiones.ts`, escribe las dos bitácoras, emite `soporte_ingreso`; texto de la franja |
| `capabase_core/src/auth/sesiones.ts` | modificar | (lo crea RF-04) crear la sesión de soporte de 30 min con su marca `soporte`; validarla con `expira` fijo y sin persona de `users` |
| `capabase_core/src/engine/capabase.ts` | modificar | `session()` arma la sesión de soporte (rol `lector`, marca `soporte`) y un método que delega en `plataforma/soporte.ts`; sin lógica nueva aquí |
| `capabase_core/src/api/handler.ts` | modificar | ruta `POST plataforma/orgs/:id/impersonate` con `Set-Cookie`; regla única de solo lectura para la sesión de soporte |
| `capabase_core/src/api/rutas.ts` | modificar | entrada `POST plataforma/orgs/:id/impersonate` con la marca de operador de RF-14 |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | (lo crea RF-11) la franja `soporte` en `GET account` |
| `capabase_core/src/types.ts` | modificar | marca `soporte?: { operador, hasta }` en `Session` y el campo `soporte` del registro de sesión |
| `capabase_core/test/soporte.test.ts` | crear | pruebas de C1..C14 |
| `capabase_core/test/aislamiento/casos-soporte.ts` | crear | solo si la marca de RF-14 deja la ruta con `sesion: true` en `RUTAS`: su caso de la matriz de RF-03 (la sesión de usuario de B recibe 401) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-17). Datos de prueba comunes: `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName` «Producto Prueba» y un mantenedor; hora fijada con `vi.setSystemTime` en
T = `2026-12-02T02:00:00.000Z` (23:00 del 1 de diciembre en America/Santiago). Empresa A «Empresa Prueba» creada con
`POST auth/register` (admin `ana@example.com` / `secreta123`), con un editor `beto@example.com` insertado directo en
`users`, un trabajo y un ítem de mantenedor; empresa B «Empresa Otra» (admin `carla@example.com`) con un trabajo. Un
operador «Operador Prueba» (`operador@prueba.test`) activo, con su cookie de operador obtenida en la prueba por el
login en dos pasos de RF-14 (código TOTP calculado para la hora fijada). «Entrar» = `POST /api/plataforma/orgs/<id de
A>/impersonate` con la cookie de operador y `{ motivo: "Revisar un trabajo con error" }`; «cookie de soporte» = la del
`Set-Cookie` de esa respuesta. El adaptador de correo es un doble que guarda cada llamada (la misma inyección que usan
las pruebas de RF-25). Las llamadas van por `createHandlers(app)` con `Request` estándar. M = 60 000 ms.

- **C1** · Dado lo común y ningún registro de soporte en `sesiones` · Cuando el operador entra · Entonces responde 200;
  su `Set-Cookie` empieza con `sessionCookieName(app.pack.id) + "="` y contiene `Max-Age=1800` y `HttpOnly`;
  `sesiones` gana exactamente un registro, con `oid` = id de A, `soporte.operadorId` = id del operador,
  `soporte.motivo` = «Revisar un trabajo con error», `new Date(soporte.hasta).getTime()` = T + 30·M y
  `new Date(expira).getTime()` = T + 30·M; su `uid`, si lo trae, no es el id de ningún registro de `users`; y
  `JSON.stringify` del registro no contiene el valor del token de la cookie
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C1 · entrar como soporte crea la sesión marcada»
- **C2** · Dado la cookie de soporte de C1 · Cuando `GET auth/me` con ella a T · Entonces responde 200 con `org.id` = id
  de A, `user.role` = `"lector"`, `soporte.operador` = «Operador Prueba» y `new Date(soporte.hasta).getTime()` = T + 30·M;
  y el cuerpo no contiene `passwordHash`, `totp` ni `codigosRespaldo`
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
  de `RUTAS` con `sesion: true`, método distinto de `GET` y patrón que no empieza con `plataforma/`, con cada `:nombre`
  cambiado por `x_no_existe` y cuerpo `{}`, y además `DELETE jobs/<id del trabajo de A>` y `PATCH settings
  { notifyByEmail: true }` · Entonces cada respuesta es 403 con cuerpo `{"error":"Tu rol no permite esta acción"}` y la
  foto de A queda igual (`toEqual`)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C6 · solo lectura en toda mutación»
- **C7** · Dado una sesión normal de Ana (admin de A) por `POST auth/login` · Cuando se repite la llamada
  `PATCH settings { notifyByEmail: true }` de C6 con su cookie · Entonces responde 200 (la regla de C6 es solo de la
  sesión de soporte)
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C7 · una sesión normal no queda en solo lectura»
- **C8** · Dado un ingreso a T · Cuando Ana llama `GET audit` con su sesión normal y Carla llama `GET audit` con la suya
  · Entonces la de Ana trae un ítem con `action` = «ingreso de soporte», `by` = «Operador Prueba» y `detail` que contiene
  «Revisar un trabajo con error»; ningún ítem de la de Carla contiene «Operador Prueba»
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C8 · el ingreso queda en la bitácora de la empresa»
- **C9** · Dado un ingreso a T · Cuando se lee `app.store.collection("bitacora_plataforma").find()` · Entonces trae
  exactamente un registro, con `operadorId` = id del operador, `orgId` = id de A, `accion` = `"impersonate"`,
  `motivo` = «Revisar un trabajo con error» y `new Date(fecha).getTime()` = T
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C9 · el ingreso queda en la bitácora de plataforma»
- **C10** · Dado un ingreso a T · Cuando se leen los registros de `avisos` de A con `evento: "soporte_ingreso"` ·
  Entonces son 2, uno `canal: "app"` y otro `canal: "correo"`, ambos con el `uid` de Ana, `asunto` «Ingreso de soporte en
  tu cuenta» y `cuerpo` «Operador Prueba ingresó a Empresa Prueba en modo solo lectura el 1 de diciembre de 2026 por
  este motivo: Revisar un trabajo con error.»; ninguno tiene el `uid` de Beto; el doble de correo tiene una llamada con
  `para: "ana@example.com"`. Un segundo ingreso a T + 5·M suma otros 2 registros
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
  tres primeras responden 400 con un `error` no vacío, la cuarta 404 con cuerpo `{"error":"La organización no existe"}`,
  y después `sesiones` no tiene registros con `soporte`, `bitacora_plataforma` está vacía y no hay avisos
  `soporte_ingreso`
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C13 · sin motivo o sin empresa no entra»
- **C14** · Dado lo común · Cuando se llama entrar sin ninguna cookie, y luego con la cookie de usuario de Ana (admin de
  A, de `POST auth/login`) en lugar de la de operador · Entonces ambas responden 401, sin `Set-Cookie` de la cookie de
  usuario, y no se crea ningún registro con `soporte` en `sesiones`, en `bitacora_plataforma` ni avisos
  `soporte_ingreso`
  · **Verifica:** `capabase_core/test/soporte.test.ts` › «C14 · solo un operador entra como soporte»
- **C15** · Dado el cambio construido · Cuando se corre `grep -rlE "[\"']sesiones[\"']" capabase_core/src` desde la raíz
  · Entonces la salida es exactamente la línea `capabase_core/src/auth/sesiones.ts` (la sesión de soporte no abre la
  colección por otro lado; sigue el C18 de `01-spec-RF-04.md`)
  · **Verifica:** el comando, con salida de una sola línea (hoy la salida es vacía: lo corrí con Grep sobre `capabase_core/src` sin coincidencias)
- **C16** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` y luego
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces el primero sale con código 0 (incluida la matriz de aislamiento de RF-03 con su completitud en `[]`) y el
  segundo no imprime nada
  · **Verifica:** los dos comandos: el primero con código 0, el segundo sin salida

Camino de error y Regla D: los caminos de error son C5 (401 con el literal de `handler.ts:83`), C6 (403 con el literal
de `capabase.ts:296`), C13 (400 y 404 con el literal de `capabase.ts:1317`) y C14 (401). No hay pantalla en esta RF: el
feedback de progreso (botón deshabilitado, «Entrando…») es de la consola de la tanda C (RF-41).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base un registro en `sesiones`, uno en `bitacora_plataforma`, uno en `org_audit` y
  los avisos de `avisos` por cada ingreso; no modifica ni borra datos de la empresa (C6). Lo irreversible es el correo a
  los admins: las pruebas usan el doble de correo; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y
  no envía nada.
- **Riesgo de seguridad:** es la puerta de un operador a los datos de una empresa. Lo acotan: solo con sesión de
  operador (C14), solo lectura con la regla antes de buscar el registro (C6), solo esa empresa (C4), 30 minutos sin
  renovar (C5), sin datos de acceso del operador en la respuesta (C2), el token nunca guardado (C1) y el registro en las
  dos bitácoras y el aviso a los admins (C8–C10). Un error en la regla de solo lectura deja escribir a un operador en una
  empresa ajena: lo cubre C6 sobre toda la tabla `RUTAS`.
- **Nivel esperado: alto.** Toca `capabase_core/src/auth/**`, `capabase_core/src/api/**`, `capabase_core/src/engine/**`
  y `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`). Ya es
  el máximo; nunca auto-merge.
- **Dependencia de bloques:** necesita la sesión de operador de RF-14 (bloque 6), `sesiones` de RF-04 (bloque 2),
  `avisos.emitir` y el catálogo de RF-25/RF-29 (bloque 3), `GET account` de RF-11 (bloque 5) y `RUTAS` de RF-03 (bloque 1).
  Si el bloque 6 queda PARCIAL, C1–C14 no se pueden preparar.
- **S1** · La sesión de soporte no tiene una persona de `users` como dueña (el operador «no es un usuario de una
  empresa», diseño §8.1) y su validación omite «el usuario sigue en esa empresa» de RF-04; vale si existe, no está
  revocada, no venció y la empresa existe. Campos `soporte { operadorId, motivo, hasta }`: diseño §3.
- **S2** · La sesión llega al navegador del operador como la cookie de usuario de la app (mismo dominio: cada nicho monta
  `/plataforma`, Spec §1.9 RF-35), con `Max-Age` = 30 minutos. El código 200 sigue a `POST auth/login`.
- **S3** · El rechazo de una mutación en sesión de soporte usa el 403 que hoy da el rol lector
  («Tu rol no permite esta acción», `capabase.ts:296`): RF-17 dice «rol efectivo lector». Que también se rechacen las
  mutaciones que un lector sí puede hacer (perfil, contraseña, preferencias, marcar avisos) sale de «solo lectura» de
  RF-17 y de `01-spec-RF-27.md` S6. `POST auth/logout` (ruta pública) sigue cerrando la sesión. Ver P3.
- **S4** · La marca `soporte { operador, hasta }` en `GET auth/me`: RF-17 «marcada como soporte»; los nombres salen del
  diseño §3 y del texto de la franja (`{operador}`, `{hora}`).
- **S5** · Texto de la bitácora de la empresa: acción «ingreso de soporte», autor = nombre del operador, detalle con el
  motivo (diseño §8.4: «quién, cuándo y por qué»; minúsculas como las acciones de hoy, `capabase.ts:253` y `:310`).
  `accion` de `bitacora_plataforma` = `"impersonate"`, el nombre de la acción en la ruta, como lo harán las acciones de
  RF-16 (mismo bloque). Ver P2.
- **S6** · `{fecha}` del aviso = día del ingreso en America/Santiago con `formatDateLong` («1 de diciembre de 2026»), como
  `01-spec-RF-30.md` S1; `{hora}` de la franja = `hasta` en America/Santiago, `HH:MM` de 24 horas (diseño §8.4).
  `periodo` del aviso = id de la sesión de soporte, para que cada ingreso avise (C10; `01-spec-RF-25.md` S4).
- **S7** · Cómo marca RF-14 las rutas de operador en `RUTAS` lo decide su spec (bloque 6); esta ruta usa la misma marca.
  Si queda como `sesion: true`, la completitud de RF-03 (su C4) pide un caso: va en `casos-soporte.ts` (§4).
- **S8** · Si RF-16 (mismo bloque) crea una función común para «acción de operador con motivo en las dos bitácoras»,
  `soporte.ts` la usa en vez de escribir las bitácoras por su cuenta; los criterios C8 y C9 miden el resultado.

## 7. Preguntas abiertas
- P1 · ¿Qué mensaje da el 400 por motivo vacío? La Spec no lo fija (RN-04 solo dice «exige motivo») y RF-16 necesita el
  mismo · **Bloquea:** no (C13 solo exige un `error` no vacío) · **Se resuelve con:** Spec §1.1 RN-04 o §1.5 RF-16.
- P2 · ¿Con qué texto aparece el ingreso en la bitácora de la empresa y qué `accion` lleva en la de plataforma (S5)? ·
  **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-17 o diseño §8.4.
- P3 · ¿El rechazo de una mutación en sesión de soporte usa «Tu rol no permite esta acción» (S3) u otro texto propio
  («Sesión de soporte: solo lectura»)? · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-17.
- P4 · ¿Puede el admin de la empresa, o el operador, cerrar una sesión de soporte antes de los 30 minutos, y aparece en
  `GET auth/sessions` del admin? · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-04 y §1.5 RF-17.
- P5 · ¿Desactivar al operador (RF-14) cierra sus sesiones de soporte vigentes? · **Bloquea:** no · **Se resuelve con:**
  Spec §1.5 RF-14 y RF-17.

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para `impersonate` y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Si un ingreso de soporte cuenta como «último ingreso» de la empresa en la consola (RF-15): la Spec no lo dice; esta RF
  no toca `lastLoginAt`.
