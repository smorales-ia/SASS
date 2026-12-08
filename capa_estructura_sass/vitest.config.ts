import { defineConfig } from "vitest/config";

// Por omisión las pruebas corren en node (render en servidor); una prueba de pantalla declara jsdom
// en su primera línea con `// @vitest-environment jsdom`. Los .tsx usan el JSX automático de React 19.
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: { environment: "node" },
});
