/**
 * RF-35 · C17: `scripts/nuevo-nicho.mjs` crea un nicho que nace con todo el montaje de `@capabase/estructura`.
 * Runner de Node: `node --test scripts/nuevo-nicho.test.mjs`. Sin red; la carpeta de prueba se borra siempre.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dest = path.join(raiz, "capausuario_nicho_pruebamontaje");

const PAGINAS = [
  "entrar/page.tsx",
  "crear-cuenta/page.tsx",
  "acceso/[...ruta]/page.tsx",
  "precios/page.tsx",
  "bienvenida/page.tsx",
  ...["perfil", "empresa", "equipo", "seguridad", "avisos", "plan", "privacidad"].map((x) => `(app)/configuracion/${x}/page.tsx`),
  "(app)/avisos/page.tsx",
  "plataforma/[[...ruta]]/page.tsx",
];

function leer(...partes) {
  const ruta = path.join(dest, ...partes);
  assert.ok(existsSync(ruta), `falta ${path.relative(raiz, ruta)}`);
  return readFileSync(ruta, "utf8");
}

describe("RF-35 · nuevo-nicho", () => {
  before(() => rmSync(dest, { recursive: true, force: true }));
  after(() => rmSync(dest, { recursive: true, force: true }));

  it("C17 · el nicho nuevo nace con todo montado", () => {
    const r = spawnSync("node", [path.join(raiz, "scripts", "nuevo-nicho.mjs"), "pruebamontaje", "Producto de prueba", "3999"], {
      cwd: raiz,
      encoding: "utf8",
    });
    assert.equal(r.status, 0, r.stderr);

    const middleware = leer("middleware.ts");
    assert.ok(middleware.includes('sessionCookieName("pruebamontaje")'), "cookie del nicho nuevo");
    assert.ok(!middleware.includes('sessionCookieName("generico")'), "sin la cookie del genérico");
    assert.ok(middleware.includes("/entrar"), "middleware con /entrar");

    const pkg = JSON.parse(leer("package.json"));
    assert.equal(pkg.dependencies["@capabase/estructura"], "workspace:*");
    assert.ok(leer("next.config.ts").includes("@capabase/estructura"), "transpilePackages");
    const css = leer("app", "globals.css").split(/\r?\n/);
    assert.equal(css.filter((l) => l.trim() === '@source "../../capa_estructura_sass/src";').length, 1);

    for (const p of PAGINAS) leer("app", p);
    assert.equal(PAGINAS.length, 14);

    assert.ok(leer("components", "app", "top-nav.tsx").includes("<CampanaAvisos"), "<CampanaAvisos");
    assert.ok(leer("app", "(app)", "layout.tsx").includes("<FranjaCuenta"), "<FranjaCuenta");
    assert.ok(leer("app", "(app)", "dashboard", "page.tsx").includes("<ListaBienvenida"), "<ListaBienvenida");

    const portada = leer("app", "page.tsx");
    assert.ok(portada.includes('href="/entrar"'), "enlace a /entrar");
    assert.ok(portada.includes('href="/crear-cuenta"'), "enlace a /crear-cuenta");
  });
});
