# Construcción · tarea 46 · vuelta 1
Estado: LISTA

Tarea de tipo test (spec §1, §6 «Pruebas en verde desde el inicio»): el único archivo de §4,
`capabase_core/test/topes-cuerpo.test.ts`, está en el candado de `02-pruebas.md` y ya trae el `describe` «#46 · …» con
C1..C4, escrito por el probador-rojo. El alcance NO prohíbe tocar `capabase_core/src/`. No hay código que construir:
esta vuelta verifica que todo pase contra el código actual y lo deja escrito.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | Nada fuera de la carpeta de la tarea. El test de §4 está en el candado (no se edita) y el handler ya acota (premisa medida en spec §2), así que no hay que cambiar `src/`. |
| `.fabrica/tareas/46/03-construccion.md` | A | este informe |
| `.fabrica/tareas/46/aprendizajes/03-constructor-vuelta1.json` | A | captura |

## Criterios → test que lo cubre
Todos en `capabase_core/test/topes-cuerpo.test.ts` › «#46 · cada ruta que recibe un archivo o un aviso tiene su tope».
Comando: `pnpm --filter @capabase/core exec vitest run test/topes-cuerpo.test.ts -t "#46"` → **4 pasan, 6 saltados, 0 fallan**.
Archivo entero (`pnpm exec vitest run test/topes-cuerpo.test.ts` en `capabase_core/`): **10 pasan, 0 fallan** (los C1–C7 de #63 siguen en verde).
- C1 → «C1 · con content-length sobre el tope matrices, intake y cierre responden 413 sin leer el cuerpo» (verde)
- C2 → «C2 · sin content-length matrices, intake y cierre cortan el cuerpo al pasar el tope y responden 413» (verde)
- C3 → «C3 · el handler no lee el cuerpo de una petición sin tope» (verde)
- C4 → «C4 · cada sitio que lee un archivo o un aviso tiene su ruta en la prueba de tope» (verde)

Otras verificaciones:
- `pnpm typecheck` → los cuatro paquetes sin errores. Antes falló en `capausuario_nicho_juridico` (`TS2307` por
  `@sentry/nextjs`): `node_modules` existía pero estaba atrasado frente al lockfile. Lo arregló
  `pnpm install --frozen-lockfile` (sin cambios en `package.json` ni en el lockfile; `git status` limpio fuera de la carpeta).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/46/01-spec.md` → «SIN PLANTILLAS», salida 0.
- `node scripts/fabrica/alcance.mjs ver 46` → carril `sin-ui`, único archivo de código `capabase_core/test/topes-cuerpo.test.ts`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno está mal. Una observación (baja) sobre C4: el conteo de sitios (`7`) y el número de filas probadas (`8`) son dos
  literales independientes. Si alguien agrega una ruta de archivo, C4 falla con el mensaje pedido (bien), pero puede
  ponerlo en verde subiendo `7` a `8` sin sumar la ruta a `rutasNuevas`. Para atarlos se podría afirmar
  `expect(probadas).toHaveLength(archivos + 1)` (el `+ 1` por PUT y POST `templates/:id/docx`, que comparten
  `subirPlantilla`). La spec C4 se cumple tal como está escrita, así que no lo propongo como pendiente.

## No verificado
- Igual que el probador-rojo: no se comprobó en ejecución que C1, C2 y C4 se pongan rojos al quitar un tope de
  `handler.ts`; habría que alterar `capabase_core/src/`, que la spec deja fuera del alcance. El caso C3 sí comprueba que su
  buscador no es vacío (1 hallazgo con `const f = await req.formData();`, 0 con el comentario).
