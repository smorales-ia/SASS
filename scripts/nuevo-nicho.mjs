#!/usr/bin/env node
/**
 * Fábrica: crea un SaaS de nicho nuevo a partir de la capa genérica.
 *
 *   node scripts/nuevo-nicho.mjs contable "Estados financieros en un clic" 3003
 *
 * Copia capausuario_nicho_generico → capausuario_nicho_<nombre> (sin node_modules, .next, .data ni
 * archivos .env*, .env.example incluido, en ningún nivel), ajusta nombre y puerto, y deja lib/pack.ts
 * con un esqueleto comentado para completar.
 * Luego: pnpm install && pnpm --filter capausuario_nicho_<nombre> dev
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [nombre, producto = "Nuevo SaaS documental", puerto = "3003"] = process.argv.slice(2);
if (!nombre || !/^[a-z][a-z0-9_]*$/.test(nombre)) {
  console.error('Uso: node scripts/nuevo-nicho.mjs <nombre_en_minusculas> "<Nombre del producto>" [puerto]');
  process.exit(1);
}
const src = path.join(root, "capausuario_nicho_generico");
const dest = path.join(root, `capausuario_nicho_${nombre}`);
if (existsSync(dest)) {
  console.error(`Ya existe ${dest}`);
  process.exit(1);
}
const COOKIE_GENERICO = 'sessionCookieName("generico")';
const middleware = readFileSync(path.join(src, "middleware.ts"), "utf8");
if (!middleware.includes(COOKIE_GENERICO)) {
  console.error(`No encontré ${COOKIE_GENERICO} en ${path.join(src, "middleware.ts")}`);
  process.exit(1);
}
const skip = new Set(["node_modules", ".next", ".data", "next-env.d.ts", "tsconfig.tsbuildinfo"]);
// Ningún archivo de entorno (.env, .env.example, .env.<algo>) pasa al nicho nuevo; en el genérico no se leen ni se tocan.
cpSync(src, dest, {
  recursive: true,
  filter: (p) => !skip.has(path.basename(p)) && !path.basename(p).startsWith(".env"),
});

const pkgPath = path.join(dest, "package.json");
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
pkg.name = `capausuario_nicho_${nombre}`;
pkg.scripts.dev = `next dev -p ${puerto}`;
pkg.scripts.start = `next start -p ${puerto}`;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

// La cookie de sesión del middleware debe coincidir con `pack.id` del nicho nuevo (cada SaaS tiene la suya).
// El montaje de @capabase/estructura (rutas comunes, marco, matcher y destino /entrar) llega con la copia del genérico.
writeFileSync(path.join(dest, "middleware.ts"), middleware.replaceAll(COOKIE_GENERICO, `sessionCookieName("${nombre}")`));

writeFileSync(
  path.join(dest, "lib", "pack.ts"),
  `/**
 * Pack del nicho "${nombre}". Describe el dominio; el núcleo hace el resto.
 * Referencias: capausuario_nicho_generico/lib/pack.ts (plantillas dinámicas)
 * y capausuario_nicho_juridico/lib/pack.ts (campos, mantenedores, plantilla fija, cotejo).
 */
import type { Pack } from "@capabase/core";

export const pack: Pack = {
  id: "${nombre}",
  name: ${JSON.stringify(producto)},
  branding: {
    productName: ${JSON.stringify(producto)},
    tagline: "Convierte tus documentos en el documento que necesitas",
    jobNoun: { singular: "documento", plural: "documentos" },
    locale: "es-CL",
  },
  // 1. Qué documentos entran (keywords ayudan a clasificarlos)
  documentTypes: [{ id: "fuente", name: "Documento fuente" }],
  // 2. Qué datos se leen (aliases = rótulos con que aparecen; humanReview = siempre confirmar)
  fields: [],
  // 3. Mantenedores (datos que se repiten entre trabajos)
  catalogs: [],
  // 4. Qué documentos salen: mode "fixed" (Word con etiquetas) o "dynamic" (la IA redacta un borrador)
  templates: [
    {
      id: "documento",
      name: "Documento",
      description: "Describe aquí el documento que genera este nicho.",
      category: "Documentos",
      icon: "FileText",
      mode: "dynamic",
      review: "optional",
      sections: ["Introducción", "Desarrollo", "Conclusiones"],
      prompt: "Elabora el documento usando solo la información de las fuentes.",
    },
  ],
  // 5. Reglas de negocio (errores bloquean la aprobación)
  validations: [],
};
`,
);
console.log(`Listo: ${dest}\nSiguiente: pnpm install && pnpm --filter capausuario_nicho_${nombre} dev  (puerto ${puerto})`);
