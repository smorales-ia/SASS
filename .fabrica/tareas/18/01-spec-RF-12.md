# Spec · tarea 18 · RF-12 · Límites del plan (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-12`, reescrita con `· respuestas: issue.md`) · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)
- **Reescrita con las dos rondas de Respuestas** (`issue.md:18-49`). Primera ronda: «se acepta el supuesto»
  (`issue.md:35`) para RF-12 · P1 (S1 → C11), P2 (S4 → C12), P3 (S8, sin atomicidad), P4 (S5 → C13) y P5 (supuesto S3
  de `01-spec-RF-11.md` → C14); INT-1 · P8 (`issue.md:29`, `capabase.ts` solo con cableado → C9). Segunda ronda: RF-12
  no tenía preguntas abiertas (`issue.md:49`); la respuesta RF-08 · P1 (`issue.md:44`, una invitación de otra empresa
  no anula ni cambia la de A) se aplica en C15. La numeración C1…C14 se conserva: `01-spec-INT-1.md` C9 cita RF-12 C6,
  C7 y C10, y su línea 352 cita RF-12 §4.

## 1. Objetivo
El núcleo aplica los dos límites del plan de cada empresa: crear un trabajo por sobre `trabajosMes` (contados en el mes
calendario de America/Santiago) e invitar por sobre `miembros` (personas más invitaciones pendientes) responden 402 con
su código y su mensaje fijo. Afecta a quien crea trabajos o invita en todos los nichos; solo núcleo y API, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-12** (fila del mapa: línea 67, sin ⚠): `trabajosMes` = trabajos creados en el mes calendario de
  America/Santiago; por sobre él, 402 `limite_trabajos` con su mensaje; `miembros` = personas + invitaciones pendientes;
  invitar por sobre él, 402 `limite_miembros` con su mensaje (los dos literales, en C1 y C6).
- Spec §1.4 · RF-10 (colección `planes` con `limites { trabajosMes, miembros }`; si no está vacía al arrancar no se
  siembra) y `01-spec-RF-10.md` §3 y C2. Spec §1.4 · RF-11 (la suscripción de cada empresa; crear cuenta deja `prueba`
  con los límites del plan `CAPABASE_PLAN_PRUEBA`) y `01-spec-RF-11.md` §3 y §4 (única puerta a `suscripciones` en
  `capabase_core/src/plataforma/suscripciones.ts`, su C14; la empresa sin suscripción recibe una en `prueba`, su S3; el
  uso de `GET account` se cuenta con la función de RF-12, su S7 y sus C9–C10). Mismo bloque 5.
- Spec §1.3 · RF-08 y `01-spec-RF-08.md` §3 (`POST team { email, name?, role }` → 201; `GET team` → `{ miembros,
  invitaciones }`; pendiente = no aceptada, no anulada, no vencida; vence a los 7 días; `DELETE team/invitations/:id` la
  anula y responde `{ ok: true }`, su S3) · RF-09 y `01-spec-RF-09.md` §3 (las invitaciones son registros `tipo:
  "invitacion"` con `oid` en la colección global `tokens`; `listTokens(store, { tipo: "invitacion", oid })` entrega las
  vigentes; solo `capabase_core/src/auth/tokens.ts` abre `tokens`, su C13 y S6, que nombra a RF-12 como usuaria) · RF-06
  y `01-spec-RF-06.md` §3 (sin correo verificado `POST team` responde 403: las pruebas de aquí invitan con un admin
  verificado). Bloque 4.
- `01-spec-RF-13.md` §3 NO (línea 104: el orden entre el 402 `cuenta_suspendida` y los 402 de RF-12 no se fija).
- Spec §1.1 · **RN-07** (planes y límites son datos, no constantes del código) · **RN-06** (textos fijos en español
  sobrio) · **RN-01** (un dato de una empresa no afecta a otra) · **RN-08** (un correo, una sola cuenta).
