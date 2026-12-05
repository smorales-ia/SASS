# Spec · tarea 18 · RF-12 · Límites del plan (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)

## 1. Objetivo
El núcleo aplica los dos límites del plan de cada empresa: crear un trabajo por sobre `trabajosMes` (contados en el mes
calendario de America/Santiago) y invitar por sobre `miembros` (personas más invitaciones pendientes) responden 402 con
su código y su mensaje fijo. Afecta a quien crea trabajos o invita en todos los nichos; solo núcleo y API, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-12** (fila del mapa: línea 67, sin ⚠): `trabajosMes` = trabajos creados en el mes calendario de
  America/Santiago; por sobre él, 402 `limite_trabajos` «Llegaste al límite de {n} trabajos de tu plan este mes. Puedes
  cambiar de plan o esperar al próximo mes.»; `miembros` = personas + invitaciones pendientes; invitar por sobre él, 402
  `limite_miembros` «Tu plan permite {n} personas. Cambia de plan o quita a alguien para invitar.».
- Spec §1.4 · RF-10 (colección `planes` con `limites { trabajosMes, miembros }`; si no está vacía al arrancar no se
  siembra) y su spec hermana `01-spec-RF-10.md` §3 (planes en `capabase_core/src/plataforma/planes.ts`; C2: con
  `planes` no vacía el arranque no toca nada). Spec §1.4 · RF-11 (la suscripción de cada empresa; crear cuenta deja
  `prueba` con los límites del plan `CAPABASE_PLAN_PRUEBA`, `profesional` por omisión): mismo bloque 5, sin spec aún.
- Spec §1.3 · RF-08 (`POST team` crea una invitación por enlace; `GET team` lista miembros e invitaciones pendientes;
  `DELETE team/invitations/:id` la anula): bloque 4, sin spec aún. Spec §1.3 · RF-06 y `01-spec-RF-06.md` §3 (sin correo
  verificado, `POST team` responde 403: las pruebas de aquí invitan con un admin verificado).
- Spec §1.1 · **RN-07** (planes y límites son datos, no constantes del código) · **RN-06** (textos fijos en español
  sobrio) · **RN-01** (un dato de una empresa no afecta a otra).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §2 (`plataforma/` guarda los límites), §3 (`suscripciones` con
  `planId`), §7.3 («trabajos **creados**»; «al llegar al límite»).
- Código actual medido (FA-48): no hay nada de RF-12 (Grep de `limite_trabajos`, `limite_miembros` y `trabajosMes` en
  `capabase_core/` sin resultados). Crear trabajo: `Capabase.createJob` (`capabase_core/src/engine/capabase.ts:520-554`,
  único `jobs.insert`). Invitar: `Capabase.invite` (`capabase.ts:321-332`), llamado por `POST team`
  (`capabase_core/src/api/handler.ts:101`). Un `HttpError(status, mensaje, code)` ya sale como `{ error, code }` con su
  status (`handler.ts:228`); `capabase_core/src/util/chile.ts` no tiene hoy ninguna función de mes ni de zona horaria.
