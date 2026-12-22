# Spec · tarea 63 · RF-35 · El nicho nuevo nunca copia `.env*` (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (script de la raíz `scripts/nuevo-nicho.mjs`, sin pantalla) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63

## 1. Objetivo
`scripts/nuevo-nicho.mjs`, que crea un SaaS de nicho copiando `capausuario_nicho_generico`, deja de copiar los archivos
`.env*` que haya en el genérico (en la raíz o en una subcarpeta). Su prueba lo demuestra con un `.env` de mentira que crea
y borra ella misma. Sirve a quien crea un nicho nuevo: evita que los secretos locales del genérico aparezcan en una
carpeta nueva que después se sube al repo.

## 2. Contexto (fuentes)
- **RF-35** (Spec §1.9, Montaje en los nichos): «`scripts/nuevo-nicho.mjs` crea nichos con todo montado». Sin ⚠ en el mapa
  (`docs/brain/spec-mapa.md:83`). La Spec no habla de `.env*`; la regla sale del pedido y de las skills de proyecto.
- **Pedido** (`issue.md:30`, cuerpo literal): «`scripts/nuevo-nicho.mjs` nunca copia `.env*`; su prueba lo comprueba con
  un `.env` de mentira». `issue.md:34`: sin dependencias nuevas; solo backend y scripts.
- **Skill `stack-app` §Doppler** («Nada de archivos `.env*` en el repo; uno local nunca se sube») y **skill
  `reglas-proyecto`** §Qué mira cada agente (revisor-seguridad: «nada de `.data/`, `.env*` …en el PR»). `.gitignore:6-8`
  ignora solo `.env`, `.env.local` y `.env.*.local`: otro `.env*` (p. ej. `.env.produccion`) sí entraría a git.
- **Origen del hallazgo:** `revisor-seguridad-04` de #27 (`.fabrica/tareas/27/aprendizajes/05-revisor-seguridad-bloque1-vuelta2.json:105-124`,
  firma `secretos/copia-nicho-sin-excluir-env`), resumido como #49 en el issue.
- **Spec anterior del mismo RF** (ya construida y cerrada): `.fabrica/tareas/27/01-spec-RF-35.md` (C17 de
  `scripts/nuevo-nicho.test.mjs`, «el nicho nuevo nace con todo montado»). Esta spec no la cambia: C17 sigue en verde.
- **Código medido (FA-48):**
  - `scripts/nuevo-nicho.mjs:33-34`: `const skip = new Set(["node_modules", ".next", ".data", "next-env.d.ts",
    "tsconfig.tsbuildinfo"])` y `cpSync(src, dest, { recursive: true, filter: (p) => !skip.has(path.basename(p)) })`. Un
    `.env`, `.env.local` o `.env.produccion` del genérico se copia hoy tal cual, en cualquier nivel. La cabecera
    (`:7`) dice «sin node_modules, .next ni .data». `grep -n "\.env" scripts/nuevo-nicho.mjs` da hoy 0 líneas.
  - `scripts/nuevo-nicho.test.mjs` (runner de Node, `node --test`) tiene un solo caso, C17, con la carpeta de prueba
    `capausuario_nicho_pruebamontaje`, que borra en `before` y `after`. No crea ningún `.env*`.
  - Hoy no hay ningún `.env*` en `capausuario_nicho_generico/` (Glob `capausuario_nicho_generico/.env*`: 0 archivos), pero
    en el PC de un desarrollador puede haberlo: por eso la prueba crea el suyo.
  - **El gate no corre esta prueba:** `pnpm test` es `pnpm -r test` (`package.json:9`, solo paquetes del workspace) y
    `test:hooks` solo corre `.claude/hooks` y `scripts/fabrica` (`package.json:11`). Lo midió el revisor-riesgo de #27
    (`.fabrica/tareas/27/aprendizajes/07-revisor-riesgo.json:48`).
  - La guardia de comandos (`.claude/hooks/guardia-comandos.mjs:434,449`) abre el script que un comando corre y lo
    bloquea si una línea tiene `readFileSync`/`readFile`/`createReadStream`/`openSync`/`open` seguido, a menos de 80
    caracteres, de un texto que termina en `.env` o `.env.<algo>`. Ver §6.
