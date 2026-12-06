# Spec · bloque 7/8 · consola y soporte (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-15 · C1». -->

- **Bloque:** 7/8 · **RF:** RF-15, RF-16, RF-17 · **Base:** no

---

<!-- 01-spec-RF-15.md -->
# Spec · tarea 18 · RF-15 · Consola: empresas (tanda A, bloque 7)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-15`, reescrita con
  `· respuestas: issue.md`) · **Tanda:** bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17)
- **Reescrita con las dos rondas de Respuestas** (`issue.md:18-49`). Primera ronda: RF-14 (IP no permitida), INT-1 · P3
  (marca `operador: true`, responde RF-15 · P5), INT-1 · P5, INT-1 · P7, INT-1 · P8 y la línea 35 (cierra RF-15 · P1, P2,
  P3, P4, P6 y RF-11 · P1). Segunda ronda: RF-16 · P1 (`issue.md:48`, los `cobros` de una empresa dada de baja se conservan:
  C21, S10) y RF-14 · P1 (`issue.md:45`, las rutas de operador con sesión: C15). Las demás respuestas de la segunda ronda no
  tocan esta RF.
- **Cambio frente a la versión anterior:** `01-spec-RF-16.md` ya está reescrita con la respuesta RF-16 · P1 y crea el lector de
  cobros de todas las empresas en `capabase_core/src/datos/cobros-plataforma.ts` (su §3 SÍ y §4). Esta RF lo reutiliza: la
  fila `datos/cobros.ts` «crear o modificar» de la versión anterior se reemplaza por esa ruta (§3, §4, C16, §6).

## 1. Objetivo
El núcleo da al operador de la plataforma (no a los usuarios de las empresas) tres lecturas de la consola: un resumen
de todas las empresas (`GET plataforma/summary`), la lista de empresas con búsqueda y filtros (`GET plataforma/orgs`) y
el detalle de una empresa (`GET plataforma/orgs/:id`). Sirve para atender y vender el SaaS sin entrar a la base. Los
montos salen como texto exacto (RN-05). Solo API, motor y pruebas: la pantalla `/plataforma` es de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-15** (mapa: «Def.» 75 (§1.5), sin ⚠): `GET plataforma/summary` (empresas por estado, altas de 30
  días, ingreso mensual recurrente con suma exacta, cobros del mes; montos según RN-05); `GET plataforma/orgs` con
  búsqueda y filtros por estado y plan (nombre, plan, estado, uso del mes, miembros, último ingreso, alta);
  `GET plataforma/orgs/:id` con suscripción, perfil de facturación, uso, miembros sin datos sensibles, cobros, avisos y
  bitácora.
- Spec §1.1 · **RN-05** (CLP en texto canónico sin decimales; `sumDecimals` / `equalDecimals`) · **RN-01** (los datos de
  una empresa no se mezclan con los de otra) · **RN-04** (acciones del operador con motivo, en la bitácora de plataforma y
  en la de la empresa: las escribe RF-16; aquí se lee la de la empresa, S8).
- Spec §1.5 · **RF-14** (bloque 6). `01-spec-RF-14.md` §3 SÍ: una sola función de `capabase_core/src/plataforma/operadores.ts`
  resuelve la sesión de operador o lanza 401 «Tu sesión terminó. Vuelve a entrar.», y «toda ruta con `operador: true` y
  `sesion: true` la usa (RF-15…RF-17 la reutilizan)»; el corte por IP de toda ruta `plataforma/…` (IP = primer valor de
  `x-forwarded-for`); el ayudante `entrarComoOperador(app, handlers, { email, nombre })` → `{ cookie, id, backupCodes }` en
  `capabase_core/test/ayudantes/operador.ts` (su §4).
- Spec §1.5 · **RF-16** (mismo bloque 7). `01-spec-RF-16.md` §3 SÍ (lectura de cobros de todas las empresas en
  `capabase_core/src/datos/`) y §4: crea `capabase_core/src/datos/cobros-plataforma.ts`, «lector de `cobros` de todas las
  empresas, también de las dadas de baja (lista y búsqueda por id), para la consola»; su §6 «Bloque 7 compartido». RF-17
  (mismo bloque, spec aparte): solo para el NO.
- Spec §1.4 · RF-10 (`planes`, `precioMensual` texto CLP o vacío; `capabase_core/src/plataforma/planes.ts`) · RF-11
  (`suscripciones` en `capabase_core/src/plataforma/suscripciones.ts`, estados `prueba`, `activa`, `pago_pendiente`,
  `suspendida` y `suspendidaPor`; la suscripción faltante nace al leerla: `01-spec-RF-11.md` §3 y C14) · RF-12 (uso del mes y
  miembros = personas + invitaciones pendientes, funciones exportadas de `capabase_core/src/plataforma/limites.ts`,
  `01-spec-RF-12.md` §4).
- Spec §1.7 · RF-25 (colección `avisos` con `evento`, `canal`, `estado`, `intentos`, `asunto`, `cuerpo`, `creado`, `error?`;
  módulo `capabase_core/src/avisos/avisos.ts`; `01-spec-RF-25.md` §4 y C15). Spec §1.3 · RF-06 (crear cuenta envía la
  verificación: deja avisos de la empresa desde su registro).
- Spec §1.2 · RF-01 (`cobros`, `avisos`, `suscripciones`, bitácora: solo por `store.paraEmpresa(orgId)`) · RF-02 (filtro de
  igualdad) · RF-03 (`RUTAS`, matriz y lista blanca; `01-spec-RF-03.md` C1, C4, C9, C10: las entradas con `operador: true`
  no son públicas ni entran en la matriz; una lectura de `cobros` de todas las empresas solo vive en
  `capabase_core/src/datos/`, su S8).
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - RF-14 (`issue.md:21`): una IP fuera de `CAPABASE_OPERADOR_IPS` recibe 404 «Ruta no encontrada» en toda ruta `plataforma/…`
    (también las tres de esta RF: C20).
  - INT-1 · P3 (`issue.md:24`, responde RF-15 · P5): las rutas del operador llevan en `RUTAS` la marca propia `operador: true`;
    no son públicas ni de sesión de empresa y la matriz de RF-03 no las cubre (C15, C16; sin archivo de casos).
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` salen del `git diff` de C19; basta con que pasen.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos`. El detalle igual no
    entrega `asunto` ni `cuerpo` (S7).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` puede crecer solo con cableado (C17).
  - Línea 35 (`issue.md:35`, «se acepta el supuesto»): RF-15 · P1 (S2), P2 (S3), P3 (S6), P4 (S8), P6 (S5); RF-11 · P1
    (S4: la suscripción faltante nace en `prueba` contando desde ese momento).
  - RF-14 · P1, segunda ronda (`issue.md:45`): las rutas de `plataforma/operators` son de RF-14; `01-spec-RF-14.md` §3 las
    deja con `operador: true` y `sesion: true`, la forma que también llevan las tres de aquí (C15).
  - RF-16 · P1, segunda ronda (`issue.md:48`): `DELETE org` no borra los `cobros` de la empresa; se conservan con el `orgId`
    como único vínculo y `GET plataforma/payments` los sigue listando con `empresa` vacío. De ahí C21 y S10 (P1, no bloquea).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §3 (campos de `cobros`, `avisos`, `orgs.perfilFacturacion`), §8.3
  (pantallas Resumen, Empresas, Detalle: «ingreso mensual recurrente (suma exacta de los planes activos con precio)»),
  §14 (rutas con sesión de operador, prefijo `plataforma/`), §16 (operador abusivo, fuga en logs).
  `capa_estructura_sass/04-prompts-v0.md` líneas 73, 79, 82–86 (tipos `Miembro`, `Cobro`, `EmpresaResumen`,
  `ResumenPlataforma`, `EnvioAviso`).
- Código medido (FA-48, esta vuelta): `capabase_core/src/plataforma/`, `capabase_core/src/datos/`, `capabase_core/src/avisos/`,
  `capabase_core/src/cuentas/` y `capabase_core/src/api/rutas.ts` no existen (Glob sin resultados): nada de esto está hecho.
  `capabase_core/src/engine/capabase.ts:253` (`register` deja «organización creada» en `org_audit`), `:277` (`lastLoginAt` se
  escribe al entrar; `01-spec-RF-04.md` lo mantiene), `:475–479` (búsqueda de trabajos con `normalizeText`), `:1288–1311`
  (`GET audit`: más reciente primero, 100 por omisión), `:1317` y `:1366` (404 «La organización no existe»), `:1363–1384`
  (`deleteOrg` con `confirmacion` = nombre exacto; borra `users`, `orgs`, `jobs`, `catalog_items`, `org_audit`);
  `capabase_core/src/api/handler.ts:83` (401 «Tu sesión terminó. Vuelve a entrar.»), `:112` (`DELETE org` lee
  `confirmacion`), `:226` (404 «Ruta no encontrada»), `:230` (500 «Algo no salió bien. Inténtalo de nuevo en unos
  segundos.»); `capabase_core/src/util/chile.ts:105–119` (`sumDecimals` con `BigInt`; `sumDecimals([])` = `"0"`).
- Issue #18, «Notas» (`issue.md:16`): solo backend; módulos en `capabase_core/src/plataforma/` y `capabase_core/src/datos/`;
  `capabase.ts` delega; sin dependencias nuevas.
- ADR-002 · ADR-034 · RO-26 (pnpm desde la raíz) · RO-86 (datos inventados) · RO-45 (`.data/` no se sube).
- Skill `reglas-proyecto`: montos con `sumDecimals`/`equalDecimals`, nunca `Number`; prueba del núcleo en
  `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta); `src/api/**` y
  `src/engine/**` riesgo alto.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Las tres rutas responden solo a una sesión de operador vigente (la de RF-14). Sin ella —sin cookie, o con la cookie o
  el `Authorization: Bearer` de un usuario de una empresa, aunque sea admin— responden 401 «Tu sesión terminó. Vuelve a
  entrar.» y no entregan datos.
- Con `CAPABASE_OPERADOR_IPS` definida, una llamada a cualquiera de las tres desde otra IP responde 404 «Ruta no
  encontrada», aunque traiga una cookie de operador vigente (respuesta RF-14).
- `GET plataforma/summary` → 200 `{ porEstado, altas30, ingresoMensual, cobrosMes }`:
  - `porEstado`: cuántas empresas hay en cada estado, siempre con las cuatro claves `prueba`, `activa`,
    `pago_pendiente`, `suspendida` (0 si no hay);
  - `altas30`: empresas con `createdAt` ≥ ahora − 30 días;
  - `ingresoMensual`: texto canónico, suma exacta (`sumDecimals`) del `precioMensual` del plan de cada empresa en
    `activa` cuyo plan tiene precio; `pago_pendiente` no cuenta (S2);
  - `cobrosMes`: texto canónico, suma exacta de `monto` de los cobros en estado `pagado` con `fecha` en el mes calendario
    actual de America/Santiago (S3), de todos los cobros guardados, también los de una empresa dada de baja (S10).
- `GET plataforma/orgs` → 200 `{ items }`, un ítem por empresa con exactamente `id`, `nombre`, `plan` (nombre del
  plan), `estado`, `trabajosMes` (uso del mes, RF-12), `limiteTrabajos` (del plan), `miembros` (personas + invitaciones
  pendientes, RF-12), `ultimoIngreso` (el `lastLoginAt` más reciente de sus personas; sin la clave si nadie entró) y
  `alta` (`createdAt` de la empresa); ordenados por `alta` del más nuevo al más viejo (S5). Una empresa dada de baja no
  aparece.
- Filtros de `GET plataforma/orgs` por parámetros de consulta, combinables: `q` (búsqueda en el nombre, sin distinguir
  mayúsculas ni tildes, como la búsqueda de trabajos), `estado` (igual al estado) y `plan` (igual al id del plan). Un
  valor que ninguna empresa cumple da `{ items: [] }`.
