# Construcción · tarea 64 · bloque 1/7 «archivos y cabeceras» (RF-45, RF-46) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/util/file-type.ts | A | RF-45: `detectFileType(name, data)` → `{ mime, inline }` según la tabla S2 (firma en los bytes para pdf, png, jpg/jpeg, webp; `txt` → `text/plain; charset=utf-8` en línea; docx, xlsx, xls, csv, md, json → `mimeFromName`, descarga; lo demás → `application/octet-stream`, descarga). Exporta `FILE_CSP` y `FILE_SECURITY_HEADERS` (`nosniff` + «La CSP de RF-45») y `isInlineMime` (la misma regla de «en línea» para las salidas generadas, S3). Reutiliza `mimeFromName` de `util/misc.ts` sin tocarlo |
| capabase_core/src/api/handler.ts | M | RF-45: `conArchivo(cuerpo, { mime, fileName, inline }, extra)` es el único armado de una respuesta con archivo (la única línea con `"Content-Disposition"`, C12); las 5 rutas pasan por él y conservan sus cabeceras propias (`Cache-Control`, `X-Template-Custom`); `files/:archivo` decide tipo y «en línea» con `detectFileType` sobre los bytes guardados (también lo ya subido, S1); `outputs/:salida` solo deja en línea lo que `isInlineMime` acepta (hoy el PDF); `POST jobs/:id/files` ya no pasa `f.type`. `contentDisposition` no cambió |
| capabase_core/src/engine/capabase.ts | M | RF-45: `addFiles` e `importFromFolder` guardan `detectFileType(name, data).mime`; la lectura con IA usa `detectFileType(f.name, data).mime` con los bytes leídos. `addFiles` deja de aceptar `mime` en su parámetro (nadie lo pasa ya) |
| capabase_core/src/util/security-headers.ts | A | RF-46: `securityHeaders({ production })` pura: CSP (`default-src 'self'`, `script-src 'self' 'unsafe-inline'` + `'unsafe-eval'` solo fuera de producción, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self' data:`, `connect-src 'self'`, `base-uri 'self'`, `frame-ancestors 'self'`; sin `form-action` ni `navigate-to`), `nosniff`, `Referrer-Policy`, `Permissions-Policy` y HSTS `max-age=31536000` solo en producción |
| capabase_core/src/index.ts | M | RF-46: exporta `securityHeaders` y el tipo `SecurityHeader` |
| capausuario_nicho_juridico/next.config.ts | M | RF-46: `headers()` con fuente `/:path*` y `securityHeaders({ production: process.env.NODE_ENV === "production" })`; los demás campos iguales |
| capausuario_nicho_generico/next.config.ts | M | RF-46: lo mismo que el jurídico (los dos archivos siguen idénticos) |

## Criterios → test que lo cubre
### RF-45
- C1 → `capabase_core/test/archivos-servidos.test.ts` › «C1 · el tipo sale del nombre y los bytes» (verde)
- C2 → idem › «C2 · un .txt subido como text/html sale como texto plano» (verde)
- C3 → idem › «C3 · el registro guarda el tipo decidido, no el declarado» (verde)
- C4 → idem › «C4 · lo ya guardado también se sirve por extensión y contenido» (verde)
- C5 → idem › «C5 · un PDF real se ve en línea y se descarga con download=1» (verde)
- C6 → idem › «C6 · un PDF cuyo contenido no es PDF se descarga» (verde)
- C7 → idem › «C7 · lo que no es de los cinco tipos se descarga aunque no pida download» (verde)
- C8 → idem › «C8 · las salidas: solo el PDF en línea, todas con nosniff y CSP» (verde)
- C9 → idem › «C9 · exportación y plantilla llevan nosniff y CSP» (verde)
- C10 → idem › «C10 · archivo inexistente responde 404 sin cambiar el mensaje» (verde)
- C11 → `capabase_core/test/historial-cobros.test.ts` › «C11 · RF-45 · la factura lleva nosniff y CSP» (verde)
- C12 → `rg -n '"Content-Disposition"' capabase_core/src` imprime 1 línea: `capabase_core/src/api/handler.ts:169` (`conArchivo`)
- C13 → `rg -n '\b(f|file)\.mime\b' capabase_core/src` y `rg -n 'f\.type' capabase_core/src/api/handler.ts`: los dos sin salida

### RF-46
- C1 a C4 → `capabase_core/test/cabeceras-seguridad.test.ts` › «C1 · cabeceras en producción», «C2 · sin HSTS fuera de producción», «C3 · CSP sin orígenes ajenos», «C4 · visor y paso a pago no quedan bloqueados» (verdes)
- C5 y C6 → `capausuario_nicho_juridico/cabeceras.test.ts` › «C5 · jurídico en producción: cabeceras en toda ruta», «C6 · jurídico fuera de producción: sin HSTS» (verdes)
- C7 → `capausuario_nicho_generico/cabeceras.test.ts` › «C7 · genérico: mismas cabeceras que el jurídico» (verde)
- C8 → `pnpm --filter capausuario_nicho_juridico build` y `pnpm --filter capausuario_nicho_generico build`, los dos con código 0 (el `next.config.ts` carga `@capabase/core` fuera de vitest). El `pnpm build` completo de la raíz es del gate
- C9 → los tres comandos de la spec terminan en verde (10, 10 y 25 casos) y las seis búsquedas `grep -c -F` imprimen `1` cada una

### Comandos corridos
- `(cd capabase_core && pnpm exec vitest run test/archivos-servidos.test.ts test/historial-cobros.test.ts test/cabeceras-seguridad.test.ts)` → 24 pasados de 24
- `(cd capausuario_nicho_juridico && pnpm exec vitest run cabeceras.test.ts)` → 2 de 2 · `(cd capausuario_nicho_generico && pnpm exec vitest run cabeceras.test.ts)` → 1 de 1
- `(cd capabase_core && pnpm exec vitest run)` → 67 archivos, 825 casos pasados (incluye `aislamiento`, `privacidad`, `solo-lectura`, `integracion-cobro` de S5)
- `vitest run` completo del jurídico (18) y del genérico (13): verdes
- `pnpm typecheck` → verde en los 4 paquetes · `pnpm lint` → verde
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → código 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- `addFiles` ya no admite `mime` en su parámetro: así ningún llamador puede volver a guardar un tipo declarado. Ningún llamador del repo lo pasaba aparte del handler (Grep `addFiles(`).
- `conArchivo` recibe `Uint8Array<ArrayBuffer> | string`: con `Uint8Array` a secas, `tsc` rechaza el cuerpo de `Response` (TS2345); los llamadores ya pasaban `new Uint8Array(...)`.
- La función de «en línea» para las salidas (`isInlineMime`) vive en `file-type.ts`, junto a `detectFileType`, para que la lista de los cinco tipos exista en un solo archivo.

## Notas para lo que sigue (fuera de alcance, FA-128)
- INT-1 · C17: `/:path*` de RF-46 también cubre `/api/jobs/:id/files/:archivo`. El handler pone su propia CSP y `nosniff`; cuál de las dos llega al navegador (o si llegan las dos) lo mide INT-1. Ninguna de las dos trae `sandbox`, `object-src 'none'` ni `default-src 'none'`.
- RF-48 (bloque 6): la CSP ya trae una directiva `connect-src 'self'` explícita, así el parámetro `conexiones` solo agrega orígenes a esa directiva.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
