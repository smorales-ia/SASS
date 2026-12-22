# Construcción · tarea 64 · bloque 1/7 «archivos y cabeceras» (RF-45, RF-46) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | **Vuelta 2** (pendiente del aprobador): en `readAll`, `const tipo = detectFileType(f.name, data)` una sola vez; si `tipo.mime === "application/octet-stream"` (bytes que no calzan con la extensión, p. ej. un PNG guardado como `.jpg`) el archivo no va a `vision` y queda `readStatus = "ilegible"` con el literal de `readers/index.ts:54`; si no, `vision.push` con `tipo.mime`. **Vuelta 1:** `addFiles` e `importFromFolder` guardan `detectFileType(name, data).mime`; `addFiles` deja de aceptar `mime` |
| capabase_core/src/util/file-type.ts | A | Vuelta 1 (sin cambios en la 2): `detectFileType(name, data)` → `{ mime, inline }` según la tabla S2; `FILE_CSP`, `FILE_SECURITY_HEADERS`, `isInlineMime` |
| capabase_core/src/api/handler.ts | M | Vuelta 1 (sin cambios en la 2): `conArchivo` es el único armado de una respuesta con archivo; `files/:archivo` usa `detectFileType` con los bytes; `outputs/:salida` aplica `isInlineMime`; `POST jobs/:id/files` ya no pasa `f.type` |
| capabase_core/src/util/security-headers.ts | A | Vuelta 1 (sin cambios en la 2): `securityHeaders({ production })` pura |
| capabase_core/src/index.ts | M | Vuelta 1 (sin cambios en la 2): exporta `securityHeaders` y `SecurityHeader` |
| capausuario_nicho_juridico/next.config.ts | M | Vuelta 1 (sin cambios en la 2): `headers()` con `/:path*` y `securityHeaders` |
| capausuario_nicho_generico/next.config.ts | M | Vuelta 1 (sin cambios en la 2): igual al jurídico |

## Criterios → test que lo cubre
### RF-45
- C1 a C10 → `capabase_core/test/archivos-servidos.test.ts` (casos «C1 · …» a «C10 · …», verdes)
- C11 → `capabase_core/test/historial-cobros.test.ts` › «C11 · RF-45 · la factura lleva nosniff y CSP» (verde)
- C12 → `rg -n '"Content-Disposition"' capabase_core/src` → 1 línea: `capabase_core/src/api/handler.ts:169` (`conArchivo`)
- C13 → `rg -n '\b(f|file)\.mime\b' capabase_core/src` y `rg -n 'f\.type' capabase_core/src/api/handler.ts`: los dos sin salida (medido en la vuelta 2, después del cambio)

### RF-46
- C1 a C4 → `capabase_core/test/cabeceras-seguridad.test.ts` (verdes)
- C5 y C6 → `capausuario_nicho_juridico/cabeceras.test.ts` (verdes en la vuelta 1; la vuelta 2 no toca el nicho)
- C7 → `capausuario_nicho_generico/cabeceras.test.ts` (verde en la vuelta 1; idem)
- C8 → build de los dos nichos (paso `build` del gate de la vuelta 1, verde; la vuelta 2 no toca `next.config.ts`)
- C9 → los tres `vitest run` de la spec y las seis búsquedas `grep -c -F` (vuelta 1); la suite del núcleo sigue verde

### Comandos corridos en la vuelta 2
- `rg -n 'application/octet-stream' capabase_core/src/engine/capabase.ts` → líneas 1034 (comentario) y 1035 (`if (tipo.mime === "application/octet-stream")`), dentro de `readAll` y antes de `vision.push`
- `(cd capabase_core && pnpm exec vitest run)` → 67 archivos, 825 de 825 pasados
- `pnpm typecheck` → código 0 en los 4 paquetes
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → código 0 («SIN PLANTILLAS»)
- Prueba de humo fuera del repo (en el scratchpad de la sesión, no commiteada): `Capabase` con un gateway doble `configured: true`, `addFiles` con `falsa.jpg` (bytes PNG) y `real.jpg` (firma JPG), y `readAll` → `vision` trae solo `["real.jpg", "image/jpeg"]`; `falsa.jpg` queda `ilegible` con el literal; `real.jpg` queda `leido`. 1 de 1 pasado

## Pendientes del aprobador (vuelta 2)
- [rev-codigo] `capabase.ts:1030-1033` · tipo `application/octet-stream` enviado a la lectura con IA → atendido como lo pide el pendiente: `detectFileType` se calcula una vez en `readAll`; con `application/octet-stream` no hay `vision.push` y el archivo queda `ilegible` con «No pudimos leer este archivo. Puede estar dañado o protegido con contraseña.» (el literal de `readers/index.ts:54`, sin tocar ese archivo: está fuera de §4); si no, `vision.push` con `tipo.mime`. Las dos búsquedas de C13 siguen sin salida y la suite del núcleo está verde. Como `nf` ya está en `files` (mismo objeto), el estado `ilegible` llega al registro del trabajo sin otro cambio.

## Desvíos
- El literal queda escrito dos veces (en `readers/index.ts:54` y en `capabase.ts`). El revisor de código sugería sacarlo a una constante exportada de `readers`, pero el pendiente del aprobador pide no tocar `readers/index.ts` (fuera de §4, CE1). Se puede unificar en una tarea aparte.
- Sin test en el repo para el caso nuevo: `archivos-servidos.test.ts` está bajo candado y un archivo de test nuevo saldría de §4 (CE1). La prueba de humo de arriba lo midió fuera del repo. Si el aprobador quiere el caso en el repo, lo agrega `probador-rojo` en `archivos-servidos.test.ts` o se suma un archivo a §4.
- Los tres hallazgos `baja` del revisor de código (lista de `isInlineMime`, `extension` vs. `extensionOf`, comentario de `inline`) y el `baja` de seguridad (orden de `extra` en `conArchivo`) no se tocaron: no son pendientes del aprobador y son mejoras opcionales.

## Notas para lo que sigue (fuera de alcance, FA-128)
- INT-1 · C17: `/:path*` de RF-46 también cubre `/api/jobs/:id/files/:archivo`; cuál CSP llega al navegador lo mide INT-1.
- RF-48 (bloque 6): la CSP ya trae `connect-src 'self'` explícita; `conexiones` solo agrega orígenes a esa directiva.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