- `GET plataforma/orgs/:id` → 200 con `empresa { id, nombre, alta }`, `suscripcion` (el registro de RF-11 de esa
  empresa), `plan` (el registro de RF-10), `perfilFacturacion` (el de `orgs`, o `null` si no tiene), `uso
  { trabajosMes, miembros }`, `limites { trabajosMes, miembros }`, `miembros`, `cobros`, `avisos` y `bitacora`.
  - `miembros`: cada persona de la empresa con solo `id`, `nombre`, `email`, `rol` y `ultimoIngreso` (si entró); nunca
    `passwordHash` ni otro campo de `users` (S6).
  - `cobros`: todos los cobros de la empresa, de `fecha` más nueva a más vieja, con `monto` como texto tal cual está
    guardado.
  - `avisos`: los avisos de la empresa (los 100 más recientes por `creado`), cada uno con solo `id`, `fecha` (= `creado`),
    `evento`, `canal`, `estado`, `intentos` y `error` (si lo tiene); nunca `asunto` ni `cuerpo` (S7).
  - `bitacora`: los eventos de la bitácora de esa empresa (`org_audit`), los 100 más recientes primero, cada uno
    `{ at, by, action, detail? }` (S8).
  - Nada de otra empresa en ninguna de esas partes (RN-01).
- `GET plataforma/orgs/:id` con un id que no es de ninguna empresa (también el de una dada de baja) → 404
  `{ "error": "La organización no existe" }` (mensaje que el motor ya usa, `capabase.ts:1317`).
- Una empresa sin suscripción (creada antes de RF-11) se ve en la consola con la suscripción que le da la función de
  RF-11 (`prueba`, una sola, S4).
- Las tres son de solo lectura: no escriben en `orgs`, `users`, `jobs`, `cobros`, `avisos` ni `org_audit` (S9).
- Error inesperado al leer → 500 con el mensaje genérico de hoy del handler, sin el texto del error.
- Las tres rutas entran en `RUTAS` (`capabase_core/src/api/rutas.ts`, de RF-03) con `metodo: "GET"`, `operador: true` y
  `sesion: true` (respuesta INT-1 · P3; forma de `01-spec-RF-14.md` §3); por esa marca no son públicas ni piden caso en la
  matriz de RF-03.
- La lógica vive en `capabase_core/src/plataforma/consola.ts`; las suscripciones se leen por `plataforma/suscripciones.ts`
  (RF-11), los avisos por `avisos/avisos.ts` (RF-25), el uso por `plataforma/limites.ts` (RF-12), la bitácora y los cobros
  de una empresa solo por `store.paraEmpresa(orgId)` (o por `plataforma/cobros.ts` de RF-16, que los lee así), y los cobros
  de todas las empresas (para `cobrosMes`) por el lector `capabase_core/src/datos/cobros-plataforma.ts` que crea RF-16 en
  este mismo bloque (una sola lectura entre empresas, `01-spec-RF-03.md` S8). `capabase.ts` solo cablea (respuesta
  INT-1 · P8).

**NO**
- Alta de operadores, su cookie `sameSite=strict`, sesión de 8 h, TOTP, cómo se comprueba `CAPABASE_OPERADOR_IPS`, la
  función que resuelve la sesión de operador y su 401, y el ayudante de prueba `entrarComoOperador` (→ #18 RF-14 ·
  Spec §1.5 · `01-spec-RF-14.md` §3 SÍ y §4, bloque 6). Esta RF solo usa esa sesión y ese filtro en sus tres rutas.
- Acciones sobre una empresa (`suspend`, `reactivate`, `change-plan`, `extend-trial`, `payments`, `sync`), catálogo de
  planes, `GET/PATCH/PUT plataforma/payments…`, `GET plataforma/notifications` y su reintento, `GET plataforma/audit`
  (bitácora de plataforma) y la fila de bitácora de los operadores (→ #18 RF-16 · Spec §1.5 · `01-spec-RF-16.md` §3 SÍ,
  mismo bloque 7). Escribir en `cobros` es de RF-16 y del cobro de la tanda B (Spec §1.6, sin número de issue).
- Crear el lector de cobros de todas las empresas `capabase_core/src/datos/cobros-plataforma.ts` y `plataforma/cobros.ts`
  (→ #18 RF-16 · Spec §1.5 · `01-spec-RF-16.md` §3 SÍ «Bitácora… salvo la lectura de cobros de todas las empresas» y §4,
  mismo bloque 7): aquí se reutilizan; §4 deja tocar el lector solo para sumarle una función que la consola necesite.
- Entrar como soporte (→ #18 RF-17 · Spec §1.5 · `01-spec-RF-17.md` §3 SÍ, mismo bloque 7).
- Crear o cambiar suscripciones y su regla para empresas sin suscripción (→ #18 RF-11 · Spec §1.4, `01-spec-RF-11.md`
  §3 SÍ) y cómo se cuenta el uso (→ #18 RF-12 · Spec §1.4, `01-spec-RF-12.md` §3 SÍ y §4): aquí se reutilizan.
- Qué borra o conserva `DELETE org` (→ #18 RF-16 · Spec §1.5, `01-spec-RF-16.md` §3 SÍ «Baja de la empresa»; y RF-04, RF-08,
  RF-09, RF-11, RF-25 · Spec §1.3, §1.4 y §1.7, respuesta RF-25 · P2): aquí solo se lee lo que queda.
- Las rutas del perfil de facturación (`GET/PUT account/billing-profile`, Spec §1.6 RF-19, tanda B sin número): aquí solo
  se lee el campo de `orgs`.
- La pantalla `/plataforma` (resumen, tabla, detalle) (Spec §1.9; tanda C sin número, recepción «Pedidos hermanos»; el
  issue pide «Solo backend»).
- Casos de las tres rutas en la matriz de aislamiento de RF-03 (`capabase_core/test/aislamiento/casos-*.ts`) y tocar
  `capabase_core/test/aislamiento.test.ts`: con `operador: true` no los llevan (respuesta INT-1 · P3).
- Paginación de la lista, las listas «Pruebas que terminan esta semana» y «Pagos pendientes» (ver §8).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), las pruebas existentes o de bloques
  cerrados (incluido el ayudante de RF-14), dependencias nuevas (`package.json` igual) o refactor vecino de `capabase.ts`
  o del enrutador.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/consola.ts` | crear | resumen, lista con filtros y detalle de empresas; sumas con `sumDecimals` |
| `capabase_core/src/datos/cobros-plataforma.ts` | modificar | (lo crea RF-16, mismo bloque 7) solo si le falta una función para leer los cobros de todas las empresas que `cobrosMes` necesita; sin abrir otra lectura entre empresas |
| `capabase_core/src/api/handler.ts` | modificar | `GET plataforma/summary`, `GET plataforma/orgs`, `GET plataforma/orgs/:id` tras el corte por IP y la sesión de operador de RF-14 |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) las tres entradas `GET` con `operador: true` y `sesion: true` |
| `capabase_core/src/types.ts` | modificar | `ResumenPlataforma`, `EmpresaResumen`, `DetalleEmpresa` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | (lo crea RF-11) solo si le falta una función para leer la suscripción de varias empresas; la colección sigue abierta solo ahí |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25) solo si le falta una función para listar los avisos de una empresa sin `asunto` ni `cuerpo` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado, si el handler lo necesita (exponer la consola armada); sin lógica de consola |
| `capabase_core/test/consola.test.ts` | crear | pruebas de C1…C15, C20 y C21 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos inventados. Escenario común («la plataforma de prueba»): `Capabase` con `MemoryStore`,
`secret: "s"`, sin `demo`; D = 86 400 000 ms; T = `2026-12-15T15:00:00.000Z` (12:00 del 15 de diciembre en Santiago).
Planes sembrados por RF-10 y cambiados directo en `planes`: `inicial` con `precioMensual: "19990"`, `profesional` con
`"49990"`, `empresa` con `""`. Empresas creadas con `POST auth/register` con el reloj (`vi.setSystemTime`) en su alta y su
suscripción cambiada después directo en `paraEmpresa(<id>).collection("suscripciones")` (el registro también deja los
avisos de verificación de RF-06; los criterios no dependen de ellos):

| Empresa | Admin | Alta | Estado · plan |
|---|---|---|---|
| A «Estudio Alfa» | `admin@alfa.test` | T − 40·D | `activa` · `profesional` |
| B «Estudio Beta» | `admin@beta.test` | T − 10·D | `activa` · `profesional` |
| C «Notaría Gamma» | `admin@gamma.test` | T − 5·D | `activa` · `inicial` |
| D «Oficina Delta» | `admin@delta.test` | T − 60·D | `activa` · `empresa` |
| E «Estudio Épsilon» | `admin@epsilon.test` | T − 2·D | `prueba` · `profesional` (como queda al registrarse) |
| F «Corredora Zeta» | `admin@zeta.test` | T − 90·D | `pago_pendiente` · `inicial` |
| G «Taller Eta» | `admin@eta.test` | T − 31·D | `suspendida` (`suspendidaPor: "impago"`) · `inicial` |

Además, en A: Beto (`beto@alfa.test`, `editor`, `hashPassword("secreta123")`) insertado en `users`; `admin@alfa.test`
entra con `POST auth/login` a T − D; tres trabajos insertados con `paraEmpresa(A).collection("jobs")` con `createdAt`
`2026-12-02T12:00:00.000Z`, `2026-12-14T12:00:00.000Z` y `2026-12-01T02:00:00.000Z` (30 de noviembre en Santiago);
`perfilFacturacion` puesto en su registro de `orgs`: `{ razonSocial: "Estudio Alfa SpA", rut: "11.111.111-1", giro:
"Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@alfa.test" }`; un
evento `{ at: <T − 5·D>, by: "admin@alfa.test", action: "evento de prueba alfa" }` en su `org_audit` y un aviso `av_a`
(`evento: "cuota_80"`, `canal: "correo"`, `estado: "enviado"`, `intentos: 1`, `asunto: "Asunto de prueba alfa"`,
`cuerpo: "Cuerpo de prueba alfa"`, `creado` T − 3·D). En B: un evento `{ at: <T − 5·D>, by: "admin@beta.test", action:
"evento de prueba beta" }` y un aviso `av_b` (`evento: "invitacion"`, `canal: "correo"`, `estado: "fallido"`, `intentos: 1`,
`error: "falla de prueba"`, `creado` T − 4·D; sin enlace en el cuerpo, respuesta INT-1 · P7).
Cobros insertados con `paraEmpresa(<empresa>).collection("cobros")` (`moneda: "CLP"`, `proveedor: "manual"`):
`c1` A `"49990"` `pagado` `2026-12-03T15:00:00.000Z` · `c2` C `"19990"` `pagado` `2026-12-01T02:00:00.000Z` (30 de
noviembre en Santiago) · `c3` B `"49990"` `pendiente` `2026-12-05T15:00:00.000Z` · `c4` C `"19990"` `pagado` `"2026-12-10"`
· `c5` A `"49990"` `pagado` `2026-11-03T15:00:00.000Z` · `c6` F `"19990"` `rechazado` `2026-12-04T15:00:00.000Z`.
Al final el reloj queda en T. «Cookie de operador» = la `cookie` que devuelve `entrarComoOperador(app, handlers, { email:
"operador@plataforma.test", nombre: "Operador Prueba" })` de `capabase_core/test/ayudantes/operador.ts` (RF-14, bloque 6:
alta, login y TOTP por el flujo real). Las llamadas van por `createHandlers(app)` con `Request` estándar y
`x-forwarded-for: 203.0.113.7`; `CAPABASE_OPERADOR_IPS` vacía salvo en C20.

- **C1** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/summary` con la cookie de operador ·
  Entonces responde 200 y el cuerpo es igual (`toEqual`) a `{ porEstado: { prueba: 1, activa: 4, pago_pendiente: 1,
  suspendida: 1 }, altas30: 3, ingresoMensual: "119970", cobrosMes: "69980" }` (`altas30` = B, C y E; `ingresoMensual`
  = A + B + C: D no tiene precio y F está en `pago_pendiente`; `cobrosMes` = c1 + c4: c2 es de noviembre en Santiago, c3 y
  c6 no están `pagado`)
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto de RF-15 · P1 y P2)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C1 · resumen de la plataforma»
- **C2** · Dado un `MemoryStore` con `profesional` en `precioMensual: "9007199254740993"` e `inicial` en `"2"`, dos
  empresas `activa` (una de cada plan) y dos cobros `pagado` con `fecha` `"2026-12-10"` y `monto` `"9007199254740993"` y
  `"2"`, reloj en T · Cuando se llama `GET /api/plataforma/summary` con la cookie de operador · Entonces `ingresoMensual`
  y `cobrosMes` son ambos estrictamente (`===`) el texto `"9007199254740995"` (sumando con `Number` daría otro)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C2 · las sumas son exactas»
