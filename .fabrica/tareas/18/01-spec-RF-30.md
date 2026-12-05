# Spec · tarea 18 · RF-30 · Textos fijos de los avisos y aviso de contraseña cambiada

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas (primera y segunda ronda)

## 1. Objetivo
El núcleo gana los textos fijos de los 17 eventos de aviso (asunto y cuerpo de la tabla «Textos de avisos» de la Spec),
en un solo archivo y armados con sus variables, sin IA y sin signos de exclamación. Además, cambiar la propia contraseña
con sesión emite el aviso `contrasena_cambiada` con ese texto, que el bloque 2 (RF-04) dejó a esta spec. Solo motor y
pruebas del núcleo; sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-30** y su tabla «Textos de avisos» (filas `bienvenida` … `operador_pago_manual`; `cuota_80` y
  `cuota_100` comparten fila). Fila del mapa: línea 100, sin ⚠.
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores de
  IA) · **RN-09** (sin proveedor de correo el sistema funciona igual).
- Spec §1.7 · **RF-29** (cada evento del catálogo lleva el texto fijo de RF-30, con `{producto}` =
  `pack.branding.productName`) · **RF-25** (`avisos.emitir(evento, datos)`, clave evento + empresa + usuario + período) ·
  **RF-26** (adaptador de correo, `htmlCorreo`) · **RF-27** («contraseña cambiada» no se puede apagar). Mismo bloque 3.
- Spec §1.3 · **RF-04** (`POST auth/password { current, next }`; cambiar la contraseña revoca las demás sesiones).
  `01-spec-RF-04.md` §3 NO (líneas 97–98) deja a esta spec emitir `contrasena_cambiada` con la llamada en `capabase.ts`
  tras `updateProfile` y `POST auth/password`; su §4 (línea 118) pone el cambio de `POST auth/password` en `capabase.ts`,
  que delega la revocación en `capabase_core/src/auth/sesiones.ts`. Bloque 2: está construido cuando corre este.
