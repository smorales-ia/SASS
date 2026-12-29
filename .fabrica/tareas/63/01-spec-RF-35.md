# Spec · tarea 63 · RF-35 · El nicho nuevo nunca copia `.env*` (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (script de la raíz `scripts/nuevo-nicho.mjs`, sin pantalla) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Versión:** reescrita con las «Respuestas» del issue (`issue.md:36-54`; la que toca a esta RF es `issue.md:53`, RF-35 · P1).

## 1. Objetivo
`scripts/nuevo-nicho.mjs` crea un SaaS de nicho copiando `capausuario_nicho_generico`. Con este cambio deja de copiar
todos los archivos `.env*` del genérico, `.env.example` incluido, estén en la raíz o en una subcarpeta. Su prueba lo
demuestra con unos `.env*` de mentira que crea y después borra. El cambio sirve a quien crea un nicho: los secretos locales del
genérico ya no aparecen en una carpeta nueva que después se sube al repo.

## 2. Contexto (fuentes)
- **RF-35** (Spec §1.9, Montaje en los nichos): «`scripts/nuevo-nicho.mjs` crea nichos con todo montado». Sin ⚠ en el mapa
  (`docs/brain/spec-mapa.md:136` según `00-recepcion.md`). La Spec no habla de `.env*`: la regla sale del pedido y de las
  skills de proyecto (§8).
- **Pedido** (`issue.md:30`, cuerpo literal): «`scripts/nuevo-nicho.mjs` nunca copia `.env*`; su prueba lo comprueba con
  un `.env` de mentira». `issue.md:34`: sin dependencias nuevas; solo backend y scripts.
- **Respuesta** (`issue.md:53`, §Respuestas RF-35 · P1): «se acepta S1: tampoco se copia `.env.example`». Manda sobre la
  spec anterior: lo que era un supuesto pasa a C1.
- **Skill `stack-app` §Doppler** («Nada de archivos `.env*` en el repo; uno local nunca se sube») y **skill
  `reglas-proyecto`** §Qué mira cada agente (revisor-seguridad: «nada de `.data/`, `.env*` … en el PR»). `.gitignore:6-8`
  ignora solo `.env`, `.env.local` y `.env.*.local`. Cualquier otro `.env*` (`.env.example`, `.env.produccion`) sí entraría a git.
- **Origen del hallazgo:** `revisor-seguridad-04` de #27 (`.fabrica/tareas/27/aprendizajes/05-revisor-seguridad-bloque1-vuelta2.json`,
  firma `secretos/copia-nicho-sin-excluir-env`), resumido como #49 en el issue.
- **Spec anterior del mismo RF** (ya construida y cerrada): `.fabrica/tareas/27/01-spec-RF-35.md` (C17 de
  `scripts/nuevo-nicho.test.mjs`, «el nicho nuevo nace con todo montado»). Esta spec no la cambia y C17 sigue en verde.
- **Código medido (FA-48, de nuevo el 22-dic-2026):**
  - `scripts/nuevo-nicho.mjs:33-34`: `const skip = new Set(["node_modules", ".next", ".data", "next-env.d.ts",
    "tsconfig.tsbuildinfo"])` y `cpSync(src, dest, { recursive: true, filter: (p) => !skip.has(path.basename(p)) })`. Hoy se
    copia tal cual cualquier `.env*` del genérico, en cualquier nivel. La cabecera
    (`:7`) dice «sin node_modules, .next ni .data». `grep -n "\.env" scripts/nuevo-nicho.mjs` da hoy 0 líneas.
  - `scripts/nuevo-nicho.test.mjs` (runner de Node, `node --test`) tiene un solo caso, C17, con la carpeta de prueba
    `capausuario_nicho_pruebamontaje`, que borra en `before` y `after`. No crea ningún `.env*`.
  - Hoy no hay ningún `.env*` en `capausuario_nicho_generico/` (Glob `capausuario_nicho_generico/**/.env*`: 0 archivos).
    En el PC de un desarrollador sí puede haberlo, y por eso la prueba crea los suyos.
  - **El gate no corre esta prueba:** `pnpm test` es `pnpm -r test` (`package.json:9`, solo paquetes del workspace) y
    `test:hooks` solo corre `.claude/hooks` y `scripts/fabrica` (`package.json:11`). Lo midió el revisor-riesgo de #27
    (`.fabrica/tareas/27/aprendizajes/07-revisor-riesgo.json`).
  - La guardia de comandos (`.claude/hooks/guardia-comandos.mjs:434,449`) abre el script que corre un comando y lo
    bloquea si una línea tiene `readFileSync`, `readFile`, `createReadStream`, `openSync`, `loadEnvFile` u `open` seguido, a menos de 80
    caracteres, de un texto que termina en `.env` o en `.env.<algo>` (salvo `.env.example`). Ver §6.