- **C3** · Dado un `Capabase` con `MemoryStore` vacío (sin empresas) · Cuando se llaman `GET /api/plataforma/summary` y
  `GET /api/plataforma/orgs` con la cookie de operador · Entonces el primero es `{ porEstado: { prueba: 0, activa: 0,
  pago_pendiente: 0, suspendida: 0 }, altas30: 0, ingresoMensual: "0", cobrosMes: "0" }` y el segundo `{ items: [] }`
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C3 · sin empresas»
- **C4** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/orgs` sin parámetros con la cookie de
  operador · Entonces responde 200, `items.map((i) => i.nombre)` es `["Estudio Épsilon", "Notaría Gamma", "Estudio Beta",
  "Taller Eta", "Estudio Alfa", "Oficina Delta", "Corredora Zeta"]`, el ítem de A es igual (`toEqual`) a `{ id: <id de
  A>, nombre: "Estudio Alfa", plan: "Profesional", estado: "activa", trabajosMes: 2, limiteTrabajos: 150, miembros: 2,
  ultimoIngreso: <T − D en ISO>, alta: <T − 40·D en ISO> }`, y el de D no tiene la clave `ultimoIngreso` y trae
  `plan: "Empresa"` y `limiteTrabajos: 1000`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto de RF-15 · P6, orden por alta)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C4 · lista de empresas con sus columnas»
- **C5** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/orgs` con, por separado,
  `?estado=activa`, `?plan=inicial`, `?estado=activa&plan=inicial`, `?q=estudio`, `?q=EPSILON`, `?q=gamma&estado=suspendida`
  y `?estado=otro` · Entonces los nombres son, en ese orden: `["Notaría Gamma", "Estudio Beta", "Estudio Alfa", "Oficina
  Delta"]`, `["Notaría Gamma", "Taller Eta", "Corredora Zeta"]`, `["Notaría Gamma"]`, `["Estudio Épsilon", "Estudio
  Beta", "Estudio Alfa"]`, `["Estudio Épsilon"]`, `[]` y `[]`
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C5 · búsqueda y filtros»
- **C6** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/orgs/<id de A>` con la cookie de operador
  · Entonces responde 200 con `empresa` = `{ id: <id de A>, nombre: "Estudio Alfa", alta: <T − 40·D en ISO> }`,
  `suscripcion` que cumple `toMatchObject({ estado: "activa", planId: "profesional" })`, `plan.nombre` = «Profesional»,
  `perfilFacturacion` igual al puesto en el escenario, `uso` = `{ trabajosMes: 2, miembros: 2 }`, `limites` =
  `{ trabajosMes: 150, miembros: 10 }`, `miembros.map((m) => m.email).sort()` = `["admin@alfa.test", "beto@alfa.test"]`,
  `cobros.map((c) => c.id)` = `["c1", "c5"]` con `cobros[0].monto === "49990"`, un ítem de `avisos` con `id: "av_a"` que
  cumple `toMatchObject({ evento: "cuota_80", canal: "correo", estado: "enviado", intentos: 1 })`, y
  `bitacora.map((e) => e.action)` contiene «evento de prueba alfa» y «organización creada»
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto de RF-15 · P3, el correo de cada miembro se muestra)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C6 · detalle de una empresa»
- **C7** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/orgs/<id de A>` · Entonces el texto del
  cuerpo no contiene el id de B, «Estudio Beta», `admin@beta.test`, `"c3"`, `"av_b"` ni «evento de prueba beta»; y la
  misma llamada con el id de D trae `perfilFacturacion: null`, `cobros: []` y un solo miembro (`admin@delta.test`) sin la
  clave `ultimoIngreso`
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C7 · el detalle no mezcla empresas»
- **C8** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/orgs/<id de A>` · Entonces cada ítem de
  `miembros` tiene claves dentro de `["email", "id", "nombre", "rol", "ultimoIngreso"]`, cada ítem de `avisos` claves
  dentro de `["canal", "error", "estado", "evento", "fecha", "id", "intentos"]`, y el texto del cuerpo no contiene
  `passwordHash`, el `passwordHash` guardado de `admin@alfa.test` ni el de Beto, «Asunto de prueba alfa» ni «Cuerpo de
  prueba alfa»
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C8 · sin datos sensibles»
- **C9** · Dado la plataforma de prueba con 105 eventos más en el `org_audit` de B (`at` = T − 1 000·k ms, k = 1…105,
  `action: "evento k"`) y 105 avisos de app más en B (`creado` = T − 1 000·k ms) · Cuando se llama
  `GET /api/plataforma/orgs/<id de B>` con la cookie de operador · Entonces `bitacora` tiene 100 ítems y el primero cumple
  `toMatchObject({ action: "evento 1" })`, y `avisos` tiene 100 ítems, el primero con `fecha` = T − 1 000 ms en ISO
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto de RF-15 · P4, solo `org_audit`, los 100 más recientes)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C9 · bitácora y avisos, los 100 más recientes»
- **C10** · Dado la plataforma de prueba · Cuando se llama `GET /api/plataforma/orgs/org_no_existe` con la cookie de
  operador · Entonces responde 404 con cuerpo `{"error":"La organización no existe"}`
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C10 · empresa inexistente responde 404»
- **C11** · Dado la plataforma de prueba, la cookie de usuario y el token de `POST auth/login` de `admin@alfa.test` ·
  Cuando se llaman `GET /api/plataforma/summary`, `GET /api/plataforma/orgs` y `GET /api/plataforma/orgs/<id de B>`
  tres veces cada una: sin cookie ni `Authorization`, con la cookie de usuario y con `Authorization: Bearer <token>` ·
  Entonces las nueve responden 401 con cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`, y ningún cuerpo contiene
  «Estudio Beta», «Notaría Gamma» ni `porEstado`
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C11 · sin sesión de operador responde 401»
- **C12** · Dado una empresa «Empresa Antigua» insertada directo en `orgs` (id `org_antigua`, `createdAt` T − 100·D) sin
  registro en `suscripciones`, en un `MemoryStore` sin otras empresas · Cuando se llama dos veces seguidas
  `GET /api/plataforma/summary` con la cookie de operador · Entonces ambas respuestas traen `porEstado.prueba` = 1 y
  `paraEmpresa("org_antigua").collection("suscripciones").find()` devuelve exactamente un registro, con `estado: "prueba"`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto de RF-11 · P1, la suscripción faltante nace en `prueba`)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C12 · empresa sin suscripción se ve con la de RF-11»
- **C13** · Dado la plataforma de prueba y una foto (`structuredClone`) de `orgs`, `users` y, por cada empresa, de sus
  `jobs`, `suscripciones`, `cobros`, `avisos` y `org_audit` · Cuando se llaman `GET /api/plataforma/summary`,
  `GET /api/plataforma/orgs?q=estudio` y `GET /api/plataforma/orgs/<id de cada empresa>` con la cookie de operador ·
  Entonces una foto nueva es igual (`toEqual`) a la de antes
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C13 · la consola solo lee»
- **C14** · Dado un `Capabase` listo sobre un store que delega en un `MemoryStore` y, después de obtener la cookie de
  operador, hace rechazar `find` y `findOne` de la colección `orgs` con `new Error("fallo de prueba")` · Cuando se llama
  `GET /api/plataforma/summary` · Entonces responde 500 con cuerpo `{"error":"Algo no salió bien. Inténtalo de nuevo en
  unos segundos."}`, que no contiene «fallo de prueba»
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C14 · un error inesperado responde el 500 genérico»
- **C15** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba cuenta, para cada patrón
  `"plataforma/summary"`, `"plataforma/orgs"` y `"plataforma/orgs/:id"`, las entradas con ese `patron`, `metodo: "GET"`,
  `operador: true` y `sesion: true` · Entonces cada cuenta es exactamente 1, y no hay ninguna otra entrada con esos
  patrones
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 (responde RF-15 · P5) y RF-14 · P1 de la segunda ronda (forma de
  `01-spec-RF-14.md` §3: `operador: true` con `sesion: true`)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C15 · las tres rutas están en RUTAS con la marca de operador»
- **C16** · Dado el bloque 7 construido · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` desde la
  raíz (antes, `test -d node_modules || pnpm install --frozen-lockfile`) · Entonces sale con código 0: la lista de públicas
  (RF-03 C1), la completitud de la matriz (su C4) y la lista blanca (su C9 y C10, con `datos/cobros-plataforma.ts` dentro de
  `datos/` y `plataforma/consola.ts` sin abrir `cobros` ni `avisos` fuera de `paraEmpresa`) siguen en verde con las tres
  rutas nuevas, sin un archivo de casos para ellas
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** ese comando, código 0
- **C17** · Dado el bloque 7 construido · Cuando se corren desde la raíz
  `grep -nE "parseFloat|parseInt|Number\(" capabase_core/src/plataforma/consola.ts`,
  `grep -c "sumDecimals" capabase_core/src/plataforma/consola.ts` y
  `grep -cE "ingresoMensual|altas30|porEstado|cobrosMes" capabase_core/src/engine/capabase.ts` · Entonces el primero no
  imprime nada (código 1), el segundo imprime un número mayor que 0 y el tercero imprime `0` (grep y no vitest: mide
  RN-05 y la regla de montos de la skill `reglas-proyecto`, y que `capabase.ts` solo cablea)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8
  · **Verifica:** los tres comandos (hoy `consola.ts` no existe y el tercero imprime `0`: medido con Grep sobre
  `capabase.ts`, sin coincidencias)
- **C18** · Dado el bloque 7 construido · Cuando se corren desde la raíz `grep -rlE "[\"']suscripciones[\"']"
  capabase_core/src` y `grep -rnE "collection(<[^>]*>)?\(\s*.avisos." capabase_core/src | grep -v
  "^capabase_core/src/datos/"` · Entonces el primero imprime solo `capabase_core/src/plataforma/suscripciones.ts` (como
  pide `01-spec-RF-11.md` C14) y el segundo no imprime nada (como pide `01-spec-RF-25.md` C15): la consola lee por esos
  módulos
  · **Verifica:** los dos comandos
- **C19** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test`, y `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los dos primeros terminan con código 0 (incluidas `core.test.ts` y `privacidad.test.ts`, que solo tienen que
  pasar) y el tercero no imprime nada
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** los tres comandos desde la raíz, tras `git fetch origin dev` (antes, `test -d node_modules || pnpm install --frozen-lockfile`)
- **C20** · Dado la plataforma de prueba, `vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7")` y la cookie de operador
  obtenida desde `x-forwarded-for: 203.0.113.7` · Cuando se llaman `GET /api/plataforma/summary`, `GET /api/plataforma/orgs`
  y `GET /api/plataforma/orgs/<id de A>` con esa cookie, primero desde `x-forwarded-for: 192.0.2.1` y después desde
  `203.0.113.7` · Entonces las tres desde `192.0.2.1` responden 404 con cuerpo `{"error":"Ruta no encontrada"}` y ningún
  cuerpo contiene «Estudio Alfa» ni `porEstado`; las tres desde `203.0.113.7` responden 200
  · **Respuesta:** issue.md §Respuestas RF-14 (IP fuera de `CAPABASE_OPERADOR_IPS`: 404 «Ruta no encontrada» en toda ruta `plataforma/…`)
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C20 · desde una IP no permitida responde 404»
- **C21** · Dado un `MemoryStore` con dos empresas registradas con `POST auth/register` a T − 3·D, H «Estudio Baja»
  (`admin@baja.test`) y K «Estudio Queda» (`admin@queda.test`), ambas en `prueba`; un cobro `c7` de H (`"19990"`, `pagado`,
  `"2026-12-10"`) y uno `c8` de K (`"49990"`, `pagado`, `"2026-12-11"`) insertados por `paraEmpresa(<empresa>)`; reloj en T;
  y el admin de H que llamó `DELETE /api/org { "confirmacion": "Estudio Baja" }` con `Authorization: Bearer <token de su
  POST auth/login>` (200) · Cuando el operador llama `GET /api/plataforma/summary`, `GET /api/plataforma/orgs` y
  `GET /api/plataforma/orgs/<id de H>` con la cookie de operador · Entonces el resumen es igual (`toEqual`) a
  `{ porEstado: { prueba: 1, activa: 0, pago_pendiente: 0, suspendida: 0 }, altas30: 1, ingresoMensual: "0",
  cobrosMes: "69980" }` (c7 sigue contando), la lista trae solo `["Estudio Queda"]` y el detalle de H responde 404 con
  cuerpo `{"error":"La organización no existe"}`
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 de la segunda ronda (la baja conserva los `cobros`) · ver S10 y P1
  · **Verifica:** `capabase_core/test/consola.test.ts` › «C21 · los cobros de una empresa dada de baja siguen en cobros del mes»

