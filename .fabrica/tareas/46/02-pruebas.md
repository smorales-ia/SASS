# Pruebas · tarea 46 · vuelta 0

Tarea de tipo test: el código ya cumple (spec §2 y §6), así que **C1–C4 pasan desde el inicio**. No hay rojo que
mostrar ni cambio en `capabase_core/src/` que construir.

## Cn → test

Todos en `capabase_core/test/topes-cuerpo.test.ts`, `describe` «#46 · cada ruta que recibe un archivo o un aviso tiene su tope».

| Cn | Nombre del caso | Falla con |
|---|---|---|
| C1 | `C1 · con content-length sobre el tope matrices, intake y cierre responden 413 sin leer el cuerpo` | no falla hoy (el handler ya acota) |
| C2 | `C2 · sin content-length matrices, intake y cierre cortan el cuerpo al pasar el tope y responden 413` | no falla hoy |
| C3 | `C3 · el handler no lee el cuerpo de una petición sin tope` | no falla hoy; el mismo caso comprueba que el buscador da 1 hallazgo con `const f = await req.formData();` y 0 con el comentario |
| C4 | `C4 · cada sitio que lee un archivo o un aviso tiene su ruta en la prueba de tope` | no falla hoy (7 sitios de archivo, 2 de aviso, 8 rutas) |

Cambios al archivo: segunda plantilla `con-intake` en el pack de prueba, `rutasNuevas` en `mundo()` (aparte de `rutas`, para
que los casos de #63 recorran las mismas cinco) y el `describe` nuevo con sus ayudantes de lectura de `handler.ts`.
Los casos de #63 no cambian.

`typescript` 7 no expone API de JavaScript, así que C3 quita los comentarios con una expresión regular que respeta cadenas y
expresiones regulares, sin dependencias nuevas.

## Comandos

- `pnpm --filter @capabase/core exec vitest run test/topes-cuerpo.test.ts -t "#46"` → 4 pasan, 0 fallan (6 saltados).
- `pnpm exec vitest run test/topes-cuerpo.test.ts` (en `capabase_core/`) → 10 pasan, 0 fallan.
- `pnpm typecheck` → `capabase_core` sin errores (incluye `test/`). Falla en `capausuario_nicho_juridico` por
  `TS2307: Cannot find module '@sentry/nextjs'`: el paquete está en su `package.json` y no está instalado en este
  `node_modules`. No es de los archivos de esta tarea.

## No verificado

No se comprobó en ejecución que C1, C2 y C4 se pongan rojos al quitar un tope: la copia de `capabase_core/src` a una carpeta
temporal para alterarla la bloqueó el candado de `probador-rojo` y no se rodeó.

## Cn sin test

Ninguno. CE1–CE4 los mide `node scripts/fabrica/alcance.mjs verificar 46`.

## Candado

- `capabase_core/test/topes-cuerpo.test.ts`
