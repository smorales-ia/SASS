# Spec · tarea 64 · RF-51 · Segundo factor (bloque 3 «ingreso con Google y segundo factor»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, `· solo RF-51`, bloque 3 de 7)

## 1. Objetivo
Cada persona de una empresa puede activar en Seguridad un segundo factor TOTP con 10 códigos de respaldo; con él activo,
entrar pide el código después de la contraseña. Un admin puede exigirlo a toda su empresa (quien no lo tiene lo inscribe
al entrar) y quitar el de otra persona, que queda en la bitácora y le llega por correo. Sube la seguridad de las cuentas
de las empresas con las mismas piezas que ya usan los operadores (RF-14).

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-51** (fila 165, leída por el mapa: `| RF-51 |` «Def.» 165 (§1.11); sin ⚠). Fuente de todo el SÍ.
- Spec §1.5 · RF-14 (las «mismas piezas»: TOTP RFC 6238 SHA-1, 6 dígitos, 30 s, ventana ±1, secreto de 20 bytes cifrado
  con AES-256-GCM y llave derivada por HKDF, código ya usado rechazado, códigos de respaldo de un solo uso). Código medido:
  `capabase_core/src/plataforma/totp.ts` (`totp`, `verifyTotp`, `base32Encode`, `encryptSecret`, `decryptSecret`) y
  `capabase_core/src/plataforma/operadores.ts:85-90` (códigos de respaldo de 16 caracteres base32 en grupos de 4, con
  hash SHA-256; `challenge` firmado de 5 minutos con huella del último paso y de los códigos, `:231-280`).
- Spec §1.3 · RF-04 (sesión en `sesiones`, cookie de 14 días, `capabase_core/src/auth/sesiones.ts`) · RF-05 (intentos en
  `intentos` con clave correo + IP, 8 fallos en 15 min, 429 «Demasiados intentos. Espera unos minutos y vuelve a
  intentar.», `capabase_core/src/auth/intentos.ts`) · RF-06 y RF-08 (crear cuenta y aceptar invitación abren sesión).
- Spec §1.11 · RF-50 (fila 164): «RN-08 y RF-51 se mantienen»: entrar con Google también pide el código (ver §3 NO).
- Spec §1.4 · RF-13 (cuenta suspendida; `capabase_core/src/plataforma/solo-lectura.ts`) · Spec §1.1 · RN-06 (textos
  fijos sobrios) · RN-01 (lo ajeno responde 404).
- Spec §1.7 · RF-29 / RF-30 (catálogo y textos de avisos: `capabase_core/src/avisos/catalogo.ts`, `avisos/textos.ts`;
  #63 ya sumó eventos fuera de la tabla de RF-30, con el mismo patrón).
- Código medido (FA-48, esta vuelta): no existe segundo factor para usuarios. `POST auth/login` crea la sesión de una vez
  (`capabase_core/src/engine/capabase.ts:421-439`); `User` y `PublicUser` en `capabase_core/src/types.ts:485-504`
  (`PublicUser` = `User` sin `passwordHash` ni `preferenciasAvisos`: un campo nuevo de `User` sale en `auth/me`, `team` y
  `org/export` si no se quita, `capabase.ts:387-390` y `:1590`); `PATCH settings` mezcla el cuerpo en `org.settings` y
  anota «ajustes cambiados» (`capabase.ts:611-628`); la sesión de soporte responde 403 a toda mutación
  (`capabase_core/src/api/handler.ts:539`). Pantallas: `capa_estructura_sass/src/acceso/paginas.tsx:60-75` (Entrar),
  `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` (solo «Sesiones activas»),
  `capa_estructura_sass/src/componentes/configuracion/seccion-equipo.tsx:280-339` (menú de cada miembro). Piezas de UI de
  RF-14 que se reutilizan: `capa_estructura_sass/src/plataforma/codigo-qr.tsx` (`CodigoQr`),
  `capa_estructura_sass/src/plataforma/comunes.tsx:146` (`BotonCopiar`), `capa_estructura_sass/src/plataforma/entrar-operador.tsx`
  y `alta-operador.tsx` (textos del paso del código y de los códigos de respaldo).
- RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de escribir) · RO-106 (sin colecciones nuevas: el segundo factor
  vive en el registro de `users`) · RO-99 (pruebas que cuentan eventos de aviso y rutas, listadas en §4) · RO-86 (datos
  inventados). ADR-002 (todo en el núcleo y el paquete; los nichos no cambian) · ADR-010 (confirmación antes de quitar).