Camino de error y Regla D: los caminos de error son el 401 de C11, el 404 de C20, de C10 y de C21 (mensajes que ya
existen) y el 500 genérico de C14. No hay pantalla ni mutación desde una interfaz en esta RF: el feedback de progreso no
aplica.

## 6. Riesgos y supuestos
- **Riesgo de seguridad (el mayor):** estas rutas entregan datos de **todas** las empresas (nombres, perfiles de
  facturación con RUT y correo, miembros, cobros). Si la comprobación de la sesión de operador falla o acepta la sesión
  de un usuario, cualquier cliente ve a los demás (RN-01). C11 y C20 lo cubren; el revisor de seguridad mira el orden en
  `handler.ts` (la ruta no debe quedar antes del corte por IP ni de la sesión). El detalle nunca entrega `asunto` ni
  `cuerpo` de un aviso (C8). Nada de esto va a logs ni a Sentry (skill `stack-app`). El lector de cobros entre empresas
  (`datos/cobros-plataforma.ts`, de RF-16) es superficie nueva: solo lo llaman las rutas de operador (las de esta RF y
  `GET plataforma/payments` de RF-16).
- **Riesgo de datos:** las rutas no escriben (C13), salvo la suscripción que la función de RF-11 crea a una empresa que
  no la tenía (C12): en producción, la primera vez que un operador abre la consola, un `insert` por cada empresa antigua
  sin suscripción, y con eso empieza a correr su prueba (mismo efecto que `01-spec-RF-11.md` S3, aceptado en
  `issue.md:35`). C21 da de baja una empresa (borrado irreversible) solo en un `MemoryStore` de prueba. No llama al
  orquestador ni envía correos. Pruebas con `MemoryStore` y datos inventados (RO-86, RO-45).
- **Riesgo de rendimiento:** el resumen y la lista recorren todas las empresas; con RF-02 cada lectura por empresa usa el
  filtro de igualdad. Sin paginación (§8).
- **Nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts`, crea
  `capabase_core/src/plataforma/consola.ts`, quizá toca `capabase_core/src/datos/cobros-plataforma.ts` y
  `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de `factory.config.json`: `api/**`, `engine/**`,
  `datos/**` y `plataforma/**` son alto; skill `reglas-proyecto` §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** necesita la sesión de operador, el corte por IP y el ayudante `entrarComoOperador` de RF-14
  (bloque 6), `planes` (RF-10), `suscripciones` (RF-11), el conteo de uso (RF-12), `avisos` (RF-25), `paraEmpresa` y
  `RUTAS` con el campo `operador` (RF-01, RF-03). Si el bloque 6 queda PARCIAL, ningún criterio con la cookie de operador
  se puede probar y este bloque se bloquea. Dentro del bloque 7, `cobrosMes` (C1, C2, C21) usa el lector
  `datos/cobros-plataforma.ts` que crea RF-16: el constructor del bloque lo crea una sola vez y las dos RF lo comparten
  (`01-spec-RF-16.md` §6 «Bloque 7 compartido»); si RF-16 quedara fuera del bloque, la fila de §4 permite al bloque
  sumarle aquí la función que falte, sin un segundo lector.
- **S1** · Forma de las respuestas: `ResumenPlataforma { porEstado, altas30, ingresoMensual, cobrosMes }` y
  `EmpresaResumen { id, nombre, plan, estado, trabajosMes, limiteTrabajos, miembros, ultimoIngreso?, alta }` de
  `04-prompts-v0.md` líneas 82–83 (los tipos que consumirá la tanda C); la lista va en `{ items }` como `GET jobs`. La
  forma del detalle (`empresa`, `suscripcion`, `plan`, `perfilFacturacion`, `uso`, `limites`, `miembros`, `cobros`,
  `avisos`, `bitacora`) sigue el orden de RF-15; v0 no la tipa.
- **S2** · «Ingreso mensual recurrente» = suma del `precioMensual` del plan de las empresas en `activa` con precio (diseño
  §8.3: «suma exacta de los planes activos con precio»); `pago_pendiente` no cuenta. Se usa el precio del plan porque
  `suscripciones` no guarda un monto (diseño §3). Aceptado: `issue.md:35` (RF-15 · P1).
- **S3** · «Cobros del mes» = suma de `monto` de los cobros `pagado` con `fecha` en el mes calendario actual de
  America/Santiago (el mismo mes de RF-12); `ResumenPlataforma.cobrosMes` es texto (v0 línea 83). Una `fecha` `AAAA-MM-DD`
  cuenta en ese día; un instante ISO, en su día de Santiago. Aceptado: `issue.md:35` (RF-15 · P2).
- **S4** · Empresa sin suscripción: la consola usa la misma función de RF-11 que `GET account` (`01-spec-RF-11.md` S3,
  aceptado en `issue.md:35`), así hay una sola regla.
- **S5** · Orden de la lista por `alta`, de la más nueva a la más vieja. Búsqueda como la de trabajos (`normalizeText`,
  `capabase.ts:475–479`), solo en el nombre de la empresa. Aceptado: `issue.md:35` (RF-15 · P6).
- **S6** · «Miembros sin datos sensibles» = `id`, `nombre`, `email`, `rol` y `ultimoIngreso` (v0 `Miembro`, línea 73, sin
  `esTuCuenta`); el correo se muestra porque el operador atiende a la empresa. `ultimoIngreso` sale de `lastLoginAt`
  (`capabase.ts:277`, que `01-spec-RF-04.md` mantiene); una sesión de soporte no lo cambia (`01-spec-RF-17.md` §8).
  Aceptado: `issue.md:35` (RF-15 · P3).
- **S7** · Avisos del detalle con las claves de v0 `EnvioAviso` (línea 86) sin `empresa`; nunca `asunto` ni `cuerpo`. Con la
  respuesta INT-1 · P7 (`issue.md:28`) el cuerpo ya no lleva enlaces con token, pero el operador ve el registro del envío, no
  el texto que recibió la persona.
- **S8** · «Bitácora» del detalle = la de la empresa (`org_audit`), que es la que ve su admin y donde RN-04 deja también
  las acciones de los operadores; los eventos dentro de cada trabajo y la bitácora de plataforma (`GET plataforma/audit`,
  RF-16) no se incluyen. 100 como en `GET audit` hoy. Aceptado: `issue.md:35` (RF-15 · P4).
- **S9** · Consultar la consola no es una «acción» de RN-04 (RF-15 no pide motivo): no deja fila en ninguna bitácora.
- **S10** · «Cobros del mes» cuenta todos los cobros guardados, también los de una empresa dada de baja: la respuesta
  RF-16 · P1 (`issue.md:48`) los conserva como registro del operador y los sigue mostrando en `GET plataforma/payments`, y
  RF-15 no acota los cobros del mes a las empresas vigentes. Las demás cifras del resumen (`porEstado`, `altas30`,
  `ingresoMensual`) y la lista solo cuentan empresas que existen. Pregunta P1 (no bloquea).

## 7. Preguntas abiertas
- P1 · ¿`cobrosMes` del resumen suma también los cobros `pagado` del mes de una empresa ya dada de baja (S10, C21), o
  solo los de empresas vigentes? · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-15 («cobros del mes», sin acotar) y
  la respuesta RF-16 · P1 (`issue.md:48`: la baja conserva los cobros y `GET plataforma/payments` los lista). Si la
  respuesta es «solo vigentes», C21 pasa a esperar `cobrosMes: "49990"` y la fila `datos/cobros-plataforma.ts` sale de §4.

Las seis preguntas de la primera versión quedaron respondidas en `issue.md` §Respuestas: P5 por INT-1 · P3
(`issue.md:24`) y P1, P2, P3, P4 y P6 por la línea 35 (se acepta el supuesto S2, S3, S6, S8 y S5). P1 nació al aplicar la
segunda ronda (RF-16 · P1) y no estaba en la lista que respondió `issue.md:49`.

## 8. Fuera de la Spec
- Paginación de la lista de empresas y las listas cortas «Pruebas que terminan esta semana» y «Pagos pendientes» del
  resumen: las pide `capa_estructura_sass/04-prompts-v0.md` líneas 257–261, no RF-15.
- Métodos del SDK `capabase_core/src/client.ts` para las tres rutas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Un registro en la bitácora cuando un operador consulta una empresa: la Spec no lo pide (S9).
- Un resumen de las empresas dadas de baja (cuántas, cuándo): la Spec no lo pide; la baja solo deja la línea técnica de
  `console.info` (`capabase.ts:1383`).

---

<!-- 01-spec-RF-16.md -->
# Spec · tarea 18 · RF-16 · Consola: acciones (tanda A, bloque 7)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-16`, reescrita con
  `· respuestas: issue.md`, primera y segunda ronda) · **Tanda:** bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17)

## 1. Objetivo
El operador de la plataforma (no un usuario de una empresa) gana por API las acciones de la consola sobre una empresa
(suspender, reactivar, cambiar plan, extender la prueba, registrar un pago manual, sincronizar), siempre con motivo y con
huella en la bitácora de plataforma y en la de la empresa (RN-04); y la administración del catálogo de planes, de los
cobros y sus facturas, de los avisos fallidos y la lectura de la bitácora de plataforma. Los cobros y la bitácora de
plataforma sobreviven a la baja de la empresa y `PRIVACIDAD.md` lo explica. Solo núcleo (motor, API, pruebas y ese
documento): las pantallas de la consola son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-16** (mapa: `| RF-16 |` «Def.» 76, §1.5, 1 línea; cita §1.6). Sin ⚠.
- Spec §1.1 · **RN-04** (toda acción de un operador sobre una empresa exige motivo y queda en las dos bitácoras) · **RN-05**
  (montos CLP en texto canónico sin decimales) · **RN-07** (planes y precios son datos) · **RN-01** · **RN-09** (sin
  proveedor de pago, el cobro es manual).
- Spec §1.5 · **RF-14** (operadores, su cookie y sesión de 8 h, IP permitidas; «un operador puede invitar y desactivar a
  otros»): `01-spec-RF-14.md` §3 SÍ construye `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id` en el
  bloque 6 (su S1, confirmado por la Respuesta RF-14 · P1) · RF-15 (`summary`, `orgs`, `orgs/:id`; crea
  `capabase_core/src/plataforma/consola.ts`) y RF-17 (`impersonate`; su S8 usa la función de bitácora de esta RF): mismo
  bloque 7.
- Spec §1.4 · RF-10 (`planes`, 7 campos, `GET plans`; `01-spec-RF-10.md` §3 NO deja aquí crear, editar u ocultar planes) ·
  RF-11 (estados, `suspendidaPor`, `GET account`; `01-spec-RF-11.md` §3 NO deja aquí suspender, reactivar, cambiar plan y
  extender la prueba, y no borrar en la baja `cobros` ni `bitacora_plataforma`; `suscripciones` se abre solo en
  `plataforma/suscripciones.ts`) · RF-13 (solo lectura).
- Spec §1.7 · RF-25 (`avisos`, `pendiente`/`enviado`/`fallido`; su §3 NO deja aquí ver y reintentar los `fallido` y su S15
  deja una sola función de envío que este reintento reutiliza) · RF-26 (`Correo.enviar`, `htmlCorreo`, `botonCorreo`) ·
  RF-27 · RF-29 · RF-30 (tabla: `cuenta_suspendida` y `cuenta_reactivada` a los admins; `01-spec-RF-30.md` §3 NO línea 100
  los deja a esta RF) · RF-28 (tarea `limpieza`: tanda B).
- Spec §1.2 · RF-01 (`cobros` y la bitácora de la empresa solo por `store.paraEmpresa(orgId)`; `01-spec-RF-01.md` §3 NO
  líneas 39–40 deja aquí crear `cobros` y el lector de cobros de todas las empresas, «en `datos/`») · RF-03 (`RUTAS` en
  `capabase_core/src/api/rutas.ts`; el tipo trae el campo opcional `operador`; las rutas con `operador: true` no entran a
  la matriz; lista blanca de `store.collection` fuera de `capabase_core/src/datos/`: `01-spec-RF-03.md` C1, C9 y S8).
