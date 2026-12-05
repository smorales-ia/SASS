# Spec · tarea 18 · RF-30 · Textos fijos de los avisos y aviso de contraseña cambiada

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)

## 1. Objetivo
El núcleo gana los textos fijos de los 17 eventos de aviso (asunto y cuerpo de la tabla «Textos de avisos» de la Spec),
armados en un solo lugar con sus variables, sin IA y sin signos de exclamación. Además, cambiar la propia contraseña
desde la sesión emite el aviso `contrasena_cambiada` con ese texto, que el bloque 2 (RF-04) dejó a esta spec. Solo
motor, API y pruebas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-30** y su tabla «Textos de avisos» (filas de los eventos `bienvenida` … `operador_pago_manual`;
  `cuota_80` y `cuota_100` comparten fila). Fila del mapa: línea 100, sin ⚠.
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación y sin nombres de modelos ni proveedores
  de IA).
- Spec §1.7 · **RF-29** (cada evento del catálogo lleva el texto fijo de RF-30, con `{producto}` = `pack.branding.productName`)
  · **RF-25** (`avisos.emitir` guarda `asunto` y `cuerpo` en cada registro) · **RF-26** (adaptador de correo). Vecinas del
  mismo bloque 3: se construyen juntas.
- Spec §1.3 · **RF-04** (`POST auth/password { current, next }`; cambiar la contraseña revoca las demás sesiones) y su spec
  `01-spec-RF-04.md` §3 NO línea 49 y §7 P2: deja a «spec de RF-30 (bloque 3) o INT-1» conectar el aviso
  `contrasena_cambiada` a `POST auth/password` y `PATCH auth/profile`. INT-1 no agrega comportamiento (skill
  `spec-factory` §Tanda), así que lo toma esta spec.
- ADR-010 y skill `reglas-proyecto` («datos ausentes salen `______`») · ADR-034 (avisos con textos fijos, app y correo) ·
  ADR-002 (el cambio va en `capabase_core`).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §2
  (`avisos/`: «catálogo de eventos, plantillas fijas») y §10 (texto fijo con variables `{producto}`, `{empresa}`,
  `{nombre}`, `{enlace}`…).
- RO-26 (pnpm desde la raíz) · RO-86 (datos inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta).

## 3. Alcance
**SÍ**
- Un módulo de textos con el asunto y el cuerpo de cada uno de los 17 eventos de la tabla de RF-30, literales, y una
  función que los arma reemplazando cada `{variable}` por su valor (RF-30 · RF-29).
- Una variable sin valor (ausente o cadena vacía) sale `______` (skill `reglas-proyecto` · ADR-010).
- Los valores se insertan una sola vez: un valor que trae `{…}` queda literal y no se vuelve a reemplazar (RF-30 «texto
  fijo» · RN-06).
- Ningún texto del módulo tiene `!` ni `¡` ni nombres de modelos o proveedores de IA (RN-06).
- Un evento que no está en la tabla hace lanzar un `Error` que nombra el evento (no se inventa un texto: ADR-010).
- Los textos viven en un solo archivo de `capabase_core/src` (RF-29 «el texto fijo de RF-30»).
- `POST auth/password` y `PATCH auth/profile` con `password`, cuando cambian la contraseña, emiten `contrasena_cambiada`
  para la persona, con `{producto}` y `{fecha}` (RF-30 fila `contrasena_cambiada` · RF-04 · `01-spec-RF-04.md` P2).
- Un cambio de contraseña rechazado no emite el aviso; un correo que falla no hace fallar el cambio (RN-09).