- Issue #64, Notas (`issue.md:16`): «Reutiliza `plataforma/totp.ts` para RF-51»; «Páginas y formularios nuevos con los
  componentes de `@capabase/estructura` y a 375 px sin desborde»; «Lo que la Spec no dice se resuelve con el supuesto más
  simple, escrito en la spec». Pedido: sin adjuntos. Sin «Respuestas».
- Skills: `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`; §Mensajes; §Regla D) · `stack-app` (primitivas
  de `capa_estructura_sass/src/ui/`, colores del tema, 375 px, teclado).

## 3. Alcance
**SÍ**
- Activar en Seguridad (persona con sesión, cualquier rol): `POST auth/totp/setup` → `{ secret, otpauth }` con un secreto
  nuevo de 20 bytes (base32) que queda **pendiente** en el registro de la persona, solo cifrado; `POST auth/totp/enable
  { code }` con un código válido de ese secreto lo deja activo y responde `{ backupCodes }`: 10 códigos de un solo uso,
  guardados solo con hash (RF-51 · RF-14). Con el factor ya activo, `setup` responde 409.
- El TOTP y el cifrado usan `capabase_core/src/plataforma/totp.ts` (sin copiar su código); los códigos de respaldo, el mismo
  formato y hash que los de los operadores (issue, Notas · RF-51 «mismas piezas de RF-14»).
- Nada del segundo factor sale del servidor salvo un booleano: `PublicUser.segundoFactor` (`true`/`false`) en `auth/me`,
  `team`, `auth/login` y `personas.json` de `org/export`; nunca el secreto, el pendiente ni los hashes.
- Entrar con el factor activo: `POST auth/login` con la contraseña correcta responde 200
  `{ segundoFactor: "codigo", challenge }` sin cookie ni sesión; `POST auth/login/totp { challenge, code }` (código TOTP o de
  respaldo) crea la sesión con la misma cookie de `auth/login` y responde la sesión. El `challenge` vence a los 5 minutos y
  sirve una vez (RF-51 «entrar … pide el código» · RF-14).
- Los fallos del código cuentan en `intentos` con la misma clave que la contraseña (correo + IP, RF-05): 8 fallos en 15
  minutos bloquean con el 429 de RF-05; un ingreso completo limpia la clave.
- La bitácora de la empresa anota «inicio de sesión» solo cuando se crea la sesión (después del código).
- Exigir a toda la empresa: `PATCH settings { exigirSegundoFactor: true|false }` solo admin (ya lo exige
  `updateSettings`); con `true`, `POST auth/login` de quien no tiene factor responde 200
  `{ segundoFactor: "inscribir", challenge, secret, otpauth }` y `POST auth/login/totp { challenge, code }` con un código
  de ese secreto activa el factor, crea la sesión y responde la sesión con `backupCodes` (RF-51 «quien no lo tenga lo
  inscribe al entrar»).
- Quitar el de otra persona: `DELETE team/:id/totp`, solo admin, persona de su empresa: borra secreto, pendiente y códigos;
  anota en la bitácora de la empresa la acción «segundo factor quitado» con el correo de la persona y emite el aviso
  `segundo_factor_quitado` (solo correo, a la persona, no apagable) (RF-51).
- Cuatro filas nuevas en `RUTAS`: `POST auth/login/totp` (pública), `POST auth/totp/setup`, `POST auth/totp/enable` y
  `DELETE team/:id/totp` (con sesión), con su caso en la prueba de aislamiento (RO-118).