- Spec §1.6 · RF-18 (`sincronizar`) · RF-20 (pago manual «se aplica como `pago_confirmado`») · RF-22 (`EmisorDte`): tanda B.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 líneas 98 y 101 (campos de `cobros` y `bitacora_plataforma`), §8.3 líneas 262–264 (acciones de la consola, «anular un
  cobro manual con motivo»), §16 línea 623 (nunca el cuerpo, el token ni el correo completo);
  `capa_estructura_sass/04-prompts-v0.md` líneas 262–276 (registrar pago con monto, fecha, medio y período).
- Código medido (FA-48, 05-dic-2026): nada de esta RF existe. En `capabase_core/src` no hay `plataforma/`, `avisos/`,
  `datos/` ni `api/rutas.ts`; Grep de `bitacora_plataforma`, `"cobros"` y `'cobros'` sin coincidencias. `deleteOrg`
  (`capabase.ts:1363`) borra `users`, `orgs`, `jobs`, `catalog_items`, `org_audit` y los archivos. Grep en
  `capabase_core/docs/PRIVACIDAD.md` de «tratamiento propio», «obligación legal», «6 años», «cobros» y «bitácora de
  plataforma»: 0 coincidencias. Reutilizables: «La organización no existe» (`capabase.ts:1366`), «Ruta no encontrada»
  (`handler.ts:226`), «Tu sesión terminó. Vuelve a entrar.» (`handler.ts:83`), `logOrg` y `app.storage.get/put`.
- ADR-002 · ADR-034 · RO-26 · RO-86. Skill `reglas-proyecto`: `src/engine/**` y `src/api/**` riesgo alto; prueba del
  núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta); montos sin
  `Number`. Issue #18, Notas (`issue.md:16`): «Solo backend» · módulos en `capabase_core/src/plataforma/` y `capabase.ts`
  delega · «Sin dependencias nuevas». Pedido: sin adjuntos.
- **Respuestas, primera ronda** (`issue.md:18-35`, de `smorales-ia`):
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan la marca `operador: true` en `RUTAS` y la matriz de RF-03 no
    las cubre → C1.
  - RF-14 (`issue.md:21`): IP fuera de `CAPABASE_OPERADOR_IPS` → 404 «Ruta no encontrada» en toda ruta `plataforma/…` → C2.
  - INT-1 · P6 (`issue.md:27`): todo correo se arma con `htmlCorreo`; evento con enlace sin texto propio → botón «Abrir
    {producto}» → C21.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan enlace ni token en `avisos` y no se reintentan → C22.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` solo tienen que pasar en verde → C29.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → §4.
  - INT-1 · P9 (`issue.md:30`): `cuenta_suspendida` y `cuenta_reactivada` no se pueden apagar → C4 y C5 no dependen de
    preferencias.
  - `issue.md:35` («se acepta el supuesto»): RF-16 P2 → S5 (C4), P3 → S3 (C5), P4 → S4 (C7), P5 → S6 (C8), P6 → S7 (C23,
    C24). RF-17 P1 (texto del 400 por motivo vacío) no traía supuesto: C11 exige un `error` no vacío, como RF-17 C13 (S9).
- **Respuestas, segunda ronda** (`issue.md:38-49`):
  - **RF-16 · P1** (`issue.md:48`, baja de la empresa): `DELETE org` no borra los `cobros` de la empresa ni las filas de
    `bitacora_plataforma` que la nombran; `GET plataforma/payments` los sigue listando con `empresa` vacío; el `detalle` de
    la bitácora de plataforma lleva ids, nunca correos ni nombres de personas de la empresa; esta RF suma
    `capabase_core/docs/PRIVACIDAD.md` a su §4 (tratamiento propio del operador por obligación legal y seguridad; cobros
    hasta 6 años; §7 dice qué queda tras la baja y por qué) y un criterio de baja → C25, C26, C27, §3 SÍ, §4. Sale de §7 la
    P1 anterior.
  - RF-14 · P1 (`issue.md:45`): las 3 rutas de `plataforma/operators` las construye RF-14; aquí solo la fila de
    `bitacora_plataforma` al invitar y al desactivar → C24.
  - RF-14 · P2 (`issue.md:46`): si el correo de alta falla, `POST plataforma/operators` responde 502, anula el token y no
    deja nada → C24 (sin fila de bitácora, S10).
  - RF-14 · P3 (`issue.md:47`): con `consola`, la respuesta trae `enlace`; del enlace se guarda solo su SHA-256 → C24 (la
    bitácora no lleva el enlace). Responde también la antigua RF-16 P7.
  - RF-26 · P1 (`issue.md:41`): `htmlCorreo(asunto, cuerpo, boton?, producto?)`; el reintento desde la consola pasa
    `pack.branding.productName`; los textos del botón viven en `botonCorreo` de `avisos/correo.ts` → C21.
  - RF-27 · P1 (`issue.md:42`): `cuenta_suspendida` y `cuenta_reactivada` tienen `apagable: false` → C4 y C5.
  - RF-05 · P1 (`issue.md:39`): confirma que RF-16 nombra `PRIVACIDAD.md` en su §4.
  - «Todas las demás preguntas abiertas de esta segunda ronda: se acepta el supuesto» (`issue.md:49`): S1–S9 siguen.

## 3. Alcance
**SÍ**
- Las 15 rutas de RF-16 en `RUTAS` con `operador: true`: `POST plataforma/orgs/:id/suspend` · `…/reactivate` ·
  `…/change-plan` · `…/extend-trial` · `…/payments` · `…/sync` · `GET plataforma/plans` · `POST plataforma/plans` ·
  `PATCH plataforma/plans/:id` · `GET plataforma/payments` · `PATCH plataforma/payments/:id` ·
  `PUT plataforma/payments/:id/invoice` · `GET plataforma/notifications` · `POST plataforma/notifications/:id/retry` ·
  `GET plataforma/audit`.
- Sin sesión de operador activa (sin cookie, con la sesión de un usuario de una empresa o con la de un operador
  desactivado), cada una responde 401 «Tu sesión terminó. Vuelve a entrar.» y no escribe nada; con
  `CAPABASE_OPERADOR_IPS` y una IP fuera de la lista, 404 «Ruta no encontrada» sin efectos (respuesta RF-14).
- **Acciones sobre una empresa** (las 6 de `plataforma/orgs/:id/…`), todas con `motivo` obligatorio (texto con algo más
  que espacios; si falta: 400 sin efectos) y, si la empresa no existe, 404 «La organización no existe». Cada acción que
  sale bien deja una fila en `bitacora_plataforma` (`operadorId`, `accion` = el nombre de la acción en la ruta, `orgId`,
  `motivo`, `detalle`, `fecha`) y una en la bitácora de la empresa (la de `GET audit`), con el motivo en su detalle y el
  nombre del operador como autor (RN-04):
  - `suspend` → suscripción `suspendida` con `suspendidaPor: "operador"` (RF-11) y aviso `cuenta_suspendida` a los admins
    con `{motivo}` = el motivo escrito (S5). Ya suspendida → 409 sin efectos.
  - `reactivate` → de `suspendida` a `activa`, sin `suspendidaPor`, con el mismo período (S3), y aviso `cuenta_reactivada` a
    los admins. No suspendida → 409 sin efectos.
  - `change-plan { planId }` → la suscripción pasa a ese plan desde ya, visible u oculto (S4); estado y fechas iguales. Plan
    inexistente → 400 sin efectos.
  - `extend-trial { dias }` (entero ≥ 1) → con la cuenta en `prueba`, `pruebaHasta` y `periodoFin` suben `dias` días.
    `dias` inválido → 400; cuenta en otro estado, también `suspendida` por `fin_prueba` → 409 (S6); ambos sin efectos.
  - `payments { monto, fecha, medio, periodo }` → un registro en `cobros` de la empresa: `monto` texto CLP canónico
    (`/^[1-9][0-9]*$/`, RN-05), `moneda: "CLP"`, `estado: "pagado"`, `proveedor: "manual"`, `fecha` (`AAAA-MM-DD`),
    `periodo` (`AAAA-MM`), `medio` (texto no vacío) y `registradoPor` = id del operador. Un campo inválido → 400 sin
    efectos. No cambia la suscripción (ver NO).
  - `sync` → 200 sin cambiar la suscripción ni los cobros (cobro manual en la tanda A: RN-09, S8) y deja las dos filas.
- **Planes:** `GET plataforma/plans` entrega todos, visibles y ocultos, por `orden` ascendente; `POST plataforma/plans` crea
  uno con los 7 campos de RF-10 (`id` en minúsculas, dígitos y `_`; repetido → 409); `PATCH plataforma/plans/:id` cambia
  `nombre`, `descripcion`, `precioMensual`, `limites`, `visible` u `orden`, nunca el `id` (inexistente → 404).
  `precioMensual` es `""` o texto CLP canónico; `limites` enteros ≥ 1; `nombre` no vacío; si no, 400 sin efectos. Ocultar =
  `visible: false`. No hay ruta para borrar un plan.
- **Cobros:** `GET plataforma/payments` entrega los cobros de todas las empresas, también los de una empresa dada de baja,
  con el nombre de su empresa (`empresa: ""` si ya no existe) y filtros `estado` y `periodo`;
  `PATCH plataforma/payments/:id { estado: "anulado", motivo }` anula un cobro `manual` (otro proveedor o ya anulado → 409;
  otro `estado` → 400; sin motivo → 400; inexistente → 404) y deja las dos filas de bitácora;
  `PUT plataforma/payments/:id/invoice` (formulario con `folio` y `file` PDF) guarda el PDF en el almacenamiento de archivos
  y `factura { folio, archivo }` en el cobro (no PDF o sin folio → 400; inexistente → 404).
- **Avisos:** `GET plataforma/notifications` entrega los avisos de todas las empresas (filtro `estado`) con el nombre de su
  empresa y **sin** `cuerpo` ni `clave` (diseño §16); `POST plataforma/notifications/:id/retry` vuelve a enviar un aviso de
  correo `fallido` por la misma función de envío de RF-25 (`htmlCorreo` con `botonCorreo` y el nombre del producto): si
  sale, queda `enviado`; si falla, sigue `fallido` con el error nuevo. Un aviso con token (`verificar_correo`,
  `recuperar_contrasena`, `invitacion`, `alta_operador`) no se reintenta: 409 sin llamar al correo (INT-1 · P7). Aviso que
  no es de correo o no está `fallido` → 409; inexistente → 404.
- **Bitácora:** `GET plataforma/audit` entrega `bitacora_plataforma` de la más reciente a la más antigua, con el nombre del
  operador. También dejan fila, sin exigir motivo (S7): crear y editar un plan, registrar una factura, reintentar un aviso
  (con `orgId`), e invitar (solo si responde 201) y desactivar un operador por las rutas de RF-14. El `detalle` de toda fila
  lleva ids (de la empresa, el cobro, el aviso, el plan o el operador), nunca el correo ni el nombre de una persona de una
  empresa ni un enlace o token (Respuestas RF-16 · P1 y RF-14 · P3).
- **Baja de la empresa:** `DELETE org` no borra los `cobros` de la empresa ni las filas de `bitacora_plataforma` con su
  `orgId`: quedan tal cual, con el `orgId` como único vínculo (Respuesta RF-16 · P1).
- `capabase_core/docs/PRIVACIDAD.md`: los cobros y la bitácora de plataforma son tratamiento propio del operador por
  obligación legal y seguridad; §4 da el plazo de los cobros (mientras dure la obligación tributaria de guardar respaldos,
  hasta 6 años); §7 dice qué queda tras la baja (cobros y bitácora de plataforma, sin correos ni nombres de personas) y por
  qué (Respuesta RF-16 · P1).
- `bitacora_plataforma` (colección de plataforma) se abre en un solo módulo, `capabase_core/src/plataforma/bitacora.ts`,
  que RF-17 también usa; `cobros` y la bitácora de la empresa solo por `paraEmpresa(orgId)` (RF-01, RF-03 b), salvo la
  lectura de cobros de todas las empresas para `GET plataforma/payments`, que vive en `capabase_core/src/datos/`
  (`01-spec-RF-03.md` S8); `suscripciones` sigue abierta solo en `plataforma/suscripciones.ts`.

**NO**
- `GET plataforma/summary`, `GET plataforma/orgs`, `GET plataforma/orgs/:id` y el módulo `plataforma/consola.ts` (→ #18
  RF-15 · Spec §1.5 · `01-spec-RF-15.md` §3 SÍ y §4, mismo bloque 7).
- `POST plataforma/orgs/:id/impersonate` y la sesión de soporte (→ #18 RF-17 · Spec §1.5 · `01-spec-RF-17.md` §3 SÍ, mismo
  bloque 7).
- Construir `GET plataforma/operators`, `POST plataforma/operators` y `DELETE plataforma/operators/:id`, su lista sin datos
  sensibles, el token `alta_operador`, su correo, su 502 y el `enlace` con `consola`; y la sesión de operador, su cookie, el
  TOTP, el límite de intentos y `CAPABASE_OPERADOR_IPS` (→ #18 RF-14 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ, bloque 6;
  Respuestas RF-14 · P1, P2 y P3). Aquí solo la fila de bitácora de invitar y desactivar (C24).
- Aplicar el pago manual como `pago_confirmado` (estado `activa`, período nuevo, aviso `pago_recibido`) y llamar a
  `ProveedorCobro.sincronizar` desde `sync` (Spec §1.6 RF-18 y RF-20 → tanda B sin número · recepción «Pedidos hermanos»).
- `GET account/payments/:id/invoice`, `EmisorDte` y emitir una factura electrónica (Spec §1.6 RF-22 → tanda B, ídem).
- Borrar cobros o filas de `bitacora_plataforma` por plazo y la tarea `limpieza` que lo haría (Spec §1.7 RF-28 → tanda B
  sin número · recepción «Pedidos hermanos»; Respuesta RF-16 · P1: «En esta tanda nada los borra»).
- Lo que sí borra la baja: `sesiones` (→ #18 RF-04 · Spec §1.3), `tokens` e invitaciones (→ #18 RF-08 y RF-09 · Spec §1.3),
  la suscripción (→ #18 RF-11 · Spec §1.4) y `avisos` (→ #18 RF-25 · Spec §1.7), cada una en su §3 SÍ (Respuesta RF-25 · P2).
- Otras partes de `PRIVACIDAD.md`: fila de `sesiones`, «Tokens de sesión» y su línea de §7 (→ #18 RF-04 · Spec §1.3), el
  párrafo de `intentos` (→ #18 RF-05 · Spec §1.3), el punto de contraseñas temporales (→ #18 RF-08 · Spec §1.3) y la fila
  de `avisos` con su línea de §7 (→ #18 RF-25 · Spec §1.7).
- Pantallas de la consola (Spec §1.9 RF-41 → tanda C sin número · recepción «Pedidos hermanos»), métodos del SDK
  (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (ver §8).
- Borrar un plan, un cobro o un aviso por una ruta.
- Avisos por cambiar de plan, extender la prueba o registrar un pago (la tabla de RF-30 no los tiene).
- Que los correos con token no guarden su enlace ni se reintenten en la tarea horaria (→ #18 RF-08 y RF-25 · Spec §1.3 y
  §1.7; `01-spec-RF-25.md` §3 SÍ): aquí solo el 409 del reintento manual.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`, los tests existentes o de bloques ya cerrados (incluidos
  `aislamiento.test.ts` y los `casos-*.ts`), `deleteOrg` (la conservación es no tocar esas dos colecciones), dependencias
  nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/acciones.ts` | crear | las 6 acciones sobre una empresa: valida `motivo`, comprueba la empresa, aplica, anota en las dos bitácoras y emite los avisos |
| `capabase_core/src/plataforma/bitacora.ts` | crear | única puerta a `bitacora_plataforma` (anotar con `detalle` de ids, listar con nombre del operador) y anotación en la bitácora de la empresa por `paraEmpresa` |
| `capabase_core/src/plataforma/cobros.ts` | crear | registrar pago manual, listar de todas las empresas (con `empresa: ""` si no existe), anular, guardar factura; `cobros` por `paraEmpresa` o por el lector de `datos/` |
| `capabase_core/src/datos/cobros-plataforma.ts` | crear | lector de `cobros` de todas las empresas, también de las dadas de baja (lista y búsqueda por id), para la consola (`01-spec-RF-03.md` S8) |
| `capabase_core/src/plataforma/planes.ts` | modificar | (lo crea RF-10) listar todos, crear y editar planes con su validación |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | (lo crea RF-11) suspender, reactivar, cambiar plan y extender la prueba |
| `capabase_core/src/plataforma/operadores.ts` | modificar | (lo crea RF-14) solo anotar en la bitácora de plataforma al invitar (201) y al desactivar |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25) listar los avisos de todas las empresas sin `cuerpo` ni `clave`; reintentar uno con la función de envío de RF-25, salvo los de token |
| `capabase_core/src/api/handler.ts` | modificar | las 15 rutas tras la sesión de operador de RF-14; formulario de la factura |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) las 15 entradas con `operador: true` |
| `capabase_core/src/types.ts` | modificar | `Cobro` y `EntradaBitacoraPlataforma` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado (respuesta INT-1 · P8): crear o pasar los módulos nuevos; sin lógica de consola |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | tratamiento propio del operador (cobros y bitácora de plataforma); §4 plazo de los cobros; §7 qué queda tras la baja y por qué |
| `capabase_core/test/consola-acciones.test.ts` | crear | pruebas de C1…C13 |
| `capabase_core/test/consola-catalogo.test.ts` | crear | pruebas de C14…C26 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-16). Datos inventados comunes: `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName: "Producto Prueba"`, `CAPABASE_APP_URL` = `https://app.prueba.test` (`vi.stubEnv`), sin
`CAPABASE_OPERADOR_IPS` ni `CAPABASE_DIAS_PRUEBA` (salvo C2), reloj fijo con `vi.setSystemTime` en
T = `2026-12-01T12:00:00.000Z` (cada caso que mide un orden avanza el reloj 1 s entre llamadas), el adaptador de correo
reemplazado por un doble que registra sus llamadas (la inyección de las pruebas de RF-25/RF-26) y toda llamada con
`x-forwarded-for: 203.0.113.7`. Empresas por `POST auth/register`: A «Empresa Prueba A» (admin «Ana Admin»,
`admin-a@prueba.test`) con «Eva Editora» (`editor-a@prueba.test`, rol `editor`) insertada en `users`; B «Empresa Prueba B»
(admin `admin-b@prueba.test`). «Olga» (`olga@prueba.test`, nombre «Olga Operadora») y «Pablo» (`pablo@prueba.test`,
«Pablo Operador») son operadores activos con sesión por el flujo de RF-14 (alta, `POST plataforma/auth/login` y
`POST plataforma/auth/totp`) o por el ayudante de prueba que deje el bloque 6; «con Olga» = con su cookie de operador. «La
suscripción de A» = el único registro de `app.store.paraEmpresa(<id de A>).collection("suscripciones").find()`; «cobros de
A» y «avisos de A», ídem con `cobros` y `avisos`; «bitácora de plataforma» =
`app.store.collection("bitacora_plataforma").find()`; «bitácora de A» = `org_audit` de A por `paraEmpresa`.
M = `{ motivo: "Motivo de prueba" }`. D = 86 400 000 ms. M5 = «Tu sesión terminó. Vuelve a entrar.». Las llamadas van por
`createHandlers(app)` con `Request` estándar.

