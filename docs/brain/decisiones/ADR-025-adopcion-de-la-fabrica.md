# ADR-025 · Adopción de la fábrica: copia de lo esencial y cerebro propio

- **Fecha:** 25-nov-2026 · **Decidió:** el responsable («el proyecto usa la fábrica pero mantiene un cerebro con su
  contexto; se copia lo esencial de la fábrica») · **Estado:** vigente
- **Base:** DF-028 (portabilidad) y DF-039 (manifiesto) de la fábrica

**Decisión.**
- La fábrica (versión en `.fabrica/VERSION`) se instaló con su procedimiento oficial:
  `node scripts/fabrica/instalar.mjs nuevo --nombre "Fabrica SaaS documental" --repo smorales-ia/SASS
  --plataformas railway,doppler,sentry`. Copia solo los archivos de su manifiesto: agentes, hooks, skills de la
  fábrica, scripts, plantillas, workflows y su cerebro (`.fabrica/brain/`).
- **Dos cerebros separados:** el de la fábrica (`.fabrica/brain/`, reglas FA y decisiones DF) lo escribe solo la
  fábrica y se reemplaza al actualizar; el del proyecto (`CLAUDE.md`, `docs/brain/`, las 4 skills de proyecto y
  `factory.config.json`) es nuestro y la actualización nunca lo toca.
- **Actualización automática:** el workflow `.github/workflows/fabrica-actualizar.yml` compara la versión publicada en
  `smorales-ia/fabrica` y, si hay una mayor, abre un PR a `dev` con la nueva copia y sus «Lecciones de esta versión».
- **Independencia:** el proyecto compila, prueba y corre sin la fábrica; la fábrica solo agrega el ciclo de tareas.

**Consecuencias.** No se editan a mano los archivos del manifiesto (se pierden en la próxima actualización); un ajuste
propio se declara como `deriva` en `.fabrica/manifiesto.json` o va en las skills de proyecto. Hasta que exista el
repositorio remoto, el guardia de comandos de la fábrica no deja correr comandos (pasos en
[puesta-en-marcha.md](../puesta-en-marcha.md)).
