/**
 * INT-1 · rutas de la tanda C (C1, C2 y C5), entorno node: `fs` sobre el árbol `app/` de los dos nichos y la identidad de
 * los módulos del paquete. Sin red. Datos inventados.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { ListaBienvenida as ListaDelMarco } from "../marco/index";
import { ListaBienvenida as ListaDeBienvenida, PaginaBienvenida } from "../bienvenida/index";
import PaginaDeRuta from "../rutas/bienvenida";

const RAIZ = fileURLToPath(new URL("../../../", import.meta.url));
const PAQUETE = join(RAIZ, "capa_estructura_sass");
const NICHOS = {
  generico: join(RAIZ, "capausuario_nicho_generico", "app"),
  juridico: join(RAIZ, "capausuario_nicho_juridico", "app"),
} as const;

interface Pagina {
  segmentos: string[];
  archivo: string;
}

function paginas(dir: string, base: string[] = []): Pagina[] {
  const salida: Pagina[] = [];
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) salida.push(...paginas(ruta, [...base, nombre]));
    else if (nombre === "page.tsx") salida.push({ segmentos: base.filter((s) => !/^\(.*\)$/.test(s)), archivo: ruta });
  }
  return salida;
}

/** Regla de ruta de la spec: exacto, luego un `[x]`, luego `[...x]` o `[[...x]]`; el primero de cada orden. */
function archivoQueSirve(arbol: Pagina[], ruta: string): string | undefined {
  const partes = ruta.split("?")[0].split("/").filter(Boolean);
  const exacto = arbol.find((p) => p.segmentos.length === partes.length && p.segmentos.every((s, i) => s === partes[i]));
  if (exacto) return exacto.archivo;
  const unTramo = (s: string) => /^\[[^.\]][^\]]*\]$/.test(s);
  const dinamico = arbol.find((p) => p.segmentos.length === partes.length && p.segmentos.every((s, i) => s === partes[i] || unTramo(s)));
  if (dinamico) return dinamico.archivo;
  return arbol.find((p) => {
    const ultimo = p.segmentos[p.segmentos.length - 1] ?? "";
    const prefijo = p.segmentos.slice(0, -1);
    if (!(prefijo.length <= partes.length && prefijo.every((s, i) => s === partes[i]))) return false;
    if (/^\[\.\.\.[^\]]+\]$/.test(ultimo)) return partes.length > prefijo.length;
    return /^\[\[\.\.\.[^\]]+\]\]$/.test(ultimo) && partes.length >= prefijo.length;
  })?.archivo;
}

const COMUNES = [
  "/entrar",
  "/crear-cuenta",
  "/acceso/olvide",
  "/acceso/verificar",
  "/acceso/restablecer",
  "/acceso/invitacion",
  "/bienvenida",
  "/configuracion/perfil",
  "/configuracion/empresa",
  "/configuracion/equipo",
  "/configuracion/seguridad",
  "/configuracion/avisos",
  "/configuracion/plan",
  "/configuracion/privacidad",
  "/avisos",
  "/precios",
  "/plataforma",
  "/plataforma/entrar",
  "/plataforma/alta",
  "/plataforma/empresas",
  "/plataforma/empresas/org_1",
  "/plataforma/planes",
  "/plataforma/cobros",
  "/plataforma/avisos",
  "/plataforma/bitacora",
  "/plataforma/operadores",
];
const PROPIOS_DEL_NICHO = ["/", "/configuracion", "/configuracion/documentos"];
const INICIO = { generico: "/dashboard", juridico: "/inicio" } as const;
const NUEVO = { generico: "/nuevo", juridico: "/operaciones/nueva" } as const;
const leer = (archivo: string) => readFileSync(archivo, "utf8");
const nichos = Object.keys(NICHOS) as Array<keyof typeof NICHOS>;

