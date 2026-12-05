# Construcción · tarea 18 · bloque 6/8 (RF-14 operadores y acceso) · vuelta 2
Estado: LISTA

## Archivos
Vuelta 2: solo `capabase_core/src/plataforma/operadores.ts`. La tabla de abajo es la del bloque completo (vuelta 1 + vuelta 2).

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/totp.ts | A | (vuelta 1) `totp`, `verifyTotp` (ventana ±1, rechaza paso ≤ `ultimoPaso`), `base32Encode`/`base32Decode` (RFC 4648), `encryptSecret`/`decryptSecret` (AES-256-GCM, llave de 32 bytes por HKDF-SHA-256 del secreto del motor, iv nuevo en cada cifrado). Solo `node:crypto` |
| capabase_core/src/plataforma/operadores.ts | A | (vuelta 1) Clase `Operadores`, único que abre `operadores`: arranque, correo `alta_operador`, alta, dos pasos, sesión, IP, `listar`, `invitar` y `desactivar`. **Vuelta 2:** campo `versionAlta` en `RegistroOperador` (1 en el `insert` del alta; +1 en el `update` del alta de un desactivado); el token de sesión que firma `segundoPaso` lleva `alta: versionAlta`; `sesion()` responde 401 M5 si el token no trae la versión vigente del registro. Comentarios de cabecera y de `sesion()` al día |
| capabase_core/src/avisos/textos.ts | M | (vuelta 1) `TEXTO_ALTA_OPERADOR` fuera de `TEXTOS_AVISOS` |
| capabase_core/src/api/rutas.ts | M | (vuelta 1) ayudante `opr` y las 8 entradas con `operador: true` |
| capabase_core/src/api/handler.ts | M | (vuelta 1) rama `plataforma/…`: `exigirIp`, rutas públicas del operador o su sesión por cookie `capabase_op_<pack>`, protección de origen (`exigirMismoOrigen`) y la acción |
| capabase_core/src/engine/capabase.ts | M | (vuelta 1) solo cableado: `operadores` y `arrancar()` en `init()` |
| capabase_core/test/ayudantes/operador.ts | A | (vuelta 1) `entrarComoOperador(app, handlers, { email, nombre, password?, ip? })` por el flujo real |

No se tocó `capabase_core/src/auth/intentos.ts` (§4 lo pedía «solo si»).

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run test/totp.test.ts test/operadores.test.ts` (desde `capabase_core/`) → 2 archivos, 27 casos en verde (vuelta 2).
- C1 → capabase_core/test/totp.test.ts › «C1 · vectores del RFC 6238»
- C2 → capabase_core/test/totp.test.ts › «C2 · ventana ±1 y código ya usado»
- C3 → capabase_core/test/totp.test.ts › «C3 · secreto cifrado con AES-256-GCM y HKDF»
- C4 → capabase_core/test/operadores.test.ts › «C4 · al arrancar se envía el enlace de alta»
- C5 → › «C5 · el enlace de alta se manda una sola vez»
- C6 → › «C6 · sin correo el enlace sale una vez en el log»
- C7 → › «C7 · un envío fallido del arranque no rompe y se repite al próximo»
- C8 → › «C8 · datos para inscribir el TOTP»
- C9 → › «C9 · alta del operador»
- C10 → › «C10 · código o contraseña errados no gastan el enlace»
- C11 → › «C11 · un enlace de alta vencido responde 410»
- C12 → › «C12 · primer paso: correo y contraseña»
- C13 → › «C13 · segundo paso con TOTP y cookie estricta»
- C14 → › «C14 · el challenge es de un solo uso y vence a los 5 minutos»
- C15 → › «C15 · código de respaldo de un solo uso»
- C16 → › «C16 · la sesión del operador dura 8 horas»
- C17 → › «C17 · operadores y usuarios no se cruzan»
- C18 → › «C18 · límite de intentos propio del operador»
- C19 → › «C19 · solo desde las IP permitidas»
- C20 → › «C20 · un operador invita a otro»
- C21 → › «C21 · invitar de nuevo anula el enlace anterior»
- C22 → › «C22 · lista de operadores sin datos sensibles» (las 5 claves de `publico` no cambian: `versionAlta` no sale)
- C23 → › «C23 · desactivar a otro operador»
- C24 → › «C24 · rutas del operador exigen su sesión»
- C25 → › «C25 · las rutas del operador están en RUTAS con su marca»
- C26 → `grep -rlE "collection(<[^>]*>)?\([\"']operadores[\"']" capabase_core/src` → exactamente `capabase_core/src/plataforma/operadores.ts` (sin cambio en vuelta 2)
- C27 → `grep -rl "Crea tu contraseña y configura tu app de autenticación" capabase_core/src` → exactamente `capabase_core/src/avisos/textos.ts`; el grep de «Crear mi acceso» entre comillas → exactamente `capabase_core/src/avisos/correo.ts` (sin cambio en vuelta 2)
- C28 → `pnpm --filter @capabase/core test` (26 archivos, 353 casos, código 0) y `pnpm --filter capausuario_nicho_juridico test` (2 archivos, 3 casos, código 0) en la vuelta 2; la vuelta 2 no toca ningún test
- C29 → › «C29 · si el correo de la invitación falla, 502 y el enlace se anula»
- C30 → › «C30 · con consola la invitación devuelve el enlace en la respuesta»

Además (vuelta 2): `pnpm typecheck` sin errores en los 3 proyectos; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/18/01-spec.md` → «SIN PLANTILLAS · la rama no toca copias de valores de producción», salida 0.

