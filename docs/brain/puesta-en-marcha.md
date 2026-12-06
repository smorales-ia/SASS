# Puesta en marcha de Fabrica SaaS documental

Pasos del responsable (smorales-ia) para que la fábrica trabaje en `smorales-ia/SASS`, en este orden.
Cada paso dice su botón exacto. Aquí no va ningún valor secreto: solo nombres; cada valor lo pegas tú donde dice el paso.

1. Crear el repositorio `smorales-ia/SASS` en GitHub y subir esta carpeta · Botón: «Create repository».
   - Después, desde esta carpeta, en tu terminal (privado, sin archivos `README` ni `.gitignore` creados por GitHub):
     `git init -b main` · `git add -A` · `git commit -m "chore: proyecto inicial con la fábrica"` ·
     `git remote add origin https://github.com/smorales-ia/SASS.git` · `git push -u origin main` ·
     `git switch -c dev` · `git push -u origin dev` · `git remote set-head origin --auto`.
   - Con eso el guardia de comandos ya encuentra `factory.config.json` en el remoto y las sesiones vuelven a poder
     correr comandos. Primera verificación: `node scripts/fabrica/config.mjs validar` y `pnpm spec:mapa`.
2. Ambiente de nube para la fábrica · Botón: «claude.ai/code → Ambientes (Environments) → Nuevo».
   - Repositorio: `smorales-ia/SASS`. Red: «Limitada», con estos dominios: `github.com`, `*.githubusercontent.com`, `registry.npmjs.org`, `*.up.railway.app`, `api.doppler.com`, `cli.doppler.com`, `sentry.io`, `*.ingest.sentry.io`.
   - Variables (pon el nombre aquí y el valor en el ambiente, nunca en el repo): `RAILWAY_TOKEN`, `DOPPLER_TOKEN`, `SENTRY_AUTH_TOKEN`.
3. Rutina «Fábrica» (disparo por API) en claude.ai/code/routines · Botón: «Add API trigger» → «Generate token».
   - La URL y el token se ven una sola vez: pégalos directo en el environment del paso 5 como `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN`.
4. Rutina «Reanudador» (programada) en claude.ai/code/routines · Botón: «Cada hora».
   - Retoma una tarea cortada o empieza un issue que no arrancó; sin nada que hacer, termina.
5. Environment `fabrica` de GitHub · Botón: «Settings → Environments → New environment».
   - Deployment branches and tags: solo `main`. Secretos: `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN`.
6. Ruleset de las ramas · Botón: «Settings → Rules → Rulesets → New branch ruleset».
   - Target branches: `dev`, `qa`, `main`. Reglas: «Restrict deletions», «Require a pull request before merging», «Require status checks to pass» (`gate` y `secretos`) y «Block force pushes».

## Estado de esta instalación (6-dic-2026)

Identificadores propios de esta instalación (no son secretos; no viajan con la fábrica, `.fabrica/brain/rutinas.md` §Receta manual).

**Desde el 6-dic-2026 la fábrica trabaja con la cuenta Pro** (la gemela, cuenta `qualitycl`; en claude.ai su plan se ve
como «Max», pero para el repo es la «Pro»: usa el par `_PRO`). Se cambió con el botón `fabrica-cuenta` → `pro` (DF-092),
que dejó la etiqueta `fabrica-cuenta-pro`. Para volver: el mismo botón con `max`, encender el Reanudador de la Max y
pausar el de la Pro.

