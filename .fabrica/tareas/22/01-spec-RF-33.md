# Spec · tarea 22 · RF-33 · Secuencia de correos de bienvenida (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 5 «bienvenida» (RF-31, RF-32, RF-33; no base) · esta spec cubre solo RF-33 · **rehecha con las
  «Respuestas» de smorales-ia** (`issue.md` §Respuestas, 06-12): RF-33 · P1–P6, INT-1 · P1, RF-31 · P2 y la regla común de
  suspensión (`issue.md:21`).

## 1. Objetivo
Quien crea una cuenta recibe el aviso `bienvenida` en ese momento. Después, la tarea diaria `bienvenida` deja las marcas
de los pasos hechos y manda a cada admin, con su nombre, el recordatorio del día 3 si la empresa aún no genera un
documento; la tarea diaria `prueba` avisa 3 días antes del fin de la prueba, cierra la prueba vencida (cuenta suspendida en
solo lectura) y emite `prueba_terminada`. Es lógica del núcleo; la reciben la persona que crea la cuenta y los admins de la
empresa (app y correo).

## 2. Contexto (fuentes)
- **RF-33** (Spec §1.8, línea 129): eventos `bienvenida` (al crear la cuenta), `bienvenida_recordatorio` (día 3 sin trabajo
  generado), `prueba_por_terminar` (3 días antes) y `prueba_terminada`, emitidos por la tarea `bienvenida` y la tarea
  `prueba`. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md:81`).
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): textos y destinatarios de los cuatro eventos, ya en
  `capabase_core/src/avisos/textos.ts:27-58` y en el catálogo `capabase_core/src/avisos/catalogo.ts:40-47` (medido:
  `bienvenida` → `usuario`; los otros tres → `admins`; los cuatro por app y correo; `prueba_terminada` no apagable).
- **RF-25 · RF-29** (Spec §1.7): `avisos.emitir(evento, datos)` con clave evento + empresa + persona + período
  (`capabase_core/src/avisos/avisos.ts:116-156`); para `admins` hoy arma un solo texto y lo manda a todos los admins (`:174-175`).
- **RF-28** (Spec §1.7): `prueba` y `bienvenida` son tareas diarias. `01-spec-RF-28.md` (rehecha) deja el único cierre de
  prueba en `cerrarPruebas({ store, suscripciones }, ahora)` → `{ suspendidas }` de `capabase_core/src/tareas/prueba.ts`
  (líneas 78-82 y 127), la clase `Tareas` con los cuerpos conectados en `engine/capabase.ts` (línea 135) y deja a esta RF
  cambiar la entrada `prueba` y dar cuerpo a `bienvenida` (§3 NO, líneas 106-109).
- **RF-31** (Spec §1.8): `01-spec-RF-31.md` (rehecha) crea en `capabase_core/src/bienvenida/estado.ts`
  `tieneTrabajoGenerado(store, orgId)` («marca o cálculo», líneas 58-60) y `marcarPasosHechos(store, orgId)` (líneas 62-65),
  y el tipo `Org.bienvenida` con `equipoHecho?` y `primerTrabajoHecho?` (línea 80); su §3 NO (líneas 85-87) deja a esta RF
  llamarlas desde la tarea `bienvenida`.
- **RF-11 · RF-13** (Spec §1.4): `suspendida` con motivo `fin_prueba`; `CAPABASE_DIAS_PRUEBA` (14 por omisión); suspendida =
  solo lectura. **RN-02** (Spec §1.1): nada se borra por fin de la prueba. **RN-06** (textos fijos) · **RN-09** (sin correo
  el sistema funciona igual). **RF-35** (Spec §1.9): rutas `/bienvenida` y `/configuracion/plan`.
- **ADR-034** (capa estructural propia) · **ADR-002** (todo en el núcleo) · **ADR-010** (dato ausente sale `______`).
- **Respuestas** (`issue.md` §Respuestas), todas aplicadas:
  RF-33 · P1 (`issue.md:64`: archivo `tareas/tareas.ts`; un solo cierre, el de RF-28; `prueba` llama a `bienvenida/secuencia.ts`
  que emite el aviso previo, llama al cierre y emite `prueba_terminada` con `detalle: { suspendidas }`; cada corrida emite
  `prueba_terminada` a toda `suspendida (fin_prueba)` con `pruebaHasta` en los últimos 7 días, período = `pruebaHasta`) ·
  P2 (`:65`, solo `prueba_terminada`, sin `cuenta_suspendida`; también `:21` y `:40`) · P3 (`:66` = RF-31 · P2, `:57`) ·
  P4 (`:67`, un recordatorio por admin con su nombre; `emitir` con `admins` y `datos.uid` limita a ese admin) · P5 (`:68`,
  ventana `createdAt + 72 h ≤ ahora < createdAt + 7 días`, período «dia3») · P6 (`:69`, «1 día» en `armarTexto`) ·
  INT-1 · P1 (`:70`, marcas que escribe solo la tarea diaria `bienvenida`) · demás supuestos aceptados (`:73`).
- Código medido (FA-48), 06-12: nada en `capabase_core/src` emite `bienvenida`, `bienvenida_recordatorio`,
  `prueba_por_terminar` ni `prueba_terminada` (Grep `emitir\(`: solo `contrasena_cambiada`, `invitacion`,
  `recuperar_contrasena`, `verificar_correo`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso`; ninguno a
  `admins` con `uid`). `Capabase.register` (`engine/capabase.ts:309-314`) crea la cuenta y espera `verificacion.enviar`, que
  no lanza (`cuentas/verificacion.ts:45-52`); la cuenta demo usa `createAccount` sin `register` (`:244`). `diasPrueba()` de
  `plataforma/suscripciones.ts:21` no está exportada; `Suscripciones` es privada en el motor (`capabase.ts:146`). El botón del
  correo de estos eventos es «Abrir {producto}» (`avisos/correo.ts:108-119`). No existen `capabase_core/src/bienvenida/` ni
  `capabase_core/src/tareas/`.