- Specs hermanas leídas (Grep `→ #18` y `RF-30` en `01-spec-*.md`):
  - `01-spec-RF-29.md`: `catalogo.ts` toma `asunto` y `cuerpo` de `TEXTOS_AVISOS` sin copiarlos (C5); su NO (línea 99)
    descarta «una segunda función `textoAviso` (ya la crea RF-30)» y su S6 arma el texto de cada registro con el
    `textoAviso` de esta spec pasando `producto` del módulo; C8: `contrasena_cambiada` va a `usuario` por app y correo.
  - `01-spec-RF-25.md`: S4 (`periodo` lo pone quien emite; un evento sin período natural pasa un valor propio de cada
    ocurrencia) y su SÍ (un correo que falla queda `pendiente` y `emitir` no lanza; `app.avisos` lo arma el motor).
  - `01-spec-RF-26.md`: C14 (`new Capabase({ …, correo: doble })`); los textos de los botones viven en `botonCorreo` de
    `avisos/correo.ts` y su NO (línea 109) prohíbe ponerlos en `avisos/textos.ts`.
  - `01-spec-RF-14.md` (S12, §4 línea 132): el texto de `alta_operador` va en `textos.ts`, fuera de `TEXTOS_AVISOS`.
  - `01-spec-RF-06.md`, `01-spec-RF-07.md`, `01-spec-RF-08.md`, `01-spec-RF-16.md`, `01-spec-RF-17.md`: emiten los eventos
    que el NO de aquí les deja (cada uno lo tiene en su SÍ o en su §4).
  - `01-spec-INT-1.md`: C7 compara `catalogoAvisos[e]` con `TEXTOS_AVISOS[e]` y cita RF-30 C1, C2, C8, C11, C12 y C13
    con esta numeración, que se conserva.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`), cada una manda sobre lo que traía la spec anterior:
  - INT-1 · P4 (`issue.md:25`): la búsqueda de unicidad mide solo cuerpos completos de los avisos; los mensajes de error y
    las franjas pueden repetir frases cortas fuera de `avisos/textos.ts` → C12.
  - INT-1 · P6 (`issue.md:27`) y RF-26 · P1 (`issue.md:41`): los textos del botón viven en `botonCorreo` de
    `avisos/correo.ts` (RF-26 es la dueña) y `htmlCorreo` recibe `producto` → NO.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan enlace ni token → `contrasena_cambiada` no lleva enlace;
    lo demás es de RF-25 (NO).
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → la emisión vive en `avisos/contrasena.ts` (§4), C13.
  - RF-14 (`issue.md:21`): asunto y cuerpo de `alta_operador` → los agrega RF-14 fuera de `TEXTOS_AVISOS` (NO); C1 sigue
    en 17 eventos.
  - RF-27 · P1 (`issue.md:42`): `contrasena_cambiada` lleva `apagable: false` en `catalogo.ts` → nadie lo apaga; C8 no
    depende de preferencias (el dato es de RF-27 y RF-29, NO).
  - RF-05 · P1 (`issue.md:39`): `PRIVACIDAD.md` lo tocan RF-04, RF-05 y RF-25 → esta spec no lo toca (NO).
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): S1 (formato de `{fecha}`) → C8; S2 (un período por
    cambio) → C9; S6 (los enlaces los arma quien emite), S7 (`trabajo_listo` no se emite en esta tanda) y los avisos del
    operador emitidos por RF-16 y RF-17 → NO; RF-04 · P2 (esta spec conecta el aviso) → C8–C11.
- ADR-034 (avisos con textos fijos, app y correo) · ADR-010 y skill `reglas-proyecto` («datos ausentes salen `______`») ·
  ADR-002 (el cambio va en `capabase_core`).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto, `issue.md:16`): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (`avisos/`: «catálogo de eventos, plantillas fijas») y §10 (texto fijo con variables).
- Código medido (FA-48, 5-dic-2026): no existe `capabase_core/src/avisos/` (Glob); `updateProfile` cambia la contraseña en
  `capabase_core/src/engine/capabase.ts:299-314` con los mensajes de las líneas 304–305; `formatDateLong` en
  `capabase_core/src/util/chile.ts:264` («2026-01-23» → «23 de enero de 2026»); Grep de `contrasena_cambiada` en
  `capabase_core/src`: sin resultados; Grep de las tres oraciones de C12 en `capabase_core`: sin resultados.
- RO-26 (pnpm desde la raíz) · RO-86 (datos inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: la prueba del núcleo va en `capabase_core/test/` (gana sobre los tests co-ubicados de la
  skill `spec-factory`; se reporta).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Un módulo de textos con el asunto y el cuerpo de cada uno de los 17 eventos de la tabla de RF-30, literales, y una
  función que los arma reemplazando cada `{variable}` por su valor (RF-30 · RF-29).
- Una variable sin valor (ausente, `null` o cadena vacía) sale `______` (skill `reglas-proyecto` · ADR-010).
- Los valores se insertan una sola vez: un valor que trae `{…}` queda literal y no se vuelve a reemplazar (RF-30 «texto
  fijo» · RN-06).
- Ningún texto del módulo tiene `!` ni `¡` ni nombres de modelos o proveedores de IA (RN-06).
- Un evento que no está en la tabla hace lanzar un `Error` que nombra el evento (no se inventa un texto: ADR-010).
- Los cuerpos completos de los avisos viven en un solo archivo de `capabase_core/src`, `avisos/textos.ts`; el catálogo
  de RF-29 los toma de ahí (RF-29 «el texto fijo de RF-30» · Respuesta INT-1 · P4).
- `POST auth/password` y `PATCH auth/profile` con `password`, cuando cambian la contraseña, emiten `contrasena_cambiada`
  para la persona, con `{fecha}` = el día del cambio en America/Santiago escrito «4 de diciembre de 2026» (RF-30 fila
  `contrasena_cambiada` · RF-04 · S1, aceptado en `issue.md:35`).
- Cada cambio de contraseña da su propio aviso: dos cambios seguidos dan dos (RF-25 clave con período · S2).
- Un cambio rechazado (contraseña actual errada o nueva de menos de 8 caracteres) no emite el aviso; un correo que falla
  no hace fallar el cambio (RN-09).
- La emisión (evento, `fecha`, `periodo`, captura del error) vive en `capabase_core/src/avisos/contrasena.ts`;
  `capabase.ts` solo la llama tras cada cambio (Respuesta INT-1 · P8).

**NO**
- La forma del catálogo (destinatarios, canales, `apagable`) y el relleno de `{producto}` desde
  `pack.branding.productName` (→ #18 RF-29 · Spec §1.7, mismo bloque 3; está en su SÍ). El valor `apagable: false` de
  `contrasena_cambiada` y las preferencias (→ #18 RF-27 · Spec §1.7, mismo bloque 3 · Respuesta RF-27 · P1).
- El HTML del correo, su botón con el enlace, el texto de cada botón («Confirmar mi correo», «Abrir {producto}»…),
  `botonCorreo`, el parámetro `producto` de `htmlCorreo` y el escape de caracteres (→ #18 RF-26 · Spec §1.7, mismo
  bloque 3; en su SÍ · Respuestas INT-1 · P6 y RF-26 · P1). Ningún texto de botón entra en `avisos/textos.ts`.
- El registro, la idempotencia, los reintentos y no guardar enlace ni token de los correos con token (→ #18 RF-25 ·
  Spec §1.7, mismo bloque 3; en su SÍ · Respuesta INT-1 · P7).
- El asunto y el cuerpo de `alta_operador` (→ #18 RF-14 · Spec §1.5, bloque 6: su §4 los agrega a
  `capabase_core/src/avisos/textos.ts` en una exportación propia, fuera de `TEXTOS_AVISOS` · Respuesta RF-14).
- Emitir `verificar_correo` (→ #18 RF-06 · Spec §1.3), `recuperar_contrasena` y `contrasena_cambiada` tras
  `POST auth/reset` (→ #18 RF-07 · Spec §1.3) e `invitacion` (→ #18 RF-08 · Spec §1.3): bloque 4, en el SÍ de cada spec.
- Emitir `cuenta_suspendida` y `cuenta_reactivada` por acción del operador (→ #18 RF-16 · Spec §1.5) y `soporte_ingreso`
  (→ #18 RF-17 · Spec §1.5): bloque 7, en el SÍ de cada spec.
- Emitir `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `cuota_80`, `cuota_100`,
  `pago_recibido`, `pago_fallido`, `operador_pago_manual` y los de morosidad: tanda B sin número (Spec §1.6 RF-18, RF-20,
  RF-23 · §1.7 RF-28 · §1.8 RF-31…RF-33; recepción «Pedidos hermanos»).
