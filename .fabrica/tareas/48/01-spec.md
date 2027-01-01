# Spec · tarea 48 · [lección a código] Juntar en un solo lugar el cálculo del día en Santiago

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo pruebas) · **Tipo:** refactor · **Scope:** fabrica-saas-documental · **Issue:** #48

## 1. Objetivo
El núcleo ya calcula el día de America/Santiago en un solo lugar (`capabase_core/src/util/chile.ts`, tarea #63), pero
nada impide que vuelva a aparecer una copia. Esta tarea agrega la guardia que pide la lección: una prueba del núcleo,
que corre en el paso `test` del gate, falla si otro archivo de `capabase_core/src` define `diaEnSantiago` o arma su
propio formateador de zona horaria. Sirve a quien mantiene el núcleo (todos los SaaS).

## 2. Contexto (fuentes)
- **Pedido** (`issue.md:18`, cuerpo literal): la ayuda `diaEnSantiago` quedó copiada en varios módulos del núcleo «en vez
  de vivir en capabase_core/src/util/». `issue.md:22` («Qué check»): «mover la ayuda a capabase_core/src/util/ y un
  chequeo del gate que falle si aparece otra definición de diaEnSantiago fuera de ese archivo».
- **Evidencia de la lección** (`issue.md:20`): la captura del revisor de código de #22, bloque 5, vuelta 2 (cuatro
  definiciones en `avisos/contrasena.ts`, `cobro/morosidad.ts`, `cobro/mercadopago.ts` y `bienvenida/secuencia.ts`).
- **Premisa medida (FA-48, 1-ene-2027): la mitad «mover» ya está hecha.** La tarea #63 (RF-28, bloque 1; su auditoría
  ciega dio «VEREDICTO: PASA») quitó las seis copias y dejó `santiagoDay`, `santiagoDateTime` y `santiagoMonth` en
  `capabase_core/src/util/chile.ts:305-338`, con el comentario «El único formateador de America/Santiago del núcleo»
  (`chile.ts:305-306`). El invariante que #63 fijó está en su `01-spec-RF-28.md` §3 SÍ (líneas 57-61): «ningún archivo de
  `capabase_core/src` fuera de `util/chile.ts` crea un `Intl.DateTimeFormat` ni nombra `timeZone`». Medido hoy con Grep:
  - `Intl\.DateTimeFormat|timeZone` en `capabase_core/src`: solo `util/chile.ts` (líneas 307 y 313).
  - `(function|const|let|var)\s+diaEnSantiago\b|diaEnSantiago\s*[:=]` en `capabase_core/`: 0 coincidencias.
  - `America/Santiago` en `capabase_core/src` fuera de `chile.ts`: solo en comentarios (p. ej. `cobro/morosidad.ts:25`,
    `tareas/tareas.ts:14`): la guardia no puede contarlos (RO-119).
- **La otra mitad, la guardia, no existe:** el C3 de #63 se midió una sola vez con `grep` (su `01-spec-RF-28.md` C3,
  «Verifica: los dos `grep` de arriba»); ninguna prueba de `capabase_core/test/` lo repite (Grep de
  `DateTimeFormat|timeZone|diaEnSantiago` en `capabase_core/test`: solo `dia-santiago.test.ts`, que mide el resultado de
  `santiagoDay` y `santiagoDateTime`, no dónde se definen).
- **El gate corre las pruebas del núcleo:** `factory.config.json` `gate.completo` incluye `test`; `package.json:9`
  (`"test": "pnpm -r test"`) y `capabase_core/package.json:16` (`"test": "vitest run"`, que toma `capabase_core/test/*.test.ts`).
  Una prueba nueva ahí es un «chequeo del gate» sin tocar `.github/**` ni `scripts/fabrica/**`.
- **RO-119** (`docs/brain/reglas/tests.md:19`): una prueba que lee el código fuente salta los comentarios antes de buscar
  y no se pasa subiendo un número. **RO-99** (`tests.md:5`): una lista que la prueba repite sale de una sola constante.
- **Molde de guardia sobre la fuente:** `capabase_core/test/integracion-cobro.test.ts:712-744` («C10 · un solo lugar para
  cada pieza compartida»: recorre `../src` con `readdirSync`/`statSync` y lee cada `.ts`).
- Skill `reglas-proyecto` §Estructura: «Un texto, plazo o constante que el núcleo ya define se importa… nunca se reescribe».
- Sin RF ni RN de la Spec (lección del bibliotecario): no se leyó ningún tramo de `docs/_md/`. Sin adjuntos.

## 3. Alcance
**SÍ**
- Una prueba nueva del núcleo, `capabase_core/test/dia-santiago-unico.test.ts`, con un buscador propio del archivo que
  recibe un mapa `ruta relativa a capabase_core/src → texto` y devuelve, ordenadas, las rutas distintas de `util/chile.ts`
  que traen, fuera de comentarios, alguna de estas señales:
  - una definición llamada `diaEnSantiago` (`function diaEnSantiago`, o `const`/`let`/`var diaEnSantiago`);
  - `Intl.DateTimeFormat`;
  - `timeZone`.