- Hermanas: `01-spec-RF-23.md` y `01-spec-RF-32.md` dejan a esta RF la secuencia de bienvenida y los avisos de la prueba;
  `01-spec-RF-28.md` y `01-spec-RF-31.md`, lo citado arriba. Todo está en el SÍ.

## 3. Alcance
**SÍ**
- Al crear la cuenta con `POST auth/register`: emitir `bienvenida` a la persona que la crea con `{nombre}` (su nombre),
  `{empresa}`, `{dias}` (días de prueba de `CAPABASE_DIAS_PRUEBA`, 14 si falta) y `{enlace}` = `CAPABASE_APP_URL` +
  `/bienvenida`, después del correo de verificación. Un error al emitirlo no hace fallar el registro: va a `console.error`
  sin el correo de la persona.
- `capabase_core/src/bienvenida/secuencia.ts` exporta `tareaBienvenida(deps, ahora)` (`deps = { store, avisos }`) y
  `tareaPrueba(deps, ahora)` (`deps = { store, avisos, suscripciones }`) → `{ suspendidas: <n> }`.
- `tareaBienvenida`: por cada empresa, llama a `marcarPasosHechos(store, orgId)` de RF-31; y si
  `createdAt + 72 h ≤ ahora < createdAt + 7 días` y `tieneTrabajoGenerado(store, orgId)` es `false`, emite
  `bienvenida_recordatorio` una vez por cada admin de la empresa con su `uid`, su `{nombre}`, `periodo: "dia3"` y `{enlace}` =
  `CAPABASE_APP_URL` + `/bienvenida`. · Respuestas RF-33 · P3, P4, P5 e INT-1 · P1.
- `tareaPrueba`, en este orden: (1) a cada empresa con suscripción en `prueba` y `pruebaHasta − 72 h ≤ ahora < pruebaHasta`,
  emite `prueba_por_terminar` a sus admins con `{dias}` (días restantes redondeados hacia arriba), `{empresa}`, `{fecha}`
  (día de `pruebaHasta` en America/Santiago con `formatDateLong`), `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan` y
  `periodo` = `pruebaHasta`; (2) llama a `cerrarPruebas({ store, suscripciones }, ahora)` de RF-28 y devuelve sus
  `{ suspendidas }`; (3) a cada suscripción `suspendida` con `suspendidaPor: "fin_prueba"` y `pruebaHasta` entre `ahora − 7 días`
  y `ahora`, emite `prueba_terminada` a sus admins con `{empresa}`, `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan` y
  `periodo` = `pruebaHasta`. · Respuesta RF-33 · P1.
- Al cerrar la prueba solo sale `prueba_terminada`: nunca `cuenta_suspendida`. Nada se borra (RN-02). · Respuesta RF-33 · P2.
- Las suscripciones `activa`, `pago_pendiente` y `suspendida` por otro motivo no reciben `prueba_por_terminar` ni
  `prueba_terminada` ni cambian. Una empresa sin suscripción recibe la de prueba desde ahora (`Suscripciones.deEmpresa`) y no
  se suspende en esa corrida.
