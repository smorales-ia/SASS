# Construcción · tarea 166 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/test/ayudantes/colecciones.ts | A | Ayudante de pruebas de la spec §4, con sus nombres y firmas exactos: `sinComentarios`, `coleccionesPorEmpresa`, `NOMBRES_POR_VARIABLE`, `EXCLUIDAS`, `vigiladas`, `aperturasFueraDeDatos` y `fuentesDelNucleo` (además exporta el tipo `Fuente`). No tiene ninguna lista de nombres de colecciones escrita a mano: la única fila de `NOMBRES_POR_VARIABLE` toma sus nombres de `COLECCIONES_DE_TRABAJO`, importada de `src/engine/retencion.ts`. 329 líneas, bajo el límite de 400 de `frenos.limite_lineas_riesgo`. |

No se tocó `capabase_core/src/`, ningún nicho ni los tests del candado (`aislamiento.test.ts` y `colecciones.test.ts`, que el probador-rojo ya dejó importando del ayudante).

Cómo funciona:
- `sinComentarios`: recorre el texto carácter por carácter y reconoce comillas, plantillas con `${…}` anidadas y expresiones regulares literales (una `/` después de un operador o de `return`, `typeof`, etc.). Cambia cada comentario por espacios y deja los saltos de línea, así que el largo y la numeración de líneas no cambian (RO-119).
- `coleccionesPorEmpresa`: busca cada `paraEmpresa(` que vaya seguido de `.collection`. Para emparejar paréntesis y `<…>` genéricos anidados (`<Record<string, unknown>>`) cuenta la profundidad y salta los textos. Resuelve el nombre en el orden de la spec §3: (1) texto literal; (2) `const` en el mismo archivo, que tapa a los de otros archivos y, si tiene dos valores, queda sin resolver; (3) `export const` en un solo otro archivo (si hay dos o más, sin resolver); (4) fila de `NOMBRES_POR_VARIABLE`; (5) sin resolver, como `"<ruta>:<línea> · <argumento>"`.
- `aperturasFueraDeDatos`: es la función que estaba en `aislamiento.test.ts` de `origin/dev`, con la misma lógica. Cambian dos cosas: recibe el conjunto vigilado como argumento y trabaja sobre `sinComentarios(texto)`.
- `vigiladas`: una exclusión con razón escrita saca su colección del conjunto. Una fila sin razón (vacía tras `trim()`) no excluye nada y queda en `sinRazon`. `EXCLUIDAS` queda vacía, como dice la spec en S2.

Medición sobre el código de hoy (una prueba de apoyo corrida en la carpeta temporal, fuera del repo):
- `nombres` trae exactamente las 13 colecciones de la spec §2.
- `sinResolver` queda `[]`.
- Los 30 puntos de apertura del grep `paraEmpresa` de `src/` (sin contar `datos/` ni `store/`) aparecen en `donde`.
- En todos los `.ts` de `src/`, `sinComentarios` no cambia el largo ni el número de líneas, y no altera ninguna línea de código que no tenga comentario.

## Criterios → test que lo cubre
Todos en verde en local con `pnpm exec vitest run test/aislamiento.test.ts test/ayudantes/colecciones.test.ts`, corrido desde `capabase_core/` (2 archivos, 34 casos pasan).
- C1 → test/ayudantes/colecciones.test.ts › «C1 · descubre literales, constantes y exportadas sin lista a mano»
- C2 → test/ayudantes/colecciones.test.ts › «C2 · una colección nueva queda vigilada sola». La parte del grep la corre el auditor: `grep -rn "POR_EMPRESA" capabase_core/test` no imprime nada (sale con código 1).
- C3 → test/ayudantes/colecciones.test.ts › «C3 · una apertura sin nombre legible falla con ruta, línea y argumento»
- C4 → test/ayudantes/colecciones.test.ts › «C4 · el código de hoy: las trece colecciones y ninguna sin resolver»
- C5 → test/aislamiento.test.ts › «C10 · ninguna colección por empresa se abre fuera de datos»
- C6 → test/ayudantes/colecciones.test.ts › «C6 · los comentarios no cuentan y la línea es la real»
- C7 → test/ayudantes/colecciones.test.ts › «C7 · una exclusión se declara con su razón»
- C8 → los dos archivos completos. Los casos con `FileStore` y con `PostgresStore` (PGlite) pasan, y C9 conserva sus 10 casos con los resultados de antes. La parte del diff de `aislamiento.test.ts` la escribió el probador-rojo y la lee el auditor.

Otras verificaciones:
- `pnpm typecheck` en la raíz: los 4 proyectos terminan con «Done».
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/166/01-spec.md` sale con 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- La spec §3 NO y §7 P1 ya lo dicen: `fotoDeA` no siembra datos en `suscripciones`, `cobros`, `avisos`, `operaciones_borradas` ni `vistos_carpeta`. La parte (a) de RF-03 sigue sin datos en esas colecciones, y eso va en un pedido aparte.
- Ya lo anota el redactor para el bibliotecario: `docs/brain/INDICE.md` fila 29 y `docs/brain/pruebas/bateria-ciega.json` BC-27 siguen nombrando `POR_EMPRESA`.
- Queda el hueco conocido de la spec §6: una colección que se abre por un alias (`const c = store.paraEmpresa(o); c.collection("x")`) no entra al conjunto descubierto. Ya existía antes de esta tarea.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