- SDK (`capabase_core/src/client.ts`): `api.login` devuelve la sesión o el paso del segundo factor; `api.loginTotp`,
  `api.totpSetup`, `api.totpEnable`, `api.removeMemberTotp`.
- Pantalla Entrar: tras la contraseña, el paso del código (con «Usar un código de respaldo») y, si la empresa lo exige,
  la inscripción con QR, clave, primer código y los 10 códigos de respaldo antes de seguir.
- Pantalla Seguridad: tarjeta «Segundo factor» con su estado, activar (QR, clave, primer código, 10 códigos) y, solo para
  un admin, el interruptor «Exigir segundo factor a toda la empresa».
- Pantalla Equipo: para un admin, en el menú de otro miembro con factor activo, «Quitar segundo factor» con confirmación
  (ADR-010).
- `capabase_core/docs/PRIVACIDAD.md`: la fila «Personas» y la lista de la bitácora nombran el segundo factor (secreto
  cifrado, huellas de los códigos, «segundo factor quitado»).

**NO**
- Entrar con Google y su paso por el segundo factor: la vuelta de Google llama al mismo paso de esta RF (→ #64 RF-50,
  bloque 3 · Spec §1.11 RF-50 «RN-08 y RF-51 se mantienen»). Aquí no se crea ninguna ruta de Google.