- Specs hermanas de la tanda: `Grep "→ #63"` en `.fabrica/tareas/` no trae nada que otra spec deje a RF-35 aparte de
  «`scripts/nuevo-nicho.mjs`» (`01-spec-RF-28.md:75`, `01-spec-RF-24.md:82`), que es este SÍ.

## 3. Alcance
**SÍ**
- `scripts/nuevo-nicho.mjs` no copia al nicho nuevo ningún archivo ni carpeta cuyo nombre (el último tramo de la ruta)
  empiece con `.env`, en la raíz del genérico o en cualquier subcarpeta. Lo demás se copia igual que hoy.
- El script no modifica, no mueve y no borra los `.env*` del genérico, y no abre su contenido.
- La cabecera del script nombra `.env*` entre lo que no se copia.
- `scripts/nuevo-nicho.test.mjs` suma un caso que crea en el genérico tres `.env*` de mentira, corre el script con un
  nombre de nicho propio y comprueba que la carpeta nueva no trae ningún `.env*`.
- La prueba no deja rastro: borra los archivos que creó y la carpeta del nicho de prueba, también si una aserción falla; un
  `.env` que ya existía en el genérico antes de correr no se escribe, no se lee y no se borra.

**NO**
- Cambiar el resto del filtro (`node_modules`, `.next`, `.data`, `next-env.d.ts`, `tsconfig.tsbuildinfo`), el ajuste de
  `package.json`, de la cookie del `middleware.ts` o el esqueleto de `lib/pack.ts`.