- El buscador quita los comentarios `// …` y `/* … */` antes de buscar (RO-119); las tres señales salen de una sola
  constante del archivo (RO-99).
- La prueba corre el buscador sobre todos los `.ts` de `capabase_core/src` (recorrido recursivo, como el molde) y exige
  cero rutas; como gemelo de presencia, el mismo buscador ve `Intl.DateTimeFormat` y `timeZone` en el código de
  `util/chile.ts`.
- Casos con textos inventados que prueban que el buscador encuentra una copia (por nombre y por formateador) y que no
  cuenta lo que está en un comentario ni lo que está en `util/chile.ts`.

**NO**
- Tocar `capabase_core/src/**` (el traslado ya lo hizo #63: §2). Ni renombrar `santiagoDay` a `diaEnSantiago`, ni crear
  un alias con ese nombre.
- Cambiar `capabase_core/test/dia-santiago.test.ts` ni `capabase_core/test/integracion-cobro.test.ts` (pruebas de #63 y #22).
- Un paso nuevo del gate en `.github/workflows/gate.yml`, en `factory.config.json` (`gate`) o un `*.check.mjs` en
  `scripts/fabrica/`: rutas altas que ningún agente escribe (referencia §Candado por agente); la prueba del núcleo ya corre
  en el paso `test`.
- Los formateadores de America/Santiago fuera del núcleo: `capa_estructura_sass/src/lib/formato.ts:4-122` (paquete de
  pantallas) y los prototipos de `capa_estructura_sass/v0/**`. La lección habla de «módulos del núcleo» (`issue.md:18`);
  queda en §7 y §8.
- Los cálculos en UTC que no son «día de Santiago» (`engine/data.ts`, `engine/capabase.ts`): #63 los dejó fuera
  (su `01-spec-RF-28.md` §3 NO, líneas 100-102) y siguen fuera.
- Cambiar `docs/brain/INDICE.md`, una RO o cualquier `CLAUDE.md`.
- Dependencias nuevas (p. ej. un parser de TypeScript: RO-119 dice que el guardia trabaja sobre el texto).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/dia-santiago-unico.test.ts` | crear | Buscador de copias del día de Santiago y pruebas de C1..C4 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 48`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** «Buscador» = la función del archivo de §4 descrita en §3 SÍ. `COPIA_FN` = el texto inventado
`function diaEnSantiago(t: Date): string { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(t); }`.

- **C1** · Dado el `capabase_core/src` de la rama (hoy: formateador solo en `util/chile.ts`, ninguna `diaEnSantiago`) ·
  Cuando la prueba lee todos los `.ts` de `capabase_core/src` y les pasa el buscador · Entonces el buscador devuelve `[]`;
  y, sobre el texto real de `util/chile.ts` sin comentarios, las señales `Intl.DateTimeFormat` y `timeZone` aparecen al
  menos una vez cada una (gemelo de presencia: el recorrido leyó `util/chile.ts`)
  · **Verifica:** `capabase_core/test/dia-santiago-unico.test.ts` › «C1 · el día de Santiago vive solo en util/chile.ts»
- **C2** · Dado el mapa `{ "util/chile.ts": <texto real de util/chile.ts>, "cobro/copia.ts": COPIA_FN, "avisos/alias.ts":
  "const diaEnSantiago = (t: Date) => santiagoDay(t);" }` · Cuando se le pasa al buscador · Entonces devuelve exactamente
  `["avisos/alias.ts", "cobro/copia.ts"]` (la definición por nombre se encuentra aunque no arme un formateador)
  · **Verifica:** `capabase_core/test/dia-santiago-unico.test.ts` › «C2 · encuentra otra definición de diaEnSantiago»
- **C3** · Dado el mapa `{ "tareas/hora.ts": "const f = new Intl.DateTimeFormat(\"es-CL\", { hour: \"2-digit\" });",
  "plataforma/dia.ts": "export const hoy = (d: Date) => d.toLocaleDateString(\"es-CL\", { timeZone: \"America/Santiago\" });",
  "cobro/limpio.ts": "import { santiagoDay } from \"../util/chile\";\nexport const dia = (d: Date) => santiagoDay(d);" }` ·
  Cuando se le pasa al buscador · Entonces devuelve exactamente `["plataforma/dia.ts", "tareas/hora.ts"]` (un formateador
  con otro nombre también es copia; usar `santiagoDay` no lo es)
  · **Verifica:** `capabase_core/test/dia-santiago-unico.test.ts` › «C3 · encuentra un formateador de zona horaria con otro nombre»
- **C4** · Dado el mapa `{ "cobro/comentado.ts": "// " + COPIA_FN + "\nexport const x = 1;", "avisos/bloque.ts":
  "/* " + COPIA_FN + " */\nexport const y = 2;", "util/chile.ts": "export " + COPIA_FN }` · Cuando se le pasa al buscador ·
  Entonces devuelve `[]` (lo comentado no cuenta, RO-119; la definición dentro de `util/chile.ts` está permitida,
  `issue.md:22`)
  · **Verifica:** `capabase_core/test/dia-santiago-unico.test.ts` › «C4 · no cuenta comentarios ni util/chile.ts»
- **C5** · Dado el archivo de §4 creado · Cuando se corre el comando que usa el paso `test` del gate para el núcleo,
  limitado a ese archivo: `pnpm --filter @capabase/core test -- dia-santiago-unico` · Entonces termina con código 0 y su
  resumen lista `test/dia-santiago-unico.test.ts` con los casos C1..C4 pasados y 0 fallidos
  · **Verifica:** el comando de arriba (antes, `test -d node_modules || pnpm install --frozen-lockfile`, FA-138)

No aplican a esta tarea: camino de error con mensaje canónico y Regla D (no hay pantalla, ruta ni mutación: la tarea solo
agrega una prueba).

## 6. Riesgos y supuestos
- **Datos:** ninguna escritura a la base, al almacenamiento ni a un orquestador: la prueba solo lee archivos del repo con
  `readFileSync`, sin red.
- **Seguridad:** ninguna; los textos de prueba son inventados (sin datos reales ni secretos).
- **Nivel esperado: bajo.** Un solo archivo nuevo en `capabase_core/test/` (tests, fuera de las rutas de
  `riesgo.reglas_proyecto`, que son de `capabase_core/src/**` y de los nichos). Subiría a **alto** si el cambio tocara
  `.github/**`, `scripts/fabrica/**`, `factory.config.json` o `package.json`, o un módulo de `capabase_core/src/` de la
  lista alta (`engine`, `cobro`, `avisos`, `tareas`, `plataforma`…); a **medio**, si borrara un archivo.
- **Sin rojo en la rama actual:** el buscador es parte del archivo de prueba, así que la prueba entera la escribe el
  probador-rojo; como el traslado ya está hecho (#63), ningún caso queda en rojo. Lo que muestra que la guardia muerde son
  C2 y C3 (copias inventadas que el buscador tiene que reportar). El probador lo anota así en su informe; el constructor no
  tiene código de la app que escribir, salvo que C1 revele una copia nueva en la rama (entonces la reemplaza por
  `santiagoDay`/`santiagoDateTime` y lo avisa como fuera de alcance, FA-128).
- **Falso positivo a futuro:** un archivo del núcleo que necesite otra zona horaria hará fallar la guardia; es el efecto
  buscado (la función va a `util/chile.ts`, skill `reglas-proyecto` §Estructura).
- **S1** · El pedido se cumple con una prueba del núcleo y no con un paso nuevo del workflow: el gate corre `test`
  (`factory.config.json` `gate.completo`; `package.json:9`) y el pedido dice «un chequeo del gate» sin nombrar el workflow
  (`issue.md:22`). Resuelve la duda 3 de la recepción.
- **S2** · «Otra definición de diaEnSantiago» se lee como el cálculo del día de Santiago con cualquier nombre (señales
  `Intl.DateTimeFormat` y `timeZone`) además del nombre literal, porque la función hoy se llama `santiagoDay` y una guarda
  solo del nombre no vería una copia renombrada: las copias que quitó #63 también se llamaban `enSantiago`, `fmtDia` y
  `claveCandado` (su `01-spec-RF-28.md` §4, líneas 112-115). Fuente del invariante: la misma spec, §3 SÍ.
- **S3** · La ubicación es `util/chile.ts` (pura, sin dependencias: `chile.ts:4`) y no `util/misc.ts` (usa `node:crypto`,
  `docs/brain/INDICE.md:29`, fila SDK del navegador). Resuelve la duda 2 de la recepción: la ayuda ya está donde el pedido
  la quería (`capabase_core/src/util/`).

## 7. Preguntas abiertas
- P1 · ¿Se quiere la misma guardia para los formateadores de America/Santiago del paquete de pantallas
  (`capa_estructura_sass/src/lib/formato.ts`, que arma su propia clave de día en la línea 78)? · **Bloquea:** no ·
  **Se resuelve con:** un pedido aparte de `smorales-ia`; esta lección habla solo del núcleo (`issue.md:18`).

## 8. Fuera de la Spec
- Todo el pedido: es una lección del bibliotecario (`duplicado/dia-en-santiago`), no una RF o RN de la Spec.
- Unificar los formateadores de fecha de `capa_estructura_sass/src/lib/formato.ts` con `util/chile.ts` (fuera del núcleo;
  ver P1).
