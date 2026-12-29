/**
 * RF-35 · C17: `scripts/nuevo-nicho.mjs` crea un nicho que nace con todo el montaje de `@capabase/estructura`.
 * Runner de Node: `node --test scripts/nuevo-nicho.test.mjs`. Sin red; la carpeta de prueba se borra siempre.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dest = path.join(raiz, "capausuario_nicho_pruebamontaje");

// Tarea 63 · RF-35: archivos de entorno de mentira en el genérico. Los dos de nombre común pueden existir de verdad en
// el PC de quien corre la prueba: entonces no se escriben ni se borran, y solo se mira que sigan ahí.
const generico = path.join(raiz, "capausuario_nicho_generico");
const destSinEnv = path.join(raiz, "capausuario_nicho_pruebasinenv");
const MENTIRA = "PRUEBA_NUEVO_NICHO=valor-de-mentira\n";
const comunes = [".env", ".env.example"].map((nombre) => path.join(generico, nombre));
const propios = [
  path.join(generico, ".env.nuevo-nicho-prueba"),
  path.join(generico, "lib", ".env.nuevo-nicho-prueba"),
];
const yaExistian = new Map(comunes.map((ruta) => [ruta, existsSync(ruta)]));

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

  it("C1 · el nicho nuevo no copia los .env del genérico", () => {
    const creados = [];
    rmSync(destSinEnv, { recursive: true, force: true });
    try {
      for (const ruta of [...comunes, ...propios]) {
        if (yaExistian.get(ruta)) continue;
        writeFileSync(ruta, MENTIRA);
        creados.push(ruta);
      }

      const r = spawnSync("node", [path.join(raiz, "scripts", "nuevo-nicho.mjs"), "pruebasinenv", "Producto de prueba", "3998"], {
        cwd: raiz,
        encoding: "utf8",
      });
      assert.equal(r.status, 0, r.stderr);

      const pkg = JSON.parse(readFileSync(path.join(destSinEnv, "package.json"), "utf8"));
      assert.equal(pkg.name, "capausuario_nicho_pruebasinenv");
      assert.ok(existsSync(path.join(destSinEnv, "middleware.ts")), "middleware.ts");
      assert.ok(existsSync(path.join(destSinEnv, "lib", "pack.ts")), "lib/pack.ts");

      const copiados = readdirSync(destSinEnv, { recursive: true })
        .map(String)
        .filter((entrada) => path.basename(entrada).startsWith(".env"))
        .map((entrada) => entrada.replaceAll("\\", "/"))
        .sort();
      assert.deepEqual(copiados, [], "el nicho nuevo no trae archivos de entorno");
      assert.equal(existsSync(path.join(destSinEnv, ".env.example")), false);

      for (const ruta of [...comunes, ...propios]) assert.ok(existsSync(ruta), `sigue en el genérico ${path.relative(raiz, ruta)}`);
    } finally {
      for (const ruta of creados) rmSync(ruta, { force: true });
      rmSync(destSinEnv, { recursive: true, force: true });
    }
  });

  it("C2 · la prueba no deja rastro ni toca un .env real", () => {
    for (const ruta of propios) assert.equal(existsSync(ruta), false, path.relative(raiz, ruta));
    assert.equal(existsSync(destSinEnv), false, "carpeta del nicho de prueba");
    for (const ruta of comunes) assert.equal(existsSync(ruta), yaExistian.get(ruta), path.relative(raiz, ruta));
  });
});
