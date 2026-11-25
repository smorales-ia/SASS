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