- Elegir el tiempo de inactividad en Seguridad (→ #64 RF-52, bloque 2 · Spec §1.11 RF-52).
- Límite por IP de RF-47 (→ #64 RF-47, bloque 2 · Spec §1.11): aquí solo la clave correo + IP de RF-05.
- Desactivar el propio factor, regenerar los códigos de respaldo o ver cuántos quedan: la Spec no lo pide (§8).
- Pedir el segundo factor al aceptar una invitación o al crear cuenta: esas rutas siguen abriendo la sesión como hoy (S4).
- Cerrar las sesiones abiertas al activar, exigir o quitar el factor.
- Cambiar el TOTP, el alta o el ingreso de los operadores (`plataforma/…`): `operadores.ts` solo puede cambiar para tomar de
  `totp.ts` las piezas de los códigos de respaldo, sin cambiar su comportamiento ni sus pruebas.
- Una colección nueva, una dependencia nueva o tocar `capausuario_nicho_*/` (las páginas del nicho ya montan Entrar,
  Seguridad y Equipo del paquete).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/segundo-factor.ts` | crear | inscribir (pendiente), confirmar, `challenge` de 5 min, verificar TOTP o respaldo, quitar; usa `plataforma/totp.ts` |
| `capabase_core/src/plataforma/totp.ts` | modificar | solo si se exportan desde aquí la generación y el hash de los códigos de respaldo (cantidad por parámetro) |
| `capabase_core/src/plataforma/operadores.ts` | modificar | solo si pasa a usar esas piezas de `totp.ts`; mismo comportamiento (8 códigos) |
| `capabase_core/src/engine/capabase.ts` | modificar | `login` devuelve el paso; `publicUser` con `segundoFactor` booleano y sin los datos del factor; quitar el de otra persona; etiqueta del ajuste |
| `capabase_core/src/api/handler.ts` | modificar | las 4 rutas; la cookie de sesión solo cuando hay sesión |
| `capabase_core/src/api/rutas.ts` | modificar | 4 filas |
| `capabase_core/src/types.ts` | modificar | datos del factor en `User`, `PublicUser.segundoFactor`, `OrgSettings.exigirSegundoFactor?`, tipo del paso |
| `capabase_core/src/client.ts` | modificar | `login` con el paso; `loginTotp`, `totpSetup`, `totpEnable`, `removeMemberTotp` |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `segundo_factor_quitado` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `segundo_factor_quitado` (usuario, solo correo, no apagable) |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | fila «Personas» y lista de la bitácora |
| `capabase_core/test/segundo-factor.test.ts` | crear | C1–C15 y C17 |
| `capabase_core/test/aislamiento.test.ts` | modificar | listas de rutas y caso de `DELETE team/:id/totp` (C18, RO-118) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | lista de eventos con `segundo_factor_quitado` (RO-99) |
| `capabase_core/test/avisos-textos.test.ts` | modificar | lista de eventos y texto (C16, RO-99) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | cuentas de eventos (19 → 20) y de bloqueados (RO-99) |
| `capabase_core/test/client-acceso.test.ts` | modificar | C19 |
| `capa_estructura_sass/src/acceso/form-segundo-factor.tsx` | crear | paso del código y de la inscripción al entrar |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `PaginaEntrar` pasa al paso del segundo factor |
| `capa_estructura_sass/src/acceso/index.ts` | modificar | exporta el formulario nuevo |
| `capa_estructura_sass/src/acceso/paginas.test.tsx` | modificar | C20–C22 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-segundo-factor.tsx` | crear | tarjeta «Segundo factor» |
| `capa_estructura_sass/src/componentes/configuracion/index.ts` | modificar | exporta la tarjeta |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` | modificar | monta la tarjeta con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` | modificar | C23–C25 y los simulados nuevos del SDK |
| `capa_estructura_sass/src/componentes/configuracion/seccion-equipo.tsx` | modificar | «Quitar segundo factor» en el menú del miembro |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.tsx` | modificar | `segundoFactor` del miembro y `api.removeMemberTotp` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` | modificar | C26 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/64/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos de todos los casos del núcleo: empresa «Estudio Prueba» con `admin@prueba.test` (admin) y
`editor@prueba.test` (editor), contraseña `clave-de-prueba`; segunda empresa «Otra Prueba» con `otro@prueba.test` (admin).
Llamadas por `createHandlers(app)` con `Request` estándar; el código TOTP se calcula en la prueba con `totp` de
`capabase_core/src/plataforma/totp.ts` sobre el `secret` recibido (`base32Decode`).

- **C1** · Dado `editor@prueba.test` con sesión y sin factor · Cuando llama `POST auth/totp/setup` · Entonces responde 200
  con `secret` (32 caracteres de `[A-Z2-7]`) y `otpauth` que empieza con `otpauth://totp/` y contiene `secret=<secret>`,
  `issuer=` y `digits=6`; `GET auth/me` sigue con `user.segundoFactor === false`; el registro de `users` de la persona no
  contiene el texto `<secret>` (`JSON.stringify` del registro)
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C1 · setup deja un secreto pendiente y cifrado»
- **C2** · Dado C1 · Cuando llama `POST auth/totp/enable { code }` con el código del instante actual · Entonces responde 200
  con `backupCodes`: 10 textos distintos que cumplen `/^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/`; `GET auth/me` responde
  `user.segundoFactor === true`; `JSON.stringify` del registro de `users` no contiene `<secret>` ni ninguno de los 10 códigos
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C2 · enable activa el factor y entrega 10 códigos»
- **C3** · Dado C1 · Cuando llama `POST auth/totp/enable { code: "000000" }` (código que no es el del secreto), y aparte otra
  persona sin `setup` previo llama `enable` con cualquier código · Entonces las dos responden 400 «El código no es válido.
  Revisa tu app de autenticación y vuelve a intentar.» y `user.segundoFactor` sigue `false`
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C3 · enable con código errado o sin setup»
- **C4** · Dado `editor@prueba.test` con el factor activo · Cuando llama `POST auth/totp/setup` · Entonces responde 409 «El
  segundo factor ya está activo.» y un ingreso posterior con un código del secreto original entra (C6–C7)
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C4 · setup con el factor activo»
- **C5** · Dado `editor@prueba.test` con el factor activo · Cuando el admin llama `GET team`, el editor `GET auth/me` y el
  admin `GET org/export` · Entonces el miembro tiene `segundoFactor: true` en las tres (en `personas.json` del zip) y ninguna
  de las tres respuestas, como texto, contiene el secreto cifrado guardado ni un hash de código de respaldo
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C5 · solo sale el booleano»
- **C6** · Dado `editor@prueba.test` con el factor activo · Cuando llama `POST auth/login` con su contraseña correcta ·
  Entonces responde 200 con `segundoFactor: "codigo"` y un `challenge` de texto, sin cabecera `Set-Cookie`; la colección
  `sesiones` no suma registros y la bitácora de la empresa no suma «inicio de sesión»
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C6 · la contraseña sola no abre sesión»
- **C7** · Dado C6 · Cuando llama `POST auth/login/totp { challenge, code }` con el código del instante actual · Entonces
  responde 200 con `user.email === "editor@prueba.test"` y `Set-Cookie` con la cookie de sesión del pack y `Max-Age=1209600`;
  `GET auth/me` con esa cookie responde 200; la bitácora suma exactamente 1 «inicio de sesión»
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C7 · el código abre la sesión»
- **C8** · Dado `editor@prueba.test` con el factor activo y sus 10 códigos de C2 · Cuando entra con el primer código de
  respaldo en `auth/login/totp`, y luego hace otro `auth/login` y usa ese mismo código · Entonces el primero responde 200 y el
  segundo 401 «El código no es válido. Revisa tu app de autenticación y vuelve a intentar.»
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C8 · código de respaldo de un solo uso»
- **C9** · Dado un ingreso completado con el código TOTP de un paso · Cuando hace otro `auth/login` y manda el mismo código
  dentro del mismo paso de 30 s · Entonces responde 401 «El código no es válido. Revisa tu app de autenticación y vuelve a
  intentar.»
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C9 · código TOTP ya usado»
- **C10** · Dado un `challenge` de C6 · Cuando se manda (a) tras 6 minutos con un código válido (reloj simulado), (b) con un
  carácter cambiado, (c) por segunda vez después de un ingreso completo con él · Entonces las tres responden 401 «Tu sesión
  terminó. Vuelve a entrar.»; y `GET auth/me` con el `challenge` como `Authorization: Bearer` responde 401
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C10 · challenge vencido, alterado o gastado»
- **C11** · Dado `editor@prueba.test` con el factor activo · Cuando, desde la IP `203.0.113.7`, manda 8 códigos errados en
  `auth/login/totp` (cada uno con un `challenge` nuevo) · Entonces el 9.º intento con el código correcto y un
  `POST auth/login` con la contraseña correcta desde esa IP responden 429 «Demasiados intentos. Espera unos minutos y vuelve
  a intentar.»
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C11 · los códigos errados cuentan en intentos»
- **C12** · Dado «Estudio Prueba» sin `exigirSegundoFactor` · Cuando el admin llama `PATCH settings { exigirSegundoFactor: true }`
  y el editor llama `PATCH settings { exigirSegundoFactor: false }` · Entonces el del admin responde 200 y `GET settings`
  trae `settings.exigirSegundoFactor === true`; el del editor responde 403 «Tu rol no permite esta acción» y el valor sigue
  `true`
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C12 · solo un admin exige el factor»
- **C13** · Dado C12 (exigido) y `editor@prueba.test` sin factor · Cuando llama `POST auth/login` con su contraseña y luego
  `POST auth/login/totp { challenge, code }` con el código del `secret` recibido · Entonces el login responde 200
  `{ segundoFactor: "inscribir", challenge, secret, otpauth }` sin `Set-Cookie`; el segundo responde 200 con `Set-Cookie` de
  sesión y `backupCodes` de 10 textos; un `auth/login` siguiente responde `segundoFactor: "codigo"`
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C13 · inscribir al entrar cuando la empresa lo exige»
- **C14** · Dado «Estudio Prueba» sin exigir y `editor@prueba.test` sin factor · Cuando llama `POST auth/login` con su
  contraseña · Entonces responde 200 con `Set-Cookie` de sesión y un cuerpo con `user` y sin `challenge` (como antes de esta
  tarea)
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C14 · sin factor ni exigencia, entrar no cambia»
- **C15** · Dado `editor@prueba.test` con el factor activo · Cuando `admin@prueba.test` llama `DELETE team/<id del editor>/totp`
  · Entonces responde 200 `{ ok: true }`; `GET team` trae al editor con `segundoFactor: false`; su siguiente `auth/login`
  responde con sesión y sin `challenge`; la bitácora de la empresa suma 1 entrada con `action` «segundo factor quitado»,
  `by` `admin@prueba.test` y `detail` `editor@prueba.test`; la colección `avisos` suma 1 registro con evento
  `segundo_factor_quitado`, la persona del editor y canal `correo`
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C15 · un admin quita el factor de otra persona»
- **C16** · Dado el catálogo de avisos · Cuando se lee la entrada `segundo_factor_quitado` · Entonces tiene destinatarios
  `usuario`, canales `["correo"]`, `apagable: false`, asunto «Quitaron tu segundo factor» y cuerpo «Un administrador de
  {empresa} quitó el segundo factor de tu cuenta en {producto} el {fecha}. Puedes volver a activarlo en Seguridad.»
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C16 · texto de segundo_factor_quitado»
- **C17** · Dado `editor@prueba.test` con el factor activo · Cuando (a) el editor llama `DELETE team/<id del admin>/totp`,
  (b) el admin llama `DELETE team/<su propio id>/totp`, (c) `otro@prueba.test` llama `DELETE team/<id del editor>/totp`,
  (d) el admin la llama sobre una persona sin factor · Entonces (a) 403 «Tu rol no permite esta acción», (b) 400 «No puedes
  quitar tu propio segundo factor», (c) 404 «La persona no existe», (d) 200 sin entrada nueva en la bitácora ni en `avisos`;
  tras (a)–(c) el editor sigue con `segundoFactor: true`
  · **Verifica:** `capabase_core/test/segundo-factor.test.ts` › «C17 · quitar: rol, a sí mismo, otra empresa y sin factor»
- **C18** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `POST auth/login/totp` está en
  `PUBLICAS_PERMITIDAS`; `POST auth/totp/setup`, `POST auth/totp/enable` y `DELETE team/:id/totp` están en la lista con
  sesión; y la matriz llama `DELETE team/<id de una persona de A>/totp` con la sesión de B y recibe 404; los casos que ya
  existían siguen en verde
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C18 · rutas del segundo factor en la matriz»
- **C19** · Dado `fetch` simulado · Cuando se llaman `api.loginTotp("ch_1", "123456")`, `api.totpSetup()`,
  `api.totpEnable("123456")` y `api.removeMemberTotp("usr_1")` · Entonces las peticiones son, en orden,
  `POST /api/auth/login/totp` con cuerpo `{"challenge":"ch_1","code":"123456"}`, `POST /api/auth/totp/setup`,
  `POST /api/auth/totp/enable` con `{"code":"123456"}` y `DELETE /api/team/usr_1/totp`
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C19 · SDK del segundo factor»
- **C20** · Dado Entrar con `api.login` que resuelve `{ segundoFactor: "codigo", challenge: "ch_1" }` · Cuando la persona
  envía correo y contraseña · Entonces se ve el título «Código de tu app de autenticación» y el campo «Código de 6 dígitos»;
  al escribir `123456` y pulsar «Entrar», mientras `api.loginTotp` no resuelve el botón está deshabilitado con el texto
  «Verificando…»; al resolver, se llama `api.loginTotp("ch_1", "123456")` y `router.replace` con el destino de siempre; el
  enlace «Usar un código de respaldo» cambia al campo «Código de respaldo»
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C20 · paso del código al entrar»
- **C21** · Dado C20 con `api.loginTotp` que rechaza `ApiError(401, "El código no es válido. Revisa tu app de autenticación y
  vuelve a intentar.")` · Cuando la persona envía el código · Entonces se ve ese texto junto al formulario, el botón «Entrar»
  vuelve a estar habilitado y `router.replace` no se llamó
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C21 · código errado al entrar»
- **C22** · Dado Entrar con `api.login` que resuelve `{ segundoFactor: "inscribir", challenge: "ch_2", secret:
  "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", otpauth: "otpauth://totp/Prueba:editor%40prueba.test?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Prueba" }`
  · Cuando la persona escribe `123456` en «Primer código de tu app» y pulsa «Confirmar», y `api.loginTotp` resuelve con 10
  `backupCodes` · Entonces antes se ven el texto «Escanea el código con tu app de autenticación. Si no puedes escanearlo,
  escribe la clave a mano.» y la clave en grupos de 4; después, la lista con `aria-label` «Códigos de respaldo» con los 10
  códigos, el texto «Guárdalos en un lugar seguro: cada uno sirve una vez.», y `router.replace` se llama solo al pulsar «Ya
  los guardé, continuar»
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C22 · inscribir al entrar»
- **C23** · Dado Seguridad con `api.me` de un editor con `segundoFactor: false` · Cuando pulsa «Activar segundo factor»,
  luego escribe `123456` en «Primer código de tu app» y pulsa «Confirmar» · Entonces la tarjeta «Segundo factor» muestra
  «No activo» al inicio; en vuelo los botones dicen «Preparando…» y «Confirmando…» y están deshabilitados; se llaman
  `api.totpSetup()` y `api.totpEnable("123456")`; al final se ven la lista «Códigos de respaldo» con los 10 códigos y el
  estado «Activo»; el interruptor «Exigir segundo factor a toda la empresa» no aparece
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C23 · activar el segundo factor»
- **C24** · Dado C23 con `api.totpEnable` que rechaza `ApiError(400, "El código no es válido. Revisa tu app de autenticación
  y vuelve a intentar.")` · Cuando pulsa «Confirmar» · Entonces se ve ese texto junto al formulario, «Confirmar» vuelve a
  estar habilitado y el estado sigue «No activo»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C24 · código errado al activar»
- **C25** · Dado Seguridad con `api.me` de un admin y `org.settings` sin `exigirSegundoFactor` · Cuando activa el interruptor
  «Exigir segundo factor a toda la empresa» · Entonces se llama `api.updateSettings({ exigirSegundoFactor: true })`; en vuelo
  el interruptor está deshabilitado y se ve «Guardando…»; al resolver queda activado; si rechaza con
  `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, se ve ese texto y el
  interruptor vuelve a desactivado y habilitado
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C25 · un admin exige el segundo factor»
- **C26** · Dado Equipo de un admin con «Persona Prueba» (`segundoFactor: true`) y «Otra Persona» (`segundoFactor: false`) ·
  Cuando abre el menú de «Persona Prueba», elige «Quitar segundo factor» y confirma · Entonces el diálogo tiene el título
  «Quitar el segundo factor de Persona Prueba» y el botón «Quitar segundo factor», que en vuelo dice «Quitando…»
  deshabilitado; se llama `api.removeMemberTotp(<id>)` y `toast.success("Quitamos el segundo factor de Persona Prueba")`; el
  menú de «Otra Persona» no tiene «Quitar segundo factor»; con `api.removeMemberTotp` que rechaza `ApiError(403, "Tu rol no
  permite esta acción")`, ese texto se ve en la pantalla y no hay `toast.success`
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C26 · quitar el segundo factor de un miembro»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en `users` (secreto pendiente y activo, solo cifrados; hashes de códigos), en `orgs.settings`
  (`exigirSegundoFactor`), en `intentos`, en la bitácora de la empresa y en `avisos` (un correo real si hay proveedor de
  correo: en las pruebas, correo simulado). Quitar el factor es irreversible para ese secreto (la persona vuelve a
  inscribirse): pide confirmación (C26). No hay orquestador ni colección nueva.
- **Riesgo de seguridad:** el secreto TOTP y los códigos nunca en claro en la base ni en una respuesta salvo al inscribir
  (C1, C2, C5); el `challenge` no es una sesión (C10); los códigos errados cuentan en `intentos` (C11). Rotar
  `SESSION_SECRET` deja ilegibles los secretos inscritos (igual que en RF-14): la persona entra con un código de respaldo o
  un admin le quita el factor.
- **Nivel esperado: alto** — `capabase_core/src/auth/**`, `src/api/**` y `src/engine/**` son riesgo alto por la skill
  `reglas-proyecto`; no toca configuración de despliegue, middleware ni `package.json`.
- **Móvil (stack-app):** a 375 px la clave, el QR y la lista de códigos no desbordan en horizontal (la lista en una columna
  bajo 360 px, como `alta-operador.tsx:70`); lo miran el revisor-ui y las fotos del PR, no un test.
- **S1** · `POST auth/login` responde 200 con `{ segundoFactor, challenge, … }` en vez de un código de error cuando falta el
  código: así lo hace el ingreso del operador (`operadores.ts:222-233`, `challenge` 200) · issue «supuesto más simple».
- **S2** · El `challenge` dura 5 minutos y se gasta con cualquier ingreso, como el de RF-14 (`operadores.ts:52, 81-82`).
- **S3** · El secreto de la inscripción (en Seguridad o al entrar) queda pendiente en el registro de la persona y un `setup`
  nuevo lo reemplaza; así no hace falta un token más.
- **S4** · Aceptar una invitación y crear cuenta abren la sesión como hoy; la exigencia se aplica en el siguiente
  `auth/login` (RF-51 «lo inscribe al entrar»; RF-08 y RF-06 no cambian).
- **S5** · Quitar el factor de otra persona sigue disponible con la cuenta suspendida, como quitar personas (RF-13 deja fuera
  «quitar miembros»; es una medida de seguridad), y no cierra sus sesiones.
- **S6** · Textos nuevos que la Spec no fija (issue, Notas: «supuesto más simple, escrito en la spec»): 409 «El segundo
  factor ya está activo.»; 400 «No puedes quitar tu propio segundo factor»; acción de bitácora «segundo factor quitado»;
  aviso de C16; pantalla: «Segundo factor», «Activo», «No activo», «Activar segundo factor», «Preparando…», «Confirmar»,
  «Exigir segundo factor a toda la empresa», «Ya los guardé», «Ya los guardé, continuar», «Quitar segundo factor», «Quitar
  el segundo factor de {nombre}», «Quitamos el segundo factor de {nombre}». Los demás se reutilizan del núcleo y de las
  pantallas del operador (código errado, sesión terminada, 429, «Código de 6 dígitos», «Código de respaldo», «Usar un código
  de respaldo», «Escanea el código…», «Guárdalos en un lugar seguro…», «Primer código de tu app», «Verificando…»,
  «Confirmando…», «Quitando…», «Guardando…»).
- **S7** · El ajuste del registro de «ajustes cambiados» se rotula «segundo factor obligatorio» en `SETTING_LABELS`.

## 7. Preguntas abiertas
- P1 · ¿Aceptas los textos nuevos de S6 (incluido el correo de C16)? · **Bloquea:** no · **Se resuelve con:** Spec §1.11
  RF-51 no fija textos; RN-06 pide textos fijos; issue Notas «supuesto más simple».
- P2 · ¿Una persona debe poder desactivar su propio segundo factor o regenerar sus códigos de respaldo? Hoy queda fuera (solo
  un admin puede quitarlo) · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-51 (solo «activar» y «quitar el de otra
  persona»).
- P3 · Para RF-50 y el bloque de integración: la vuelta de Google debe terminar en el mismo paso de esta RF
  (`segundoFactor: "codigo"|"inscribir"` y `POST auth/login/totp`) · **Bloquea:** no · **Se resuelve con:** Spec §1.11
  RF-50 «RN-08 y RF-51 se mantienen»; `01-spec-RF-50.md` e `01-spec-INT-1.md` de esta tanda.

## 8. Fuera de la Spec
- Desactivar el propio factor, regenerar códigos de respaldo y ver cuántos quedan (P2).
- Pedir el segundo factor al aceptar una invitación o al crear la cuenta (S4).
- Cerrar sesiones al activar, exigir o quitar el factor.