- **C1** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba busca cada uno de los 15 pares método +
  patrón de §3 SÍ (primera línea) · Entonces cada par aparece exactamente una vez y con `operador: true`, y no hay entrada
  con `metodo: "DELETE"` y `patron: "plataforma/plans/:id"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C1 · las 15 rutas de la consola están en RUTAS con la marca de operador»
- **C2** · Dado A, B, Olga y Pablo, con Pablo desactivado directo en `operadores` (`activo: false`) después de tener
  sesión · Cuando cada una de las 15 rutas se llama con un cuerpo válido (ids reales de A, de un cobro de A y de un aviso
  de A) sin cookie, con la cookie de sesión de `admin-a@prueba.test` y con la cookie de Pablo; y después, con
  `vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7")`, cada una con Olga desde `x-forwarded-for: 192.0.2.1` · Entonces
  las 45 primeras responden 401 con `{"error":"Tu sesión terminó. Vuelve a entrar."}`, las 15 últimas 404 con
  `{"error":"Ruta no encontrada"}`, y `planes`, la suscripción de A, cobros de A, avisos de A y la bitácora de plataforma
  quedan iguales (`toEqual`) a antes, y el doble de correo no recibió llamadas
  · **Respuesta:** issue.md §Respuestas RF-14 (IP fuera de `CAPABASE_OPERADOR_IPS`)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C2 · sin sesión de operador activa o desde otra IP, sin efectos»
- **C3** · Dado la suscripción de A en `prueba` · Cuando `POST plataforma/orgs/<id de A>/suspend` con Olga y M ·
  Entonces responde 200; la suscripción de A tiene `estado: "suspendida"` y `suspendidaPor: "operador"`; `GET account` con
  la sesión de `admin-a@prueba.test` trae `estado: "suspendida"` y `motivoSuspension: "operador"`; la bitácora de
  plataforma tiene una sola fila nueva, con `operadorId` = id de Olga, `accion: "suspend"`, `orgId` = id de A y
  `motivo: "Motivo de prueba"`; la bitácora de A tiene una sola fila nueva cuyo `detail` contiene «Motivo de prueba» y cuyo
  `by` contiene «Olga Operadora»; y la suscripción de B queda igual a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C3 · suspender con motivo deja las dos bitácoras»
- **C4** · Dado el estado tras C3 · Cuando se leen los avisos de A y de B · Entonces avisos de A tiene al menos un registro
  con `evento: "cuenta_suspendida"`, `canal: "correo"` y `uid` = id de `admin-a@prueba.test`, con `asunto` «Tu cuenta quedó
  suspendida» y `cuerpo` exactamente «La cuenta de Empresa Prueba A en Producto Prueba quedó suspendida (Motivo de
  prueba). Puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan en
  https://app.prueba.test/configuracion/plan.»; ningún registro `cuenta_suspendida` tiene el `uid` de
  `editor-a@prueba.test`; y avisos de B no tiene ninguno
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P2 → S5) y RF-27 · P1 (`cuenta_suspendida` no se apaga)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C4 · suspender avisa a los admins con el motivo escrito»
- **C5** · Dado A suspendida como en C3, con `periodoInicio` y `periodoFin` anotados antes de suspender · Cuando
  `POST plataforma/orgs/<id de A>/reactivate` con Olga y M, y después, con el reloj 1 s más tarde, otra vez `suspend` con
  Olga y M · Entonces `reactivate` responde 200; tras él la suscripción de A tiene `estado: "activa"`, no tiene la clave
  `suspendidaPor` (o vale `undefined`) y conserva `periodoInicio` y `periodoFin`; `GET account` de `admin-a@prueba.test`
  trae `estado: "activa"` sin `motivoSuspension`; la bitácora de plataforma suma una fila con `accion: "reactivate"` y
  `orgId` = id de A; la bitácora de A suma una fila con «Motivo de prueba» en `detail`; avisos de A tiene un registro
  `cuenta_reactivada` de `admin-a@prueba.test` con `cuerpo` «La cuenta de Empresa Prueba A en Producto Prueba está activa
  otra vez.»; y tras el segundo `suspend` (200) avisos de A tiene 2 registros de correo `cuenta_suspendida` de
  `admin-a@prueba.test`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P3 → S3, P2 → S5) y RF-27 · P1
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C5 · reactivar deja la cuenta activa y avisa»
- **C6** · Dado A suspendida (C3) y, aparte, B en `prueba` · Cuando con Olga y M se llama `suspend` sobre A y `reactivate`
  sobre B · Entonces ambas responden 409, y las suscripciones de A y B, la bitácora de plataforma, las bitácoras de A y B
  y los avisos de A y B quedan iguales a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C6 · suspender dos veces o reactivar sin suspender da 409»
- **C7** · Dado la suscripción de A en `prueba` con `planId: "profesional"` y un plan oculto `a_medida` (`visible: false`,
  límites 500 y 20) insertado en `planes` · Cuando con Olga se llama `change-plan` sobre A con `{ planId: "empresa",
  motivo }`, luego con `{ planId: "a_medida", motivo }` y luego con `{ planId: "no_existe", motivo }` · Entonces las dos
  primeras responden 200 y, tras cada una, `GET account` de `admin-a@prueba.test` trae `plan.id` igual al pedido y
  `limites` `{ trabajosMes: 1000, miembros: 50 }` y `{ trabajosMes: 500, miembros: 20 }`, con `estado: "prueba"` y
  `pruebaHasta` de la suscripción igual al de partida; la tercera responde 400 y la suscripción sigue con
  `planId: "a_medida"`; la bitácora de plataforma suma exactamente 2 filas con `accion: "change-plan"`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P4 → S4)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C7 · cambiar el plan de una empresa desde ya»