**NO**
- La forma del catálogo (destinatarios, canales, si se apaga) y el relleno de `{producto}` desde
  `pack.branding.productName` (→ #18 RF-29 · Spec §1.7, mismo bloque 3).
- El HTML del correo, su botón con el enlace y el escape de caracteres (→ #18 RF-26 · Spec §1.7, mismo bloque 3).
- El registro, la idempotencia y los reintentos (→ #18 RF-25 · Spec §1.7; `01-spec-RF-25.md` §3 SÍ).
- Emitir `verificar_correo` (RF-06), `recuperar_contrasena` y el aviso tras `POST auth/reset` (RF-07 «avisa por correo»),
  e `invitacion` (RF-08): → #18 bloque 4 · Spec §1.3. Esos endpoints aún no existen en el bloque 3.
- Emitir `soporte_ingreso` (RF-17) y `cuenta_suspendida` / `cuenta_reactivada` por acción del operador (RF-16): → #18
  bloque 7 · Spec §1.5; ver P3.
- Emitir `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `cuota_80`, `cuota_100`,
  `pago_recibido`, `pago_fallido`, `operador_pago_manual` y los de morosidad: tanda B sin número (Spec §1.6 RF-18, RF-20,
  RF-23 · §1.7 RF-28 · §1.8 RF-31…RF-33; recepción «Pedidos hermanos»).
- Emitir `trabajo_listo` desde el flujo del trabajo (ver P2: la Spec no dice en qué paso).
- Elegir a qué pantalla lleva cada `{enlace}`: lo arma la RF que emite (ver P1).
- Formatear montos, períodos o roles dentro de los textos: llegan ya escritos en las variables.
- Pantallas, SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, textos por nicho, dependencias
  nuevas y refactor de `capabase.ts` fuera de la llamada a `emitir`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/textos.ts` | crear | `TEXTOS_AVISOS` (evento → `{ asunto, cuerpo }`, los 17 de la tabla) y `textoAviso(evento, vars)` → `{ asunto, cuerpo }` |
| `capabase_core/src/engine/capabase.ts` | modificar | tras cambiar la contraseña (`updateProfile` y el cambio de `POST auth/password` de RF-04), una llamada a `this.avisos.emitir("contrasena_cambiada", …)` |
| `capabase_core/test/avisos-textos.test.ts` | crear | pruebas de C1..C10 (C11 es un grep) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (datos inventados. «V» = `{ producto: "Producto Prueba", nombre: "Persona Prueba", empresa: "Empresa
Prueba", enlace: "https://app.prueba.test/x", dias: "3", invitador: "Admin Prueba", rol: "editor", fecha: "5 de diciembre
de 2026", plan: "Profesional", monto: "12.000", periodo: "diciembre de 2026", motivo: "Motivo Prueba", porcentaje: "80",
usados: "24", limite: "30", trabajo: "Trabajo Prueba", operador: "Operador Prueba" }`):

- **C1** · Dado el módulo `capabase_core/src/avisos/textos.ts` · Cuando se leen las claves de `TEXTOS_AVISOS` ·
  Entonces son exactamente, sin otras: `bienvenida`, `verificar_correo`, `invitacion`, `recuperar_contrasena`,
  `contrasena_cambiada`, `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `pago_recibido`,
  `pago_fallido`, `cuenta_suspendida`, `cuenta_reactivada`, `cuota_80`, `cuota_100`, `trabajo_listo`, `soporte_ingreso`,
  `operador_pago_manual` (17)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C1 · los 17 eventos de la tabla»
- **C2** · Dado V · Cuando se llama `textoAviso(evento, V)` para cada uno de los 17 eventos · Entonces `asunto` y `cuerpo`
  son, carácter por carácter, el Asunto y el Cuerpo de la fila de ese evento en la tabla «Textos de avisos» de Spec §1.7
  con cada `{variable}` reemplazada por su valor en V (para `cuota_80` y `cuota_100`, la fila compartida); por ejemplo
  `textoAviso("contrasena_cambiada", V)` da asunto «Tu contraseña cambió» y cuerpo «La contraseña de tu cuenta en
  Producto Prueba cambió el 5 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo
  este correo.», e `textoAviso("invitacion", V)` da asunto «Admin Prueba te invitó a Empresa Prueba»
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C2 · cada texto es el de la tabla con sus variables» (una
  expectativa literal por evento)
- **C3** · Dado V · Cuando se arma cada uno de los 17 eventos · Entonces ningún `asunto` ni `cuerpo` contiene `{` ni `}`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C3 · sin variables sin reemplazar»
- **C4** · Dado `{ producto: "Producto Prueba", enlace: "https://app.prueba.test/v" }` (sin `nombre`) y, en un segundo
  caso, el mismo objeto con `nombre: ""` · Cuando se llama `textoAviso("verificar_correo", …)` · Entonces en ambos casos
  el cuerpo es «Hola ______. Para confirmar tu correo en Producto Prueba, usa este enlace: https://app.prueba.test/v.
  Vence en 24 horas.»
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C4 · una variable sin valor sale ______»
- **C5** · Dado V con `nombre: "{empresa}"` · Cuando se llama `textoAviso("bienvenida", …)` · Entonces el cuerpo empieza
  con «Hola {empresa}. Creaste la cuenta de Empresa Prueba.» (el valor no se vuelve a reemplazar)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C5 · un valor con llaves queda literal»
- **C6** · Dado `TEXTOS_AVISOS` · Cuando se recorren el asunto y el cuerpo sin armar de los 17 eventos · Entonces ninguno
  contiene `!` ni `¡` ni coincide con `/openai|anthropic|claude|gpt|gemini|mistral|llama|copilot/i`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C6 · RN-06 sin exclamaciones ni proveedores de IA»
- **C7** · Dado V · Cuando se llama `textoAviso("evento_inexistente", V)` · Entonces lanza un `Error` cuyo mensaje
  contiene `evento_inexistente`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C7 · un evento sin texto lanza»
- **C8** · Dado un `Capabase` con `MemoryStore`, el pack de la prueba con `branding.productName: "Producto Prueba"`, el
  reloj fijo en `2026-12-05T02:30:00Z` (aún 4 de diciembre en America/Santiago), una empresa con dos personas
  (`persona1@prueba.test` con sesión y contraseña `clave-vieja-1`, `persona2@prueba.test`) · Cuando persona1 llama
  `POST /api/auth/password` con `{ current: "clave-vieja-1", next: "clave-nueva-1" }` y, en un segundo caso, `PATCH
  /api/auth/profile` con `{ currentPassword: "clave-vieja-1", password: "clave-nueva-1" }` · Entonces cada llamada
  responde 200 y la colección `avisos` tiene un registro con `evento: "contrasena_cambiada"`, `canal: "correo"`, `uid` de
  persona1, `asunto` «Tu contraseña cambió» y `cuerpo` «La contraseña de tu cuenta en Producto Prueba cambió el 4 de
  diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.»; ningún registro
  `contrasena_cambiada` tiene el `uid` de persona2
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C8 · cambiar la contraseña emite contrasena_cambiada»
- **C9** · Dado el escenario de C8 · Cuando persona1 llama `POST /api/auth/password` con `{ current: "otra-clave-1",
  next: "clave-nueva-1" }` y después `PATCH /api/auth/profile` con `{ currentPassword: "otra-clave-1", password:
  "clave-nueva-1" }` · Entonces ambas responden 400 con «La contraseña actual no coincide» y la colección `avisos` no
  tiene ningún registro `contrasena_cambiada`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C9 · un cambio rechazado no emite aviso»
- **C10** · Dado el escenario de C8 con el adaptador de correo de la app reemplazado por un doble que lanza
  `Error("falla de prueba")` (la misma inyección que usan las pruebas de RF-25) · Cuando persona1 llama
  `POST /api/auth/password` con `{ current: "clave-vieja-1", next: "clave-nueva-1" }` · Entonces responde 200 y un
  `POST /api/auth/login` con `persona1@prueba.test` y `clave-nueva-1` responde 200
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C10 · un correo que falla no frena el cambio»
- **C11** · Dado el código del cambio · Cuando se corre desde la raíz
  `grep -rln -e "Cerramos tus demás sesiones" -e "Confirma tu correo" -e "No pudimos cobrar tu plan" capabase_core/src` ·
  Entonces la salida es exactamente la línea `capabase_core/src/avisos/textos.ts` (los textos en un solo archivo; grep
  porque es una regla de forma del código; hoy la salida es vacía: lo corrí con Grep sobre `capabase_core` sin
  coincidencias)
  · **Verifica:** ese comando, salida de una sola línea

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json` y skill `reglas-proyecto`: `engine/**` es alto). `capabase_core/src/avisos/**` no está en esa
  lista; ya no puede subir más. Nunca auto-merge.
- **Riesgo de datos:** inserta registros en la colección `avisos` (por RF-25), reversible. Lo irreversible es un correo
  enviado: las pruebas usan `MemoryStore` y el adaptador `consola` o un doble, nunca Brevo ni un webhook real; en `dev`,
  sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no envía nada.
- **Choque aparente con la skill `reglas-proyecto`** («nada se envía sin confirmación humana», ADR-010): ADR-010 trata de
  los documentos que genera un trabajo; los avisos automáticos con texto fijo los decide ADR-034 (vigente, posterior) y
  Spec §1.7. Esta spec no envía documentos. Se reporta; no bloquea.
- **S1** · `{fecha}` de `contrasena_cambiada` = fecha del cambio en America/Santiago escrita con `formatDateLong` de
  `capabase_core/src/util/chile.ts` («4 de diciembre de 2026»). Fuente: la util existente; la zona horaria es la que usa
  la Spec para fechas (RF-12, RF-28). La Spec no fija el formato (ver P4).
- **S2** · `periodo` de la clave de idempotencia (RF-25) para `contrasena_cambiada`: un valor propio de cada cambio (p. ej.
  el instante), para que dos cambios den dos avisos (`01-spec-RF-25.md` S4).
- **S3** · Los canales y destinatarios de `contrasena_cambiada` salen del catálogo de RF-29; C8 solo exige el registro de
  correo de la persona, porque el cuerpo dice «respondiendo este correo».
- **S4** · `{porcentaje}`, `{monto}`, `{periodo}`, `{rol}` y `{enlace}` llegan ya escritos en las variables; el módulo no los
  formatea (RN-05 y la RF que emite deciden su forma).
- **S5** · Una variable vale como ausente si es `undefined`, `null` o `""`.

## 7. Preguntas abiertas
- P1 · RF-30 dice «los enlaces llevan a la pantalla indicada», pero la tabla «Textos de avisos» no tiene columna de
  pantalla: ¿a qué ruta lleva el `{enlace}` de cada evento? Esta spec no arma enlaces; los pasa quien emite · **Bloquea:**
  no (para RF-30; sí para las RF que emiten con enlace) · **Se resuelve con:** Spec §1.7 RF-30 y diseño §6 (línea 177:
  `…/acceso/verificar?t=…`, `…/acceso/restablecer?t=…`).
- P2 · ¿En qué paso se emite `trabajo_listo` (al entrar a `pendiente_revision` la primera vez, o también al volver a ese
  estado tras editar) y solo con plantillas `review: "required"`? Ninguna RF lo dice y ningún bloque de la tanda lo toma
  · **Bloquea:** no (para RF-30) · **Se resuelve con:** Spec §1.7 tabla, fila `trabajo_listo` (una línea más en la Spec).
- P3 · RF-16 (`suspend`, `reactivate`) y RF-17 (`impersonate`) no dicen que emitan `cuenta_suspendida`,
  `cuenta_reactivada` ni `soporte_ingreso`, pero la tabla de RF-30 los dirige a los admins: la spec de RF-16 y RF-17
  (bloque 7) debe tomarlos en su SÍ · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-16, RF-17 y §1.7 tabla.
- P4 · Formato de `{fecha}` en los textos (S1: «4 de diciembre de 2026») · **Bloquea:** no · **Se resuelve con:** Spec §1.7
  tabla (no lo fija).

## 8. Fuera de la Spec
- Textos por nicho (que un pack cambie el asunto o el cuerpo): el diseño §11 lo permite solo para los pasos de la
  bienvenida; la Spec no lo pide para los avisos.
- Traducciones a otro idioma: la Spec fija español (RN-06).
