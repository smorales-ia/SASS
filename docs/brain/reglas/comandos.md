# Reglas de comandos del proyecto

Numeración: las reglas RO del proyecto usan números que la fábrica clasifica como de alcance «proyecto» y que no son
reglas FA (ver `.fabrica/brain/reglas.md` y `scripts/fabrica/sembrar-registro.mjs`): un número de FA haría que el
cerebro de la fábrica la tome como promovida, y uno sin clasificar en el tema `comandos` se sembraría como «factory».
Una RO nueva toma el número siguiente a la máxima vigente (lo informa `pnpm brain:check`) si no está en
`ALCANCE_EXCEPCIONES` ni en `CRITICAS` de `scripts/fabrica/sembrar-registro.mjs` (el 124 figura ahí como «factory»);
si está, salta al siguiente. Así entraron RO-119 a RO-122 (la separación de números se pidió al buzón, firma
`fabrica/numeracion-consumidor`).

- **RO-26 · Gestor de paquetes:** solo pnpm desde la raíz del monorepo; nunca `npm install` dentro de una app. Una
  dependencia nueva de una app se agrega con `pnpm --filter <app> add <paquete>`.
- **RO-36 · Gate local:** antes de abrir un PR, `pnpm typecheck`, `pnpm test`, `pnpm brain:check` y `pnpm build`.
- **RO-45 · Datos de ejecución:** `.data/` de cada app se puede borrar para empezar limpio; nunca se sube.
- **RO-86 · Material del cliente:** `idea_base/` tiene datos personales reales y está fuera de git; las pruebas usan
  solo `capausuario_nicho_juridico/muestras/` (ficticias, se regeneran con `pnpm --filter capausuario_nicho_juridico muestras`).