- Dejar de copiar `railway.json` del genérico (lo anotó #27 en `bloques/1/03-construccion.md`; el pedido no lo pide).
- Cambiar el caso C17 o su carpeta `capausuario_nicho_pruebamontaje`, o el `before` que la borra (sugerencia del mismo
  hallazgo de #27 que el pedido no pide: §8).
- Sumar la prueba al gate (`package.json`, `.github/`, `gate.liviano`): es riesgo alto y lo decide `<responsable>` (§8).
- Tocar `capausuario_nicho_generico/` o `capausuario_nicho_juridico/` en el repo, `.gitignore`, o crear un
  `.env.example`.
- Alta de operador (→ #63 RF-14, bloque 5 · Spec §1.5 · `issue.md:32`) y lo demás de la tanda (bloques 1–4, `issue.md:19-28`).
- Una dependencia nueva (`issue.md:34`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `scripts/nuevo-nicho.mjs` | modificar | El filtro de `cpSync` excluye todo nombre que empiece con `.env`; cabecera que lo dice |
| `scripts/nuevo-nicho.test.mjs` | modificar | Casos C1 y C2 (runner de Node), con su carpeta de prueba `capausuario_nicho_pruebasinenv` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes: `G` = `capausuario_nicho_generico`. Los archivos de mentira tienen una sola línea,
`PRUEBA_NUEVO_NICHO=valor-de-mentira` (inventada, sin nombre de secreto): `G/.env` (solo si no existía antes de la
prueba), `G/.env.nuevo-nicho-prueba` y `G/lib/.env.nuevo-nicho-prueba`. Carpeta del nicho de prueba:
`capausuario_nicho_pruebasinenv` (nombre `pruebasinenv`, producto «Producto de prueba», puerto `3998`). Los dos casos van
en `scripts/nuevo-nicho.test.mjs`, después de C17, y corren en ese orden (C1 y luego C2).

- **C1** · Dado `G` con los archivos de mentira de arriba y sin la carpeta `capausuario_nicho_pruebasinenv` · Cuando
  se corre `node scripts/nuevo-nicho.mjs pruebasinenv "Producto de prueba" 3998` desde la raíz · Entonces el proceso
  termina con código 0; la carpeta `capausuario_nicho_pruebasinenv` existe con `package.json` (su `name` es
  `capausuario_nicho_pruebasinenv`), `middleware.ts` y `lib/pack.ts`; el recorrido recursivo de esa carpeta (con
  `readdirSync(…, { recursive: true })` o equivalente, sin abrir archivos) no trae **ninguna** entrada cuyo último tramo
  empiece con `.env`; y `G/.env.nuevo-nicho-prueba`, `G/lib/.env.nuevo-nicho-prueba` y `G/.env` siguen existiendo en `G`
  (`existsSync`) después de correr el script
  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C1 · el nicho nuevo no copia los .env del genérico»
  (hoy falla: el filtro de `scripts/nuevo-nicho.mjs:33-34` copia los tres)
- **C2** · Dado que C1 terminó (pasara o fallara) · Cuando corre C2 · Entonces `existsSync` da `false` para
  `G/.env.nuevo-nicho-prueba`, `G/lib/.env.nuevo-nicho-prueba` y `capausuario_nicho_pruebasinenv`; y `G/.env` da `false`
  si la prueba lo creó y `true` si ya existía antes de C1 (la prueba anota cuál de los dos casos fue con `existsSync` antes
  de crear nada, y nunca escribe, lee ni borra un `G/.env` que ya existía). La limpieza de C1 va en un `finally` dentro de
  C1, así corre también si una aserción de C1 falla
  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C2 · la prueba no deja rastro ni toca un .env real»
- **C3** · Dado el cambio de C1 y C2 · Cuando se corre `node --test scripts/nuevo-nicho.test.mjs` desde la raíz · Entonces
  termina con código 0 y su resumen dice `# pass 3` y `# fail 0` (C17, C1 y C2); y después
  `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje`
  no imprime nada (no quedó ningún archivo de la prueba: `.env.nuevo-nicho-prueba` no está en `.gitignore`, así que un
  resto se vería)
  · **Verifica:** los dos comandos de arriba. No es vitest: el archivo usa el runner de Node, como C17 de #27, y el gate no
  lo corre (§2), así que el auditor lo corre él mismo
- **C4** · Dado `scripts/nuevo-nicho.mjs` y `scripts/nuevo-nicho.test.mjs` · Cuando se buscan el filtro, la cabecera y
  las lecturas · Entonces `grep -n "\.env" scripts/nuevo-nicho.mjs` da al menos 2 líneas (hoy 0): una entre las líneas
  1 y 10 (la cabecera dice que no copia `.env*`) y otra en el filtro de `cpSync`; y
  `grep -nE "(readFileSync|readFile|createReadStream|openSync|loadEnvFile)[^;]*\.env" scripts/nuevo-nicho.mjs scripts/nuevo-nicho.test.mjs`
  no imprime nada (ninguno de los dos archivos lee un `.env*`, y la guardia de comandos no bloquea correrlos)
  · **Verifica:** los dos `grep` de arriba. Diff del bloque para el auditor:
  `git diff origin/dev...HEAD -- 'scripts/nuevo-nicho.mjs' 'scripts/nuevo-nicho.test.mjs' ':(exclude).fabrica'`

Comando del bloque (solo Node, sin dependencias ni red): `node --test scripts/nuevo-nicho.test.mjs`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en la base, en el orquestador ni en Mercado Pago. La prueba escribe y borra
  archivos temporales dentro del repo (`G/.env*` de mentira y `capausuario_nicho_pruebasinenv/`); nunca toca un `G/.env`
  que ya existía ni abre su contenido. El `.env.local` de la nube (`.claude/hooks/doppler-env.mjs:24`) está en la raíz del
  repo, fuera de `G`: ni el script ni la prueba lo nombran.
- **Riesgo de seguridad:** el contenido de mentira no lleva nombres de secreto (`TOKEN`, `SECRET`, `PASSWORD`…: el
  guardia y CE2 los buscan). Ni el script ni la prueba imprimen el contenido de un `.env*`.
- **Riesgo de la guardia de comandos:** `.claude/hooks/guardia-comandos.mjs:434,449` bloquea `node --test
  scripts/nuevo-nicho.test.mjs` (y `node scripts/nuevo-nicho.mjs`) si una línea del archivo tiene `readFileSync`,
  `readFile`, `createReadStream`, `openSync` u `open` y, a menos de 80 caracteres, un texto terminado en `.env` o
  `.env.<algo>`. Por eso la prueba usa con esas rutas solo `existsSync`, `writeFileSync`, `rmSync` y `readdirSync` (armadas
  con `path.join` en su propia línea), y el script no las lee (C4). Si el constructor o el probador ven «leer un archivo
  .env desde código expone secretos», se corrige el archivo, no se rodea la guardia.
- **Riesgo de que nadie corra la prueba:** el gate no corre `scripts/*.test.mjs` (§2). El constructor la corre y lo anota
  en `03-construccion.md`; el auditor la corre (C3). Queda en §8 sumarla al gate.
- **Nivel esperado del bloque: bajo** por `scripts/fabrica/riesgo.mjs` (`scripts/nuevo-nicho.mjs` no está en
  `riesgo.reglas_proyecto` de `factory.config.json` ni en la lista alta), aunque el revisor-riesgo de #27 lo juzgó
  **alto** porque reescribe la cookie del `middleware.ts` de cada nicho nuevo (`.fabrica/tareas/27/07-riesgo.json:22`).
  La tanda entera queda **alta** por los bloques 1–4 (`capabase_core/src/{engine,api,cobro,tareas,plataforma}/**`). Aquí
  lo subiría tocar `package.json` (sumar la prueba a un script) o `.gitignore`, que están en el NO.
- **S1** · «`.env*`» se entiende por el último tramo de la ruta que empieza con `.env` (igual que el resto del filtro, que
  compara `path.basename`), en cualquier nivel, e incluye `.env.example`. Fuente: `issue.md:30` («nunca copia `.env*`») y
  `scripts/nuevo-nicho.mjs:34`. Ver P1.
- **S2** · El `.env` de mentira que pide el pedido es `G/.env` cuando no existe; si ya existe, ese archivo real cumple el
  papel (C1 comprueba igual que no se copió) y la prueba no lo toca. Los otros dos (`.env.nuevo-nicho-prueba` en la raíz
  de `G` y en `G/lib/`) cubren un `.env*` con sufijo y uno en una subcarpeta. Fuente: `issue.md:30` y `stack-app` §Doppler.

## 7. Preguntas abiertas
- P1 · ¿Un `.env.example` (sin secretos, plantilla de variables) también debe quedar fuera de la copia? Hoy el genérico no
  tiene ninguno · **Bloquea:** no · **Se resuelve con:** `issue.md:30` dice «nunca copia `.env*`» sin excepción; se
  construye S1 (también se excluye).

## 8. Fuera de la Spec
- Sumar `scripts/*.test.mjs` a un paso del gate (p. ej. un script `test:scripts` en `package.json`): hoy ninguna
  verificación automática corre `scripts/nuevo-nicho.test.mjs`. Toca `package.json` (riesgo alto); lo propuso el
  revisor-riesgo de #27 (`.fabrica/tareas/27/aprendizajes/07-revisor-riesgo.json:51,61`) y queda para smorales-ia.
- Que la prueba falle en `before` si la carpeta de prueba ya existe en vez de borrarla con `rmSync` forzado (sugerencia de
  `revisor-seguridad-04` de #27): el pedido no la pide.
- Que `nuevo-nicho.mjs` deje de copiar `railway.json` del genérico (anotado en #27): el pedido no lo pide.
- RF-35 no nombra `.env*`: si la regla debe quedar en la Spec, va en la próxima versión de §1.9 (decisión de smorales-ia).
