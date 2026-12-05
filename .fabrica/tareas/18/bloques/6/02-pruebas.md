# Pruebas en rojo · tarea 18 · bloque 6/8 · RF-14 operadores y acceso

Comando: `pnpm exec vitest run test/totp.test.ts test/operadores.test.ts` (desde `capabase_core/`; antes `test -d node_modules`: ya estaba).
Resumen: 2 archivos fallidos, 24 casos de `operadores.test.ts` fallidos de 24, 0 pasados; `totp.test.ts` no carga (el módulo lo crea la spec).
`pnpm typecheck`: único error de mis archivos, `test/totp.test.ts(8,92) TS2307 '../src/plataforma/totp'` (módulo que crea el constructor). `operadores.test.ts` sin errores de tipos.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | capabase_core/test/totp.test.ts | C1 · vectores del RFC 6238 | Cannot find module '../src/plataforma/totp' |
| C2 | capabase_core/test/totp.test.ts | C2 · ventana ±1 y código ya usado | ídem |
| C3 | capabase_core/test/totp.test.ts | C3 · secreto cifrado con AES-256-GCM y HKDF | ídem |
| C4 | capabase_core/test/operadores.test.ts | C4 · al arrancar se envía el enlace de alta | expected "vi.fn()" to be called 1 times, but got 0 times |
| C5 | idem | C5 · el enlace de alta se manda una sola vez | expected 401 to be 200 (GET plataforma/auth/setup, ruta inexistente) |
| C6 | idem | C6 · sin correo el enlace sale una vez en el log | expected [] to have a length of 1 but got +0 |
| C7 | idem | C7 · un envío fallido del arranque no rompe y se repite al próximo | expected enviar a ser llamado 1 vez, 0 |
| C8 | idem | C8 · datos para inscribir el TOTP | expected 401 to be 200 |
| C9 | idem | C9 · alta del operador | expected 401 to be 200 |
| C10 | idem | C10 · código o contraseña errados no gastan el enlace | expected 401 to be 200 |
| C11 | idem | C11 · un enlace de alta vencido responde 410 | expected 401 to be 410 |
| C12 | idem | C12 · primer paso: correo y contraseña | expected 401 to be 200 (alta) |
| C13 | idem | C13 · segundo paso con TOTP y cookie estricta | expected 401 to be 200 (alta) |
| C14 | idem | C14 · el challenge es de un solo uso y vence a los 5 minutos | expected 401 to be 200 (alta) |
| C15 | idem | C15 · código de respaldo de un solo uso | expected 401 to be 200 (alta) |
| C16 | idem | C16 · la sesión del operador dura 8 horas | expected 401 to be 200 (alta) |
| C17 | idem | C17 · operadores y usuarios no se cruzan | expected 401 to be 200 (alta) |
| C18 | idem | C18 · límite de intentos propio del operador | expected 401 to be 200 (alta) |
| C19 | idem | C19 · solo desde las IP permitidas | expected 401 to be 200 (alta) |
| C20 | idem | C20 · un operador invita a otro | expected 401 to be 200 (alta) |
| C21 | idem | C21 · invitar de nuevo anula el enlace anterior | expected 401 to be 200 (alta) |
| C22 | idem | C22 · lista de operadores sin datos sensibles | expected 401 to be 200 (alta) |
| C23 | idem | C23 · desactivar a otro operador | expected 401 to be 200 (alta) |
| C24 | idem | C24 · rutas del operador exigen su sesión | expected 401 to be 200 (alta) |
| C25 | idem | C25 · las rutas del operador están en RUTAS con su marca | GET plataforma/auth/setup/:token: expected [] to have a length of 1 but got +0 |
| C29 | idem | C29 · si el correo de la invitación falla, 502 y el enlace se anula | expected 401 to be 200 (alta) |
| C30 | idem | C30 · con consola la invitación devuelve el enlace en la respuesta | expected 401 to be 200 (alta) |

Nota: casi todos los casos con Op caen en el alta porque `plataforma/auth/setup/:token` aún no existe (el resto de la ruta cae en 401 genérico); es la razón correcta: falta el comportamiento.

## Cn sin test de vitest
- C26 (colección `operadores` abierta solo en `plataforma/operadores.ts`), C27 (textos fijos solo en `avisos/textos.ts` y `avisos/correo.ts`) y C28 (suites completas y diff de tests existentes vacío): la spec los manda medir con sus comandos grep/pnpm/git, no con vitest.

## Notas para el constructor
- `capabase_core/test/ayudantes/operador.ts` (`entrarComoOperador`) no es un `.test.ts`: no puedo escribirlo; lo crea el constructor según §4. Mis pruebas no lo usan (traen su flujo propio de alta, login y totp, con un TOTP local de `node:crypto`).
- Forma supuesta de respuestas que la spec deja libres (S14): `GET plataforma/operators` acepta un arreglo o `{ items }`; `POST setup` responde `{ backupCodes }`; `POST auth/login` `{ challenge }`; `GET setup` `{ email, secret, otpauth }`; `totp(secreto: Buffer, segundos)`, `verifyTotp(secreto, codigo, segundos, ultimoPaso?)` devuelve el paso o `null`, `encryptSecret(Buffer, llave)`/`decryptSecret(cifrado, llave)`.
- El alta de las pruebas se hace a las 11:58 y el primer ingreso a las 12:00 (otro paso TOTP), por si el alta registra `totpUltimoPaso`.

## Candado (archivos de test que creé; el constructor no los edita)
- capabase_core/test/totp.test.ts
- capabase_core/test/operadores.test.ts
