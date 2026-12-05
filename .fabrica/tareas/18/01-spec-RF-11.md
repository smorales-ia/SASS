# Spec · tarea 18 · RF-11 Suscripción y estados (bloque 5 · planes, límites y estado)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-11`, reescrita con `· respuestas: issue.md`, primera y segunda ronda)

## 1. Objetivo
Cada empresa pasa a tener una suscripción (colección por empresa `suscripciones`) con su estado; crear cuenta la deja
en `prueba` por los días y con el plan que fijan las variables de entorno. Una ruta nueva `GET account` entrega a
cualquier persona con sesión el estado de su cuenta, su plan, período, días de prueba restantes, uso, límites y las
franjas que su interfaz debe mostrar; dar de baja la empresa borra también su suscripción. Solo núcleo (motor, API y
pruebas): las franjas en pantalla son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-11** (leída por el mapa: línea 66, 1 línea). Sin ⚠ en el mapa.
- Spec §1.4 · RF-10 (catálogo `planes` y su semilla: `inicial` 30/3, `profesional` 150/10, `empresa` 1.000/50), RF-12
  (cómo se cuenta el uso: trabajos creados en el mes calendario de America/Santiago; miembros = personas + invitaciones
  pendientes) y RF-13 (texto literal de la cuenta suspendida). Mismo bloque 5, specs aparte.
- Spec §1.1 · RN-01 (un dato de otra empresa no se entrega) · RN-02 (suspendida = solo lectura, nada se borra) · RN-07
  (planes, límites y días de prueba son datos o variables, no constantes) · RN-06 (textos fijos sobrios).