- **Specs hermanas de la tanda:** con `Grep "→ #63"` en `.fabrica/tareas/63/01-spec-*.md`, lo único que otra spec deja a esta
  es «`scripts/nuevo-nicho.mjs`» (`01-spec-RF-28.md:90`, `01-spec-RF-24.md:82`), y eso es el SÍ de esta spec. `01-spec-RF-14.md:59` lo deja
  a esta spec. `01-spec-INT-1.md:242-246` (C14) corre `node --test scripts/nuevo-nicho.test.mjs` y luego `git status` sobre
  `capausuario_nicho_generico` y `capausuario_nicho_pruebasinenv`, y cita RF-35 · C1–C3. Por eso se mantienen la numeración
  y el nombre de la carpeta de prueba.

## 3. Alcance
**SÍ**
- `scripts/nuevo-nicho.mjs` no copia al nicho nuevo ningún archivo ni carpeta cuyo nombre (el último tramo de la ruta)
  empiece con `.env`, ni en la raíz del genérico ni en una subcarpeta. Eso incluye `.env.example` (Respuesta RF-35 · P1).
  Lo demás se copia igual que hoy.
- El script no modifica, no mueve y no borra los `.env*` del genérico, y no lee su contenido.
- La cabecera del script nombra `.env*` entre lo que no se copia.
- `scripts/nuevo-nicho.test.mjs` suma un caso que crea en el genérico cuatro `.env*` de mentira (uno de ellos un
  `.env.example`). El caso corre el script con un nombre de nicho propio y comprueba que la carpeta nueva no trae ningún `.env*`.
- La prueba no deja rastro: borra los archivos que creó y la carpeta del nicho de prueba, también si falla una aserción.
  Si el genérico ya tenía un `.env` o un `.env.example` antes de correr, la prueba no lo escribe, no lo lee y no lo borra.

**NO**
- Cambiar el resto del filtro (`node_modules`, `.next`, `.data`, `next-env.d.ts`, `tsconfig.tsbuildinfo`), el ajuste de
  `package.json`, la cookie de `middleware.ts` o el esqueleto de `lib/pack.ts`.
