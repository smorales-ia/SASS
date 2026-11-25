# Reglas de comandos del proyecto

- **RO-01 · Gestor de paquetes:** solo pnpm desde la raíz del monorepo; nunca `npm install` dentro de una app. Una
  dependencia nueva de una app se agrega con `pnpm --filter <app> add <paquete>`.
- **RO-02 · Gate local:** antes de abrir un PR, `pnpm typecheck`, `pnpm test`, `pnpm brain:check` y `pnpm build`.
- **RO-03 · Datos de ejecución:** `.data/` de cada app se puede borrar para empezar limpio; nunca se sube.
- **RO-04 · Material del cliente:** `idea_base/` tiene datos personales reales y está fuera de git; las pruebas usan
  solo `capausuario_nicho_juridico/muestras/` (ficticias, se regeneran con `pnpm --filter capausuario_nicho_juridico muestras`).