- Emitir `trabajo_listo` desde el flujo del trabajo: la Spec no dice en qué paso (S7).
- Elegir a qué pantalla lleva cada `{enlace}`: lo arma la RF que emite (S6).
- Formatear montos, períodos, porcentajes o roles dentro de los textos: llegan ya escritos en las variables (S4).
- `capabase_core/docs/PRIVACIDAD.md` (→ #18 RF-04 y RF-25 · Spec §1.3 y §1.7; en su §4 · Respuesta RF-05 · P1).
- Pantallas, SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/src/api/handler.ts`,
  textos por nicho, dependencias nuevas y refactor de `capabase.ts` fuera de las dos llamadas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/textos.ts` | crear | `TEXTOS_AVISOS` (evento → `{ asunto, cuerpo }` sin armar, los 17 de la tabla) y `textoAviso(evento, vars)` → `{ asunto, cuerpo }` |
| `capabase_core/src/avisos/contrasena.ts` | crear | función que emite `contrasena_cambiada` con `app.avisos`: `uid`, `orgId`, `fecha` (America/Santiago, `formatDateLong`), un `periodo` propio de cada cambio; captura y registra con `console.error` un error al emitir |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: una llamada a la función de `avisos/contrasena.ts` tras el cambio de `updateProfile` y tras el de `POST auth/password` (RF-04) |
| `capabase_core/test/avisos-textos.test.ts` | crear | pruebas de C1..C11 (C12 y C13 son grep) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (datos inventados). «V» = `{ producto: "Producto Prueba", nombre: "Persona Prueba", empresa: "Empresa
Prueba", enlace: "https://app.prueba.test/x", dias: "3", invitador: "Admin Prueba", rol: "editor", fecha: "5 de diciembre
de 2026", plan: "Profesional", monto: "12.000", periodo: "diciembre de 2026", motivo: "Motivo Prueba", porcentaje: "80",
usados: "24", limite: "30", trabajo: "Trabajo Prueba", operador: "Operador Prueba" }`. «Escenario E» = un `Capabase` con
`MemoryStore`, un pack de prueba con `branding.productName: "Producto Prueba"`, sin `CORREO_PROVEEDOR`, el reloj fijado
con `vi.setSystemTime` en `2026-12-05T02:30:00Z` (aún 4 de diciembre en America/Santiago), una empresa con
`persona1@prueba.test` (registrada con `POST /api/auth/register`, contraseña `clave-vieja-1`, con su cookie de sesión) y
`persona2@prueba.test` insertada en la misma empresa directo en el store (no por `POST team`, que cambia en el bloque 4).

- **C1** · Dado el módulo `capabase_core/src/avisos/textos.ts` · Cuando se leen las claves de `TEXTOS_AVISOS` con
  `Object.keys(...).sort()` · Entonces son exactamente, sin otras: `bienvenida`, `bienvenida_recordatorio`,
  `contrasena_cambiada`, `cuenta_reactivada`, `cuenta_suspendida`, `cuota_100`, `cuota_80`, `invitacion`,
  `operador_pago_manual`, `pago_fallido`, `pago_recibido`, `prueba_por_terminar`, `prueba_terminada`,
  `recuperar_contrasena`, `soporte_ingreso`, `trabajo_listo`, `verificar_correo` (17; sin `alta_operador`)
  · **Respuesta:** issue.md §Respuestas RF-14 (`alta_operador` fuera de `TEXTOS_AVISOS`)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C1 · los 17 eventos de la tabla»
- **C2** · Dado V · Cuando se llama `textoAviso(evento, V)` para cada uno de los 17 eventos · Entonces `asunto` y `cuerpo`
  son, carácter por carácter, el Asunto y el Cuerpo de la fila de ese evento en la tabla «Textos de avisos» de Spec §1.7
  con cada `{variable}` reemplazada por su valor en V (para `cuota_80` y `cuota_100`, la fila compartida); por ejemplo
  `textoAviso("contrasena_cambiada", V)` da asunto «Tu contraseña cambió» y cuerpo «La contraseña de tu cuenta en
  Producto Prueba cambió el 5 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo
  este correo.», y `textoAviso("invitacion", V)` da asunto «Admin Prueba te invitó a Empresa Prueba»
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C2 · cada texto es el de la tabla con sus variables» (una
  expectativa literal por evento)
- **C3** · Dado V · Cuando se arma cada uno de los 17 eventos con `textoAviso` · Entonces ningún `asunto` ni `cuerpo`
  contiene `{` ni `}`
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
  es vacío, ninguno contiene `!` ni `¡` y ninguno coincide con `/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C6 · RN-06 sin exclamaciones ni proveedores de IA»
- **C7** · Dado V · Cuando se llama `textoAviso("evento_inexistente", V)` · Entonces lanza un `Error` cuyo mensaje
  contiene `evento_inexistente`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C7 · un evento sin texto lanza»
- **C8** · Dado el escenario E · Cuando persona1 llama `POST /api/auth/password` con `{ current: "clave-vieja-1", next:
  "clave-nueva-1" }` y, en un segundo caso con un escenario E nuevo, `PATCH /api/auth/profile` con `{ currentPassword:
  "clave-vieja-1", password: "clave-nueva-1" }` · Entonces en cada caso la llamada responde 200 y la colección `avisos`
  tiene exactamente un registro con `evento: "contrasena_cambiada"` y `canal: "correo"`, con el `uid` de persona1,
  `asunto` «Tu contraseña cambió» y `cuerpo` «La contraseña de tu cuenta en Producto Prueba cambió el 4 de diciembre de
  2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.»; ningún registro
  `contrasena_cambiada` tiene el `uid` de persona2
  · **Respuesta:** issue.md §Respuestas, línea 35 (se acepta S1: fecha en America/Santiago con `formatDateLong`) y
  RF-04 · P2 (esta spec conecta el aviso)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C8 · cambiar la contraseña emite contrasena_cambiada»
- **C9** · Dado el escenario E · Cuando persona1 llama `POST /api/auth/password` con `{ current: "clave-vieja-1", next:
  "clave-nueva-1" }`, el reloj pasa a `2026-12-05T02:30:01Z` y llama otra vez con `{ current: "clave-nueva-1", next:
  "clave-nueva-2" }` · Entonces ambas responden 200 y la colección `avisos` tiene exactamente 2 registros con `evento:
  "contrasena_cambiada"`, `canal: "correo"` y el `uid` de persona1, con `clave` distinta
  · **Respuesta:** issue.md §Respuestas, línea 35 (se acepta S2: un período propio de cada cambio)
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C9 · dos cambios dan dos avisos»
- **C10** · Dado el escenario E · Cuando persona1 llama `POST /api/auth/password` con `{ current: "otra-clave-1", next:
  "clave-nueva-1" }`, después `PATCH /api/auth/profile` con `{ currentPassword: "otra-clave-1", password:
  "clave-nueva-1" }` y después `POST /api/auth/password` con `{ current: "clave-vieja-1", next: "corta" }` · Entonces las
  dos primeras responden 400 con `{"error":"La contraseña actual no coincide"}`, la tercera 400 con
  `{"error":"La contraseña debe tener al menos 8 caracteres"}`, y la colección `avisos` no tiene ningún registro
  `contrasena_cambiada`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C10 · un cambio rechazado no emite aviso»
- **C11** · Dado el escenario E armado con `new Capabase({ …, correo: doble })`, donde `doble.enviar` rechaza con
  `Error("falla de prueba")` · Cuando persona1 llama `POST /api/auth/password` con `{ current: "clave-vieja-1", next:
  "clave-nueva-1" }` · Entonces responde 200, un `POST /api/auth/login` con `persona1@prueba.test` y `clave-nueva-1`
  responde 200, y la colección `avisos` tiene el registro `contrasena_cambiada` de canal `correo` de persona1 con
  `estado: "pendiente"`
  · **Verifica:** `capabase_core/test/avisos-textos.test.ts` › «C11 · un correo que falla no frena el cambio»
- **C12** · Dado el código del cambio · Cuando se corre desde la raíz
  `grep -rlF -e "Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo." -e "Si no lo pediste, ignora este correo." -e "Coordina el pago y regístralo en la consola" capabase_core/src`
  · Entonces la salida es exactamente la línea `capabase_core/src/avisos/textos.ts`: los cuerpos completos de los avisos
  viven en un solo archivo y el catálogo los importa (grep porque mide la forma del código; las frases cortas de errores,
  franjas y botones no entran al patrón; hoy la misma búsqueda sobre `capabase_core` no da coincidencias)
  · **Respuesta:** issue.md §Respuestas INT-1 · P4
  · **Verifica:** ese comando, salida de una sola línea
- **C13** · Dado el código del cambio · Cuando se corre desde la raíz
  `grep -n -e "contrasena_cambiada" -e "formatDateLong" capabase_core/src/engine/capabase.ts` · Entonces la salida es
  vacía: el evento, la fecha y el período se arman en `capabase_core/src/avisos/contrasena.ts` y `capabase.ts` solo llama
  (grep porque mide la forma del código; hoy la salida es vacía)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8
  · **Verifica:** ese comando, salida vacía

Camino de error: C7 (evento sin texto), C10 (cambio rechazado, con los mensajes literales de hoy, `capabase.ts:304-305`)
y C11 (correo que falla). Sin pantalla ni mutación desde la UI en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json` y skill `reglas-proyecto`: `engine/**` es alto). `capabase_core/src/avisos/**` no está en esa
  lista; ya no puede subir más. Nunca auto-merge.