- **C8** · Dado A registrada a la hora T (prueba hasta T + 14·D) · Cuando con Olga se llama `extend-trial` sobre A con
  `{ dias: 7, motivo }` · Entonces responde 200, `new Date(pruebaHasta).getTime()` y `new Date(periodoFin).getTime()` de la
  suscripción de A valen T + 21·D y `GET account` de `admin-a@prueba.test` trae `pruebaDiasRestantes: 21`; con `dias` =
  `0`, `-1`, `2.5` y `"7"` (texto) responde 400 cada vez; y con la suscripción de A cambiada directo a
  `estado: "activa"`, y en otro caso a `estado: "suspendida"` con `suspendidaPor: "fin_prueba"`, `{ dias: 7, motivo }`
  responde 409; en ninguno de esos casos cambian `pruebaHasta` ni `estado`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P5 → S6)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C8 · extender la prueba»
- **C9** · Dado A en `prueba` sin cobros · Cuando con Olga `POST plataforma/orgs/<id de A>/payments` con
  `{ monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo: "2026-12", motivo: "Motivo de prueba" }` ·
  Entonces responde 201; cobros de A tiene exactamente un registro con `orgId` = id de A, `monto` estrictamente igual
  (`===`) a `"45000"`, `moneda: "CLP"`, `estado: "pagado"`, `proveedor: "manual"`, `fecha: "2026-11-30"`,
  `periodo: "2026-12"`, `medio: "transferencia"` y `registradoPor` = id de Olga; la suscripción de A queda igual a antes
  (`estado: "prueba"`); y la bitácora de plataforma y la de A suman una fila cada una (`accion: "payments"` en la de
  plataforma)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C9 · registrar un pago manual»
- **C10** · Dado A sin cobros · Cuando con Olga se llama `payments` sobre A con el cuerpo de C9 cambiando en cada caso un
  campo: `monto` = `45000` (número), `"45000.5"`, `"045000"`, `"45.000"` y `""`; `medio` = `""`; `fecha` = `"30-11-2026"`;
  `periodo` = `"2026-13"` · Entonces cada llamada responde 400, cobros de A sigue vacía y la bitácora de plataforma no suma
  filas
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C10 · un pago con datos inválidos no se registra»
- **C11** · Dado A en `prueba`, sin cobros, y un cobro `manual` `pagado` de A insertado directo · Cuando con Olga se llaman
  las 6 acciones sobre A (con sus cuerpos válidos de C3, C5, C7, C8, C9 y `{}` para `sync`) y
  `PATCH plataforma/payments/<id del cobro>` con `{ estado: "anulado" }`, cada una tres veces: sin `motivo`, con
  `motivo: ""` y con `motivo: "   "` · Entonces las 21 llamadas responden 400 con un `error` de texto no vacío, y la
  suscripción de A, cobros de A, la bitácora de plataforma, la bitácora de A y avisos de A quedan iguales a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C11 · sin motivo no hay acción (RN-04)»
- **C12** · Dado A, B y ninguna empresa con id `org_inexistente` · Cuando con Olga se llama cada una de las 6 acciones con
  `:id` = `org_inexistente` y un cuerpo válido con M · Entonces cada una responde 404 con cuerpo
  `{"error":"La organización no existe"}` y la bitácora de plataforma no suma filas
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C12 · empresa inexistente da 404»
- **C13** · Dado A en `prueba` · Cuando con Olga `POST plataforma/orgs/<id de A>/sync` con M · Entonces responde 200, la
  suscripción de A y cobros de A quedan iguales a antes, la bitácora de plataforma suma una fila con `accion: "sync"` y
  `orgId` = id de A, y la bitácora de A suma una fila con «Motivo de prueba» en `detail`
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C13 · sincronizar con cobro manual no cambia nada y queda en bitácora»
- **C14** · Dado los tres planes de la semilla de RF-10 · Cuando con Olga `POST plataforma/plans` con `{ id: "a_medida",
  nombre: "A medida", descripcion: "", precioMensual: "90000", limites: { trabajosMes: 500, miembros: 20 }, visible: false,
  orden: 4 }`, luego `GET plataforma/plans` con Olga y `GET plans` sin sesión · Entonces el POST responde 201 y `planes`
  tiene ese registro con `precioMensual` `===` `"90000"`; `GET plataforma/plans` trae `items` con ids `["inicial",
  "profesional", "empresa", "a_medida"]` en ese orden; `GET plans` no trae `a_medida`; la bitácora de plataforma suma una
  fila sin `orgId`; y un segundo POST con `id: "inicial"` responde 409 y deja `inicial` igual a antes
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C14 · crear un plan y verlo en la consola»
- **C15** · Dado los planes de la semilla · Cuando con Olga `POST plataforma/plans` con el cuerpo de C14 cambiando en cada
  caso: `precioMensual` = `"90.000"`, `"90000.00"` y `90000` (número); `limites.trabajosMes` = `0` y `1.5`; `nombre` = `""`;
  `id` = `"A Medida"` · Entonces cada llamada responde 400 y `planes` sigue con 3 registros
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C15 · un plan inválido no se crea»
- **C16** · Dado la suscripción de A con `planId: "profesional"` · Cuando con Olga `PATCH plataforma/plans/profesional` con
  `{ visible: false, precioMensual: "49000", id: "otro" }`, luego `PATCH plataforma/plans/no_existe` con
  `{ visible: false }` y luego `DELETE plataforma/plans/profesional` · Entonces el primero responde 200 y el registro
  `profesional` (id sin cambiar, ningún registro `otro`) tiene `visible: false` y `precioMensual: "49000"`; `GET plans` sin
  sesión no trae `profesional`; `GET account` de `admin-a@prueba.test` sigue con `plan.id: "profesional"`; el segundo
  responde 404; el DELETE responde 404 con `{"error":"Ruta no encontrada"}` y `planes` sigue con 3 registros
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C16 · editar y ocultar un plan, nunca borrarlo»
- **C17** · Dado el cobro de A de C9 y un cobro de B insertado directo (`monto: "30000"`, `estado: "pendiente"`,
  `proveedor: "manual"`, `periodo: "2026-11"`) · Cuando con Olga `GET plataforma/payments`, luego `?estado=pagado` y luego
  `?periodo=2026-11` · Entonces el primero trae los 2 cobros, el de A con `empresa: "Empresa Prueba A"` y el de B con
  `empresa: "Empresa Prueba B"`, y `monto` como texto; el segundo solo el de A; el tercero solo el de B
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C17 · cobros de todas las empresas con filtros»
- **C18** · Dado el cobro `manual` `pagado` de A de C9, un cobro de A insertado directo con `proveedor: "mercadopago"` y
  ningún cobro `cob_inexistente` · Cuando con Olga `PATCH plataforma/payments/<cobro manual>` con
  `{ estado: "anulado", motivo: "Motivo de prueba" }`, luego lo mismo otra vez, luego sobre el de `mercadopago`, luego
  `{ estado: "pagado", motivo }` sobre el manual y luego sobre `cob_inexistente` · Entonces el primero responde 200 y el
  cobro queda `estado: "anulado"` con `monto: "45000"`, la bitácora de plataforma suma una fila con `orgId` = id de A y
  `motivo: "Motivo de prueba"` y la bitácora de A suma una fila; el segundo y el tercero responden 409, el cuarto 400 y el
  quinto 404, sin cambiar los cobros ni sumar filas
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C18 · anular un cobro manual»
- **C19** · Dado el cobro de A de C9 · Cuando con Olga `PUT plataforma/payments/<id>/invoice` con un `FormData` de
  `folio: "F-100"` y `file` = bytes que empiezan con `%PDF-1.4`; luego con `file` que empieza con `PK`; luego sin `folio`;
  luego sobre `cob_inexistente` · Entonces el primero responde 200, el cobro tiene `factura.folio: "F-100"` y
  `app.storage.get(factura.archivo)` devuelve los mismos bytes enviados, y la bitácora de plataforma suma una fila con
  `orgId` = id de A; el segundo y el tercero responden 400 y el cuarto 404, sin cambiar la `factura`
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C19 · registrar folio y PDF de la factura»
- **C20** · Dado en avisos de A un registro de correo `cuenta_suspendida` `fallido` de `admin-a@prueba.test` con
  `cuerpo: "Cuerpo de prueba único"` y `error: "falla de prueba"`, y en avisos de B uno de `canal: "app"` `enviado` ·
  Cuando con Olga `GET plataforma/notifications` y luego `?estado=fallido` · Entonces el primero trae los 2 avisos, el de A
  con `empresa: "Empresa Prueba A"`, `estado: "fallido"`, `intentos` y `error: "falla de prueba"`; ningún ítem tiene la
  clave `cuerpo` ni `clave`; el texto de la respuesta no contiene «Cuerpo de prueba único»; y el segundo trae solo el de A
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C20 · avisos de todas las empresas sin cuerpo»
- **C21** · Dado A suspendida por `suspend` con Olga y M mientras el doble de correo lanza `Error("falla de prueba")` (el
  correo `cuenta_suspendida` de `admin-a@prueba.test` queda en avisos de A sin enviar) y ese registro cambiado directo a
  `estado: "fallido"`; un aviso `canal: "app"` `enviado` en avisos de B; y ningún aviso `av_inexistente` · Cuando con Olga
  `POST plataforma/notifications/<aviso de A>/retry` con el doble que sale bien; luego, con el aviso de A vuelto a
  `fallido` directo y el doble que lanza `Error("falla de prueba 2")`, el mismo POST; luego el POST sobre el aviso de B y
  sobre `av_inexistente` · Entonces el primero responde 200, el doble recibió una sola llamada con
  `para: "admin-a@prueba.test"`, `asunto: "Tu cuenta quedó suspendida"`, `texto` igual al `cuerpo` del registro y `html`
  de texto que contiene «Producto Prueba», «Abrir Producto Prueba» y `https://app.prueba.test/configuracion/plan`; el aviso
  queda `enviado` y la bitácora de plataforma suma una fila con `orgId` = id de A; el segundo responde 200 y el aviso
  sigue `fallido` con un `error` que contiene «falla de prueba 2»; el tercero responde 409 sin llamar al doble y el cuarto
  404
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 (botón «Abrir {producto}») y RF-26 · P1 (el reintento desde la consola pasa el producto)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C21 · reintentar un aviso fallido»
- **C22** · Dado en avisos de A tres registros de correo `fallido` de `admin-a@prueba.test`, con `evento`
  `verificar_correo`, `recuperar_contrasena` e `invitacion` (sin enlace en `cuerpo`) · Cuando con Olga
  `POST plataforma/notifications/<id>/retry` sobre cada uno, con el doble de correo que sale bien · Entonces las tres
  responden 409, el doble no recibió llamadas, los tres siguen `fallido` y la bitácora de plataforma no suma filas
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 (los correos con token no se reintentan)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C22 · un correo con token no se reintenta»
- **C23** · Dado A, el reloj en T · Cuando con Olga se llama `suspend` sobre A con M, se avanza el reloj 1 s, se llama
  `POST plataforma/plans` con el cuerpo de C14 y luego `GET plataforma/audit` · Entonces la respuesta trae `items` con la
  fila del plan primero (sin `orgId`) y la de `suspend` después, esta con `orgId` = id de A, `motivo: "Motivo de prueba"`
  y el nombre «Olga Operadora»
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C23 · bitácora de plataforma de la más reciente a la más antigua»
- **C24** · Dado Olga y Pablo y la bitácora de plataforma vacía · Cuando con Olga `POST plataforma/operators` con
  `{ email: "quique@prueba.test" }` (doble de correo que sale bien), luego con `{ email: "quique@" }`, luego con
  `{ email: "rita@prueba.test" }` con el doble que lanza `Error("falla de prueba")` y luego
  `DELETE plataforma/operators/<id de Pablo>` (rutas de RF-14) · Entonces responden 201, 400, 502 y 200; la bitácora de
  plataforma tiene exactamente 2 filas, ambas con `operadorId` = id de Olga y sin `orgId`; y su `JSON.stringify` no
  contiene el enlace que recibió el doble en la primera invitación (el texto de su `texto` entre «autenticación en » y
  «. Vence»)
  · **Respuesta:** issue.md §Respuestas RF-14 · P1 (las rutas son de RF-14; aquí su fila), RF-14 · P2 (502 sin efectos), RF-14 · P3 (del enlace solo el SHA-256) y «Todas las demás preguntas» (RF-16 P6 → S7)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C24 · invitar y desactivar operadores queda en la bitácora»
