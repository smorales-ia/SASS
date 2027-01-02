# Spec · tarea 166 · La prueba de aislamiento entre empresas debe encontrar sola cada colección nueva

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`) · **Tipo:** test · **Scope:** fabrica-saas-documental · **Issue:** #166

## 1. Objetivo
La guardia de RF-03 (b) del núcleo deja de depender de la lista `POR_EMPRESA`, que hoy se escribe a mano en
`capabase_core/test/aislamiento.test.ts`: el conjunto de colecciones por empresa sale del propio código, leyendo cada
`paraEmpresa(...).collection(<nombre>)` de `capabase_core/src/`. Es para quien mantiene el núcleo: una colección por
empresa nueva queda vigilada sin que nadie se acuerde de sumarla, y las que hoy faltan (`operaciones_borradas`,
`vistos_carpeta`) quedan cubiertas.

## 2. Contexto (fuentes)
- Spec §1.2 · RF-03 (b): «Ninguna colección por empresa se abre con `store.collection` fuera de
  `capabase_core/src/datos/` (lista blanca explícita)»; ambas partes corren con `FileStore` y `PostgresStore` (PGlite).
- Spec §1.2 · RF-01: las colecciones con `orgId` se usan solo a través de `store.paraEmpresa(orgId)`. Por eso la vía
  `paraEmpresa(...).collection(...)` es la que define qué colección es «por empresa».
- Spec §1.1 · RN-01 (un dato de una empresa nunca se entrega, modifica ni borra desde otra).
- ADR-034 («matriz de aislamiento en las pruebas»).
- RO-99 (`docs/brain/reglas/tests.md`): una prueba no fija a mano lo que una tarea futura puede ampliar; una lista que
  se repite sale de una sola constante.
- RO-119 (`docs/brain/reglas/tests.md`): una prueba que lee el código fuente salta los comentarios antes de buscar y
  trabaja sobre el texto (TypeScript 7 no expone `createSourceFile`).
- Issue #166 · §Criterios C1–C5 (`issue.md:34-39`) y §Alcance (`issue.md:43-45`). Correspondencia: C1 del issue → C1,
  C2 y C4 de esta spec · C2 → C2 y C3 · C3 → C4 y C5 · C4 → C7 · C5 → C8. RO-119 → C6.
- Sin ⚠ en el mapa para RF-01, RF-03, RN-01 ni §1.2.

Medición de la premisa (FA-48, 2-ene-2027): `POR_EMPRESA` (`aislamiento.test.ts:42`) tiene 11 nombres y solo la usa
`aperturasFueraDeDatos` (`aislamiento.test.ts:55`). Los `paraEmpresa(...).collection(...)` de `capabase_core/src/` abren
13 colecciones: las 11 de la lista más `operaciones_borradas` (`plataforma/limites.ts:43`) y `vistos_carpeta` (constante
`VISTOS`, `tareas/carpeta-vigilada.ts:44` y `:130`). Cinco aperturas no usan un texto literal: `AVISOS`
(`avisos/avisos.ts:84` → `"avisos"`), `COLECCION` (`seguimiento/enlaces.ts:39` → `"enlaces_seguimiento"`), `VISTOS`
(la de carpeta-vigilada), `COLECCION_EQUIVALENCIAS` (exportada en `engine/equivalencias.ts:17` → `"equivalencias"`,
usada en `engine/capabase.ts:639`) y la variable `coleccion` de `engine/capabase.ts:2036`, que recorre
`COLECCIONES_DE_TRABAJO` (`engine/retencion.ts:14`). Ninguna apertura con `store.collection` fuera de `datos/` usa
`operaciones_borradas` ni `vistos_carpeta` (grep de `.collection(` en `capabase_core/src` sin `datos/`): la guardia
ampliada queda en verde con el código de hoy.

## 3. Alcance
**SÍ**
- Un ayudante de pruebas nuevo, `capabase_core/test/ayudantes/colecciones.ts`, que descubre las colecciones por
  empresa leyendo el texto de los `.ts` de `capabase_core/src/` (sin lista de nombres escrita a mano).
- El nombre de la colección se resuelve así, en este orden: (1) texto literal (comillas simples, dobles o plantilla sin
  `${`); (2) identificador declarado en el mismo archivo como `const <ID> = "<texto>"` (con o sin `export`);
  (3) identificador declarado como `export const <ID> = "<texto>"` en un solo otro archivo de `capabase_core/src/`;
  (4) una fila de la tabla declarada `NOMBRES_POR_VARIABLE` (misma ruta y mismo argumento), cuyos nombres salen de
  importar la constante del código, nunca escritos a mano; (5) si nada resuelve, la apertura queda «sin resolver».
- Una apertura sin resolver hace fallar la prueba con la ruta, la línea y el argumento tal como está escrito.
- `aperturasFueraDeDatos` pasa al ayudante y recibe el conjunto vigilado como argumento; la prueba C10 de
  `aislamiento.test.ts` lo usa con el conjunto descubierto en vez de `POR_EMPRESA`, que desaparece.
- Antes de buscar, el texto de cada archivo pierde sus comentarios (`//…` y `/* … */`) fuera de textos literales,
  conservando los saltos de línea para que la línea informada sea la real (RO-119).
- Exclusión a propósito: la tabla `EXCLUIDAS` del ayudante (`{ nombre, razon }`) saca una colección del conjunto
  vigilado solo si trae razón escrita; una fila sin razón no excluye y hace fallar la prueba. La lista blanca de carpeta
  `capabase_core/src/datos/` sigue por carpeta, como la fija RF-03 (b).
- La tabla `NOMBRES_POR_VARIABLE` trae hoy una fila: ruta `capabase_core/src/engine/capabase.ts`, argumento
  `coleccion`, nombres de `COLECCIONES_DE_TRABAJO`, con su razón escrita.

**NO**
- Cambiar código de `capabase_core/src/` ni de los nichos (`issue.md:44`). Si el descubrimiento halla una apertura que
  no está aislada, la prueba queda en rojo y el constructor lo anota en su informe y en el PR como hallazgo; no lo
  arregla aquí (`issue.md:44-45`).
- Sembrar datos de A en colecciones que la matriz aún no siembra (`suscripciones`, `cobros`, `avisos`,
  `operaciones_borradas`, `vistos_carpeta`) ni ampliar `fotoDeA` o `marcadoresDeA`: es RF-03 (a) y el issue no lo pide
  (ver §7 P1).
- Cambiar la parte (a) de la matriz, `cargarRutas`, `rutasSinCaso`, `publicasFueraDeLista` ni los módulos
  `capabase_core/test/aislamiento/casos-*.ts`.
- Cambiar la lista blanca por carpeta (`capabase_core/src/datos/`) a una lista por archivo.
- Editar `docs/brain/INDICE.md` (fila 29 nombra `POR_EMPRESA`) o `docs/brain/pruebas/bateria-ciega.json` (BC-27): son
  riesgo alto y quedan como captura para el bibliotecario (§6).
- Dependencias nuevas (un parser de TypeScript, etc.): el ayudante trabaja sobre el texto (RO-119).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/ayudantes/colecciones.ts` | crear | `sinComentarios`, `coleccionesPorEmpresa`, `NOMBRES_POR_VARIABLE`, `EXCLUIDAS`, `vigiladas`, `aperturasFueraDeDatos` (traída desde la prueba) y `fuentesDelNucleo` (lee los `.ts` de `capabase_core/src/`) |
| `capabase_core/test/ayudantes/colecciones.test.ts` | crear | pruebas de C1..C7 |
| `capabase_core/test/aislamiento.test.ts` | modificar | quitar `POR_EMPRESA` y la función `aperturasFueraDeDatos` local; C9 y C10 importan del ayudante (C5, C8) |

Forma del ayudante (para que probador y constructor usen los mismos nombres):
- `sinComentarios(texto: string): string`
- `coleccionesPorEmpresa(archivos: Array<{ ruta: string; texto: string }>): { nombres: string[]; donde: Record<string, string[]>; sinResolver: string[] }` — `nombres` ordenados y sin repetir; `donde[nombre]` = lista de `"<ruta>:<línea>"` (la línea de `.collection`); cada `sinResolver` = `"<ruta>:<línea> · <argumento>"`.
- `NOMBRES_POR_VARIABLE: ReadonlyArray<{ ruta: string; argumento: string; nombres: readonly string[]; razon: string }>`
- `EXCLUIDAS: ReadonlyArray<{ nombre: string; razon: string }>`
- `vigiladas(nombres: readonly string[], excluidas: ReadonlyArray<{ nombre: string; razon: string }>): { vigiladas: string[]; sinRazon: string[] }`
- `aperturasFueraDeDatos(archivos: Array<{ ruta: string; texto: string }>, porEmpresa: readonly string[]): string[]` — misma salida de hoy (`"<ruta>:<línea>"`), aplicando `sinComentarios`.
- `fuentesDelNucleo(): Promise<Array<{ ruta: string; texto: string }>>` — rutas con la forma `capabase_core/src/<...>.ts`.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 166`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/166/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado un arreglo de archivos inventados: `capabase_core/src/a/uno.ts` con el texto
  `this.store.paraEmpresa(o).collection<Job>("col_literal")`; `capabase_core/src/a/dos.ts` con el texto
  `'const NOMBRE = "col_constante";\nstore\n  .paraEmpresa(o)\n  .collection(NOMBRE)'` (4 líneas);
  `capabase_core/src/a/tres.ts` con `export const COL_COMPARTIDA = "col_exportada";`; `capabase_core/src/a/cuatro.ts`
  con `store.paraEmpresa(o).collection(COL_COMPARTIDA)`; y `capabase_core/src/a/cinco.ts` con
  `store.paraEmpresa(o).collection<Record<string, unknown>>("col_generico")` · Cuando se llama
  `coleccionesPorEmpresa(archivos)` · Entonces `nombres` es `["col_constante", "col_exportada", "col_generico",
  "col_literal"]`, `donde["col_constante"]` es `["capabase_core/src/a/dos.ts:4"]` y `sinResolver` es `[]`
  · **Verifica:** `capabase_core/test/ayudantes/colecciones.test.ts` › «C1 · descubre literales, constantes y exportadas sin lista a mano»
- **C2** · Dado `capabase_core/src/x/nueva.ts` con `store.paraEmpresa(o).collection("col_nueva")` y
  `capabase_core/src/plataforma/otra.ts` con `this.store.collection("col_nueva")`, y ninguna edición a una lista de
  nombres · Cuando se llama `aperturasFueraDeDatos(archivos, coleccionesPorEmpresa(archivos).nombres)` · Entonces
  devuelve `["capabase_core/src/plataforma/otra.ts:1"]`; y, con el cambio aplicado, el comando
  `grep -rn "POR_EMPRESA" capabase_core/test` no imprime nada · **Verifica:**
  `capabase_core/test/ayudantes/colecciones.test.ts` › «C2 · una colección nueva queda vigilada sola» (el grep lo
  corre el auditor)
- **C3** · Dado `capabase_core/src/x/y.ts` con `store.paraEmpresa(o).collection(nombreNuevo)` (identificador sin
  `const` con texto literal en ningún archivo y sin fila en `NOMBRES_POR_VARIABLE`) · Cuando se llama
  `coleccionesPorEmpresa(archivos)` · Entonces `sinResolver` es `["capabase_core/src/x/y.ts:1 · nombreNuevo"]` y
  `nombres` es `[]`; y si el mismo identificador está declarado como `export const nombreNuevo = "a"` en un archivo y
  `export const nombreNuevo = "b"` en otro, también queda en `sinResolver` · **Verifica:**
  `capabase_core/test/ayudantes/colecciones.test.ts` › «C3 · una apertura sin nombre legible falla con ruta, línea y argumento»
- **C4** · Dado el código actual de `capabase_core/src/` (`fuentesDelNucleo()`) · Cuando se llama
  `coleccionesPorEmpresa` · Entonces `sinResolver` es `[]` y `nombres` contiene (`expect.arrayContaining`, no igualdad:
  RO-99) `jobs`, `catalog_items`, `org_audit`, `suscripciones`, `cobros`, `avisos`, `matrices`, `correos_entrada`,
  `enlaces_seguimiento`, `conexiones_carpeta`, `equivalencias`, `operaciones_borradas` y `vistos_carpeta`;
  `donde["operaciones_borradas"]` contiene `"capabase_core/src/plataforma/limites.ts:43"` y `donde["vistos_carpeta"]`
  contiene `"capabase_core/src/tareas/carpeta-vigilada.ts:130"`; y la fila de `NOMBRES_POR_VARIABLE` con ruta
  `capabase_core/src/engine/capabase.ts` y argumento `coleccion` tiene `nombres` igual a
  `COLECCIONES_DE_TRABAJO.map((c) => c.coleccion)` (importado de `capabase_core/src/engine/retencion.ts`)
  · **Verifica:** `capabase_core/test/ayudantes/colecciones.test.ts` › «C4 · el código de hoy: las trece colecciones y ninguna sin resolver»
- **C5** · Dado el conjunto `vigiladas(coleccionesPorEmpresa(fuentes).nombres, EXCLUIDAS).vigiladas` del código
  actual (`fuentes = await fuentesDelNucleo()`) · Cuando corre la prueba C10 de `aislamiento.test.ts` · Entonces
  `aperturasFueraDeDatos(fuentes, conjunto)` es `[]` y el conjunto incluye `operaciones_borradas` y `vistos_carpeta`
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C10 · ninguna colección por empresa se abre fuera de datos»
- **C6** · Dado el texto `'// store.paraEmpresa(o).collection("fantasma")\n/* store.paraEmpresa(o).collection("otra") */\nconst u = "https://ejemplo.cl"; store.paraEmpresa(o).collection("real")'`
  en `capabase_core/src/x/c.ts`, y el texto `'/*\n\n*/\nthis.store.collection("real")'` en
  `capabase_core/src/engine/d.ts` · Cuando se llaman `coleccionesPorEmpresa(archivos)` y
  `aperturasFueraDeDatos(archivos, ["real"])` · Entonces `nombres` es `["real"]`, `donde["real"]` es
  `["capabase_core/src/x/c.ts:3"]` y `aperturasFueraDeDatos` devuelve `["capabase_core/src/engine/d.ts:4"]`; y
  `sinComentarios("a // b\nc").split("\n").length` es 2 · **Verifica:**
  `capabase_core/test/ayudantes/colecciones.test.ts` › «C6 · los comentarios no cuentan y la línea es la real»
- **C7** · Dado `vigiladas(["a", "b", "c"], [{ nombre: "b", razon: "cruza empresas por diseño en el respaldo" }, { nombre: "c", razon: "  " }])`
  · Cuando se evalúa · Entonces devuelve `{ vigiladas: ["a", "c"], sinRazon: ["c"] }` (una fila sin razón no excluye);
  y con las tablas reales, `vigiladas(nombres, EXCLUIDAS).sinRazon` es `[]` y cada fila de `NOMBRES_POR_VARIABLE` tiene
  `razon` con texto no vacío tras `trim()` · **Verifica:**
  `capabase_core/test/ayudantes/colecciones.test.ts` › «C7 · una exclusión se declara con su razón»
- **C8** · Dado el cambio aplicado · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/ayudantes/colecciones.test.ts` · Entonces
  todos los casos pasan, con `FileStore` y con `PostgresStore` (PGlite); la prueba «C9 · la lista blanca detecta
  store.collection fuera de datos» conserva sus 10 casos con los mismos resultados esperados de hoy (solo cambia la
  llamada, que ahora pasa un conjunto que contiene `jobs` y `cobros`); y el comando
  `git diff origin/dev...HEAD -- capabase_core/test/aislamiento.test.ts ':(exclude).fabrica'` no muestra líneas
  cambiadas fuera de los imports, `POR_EMPRESA`, la función `aperturasFueraDeDatos` y las pruebas C9 y C10
  · **Verifica:** el comando vitest (salida sin fallas) y la salida de ese diff, leída por el auditor

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras a la base ni al orquestador; el ayudante solo lee archivos de
  `capabase_core/src/`.
- **Riesgo de seguridad:** la guardia puede quedar más débil si el descubrimiento se salta aperturas. Lo cubren C3
  (falla si no puede leer el nombre) y C6 (comentarios). Queda un hueco conocido que ya existe hoy y esta tarea no
  cambia: una colección abierta por un alias (`const c = store.paraEmpresa(o); c.collection("x")`) no entra al
  conjunto descubierto (caso de `aislamiento.test.ts:665`, dentro de C9).
- **Nivel esperado:** bajo. Solo `capabase_core/test/**` (pruebas y un ayudante de pruebas). Lo subiría a alto tocar
  `docs/brain/INDICE.md`, `docs/brain/pruebas/**` o `capabase_core/src/engine/**`, `src/auth/**`, `src/api/**`
  (skill `reglas-proyecto` §revisor-riesgo); a medio, pasar de `frenos.limite_lineas_riesgo` líneas en el ayudante
  (`colecciones.ts` no es `*.test.*` y cuenta como código).
- **S1** · Una colección es «por empresa» si se abre con `paraEmpresa(...).collection(...)` en `capabase_core/src/`
  (RF-01, `datos/para-empresa.ts:1-7`). Decisión técnica de esta spec.
- **S2** · La exclusión por carpeta `capabase_core/src/datos/` se mantiene: la fija RF-03 (b) («lista blanca
  explícita»). `EXCLUIDAS` es para colecciones y hoy puede quedar vacía: nada en el código pide excluir una.
- **S3** · Reparto de las etapas 2 y 3: el probador-rojo escribe `colecciones.test.ts` y modifica `aislamiento.test.ts`
  (C9 y C10 importan del ayudante); el constructor escribe solo `colecciones.ts`. Así el candado del constructor
  (tests de `02-pruebas.md`) no le impide nada.
- **S4** · «Cubrir» en el issue (`issue.md:35-37`) se lee como «entrar al conjunto que vigila RF-03 (b)», que es lo que
  hacía `POR_EMPRESA` (`aislamiento.test.ts:55`). El mensaje que pide el C2 del issue (nombra la colección y el
  archivo) se cumple en C3 (argumento, ruta y línea) y en C2 (ruta y línea de la apertura prohibida).
- **Después del merge:** `docs/brain/INDICE.md` fila 29 («cada colección nueva se suma a `POR_EMPRESA`… hoy se escribe a
  mano») y `docs/brain/pruebas/bateria-ciega.json` BC-27 (clave `POR_EMPRESA`) quedan desactualizados; van como
  `dato_brain_falso` en la captura del redactor para el bibliotecario.

## 7. Preguntas abiertas
- P1 · ¿La matriz (a) debe además sembrar datos de A en cada colección descubierta (RF-03 (a): «con datos en cada
  colección») y fallar si una no está sembrada? · **Bloquea:** no · **Se resuelve con:** el issue pide solo la lista de
  la guardia (`issue.md:18-26`, `:43`); hoy `fotoDeA` no siembra `suscripciones`, `cobros`, `avisos`,
  `operaciones_borradas` ni `vistos_carpeta` (`aislamiento.test.ts:444-464`). Si smorales-ia lo quiere, es un pedido
  aparte.

## 8. Fuera de la Spec
- Nada: lo que pide el issue (encontrar solas las colecciones, fallar con ruta y nombre, cubrir las dos que faltan,
  exclusiones con razón y el resto igual) cae en RF-03 (b), RO-99 y RO-119.