- **Riesgo de datos:** inserta registros en la colección `avisos` (por RF-25), reversible. Lo irreversible es un correo
  enviado: las pruebas usan `MemoryStore` y el adaptador `consola` o un doble, nunca Brevo ni un webhook real; en `dev`,
  sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no envía nada. Ninguna escritura al orquestador.
- **Riesgo de seguridad:** `contrasena_cambiada` no lleva enlace ni token; un aviso que no llega deja a la persona sin
  saber que su contraseña cambió: C9 impide que la clave de idempotencia trague un segundo cambio. El `console.error` de
  `avisos/contrasena.ts` no lleva la contraseña ni el correo completo.
- **Choque aparente con la skill `reglas-proyecto`** («nada se envía sin confirmación humana», ADR-010): ADR-010 trata de
  los documentos que genera un trabajo; los avisos automáticos con texto fijo los decide ADR-034 (vigente, posterior) y
  Spec §1.7. Esta spec no envía documentos. Se reporta; no bloquea.
- **Nombres en español** (`TEXTOS_AVISOS`, `textoAviso`, `avisos/contrasena.ts`) aunque la skill `reglas-proyecto` pide
  código en inglés: mandan los nombres que fija la Spec (`avisos.emitir`, `paraEmpresa`) y los que ya usan las specs
  hermanas del bloque (`01-spec-RF-29.md` S5, `01-spec-INT-1.md` C7). Se reporta.