- Dejar de copiar `railway.json` del genérico (lo anotó #27 en `bloques/1/03-construccion.md`, pero el pedido no lo pide).
- Cambiar el caso C17, su carpeta `capausuario_nicho_pruebamontaje` o el `before` que la borra (la sugerencia viene del mismo
  hallazgo de #27 y el pedido no la pide: §8).
- Sumar la prueba al gate (`package.json`, `.github/`, `gate.liviano`): es riesgo alto y lo decide `<responsable>` (§8).
- Tocar `capausuario_nicho_generico/` o `capausuario_nicho_juridico/` en el repo o `.gitignore`, o crear un
  `.env.example` versionado.
- Alta de operador (→ #63 RF-14, bloque 5 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ) y lo demás de la tanda (bloques 1–4,
  `issue.md:19-28`).
- Una dependencia nueva (`issue.md:34`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `scripts/nuevo-nicho.mjs` | modificar | El filtro de `cpSync` excluye todo nombre que empiece con `.env` (también `.env.example`), y la cabecera lo dice |
| `scripts/nuevo-nicho.test.mjs` | modificar | Casos C1 y C2 (runner de Node), con su carpeta de prueba `capausuario_nicho_pruebasinenv` |

## 5. Criterios de aceptación
**Estándar.** Toda tarea los cumple. Los mide `node scripts/fabrica/alcance.mjs verificar 63` y no se repiten abajo:
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos comunes.** `G` = `capausuario_nicho_generico`. Cada archivo de mentira tiene una sola línea,
`PRUEBA_NUEVO_NICHO=valor-de-mentira` (inventada y sin nombre de secreto). Son cuatro:
- `G/.env` y `G/.env.example`: cada uno se crea solo si no existía antes de la prueba. La prueba lo comprueba con `existsSync` antes
  de crear nada y anota el resultado de cada uno.
- `G/.env.nuevo-nicho-prueba` y `G/lib/.env.nuevo-nicho-prueba`: se crean siempre.

La carpeta del nicho de prueba es `capausuario_nicho_pruebasinenv` (nombre `pruebasinenv`, producto «Producto de prueba»,
puerto `3998`). Los dos casos van en `scripts/nuevo-nicho.test.mjs`, después de C17, y corren en ese orden (C1 y luego C2).

- **C1** · Dado `G` con los cuatro archivos de mentira de arriba y sin la carpeta `capausuario_nicho_pruebasinenv` · Cuando
  se corre `node scripts/nuevo-nicho.mjs pruebasinenv "Producto de prueba" 3998` desde la raíz · Entonces:
  - el proceso termina con código 0;
  - la carpeta `capausuario_nicho_pruebasinenv` existe con `package.json` (su `name` es `capausuario_nicho_pruebasinenv`),
    `middleware.ts` y `lib/pack.ts`;
  - al recorrer esa carpeta de forma recursiva (con `readdirSync(…, { recursive: true })` o equivalente, sin abrir
    archivos) no aparece **ninguna** entrada cuyo último tramo empiece con `.env`; en particular, `existsSync` da `false` para
    `capausuario_nicho_pruebasinenv/.env.example`;
  - después de correr el script siguen existiendo en `G` (`existsSync`) `G/.env`, `G/.env.example`,
    `G/.env.nuevo-nicho-prueba` y `G/lib/.env.nuevo-nicho-prueba`.

  · **Respuesta:** issue.md §Respuestas RF-35 · P1 (`.env.example` tampoco se copia)
  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C1 · el nicho nuevo no copia los .env del genérico»
  (hoy falla: el filtro de `scripts/nuevo-nicho.mjs:33-34` copia los cuatro)
- **C2** · Dado que C1 terminó, pasara o fallara · Cuando corre C2 · Entonces:
  - `existsSync` da `false` para `G/.env.nuevo-nicho-prueba`, `G/lib/.env.nuevo-nicho-prueba` y `capausuario_nicho_pruebasinenv`;
  - para `G/.env` y para `G/.env.example`, cada uno por separado, `existsSync` da `false` si la prueba lo creó y `true` si ya
    existía antes de C1. La prueba nunca escribe, lee ni borra un `G/.env` o un `G/.env.example` que ya existía;
  - la limpieza de C1 va en un `finally` dentro de C1, así que corre también si falla una aserción de C1.

  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C2 · la prueba no deja rastro ni toca un .env real»
- **C3** · Dado el cambio de C1 y C2 · Cuando se corre `node --test scripts/nuevo-nicho.test.mjs` desde la raíz · Entonces:
  - termina con código 0 y su resumen dice `# pass 3` y `# fail 0` (C17, C1 y C2);
  - después, `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje`
    no imprime nada. Así se ve que no quedó ningún archivo de la prueba: `.env.example` y `.env.nuevo-nicho-prueba` no están en
    `.gitignore`, de modo que un resto aparecería.

  · **Verifica:** los dos comandos de arriba. No es vitest: el archivo usa el runner de Node, como C17 de #27. El gate no lo
  corre (§2), así que lo corre el auditor
- **C4** · Dado `scripts/nuevo-nicho.mjs` y `scripts/nuevo-nicho.test.mjs` · Cuando se buscan el filtro, la cabecera y
  las lecturas · Entonces:
  - `grep -n "\.env" scripts/nuevo-nicho.mjs` da al menos 2 líneas (hoy 0): una entre las líneas 1 y 10, donde la cabecera
    dice que no copia `.env*`, y otra en el filtro de `cpSync`;
  - `grep -nE "(readFileSync|readFile|createReadStream|openSync|loadEnvFile)[^;]*\.env" scripts/nuevo-nicho.mjs scripts/nuevo-nicho.test.mjs`
    no imprime nada: ninguno de los dos archivos lee un `.env*`, `.env.example` incluido, y la guardia de comandos no bloquea correrlos.

  · **Verifica:** los dos `grep` de arriba. Diff del bloque para el auditor:
  `git diff origin/dev...HEAD -- 'scripts/nuevo-nicho.mjs' 'scripts/nuevo-nicho.test.mjs' ':(exclude).fabrica'`

Comando del bloque (solo Node, sin dependencias ni red): `node --test scripts/nuevo-nicho.test.mjs`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** no hay escrituras en la base, en el orquestador ni en Mercado Pago. La prueba escribe y borra
  archivos temporales dentro del repo (los `G/.env*` de mentira y `capausuario_nicho_pruebasinenv/`). Nunca toca un `G/.env`
  ni un `G/.env.example` que ya existía, y no lee su contenido. El `.env.local` de la nube (`.claude/hooks/doppler-env.mjs`)
  está en la raíz del repo, fuera de `G`: ni el script ni la prueba lo nombran.
- **Riesgo de seguridad:** el contenido de mentira no lleva nombres de secreto (`TOKEN`, `SECRET`, `PASSWORD`…), que el
  guardia y CE2 buscan. Ni el script ni la prueba imprimen el contenido de un `.env*`.
- **Riesgo de la guardia de comandos:** `.claude/hooks/guardia-comandos.mjs:434,449` bloquea `node --test
  scripts/nuevo-nicho.test.mjs` y `node scripts/nuevo-nicho.mjs` si una línea del archivo tiene `readFileSync`,
  `readFile`, `createReadStream`, `openSync`, `loadEnvFile` u `open` y, a menos de 80 caracteres, un texto que termina en `.env`
  o en `.env.<algo>`. Por eso, con esas rutas, la prueba usa solo `existsSync`, `writeFileSync`, `rmSync` y `readdirSync`
  (rutas armadas con `path.join` en su propia línea), y el script no las lee (C4). Si el constructor o el probador ven
  «leer un archivo .env desde código expone secretos», corrigen el archivo y no rodean la guardia.
- **Riesgo de que nadie corra la prueba:** el gate no corre `scripts/*.test.mjs` (§2). La corren el constructor, que lo anota
  en `03-construccion.md`, el auditor (C3) e INT-1 · C14. Sumarla al gate queda en §8.
- **Nivel esperado del bloque: bajo** según `scripts/fabrica/riesgo.mjs`: `scripts/nuevo-nicho.mjs` no está en
  `riesgo.reglas_proyecto` de `factory.config.json` ni en la lista alta. El revisor-riesgo de #27 lo juzgó **alto** porque el
  script reescribe la cookie del `middleware.ts` de cada nicho nuevo (`.fabrica/tareas/27/07-riesgo.json`), y el bloque
  podría heredar ese juicio. La tanda entera queda **alta** por los bloques 1–4 (`capabase_core/src/{engine,api,cobro,tareas,plataforma}/**`).
  En este bloque subiría el nivel tocar `package.json` (sumar la prueba a un script) o `.gitignore`, y los dos están en el NO.
- **S1** · «`.env*`» quiere decir que el último tramo de la ruta empieza con `.env`, como hace el resto del filtro, que
  compara `path.basename`. Vale para cualquier nivel. Fuente: `issue.md:30` («nunca copia `.env*`») y
  `scripts/nuevo-nicho.mjs:34`. Que incluye `.env.example` ya no es supuesto: lo fija la Respuesta RF-35 · P1 (`issue.md:53`, C1).
- **S2** · Si `G/.env` o `G/.env.example` no existen, la prueba los crea de mentira. Si ya existen, el archivo real hace ese
  papel: C1 comprueba igual que no se copió, y la prueba no lo toca. Los otros dos archivos (`.env.nuevo-nicho-prueba` en
  la raíz de `G` y en `G/lib/`) cubren un `.env*` con sufijo y uno en una subcarpeta. Fuente: `issue.md:30` y `stack-app` §Doppler.

## 7. Preguntas abiertas
Ninguna. La única (P1, `.env.example`) la contestó `issue.md:53`, y la respuesta está aplicada en C1.

## 8. Fuera de la Spec
- Sumar `scripts/*.test.mjs` a un paso del gate (por ejemplo, un script `test:scripts` en `package.json`). Hoy ninguna
  verificación automática corre `scripts/nuevo-nicho.test.mjs`. Toca `package.json` (riesgo alto). Lo propuso el
  revisor-riesgo de #27 (`.fabrica/tareas/27/aprendizajes/07-revisor-riesgo.json`) y lo decide smorales-ia.
- Que la prueba falle en `before` si la carpeta de prueba ya existe, en vez de borrarla con `rmSync` forzado (sugerencia de
  `revisor-seguridad-04` de #27). El pedido no la pide.
- Que `nuevo-nicho.mjs` deje de copiar `railway.json` del genérico (anotado en #27). El pedido no lo pide.
- RF-35 no nombra `.env*` ni `.env.example`. La regla viene de `issue.md:30` y de la Respuesta `issue.md:53`. Si debe quedar
  en la Spec, entra en la próxima versión de §1.9 (lo decide smorales-ia).
