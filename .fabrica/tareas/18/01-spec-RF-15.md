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