## Pendientes del aprobador (vuelta 2)
- [rev-seguridad] `operadores.ts:204` · una cookie emitida antes de desactivar vuelve a valer tras una nueva alta del mismo correo → **atendido**:
  - `RegistroOperador.versionAlta: number`; `completarAlta` la fija en 1 en el `insert` y la sube en 1 en el `update` del registro desactivado (se conserva el `id`: no quedan dos registros con el mismo correo para `primerPaso` ni para la lista).
  - `segundoPaso` firma la sesión con `{ uid, oid, exp, alta: versionAlta }`; `sesion()` exige `p.alta === versionAlta` del registro, además de existir y estar `activo`; si no, 401 M5.
  - Se usa un entero y no `altaEn = nowIso()`: las pruebas congelan `Date`, y dos altas en el mismo instante darían la misma marca.
  - Sin cambios en `publico` (5 claves, C22) ni en `entrarComoOperador`.
  - Caso temporal de vitest (`capabase_core/test/tmp-realta-operador.test.ts`, borrado después: no está en el diff). Op y Otro se dan de alta y entran (cookie de Otro guardada) → Op `DELETE plataforma/operators/<id de Otro>` → 200 → Op `POST plataforma/operators { email: "otro@example.com" }` → 201 → Otro completa el alta con el token del correo → `GET plataforma/operators`:
    - con el fix: `[tmp] cookie vieja → 401 Tu sesión terminó. Vuelve a entrar. · cookie nueva → 200 · registros de otro: 1, mismo id` · `Tests 1 passed (1)`
    - con la comprobación de `sesion()` quitada a propósito (y repuesta con Edit enseguida): `AssertionError: expected 200 to be 401` · `Tests 1 failed (1)`, es decir, el caso mide el agujero.
  - `pnpm --filter @capabase/core test` → `Test Files 26 passed (26)` · `Tests 353 passed (353)`, código 0 (C9, C16, C22, C23 y C24 en verde).

## Desvíos
- **Vuelta 2 · campo `versionAlta` en `operadores`:** S5 lista los campos del diseño §3 (`id, email, nombre, passwordHash, totpSecretoCifrado, totpUltimoPaso, codigosRespaldo[], activo, creado`); se suma `versionAlta` porque lo pidió el aprobador para atar la sesión al alta vigente. No es dato sensible ni sale en la lista. Un registro sin el campo (no hay ninguno: la colección nace en este bloque) se lee como versión 0.
- (Vuelta 1, siguen) Secreto TOTP del alta derivado por HMAC del token (S5); un solo uso del `challenge` por huella del segundo factor (S3); sesión de operador solo por cookie; volver a invitar a un desactivado reusa su registro (S6); cuerpos de respuesta que la spec deja libres (S14); comentario de `TextoAviso` en `textos.ts`.

## Notas fuera de alcance (FA-128)
- `CAPABASE_OPERADOR_EMAIL` y `CAPABASE_OPERADOR_IPS` no están en `capabase_core/README.md` (§8 de la spec; candidato a INT-1 con las de los bloques 4 y 5).
- La IP sale del primer valor de `x-forwarded-for` (descartado por el aprobador como preexistente; va a «Pendientes» del PR: confirmar en Railway si reemplaza o agrega la cabecera).
- Las bajas de rev-codigo (literales M_SESION/M_CREDENCIALES repetidos, limpieza del packId, costo desigual de `verifyPassword` en `primerPaso`) quedan como deuda: el aprobador no las puso en pendientes.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
