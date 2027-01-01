/**
 * #64 · RF-55 · textos de partida, páginas públicas y enlaces en el nicho jurídico (C27 a C29).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "./middleware";
import { pack } from "./lib/pack";

function leer(...partes: string[]): string {
  const ruta = path.join(__dirname, ...partes);
  expect(existsSync(ruta), `falta ${partes.join("/")}`).toBe(true);
  return readFileSync(ruta, "utf8");
}

/** Todos los textos de un objeto, a cualquier profundidad */
function textos(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (v && typeof v === "object") return Object.values(v).flatMap(textos);
  return [];
}

describe("RF-55 · términos y privacidad en el jurídico", () => {
  it("C27 · textos de partida en borrador", () => {
    const legal = pack.legal;
    expect(legal, "pack.legal").toBeDefined();
    const l = legal!;
    expect(l.preliminar).toBe(true);
    expect(l.version.trim()).not.toBe("");
    expect(l.fecha).toBe("2026-12-29");
    for (const documento of [l.terminos, l.privacidad]) {
      expect(documento.length).toBeGreaterThanOrEqual(1);
      const unido = textos(documento).join("\n");
      for (const dato of ["Razón social: ______", "RUT: ______", "Domicilio: ______"]) expect(unido).toContain(dato);
      for (const signo of ["!", "¡"]) expect(unido.includes(signo), signo).toBe(false);
      expect(unido).not.toMatch(/\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Llama|Copilot|DeepSeek)\b/i);
    }
  });

  it("C28 · páginas de términos y privacidad públicas", () => {
    const intercepta = (ruta: string) => unstable_doesMiddlewareMatch({ config, url: `http://localhost${ruta}` });
    expect(intercepta("/terminos")).toBe(false);
    expect(intercepta("/privacidad")).toBe(false);
    expect(intercepta("/inicio")).toBe(true);
  });

  it("C29 · enlaces desde el pie, crear cuenta, invitación y contacto", () => {
    for (const documento of ["terminos", "privacidad"]) {
      const pagina = leer("app", documento, "page.tsx");
      expect(pagina).toMatch(/from\s+["']@capabase\/estructura\/rutas\/condiciones["']/);
      expect(pagina).toContain("pack.legal");
    }
    for (const archivo of ["crear-cuenta/page.tsx", "entrar/page.tsx", "acceso/[...ruta]/page.tsx", "precios/page.tsx", "page.tsx", "contacto/page.tsx"]) {
      const pagina = leer("app", ...archivo.split("/"));
      expect(pagina, archivo).toContain('hrefTerminos="/terminos"');
      expect(pagina, archivo).toContain('hrefPrivacidad="/privacidad"');
    }
  });
});

/**
 * Tarea 89 · propuesta completa de los textos legales (versión 0.2, en borrador).
 */
const secciones = (documento: "terminos" | "privacidad") => pack.legal![documento];

/** Los párrafos unidos de la sección con ese título, que tiene que existir */
function parrafosDe(documento: "terminos" | "privacidad", titulo: string): string {
  const seccion = secciones(documento).find((s) => s.titulo === titulo);
  expect(seccion, `falta la sección «${titulo}»`).toBeDefined();
  return textos(seccion).join("\n");
}

describe("tarea 89 · textos legales del jurídico", () => {
  it("C1 · versión 0.2 en borrador", () => {
    const { version, fecha, preliminar } = pack.legal!;
    expect({ version, fecha, preliminar }).toEqual({ version: "0.2", fecha: "2026-12-29", preliminar: true });
  });

  it("C2 · secciones en orden", () => {
    expect(secciones("terminos").map((s) => s.titulo)).toEqual([
      "Quién presta el servicio",
      "Qué es el servicio",
      "Qué no hace el servicio",
      "Tu revisión y tu aprobación",
      "Cuentas y accesos",
      "Uso permitido",
      "Período de prueba",
      "Planes, precios y pagos",
      "Cambiar o cancelar tu plan",
      "Atraso en el pago",
      "Devoluciones",
      "Suspensión y término por nuestra parte",
      "Baja de la cuenta",
      "Tus datos y tus documentos son tuyos",
      "Encargo de tratamiento de datos personales",
      "Confidencialidad y secreto profesional",
      "Disponibilidad y responsabilidad",
      "Cambios a estos términos",
      "Ley aplicable y contacto",
    ]);
    expect(secciones("privacidad").map((s) => s.titulo)).toEqual([
      "Quién trata tus datos",
      "Qué datos guardamos",
      "Para qué los usamos",
      "Quién más los procesa",
      "Datos fuera de Chile",
      "Cómo los protegemos",
      "Cuánto tiempo los guardamos",
      "Qué pasa si das de baja la cuenta",
      "Tus derechos",
      "Cookies",
      "Cambios a esta política",
    ]);
  });

  it("C3 · datos en blanco y sin proveedores", () => {
    const proveedores =
      /\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Copilot|DeepSeek|Railway|Postgres|Supabase|AWS|Amazon|Cloudflare|Brevo|Sentry|Flow|Mercado ?Pago|Lemon ?Squeezy|Doppler)\b/i;
    for (const documento of ["terminos", "privacidad"] as const) {
      const unido = textos(secciones(documento)).join("\n");
      for (const dato of ["Razón social", "RUT", "Domicilio", "Representante legal", "Correo de contacto"]) {
        expect(unido, documento).toContain(`${dato}: ______`);
      }
      for (const signo of ["!", "¡"]) expect(unido.includes(signo), `${documento}: ${signo}`).toBe(false);
      expect(unido, documento).not.toMatch(proveedores);
    }
  });

  it("C6 · atraso en el pago calza con la morosidad", () => {
    const fuente = leer("..", "capabase_core", "src", "cobro", "morosidad.ts");
    const gracia = Number(/^const DIAS_GRACIA = (\d+);/m.exec(fuente)?.[1]);
    const avisos = (/^const DIAS_AVISO = \[([\d, ]+)\];/m.exec(fuente)?.[1] ?? "").split(",").map(Number);
    expect(gracia).toBe(10);
    expect(avisos).toEqual([7, 3]);
    const atraso = parrafosDe("terminos", "Atraso en el pago");
    const [ultimo, primero] = avisos;
    expect(atraso).toContain(`ese mismo día, a los ${primero} días y a los ${ultimo} días`);
    expect(atraso).toContain(`Durante ${gracia} días`);
  });

  it("C7 · la versión nueva pide aceptar otra vez", () => {
    expect(pack.legal!.version).not.toBe("0.1");
  });

  it("C12 · compromiso de privacidad con el ingreso de soporte", () => {
    const fuente = leer("components", "app", "privacidad.tsx");
    const primero = /<li>([\s\S]*?)<\/li>/.exec(fuente)?.[1].trim();
    expect(primero).toBe(
      "Tus documentos y los datos de tus clientes son tuyos: ningún otro estudio los ve. Si nuestro soporte necesita entrar, lo hace en solo lectura y te avisamos.",
    );
    expect(fuente).not.toContain("solo los ve tu estudio");
  });
});
