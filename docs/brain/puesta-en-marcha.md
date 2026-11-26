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

## Estado de esta instalación (26-nov-2026)

Identificadores propios de esta instalación (no son secretos; no viajan con la fábrica, `.fabrica/brain/rutinas.md` §Receta manual).

| Pieza | Estado | Identificador |
|---|---|---|
| Repo | `smorales-ia/SASS` privado, ramas `main` y `dev` | — |
| App de Claude en GitHub | con acceso a SASS (además de if-ejecutiva y fabrica) | instalación `169454361` |
| Ruleset (paso 6) | activo en `dev`, `qa`, `main`: borrado, force push, PR (0 aprobaciones), checks `gate` y `secretos` | `ramas-protegidas` · `28103955` |
| Environment `fabrica` (paso 5) | solo `main` puede usarlo; **faltan** `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN` | — |
| Rutina «Fábrica · SASS» (paso 3) | creada, Opus 5.5 fijo, sin conectores; **falta** «Add API trigger → Generate token» | `trig_01SD9Rpu1SNPQsLXnJEcuEzJ` |
| Rutina «Reanudador · SASS» (paso 4) | creada, `52 * * * *` UTC, Opus 5.5 fijo, sin conectores | `trig_01EBsGXnQZ1jeGQbnQKuwTdt` |
| Ambiente de nube (paso 2) | **provisorio:** las dos rutinas usan «Default» (`env_01Jpm1QvZzToFwPnk6axNdmu`), sin secretos. No se reutiliza «fabrica» porque es de if-ejecutiva y trae sus tokens. Falta crear «fabrica-sass» (red Limitada, script de arranque y `BASH_DEFAULT_TIMEOUT_MS=600000`) y apuntar las rutinas a él | — |
