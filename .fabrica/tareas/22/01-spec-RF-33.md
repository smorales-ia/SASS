# Spec · tarea 22 · RF-33 · Secuencia de correos de bienvenida (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22

## 1. Objetivo
Quien crea una cuenta recibe el aviso `bienvenida` en ese momento. Después, la tarea diaria `bienvenida` envía a los
admins el recordatorio del día 3 si la empresa aún no genera un documento, y la tarea diaria `prueba` les avisa 3 días
antes del fin de la prueba y, al vencer, cierra la prueba (cuenta suspendida en solo lectura) y emite `prueba_terminada`.
Es lógica del núcleo; quienes la reciben son la persona que crea la cuenta y los admins de la empresa (app y correo).

## 2. Contexto (fuentes)
- **RF-33** (Spec §1.8): eventos `bienvenida` (al crear la cuenta), `bienvenida_recordatorio` (día 3 sin trabajo
  generado), `prueba_por_terminar` (3 días antes) y `prueba_terminada`, emitidos por la tarea `bienvenida` y la tarea
  `prueba`. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md`, fila RF-33: línea 129, §1.8).
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): destinatarios y textos de los cuatro eventos; «los enlaces llevan a la
  pantalla indicada». Ya están en `capabase_core/src/avisos/textos.ts:27-58` y en el catálogo
  `capabase_core/src/avisos/catalogo.ts:40-47` (medido: `bienvenida` → `usuario`; los otros tres → `admins`; los cuatro
  por app y correo).
- **RF-25 · RF-29** (Spec §1.7): `avisos.emitir(evento, datos)` con clave de idempotencia (evento + empresa + persona +
  período) (`capabase_core/src/avisos/avisos.ts:116`).
- **RF-28** (Spec §1.7): `prueba` y `bienvenida` son tareas diarias de `POST plataforma/tareas`; el endpoint, el candado en
  `tareas_corridas` y el resumen son de RF-28 (bloque 4).
- **RF-11** (Spec §1.4): estado `suspendida` con motivo `fin_prueba`; `CAPABASE_DIAS_PRUEBA` (14 por omisión).
- **RN-02** (Spec §1.1): «Nada se borra por … fin de la prueba: la cuenta queda suspendida en solo lectura». **RF-13**
  (Spec §1.4): suspendida = solo lectura.
- **RN-06** (textos fijos, sin signos de exclamación) · **RN-09** (sin proveedor de correo, los avisos quedan en la app y
  el sistema funciona igual).
- **RF-35** (Spec §1.9): las rutas de la app `/bienvenida` (asistente de RF-37) y `/configuracion/plan` (RF-39).
- **ADR-034** (capa estructural propia) · **ADR-002** (todo en el núcleo) · **ADR-010** (dato ausente sale `______`).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §11 («bienvenida al
  crear la cuenta; recordatorio el día 3…») y §12 (tarea `prueba`: «Avisa 3 días antes del fin de la prueba; al vencer sin
  plan → `suspendida (fin_prueba)`»; tarea `bienvenida`: «Recordatorio del día 3»).
- Código medido (FA-48): nada en `capabase_core/src` emite hoy `bienvenida`, `bienvenida_recordatorio`,
  `prueba_por_terminar` ni `prueba_terminada` (Grep), y nada escribe `fin_prueba`; `plataforma/cuenta.ts:6` dice «una
  prueba vencida sigue en prueba con 0 días hasta que otra tarea la cierre». `Capabase.register`
  (`capabase_core/src/engine/capabase.ts:309`) crea la cuenta y llama a `verificacion.enviar`; la cuenta demo usa
  `createAccount` sin `register` (línea 244). `Suscripciones` tiene `suspender` (409 si ya está suspendida) pero ningún
  cambio condicionado a `estado: "prueba"`. El botón del correo de estos eventos es «Abrir {producto}»
  (`avisos/correo.ts:108-119`). No existen `capabase_core/src/bienvenida/` ni `capabase_core/src/tareas/`.
- Hermanas leídas: `01-spec-RF-23.md` deja a esta RF «los avisos y la suspensión de la prueba (`prueba_por_terminar`,
  `prueba_terminada`, `fin_prueba`)»; `01-spec-RF-32.md` le deja «los correos de la secuencia de bienvenida». Ambos están en
  el SÍ. La spec de la tarea #18 RF-11 deja a esta tanda «el fin de la prueba lo aplica la tarea `prueba`».

## 3. Alcance
**SÍ**
- Al crear la cuenta con `register` (`POST auth/register`): emitir `bienvenida` a la persona que la crea, con `{nombre}`
  (su nombre), `{empresa}` (nombre de la empresa), `{dias}` (días de prueba de `CAPABASE_DIAS_PRUEBA`, 14 si falta) y
  `{enlace}` = `CAPABASE_APP_URL` + `/bienvenida`. Se emite después del correo de verificación.
- Un error al emitir `bienvenida` no hace fallar la creación de la cuenta: se registra con `console.error` sin el correo
  de la persona.
- Tarea `bienvenida` (función del núcleo, sin ruta): a cada empresa con `createdAt + 72 h ≤ ahora < createdAt + 96 h` y sin
  ningún trabajo generado (S3), emite `bienvenida_recordatorio` a sus admins con `{nombre}` (S4) y `{enlace}` =
  `CAPABASE_APP_URL` + `/bienvenida`; una sola vez por empresa aunque la tarea corra varias veces.
- Tarea `prueba` (función del núcleo, sin ruta): a cada empresa con suscripción en `prueba` y
  `pruebaHasta − 72 h ≤ ahora < pruebaHasta`, emite `prueba_por_terminar` a sus admins con `{dias}` (días restantes
  redondeados hacia arriba, como `pruebaDiasRestantes` de `plataforma/cuenta.ts:38`), `{empresa}`, `{fecha}` (día de
  `pruebaHasta` en America/Santiago con `formatDateLong`) y `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`; una
  sola vez por `pruebaHasta`.
- Tarea `prueba`: a cada empresa con suscripción en `prueba` y `pruebaHasta ≤ ahora`, la suscripción pasa a `suspendida`
  con `suspendidaPor: "fin_prueba"` en un solo `update` que solo cambia una suscripción que sigue en `prueba`, y se emite
  `prueba_terminada` a sus admins con `{empresa}` y `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`. Nada se
  borra (RN-02).
- Las tareas solo tocan suscripciones en `prueba`: `activa`, `pago_pendiente` y `suspendida` no cambian ni reciben estos
  avisos. Una empresa sin suscripción recibe la de prueba desde ahora (`Suscripciones.deEmpresa`, sin cambios) y no se
  suspende en esa corrida.
- Enchufar las dos funciones en las entradas `prueba` y `bienvenida` de la lista de tareas que deja RF-28 (S1).
- Ajustar las pruebas existentes que cuentan los correos enviados tras `POST auth/register` (`verificacion.test.ts` y
  `integracion-cuentas.test.ts`, medido en §4): el correo `bienvenida` pasa a ser el segundo, tras «Confirma tu correo».

**NO**
- El endpoint `POST plataforma/tareas`, el `Bearer` de `CAPABASE_CRON_SECRET`, el candado en `tareas_corridas`, la forma
  del resumen por tarea y la corrida al arrancar (→ #22 RF-28 · Spec §1.7, bloque 4; aún sin spec: lo pide `issue.md:14`
  y `issue.md:15` «4 tareas programadas (RF-28)»).
- `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide`, y el paso `primer_trabajo` (→ #22 RF-31 · Spec §1.8,
  bloque 5; aún sin spec: lo pide `issue.md:14`). Ver S3.
- `POST onboarding/sample-job` y `muestras` del pack (→ #22 RF-32 · Spec §1.8, bloque 5; está en el SÍ de `01-spec-RF-32.md`).
- La mora, `pago_fallido`, `cuenta_reactivada` y la suspensión por impago (→ #22 RF-23 · Spec §1.6, bloque 3; está en el SÍ
  de `01-spec-RF-23.md`).
- Emitir `cuenta_suspendida` al cerrar la prueba: RF-33 nombra `prueba_terminada` (ver P2).
- Emitir `bienvenida` al crear la cuenta demo (`createAccount` desde `demo` en `capabase.ts:244`) o al aceptar una
  invitación: no es crear una cuenta de empresa con `register`.
- Cambiar los textos de `avisos/textos.ts`, el catálogo, `avisos/avisos.ts`, `avisos/correo.ts` (botón) o las preferencias.
- Pantallas, franjas o textos visibles nuevos: la franja `suspendida` de `GET account` ya existe
  (`plataforma/cuenta.ts:43`); el issue pide «Solo backend» (`issue.md:16`).
- Una fila en la bitácora de la empresa al cerrar la prueba: RF-33 no la pide.
- Rutas nuevas en `capabase_core/src/api/**`: RF-33 no tiene ruta propia.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/secuencia.ts` | crear | Aviso `bienvenida` de una cuenta nueva; tarea `bienvenida` (recordatorio del día 3); tarea `prueba` (aviso 3 días antes y cierre de la prueba con `prueba_terminada`); enlaces con `CAPABASE_APP_URL` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Método que pasa a `suspendida (fin_prueba)` solo si la suscripción sigue en `prueba` con `pruebaHasta ≤ ahora`, en un solo `update` |
| `capabase_core/src/engine/capabase.ts` | modificar | `register` emite `bienvenida` después de `verificacion.enviar` (error registrado sin el correo); pasar las dependencias de `secuencia.ts` a quien corre las tareas; nada más |
| `capabase_core/src/tareas/tareas.ts` | modificar | (lo crea RF-28, bloque 4; S1) las entradas `prueba` y `bienvenida` llaman a las funciones de `secuencia.ts` |
| `capabase_core/test/bienvenida-secuencia.test.ts` | crear | Pruebas de C1..C15 (`MemoryStore`, correo doble, reloj fijo, sin red) |
| `capabase_core/test/verificacion.test.ts` | modificar | Solo las aserciones que cuentan los correos tras `auth/register` (hoy líneas 121 y 227): suman el correo `bienvenida` |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | Solo C4 (hoy líneas 307-315 y 321): 5 correos, con «Tu cuenta en Producto Prueba está lista» en segundo lugar |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea). Datos comunes de prueba: pack con `productName` «Producto Prueba»;
`CAPABASE_APP_URL=https://app.prueba.test`; sin `CAPABASE_DIAS_PRUEBA` salvo donde se dice; correo doble que guarda cada
`enviar({ para, asunto, texto, html })`; reloj fijo con `vi.setSystemTime`. Empresa A «Empresa Prueba» creada con
`POST auth/register` a las `2026-12-01T12:00:00.000Z` por «Ana Prueba» (`ana@prueba.test`, admin) y con un editor
«Beto Prueba» (`beto@prueba.test`) insertado en `users`. «Avisos de A» = la colección `avisos` de
`store.paraEmpresa(A)`. «Tarea `X` con `ahora = t`» = la función de la tarea `X` de `capabase_core/src/bienvenida/secuencia.ts`
llamada con ese instante y con el reloj del sistema en `t`.

- **C1** · Dado sin `CAPABASE_DIAS_PRUEBA` y el reloj en `2026-12-01T12:00:00.000Z` · Cuando se llama `POST auth/register`
  con `{ orgName: "Empresa Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "secreta123" }` · Entonces
  responde 201; en los avisos de A hay exactamente 2 registros `bienvenida` (canal `app` y `correo`) con `uid` de Ana, asunto
  «Tu cuenta en Producto Prueba está lista» y cuerpo «Hola Ana Prueba. Creaste la cuenta de Empresa Prueba. Tienes 14 días
  de prueba con todas las funciones. Te dejamos los primeros pasos en https://app.prueba.test/bienvenida.»; el correo doble
  recibió 2 mensajes para `ana@prueba.test`: el primero con asunto «Confirma tu correo» y el segundo con asunto «Tu cuenta
  en Producto Prueba está lista», cuyo `html` trae `href="https://app.prueba.test/bienvenida"` y el texto «Abrir Producto
  Prueba»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C1 · crear la cuenta emite bienvenida»
- **C2** · Dado `CAPABASE_DIAS_PRUEBA=7` · Cuando se llama `POST auth/register` como en C1 · Entonces el cuerpo del registro
  `bienvenida` de canal `app` contiene «Tienes 7 días de prueba con todas las funciones.»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C2 · los días de la bienvenida salen de CAPABASE_DIAS_PRUEBA»
- **C3** · Dado `app.avisos.emitir` espiado para que rechace solo con el evento `bienvenida` y `console.error` espiado ·
  Cuando se llama `POST auth/register` como en C1 · Entonces responde 201 con su cookie de sesión, `GET auth/me` con esa
  cookie responde 200, `console.error` se llamó al menos una vez y ninguno de sus argumentos contiene `ana@prueba.test`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C3 · un error del aviso no impide crear la cuenta»
- **C4** · Dado A sin trabajos · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T11:59:59.000Z` y después con
  `ahora = 2026-12-04T12:00:00.000Z` · Entonces tras la primera no hay registros `bienvenida_recordatorio` en los avisos de
  A; tras la segunda hay exactamente 2 (app y correo), ambos con `uid` de Ana y ninguno de Beto, con asunto «Tu primer
  documento en Producto Prueba» y cuerpo «Hola Ana Prueba. Aún no generas tu primer documento. Puedes probar con un
  documento de muestra en https://app.prueba.test/bienvenida.»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C4 · recordatorio del día 3 a los admins»
- **C5** · Dado A como queda en C4 · Cuando se corre la tarea `bienvenida` otra vez con `ahora = 2026-12-04T12:00:00.000Z` y
  después con `ahora = 2026-12-05T06:00:00.000Z` · Entonces los registros `bienvenida_recordatorio` de A siguen siendo 2 y
  el correo doble no recibió más mensajes con asunto «Tu primer documento en Producto Prueba»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C5 · el recordatorio sale una sola vez»
- **C6** · Dado A sin trabajos y sin recordatorio previo · Cuando la primera corrida de la tarea `bienvenida` es con
  `ahora = 2026-12-05T12:00:00.000Z` (96 h desde la creación) · Entonces no se agrega ningún registro
  `bienvenida_recordatorio`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C6 · pasado el día 3 no hay recordatorio»
- **C7** · Dado A con un trabajo en `jobs` de A con `status: "generada"` y un elemento en `outputs`, y otra empresa B
  «Otra Empresa» (admin `admin@otra.test`) creada a la misma hora con un trabajo `status: "documentos_cargados"` y
  `outputs: []` · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces A no tiene
  registros `bienvenida_recordatorio` y B tiene exactamente 2
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C7 · con un documento generado no hay recordatorio»
- **C8** · Dado A con la suscripción en `prueba` y `pruebaHasta: "2026-12-15T12:00:00.000Z"` · Cuando se corre la tarea
  `prueba` con `ahora = 2026-12-12T11:59:59.000Z` y después con `ahora = 2026-12-12T12:00:00.000Z` · Entonces tras la
  primera no hay registros `prueba_por_terminar`; tras la segunda hay exactamente 2 (app y correo), con `uid` de Ana y
  ninguno de Beto, asunto «Tu prueba termina en 3 días» y cuerpo «La prueba de Empresa Prueba en Producto Prueba termina el
  15 de diciembre de 2026. Para seguir generando documentos, elige un plan en https://app.prueba.test/configuracion/plan.
  Tus datos se conservan.»; la suscripción sigue en `prueba`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C8 · aviso 3 días antes del fin de la prueba»
- **C9** · Dado A como queda en C8 · Cuando se corre la tarea `prueba` con `ahora = 2026-12-12T12:00:00.000Z`, luego con
  `2026-12-13T12:00:00.000Z` y luego con `2026-12-15T11:59:59.000Z` · Entonces los registros `prueba_por_terminar` de A
  siguen siendo 2, no hay registros `prueba_terminada` y la suscripción sigue en `prueba`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C9 · el aviso previo sale una sola vez»
- **C10** · Dado A como queda en C9, con un trabajo en `jobs` de A · Cuando se corre la tarea `prueba` con
  `ahora = 2026-12-15T12:00:00.000Z` · Entonces la suscripción de A queda `estado: "suspendida"` con
  `suspendidaPor: "fin_prueba"`; hay exactamente 2 registros `prueba_terminada` (app y correo) con `uid` de Ana, asunto «Tu
  prueba terminó» y cuerpo «La prueba de Empresa Prueba terminó. Tu cuenta quedó en solo lectura: puedes ver y exportar tus
  datos. Para seguir, elige un plan en https://app.prueba.test/configuracion/plan.»; no hay registros `cuenta_suspendida`;
  `GET account` con la sesión de Ana responde 200 con `estado: "suspendida"` y `motivoSuspension: "fin_prueba"`; `jobs` de
  A sigue con 1 registro
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C10 · al vencer la prueba la cuenta queda en solo lectura y avisa»
- **C11** · Dado A como queda en C10 · Cuando se corre la tarea `prueba` otra vez con `ahora = 2026-12-15T12:00:00.000Z` y
  después con `2026-12-16T12:00:00.000Z` · Entonces los registros `prueba_terminada` de A siguen siendo 2 y la suscripción
  sigue `suspendida` con `suspendidaPor: "fin_prueba"`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C11 · el cierre de la prueba no se repite»
- **C12** · Dado A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` y sin avisos de prueba · Cuando la primera
  corrida de la tarea `prueba` es con `ahora = 2026-12-16T12:00:00.000Z` · Entonces A queda `suspendida (fin_prueba)` con 2
  registros `prueba_terminada` y ningún registro `prueba_por_terminar`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C12 · si la prueba ya venció no se avisa que va a terminar»
- **C13** · Dado cuatro empresas con su admin: B `activa`, C `pago_pendiente` y D `suspendida` con `suspendidaPor:
  "operador"`, las tres con `pruebaHasta: "2026-12-15T12:00:00.000Z"`, y E en `prueba` con `pruebaHasta:
  "2026-12-29T12:00:00.000Z"` · Cuando se corre la tarea `prueba` con `ahora = 2026-12-14T12:00:00.000Z` y con
  `ahora = 2026-12-16T12:00:00.000Z` · Entonces B, C, D y E conservan su `estado` y su `suspendidaPor`, y ninguna tiene
  registros `prueba_por_terminar` ni `prueba_terminada`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C13 · solo las cuentas en prueba reciben la secuencia de prueba»
- **C14** · Dado una empresa F «Empresa Antigua» con su admin insertados en `orgs` y `users` con `createdAt:
  "2026-01-01T12:00:00.000Z"` y sin registro en `suscripciones` · Cuando se corre la tarea `prueba` con
  `ahora = 2026-12-10T12:00:00.000Z` · Entonces F tiene una suscripción en `prueba` con `pruebaHasta:
  "2026-12-24T12:00:00.000Z"` y ningún registro `prueba_por_terminar` ni `prueba_terminada`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C14 · una empresa sin suscripción no se suspende»
- **C15** · Dado `CAPABASE_CRON_SECRET` con un valor inventado de prueba y A en `prueba` con `pruebaHasta:
  "2026-12-15T12:00:00.000Z"` · Cuando se llama `POST plataforma/tareas` con `Authorization: Bearer <ese valor>` y el reloj en
  `2026-12-16T12:00:00.000Z` · Entonces responde 200, su resumen trae una entrada para `prueba` y otra para `bienvenida`
  (forma de RF-28), y A queda `suspendida (fin_prueba)` con 2 registros `prueba_terminada`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C15 · POST plataforma/tareas corre prueba y bienvenida»
- **C16** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` (en la nube, antes:
  `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) y luego
  `git diff origin/dev...HEAD -- capabase_core/test/verificacion.test.ts capabase_core/test/integracion-cuentas.test.ts ':(exclude).fabrica' | grep -c '^-.*it("'`
  · Entonces la suite termina con código 0 (incluidos `verificacion.test.ts`, `integracion-cuentas.test.ts` y
  `aislamiento.test.ts`) y el `grep -c` imprime `0` (no se quitó ningún caso existente)
  · **Verifica:** los dos comandos de este criterio

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la tarea `prueba` suspende cuentas (escritura en `suscripciones`) y manda correos a los admins; los
  correos son irreversibles. En producción, la **primera corrida suspende toda empresa cuya prueba ya venció** y le manda
  `prueba_terminada` (hoy `plataforma/cuenta.ts:6` las deja en `prueba` con 0 días). Es lo que piden RF-11, RF-33 y RN-02,
  pero conviene que smorales-ia cuente antes cuántas son. Nada se borra (RN-02). Las pruebas usan `MemoryStore`, reloj
  fijo, datos inventados y el correo doble; nunca la base ni el correo reales.
- **Riesgo de seguridad:** sin rutas nuevas; las lecturas y escrituras por empresa van por `paraEmpresa` (RF-01) y el
  recorrido de empresas por la colección global `orgs` (como `avisos.reintentar`). Ningún log con el correo de una persona (C3).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts`, `capabase_core/src/plataforma/suscripciones.ts`
  y `capabase_core/src/tareas/tareas.ts` (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`); la
  tanda completa ya es alta. `capabase_core/src/bienvenida/**` y los tests son bajo. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · RF-28 (bloque 4, aún sin spec) deja la lista de tareas en `capabase_core/src/tareas/tareas.ts` con las entradas
  `prueba` y `bienvenida`, y su función recibe `ahora`. Fuente: RF-28 y diseño §12. Si RF-28 la deja en otro archivo, se
  corrige la fila de §4 antes de construir el bloque 5 (P1).
- **S2** · `bienvenida` se emite en `register` (no en la tarea diaria): RF-33 dice «(al crear la cuenta)» y el diseño §12 da a
  la tarea `bienvenida` solo el «Recordatorio del día 3». «Emitidos por la tarea `bienvenida` y la tarea `prueba`» se aplica a
  los tres eventos con fecha. Se emite después de la verificación para que «Confirma tu correo» siga siendo el primer correo.
- **S3** · «Trabajo generado» = un trabajo de la empresa con al menos un elemento en `outputs` (un trabajo `generada` que
  vuelve a revisión, `capabase.ts:1070`, conserva su documento). RF-31, del mismo bloque, calcula `primer_trabajo` con «al
  menos un trabajo generado»: deben usar la misma regla (P3).
- **S4** · `bienvenida_recordatorio` va a los admins (catálogo) con un solo texto por emisión (`avisos.ts:125`): `{nombre}` =
  nombre del admin más antiguo de la empresa (quien la creó). Con varios admins, todos leen ese nombre (P4).
- **S5** · «Día 3» = desde 72 h hasta antes de 96 h desde `createdAt` de la empresa, como RF-23 cuenta sus días en períodos
  de 24 h (`01-spec-RF-23.md` S3). Fuera de esa ventana no se manda (C6): así una empresa antigua sin documentos no recibe el
  recordatorio en la primera corrida. Si la tarea no corre ese día, el recordatorio no sale (P5).
- **S6** · «3 días antes» = desde `pruebaHasta − 72 h` hasta antes de `pruebaHasta`; `{dias}` = días restantes redondeados
  hacia arriba (con corridas diarias suele ser 3). La clave de idempotencia lleva `pruebaHasta`: si el operador extiende la
  prueba (RF-16), el aviso previo vuelve a salir para el nuevo fin. Fuente: RF-33, RF-30 y `plataforma/cuenta.ts:38`.
- **S7** · `prueba_terminada` reemplaza a `cuenta_suspendida` en el cierre de la prueba: su texto ya dice «Tu cuenta quedó en
  solo lectura» (RF-30) y RF-33 no nombra `cuenta_suspendida` (P2).
- **S8** · Los enlaces: `bienvenida` y `bienvenida_recordatorio` → `/bienvenida` («los primeros pasos», «documento de
  muestra»: asistente de RF-37); `prueba_*` → `/configuracion/plan` («elige un plan»: RF-39). `CAPABASE_APP_URL` sin barra
  final, como `plataforma/acciones.ts:25`. Fuente: RF-30 («los enlaces llevan a la pantalla indicada») y RF-35.
- **S9** · Las pruebas existentes que cuentan los correos tras `auth/register` fallarán por el correo nuevo (medido:
  `verificacion.test.ts:121` y `:227` y `integracion-cuentas.test.ts:309`); las demás que leen correos limpian el doble
  después de registrar (`invitaciones.test.ts:97`, `solo-lectura.test.ts:140`). Si el gate muestra otra, se agrega a §4
  antes de tocarla (FA-128).

## 7. Preguntas abiertas
- P1 · ¿RF-28 deja la lista de tareas en `capabase_core/src/tareas/tareas.ts`? · **Bloquea:** no (S1) · **Se resuelve
  con:** `01-spec-RF-28.md` de esta tanda.
- P2 · Al cerrar la prueba, ¿se emite también `cuenta_suspendida` (motivo «fin de la prueba») además de `prueba_terminada`?
  · **Bloquea:** no (S7: no) · **Se resuelve con:** RF-33 y RF-30, respuesta de smorales-ia.
- P3 · ¿«Trabajo generado» es un trabajo con documento generado (`outputs` no vacío) o con `status: "generada"` en este
  momento? · **Bloquea:** no (S3) · **Se resuelve con:** RF-31 y RF-33, `01-spec-RF-31.md`.
- P4 · Con varios admins, ¿el recordatorio del día 3 saluda a cada uno por su nombre (hoy `emitir` arma un solo texto por
  emisión) o va solo a quien creó la cuenta? · **Bloquea:** no (S4) · **Se resuelve con:** RF-30 (fila
  `bienvenida_recordatorio`: «admins»), respuesta de smorales-ia.
- P5 · Si la tarea `bienvenida` no corre el día 3 (servidor caído), ¿el recordatorio sale el día siguiente o se pierde? ·
  **Bloquea:** no (S5: se pierde) · **Se resuelve con:** RF-33, respuesta de smorales-ia.
- P6 · Con `{dias}` = 1 o 2 el asunto dice «Tu prueba termina en 1 días»: ¿se acepta o la Spec ajusta el texto? ·
  **Bloquea:** no (con corridas diarias casi siempre sale 3) · **Se resuelve con:** RF-30, respuesta de smorales-ia.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-33: el issue no agrega comportamiento a la secuencia de bienvenida.