- **Coordinación en el bloque:** `textos.ts` debe existir antes de `catalogo.ts` (RF-29 lo importa) y es el único
  `textoAviso` del núcleo: `01-spec-RF-29.md` (NO línea 99, S6) lo usa pasando `producto` del módulo de avisos, que manda
  sobre un `producto` que traiga `datos` (su SÍ). RF-14 (bloque 6) suma a `textos.ts` una exportación propia para
  `alta_operador`, sin tocar `TEXTOS_AVISOS`. RF-07 (bloque 4) emite `contrasena_cambiada` tras `POST auth/reset` desde
  `cuentas/recuperacion.ts` (su §4) y puede reutilizar `avisos/contrasena.ts`.
- **S1** · `{fecha}` de `contrasena_cambiada` = fecha del cambio en America/Santiago escrita con `formatDateLong` de
  `capabase_core/src/util/chile.ts` («4 de diciembre de 2026»). Fuente: la util existente; aceptado en `issue.md:35` y
  citado por `01-spec-RF-17.md` S4 y `01-spec-INT-1.md`.
- **S2** · `periodo` de la clave de idempotencia (RF-25) para `contrasena_cambiada`: un valor propio de cada cambio (p. ej.
  el instante en ISO con milisegundos), para que dos cambios den dos avisos (`01-spec-RF-25.md` S4 · aceptado en
  `issue.md:35`).