- Spec §1.2 · RF-01, RF-02 y RF-03 (b): `jobs` es colección por empresa y se abre solo encadenada a `paraEmpresa`
  (`01-spec-RF-03.md` C9 y S9); `users` sigue global con `orgId` en cada registro (`01-spec-RF-01.md` §3 NO y S5;
  `01-spec-RF-03.md` línea 259, «Nota para una hermana», que corrige lo que la versión anterior de esta spec decía de
  `users`); una búsqueda por `orgId` va con el filtro de igualdad o por `paraEmpresa`, nunca con un predicado
  `(u) => u.orgId === …` (`01-spec-RF-02.md` C11 y S5, que mide todo `capabase_core/src`).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §2 (`plataforma/` guarda los límites), §3 (`suscripciones` con
  `planId`), §7.3 («trabajos **creados**»; «al llegar al límite»).
- Código actual medido (FA-48, 5-dic-2026): no hay nada de RF-12 (Grep de `limite_trabajos|limite_miembros|Tu plan
  permite|Llegaste al límite|trabajosMes` en `capabase_core/` sin resultados; `capabase_core/src/plataforma/` no existe).
  Crear trabajo: `Capabase.createJob` (`capabase_core/src/engine/capabase.ts:520-559`, `requireRole` en 521 y único
  `jobs.insert` en 554). Borrar trabajo: `Capabase.deleteJob` (`capabase.ts:576-582`, quita el registro de `jobs`), ruta
  `DELETE jobs/:id` (`capabase_core/src/api/handler.ts:172`). Invitar: `Capabase.invite` (`capabase.ts:321`), llamado por
  `POST team` (`handler.ts:101`). Un `HttpError(status, mensaje, code)` (`capabase_core/src/util/misc.ts:76-77`) ya sale
  como `{ error, code }` con su status (`handler.ts:228`). `capabase_core/src/util/chile.ts` no tiene ninguna función de
  mes ni de zona horaria.
