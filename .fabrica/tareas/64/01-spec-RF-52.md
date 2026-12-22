# Spec · tarea 64 · RF-52 · Cierre por inactividad (bloque 2 «límites por IP e inactividad»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 2 de 7)
- **Vuelta con respuestas** (DF-047): rehecha entera con la sección «Respuestas» del issue (22-dic-2026). Ninguna
  respuesta es de RF-52. Tres tocan lo mismo y se aplican aquí (§2, línea «Respuestas»).

## 1. Objetivo
Cada empresa elige en Configuración › Seguridad cuánto tiempo sin uso cierra una sesión: 30 minutos, 1 hora, 8 horas
(por omisión) o nunca. El núcleo cierra la sesión que pasó ese plazo sin uso. Quien vuelve ve «Tu sesión se cerró por
inactividad.» en Entrar y, después de entrar, vuelve a la pantalla donde estaba. Afecta a todas las personas de una
empresa del nicho jurídico: una sesión olvidada en un equipo deja de servir.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-52** (fila de la tabla, sin ⚠ en el mapa): plazos 30 minutos, 1 hora, 8 horas (por omisión) o
  nunca. Lo elige la empresa en Seguridad. Texto literal «Tu sesión se cerró por inactividad.». Tras entrar, se vuelve a
  la pantalla donde estaba la persona.
- Spec §1.3 · **RF-04**: la colección `sesiones` guarda el «último uso cada 5 min como mucho», y las sesiones de usuario
  duran 14 días. De ahí sale la tolerancia de S2.
- Spec §1.9 · **RF-38**: Seguridad muestra las sesiones activas y permite cerrar una o cerrar las demás. Esta tarea agrega
  una tarjeta a esa pantalla. En Empresa solo un admin edita (RF-19).
- Spec §1.4 · RF-17 (sesión de soporte de 30 minutos fijos) y §1.5 · RF-14 (operadores: otra cookie y 8 h), para S4.
- Spec §1.1 · RN-06 (textos fijos en español sobrio, sin exclamaciones).
- Respuesta RF-35 · P1 de #27: `/entrar?volver=<ruta>` y, tras entrar, vuelta a esa ruta si es del mismo sitio
  (`capa_estructura_sass/src/comun/volver.ts`, `destinoTrasEntrar`).
- ADR-002 (lo común va al núcleo) · ADR-050 (cierre del producto jurídico) · RO-118 (no hay ruta nueva: se usa
  `PATCH settings`, que ya exige sesión y rol admin) · RO-106 (`settings` y `sesiones` son JSON en los tres almacenes, sin
  migración) · RO-99 (lo que se agrega no rompe pruebas viejas).
- Issue #64, Notas: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» y «Páginas y
  formularios nuevos con los componentes de `@capabase/estructura` y a 375 px sin desborde».
- **Respuestas** (issue §Respuestas). Ninguna es de RF-52 y ningún supuesto de esta spec cambia. Estas tres tocan lo mismo:
  - RF-50 · P6: al enlazar Google a una cuenta sin confirmar se cierran todas las sesiones anteriores de esa persona, que
    después «responden 401». Ese cierre no es por inactividad. C19 fija que un cierre por otra causa conserva el 401
    genérico sin `code` aunque después pase el plazo, y que solo el cierre por inactividad lleva `sesion_inactiva`.
  - RF-51 · P2: Seguridad suma, en el bloque 3, desactivar el propio segundo factor y generar códigos de respaldo
    nuevos. Esos archivos de Seguridad son los mismos que toca esta spec (§6, «Archivos compartidos»), y la tarjeta de
    inactividad no cambia por eso.
  - RF-55 · P3: el orden al entrar es credenciales, términos, segundo factor y sesión. INT-1 une la vuelta de RF-52
    (C12, C13) con ese orden. Aquí, Entrar con `motivo` solo agrega el aviso y conserva `volver`.
