# Construcción · tarea 63 · bloque 4/6 (RF-22) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/api/handler.ts | M | `exigirLargo` responde 413 (antes 400) con `textoTope`. El lector por trozos con tope que dejó el bloque 2 en `textoNotificacion` se saca a `bytesConTope(req, tope, error)` y se reutiliza (FA-125, spec §3 NO): la notificación sigue igual. Nuevos `cuerpoDeArchivo` (corte por `content-length` + lectura por trozos con tope `maxFileBytes + MARGEN_MULTIPART`, ambos 413), `formularioDe` (arma el `FormData` de esos bytes con el `content-type` de la petición) y `formularioConTope`. Las cinco rutas de archivo (`PUT`/`POST templates/:id/docx`, `POST jobs/:id/files`, `POST jobs/:id/compare`, `PUT plataforma/payments/:id/invoice`) leen su formulario por ahí; `POST jobs/:id/files` gana el tope (un archivo por petición, Respuesta RF-22 · P1). La factura ya no se traga el 413: el `.catch(() => null)` queda solo sobre el armado del formulario, no sobre el tope. La sesión sigue antes que el tope: no se tocó el orden del enrutador |

`capabase_core/test/topes-cuerpo.test.ts` y `capabase_core/test/consola-catalogo.test.ts` (§4) los dejó el probador-rojo; no los toqué (candado).

## Criterios → test que lo cubre
Verde en local: `cd capabase_core && pnpm exec vitest run test/topes-cuerpo.test.ts test/consola-catalogo.test.ts` → 2 archivos, 20 pruebas pasadas.
- RF-22 · C1 → `capabase_core/test/topes-cuerpo.test.ts` › «C1 · con content-length sobre el tope las cinco rutas responden 413 sin leer el cuerpo»
- RF-22 · C2 → `capabase_core/test/consola-catalogo.test.ts` › «una factura con content-length sobre el tope se corta sin leer el cuerpo»
- RF-22 · C3 → `capabase_core/test/topes-cuerpo.test.ts` › «C3 · sin content-length las cinco rutas cortan el cuerpo al pasar el tope y responden 413»
- RF-22 · C4 → `capabase_core/test/topes-cuerpo.test.ts` › «C4 · un cuerpo dentro del tope sin content-length llega entero a la factura»
- RF-22 · C5 → `capabase_core/test/topes-cuerpo.test.ts` › «C5 · sin sesión responde 401 antes del tope y sin leer el cuerpo»
- RF-22 · C6 → `capabase_core/test/topes-cuerpo.test.ts` › «C6 · varios archivos que juntos pasan el tope de uno responden 413»
- RF-22 · C7 → `capabase_core/test/topes-cuerpo.test.ts` › «C7 · un archivo dentro del tope sin content-length se agrega al trabajo»
- RF-22 · C8 → `pnpm --filter @capabase/core test` (63 archivos, 792 pruebas, salida 0) · `pnpm --filter @capabase/core typecheck` (salida 0) · `pnpm --filter capausuario_nicho_juridico test` (7 archivos, 16 pruebas, salida 0). Además `pnpm typecheck` de la raíz en verde.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Se refactorizó `textoNotificacion` (bloque 2) para compartir el lector con tope en vez de duplicarlo, como pide la spec §3 NO («si el bloque 2 dejó un ayudante para cortar un cuerpo, se reutiliza»); su comportamiento no cambia (la suite del núcleo, con `cobro-notificacion-tope.test.ts`, sigue en verde).
- Con `content-length` dentro del tope también se lee por trozos con contador (no solo sin la cabecera, S4): un único camino, que además cubre una cabecera falsa. La memoria queda acotada al tope (los bytes del cuerpo más el `FormData` que se arma de ellos).

## Notas (FA-128, fuera de alcance, no aplicadas)
- En la factura, un error de lectura del flujo que no es el tope (cliente que corta la conexión a mitad) antes caía en `.catch(() => null)` y respondía el 400 de «falta el archivo»; ahora sale 500 «Algo no salió bien…». No hay prueba ni pantalla que dependa de eso; si se quiere el 400 de antes, `bytesConTope` puede traducir el error del lector a un `HttpError`.
- El comentario «el tope se mira con el tamaño, antes de leer el archivo» de la factura sigue siendo cierto para `exigirTamanoFactura`, pero el cuerpo ya está acotado antes; no lo cambié.
- RO-110 (`docs/brain/reglas/capa-servidor.md`) cita `exigirLargo` y dice que `POST jobs/:id/files` no tiene tope: queda vieja; la actualiza el bibliotecario (spec §3 NO).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