- Spec §1.2 · RF-01 (las suscripciones se usan solo por `store.paraEmpresa(orgId)`; `01-spec-RF-01.md` §3 NO lo deja a
  esta RF: «`suscripciones` (→ #18 RF-11, bloque 5 · Spec §1.4) … ya por `paraEmpresa`») · RF-03 (matriz por ruta con un
  archivo `casos-*.ts` por bloque y lista blanca que ya incluye `suscripciones`: `01-spec-RF-03.md` §3 SÍ y NO, su C4 y
  su C10).
- Spec §1.3 · RF-06 y RF-08 (bloque 4, antes que este): correo sin verificar e invitaciones pendientes (no aceptadas, no
  anuladas, no vencidas: `01-spec-RF-08.md` §3 SÍ).
- Spec §1.9 · RF-40 (tanda C): las franjas de cuenta son prueba, pago pendiente, suspendida, correo sin verificar, sesión
  de soporte y cuota ≥ 80 %; consumidor de `GET account`.
- **Respuestas de smorales-ia, primera ronda** (`issue.md` §Respuestas) que tocan esta RF:
  - RF-25 · P2 (`issue.md:34`): «dar de baja la empresa borra también sus `avisos`, `sesiones`, `tokens`, suscripción e
    invitaciones (Responde también … RF-11 P5 en lo que toca a la baja)» → C16.
  - «Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec» (`issue.md:35`) → P1 (S3, C12), P2, P3, P4,
    P6 y la parte «export» de P5 de la primera versión quedan como esa spec las dejaba (§6 S3, S8–S11).
  - RF-06 · P1 (`issue.md:32`): las personas que ya existen al desplegar quedan verificadas → S5 y C8 (sin la clave =
    verificada, como `01-spec-RF-06.md` §3).
  - INT-1 · P1 (`issue.md:22`): toda ruta con sesión de empresa necesita su caso en la matriz → C13.
  - INT-1 · P4 (`issue.md:25`): las franjas pueden repetir frases cortas fuera de `avisos/textos.ts` → «Confirma tu correo»
    y «No pudimos cobrar tu plan» viven en `plataforma/cuenta.ts`.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` salen de los diff de «sin cambios»; RF-06 y RF-08 los
    cambian a propósito → C15 (también `casos-base.ts`, que RF-06 y RF-08 tocan en su §4).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4.
- **Respuestas de smorales-ia, segunda ronda** (`issue.md:38-49`): ninguna nombra RF-11 ni cambia un Cn de esta spec
  (la versión anterior no tenía preguntas abiertas). Dos fijan bordes de esta RF:
  - RF-16 · P1 (`issue.md:48`): `DELETE org` no borra los `cobros` de la empresa ni las filas de `bitacora_plataforma` que
    la nombran → §3 NO (C16 mide solo `suscripciones`).
  - RF-05 · P1 (`issue.md:39`) y «RF-08 · PRIVACIDAD» (`issue.md:40`), con RF-16 · P1 (`issue.md:48`): nombran quién edita
    `capabase_core/docs/PRIVACIDAD.md` (RF-04, RF-05, RF-08, RF-25 y RF-16; «INT-1 no toca `PRIVACIDAD.md`»); RF-11 no está
    en esa lista → §3 NO, S12 y P1.
  - «Todas las demás preguntas abiertas de esta segunda ronda: se acepta el supuesto» (`issue.md:49`): sin efecto aquí.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (carpeta `plataforma/`), §3 (campos de `suscripciones`: `orgId, planId, estado, pruebaHasta, periodoInicio,
  periodoFin, suspendidaPor`), §6 línea 182 (franja «Confirma tu correo»), §7.2 (franjas por estado: «Te quedan N días de
  prueba · Elegir plan», «No pudimos cobrar tu plan · Actualizar medio de pago»), §14 (`GET account` con sesión de usuario),
  §15 (`CAPABASE_DIAS_PRUEBA` 14 y `CAPABASE_PLAN_PRUEBA` `profesional` por omisión).
- `capa_estructura_sass/04-prompts-v0.md` líneas 68–72 (tipos `EstadoCuenta`, `MotivoSuspension`, `Franja`, `Cuenta`).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/engine/**` y `src/api/**` son riesgo alto; el cambio del núcleo lleva prueba en
  `capabase_core/test/` y la prueba del jurídico sigue en verde.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece» · «Sin
  dependencias nuevas».
- Código medido (FA-48, 05-dic-2026): no existe `capabase_core/src/plataforma/` ni `capabase_core/src/api/rutas.ts` (lo
  crea RF-03, bloque 1) ni `capabase_core/test/aislamiento/`; Grep de `suscripciones` en `capabase_core/src` sin
  coincidencias; `createAccount` (`capabase.ts:243`) lo llaman `register` (`:240`) y la cuenta demo del arranque (`:177`);
  `deleteOrg` (`capabase.ts:1363`) borra `users`, `orgs`, `jobs`, `catalog_items` y `org_audit`; el 401 sin sesión es
  `handler.ts:83`.

## 3. Alcance
**SÍ**
- Colección por empresa `suscripciones`, abierta solo por `store.paraEmpresa(orgId)` y solo desde un módulo nuevo
  `capabase_core/src/plataforma/suscripciones.ts`. Cada registro lleva `orgId`, `planId`, `estado` (`prueba`, `activa`,
  `pago_pendiente` o `suspendida`), `pruebaHasta`, `periodoInicio`, `periodoFin` y, si está suspendida, `suspendidaPor`
  (`fin_prueba`, `impago`, `operador` o `cancelacion`).
- Crear cuenta (`POST auth/register` y la cuenta demo que crea el motor al arrancar, ambas por `createAccount`) crea la
  suscripción en `prueba`, con `planId` = `CAPABASE_PLAN_PRUEBA` (`profesional` si no está) y `pruebaHasta` = alta +
  `CAPABASE_DIAS_PRUEBA` días (14 si no está). `periodoInicio` = alta y `periodoFin` = `pruebaHasta`.
- Una empresa sin suscripción (creada antes de este cambio) recibe la suya en `prueba`, con las mismas variables y
  contando desde ese momento, la primera vez que se lee su suscripción; nunca queda con dos (S3, aceptado por
  `issue.md:35`).
- `GET account` (cualquier rol con sesión) responde 200 con: `estado`; `motivoSuspension` (solo si `suspendida`); `plan`
  (el registro de `planes` de RF-10 de su `planId`); `periodoInicio` y `periodoFin`; `pruebaDiasRestantes` (solo en
  `prueba`, nunca menor que 0); `uso { trabajosMes, miembros }` contado como dice RF-12; `limites { trabajosMes, miembros }`
  = los del plan; y `franjas`, una lista de `{ tipo, texto, accion? }`.
- Franjas que entrega esta RF:
  - `prueba` → texto «Te quedan {n} días de prueba» y acción «Elegir plan» a `/configuracion/plan`;
  - `pago_pendiente` → texto «No pudimos cobrar tu plan» y acción «Actualizar medio de pago» a `/configuracion/plan`;
  - `suspendida` → texto «Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.»;
  - `correo_sin_verificar` → texto «Confirma tu correo», cuando la persona de la sesión tiene `correoVerificado: false`;
  - `activa` sin correo pendiente → ninguna franja.
- `GET account` está en `RUTAS` (`capabase_core/src/api/rutas.ts`) con `sesion: true` (sin `operador`) y tiene su caso en
  la matriz de aislamiento (`capabase_core/test/aislamiento/casos-cuenta.ts`).
- Sin sesión, `GET account` responde 401 «Tu sesión terminó. Vuelve a entrar.».
- `DELETE org` (baja de la empresa) borra también la suscripción de esa empresa; la de otra empresa queda igual
  (Respuesta RF-25 · P2, `issue.md:34`).
- Los tipos `EstadoCuenta`, `MotivoSuspension`, `Suscripcion`, `Franja` y `Cuenta` en `capabase_core/src/types.ts`.

**NO**
- La colección `planes`, su semilla y `GET plans` (→ #18 RF-10 · Spec §1.4, bloque 5, `01-spec-RF-10.md` §3 SÍ): esta RF
  solo lee el plan por su id.
- Los 402 `limite_trabajos` y `limite_miembros` y la función de conteo en `plataforma/limites.ts` (→ #18 RF-12 · Spec
  §1.4, bloque 5, `01-spec-RF-12.md` §3 SÍ y §4) y la regla de solo lectura 402 `cuenta_suspendida` con su texto en
  `plataforma/solo-lectura.ts` (→ #18 RF-13 · Spec §1.4, bloque 5, `01-spec-RF-13.md` §3 SÍ y §4). Esta RF entrega el uso
  y el estado que ellas leen.
- Cambiar de estado: el fin de la prueba lo aplica la tarea `prueba` (Spec §1.7 RF-28 → tanda B sin número · recepción
  «Pedidos hermanos»); `activa` y `pago_pendiente` los aplica el cobro (Spec §1.6 RF-18…RF-24 → tanda B); suspender,
  reactivar, cambiar plan y extender la prueba desde la consola (→ #18 RF-16 · Spec §1.5, bloque 7, `01-spec-RF-16.md`
  §4 `plataforma/suscripciones.ts`). `GET account` no escribe el estado (las pruebas lo fijan directo en la colección).
- La franja `soporte` (→ #18 RF-17 · Spec §1.5, bloque 7, `01-spec-RF-17.md` §4 `plataforma/cuenta.ts`) y la franja
  `cuota` ≥ 80 % (sin texto en la Spec ni en el diseño; S8).
- La acción «Reenviar» de la franja de correo y `POST auth/verify/resend` (→ #18 RF-06 · Spec §1.3, bloque 4,
  `01-spec-RF-06.md` §3 SÍ).
- Avisos `prueba_por_terminar`, `prueba_terminada`, `cuenta_suspendida` (Spec §1.7 RF-30 y §1.8 RF-33 → tanda B).
- Campos de `Cuenta` de `04-prompts-v0.md` que la Spec no pide en RF-11: `cancelarAlFinal` y `ultimoErrorPago` (tanda B,
  Spec §1.6 RF-23 y RF-24) y `correoVerificado` (§8).
- Pantallas, `<FranjaCuenta/>` y la pantalla Plan (Spec §1.9 RF-39, RF-40 → tanda C sin número · recepción «Pedidos
  hermanos»).
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (§8).
- `capabase_core/docs/PRIVACIDAD.md`: las Respuestas de la segunda ronda (`issue.md:39-40` y `:48`) reparten ese archivo
  entre RF-04, RF-05, RF-08, RF-25 y RF-16 y no nombran a RF-11 (S12 · P1).
- Incluir la suscripción en `GET org/export` (S11: la respuesta RF-25 · P2 solo cubre la baja).
- Borrar en `DELETE org` las demás colecciones nuevas: `sesiones` (→ #18 RF-04 · Spec §1.3, `01-spec-RF-04.md` §3 SÍ),
  invitaciones y tokens (→ #18 RF-08 y RF-09 · Spec §1.3, `01-spec-RF-08.md` §3 SÍ y `01-spec-RF-09.md` §3 SÍ) y `avisos`
  (→ #18 RF-25 · Spec §1.7, `01-spec-RF-25.md` §3 SÍ). Aquí solo la suscripción.
- Borrar en `DELETE org` los `cobros` de la empresa o las filas de `bitacora_plataforma` que la nombran: se conservan
  (Respuesta RF-16 · P1, `issue.md:48`).
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`, los tests existentes (incluidos los de bloques cerrados y
  `casos-base.ts`), dependencias nuevas, lógica nueva dentro de `capabase.ts` o refactor de otras funciones suyas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/suscripciones.ts` | crear | crear la suscripción de prueba (variables de entorno), obtener la de una empresa creando la faltante (una sola), borrar la de una empresa; única puerta a `suscripciones` |
| `capabase_core/src/plataforma/cuenta.ts` | crear | arma la respuesta de `GET account`: plan, período, días restantes, uso (por la función de RF-12), límites y franjas |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado (Respuesta INT-1 · P8): `createAccount` llama a `suscripciones.ts`, un método `account(s)` delega en `cuenta.ts` y `deleteOrg` llama al borrado de `suscripciones.ts` |
| `capabase_core/src/api/handler.ts` | modificar | ruta `GET account` con sesión |
| `capabase_core/src/api/rutas.ts` | modificar | entrada `{ metodo: "GET", patron: "account", sesion: true }` en `RUTAS` |
| `capabase_core/src/types.ts` | modificar | `EstadoCuenta`, `MotivoSuspension`, `Suscripcion`, `Franja`, `Cuenta` |
| `capabase_core/test/suscripcion.test.ts` | crear | pruebas de C1…C12 y C16 |
| `capabase_core/test/aislamiento/casos-cuenta.ts` | crear | caso de la matriz de aislamiento para `GET account` (C13) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-11). Datos de prueba comunes: `Capabase` con `MemoryStore`, `secret: "s"`, hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z` (09:00 del 1 de diciembre en America/Santiago); `CAPABASE_DIAS_PRUEBA`
y `CAPABASE_PLAN_PRUEBA` sin valor salvo que el caso diga otra cosa (con `vi.stubEnv` antes de construir `Capabase`);
planes sembrados por RF-10. Cuenta «Estudio Prueba» creada con `POST auth/register` (`ana@example.com` / `secreta123`);
«la suscripción de Ana» = el único registro de `app.store.paraEmpresa(<id de su empresa>).collection("suscripciones").find()`.
Las llamadas van por `createHandlers(app)` con `Request` estándar. «Ana verificada» = su registro de `users` con
`correoVerificado: true` puesto directo en la colección. D = 86 400 000 ms.

- **C1** · Dado ningún registro en `suscripciones` · Cuando `POST auth/register` de Ana a la hora T · Entonces responde 201,
  `app.store.collection("suscripciones").find()` trae exactamente un registro, con `orgId` = id de la empresa de Ana,
  `estado` = `"prueba"`, `planId` = `"profesional"`, `new Date(pruebaHasta).getTime()` = T + 14·D,
  `new Date(periodoInicio).getTime()` = T y `new Date(periodoFin).getTime()` = T + 14·D
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C1 · crear cuenta deja la suscripción en prueba»
- **C2** · Dado el registro de C1 y Ana verificada · Cuando `GET account` con la cookie de Ana a la hora T · Entonces responde
  200 con `estado` = `"prueba"`, sin la clave `motivoSuspension`, `plan.id` = `"profesional"`, `plan.nombre` = «Profesional»,
  `limites` = `{ trabajosMes: 150, miembros: 10 }`, `uso` = `{ trabajosMes: 0, miembros: 1 }`, `pruebaDiasRestantes` = 14,
  `new Date(periodoFin).getTime()` = T + 14·D, y `franjas` igual (`toEqual`) a
  `[{ tipo: "prueba", texto: "Te quedan 14 días de prueba", accion: { etiqueta: "Elegir plan", href: "/configuracion/plan" } }]`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C2 · GET account de una cuenta nueva»
- **C3** · Dado `CAPABASE_DIAS_PRUEBA` = `"7"` y `CAPABASE_PLAN_PRUEBA` = `"inicial"` · Cuando `POST auth/register` de Ana a la
  hora T y luego `GET account` con su cookie (Ana verificada) · Entonces la suscripción de Ana tiene `planId` = `"inicial"` y
  `new Date(pruebaHasta).getTime()` = T + 7·D, y la respuesta trae `limites` = `{ trabajosMes: 30, miembros: 3 }`,
  `pruebaDiasRestantes` = 7 y una franja `prueba` con texto «Te quedan 7 días de prueba»
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C3 · días y plan de prueba salen de las variables»
- **C4** · Dado Ana registrada a la hora T y verificada · Cuando `GET account` a T + 3·D y luego a T + 14·D + 60 000 ms
  · Entonces el primero trae `pruebaDiasRestantes` = 11 y el segundo `pruebaDiasRestantes` = 0 y `estado` = `"prueba"`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C4 · días de prueba restantes»
- **C5** · Dado Ana verificada y su suscripción cambiada directo en la colección a `estado: "activa"` y `planId: "inicial"`
  · Cuando `GET account` · Entonces responde 200 con `estado` = `"activa"`, `plan.id` = `"inicial"`,
  `limites` = `{ trabajosMes: 30, miembros: 3 }`, sin la clave `pruebaDiasRestantes` y con `franjas` = `[]`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C5 · cuenta activa sin franjas»
- **C6** · Dado Ana verificada y su suscripción cambiada directo a `estado: "pago_pendiente"` · Cuando `GET account`
  · Entonces `estado` = `"pago_pendiente"` y `franjas` igual a
  `[{ tipo: "pago_pendiente", texto: "No pudimos cobrar tu plan", accion: { etiqueta: "Actualizar medio de pago", href: "/configuracion/plan" } }]`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C6 · franja de pago pendiente»
- **C7** · Dado Ana verificada y, en cada caso, su suscripción cambiada directo a `estado: "suspendida"` con `suspendidaPor`
  = `"fin_prueba"`, `"impago"`, `"operador"` y `"cancelacion"` (un caso por motivo) · Cuando `GET account` · Entonces
  responde 200, `estado` = `"suspendida"`, `motivoSuspension` = el motivo del caso, `franjas` tiene un solo ítem, con
  `tipo` = `"suspendida"` y `texto` = «Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.»
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C7 · cuenta suspendida con su motivo»
- **C8** · Dado la suscripción de Ana en `activa` y tres variantes de su registro de `users`: `correoVerificado: false`,
  `correoVerificado: true` y sin la clave `correoVerificado` · Cuando `GET account` en cada variante · Entonces con `false`
  `franjas` tiene un solo ítem, con `tipo` = `"correo_sin_verificar"` y `texto` = «Confirma tu correo» (una `accion`, si la
  trae, la prueba no la mide), y con `true` y sin la clave `franjas` = `[]`
  · **Respuesta:** issue.md §Respuestas RF-06 · P1 (quien existía al desplegar cuenta como verificada)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C8 · franja de correo sin verificar»
- **C9** · Dado la empresa de Ana y la de Carla (`carla@example.com`, registrada aparte) y, insertados con
  `app.store.paraEmpresa(<empresa>).collection("jobs").insert(...)` con `createdAt`: en la de Ana `2026-11-15T12:00:00.000Z`,
  `2026-12-01T02:00:00.000Z` (30 de noviembre en Santiago), `2026-12-01T04:00:00.000Z` y `2026-12-01T11:00:00.000Z`; en la de
  Carla `2026-12-01T10:00:00.000Z` · Cuando `GET account` con la cookie de Ana a la hora T · Entonces `uso.trabajosMes` = 2
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C9 · uso del mes en hora de Santiago»
- **C10** · Dado Ana verificada, Beto (`beto@example.com`, rol `editor`) insertado directo en `users` de su empresa y una
  invitación a `dani@example.com` con rol `lector` creada por Ana con `POST team` a la hora T · Cuando `GET account` con la
  cookie de Ana a T + D y luego a T + 8·D · Entonces el primero trae `uso.miembros` = 3 y el segundo `uso.miembros` = 2 (la
  invitación venció a los 7 días: ya no es pendiente, `01-spec-RF-08.md` §3)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C10 · miembros cuenta personas e invitaciones pendientes»
- **C11** · Dado Beto (`editor`) y Eva (`lector`) de la empresa de Ana, insertados directo en `users` con `hashPassword` y con
  sesión por `POST auth/login`; y aparte ninguna cookie ni `Authorization` · Cuando cada uno llama `GET account`, y luego la
  llamada sin sesión · Entonces Beto y Eva reciben 200 con el mismo `estado` y `plan.id` que Ana, y la llamada sin sesión
  responde 401 con cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C11 · cualquier rol ve su cuenta; sin sesión 401»
- **C12** · Dado una empresa «Empresa Antigua» y su admin `admin-antigua@example.com` insertados directo en `orgs` y `users`
  (con `hashPassword("secreta123")`) y ningún registro suyo en `suscripciones` · Cuando entra con `POST auth/login` y llama dos
  veces `GET account` a la vez (`Promise.all`) a la hora T · Entonces las dos responden 200 con `estado` = `"prueba"`,
  `plan.id` = `"profesional"` y `pruebaDiasRestantes` = 14, y `paraEmpresa(<su id>).collection("suscripciones").find()` trae
  exactamente un registro, con `new Date(pruebaHasta).getTime()` = T + 14·D
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-11 · P1: se acepta S3, la prueba cuenta desde ese momento)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C12 · una empresa sin suscripción recibe una sola»
- **C13** · Dado las empresas A y B de la matriz de aislamiento de RF-03 · Cuando la sesión de B corre el caso de
  `capabase_core/test/aislamiento/casos-cuenta.ts` (`GET account`) · Entonces responde 200, su cuerpo no contiene los
  marcadores de A de la matriz ni el id de la suscripción de A, y la suscripción de A queda igual (`toEqual`) a antes; y
  `RUTAS` trae `{ metodo: "GET", patron: "account", sesion: true }` sin `operador`, de modo que la completitud de RF-03
  (su C4) no lista ninguna ruta sin caso
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (toda ruta con sesión de empresa lleva su caso en la matriz)
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` desde la raíz (antes,
  `test -d node_modules || pnpm install --frozen-lockfile`): código 0, con FileStore y PostgresStore (sin el caso, la
  completitud de RF-03 C4 falla)
- **C14** · Dado el cambio construido · Cuando se corre `grep -rlE "[\"']suscripciones[\"']" capabase_core/src` desde la raíz
  · Entonces la salida es exactamente la línea `capabase_core/src/plataforma/suscripciones.ts` (la colección se abre en un solo
  módulo; `capabase.ts`, `handler.ts` y `cuenta.ts` delegan en él), y la lista blanca de RF-03 (`aislamiento.test.ts` › C10)
  sigue en verde
  · **Verifica:** el comando, con salida de una sola línea (hoy no hay coincidencias: medido con Grep sobre `capabase_core/src`)
- **C15** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`,
  `pnpm --filter capausuario_nicho_juridico test` y
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los dos primeros salen con código 0 (incluidos `core.test.ts`, `privacidad.test.ts` y `casos-base.ts` en verde)
  y el tercero no imprime nada
  · **Respuesta:** issue.md §Respuestas INT-1 · P5 (`core.test.ts` y `privacidad.test.ts` solo deben pasar en verde: RF-06 y
  RF-08 los cambian a propósito; lo mismo `casos-base.ts`, que ambos tienen en su §4)
  · **Verifica:** los tres comandos: los dos primeros con código 0, el tercero sin salida
- **C16** · Dado Ana (admin de «Estudio Prueba») y Carla (empresa aparte) registradas, cada una con su suscripción ·
  Cuando `DELETE org { confirmacion: "Estudio Prueba" }` con la cookie de Ana · Entonces responde 200,
  `app.store.collection("suscripciones").find()` trae exactamente un registro, con `orgId` = id de la empresa de Carla, y
  ese registro es igual (`toEqual`) al de antes de la baja
  · **Respuesta:** issue.md §Respuestas RF-25 · P2 (la baja borra también la suscripción; responde RF-11 · P5 en lo que toca a la baja)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C16 · la baja de la empresa borra su suscripción»

Camino de error y Regla D: el camino de error es el 401 de C11 con su mensaje de hoy (`handler.ts:83`). No hay pantalla
ni mutación desde una interfaz en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `suscripciones`: un `insert` por cada cuenta creada y, en
  producción, uno por cada empresa existente la primera vez que se lee su suscripción (C12; también por la consola de
  RF-15 o la regla de RF-13, que leen por el mismo módulo). Esa primera escritura fija el día en que termina la prueba de
  las empresas que ya existen (S3, aceptado). La baja de una empresa borra su suscripción (C16): irreversible, igual que el
  resto de la baja de hoy, y solo tras la confirmación con el nombre exacto que ya pide `deleteOrg`. No toca `cobros` ni
  `bitacora_plataforma` en la baja (Respuesta RF-16 · P1). No modifica datos existentes de otras colecciones. No escribe
  en ningún orquestador.
- **Concurrencia:** C12 exige una sola suscripción con dos lecturas a la vez en un solo proceso (`MemoryStore`). Con varios
  servidores sobre Postgres la Spec no pide atomicidad; queda como riesgo anotado, no como criterio.
- **Seguridad:** `GET account` de B no entrega nada de A (C13, RN-01); la colección se abre solo por `paraEmpresa` y en un
  solo módulo (C14). No expone datos de tarjeta ni de cobro (RN-03).
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/**`, `capabase_core/src/api/**` y crea
  `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`). Ya es el
  máximo; nunca auto-merge.
- **Dependencia de bloques:** C10 usa `POST team` de RF-08 y la verificación de RF-06 (bloque 4); C2 usa la semilla de
  `planes` de RF-10 y C9–C10 la función de conteo de RF-12 (mismo bloque); C13 usa la matriz y `RUTAS` de RF-03 (bloque 1).
  Si el bloque 4 queda PARCIAL, C8 y C10 se apoyan en campos que no existen. RF-13 cambia `cuenta.ts` en el mismo bloque
  para que el texto de la franja `suspendida` se importe de `solo-lectura.ts` (`01-spec-RF-13.md` §4): C7 sigue igual.
  RF-16 y RF-17 (bloque 7) modifican después `suscripciones.ts` y `cuenta.ts` (`01-spec-RF-16.md` §4, `01-spec-RF-17.md`
  §4); RF-17 deja fuera las franjas de esta RF y la forma de `GET account` (`01-spec-RF-17.md` §3 NO).
- **S1** · Nombres de campos del registro (`orgId, planId, estado, pruebaHasta, periodoInicio, periodoFin, suspendidaPor`):
  diseño §3. El formato de fecha (ISO o milisegundos) lo elige el constructor; los criterios lo leen con `new Date(...)`.
- **S2** · Claves de la respuesta (`estado`, `motivoSuspension`, `plan`, `pruebaDiasRestantes`, `periodoFin`, `uso`,
  `franjas`) y forma de `Franja` `{ tipo, texto, accion?: { etiqueta, href } }`: `04-prompts-v0.md` líneas 68–72, tipos que
  consume la tanda C. `periodoInicio` y `limites` se suman porque RF-11 pide «período» y «límites».
- **S3** · Empresa sin suscripción: se le crea en `prueba` contando desde ese momento (C12). Fuente: RF-11 «cada empresa
  tiene una suscripción»; aceptado por smorales-ia (`issue.md:35`, «Todas las demás preguntas: se acepta el supuesto»).
- **S4** · Textos y acciones de las franjas `prueba` y `pago_pendiente`: diseño §7.2 (lo anterior al «·» es el texto, lo
  posterior la etiqueta de la acción); la franja `suspendida` usa el literal de RF-13; la de correo, diseño §6 línea 182.
  El destino `/configuracion/plan` sale de la lista de rutas comunes de RF-35 y de la vuelta del cobro de RF-18
  (`/configuracion/plan?pago=confirmando`).
- **S5** · La franja de correo sale solo con `correoVerificado === false` explícito: quien existía antes del bloque 4 no
  tiene la clave y cuenta como verificado (Respuesta RF-06 · P1, `issue.md:32`; `01-spec-RF-06.md` §3).
- **S6** · `GET account` no cambia el estado de la suscripción (C4: a T + 14·D + 1 min sigue en `prueba` con 0 días): el
  fin de la prueba lo aplica la tarea `prueba` (Spec §1.7 RF-28, tanda B).
- **S7** · El conteo del uso (`trabajosMes`, `miembros`) es el de RF-12 y vive en `capabase_core/src/plataforma/limites.ts`
  (`01-spec-RF-12.md` §4); `cuenta.ts` lo llama, no lo repite.
- **S8** · La franja `cuota` ≥ 80 % no entra: no tiene texto en la Spec ni en el diseño (aceptado tal cual, `issue.md:35`).
- **S9** · El texto de la franja `prueba` es «Te quedan {n} días de prueba» con el número de días restantes; ningún criterio
  fija el texto con 1 o 0 días ni el redondeo entre dos fechas (los Cn miden días enteros). Aceptado tal cual (`issue.md:35`).
- **S10** · El orden de las franjas cuando hay varias no se fija: ningún criterio tiene más de una (aceptado, `issue.md:35`).
- **S11** · `GET org/export` no incluye la suscripción; ningún criterio fija qué pasa con `CAPABASE_PLAN_PRUEBA` inexistente o
  `CAPABASE_DIAS_PRUEBA` no entero (aceptado tal cual, `issue.md:35`).
- **S12** · RF-11 no edita `capabase_core/docs/PRIVACIDAD.md`: las Respuestas de la segunda ronda (`issue.md:39-40` y `:48`)
  reparten ese archivo sin nombrar a RF-11, y su §4 ya dice «Todo lo de la organización | se borra completo con la baja
  (§7)» (línea 64, medido). La suscripción guarda plan, estado y fechas de la empresa, sin datos de personas. Ver P1.

## 7. Preguntas abiertas
- P1 · Tras la tanda, `capabase_core/docs/PRIVACIDAD.md` nombrará `sesiones` (RF-04), `intentos` (RF-05), `avisos`
  (RF-25) y los cobros y la bitácora de plataforma (RF-16, `issue.md:48`), y su §7 dirá que la baja borra las sesiones y
  los avisos, pero ninguna spec suma `suscripciones` (RF-11 no está en el reparto de `issue.md:39-40`). ¿RF-11 suma a §2
  una fila de la colección `suscripciones` y a §7 que la baja borra la suscripción, como RF-04 y RF-25, o basta la línea
  general de §4 (S12)? · **Bloquea:** no (un `.md` y un criterio de grep; ningún Cn de código cambia) · **Se resuelve
  con:** Respuestas RF-05 · P1, «RF-08 · PRIVACIDAD» y RF-16 · P1 (`issue.md:39-40`, `:48`) y `01-spec-RF-25.md` S13
  («`PRIVACIDAD.md` describe lo que el núcleo guarda y lo que borra la baja»).

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para `GET account`, su entrada en `capabase_core/docs/CONTRATO-UI.md` y
  las variables en `capabase_core/README.md`: los pide el diseño §14 y §15, no la Spec; el issue acota la tanda a «API,
  motor y pruebas».
- Los campos `cancelarAlFinal`, `correoVerificado` y `ultimoErrorPago` del tipo `Cuenta` de `04-prompts-v0.md` línea 72:
  RF-11 no los nombra en `GET account`.
- Una fila de bitácora al crear o borrar la suscripción: la Spec no la pide.
- Que `PRIVACIDAD.md` describa la colección `suscripciones`: la Spec §1.4 RF-11 no nombra ese documento (P1).