- Código medido otra vez (FA-48, 22-dic-2026, sin cambios desde la primera spec). Nada de RF-52 existe:
  - `capabase_core/src/auth/sesiones.ts:102-113` (`validar`): rechaza un registro solo si no existe, está revocado o
    está vencido (`expira`). Escribe `ultimoUso` si pasaron 5 min o más (`ULTIMO_USO_MS`, línea 13). No mira la
    inactividad. `listar` (`:116-122`) filtra solo por `vigente`.
  - `capabase_core/src/engine/capabase.ts:124` `DEFAULT_SETTINGS` no trae plazo de inactividad. `:139` es `SETTING_LABELS`.
    `:611` es `updateSettings`: solo admin, mezcla el parche sin validar valores y anota «ajustes cambiados» con
    `etiqueta: antes → después` en la bitácora (`:624`).
  - `capabase_core/src/types.ts`: `OrgSettings` y `RegistroSesion` sin campos de inactividad.
  - `capabase_core/src/api/handler.ts:534`: toda ruta con sesión, sin una sesión válida, responde 401 «Tu sesión terminó.
    Vuelve a entrar.». `:547` serializa `{ error, code }` (sin `code`, el cuerpo es solo `{ "error": … }`). `:295-296`
    son `DELETE auth/sessions/:id` y `POST auth/sessions/close-others`.
  - `capabase_core/src/client.ts:88-89`: un 401 emite `capabase:unauthorized` sin detalle y nunca en rutas `/auth/*`
    (tampoco en `GET auth/me`).
  - `capausuario_nicho_juridico/components/session-provider.tsx:43-45` y `:56-59`: un 401 lleva a `/` (el evento,
    además, muestra el aviso «Tu sesión terminó. Vuelve a entrar.»), sin ruta de vuelta.
  - `capausuario_nicho_juridico/middleware.ts`: solo mira si la cookie existe. Tras un cierre por inactividad la cookie
    sigue (14 días), así que la pantalla carga y el 401 llega por la API.
  - `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` y `componentes/configuracion/seccion-seguridad.tsx`:
    solo «Sesiones activas» (casos RF-38 C23 a C25 en `pagina-seguridad.test.tsx`).
  - `capa_estructura_sass/src/rutas/entrar.tsx` y `acceso/paginas.tsx` (`PaginaEntrar`): leen solo `volver`.