- Issue #18, «Notas» (`issue.md:16`): solo backend; módulos nuevos en `capabase_core/src/plataforma/`; sin dependencias
  nuevas.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - `issue.md:35` («Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec»): RF-12 · P1 → S1 (un
    trabajo borrado deja de contar, C11); P2 → S4 (pendiente = lo que `GET team` lista; la vencida no cuenta, C12); P3 →
    S8 (sin atomicidad); P4 → S5 (`{n}` sin separador de miles, C13); P5 → el supuesto S3 de `01-spec-RF-11.md` (la
    empresa sin suscripción recibe una en `prueba` con `CAPABASE_PLAN_PRUEBA`, C14).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado (líneas que crean o pasan
    módulos y delegan, sin lógica propia) → §3 SÍ y C9.
  - RF-08 · P1 (`issue.md:44`): una invitación de otra empresa al mismo correo nunca anula ni cambia la de A, que A sigue
    viendo en `GET team` → sigue pendiente y cuenta para `miembros` de A (C15).
  - Segunda ronda, `issue.md:49`: el resto de las preguntas quedan con su supuesto; RF-12 no tenía ninguna.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/engine/**` es riesgo alto; código en inglés salvo los nombres que fija la Spec.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Crear un trabajo (`POST jobs` → `Capabase.createJob`) cuando la empresa ya tiene `trabajosMes` trabajos creados en el
  mes calendario de America/Santiago en curso responde 402 con `code: "limite_trabajos"` y el mensaje de RF-12 con
  `{n}` = `trabajosMes`, y no crea el trabajo.
- El mes se mide en la hora de America/Santiago (con su cambio de horario), no en UTC: un trabajo creado a las 23:30
  del último día del mes en Santiago cuenta para ese mes aunque en UTC ya sea el mes siguiente.
- Los trabajos que cuentan son los registros de `jobs` de la empresa con `createdAt` en ese mes: borrar uno
  (`DELETE jobs/:id`) libera su cupo (S1).
- Invitar (`POST team` → `Capabase.invite`) cuando personas de la empresa + invitaciones pendientes ya suman `miembros`
  responde 402 con `code: "limite_miembros"` y el mensaje de RF-12 con `{n}` = `miembros`, y no crea la invitación ni
  envía correo.
- Invitaciones pendientes = las que `GET team` lista en `invitaciones` (RF-08: no aceptadas, no anuladas, no vencidas):
  anular una, quitar a una persona o que una invitación venza libera un cupo de `miembros` (S4). Una invitación de otra
  empresa al mismo correo no cambia el conteo de A (respuesta RF-08 · P1).
- `{n}` se escribe como número entero sin separador de miles («1000», no «1.000») (S5).
- Los límites salen del plan de la suscripción de la empresa, leído de la colección `planes` (RN-07: el código no fija
  números de límite); la suscripción se obtiene por `capabase_core/src/plataforma/suscripciones.ts` de RF-11. Una
  empresa sin suscripción recibe la de `prueba` con `CAPABASE_PLAN_PRUEBA` y se le aplican sus límites (S3 de RF-11).
- Los trabajos, personas e invitaciones de otra empresa no cuentan (RN-01). `jobs` se lee por `paraEmpresa`; `users`
  por el filtro de igualdad `{ orgId }` (o por `paraEmpresa`); las invitaciones por las funciones de
  `capabase_core/src/auth/tokens.ts` (RF-09) o de `capabase_core/src/cuentas/invitaciones.ts` (RF-08). `limites.ts` no
  abre `tokens` ni `suscripciones` ni busca por `orgId` con un predicado.
- La lógica (conteo, comparación, los dos mensajes y los dos códigos) vive en `capabase_core/src/plataforma/limites.ts`,
  que exporta también el conteo de uso del mes y de miembros para `GET account` (`01-spec-RF-11.md` S7). `createJob` e
  `invite` de `capabase.ts` solo la llaman, antes de escribir nada: líneas de cableado, sin lógica propia (respuesta
  INT-1 · P8).

**NO**
- La colección `planes`, su semilla y `GET plans` (→ #18 RF-10 · Spec §1.4 · `01-spec-RF-10.md` §3 SÍ, mismo bloque 5).
- La suscripción, sus estados, `CAPABASE_PLAN_PRUEBA` / `CAPABASE_DIAS_PRUEBA`, crear la suscripción faltante y
  `GET account` con uso y límites (→ #18 RF-11 · Spec §1.4 · `01-spec-RF-11.md` §3 SÍ, mismo bloque 5). Aquí solo se
  usan; `capabase_core/src/plataforma/cuenta.ts` (de RF-11) importa el conteo de `limites.ts`, pero ese archivo es de RF-11.
- El 402 `cuenta_suspendida` de la solo lectura (→ #18 RF-13 · Spec §1.4 · `01-spec-RF-13.md` §3 SÍ, mismo bloque 5).
- La invitación por enlace, `GET team` con `invitaciones`, `DELETE team/invitations/:id`, reenviar, aceptar y la regla
  de un solo enlace vigente por correo y empresa (→ #18 RF-08 · Spec §1.3 · `01-spec-RF-08.md` §3 SÍ, bloque 4); la
  colección `tokens` y `listTokens` (→ #18 RF-09 · Spec §1.3 · `01-spec-RF-09.md` §3 SÍ, bloque 4); el 403 de correo
  sin verificar (→ #18 RF-06 · Spec §1.3 · `01-spec-RF-06.md` §3 SÍ, bloque 4).
- Las franjas de cuota del 80 % y el 100 % y sus avisos `cuota_80` / `cuota_100` (diseño §7.3; Spec §1.7 tabla de
  textos y §1.9: avisos de cuota de la tanda B y pantallas de la tanda C, sin número de issue, recepción «Pedidos
  hermanos»).
- Cambiar de plan o contratar (Spec §1.6, tanda B sin número de issue); límites por empresa distintos de los del plan.
- Un candado o transacción para que dos creaciones simultáneas no pasen el límite (S8).
- Entradas de bitácora nuevas, métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`,
  pantallas de los nichos, `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`),
  `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts` (el 402 ya sale por `handler.ts:228`; no hay
  rutas nuevas), `capabase_core/src/cuentas/invitaciones.ts` (de RF-08), `capabase_core/src/auth/tokens.ts` (de RF-09),
  `capabase_core/src/plataforma/suscripciones.ts` y `capabase_core/src/plataforma/planes.ts` (de RF-11 y RF-10),
  dependencias nuevas, refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/limites.ts` | crear | límites del plan de la empresa; contar trabajos creados en el mes de America/Santiago y personas + invitaciones pendientes (funciones exportadas, las usa RF-11); lanzar los dos 402 con su código y su mensaje |
| `capabase_core/src/util/chile.ts` | modificar | (si el constructor la pone aquí) función sin dependencias del inicio y fin del mes calendario de America/Santiago para una fecha (`Intl` con `timeZone`) |
| `capabase_core/src/engine/capabase.ts` | modificar | solo el cableado: `createJob` e `invite` llaman a `plataforma/limites.ts` antes de escribir |
| `capabase_core/test/limites.test.ts` | crear | pruebas de C1…C8 y C11…C15 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba comunes (inventados): `Capabase` armado como en `capabase_core/test/api.test.ts` (pack
de prueba con una plantilla, carpeta temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`) sobre un `MemoryStore`
cuya colección `planes` se llena **antes** de crear el `Capabase` (así no se siembra, `01-spec-RF-10.md` C2) con
`{ id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "", limites: { trabajosMes: 3, miembros: 10 },
visible: true, orden: 1 }` y `{ id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "",
limites: <según el criterio>, visible: true, orden: 2 }`; `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "profesional")` antes de
crear el `Capabase`, salvo que el criterio diga otra cosa; el doble de correo de `01-spec-RF-08.md` (inyectado por
`CapabaseConfig.correo`, RF-26), que guarda cada llamada `{ para, asunto, texto, html }`; reloj con
`vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime`. Rutas por `createHandlers(app)` con
`new Request("http://localhost/api/<ruta>")`. «Registrar la empresa A» = `POST /api/auth/register { orgName: "Empresa
Prueba A", name: "Ana", email: "ana@example.com", password: "secreta123" }` (B igual con «Empresa Prueba B», «Beto» y
`beto@example.com`); «crear un trabajo» = `POST /api/jobs { templateId: <id de la plantilla del pack>, name: "Trabajo
Prueba" }` con la cookie de la empresa; «verificar a Ana» (o a Beto) = `store.collection("users").update(<id>, (u) => {
u.correoVerificado = true })`; «agregar a X a A» = `store.collection("users").insert({ id, orgId: <id de A>, email,
name, role: "editor", passwordHash: "x", createdAt })` (inserción directa en `users`, como `01-spec-RF-03.md` S6).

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
  de `GET /api/team` con la cookie de A no contiene `dario@example.com`, y el doble de correo no guardó ninguna llamada con
  `para` = `dario@example.com`
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C6 · invitar por sobre miembros responde 402 y no invita»
- **C7** · Dado el estado final de C6 (Ana + 2 invitaciones pendientes) · Cuando A anula la invitación de
  `carla@example.com` con `DELETE /api/team/invitations/<id>` (id tomado de `invitaciones` de `GET /api/team`) y vuelve a
  llamar `POST /api/team { email: "dario@example.com", role: "editor" }` · Entonces la anulación responde 200 y la
  invitación responde 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C7 · anular una invitación libera un cupo»
- **C8** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 3 }`, la empresa A registrada, Ana verificada y
  `pia@example.com` y `quique@example.com` agregados a A (3 personas, 0 invitaciones) · Cuando A llama
  `POST /api/team { email: "dario@example.com", role: "editor" }`, después `DELETE /api/team/<id de quique>` y después
  repite el mismo `POST /api/team` · Entonces el primer `POST` responde 402 con `code` = `"limite_miembros"`, el `DELETE`
  responde 200 y el segundo `POST` responde 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C8 · las personas cuentan y quitar a una libera un cupo»
- **C9** · Dado el cambio construido · Cuando se corre desde la raíz `git grep -l -e limite_trabajos -e limite_miembros
  -e "Tu plan permite" -e "Llegaste al límite" -- capabase_core/src` · Entonces imprime exactamente una línea,
  `capabase_core/src/plataforma/limites.ts` (hoy no imprime nada: medido el 5-dic-2026 con Grep de esos cuatro textos en
  `capabase_core/`, sin resultados)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 (`capabase.ts` solo cablea)
  · **Verifica:** el comando (grep y no vitest: mide que la regla y sus textos viven en un solo módulo y que
  `capabase.ts` solo delega)
- **C10** · Dado el cambio completo del bloque 5 · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces ambos terminan con código 0 (ninguna prueba existente supera
  los límites de `profesional` sembrados, 150 trabajos y 10 miembros, y la lista blanca de RF-03 en
  `capabase_core/test/aislamiento.test.ts` sigue en verde con `limites.ts` leyendo `jobs` por `paraEmpresa`)
  · **Verifica:** los dos comandos desde la raíz (skill `reglas-proyecto`; antes,
  `test -d node_modules || pnpm install --frozen-lockfile`)
- **C11** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 10 }`, la empresa A registrada, el reloj en
  `2026-12-10T15:00:00.000Z` y dos trabajos creados (ids J1 y J2) · Cuando crea un tercer trabajo, después llama
  `DELETE /api/jobs/<J1>` con la cookie de A y después crea otro trabajo · Entonces el tercero responde 402 con `code` =
  `"limite_trabajos"`, el `DELETE` responde 200 y el último responde 201
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S1 de RF-12 · P1, el trabajo borrado deja de contar)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C11 · borrar un trabajo del mes libera un cupo»
- **C12** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 2 }`, la empresa A registrada, Ana verificada
  y el reloj en `2026-12-01T12:00:00.000Z` (T) · Cuando A llama `POST /api/team { email: "bruno@example.com", role:
  "editor" }`, luego `POST /api/team { email: "carla@example.com", role: "editor" }`, mueve el reloj a T + 8 días
  (`2026-12-09T12:00:00.000Z`) y repite el `POST` de `carla@example.com` · Entonces el primero responde 201, el segundo
  402 con `code` = `"limite_miembros"` y el tercero 201 (la invitación de Bruno venció a los 7 días y ya no es pendiente)
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S4 de RF-12 · P2, pendiente = lo que lista `GET team`)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C12 · una invitación vencida no cuenta para miembros»
- **C13** · Dado `profesional` con `limites { trabajosMes: 1000, miembros: 10 }`, la empresa A registrada, el reloj en
  `2026-12-10T15:00:00.000Z` y 1000 registros insertados con `store.paraEmpresa(<id de A>).collection("jobs").insert({
  id: "job_prueba_<i>", orgId: <id de A>, createdAt: "2026-12-05T15:00:00.000Z" })` (i de 1 a 1000) · Cuando A crea un
  trabajo · Entonces responde 402 con cuerpo `{ "error": "Llegaste al límite de 1000 trabajos de tu plan este mes. Puedes
  cambiar de plan o esperar al próximo mes.", "code": "limite_trabajos" }`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S5 de RF-12 · P4, `{n}` sin separador de miles)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C13 · el límite se escribe sin separador de miles»
- **C14** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 10 }`, la empresa A registrada, el reloj en
  `2026-12-10T15:00:00.000Z` y después su registro de suscripción quitado con
  `store.paraEmpresa(<id de A>).collection("suscripciones").remove(<id de ese registro>)` (empresa sin suscripción, como
  las anteriores a esta tanda) · Cuando crea un trabajo tres veces · Entonces las dos primeras responden 201 y la tercera
  402 con `error` = «Llegaste al límite de 2 trabajos de tu plan este mes. Puedes cambiar de plan o esperar al próximo
  mes.» (se le aplican los límites de `CAPABASE_PLAN_PRUEBA`; ninguna responde 500)
  · **Respuesta:** issue.md §Respuestas (línea 35: RF-12 · P5 queda con el supuesto S3 de `01-spec-RF-11.md`)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C14 · una empresa sin suscripción usa el plan de prueba»
- **C15** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 2 }`, las empresas A y B registradas, Ana y
  Beto verificados, el reloj en `2026-12-10T15:00:00.000Z` y `POST /api/team { email: "comun@example.com", role:
  "editor" }` de A respondido 201 · Cuando B llama `POST /api/team { email: "comun@example.com", role: "editor" }` y
  después A llama `POST /api/team { email: "otro@example.com", role: "editor" }` · Entonces la de B responde 201 y la
  segunda de A responde 402 con `code` = `"limite_miembros"` (la invitación de A a `comun@example.com` sigue pendiente y
  cuenta: Ana + 1 = 2), y `invitaciones` de `GET /api/team` con la cookie de A sigue trayendo `comun@example.com`
  · **Respuesta:** issue.md §Respuestas RF-08 · P1 (`issue.md:44`: una invitación de otra empresa nunca anula ni cambia
  la de A)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C15 · la invitación de otra empresa al mismo correo no libera cupo en A»
- **C16** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -nE "[\"'](tokens|suscripciones)[\"']|\.(find|findOne)\(\(?\w+\)? => \w+\.(orgId|email) ===" capabase_core/src/plataforma/limites.ts`
  · Entonces no imprime nada (sale con código 1): `limites.ts` no abre `tokens` ni `suscripciones` (las abren solo
  `auth/tokens.ts` y `plataforma/suscripciones.ts`, `01-spec-RF-09.md` C13 y `01-spec-RF-11.md` C14) y no busca por
  `orgId` con un predicado (`01-spec-RF-02.md` C11). Hoy el archivo no existe (grep sale con código 2)
  · **Verifica:** el comando (grep y no vitest: mide por dónde lee el módulo, no un comportamiento)

Camino de error y Regla D: el camino de error son los dos 402 con su mensaje literal (C1, C6, C13). No hay pantalla en
esta RF (issue «Solo backend»): el feedback de progreso no aplica; mostrar el 402 es de la tanda C.

## 6. Riesgos y supuestos
- **Riesgo de datos:** RF-12 no escribe nada nuevo por sí misma: solo impide escrituras (`jobs.insert`, la invitación y
  su correo) que hoy ocurren. La única escritura que puede disparar es la de RF-11 (crear la suscripción faltante de
  una empresa antigua, C14), que es de RF-11. Sin escrituras al orquestador ni correos nuevos. Las pruebas usan
  `MemoryStore`, carpeta temporal, el doble de correo y datos inventados (RO-86, RO-45).
- **Riesgo de negocio:** un fallo en el conteo deja a una empresa sin poder crear trabajos (402 indebido); C2 y C3 fijan
  el borde del mes en Santiago con y sin horario de verano. Como borrar libera cupo (C11), una empresa puede crear,
  borrar y volver a crear: es lo que aceptó el responsable (S1).
- **Riesgo de concurrencia:** dos `POST jobs` simultáneos con un cupo libre pueden pasar los dos (conteo y luego
  inserción, sin candado). Aceptado (S8); ningún Cn lo fija.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (`src/engine/**`) y
  `capabase_core/src/plataforma/limites.ts` (`src/plataforma/**`, `riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto` §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** C6–C8, C12 y C15 usan `POST team`, `GET team` y `DELETE team/invitations/:id` de RF-08,
  las invitaciones en `tokens` de RF-09 y la verificación de RF-06 (bloque 4); C4 y C14 usan la suscripción de RF-11;
  C13 y C14, `paraEmpresa` de RF-01 (bloque 1). Si el bloque 4 queda PARCIAL, C6–C8, C12 y C15 no tienen las rutas que
  llaman. C15 depende además de que RF-09 aplique la respuesta RF-08 · P1 (anular por correo **y** empresa en
  `invitacion`; su S11 anterior anulaba entre empresas).
- **S1** · «Trabajos creados en el mes» = registros de `jobs` de la empresa cuyo `createdAt` cae en el mes calendario
  de Santiago en curso (diseño §7.3 «creados»); un trabajo borrado deja de contar (C11). Fuente: `issue.md:35`.
- **S2** · «Por sobre» el límite = cuando el conteo ya es igual a `trabajosMes` o `miembros`, la acción siguiente
  responde 402 (diseño §7.3 «al llegar al límite»): con límite 2 se crean 2 y el 3.º falla. Fuente: `issue.md:35`.
- **S3** · El plan de la empresa es el `planId` de su suscripción (diseño §3, `01-spec-RF-11.md` §3), que RF-11 crea al
  registrar con `CAPABASE_PLAN_PRUEBA`; los límites se leen de `planes` (RF-10, RN-07). Por eso los Dado llenan `planes`
  antes de registrar la empresa.
- **S4** · «Invitaciones pendientes» = las que `GET team` lista en `invitaciones` (`01-spec-RF-08.md` §3: no aceptadas,
  no anuladas, no vencidas): una vencida no cuenta (C12), igual que en el uso de `GET account` (`01-spec-RF-11.md` C10);
  la de otra empresa al mismo correo no la cambia (C15). Fuente: `issue.md:35` y `issue.md:44`.
- **S5** · `{n}` se escribe como entero sin separador de miles (C13). Fuente: `issue.md:35`.
- **S6** · El 402 se lanza antes de escribir nada y después de las comprobaciones de rol de hoy (`requireRole`,
  `capabase.ts:521`); el orden frente al 403 de correo sin verificar (RF-06), al 409 de correo con cuenta (RF-08) y al
  402 `cuenta_suspendida` (RF-13) no se fija: los Dado usan un admin verificado, correos nuevos y cuentas en `prueba`.
  Fuente: `issue.md:35` y `01-spec-RF-13.md` §3 NO.
- **S7** · `Capabase.invite` sigue siendo la entrada de `POST team` después de RF-08 (`handler.ts:101`;
  `01-spec-RF-08.md` §4 la hace delegar en `cuentas/invitaciones.ts`): la comprobación de `miembros` se llama desde
  `invite` en `capabase.ts`, antes de delegar, y no desde `cuentas/invitaciones.ts`, que no está en §4.
- **S8** · No se exige atomicidad entre contar y escribir (la Spec no la pide). Fuente: `issue.md:35` (RF-12 · P3).
- **S9** · `users` es global con `orgId` en cada registro (`01-spec-RF-01.md` §3 NO y S5); las personas de una empresa
  se cuentan con `find({ orgId })` o por `paraEmpresa(orgId).collection("users")`. Fuente: `01-spec-RF-03.md` S9 y línea
  259 · `01-spec-RF-02.md` S5.

## 7. Preguntas abiertas
Ninguna: RF-12 · P1…P5 quedaron resueltas por `issue.md:35` (S1, S4, S8, S5 y el S3 de `01-spec-RF-11.md`; C11…C14) y
la segunda ronda no trae preguntas de esta spec (`issue.md:49`); su respuesta RF-08 · P1 está en C15.

## 8. Fuera de la Spec
- Nada: el issue pide RF-12 tal como está en la Spec §1.4. Las franjas del 80 % y el 100 % (diseño §7.3) son de las
  pantallas y avisos de otras tandas.