| Pieza | Estado | Identificador |
|---|---|---|
| Repo | `smorales-ia/SASS` privado, ramas `main` y `dev` | — |
| App de Claude en GitHub | con acceso a SASS (además de if-ejecutiva y fabrica) | instalación `169454361` |
| Ruleset (paso 6) | activo en `dev`, `qa`, `main`: borrado, force push, PR (0 aprobaciones), checks `gate` y `secretos` | `ramas-protegidas` · `28103955` |
| Environment `fabrica` (paso 5) | solo `main` puede usarlo; secretos `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN` cargados el 28-nov-2026 con la rutina de la cuenta Max (principal); par de la Pro (`FABRICA_FIRE_URL_PRO`, `FABRICA_FIRE_TOKEN_PRO`, DF-092) cargado el 6-dic-2026 con el token regenerado ese día | — |
| Rutina «Fábrica · SASS» (paso 3) · cuenta Max (principal) | creada 27-nov-2026 por API, Opus 5.5 fijo, sin conectores, ambiente «fabrica-sass» de la Max; disparo por API con token desde el 28-nov-2026. Desde el 6-dic-2026 el disparo no la llama (manda la Pro) | `trig_01NQ4jm9zqfH5sb2ThFg2mNg` |
| Rutina «Fábrica · SASS» · cuenta Pro (gemela) | creada 26-nov-2026, Opus 5.5 fijo, sin conectores, ambiente «fabrica-sass» de la Pro; **encendida** y con token nuevo desde el 6-dic-2026: es la que llama el disparo | `trig_01SD9Rpu1SNPQsLXnJEcuEzJ` |
| Etiqueta `fabrica` | creada: ponerla en un issue dispara la rutina «Fábrica». **No crear** a mano `fabrica-pausa` ni `fabrica-motor-respaldo`: su sola existencia pausa la fábrica o cambia de motor | — |
| Etiqueta `fabrica-cuenta-pro` | **existe** desde el 6-dic-2026 (la creó el botón `fabrica-cuenta`): el disparo usa la Pro. Se pone o se borra solo con ese botón | — |
| Libro mayor | **no existe** (a propósito): con él, el cerebro de la fábrica falla en un proyecto consumidor; sin él, el barrido del Reanudador falla sin efecto. Arreglo pedido a la fábrica en `.fabrica/sesiones/2026-11-26-instalacion-fabrica-en-sass.json` | — |
| Rutina «Reanudador · SASS» (paso 4) · cuenta Max (principal) | creada 27-nov-2026 por API, `52 * * * *` UTC, Opus 5.5 fijo, sin conectores, ambiente «fabrica-sass» de la Max; **pausada** desde el 6-dic-2026 (nunca dos Reanudadores a la vez) | `trig_01LcquYebMQhQxQ7RjrFfwiJ` |
| Rutina «Reanudador · SASS» · cuenta Pro (gemela) | creada 26-nov-2026, `52 * * * *` UTC, Opus 5.5 fijo, sin conectores; **encendida** desde el 6-dic-2026 | `trig_01EBsGXnQZ1jeGQbnQKuwTdt` |
| Ambiente de nube (paso 2) · cuenta Pro | «fabrica-sass»: repo SASS, red Limitada con los 8 dominios del paso 2 (+ administradores de paquetes), script de arranque de `.fabrica/brain/rutinas.md` y `BASH_DEFAULT_TIMEOUT_MS=600000`. Las dos rutinas lo usan. No se reutiliza «fabrica» (es de if-ejecutiva y trae sus tokens). **Faltan** los tokens del paso 2: van en «Secretos de red», nunca en «Variables de entorno» (que son visibles) | `env_01GkRpVUYn9LyfFQjPj9VnLN` |
| Ambiente de nube (paso 2) · cuenta Max | «fabrica-sass» creado el 27-nov-2026: repo SASS, red Limitada con los 8 dominios del paso 2 (+ administradores de paquetes), script de arranque de `.fabrica/brain/rutinas.md` y `BASH_DEFAULT_TIMEOUT_MS=600000`. Las dos rutinas de la Max lo usan (una rutina solo puede usar ambientes de su propia cuenta, y la API de rutinas ignora `environment_variables`: el tope por comando solo entra por el ambiente). **Faltan** los tokens del paso 2: van en «Secretos de red», nunca en «Variables de entorno» (que son visibles) | `env_011tFTXjE3Xi1SpW6NfhVFvd` |

**Al cambiar de cuenta (lección del 6-dic-2026):** el botón `fabrica-cuenta` toma toda tarea viva como de la cuenta
anterior: la deja en relevo y lanza una sesión nueva. Si el Reanudador de la cuenta nueva ya la había retomado antes
del botón, quedan dos sesiones con la misma tarea. Revisar con `list_runs` del Reanudador nuevo y archivar en claude.ai
la sesión más vieja (la que no hizo el último commit de la rama). Mejor aún: apretar el botón antes de encender el
Reanudador de la cuenta nueva.