- **S3** · Los canales y destinatarios de `contrasena_cambiada` salen del catálogo de RF-29 (`usuario`, app y correo);
  C8 solo exige el registro de correo de la persona, porque el cuerpo dice «respondiendo este correo». Aceptado en
  `issue.md:35`.
- **S4** · `{porcentaje}`, `{monto}`, `{periodo}`, `{rol}` y `{enlace}` llegan ya escritos en las variables; el módulo no los
  formatea (RN-05 y la RF que emite deciden su forma). Aceptado en `issue.md:35`.
- **S5** · Una variable vale como ausente si es `undefined`, `null` o `""`. Aceptado en `issue.md:35`.
- **S6** · Esta spec no arma enlaces: cada RF que emite un evento con `{enlace}` lo pasa armado (RF-06, RF-07, RF-08 ya
  fijan sus rutas `…/acceso/verificar?t=…`, `…/acceso/restablecer?t=…`). Aceptado en `issue.md:35`.
- **S7** · `trabajo_listo` tiene su texto en `TEXTOS_AVISOS`, pero ninguna RF de esta tanda lo emite. Aceptado en
  `issue.md:35`.
- **S8** · Tras el bloque 2, el cambio de contraseña de `POST auth/password` es un método de `capabase.ts` que delega la
  revocación en `auth/sesiones.ts` (`01-spec-RF-04.md` §4, línea 118, y su NO, líneas 97–98, que pone la llamada en
  `capabase.ts`); por eso `handler.ts` no está en §4. Si el bloque 2 lo dejara en otro archivo, el constructor lo avisa
  antes de tocarlo (FA-128).

## 7. Preguntas abiertas
Ninguna. Las de la spec original quedaron respondidas en `issue.md` §Respuestas (línea 35, primera ronda; línea 49,
segunda) y aplicadas en S1–S7, C8, C9 y el NO; esta spec no dejó preguntas en la segunda ronda.

## 8. Fuera de la Spec
- Textos por nicho (que un pack cambie el asunto o el cuerpo): el diseño §11 lo permite solo para los pasos de la
  bienvenida; la Spec no lo pide para los avisos.
- Traducciones a otro idioma: la Spec fija español (RN-06).
- El texto de `alta_operador` (Respuesta RF-14) y los textos de los botones (Respuestas INT-1 · P6 y RF-26 · P1) no están
  en la tabla de Spec §1.7: subirlos a la Spec lo hace `<responsable>` (RF-14 y RF-26 los construyen; esta tarea no toca
  `docs/_md/`).