- Las entradas `prueba` y `bienvenida` de la lista de tareas de RF-28 llaman a `tareaPrueba` y a `tareaBienvenida` con el
  `ahora` de la corrida; el `detalle` de `prueba` sigue `{ suspendidas: <n> }`. · Respuesta RF-33 · P1.
- `avisos.emitir`: con un evento de destinatarios `admins` y `datos.uid`, crea los avisos y manda el correo solo a ese admin;
  si `datos.uid` no es un admin de esa empresa, rechaza sin crear nada. Sin `datos.uid`, todo sigue igual. · Respuesta RF-33 · P4.
- `armarTexto` de `avisos/textos.ts`: cuando la plantilla trae «{dias} días» y `dias` vale el número 1, escribe «1 día». Las
  plantillas no cambian. · Respuesta RF-33 · P6.
- Ajustar las pruebas existentes que cuentan o recorren los correos tras `POST auth/register` (§4): el correo «Tu cuenta en
  Producto Prueba está lista» pasa a ser el segundo, tras «Confirma tu correo».

**NO**
- El endpoint `POST plataforma/tareas`, su Bearer, el candado, el resumen y la corrida al arrancar (→ #22 RF-28 · Spec §1.7;
  en el SÍ de `01-spec-RF-28.md`, líneas 48-75).
- El cierre de la prueba en sí (`cerrarPruebas` y el método de `Suscripciones` con la regla dentro del `update`) (→ #22 RF-28 ·
  Spec §1.7; `01-spec-RF-28.md` líneas 78-82). Esta RF no crea otro cierre ni toca `plataforma/suscripciones.ts`.