- Specs hermanas: `01-spec-RF-47.md` (mismo bloque) toca `intentos.ts`, `capabase.ts` (`login`) y `handler.ts`
  (`auth/register`, `auth/forgot`), no las partes de esta spec. Grep `→ #64`: solo `01-spec-RF-51.md` §3 NO deja algo a
  esta («Elegir el tiempo de inactividad en Seguridad (→ #64 RF-52…)»), y está en el SÍ. INT-1 cita RF-52 · C2, C4, C5,
  C12, C13, C15 y C18: esos números se conservan.

## 3. Alcance
**SÍ**
- Ajuste de empresa `settings.inactividadMinutos` con los valores `30`, `60`, `480` u `0` (nunca). Una empresa nueva nace
  con `480`, y una sin la clave se trata como `480`.
- `PATCH settings` acepta solo esos cuatro valores numéricos. Cualquier otro responde 400 sin cambiar nada. Solo un admin
  lo cambia (como hoy), y el cambio queda en la bitácora como «cierre por inactividad: <antes> → <después>».
- El núcleo cierra una sesión de usuario cuando, según `ultimoUso`, lleva el plazo de su empresa sin uso (con la
  tolerancia de S2). Desde esa petición, ese token responde 401 con `error` «Tu sesión se cerró por inactividad.» y
  `code` `"sesion_inactiva"`, también en las peticiones siguientes. El registro queda revocado y no revive si la empresa
  cambia el plazo después.
- Una sesión cerrada por otra causa (salir, cerrar desde Seguridad, cerrar las demás o cualquier otro cierre del núcleo)
  sigue respondiendo 401 «Tu sesión terminó. Vuelve a entrar.» sin `code`, aunque después pase el plazo.
- `GET auth/sessions` no lista una sesión que ya pasó el plazo sin uso.
- El SDK emite `capabase:unauthorized` con `detail.code`, y lo emite para un 401 `sesion_inactiva` en cualquier ruta,
  también en `/auth/me`.
- Ayudante `entradaPorInactividad(code, rutaActual)` en `@capabase/estructura`, que arma
  `/entrar?volver=<ruta>&motivo=inactividad`. El proveedor de sesión del nicho jurídico lo usa ante ese 401, tanto en la
  carga como en el evento.
- `/entrar?motivo=inactividad` muestra «Tu sesión se cerró por inactividad.» sobre el formulario. Tras entrar se vuelve
  a `volver` (comportamiento actual de `destinoTrasEntrar`).
- Seguridad muestra la tarjeta «Cierre por inactividad» con el plazo actual. Un admin lo cambia y lo guarda con Regla D.
  Un editor o un lector lo ve sin poder cambiarlo.
- `capabase_core/docs/CONTRATO-UI.md` §2, línea «401», describe `detail.code` y `sesion_inactiva`.

**NO**
- Las pantallas y el proveedor de sesión del nicho genérico (`capausuario_nicho_generico/**`): el núcleo aplica el cierre
  igual, pero el aviso y la vuelta solo van al jurídico (S8).
- `capausuario_nicho_juridico/middleware.ts` y su `matcher` (riesgo alto; no hace falta, S7).
- El destino `/` y el aviso «Tu sesión terminó. Vuelve a entrar.» de los demás 401 en el proveedor de sesión.
- Validar los demás campos de `PATCH settings` (`language`, `retentionDays`…).
- Un aviso o una cuenta regresiva antes del cierre, o un cierre desde el navegador sin pedirlo a la API: la Spec no lo pide.
- Sesiones de operadores (`/plataforma`, RF-14) y sesiones de soporte (RF-17) (S4).
- El segundo factor en Seguridad y en Entrar, con lo que suma RF-51 · P2 (desactivar el propio factor, códigos de respaldo
  nuevos) (→ #64 RF-51, bloque 3 · Spec §1.11 RF-51).
- «Continuar con Google» en Entrar y el cierre de sesiones al enlazar Google de RF-50 · P6 (→ #64 RF-50, bloque 3 ·
  Spec §1.11 RF-50).
- El paso de términos al entrar (→ #64 RF-55, bloque 5 · Spec §1.12 RF-55) y su orden junto a la vuelta por
  inactividad (→ #64 INT-1, bloque 7 · RF-55 · P3).
- El límite por IP (→ #64 RF-47, mismo bloque · Spec §1.11 RF-47).
- Cambiar los 14 días de RF-04, la escritura de `ultimoUso` cada 5 min o la cookie.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OrgSettings.inactividadMinutos` (opcional en lo guardado) y, si hace falta, la marca del motivo de cierre en `RegistroSesion` |
| `capabase_core/src/auth/sesiones.ts` | modificar | `validar` y `listar` aplican el plazo (S2) y distinguen el cierre por inactividad; el registro queda revocado |
| `capabase_core/src/engine/capabase.ts` | modificar | `DEFAULT_SETTINGS` con `480`, etiqueta «cierre por inactividad», validación en `updateSettings`, plazo de la empresa hacia `sesiones` |
| `capabase_core/src/api/handler.ts` | modificar | 401 con `code: "sesion_inactiva"` y el texto de RF-52 cuando el cierre es por inactividad |
| `capabase_core/src/client.ts` | modificar | `capabase:unauthorized` con `detail.code`; se emite también en `/auth/*` para `sesion_inactiva` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | §2, línea «401»: `detail.code` y `sesion_inactiva` |
| `capabase_core/test/inactividad.test.ts` | crear | casos C1 a C9 y C19 |
| `capabase_core/test/client-inactividad.test.ts` | crear | caso C10 |
| `capa_estructura_sass/src/comun/volver.ts` | modificar | `entradaPorInactividad(code, rutaActual)` |
| `capa_estructura_sass/src/comun/volver.test.ts` | modificar | caso C11 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exporta `entradaPorInactividad` (el nicho ya importa `@capabase/estructura/marco`) |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | pasa `motivo` (solo si es un texto) a `PaginaEntrar` |
| `capa_estructura_sass/src/acceso/rutas.test.tsx` | modificar | caso C12 |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `PaginaEntrar` muestra el texto de RF-52 con `motivo === "inactividad"` |
| `capa_estructura_sass/src/acceso/paginas.test.tsx` | modificar | caso C13 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx` | modificar | tarjeta «Cierre por inactividad» (componente por props) |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` | modificar | carga el rol y el plazo (`api.me()`) y guarda con `api.updateSettings` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` | modificar | casos C15 a C18 (los de RF-38, C23 a C25, siguen) |
| `capausuario_nicho_juridico/components/session-provider.tsx` | modificar | ante un 401 `sesion_inactiva` (carga y evento) va a `entradaPorInactividad(...)` sin el aviso genérico |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Los tests del núcleo usan `MemoryStore`, `createHandlers` y el reloj
simulado (`vi.setSystemTime`), sin red. T es una hora fija inventada. «Entra en T» significa `POST auth/login` a la hora T,
usando después la cookie que devuelve. Personas y empresas inventadas («Empresa Prueba», `admin@prueba.test`,
`editor@prueba.test`). En C5 a C9 y C19, quien entra es la admin de su empresa. En los archivos de prueba que ya traen
casos con el mismo número (`volver.test.ts`, `rutas.test.tsx`, `paginas.test.tsx`), los casos de esta spec van dentro de
`describe("RF-52 · cierre por inactividad")` y no renombran ni quitan los casos que ya existen (RO-99).
- **C1** · Dado una empresa recién creada con `POST auth/register` · Cuando su admin llama `GET settings` · Entonces
  responde 200 con `settings.inactividadMinutos === 480`
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C1 · ocho horas por omisión»
- **C2** · Dado la empresa de C1 con su admin con sesión · Cuando el admin llama `PATCH settings` con
  `{ "inactividadMinutos": 30 }` · Entonces responde 200 con `settings.inactividadMinutos === 30`, un `GET settings`
  posterior devuelve `30` y `GET audit` trae un evento con `action` «ajustes cambiados» cuyo `detail` contiene
  «cierre por inactividad: 480 → 30». Con `60` y con `0`, también responde 200 y el valor guardado es ese
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C2 · el admin elige el plazo»
- **C3** · Dado la empresa de C1 con `480` · Cuando el admin llama `PATCH settings` con `{ "inactividadMinutos": 45 }`,
  luego con `"30"` (texto) y luego con `-1` · Entonces cada uno responde 400 con `error` «Plazo de inactividad no
  válido», `GET settings` sigue en `480` y `GET audit` no suma ningún evento «ajustes cambiados»
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C3 · plazo no válido»
- **C4** · Dado la empresa de C1 con `480` y una persona con rol `editor` con sesión · Cuando el editor llama
  `PATCH settings` con `{ "inactividadMinutos": 30 }` · Entonces responde 403 con `error` «Tu rol no permite esta
  acción» y `GET settings` sigue en `480`
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C4 · solo el admin cambia el plazo»
- **C5** · Dado una empresa con `inactividadMinutos` = 30 y una persona que entra en T y no vuelve a usar la sesión ·
  Cuando llama `GET auth/me` en T + 34 min · Entonces responde 200. Y dado otra sesión de la misma persona que entra
  en T, cuando llama `GET auth/me` en T + 36 min, entonces responde 401 con el cuerpo exacto
  `{ "error": "Tu sesión se cerró por inactividad.", "code": "sesion_inactiva" }`. Lo mismo para `60` (T + 64 min → 200;
  T + 66 min → 401 `sesion_inactiva`), para `480` (T + 484 min → 200; T + 486 min → 401 `sesion_inactiva`) y para una
  empresa cuyo `settings` no tiene la clave (T + 484 min → 200; T + 486 min → 401 `sesion_inactiva`)
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C5 · cierre según el plazo de la empresa»
- **C6** · Dado una empresa con `inactividadMinutos` = 0 y una persona que entra en T y no vuelve a usar la sesión ·
  Cuando llama `GET auth/me` en T + 13 días · Entonces responde 200. Y en T + 15 días responde 401 con `error` «Tu
  sesión terminó. Vuelve a entrar.» y sin `code` `"sesion_inactiva"` (vence por los 14 días de RF-04)
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C6 · nunca»
- **C7** · Dado una empresa con `30` y una persona que entra en T · Cuando llama `GET auth/me` en T + 20 min (200),
  luego en T + 50 min y luego en T + 86 min · Entonces la de T + 50 min responde 200 (30 min después del último uso) y
  la de T + 86 min responde 401 `sesion_inactiva` (36 min después del último uso)
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C7 · el plazo se cuenta desde el último uso»
- **C8** · Dado una empresa con `30`, su admin con una sesión que entra en T y queda cerrada por inactividad (401
  `sesion_inactiva` en T + 36 min) y una segunda sesión de la misma admin abierta en T + 36 min · Cuando la admin,
  desde la segunda sesión, cambia el plazo a `0` y después se llama `GET auth/me` con el token cerrado · Entonces
  responde otra vez 401 con `code` `"sesion_inactiva"`. El registro de `sesiones` de ese token tiene `revocada`
  distinto de `null`, y `GET auth/sessions` desde la segunda sesión no lo lista
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C8 · un cierre por inactividad no se revierte»
- **C9** · Dado una empresa con `30` y una persona con dos sesiones, A y B, que entran en T, donde A llama
  `GET auth/me` en T + 20 min y B no hace ninguna petición · Cuando A llama `GET auth/sessions` en T + 40 min ·
  Entonces la respuesta trae solo la sesión A (con `actual: true`): B lleva 40 min sin uso y no aparece
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C9 · la lista no muestra sesiones inactivas»
- **C10** · Dado `fetch` simulado y un `window` simulado con un escucha de `capabase:unauthorized` · Cuando `api.me()`
  recibe 401 `{ "error": "Tu sesión se cerró por inactividad.", "code": "sesion_inactiva" }` · Entonces lanza
  `ApiError` con `status` 401, ese `message` y `code` `"sesion_inactiva"`, y el evento se emite una vez con
  `detail.code === "sesion_inactiva"`. Con `api.account()` y 401 `{ "error": "Tu sesión terminó. Vuelve a entrar." }`, el
  evento se emite con `detail.code` `undefined`. Con `api.login(...)` y 401 sin `code`, no se emite
  · **Verifica:** `capabase_core/test/client-inactividad.test.ts` › «C10 · el evento lleva el código»
- **C11** · Dado `entradaPorInactividad` · Cuando se llama con `("sesion_inactiva", "/operaciones/abc?paso=2")` ·
  Entonces devuelve `"/entrar?volver=%2Foperaciones%2Fabc%3Fpaso%3D2&motivo=inactividad"`. Con
  `("sesion_inactiva", "//otro.ejemplo/x")` devuelve `"/entrar?motivo=inactividad"`. Con `(undefined, "/avisos")` y con
  `("otro", "/avisos")` devuelve `null`. El caso «C14 · solo vuelve a rutas del mismo sitio» del archivo sigue en verde
  · **Verifica:** `capa_estructura_sass/src/comun/volver.test.ts` › «C11 · entrada por inactividad»
- **C12** · Dado la ruta `Entrar` de `@capabase/estructura/rutas/entrar` · Cuando recibe `searchParams`
  `{ volver: "/operaciones/abc", motivo: "inactividad" }` · Entonces devuelve `PaginaEntrar` con
  `props.motivo === "inactividad"` y `props.volver === "/operaciones/abc"`. Con `motivo: ["a", "b"]`, `props.motivo` es
  `undefined`
  · **Verifica:** `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C12 · entrar recibe el motivo»
- **C13** · Dado `PaginaEntrar` con `motivo="inactividad"`, `volver="/operaciones/abc"` y `api.login` simulado que
  resuelve con una sesión · Cuando se monta y se entra con correo y contraseña · Entonces antes del formulario se ve el
  texto «Tu sesión se cerró por inactividad.» en un elemento `role="status"`, y al entrar `router.replace` se llama con
  `"/operaciones/abc"`. Sin `motivo`, o con `motivo="otro"`, ese texto no está en la página
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · aviso de cierre por inactividad»
- **C14** · Dado el proveedor de sesión del nicho jurídico · Cuando se buscan sus usos del ayudante y se compila el
  nicho · Entonces `grep -c "entradaPorInactividad" capausuario_nicho_juridico/components/session-provider.tsx`
  imprime un número mayor o igual a 3 (importación, el 401 de la carga y el escucha del evento; hoy imprime 0) y
  `pnpm --filter capausuario_nicho_juridico typecheck` termina con código 0. El nicho no tiene `jsdom` ni Testing
  Library, y la única dependencia nueva que permite el issue es la de Sentry. Por eso se verifica con grep y typecheck,
  y la lógica se prueba en C11
  · **Verifica:** los dos comandos citados, desde la raíz del repo
- **C15** · Dado `PaginaSeguridad` con `api.me()` simulado (rol `admin`, `org.settings` sin `inactividadMinutos`) ·
  Cuando se monta · Entonces se ve la tarjeta titulada «Cierre por inactividad» con un control etiquetado «Cerrar una
  sesión sin uso después de» que muestra «8 horas». Al abrirlo ofrece exactamente «30 minutos», «1 hora», «8 horas» y
  «Nunca», en ese orden, y el botón «Guardar» de la tarjeta está deshabilitado mientras el valor no cambie. La tarjeta
  «Sesiones activas» sigue en la página
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C15 · plazo actual»
- **C16** · Dado C15 y `api.updateSettings` simulado con una promesa que se resuelve a mano · Cuando el admin elige
  «30 minutos» y hace clic en «Guardar» · Entonces `api.updateSettings` se llama una vez con
  `{ inactividadMinutos: 30 }`. Mientras la promesa está pendiente, el botón dice «Guardando…» y está deshabilitado. Al
  resolverse, `toast.success` se llama con «Cierre por inactividad guardado», el control muestra «30 minutos» y
  «Guardar» vuelve a estar deshabilitado
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C16 · guardar el plazo»
- **C17** · Dado C15 y `api.updateSettings` que rechaza con `ApiError(400, "Plazo de inactividad no válido")` ·
  Cuando el admin elige «1 hora» y hace clic en «Guardar» · Entonces dentro de la tarjeta aparece un `role="alert"` con
  «Plazo de inactividad no válido», el botón vuelve a «Guardar» habilitado y el control sigue en «1 hora». Con
  `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, la alerta muestra ese texto
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C17 · error al guardar el plazo»
- **C18** · Dado `PaginaSeguridad` con `api.me()` de rol `lector` y `org.settings.inactividadMinutos` = 60 · Cuando se
  monta · Entonces el control muestra «1 hora» y está deshabilitado, la tarjeta «Cierre por inactividad» no tiene botón
  «Guardar» y `api.updateSettings` no se llama. Lo mismo con rol `editor`
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C18 · sin admin solo se ve»
- **C19** · Dado una empresa con `30` y una persona con dos sesiones, A y B, que entran en T · Cuando A llama
  `POST auth/sessions/close-others` en T + 10 min (200) y después se llama `GET auth/me` con el token de B en T + 11 min y
  otra vez en T + 40 min · Entonces las dos responden 401 con el cuerpo exacto
  `{ "error": "Tu sesión terminó. Vuelve a entrar." }`, sin `code`: un cierre que no fue por inactividad no se informa
  como tal aunque después pase el plazo. Y con `POST auth/logout` de A en T + 12 min, `GET auth/me` con el token de A en
  T + 40 min responde ese mismo cuerpo
  · **Verifica:** `capabase_core/test/inactividad.test.ts` › «C19 · otro cierre conserva el 401 genérico»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base en dos lugares. Marca `revocada` en `sesiones` al cerrar por inactividad, y eso
  no se deshace (la persona entra de nuevo). Agrega `settings.inactividadMinutos` en `orgs` cuando un admin guarda. No hay
  migración: las empresas existentes quedan en 8 horas. Al desplegar, toda sesión de `dev` sin uso por más de 8 h 05 min se
  cierra en su próxima petición, y es lo esperado. Sin orquestador ni correos.
- **Riesgo de seguridad:** el cierre lo decide el servidor (el navegador no puede alargarlo). El parámetro `motivo` de
  `/entrar` solo cambia un texto fijo. La vuelta pasa por `destinoTrasEntrar`, que ya rechaza destinos fuera del sitio.
  C19 impide que `sesion_inactiva` disfrace otro cierre (salir, cerrar las demás o el cierre al enlazar Google de
  RF-50 · P6).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/auth/sesiones.ts` (`src/auth/**`),
  `capabase_core/src/api/handler.ts` (`src/api/**`) y `capabase_core/src/engine/capabase.ts` (`src/engine/**`), los
  tres de riesgo alto por la skill `reglas-proyecto`, y la tanda ya es alta. Nada aquí lo baja. No toca `middleware.ts`,
  `next.config.ts`, `package.json` ni el lockfile.
- **Archivos compartidos con bloques posteriores:** `seccion-seguridad.tsx`, `pagina-seguridad.tsx` y su test (RF-51,
  bloque 3, también con lo que suma RF-51 · P2), y `paginas.tsx`, `paginas.test.tsx` y `entrar.tsx` (RF-50 y RF-51, bloque 3;
  RF-55, bloque 5). Este bloque va antes. Los que vienen después parten de esta tarjeta y de la prop `motivo`, y los casos
  C13, C15 a C18 deben seguir en verde (RO-99). Lo une INT-1 (C7 y C14 de su spec).
- **A 375 px:** la tarjeta usa `TarjetaSeccion`, `Select` y `BotonAccion` del paquete, como Empresa (`w-full sm:w-auto`
  en el botón). La revisa el revisor de UI, porque jsdom no mide ancho.
- **S1** · Solo un admin cambia el plazo. RF-52 dice «cada empresa elige» sin nombrar un rol. `PATCH settings` ya exige
  admin (`capabase.ts:611`), igual que Empresa en RF-38 y RF-19.
- **S2** · Tolerancia: RF-04 escribe `ultimoUso` como mucho cada 5 min, así que el último uso real puede ser hasta 5 min
  posterior al guardado. La sesión se cierra cuando `ahora − ultimoUso` llega al plazo + 5 min. Nunca cierra antes del
  plazo y puede cerrar hasta 5 min después. C5 y C7 lo fijan con 34 y 36 min, sin depender de cómo se implemente.
- **S3** · «Nunca» (`0`) quita el cierre por inactividad, y la sesión sigue venciendo a los 14 días de RF-04 (C6).
- **S4** · Quedan fuera las sesiones de soporte (RF-17: 30 minutos fijos que no se renuevan) y las de operadores (RF-14:
  otra cookie y 8 h). RF-52 habla de la sesión que la empresa configura para sus personas.
- **S5** · El plazo se guarda en minutos (`30`, `60`, `480`, `0`) en `settings.inactividadMinutos`, igual que
  `retentionDays` usa `0` para «sin límite». Una empresa sin la clave vale `480`.
- **S6** · Textos que la Spec no fija, tomados de RF-52 o del patrón del núcleo (issue, Notas):
  - título «Cierre por inactividad» (nombre de RF-52);
  - etiqueta «Cerrar una sesión sin uso después de» (RF-52: «cuándo se cierra una sesión sin uso»);
  - opciones «30 minutos», «1 hora», «8 horas» y «Nunca» (RF-52);
  - aviso «Cierre por inactividad guardado» (patrón «Nombre de la empresa guardado» de `seccion-empresa.tsx`);
  - error 400 «Plazo de inactividad no válido» (patrón «Rol no válido», `capabase.ts:586`);
  - etiqueta de bitácora «cierre por inactividad» (patrón `SETTING_LABELS`, `capabase.ts:139`);
  - código `sesion_inactiva` (campo `code` de `HttpError`, serializado en `handler.ts:547`).
- **S7** · La vuelta usa `/entrar?volver=<ruta>&motivo=inactividad`, con el `volver` de RF-35 · P1. El middleware no
  interviene: la cookie sigue presente y el 401 llega por la API. El proveedor de sesión del nicho redirige usando
  `window.location.pathname + window.location.search` como ruta actual.
- **S8** · Las pantallas cambian solo en el nicho jurídico: ADR-050 cierra el producto jurídico y la skill `stack-app`
  dice que solo se despliega `juridico`. El núcleo cierra igual las sesiones del genérico, que conserva su vuelta a `/`.
- **S9** · Un cierre por otra causa conserva el 401 genérico (C19). La Spec solo da el texto de RF-52 para la sesión «sin
  uso», y RF-50 · P6 (issue §Respuestas) pide que las sesiones cerradas al enlazar Google «respondan 401», sin otro texto.

## 7. Preguntas abiertas
Ninguna. Ninguna respuesta del issue es de RF-52. Los puntos sin fuente se resolvieron con el supuesto más simple que
pide el issue (S1 a S9), y smorales-ia puede corregirlos en la revisión.

## 8. Fuera de la Spec
- Nada. El issue no pide sobre RF-52 nada distinto de lo que dice la Spec.