- **C25** · Dado A con el cobro de C9 (que dejó una fila `payments` con `orgId` = id de A en la bitácora de plataforma), el
  cobro de B de C17 y una foto (`structuredClone`) de cobros de A y de la bitácora de plataforma · Cuando
  `DELETE org { confirmacion: "Empresa Prueba A" }` con la cookie de `admin-a@prueba.test` y luego, con Olga,
  `GET plataforma/payments` y `GET plataforma/audit` · Entonces el DELETE responde 200; cobros de A
  (`app.store.paraEmpresa(<id de A>).collection("cobros").find()`) y la bitácora de plataforma son iguales (`toEqual`) a la
  foto; `GET plataforma/payments` trae los 2 cobros, el de A con `empresa: ""` y `monto: "45000"`, y el de B con
  `empresa: "Empresa Prueba B"`; y `GET plataforma/audit` sigue trayendo la fila `payments` con `orgId` = id de A
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 (segunda ronda: la baja no borra cobros ni bitácora de plataforma)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C25 · la baja de la empresa conserva sus cobros y la bitácora de plataforma»
- **C26** · Dado A en `prueba` · Cuando con Olga y M se llaman sobre A, en este orden, `change-plan` (`empresa`),
  `extend-trial` (`dias: 7`), `payments` (cuerpo de C9), `sync`, `suspend`, `reactivate`,
  `PATCH plataforma/payments/<cobro de A> { estado: "anulado", motivo }` y `PUT …/invoice` (cuerpo válido de C19) · Entonces
  la bitácora de plataforma suma 8 filas, todas con `orgId` = id de A, y el `JSON.stringify` de la bitácora de plataforma
  no contiene `admin-a@prueba.test`, `editor-a@prueba.test`, «Ana Admin» ni «Eva Editora»
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 (el `detalle` lleva ids, nunca correos ni nombres de personas de la empresa)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C26 · la bitácora de plataforma no guarda datos de personas de la empresa»
- **C27** · Dado el cambio construido · Cuando se corren desde la raíz
  `tr -s '\n ' ' ' < capabase_core/docs/PRIVACIDAD.md | grep -c "tratamiento propio"`,
  `tr -s '\n ' ' ' < capabase_core/docs/PRIVACIDAD.md | grep -c "obligación legal"`,
  `awk '/^## 4\./,/^## 5\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "6 años"`,
  `awk '/^## 7\./,/^## 8\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "cobros"` y
  `awk '/^## 7\./,/^## 8\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "bitácora de plataforma"` ·
  Entonces cada uno imprime `1` (hoy, con Grep sobre ese archivo, las cinco frases tienen 0 coincidencias)
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 (`PRIVACIDAD.md` en §4 de esta RF)
  · **Verifica:** esos cinco comandos (un `.md`: no se prueba con vitest)
- **C28** · Dado el cambio construido · Cuando se corren desde la raíz `grep -rl "bitacora_plataforma" capabase_core/src` y
  `grep -nE "parseFloat|parseInt|Number\(" capabase_core/src/plataforma/cobros.ts capabase_core/src/datos/cobros-plataforma.ts`
  · Entonces el primero imprime exactamente la línea `capabase_core/src/plataforma/bitacora.ts` y el segundo no imprime
  nada (hoy, con Grep sobre `capabase_core/src`, `bitacora_plataforma` no tiene coincidencias y esos dos archivos no
  existen)
  · **Verifica:** esos dos comandos (grep y no vitest: miden dónde se abre la colección y que los montos no pasen por
  `Number`, skill `reglas-proyecto`)
- **C29** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` (antes, `test -d node_modules || pnpm install --frozen-lockfile`) ·
  Entonces los dos salen con código 0, incluidas `aislamiento.test.ts` (RF-03: lista blanca, con `cobros` abierta fuera de
  `paraEmpresa` solo en `capabase_core/src/datos/`, y matriz sin las rutas `operador: true`), las pruebas de RF-11 y RF-14,
  `core.test.ts` y `privacidad.test.ts`
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** los dos comandos, código 0

Camino de error y Regla D: los caminos de error son los 400, 401, 404, 409 y 502 de C2, C6–C8, C10–C12, C15, C16, C18,
C19, C21, C22 y C24, con los mensajes de hoy donde ya existen («La organización no existe», «Ruta no encontrada», «Tu
sesión terminó. Vuelve a entrar.»); el texto del 502 de C24 es de RF-14. No hay pantalla ni mutación desde una interfaz en
esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos (escrituras persistentes en la base):** cambia el estado y el plan de suscripciones de empresas reales
  (suspender deja a un cliente en solo lectura por RF-13), inserta cobros (registro contable: nunca se borran por ruta,
  solo se anulan), edita planes que ve `GET plans` pública y guarda PDF de facturas en el almacenamiento. Tras la baja de
  una empresa, sus cobros y sus filas de bitácora de plataforma **quedan** en la base (C25): es lo pedido (RF-16 · P1) y
  `PRIVACIDAD.md` lo declara (C27); su borrado por plazo es de RF-28 (tanda B). Lo irreversible son los **correos**:
  `suspend`, `reactivate` y el reintento envían correo real si `CORREO_PROVEEDOR` está configurado (en `dev`, sin él, el
  adaptador es `consola` y no envía, RF-26). Las pruebas usan `MemoryStore`, el doble de correo y datos inventados
  (RO-86); ninguna toca una base real ni el orquestador.
- **Seguridad y privacidad:** la consola ve datos de todas las empresas por diseño; cada ruta exige la sesión de operador
  de RF-14 y la IP permitida (C2); la lista de avisos no lleva `cuerpo` ni `clave` (C20); un correo con token no se
  reintenta (C22); la bitácora de plataforma no guarda enlaces (C24) ni correos o nombres de personas de la empresa (C26).
  El lector de cobros de todas las empresas vive en `datos/` (lista blanca de RF-03 b) y solo lo usa la consola.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**`,
  `capabase_core/src/plataforma/**` y `capabase_core/src/datos/**` (`riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** descansa en la sesión de operador y las rutas de `operators` de RF-14 (bloque 6, con su 502),
  en `createHandlers` y `RUTAS` de RF-03, `planes.ts` de RF-10, `suscripciones.ts` y `GET account` de RF-11, `avisos.ts` de
  RF-25 (con su función de envío compartida, S15 de esa spec) y `htmlCorreo`/`botonCorreo` de RF-26; C25 usa la baja con
  lo que le suman RF-04, RF-08, RF-09, RF-11 y RF-25. Si el bloque 6 queda PARCIAL, C2–C26 no se pueden preparar.
- **Bloque 7 compartido:** RF-15 crea `plataforma/consola.ts` y RF-17 `plataforma/soporte.ts`; esta RF crea
  `plataforma/acciones.ts`, `plataforma/bitacora.ts`, `plataforma/cobros.ts` y `datos/cobros-plataforma.ts`, y RF-17 usa
  `bitacora.ts` (su S8). Los tres tocan `handler.ts`, `rutas.ts` y `types.ts`. RF-15 lee los cobros de una empresa por
  `paraEmpresa`; puede reutilizar `plataforma/cobros.ts`.
- **`PRIVACIDAD.md` compartido:** lo editan RF-04, RF-05 (bloque 2), RF-25 (bloque 3), RF-08 (bloque 4) y esta RF (bloque
  7). Aquí se agregan párrafos y se toca §4 y §7 sin quitar lo que dejaron los bloques anteriores (sus criterios de grep
  siguen valiendo).
- **S1** · La sesión de operador, su cookie y su 401 (M5) los fija RF-14 (`01-spec-RF-14.md` C14, C19, C20); esta spec
  exige el 401 y el 404 por IP sin efectos (C2). Fuente: Spec RF-14 y respuesta RF-14.
- **S2** · Campos de `cobros` (`orgId, monto, moneda, estado, proveedor, fecha, periodo, factura { folio, archivo },
  registradoPor`; se suma `medio`, que pide RF-16) y de `bitacora_plataforma` (`operadorId, accion, orgId?, motivo,
  detalle, fecha`): diseño §3 líneas 98 y 101. Formatos `AAAA-MM-DD` (fecha) y `AAAA-MM` (período): la Spec no los fija.
- **S3** · `reactivate` lleva a `activa` (texto de `cuenta_reactivada` en RF-30) y no cambia `periodoInicio` ni
  `periodoFin`. Aceptado en `issue.md:35`.
- **S4** · `change-plan` del operador rige desde ya y acepta planes ocultos; RF-24 (el de la persona, «desde el próximo
  período») es de la tanda B. Aceptado en `issue.md:35`.
- **S5** · `{motivo}` de `cuenta_suspendida` = el motivo que escribió el operador; `{enlace}` = `CAPABASE_APP_URL` +
  `/configuracion/plan` (`01-spec-RF-11.md` S4). La clave de idempotencia del aviso (RF-25) lleva un período propio de cada
  acción, para que suspender dos veces en el tiempo avise dos veces (C5). Aceptado en `issue.md:35`.
- **S6** · `extend-trial` solo vale con la cuenta en `prueba` y suma desde `pruebaHasta`; una `suspendida` por
  `fin_prueba` responde 409. Aceptado en `issue.md:35`.
- **S7** · `motivo` obligatorio en las 6 acciones (RF-16) y en anular un cobro (diseño §8.3); crear o editar un plan, la
  factura, el reintento y las rutas de operadores dejan fila en la bitácora de plataforma sin exigir motivo, y no escriben
  en la bitácora de la empresa. Aceptado en `issue.md:35`.
- **S8** · `sync` en la tanda A no cambia nada: con cobro manual no hay proveedor que consultar (RN-09; RF-18 «sin sus
  variables se usa `manual`»); la tanda B le agrega `sincronizar`.
- **S9** · El texto del 400 por motivo vacío no está en la Spec: C11 exige un `error` no vacío, igual que `01-spec-RF-17.md`
  C13 (RF-17 P1, aceptada sin supuesto en `issue.md:35`); conviene que acciones y soporte usen el mismo texto.
- **S10** · Una invitación de operador que responde 502 no deja fila en la bitácora de plataforma: la Respuesta RF-14 · P2
  (`issue.md:46`) la deja sin token vigente ni registro en `avisos`, igual que un 400; la fila es de la invitación que
  quedó hecha (201). Fuente: `issue.md:46` y S7.
- **S11** · «`empresa` vacío» (`issue.md:48`) = la cadena `""` en el ítem de `GET plataforma/payments`, el mismo tipo que
  cuando la empresa existe (C17); `GET plataforma/audit` no agrega el nombre de la empresa, así que no cambia tras la baja.
- **S12** · `PRIVACIDAD.md`: dónde va la frase de tratamiento propio (§1 Roles o §2) y el plazo de la bitácora de
  plataforma no los fija la respuesta; C27 mide las palabras de `issue.md:48` («tratamiento propio», «obligación legal»,
  «6 años» en §4, cobros y bitácora de plataforma en §7). Hoy nada borra la bitácora de plataforma (RF-28, tanda B).

## 7. Preguntas abiertas
Ninguna. La antigua P1 (¿la baja borra cobros y bitácora de plataforma?) la respondió `smorales-ia` en `issue.md:48`
(RF-16 · P1) y está aplicada en §3 SÍ, C25, C26 y C27; la antigua P7 (enlace del operador invitado sin correo) la cerró
RF-14 · P3 (`issue.md:47`).

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para las 15 rutas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Borrar un plan sin suscripciones: el diseño §8.3 lo deja entrever («nunca borrar un plan con suscripciones»), pero RF-16
  no da una ruta para borrar.
- Filtros de `GET plataforma/audit` (por empresa, operador o fecha) y paginación de las listas de la consola.
- Listar las invitaciones de operador pendientes y anularlas: ni RF-14 ni RF-16 las nombran.
- El plazo de conservación de la bitácora de plataforma: la Spec no lo da y la Respuesta RF-16 · P1 lo deja a RF-28
  (tanda B).

---

<!-- 01-spec-RF-17.md -->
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