- `GET onboarding`, `skip`, `hide`, el cálculo de los pasos, `tieneTrabajoGenerado`, `marcarPasosHechos` y el tipo
  `Org.bienvenida` (→ #22 RF-31 · Spec §1.8; `01-spec-RF-31.md` §3 SÍ y §4). Aquí solo se llaman.
- `POST onboarding/sample-job` y `muestras` del pack (→ #22 RF-32 · Spec §1.8; en el SÍ de `01-spec-RF-32.md`).
- La mora, `pago_fallido`, `cuenta_reactivada` y la suspensión por impago con su `cuenta_suspendida` (→ #22 RF-23 · Spec §1.6;
  en el SÍ de `01-spec-RF-23.md`).
- El criterio «invitación anulada, corre la tarea, `limpieza` 8 días después, `equipo.hecho` sigue `true`» (→ #22 INT-1;
  lo pide `issue.md:70` «INT-1 suma un criterio»).
- Emitir `bienvenida` al crear la cuenta demo (`capabase.ts:244`) o al aceptar una invitación.
- Cambiar las plantillas de `TEXTOS_AVISOS`, el catálogo, `avisos/correo.ts` (botón), las preferencias o
  `Avisos.reintentar`.
- Pantallas, franjas, rutas nuevas en `capabase_core/src/api/**`, el SDK o una fila de bitácora al cerrar la prueba: la
  tanda es solo backend (`issue.md:17`) y RF-33 no los pide.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/secuencia.ts` | crear | Aviso `bienvenida` de una cuenta nueva; `tareaBienvenida(deps, ahora)` (marcas y recordatorio por admin); `tareaPrueba(deps, ahora)` (aviso previo, `cerrarPruebas`, `prueba_terminada` de los últimos 7 días); enlaces con `CAPABASE_APP_URL` |
| `capabase_core/src/engine/capabase.ts` | modificar | `register` emite `bienvenida` después de `verificacion.enviar` (error a `console.error` sin el correo); los cuerpos `prueba` y `bienvenida` de `tareas` llaman a `tareaPrueba` y `tareaBienvenida`; nada más |
| `capabase_core/src/tareas/tareas.ts` | modificar | Solo si RF-28 declaró ahí los cuerpos de las entradas: `prueba` y `bienvenida` llaman a las funciones de `secuencia.ts` |
| `capabase_core/src/avisos/avisos.ts` | modificar | `emitir`: destinatarios `admins` con `datos.uid` → solo ese admin; rechaza si no es admin de la empresa |
| `capabase_core/src/avisos/textos.ts` | modificar | `armarTexto`: «{dias} días» con `dias` = 1 → «1 día» |
| `capabase_core/test/bienvenida-secuencia.test.ts` | crear | Pruebas de C1..C25 (`MemoryStore`, correo doble, reloj fijo, sin red) |
| `capabase_core/test/verificacion.test.ts` | modificar | Solo las aserciones de correos tras `auth/register`: C1 (línea 121), C8 (líneas 227-229) y C9 (línea 253) suman el correo `bienvenida` |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | Solo C4 (líneas 307-342: 5 correos, «Tu cuenta en Producto Prueba está lista» en segundo lugar), C5 (líneas 348-349: los tokens salen de los correos con token) y C6 (líneas 391-396: el reintento también reenvía el correo `bienvenida` pendiente) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | Solo C13 (línea 220): los correos de Ana tras la suspensión se toman sin el de verificación ni el de `bienvenida` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes: pack con `productName` «Producto Prueba»; `CAPABASE_APP_URL=https://app.prueba.test`; sin
`CAPABASE_DIAS_PRUEBA` salvo donde se dice; correo doble que guarda cada `enviar({ para, asunto, texto, html })`; reloj fijo
con `vi.setSystemTime`. Empresa A «Empresa Prueba» creada con `POST auth/register` a las `2026-12-01T12:00:00.000Z` por «Ana
Prueba» (`ana@prueba.test`, admin), con un editor «Beto Prueba» (`beto@prueba.test`) insertado en `users`. «Avisos de A» =
la colección `avisos` de `store.paraEmpresa(A)`. `deps` = `{ store: app.store, avisos: app.avisos, suscripciones: new
Suscripciones(app.store) }`. «Tarea `bienvenida` con `ahora = t`» = `tareaBienvenida(deps, new Date(t))` de
`capabase_core/src/bienvenida/secuencia.ts` con el reloj en `t`; igual «tarea `prueba`» con `tareaPrueba`.

*Al crear la cuenta*
- **C1** · Dado el reloj en `2026-12-01T12:00:00.000Z` · Cuando se llama `POST auth/register` con `{ orgName: "Empresa
  Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "secreta123" }` · Entonces responde 201; los avisos de A
  tienen exactamente 2 registros `bienvenida` (canal `app` y `correo`) con `uid` de Ana, asunto «Tu cuenta en Producto Prueba
  está lista» y cuerpo «Hola Ana Prueba. Creaste la cuenta de Empresa Prueba. Tienes 14 días de prueba con todas las
  funciones. Te dejamos los primeros pasos en https://app.prueba.test/bienvenida.»; el correo doble recibió 2 mensajes para
  `ana@prueba.test`: primero «Confirma tu correo» y después «Tu cuenta en Producto Prueba está lista», cuyo `html` trae
  `href="https://app.prueba.test/bienvenida"` y el texto «Abrir Producto Prueba»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C1 · crear la cuenta emite bienvenida»
- **C2** · Dado `CAPABASE_DIAS_PRUEBA=7` · Cuando se llama `POST auth/register` como en C1 · Entonces el cuerpo del registro
  `bienvenida` de canal `app` contiene «Tienes 7 días de prueba con todas las funciones.»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C2 · los días de la bienvenida salen de CAPABASE_DIAS_PRUEBA»
- **C3** · Dado `CAPABASE_DIAS_PRUEBA=1` · Cuando se llama `POST auth/register` como en C1 · Entonces el cuerpo del registro
  `bienvenida` de canal `app` contiene «Tienes 1 día de prueba con todas las funciones.» y no contiene «1 días»
  · **Respuesta:** issue.md §Respuestas RF-33 · P6
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C3 · con un día de prueba dice 1 día»
- **C4** · Dado `app.avisos.emitir` espiado para que rechace solo con el evento `bienvenida` y `console.error` espiado ·
  Cuando se llama `POST auth/register` como en C1 · Entonces responde 201 con su cookie de sesión, `GET auth/me` con esa cookie
  responde 200, `console.error` se llamó al menos una vez y ninguno de sus argumentos contiene `ana@prueba.test`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C4 · un error del aviso no impide crear la cuenta»

*Tarea `bienvenida`*
- **C5** · Dado A sin trabajos · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T11:59:59.000Z` y después con
  `ahora = 2026-12-04T12:00:00.000Z` · Entonces tras la primera no hay registros `bienvenida_recordatorio` en los avisos de A;
  tras la segunda hay exactamente 2 (app y correo), ambos con `uid` de Ana y ninguno de Beto, asunto «Tu primer documento en
  Producto Prueba» y cuerpo «Hola Ana Prueba. Aún no generas tu primer documento. Puedes probar con un documento de muestra
  en https://app.prueba.test/bienvenida.»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C5 · recordatorio del día 3 a los admins»
- **C6** · Dado A sin trabajos y con una segunda admin «Carla Prueba» (`carla@prueba.test`, `role: "admin"`) insertada en
  `users` · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces los avisos de A tienen
  exactamente 4 registros `bienvenida_recordatorio`: 2 con `uid` de Ana y cuerpo que empieza «Hola Ana Prueba.» y 2 con `uid`
  de Carla y cuerpo que empieza «Hola Carla Prueba.»; el correo doble recibió un «Tu primer documento en Producto Prueba» para
  `ana@prueba.test` con texto que empieza «Hola Ana Prueba.» y uno para `carla@prueba.test` con texto que empieza «Hola Carla
  Prueba.» · **Respuesta:** issue.md §Respuestas RF-33 · P4
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C6 · cada admin recibe el recordatorio con su nombre»
- **C7** · Dado A como queda en C5 · Cuando se corre la tarea `bienvenida` otra vez con `ahora = 2026-12-04T12:00:00.000Z`,
  luego con `2026-12-05T06:00:00.000Z` y luego con `2026-12-07T12:00:00.000Z` · Entonces los registros
  `bienvenida_recordatorio` de A siguen siendo 2 y el correo doble no recibió más mensajes con asunto «Tu primer documento en
  Producto Prueba» · **Respuesta:** issue.md §Respuestas RF-33 · P5
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C7 · el recordatorio sale una sola vez»
- **C8** · Dado A sin trabajos y sin recordatorio previo · Cuando la primera corrida de la tarea `bienvenida` es con
  `ahora = 2026-12-05T12:00:00.000Z` (96 h desde la creación) · Entonces los avisos de A tienen exactamente 2 registros
  `bienvenida_recordatorio` con `uid` de Ana · **Respuesta:** issue.md §Respuestas RF-33 · P5
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C8 · si la tarea no corrió el día 3, sale en la siguiente»
- **C9** · Dado A sin trabajos y sin recordatorio previo · Cuando la primera corrida de la tarea `bienvenida` es con
  `ahora = 2026-12-08T12:00:00.000Z` (168 h desde la creación) · Entonces no se agrega ningún registro
  `bienvenida_recordatorio` · **Respuesta:** issue.md §Respuestas RF-33 · P5
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C9 · pasados 7 días no hay recordatorio»
- **C10** · Dado A con un trabajo en `jobs` con `status: "pendiente_revision"` y un elemento en `outputs`, y otra empresa B
  «Otra Empresa» (admin `admin@otra.test`) creada a la misma hora con un trabajo `status: "documentos_cargados"` y `outputs: []`
  · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces A no tiene registros
  `bienvenida_recordatorio` y B tiene exactamente 2 · **Respuesta:** issue.md §Respuestas RF-33 · P3 (= RF-31 · P2)
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C10 · un trabajo con documentos en cualquier estado evita el recordatorio»
- **C11** · Dado A sin trabajos y con su registro de `orgs` con `bienvenida: { primerTrabajoHecho: true }` · Cuando se corre la
  tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces A no tiene registros `bienvenida_recordatorio`
  · **Respuesta:** issue.md §Respuestas RF-33 · P3 e INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C11 · la marca de primer trabajo evita el recordatorio»
- **C12** · Dado A con un trabajo con un elemento en `outputs` y con Beto en `users`, y B «Otra Empresa» recién creada sin
  trabajos ni otras personas · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-02T12:00:00.000Z`; se borran el
  trabajo de A y a Beto; y se corre otra vez con `ahora = 2026-12-04T12:00:00.000Z` · Entonces tras la primera el registro de
  `orgs` de A tiene `bienvenida.equipoHecho: true` y `bienvenida.primerTrabajoHecho: true` y el de B no tiene ninguna de las
  dos marcas; tras la segunda A conserva las dos marcas y no tiene registros `bienvenida_recordatorio`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C12 · la tarea deja las marcas de los pasos hechos»

*`avisos.emitir` a un admin y `armarTexto`*
- **C13** · Dado A con Ana y Carla admins y Beto editor, y B con su admin · Cuando se llama `app.avisos.emitir(
  "bienvenida_recordatorio", { orgId: A, periodo: "dia3", uid: <id de Carla>, nombre: "Carla Prueba", enlace:
  "https://app.prueba.test/bienvenida" })`; después con `uid: <id de Beto>`; después con `uid: <id del admin de B>` · Entonces
  la primera crea exactamente 2 registros, ambos con `uid` de Carla, y el correo doble recibió 1 mensaje, para
  `carla@prueba.test`; la segunda y la tercera rechazan y no crean registros en los avisos de A ni de B
  · **Respuesta:** issue.md §Respuestas RF-33 · P4
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C13 · un aviso a admins con uid va solo a ese admin»
- **C14** · Dado `TEXTOS_AVISOS` y `armarTexto` de `capabase_core/src/avisos/textos.ts` · Cuando se arma
  `prueba_por_terminar` con `{ dias: 1 }`, con `{ dias: 2 }` y con `{ dias: 3 }` · Entonces los asuntos son «Tu prueba termina
  en 1 día», «Tu prueba termina en 2 días» y «Tu prueba termina en 3 días», y `TEXTOS_AVISOS.prueba_por_terminar.asunto` sigue
  siendo «Tu prueba termina en {dias} días» · **Respuesta:** issue.md §Respuestas RF-33 · P6
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C14 · un día en singular sin cambiar la plantilla»

*Tarea `prueba`*
- **C15** · Dado A con la suscripción en `prueba` y `pruebaHasta: "2026-12-15T12:00:00.000Z"` · Cuando se corre la tarea
  `prueba` con `ahora = 2026-12-12T11:59:59.000Z` y después con `ahora = 2026-12-12T12:00:00.000Z` · Entonces tras la primera no
  hay registros `prueba_por_terminar`; tras la segunda hay exactamente 2 (app y correo), con `uid` de Ana y ninguno de Beto,
  asunto «Tu prueba termina en 3 días» y cuerpo «La prueba de Empresa Prueba en Producto Prueba termina el 15 de diciembre de
  2026. Para seguir generando documentos, elige un plan en https://app.prueba.test/configuracion/plan. Tus datos se
  conservan.»; la suscripción sigue en `prueba` y la tarea devolvió `{ suspendidas: 0 }`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C15 · aviso 3 días antes del fin de la prueba»
- **C16** · Dado A como queda en C15 · Cuando se corre la tarea `prueba` con `ahora = 2026-12-12T12:00:00.000Z`, luego con
  `2026-12-13T12:00:00.000Z` y luego con `2026-12-15T11:59:59.000Z` · Entonces los registros `prueba_por_terminar` de A siguen
  siendo 2, no hay registros `prueba_terminada` y la suscripción sigue en `prueba`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C16 · el aviso previo sale una sola vez»
- **C17** · Dado A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` y sin avisos de prueba · Cuando la primera
  corrida de la tarea `prueba` es con `ahora = 2026-12-14T16:00:00.000Z` (faltan 20 h) · Entonces hay exactamente 2 registros
  `prueba_por_terminar` con asunto «Tu prueba termina en 1 día» y el correo doble recibió un mensaje con ese asunto para
  `ana@prueba.test` · **Respuesta:** issue.md §Respuestas RF-33 · P6
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C17 · a 20 horas del fin el asunto dice 1 día»
- **C18** · Dado A como queda en C16, con un trabajo en `jobs` de A · Cuando se corre la tarea `prueba` con
  `ahora = 2026-12-15T12:00:00.000Z` · Entonces devuelve `{ suspendidas: 1 }`; la suscripción de A queda `estado:
  "suspendida"` con `suspendidaPor: "fin_prueba"`; hay exactamente 2 registros `prueba_terminada` (app y correo) con `uid` de
  Ana, asunto «Tu prueba terminó» y cuerpo «La prueba de Empresa Prueba terminó. Tu cuenta quedó en solo lectura: puedes ver y
  exportar tus datos. Para seguir, elige un plan en https://app.prueba.test/configuracion/plan.»; no hay registros
  `cuenta_suspendida`; `GET account` con la sesión de Ana responde 200 con `estado: "suspendida"` y `motivoSuspension:
  "fin_prueba"`; `jobs` de A sigue con 1 registro · **Respuesta:** issue.md §Respuestas RF-33 · P1 y P2
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C18 · al vencer la prueba la cuenta queda en solo lectura y avisa»
- **C19** · Dado A como queda en C18 · Cuando se corre la tarea `prueba` otra vez con `ahora = 2026-12-15T12:00:00.000Z` y
  después con `2026-12-16T12:00:00.000Z` · Entonces las dos devuelven `{ suspendidas: 0 }`, los registros `prueba_terminada`
  de A siguen siendo 2 y la suscripción sigue `suspendida` con `suspendidaPor: "fin_prueba"`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C19 · el cierre de la prueba no se repite»
- **C20** · Dado A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` y sin avisos de prueba · Cuando la primera
  corrida de la tarea `prueba` es con `ahora = 2026-12-16T12:00:00.000Z` · Entonces A queda `suspendida` con `suspendidaPor:
  "fin_prueba"`, con 2 registros `prueba_terminada` y ningún `prueba_por_terminar`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C20 · si la prueba ya venció no se avisa que va a terminar»
- **C21** · Dado A con la suscripción ya `suspendida` con `suspendidaPor: "fin_prueba"` y `pruebaHasta:
  "2026-12-10T12:00:00.000Z"`, y B «Otra Empresa» igual con `pruebaHasta: "2026-12-08T12:00:00.000Z"`, ambas sin avisos de
  prueba · Cuando se corre la tarea `prueba` con `ahora = 2026-12-16T12:00:00.000Z` y otra vez con el mismo `ahora` · Entonces
  A tiene exactamente 2 registros `prueba_terminada` (6 días después del fin) y B ninguno (8 días después del fin), tras las dos
  corridas · **Respuesta:** issue.md §Respuestas RF-33 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C21 · prueba_terminada se recupera dentro de 7 días»
- **C22** · Dado cuatro empresas con su admin: B `activa`, C `pago_pendiente` y D `suspendida` con `suspendidaPor:
  "operador"`, las tres con `pruebaHasta: "2026-12-15T12:00:00.000Z"`, y E en `prueba` con `pruebaHasta:
  "2026-12-29T12:00:00.000Z"` · Cuando se corre la tarea `prueba` con `ahora = 2026-12-14T12:00:00.000Z` y con
  `ahora = 2026-12-16T12:00:00.000Z` · Entonces B, C, D y E conservan su `estado` y su `suspendidaPor`, y ninguna tiene
  registros `prueba_por_terminar`, `prueba_terminada` ni `cuenta_suspendida`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C22 · solo las cuentas en prueba reciben la secuencia de prueba»
- **C23** · Dado una empresa F «Empresa Antigua» con su admin insertados en `orgs` y `users` con `createdAt:
  "2026-01-01T12:00:00.000Z"` y sin registro en `suscripciones` · Cuando se corre la tarea `prueba` con
  `ahora = 2026-12-10T12:00:00.000Z` · Entonces F tiene una suscripción en `prueba` con `pruebaHasta:
  "2026-12-24T12:00:00.000Z"` y ningún registro `prueba_por_terminar` ni `prueba_terminada`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C23 · una empresa sin suscripción no se suspende»

*Conexión y suite*
- **C24** · Dado `CAPABASE_CRON_SECRET` con un valor inventado de prueba, el motor creado con el reloj en
  `2026-12-01T12:00:00.000Z` y A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` · Cuando se pone el reloj en
  `2026-12-16T12:00:00.000Z` y se llama `POST plataforma/tareas` con `Authorization: Bearer <ese valor>` · Entonces responde
  200; su resumen trae la entrada `{ tarea: "prueba", frecuencia: "diaria", estado: "corrida", detalle: { suspendidas: 1 } }`
  y la entrada `bienvenida` con `estado: "corrida"`; A queda `suspendida` con `suspendidaPor: "fin_prueba"` y 2 registros
  `prueba_terminada` · **Respuesta:** issue.md §Respuestas RF-33 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C24 · POST plataforma/tareas corre prueba y bienvenida»
- **C25** · Dado el cambio construido · Cuando se buscan en `capabase_core/src/bienvenida/secuencia.ts` los textos
  `cerrarPruebas`, `tieneTrabajoGenerado`, `marcarPasosHechos` y `.update(` · Entonces los tres primeros aparecen al menos una
  vez y `.update(` no aparece (un solo cierre de prueba y un solo cálculo, los de RF-28 y RF-31)
  · **Respuesta:** issue.md §Respuestas RF-33 · P1 y P3
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C25 · la secuencia reutiliza el cierre y el cálculo» (lee el archivo como texto)
- **C26** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` (en la nube, antes:
  `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) y luego
  `git diff origin/dev...HEAD -- capabase_core/test/verificacion.test.ts capabase_core/test/integracion-cuentas.test.ts capabase_core/test/integracion-consola.test.ts ':(exclude).fabrica' | grep -c '^-.*it("'`
  · Entonces la suite termina con código 0 (incluidos `verificacion.test.ts`, `integracion-cuentas.test.ts`,
  `integracion-consola.test.ts`, `avisos-registro.test.ts` y `aislamiento.test.ts`) y el `grep -c` imprime `0` (no se quitó
  ningún caso existente)
  · **Verifica:** los dos comandos de este criterio

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (`issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** los correos a personas reales no se pueden retirar. En producción, la primera corrida
  de `prueba` tras desplegar suspende (cierre de RF-28) toda prueba ya vencida; esta RF les manda `prueba_terminada` solo a
  las que vencieron en los últimos 7 días: las más viejas quedan suspendidas sin correo. La primera corrida de `bienvenida`
  manda el recordatorio a toda empresa creada hace entre 3 y 7 días sin documentos, y escribe las marcas en `orgs` de toda
  empresa que ya invitó o generó (no se borran). Conviene que smorales-ia cuente antes cuántas empresas caen en cada grupo.
  Nada se borra (RN-02). Las pruebas usan `MemoryStore`, reloj fijo, datos inventados y el correo doble.
- **Riesgo de seguridad:** sin rutas nuevas. El cambio de `emitir` acota un aviso a un admin de la empresa y rechaza un `uid`
  de otra empresa o de otro rol (C13): ningún aviso cruza empresas (RN-01). Ningún log con el correo de una persona (C4).
  Hoy ningún emisor pasa `uid` a un evento de `admins` (Grep `emitir\(`), así que nada existente cambia.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/tareas/tareas.ts`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` «revisor-riesgo»); la tanda completa ya es alta.
  `bienvenida/**`, `avisos/**` y los tests no lo bajan. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · `bienvenida` se emite en `register`, no en la tarea diaria: RF-33 dice «(al crear la cuenta)». Su `{dias}` sale de
  la suscripción recién creada (días entre `periodoInicio` y `pruebaHasta`, que valen `CAPABASE_DIAS_PRUEBA`), porque
  `diasPrueba()` no está exportada y esta RF no toca `plataforma/suscripciones.ts` (`issue.md:64`). Aceptado por `issue.md:73`.
- **S2** · «3 días antes» = desde `pruebaHasta − 72 h` hasta antes de `pruebaHasta`; `{dias}` = días restantes redondeados
  hacia arriba, como `pruebaDiasRestantes` (`plataforma/cuenta.ts:38`); `{fecha}` = día de `pruebaHasta` en America/Santiago.
  La clave lleva `pruebaHasta`: si el operador extiende la prueba (RF-16), el aviso previo sale para el nuevo fin. Aceptado
  por `issue.md:73`.
- **S3** · Enlaces: `bienvenida` y `bienvenida_recordatorio` → `/bienvenida`; `prueba_*` → `/configuracion/plan` (RF-30
  «los enlaces llevan a la pantalla indicada» y RF-35); `CAPABASE_APP_URL` sin barra final, como `plataforma/acciones.ts:25`.
  Aceptado por `issue.md:73`.
- **S4** · «Una vez por empresa» (`issue.md:68`) se cumple con la clave de RF-25 por admin con período «dia3»: cada admin lo
  recibe a lo más una vez. Un admin que entra después, todavía dentro de los 7 días y sin documentos, lo recibe en la corrida
  siguiente (ver P1).
- **S5** · «`pruebaHasta` en los últimos 7 días» = `ahora − 7 días ≤ pruebaHasta ≤ ahora`; C21 prueba 6 y 8 días, lejos del
  borde. Fuente: `issue.md:64`.
- **S6** · Las pruebas existentes que recorren los correos tras `POST auth/register` y fallarán por el correo nuevo están en
  §4 (medido: `verificacion.test.ts:121,227-229,253`, `integracion-cuentas.test.ts:309,349,394-396`,
  `integracion-consola.test.ts:220`). `avisos-registro.test.ts` vacía `avisos` antes de sembrar (`:270`) e
  `invitaciones.test.ts` y `solo-lectura.test.ts` vacían el doble tras registrar (`:97`, `:140`). Si el gate muestra otra, se
  avisa antes de tocarla (FA-128).

## 7. Preguntas abiertas
- P1 · Un admin que se suma a la empresa entre el día 3 y el día 7, sin documentos, ¿recibe el recordatorio en la corrida
  siguiente (S4) o ya no, porque la empresa lo recibió? · **Bloquea:** no (S4) · **Se resuelve con:** `issue.md:68` («una vez por
  empresa») y `:67`, respuesta de smorales-ia.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-33: el issue no agrega comportamiento a la secuencia de bienvenida.