describe("INT-1 · rutas de la tanda", () => {
  it("C1 · cada destino de la tanda tiene página en los dos nichos", () => {
    for (const nicho of nichos) {
      const arbol = paginas(NICHOS[nicho]);
      const destinos = [...PROPIOS_DEL_NICHO, ...COMUNES, INICIO[nicho], NUEVO[nicho]];
      for (const destino of destinos) {
        expect(archivoQueSirve(arbol, destino), `${nicho}: sin página para ${destino}`).toBeTruthy();
      }
    }
  });

  it("C2 · cada ruta común llega a una pantalla del paquete", () => {
    const exportaciones = (JSON.parse(leer(join(PAQUETE, "package.json"))) as { exports: Record<string, string> }).exports;
    const resolver = (especificador: string): string | undefined => {
      const sub = "." + especificador.slice("@capabase/estructura".length);
      if (exportaciones[sub]) return exportaciones[sub];
      for (const [clave, destino] of Object.entries(exportaciones)) {
        const [antes, despues] = clave.split("*");
        if (clave.includes("*") && sub.startsWith(antes) && sub.endsWith(despues ?? "")) {
          return destino.replace("*", sub.slice(antes.length, sub.length - (despues ?? "").length));
        }
      }
      return undefined;
    };
    const SIN_PANTALLA_DE_RUTA = new Set(["acceso.tsx", "plataforma.tsx"]);

    for (const nicho of nichos) {
      const arbol = paginas(NICHOS[nicho]);
      for (const destino of COMUNES) {
        const archivo = archivoQueSirve(arbol, destino);
        expect(archivo, `${nicho}: sin página para ${destino}`).toBeTruthy();
        const texto = leer(archivo as string);
        const donde = `${nicho} ${destino} (${relative(RAIZ, archivo as string)})`;
        expect(texto, `${donde} no debe llamar notFound`).not.toContain("notFound");
        const especificadores = [...texto.matchAll(/(?:from\s+|import\s+)["'](@capabase\/estructura[^"']*)["']/g)].map((m) => m[1]);
        expect(especificadores.length, `${donde} no importa nada de @capabase/estructura`).toBeGreaterThan(0);
        for (const esp of especificadores) {
          const destinoPaquete = resolver(esp);
          expect(destinoPaquete, `${donde}: ${esp} no está en exports`).toBeTruthy();
          const real = join(PAQUETE, destinoPaquete as string);
          expect(existsSync(real), `${donde}: ${esp} apunta a ${destinoPaquete}, que no existe`).toBe(true);
          expect(real.startsWith(join(PAQUETE, "src"))).toBe(true);
          const relativo = relative(join(PAQUETE, "src", "rutas"), real);
          if (!relativo.startsWith("..") && !SIN_PANTALLA_DE_RUTA.has(relativo)) {
            expect(leer(real), `${relative(RAIZ, real)} sigue siendo un punto de montaje vacío (notFound)`).not.toContain("notFound");
          }
        }
      }
    }
  });

  it("C5 · inicio, lista, bienvenida y soporte calzan en cada nicho", () => {
    const valor = (texto: string, clave: string): string | undefined =>
      new RegExp(`${clave}\\s*[=:]\\s*\\{?\\s*"([^"]*)"`).exec(texto)?.[1];

    for (const nicho of nichos) {
      const app = NICHOS[nicho];
      const arbol = paginas(app);
      const I = valor(leer(join(app, "entrar", "page.tsx")), "hrefInicio");
      const N = valor(leer(join(app, "bienvenida", "page.tsx")), "hrefNuevoTrabajo");
      // (a)
      expect(I, `${nicho}: inicio`).toBe(INICIO[nicho]);
      expect(N, `${nicho}: nuevo trabajo`).toBe(NUEVO[nicho]);
      // (b)
      for (const ruta of ["crear-cuenta/page.tsx", "acceso/[...ruta]/page.tsx", "bienvenida/page.tsx", "plataforma/[[...ruta]]/page.tsx"]) {
        expect(valor(leer(join(app, ...ruta.split("/"))), "hrefInicio"), `${nicho}: hrefInicio de ${ruta}`).toBe(I);
      }
      // (c)
      const inicio = archivoQueSirve(arbol, I as string) as string;
      expect(inicio, `${nicho}: página de ${I}`).toBeTruthy();
      expect(relative(app, inicio).startsWith("(app)"), `${nicho}: el inicio va bajo app/(app)/`).toBe(true);
      const textoInicio = leer(inicio);
      expect(textoInicio).toContain("<ListaBienvenida");
      expect(textoInicio).toContain(`hrefNuevoTrabajo="${N}"`);
      expect(leer(join(app, "(app)", "layout.tsx"))).toContain("<FranjaCuenta");
      // (d)
      expect(archivoQueSirve(arbol, N as string), `${nicho}: página de ${N}`).toBeTruthy();
    }

    // (e) la lista del marco es la de RF-37
    expect(ListaDelMarco).toBe(ListaDeBienvenida);
    // (f) la ruta /bienvenida monta la pantalla de RF-37
    expect(PaginaDeRuta).toBe(PaginaBienvenida);
  });
});