- Issue #18, «Notas» (`issue.md:16`): solo backend; módulos nuevos en `capabase_core/src/plataforma/`; `capabase.ts`
  delega y no crece; sin dependencias nuevas.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/engine/**` es riesgo alto; código en inglés salvo los nombres que fija la Spec.
- Pedido: sin adjuntos. Respuestas: el issue trae la sección vacía.

## 3. Alcance
**SÍ**
- Crear un trabajo (`POST jobs` → `Capabase.createJob`) cuando la empresa ya tiene `trabajosMes` trabajos creados en el
  mes calendario de America/Santiago en curso responde 402 con `code: "limite_trabajos"` y el mensaje de RF-12 con
  `{n}` = `trabajosMes`, y no crea el trabajo.
- El mes se mide en la hora de America/Santiago (con su cambio de horario), no en UTC: un trabajo creado a las 23:30
  del último día del mes en Santiago cuenta para ese mes aunque en UTC ya sea el mes siguiente.
- Invitar (`POST team` → `Capabase.invite`) cuando personas de la empresa + invitaciones pendientes ya suman `miembros`
  responde 402 con `code: "limite_miembros"` y el mensaje de RF-12 con `{n}` = `miembros`, y no crea la invitación ni
  envía correo.
- Anular una invitación pendiente o quitar a una persona libera un cupo de `miembros` (consecuencia de la fórmula de
  RF-12).
- Los límites salen del plan de la suscripción de la empresa, leído de la colección `planes` (RN-07: el código no fija
  números de límite); en `prueba`, el plan `CAPABASE_PLAN_PRUEBA` (RF-11).
- Los trabajos, personas e invitaciones de otra empresa no cuentan (RN-01).
- La lógica (conteo, comparación, los dos mensajes y los dos códigos) vive en `capabase_core/src/plataforma/limites.ts`;
  `createJob` e `invite` de `capabase.ts` solo la llaman, antes de escribir nada.

**NO**
- La colección `planes`, su semilla y `GET plans` (→ #18 RF-10 · Spec §1.4 · `01-spec-RF-10.md` §3 SÍ, mismo bloque 5).
- La suscripción, sus estados, `CAPABASE_PLAN_PRUEBA` / `CAPABASE_DIAS_PRUEBA` y `GET account` con uso y límites
  (→ #18 RF-11 · Spec §1.4 · `issue.md:14`, mismo bloque 5, sin spec aún). RF-12 puede exponer la función de conteo
  para que RF-11 la use en «uso», pero `GET account` no se construye aquí.
- El 402 `cuenta_suspendida` de la solo lectura (→ #18 RF-13 · Spec §1.4 · `issue.md:14`, mismo bloque 5).
- La invitación por enlace, `GET team` con invitaciones pendientes, `DELETE team/invitations/:id`, reenviar y aceptar
  (→ #18 RF-08 · Spec §1.3 · `issue.md:14`, bloque 4, sin spec aún); el 403 de correo sin verificar (→ #18 RF-06 ·
  Spec §1.3 · `01-spec-RF-06.md` §3 SÍ).
- Las franjas de cuota del 80 % y el 100 % y su aviso (diseño §7.3; Spec §1.9 pantallas de la tanda C y avisos de cuota
  de la tanda B, sin número de issue, recepción «Pedidos hermanos»).
- Cambiar de plan o contratar (Spec §1.6, tanda B sin número de issue); límites por empresa distintos de los del plan.
- Entradas de bitácora nuevas, métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`,
  pantallas de los nichos, `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`),
  `capabase_core/src/api/handler.ts` (el 402 ya sale por `handler.ts:228`), dependencias nuevas, refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/limites.ts` | crear | límites del plan de la empresa; contar trabajos creados en el mes de America/Santiago y personas + invitaciones pendientes; lanzar los dos 402 con su código y su mensaje |
| `capabase_core/src/util/chile.ts` | modificar | (si el constructor la pone aquí) función sin dependencias del inicio y fin del mes calendario de America/Santiago para una fecha (`Intl` con `timeZone`) |
| `capabase_core/src/engine/capabase.ts` | modificar | solo el cableado: `createJob` e `invite` llaman a `plataforma/limites.ts` antes de escribir |
| `capabase_core/test/limites.test.ts` | crear | pruebas de C1…C8 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba comunes (inventados): `Capabase` armado como en `capabase_core/test/api.test.ts` (pack
de prueba con una plantilla, carpeta temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`) sobre un `MemoryStore`
cuya colección `planes` se llena **antes** de crear el `Capabase` (así no se siembra, `01-spec-RF-10.md` C2) con
`{ id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "", limites: { trabajosMes: 3, miembros: 10 },
visible: true, orden: 1 }` y `{ id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "",
limites: <según el criterio>, visible: true, orden: 2 }`; `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "profesional")` salvo que
el criterio diga otra cosa; el doble de correo de `01-spec-RF-06.md` (inyección de `01-spec-RF-26.md` C14), que guarda
cada mensaje `{ para, asunto, texto, html }`; reloj con `vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime`.
Rutas por `createHandlers(app)` con `new Request("http://localhost/api/<ruta>")`. «Registrar la empresa A» =
`POST /api/auth/register { orgName: "Empresa Prueba A", name: "Ana", email: "ana@example.com", password: "secreta123" }`
(B igual con «Empresa Prueba B», `beto@example.com`); «crear un trabajo» = `POST /api/jobs { templateId: <id de la
plantilla del pack>, name: "Trabajo Prueba" }` con la cookie de la empresa; «verificar a Ana» =
`store.collection("users").update(<id de Ana>, (u) => { u.correoVerificado = true })`; «agregar a X a A» =
`store.collection("users").insert({ id, orgId: <id de A>, email, name, role: "editor", passwordHash: "x", createdAt })`.

- **C1** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 10 }`, la empresa A registrada y el reloj en
  `2026-12-10T15:00:00.000Z` · Cuando crea un trabajo tres veces · Entonces las dos primeras responden 201 y la tercera
  402 con cuerpo `{ "error": "Llegaste al límite de 2 trabajos de tu plan este mes. Puedes cambiar de plan o esperar al
  próximo mes.", "code": "limite_trabajos" }`; y `GET /api/jobs` con la cookie de A lista exactamente 2 trabajos (los
  ids de las dos primeras respuestas)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C1 · crear por sobre trabajosMes responde 402 y no crea»
- **C2** · Dado `profesional` con `trabajosMes: 2`, la empresa A registrada y dos trabajos creados con el reloj en
  `2026-11-15T15:00:00.000Z` y en `2026-12-01T02:30:00.000Z` (30 de noviembre a las 23:30 en Santiago, UTC−3) · Cuando
  crea un trabajo con el reloj en `2026-12-01T02:45:00.000Z` y otro con el reloj en `2026-12-01T03:30:00.000Z` (1 de
  diciembre a las 00:30 en Santiago) · Entonces el primero responde 402 con `code` = `"limite_trabajos"` y el segundo 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C2 · el mes es el de Santiago en horario de verano»
- **C3** · Dado `profesional` con `trabajosMes: 2`, la empresa A registrada y dos trabajos creados con el reloj en
  `2026-06-15T15:00:00.000Z` y en `2026-07-01T03:30:00.000Z` (30 de junio a las 23:30 en Santiago, UTC−4) · Cuando crea
  un trabajo con el reloj en `2026-07-01T03:45:00.000Z` y otro con el reloj en `2026-07-01T04:30:00.000Z` (1 de julio a
  las 00:30 en Santiago) · Entonces el primero responde 402 con `code` = `"limite_trabajos"` y el segundo 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C3 · el mes es el de Santiago en horario de invierno»
- **C4** · Dado `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial")` (`inicial` con `trabajosMes: 3`), `profesional` con
  `trabajosMes: 2`, la empresa A registrada y el reloj en `2026-12-10T15:00:00.000Z` · Cuando crea un trabajo cuatro
  veces · Entonces las tres primeras responden 201 y la cuarta 402 con `error` = «Llegaste al límite de 3 trabajos de tu
  plan este mes. Puedes cambiar de plan o esperar al próximo mes.» (el límite sale del plan de la suscripción, RN-07)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C4 · el límite sale del plan de la empresa»
- **C5** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 2 }`, las empresas A y B registradas, el reloj en
  `2026-12-10T15:00:00.000Z`, dos trabajos creados por A y `pia@example.com` y `quique@example.com` agregados a B (B
  tiene 3 personas) · Cuando B crea un trabajo y, con Ana verificada, A invita con `POST /api/team { email:
  "dario@example.com", role: "editor" }` · Entonces el trabajo de B responde 201 y la invitación de A responde 201 (lo
  de una empresa no cuenta para la otra)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C5 · trabajos y personas de otra empresa no cuentan»
- **C6** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 3 }`, la empresa A registrada y Ana verificada ·
  Cuando A llama `POST /api/team` con `{ email: "bruno@example.com", role: "editor" }`, luego con `carla@example.com` y
  luego con `dario@example.com` · Entonces las dos primeras responden 201 y la tercera 402 con cuerpo `{ "error": "Tu plan
  permite 3 personas. Cambia de plan o quita a alguien para invitar.", "code": "limite_miembros" }`; el texto del cuerpo
  de `GET /api/team` con la cookie de A no contiene `dario@example.com`, y el doble de correo no guardó ningún mensaje con
  `para` = `dario@example.com`
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C6 · invitar por sobre miembros responde 402 y no invita»
- **C7** · Dado el estado final de C6 (Ana + 2 invitaciones pendientes) · Cuando A anula la invitación de
  `carla@example.com` con `DELETE /api/team/invitations/<id>` (id tomado de `GET /api/team`) y vuelve a llamar
  `POST /api/team { email: "dario@example.com", role: "editor" }` · Entonces la anulación responde 200 y la invitación
  responde 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C7 · anular una invitación libera un cupo»
- **C8** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 3 }`, la empresa A registrada, Ana verificada y
  `pia@example.com` y `quique@example.com` agregados a A (3 personas, 0 invitaciones) · Cuando A llama
  `POST /api/team { email: "dario@example.com", role: "editor" }`, después `DELETE /api/team/<id de quique>` y después
  repite el mismo `POST /api/team` · Entonces el primer `POST` responde 402 con `code` = `"limite_miembros"`, el `DELETE`
  responde 200 y el segundo `POST` responde 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C8 · las personas cuentan y quitar a una libera un cupo»
- **C9** · Dado el cambio construido · Cuando se corre desde la raíz `git grep -l -e limite_trabajos -e limite_miembros
  -e "Tu plan permite" -e "Llegaste al límite" -- capabase_core/src` · Entonces imprime exactamente una línea,
  `capabase_core/src/plataforma/limites.ts` (hoy no imprime nada)
  · **Verifica:** el comando (grep y no vitest: mide que la regla y sus textos viven en un solo módulo y que
  `capabase.ts` solo delega, issue «Notas»)
- **C10** · Dado el cambio completo del bloque 5 · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces ambos terminan con código 0 (ninguna prueba existente supera
  los límites de `profesional` sembrados: 150 trabajos y 10 miembros)
  · **Verifica:** los dos comandos desde la raíz (skill `reglas-proyecto`; antes,
  `test -d node_modules || pnpm install --frozen-lockfile`)

Camino de error y Regla D: el camino de error son los dos 402 con su mensaje literal (C1, C6). No hay pantalla en esta
RF (issue «Solo backend»): el feedback de progreso no aplica; mostrar el 402 es de la tanda C.

## 6. Riesgos y supuestos
- **Riesgo de datos:** RF-12 no escribe nada nuevo: solo impide escrituras (`jobs.insert`, la invitación) que hoy
  ocurren. Sin escrituras al orquestador ni correos nuevos. Las pruebas usan `MemoryStore` y carpeta temporal con datos
  inventados (RO-86, RO-45).
- **Riesgo de negocio:** un fallo en el conteo deja a una empresa sin poder crear trabajos (402 indebido); C2 y C3 fijan
  el borde del mes en Santiago con y sin horario de verano.
- **Riesgo de concurrencia:** dos `POST jobs` simultáneos con un cupo libre pueden pasar los dos (conteo y luego
  inserción, sin candado). La Spec no pide atomicidad; ningún Cn lo fija (P3).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (`src/engine/**`) y
  `capabase_core/src/plataforma/limites.ts` (`src/plataforma/**`, `riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto` §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **S1** · «Trabajos creados en el mes» = trabajos de la empresa en `jobs` cuyo `createdAt` cae en el mes calendario
  de Santiago en curso (diseño §7.3 «creados»). Si un trabajo borrado sigue contando no lo fija ningún Cn (P1).
- **S2** · «Por sobre» el límite = cuando el conteo ya es igual a `trabajosMes` o `miembros`, la acción siguiente
  responde 402 (diseño §7.3 «al llegar al límite»): con límite 2 se crean 2 y el 3.º falla.
- **S3** · El plan de la empresa es el `planId` de su suscripción (diseño §3), que RF-11 crea al registrar con
  `CAPABASE_PLAN_PRUEBA`; los límites se leen de `planes` (RF-10, RN-07). Por eso los Dado llenan `planes` antes de
  registrar la empresa: el resultado no depende de si RF-11 copia los límites o los lee del plan.
- **S4** · «Invitaciones pendientes» = las que `GET team` lista como pendientes (RF-08). La invitación vencida sin
  aceptar no la fija ningún Cn (P2).
- **S5** · `{n}` se escribe como número sin separador de miles; los Cn usan límites menores que 1.000 para no fijarlo
  (P4).
- **S6** · El 402 se lanza antes de escribir nada y después de las comprobaciones de rol de hoy (`requireRole`); el
  orden frente al 403 de correo sin verificar (RF-06), al 409 de correo repetido y al 402 `cuenta_suspendida` (RF-13) no
  lo fija ningún Cn: los Dado usan un admin verificado, correos nuevos y cuentas en `prueba`.
- **S7** · `Capabase.invite` sigue siendo la entrada de `POST team` después de RF-08 (`handler.ts:101`; `01-spec-RF-06.md`
  §4 la modifica en `capabase.ts`): la comprobación de `miembros` se llama desde ahí, aunque RF-08 lleve la creación de
  la invitación a otro módulo.

## 7. Preguntas abiertas
- P1 · ¿Un trabajo creado este mes y después borrado sigue contando para `trabajosMes`? RF-12 dice «trabajos creados en
  el mes»; contar los registros de `jobs` (S1) lo descuenta al borrar · **Bloquea:** no (ningún Cn lo fija) ·
  **Se resuelve con:** Spec §1.4 RF-12 y diseño §7.3.
- P2 · ¿Una invitación vencida (más de 7 días, RF-08) cuenta como pendiente para `miembros`? · **Bloquea:** no (ningún
  Cn lo fija; lo decide la definición de «pendiente» de RF-08) · **Se resuelve con:** Spec §1.3 RF-08 y la spec de RF-08
  de esta tanda.
- P3 · ¿Dos creaciones simultáneas con un solo cupo libre deben dejar pasar solo una? · **Bloquea:** no (la Spec no pide
  atomicidad; ningún Cn lo fija) · **Se resuelve con:** Spec §1.4 RF-12.
- P4 · ¿`{n}` va con separador de miles («1.000», como escribe RF-10 el plan Empresa) o sin él («1000»)? · **Bloquea:**
  no (los Cn usan límites menores que 1.000) · **Se resuelve con:** Spec §1.4 RF-10, RF-12 y §1.1 RN-06.
- P5 · ¿Qué límites aplican a una empresa creada antes de esta tanda, sin suscripción? · **Bloquea:** no (es de RF-11,
  que crea las suscripciones; ningún Cn de aquí lo fija) · **Se resuelve con:** Spec §1.4 RF-11 y su spec de esta tanda.

## 8. Fuera de la Spec
- Nada: el issue pide RF-12 tal como está en la Spec §1.4. Las franjas del 80 % y el 100 % (diseño §7.3) son de las
  pantallas y avisos de otras tandas.
