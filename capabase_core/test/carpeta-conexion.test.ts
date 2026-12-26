/**
 * Tarea 67 · bloque 2 · RF-77 · conexión de la carpeta por empresa (C7 a C14), por el handler y con `fetch` simulado:
 * sin red. Tokens y datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import PizZip from "pizzip";
import { decryptSecret } from "../src/plataforma/totp";
import { entrarComoOperador } from "./ayudantes/operador";
import { APP_URL, CARPETA, CLAVE_CARPETA, type MundoCarpeta, limpiarMundos, mundoConSimulador } from "./carpeta-contrato.test";

afterEach(async () => {
  vi.restoreAllMocks();
  await limpiarMundos();
});

const iniciar = (m: MundoCarpeta, carpeta = CARPETA, proveedor = "onedrive") => m.llamar("POST", "carpeta/conectar", { cookie: m.admin, body: { proveedor, carpeta } });
const vuelta = (m: MundoCarpeta, state: string, extra = "") => m.llamar("GET", `carpeta/vuelta?code=cod-prueba&state=${encodeURIComponent(state)}`, { cookie: [m.admin, extra].filter(Boolean).join("; ") });

describe("RF-77 · conexión de la carpeta", () => {
  it("C7 · sin variables, interna y conectar da 404", async () => {
    const { m, sim } = await mundoConSimulador([]);
    vi.stubEnv("CAPABASE_CLAVE_CIFRADO", "");
    expect(await m.ok("GET", "carpeta", { cookie: m.admin })).toMatchObject({ proveedor: "interna", estado: null, disponibles: [] });
    expect((await iniciar(m)).status).toBe(404);
    expect(await m.conexiones()).toEqual([]);
    expect(sim.peticiones).toEqual([]);
  });

  it("C8 · conectar arma la autorización con PKCE", async () => {
    const { m } = await mundoConSimulador();
    const res = await iniciar(m);
    expect(res.status).toBe(200);
    const { url } = await res.json();
    expect(url.startsWith("https://login.microsoftonline.com/common/oauth2/v2.0/authorize?")).toBe(true);
    const q = new URL(url).searchParams;
    expect(q.get("scope")).toBe("offline_access Files.ReadWrite");
    expect(q.get("state")).toBeTruthy();
    expect(q.get("code_challenge")).toBeTruthy();
    expect(q.get("code_challenge_method")).toBe("S256");
    expect(q.get("redirect_uri")).toBe(`${APP_URL}/api/carpeta/vuelta`);
    expect((await m.ok("GET", "carpeta", { cookie: m.admin })).disponibles).toEqual(["onedrive"]);
    expect((await m.conexiones()).filter((c) => c.credencial)).toEqual([]);
    for (const vacia of ["", "   "]) {
      const mal = await iniciar(m, vacia);
      expect(mal.status).toBe(400);
      expect(await mal.json()).toMatchObject({ error: "Escribe el nombre de la carpeta." });
    }
  });

  it("C9 · la vuelta guarda la credencial cifrada", async () => {
    const { m, sim } = await mundoConSimulador();
    await m.conectar("onedrive");
    const registros = await m.conexiones();
    expect(registros).toHaveLength(1);
    expect(registros[0]).toMatchObject({ proveedor: "onedrive", estado: "conectada", carpeta: CARPETA, conectadaPor: "admin@ejemplo.cl" });
    expect(JSON.stringify(registros[0])).not.toContain("rt-prueba-1");
    expect(decryptSecret(registros[0].credencial, CLAVE_CARPETA).toString("utf8")).toContain("rt-prueba-1");
    expect(sim.buscar(CARPETA)?.carpeta).toBe(true);
  });

  it("C10 · un state ajeno o vencido no conecta", async () => {
    const { m, sim } = await mundoConSimulador();
    const res = await iniciar(m);
    expect(res.status).toBe(200);
    const extra = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const state = new URL((await res.json()).url).searchParams.get("state")!;
    const antes = await m.conexiones();
    const comprobar = async (s: string) => {
      const r = await vuelta(m, s, extra);
      expect(r.status).toBe(303);
      expect(r.headers.get("Location")).toMatch(/\/configuracion\/empresa\?carpeta=error$/);
      expect(sim.peticiones.filter((p) => p.url.endsWith("/token"))).toEqual([]);
      expect(await m.conexiones()).toEqual(antes);
    };
    await comprobar(`${state}x`);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 11 * 60_000);
    await comprobar(state);
  });

  it("C11 · solo un admin", async () => {
    const { m, sim } = await mundoConSimulador();
    vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@ejemplo.cl", nombre: "Operador Prueba" });
    const imp = await m.llamar("POST", `plataforma/orgs/${m.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisión de prueba" } });
    expect(imp.status).toBeLessThan(300);
    const soporte = (imp.headers.get("set-cookie") ?? "").split(";")[0];
    const rutas: Array<[string, string, unknown?]> = [
      ["GET", "carpeta"],
      ["POST", "carpeta/conectar", { proveedor: "onedrive", carpeta: CARPETA }],
      ["GET", "carpeta/vuelta?code=cod-prueba&state=inventado"],
      ["DELETE", "carpeta"],
    ];
    const obtenido: string[] = [];
    for (const [quien, cookie] of [["editor", m.editor], ["lector", m.lector], ["soporte", soporte], ["sin sesión", ""]]) {
      for (const [metodo, ruta, body] of rutas) obtenido.push(`${quien} ${metodo} ${ruta.split("?")[0]} ${(await m.llamar(metodo, ruta, { cookie, body })).status}`);
    }
    const esperado = ["editor", "lector", "soporte", "sin sesión"].flatMap((quien) => rutas.map(([metodo, ruta]) => `${quien} ${metodo} ${ruta.split("?")[0]} ${quien === "sin sesión" ? 401 : 403}`));
    expect(obtenido).toEqual(esperado);
    expect(await m.conexiones()).toEqual([]);
    expect(sim.peticiones).toEqual([]);
  });

  it("C12 · la credencial nunca se muestra", async () => {
    const consola = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => undefined));
    const { m } = await mundoConSimulador();
    await m.conectar("onedrive");
    const res = await m.llamar("GET", "carpeta", { cookie: m.admin });
    expect(res.status).toBe(200);
    const cuerpo = await res.text();
    const estado = JSON.parse(cuerpo);
    expect(estado).toMatchObject({ proveedor: "onedrive", estado: "conectada", carpeta: CARPETA, conectadaPor: "admin@ejemplo.cl" });
    expect(estado.conectadaEn).toBeTruthy();
    expect(estado).not.toHaveProperty("credencial");

    const exp = await m.llamar("GET", "org/export", { cookie: m.admin });
    expect(exp.status).toBe(200);
    const zip = new PizZip(Buffer.from(await exp.arrayBuffer()));
    const entradas = Object.keys(zip.files)
      .filter((n) => !zip.files[n].dir)
      .map((n) => `${n}\n${zip.file(n)!.asNodeBuffer().toString("utf8")}`);
    expect(entradas.length).toBeGreaterThan(0);
    const todo = [cuerpo, ...entradas, JSON.stringify(await m.bitacora()), JSON.stringify(consola.map((c) => c.mock.calls.map((a) => a.map(String))))].join("\n");
    expect(todo).not.toContain("rt-prueba-1");
  });

  it("C13 · desconectar vuelve a la interna", async () => {
    const { m, sim } = await mundoConSimulador();
    await m.conectar("onedrive");
    expect((await m.llamar("DELETE", "carpeta", { cookie: m.admin })).status).toBe(200);
    expect(await m.conexiones()).toEqual([]);
    expect((await m.ok("GET", "carpeta", { cookie: m.admin })).proveedor).toBe("interna");
    sim.peticiones.length = 0;
    const g = await m.generado();
    expect(g.outputs[0].deliveredTo).toBeTruthy();
    expect(await m.leerArchivo(g.outputs[0].deliveredTo!)).not.toBeNull();
    expect(sim.peticiones).toEqual([]);
  });

  it("C14 · la baja de la empresa borra la conexión", async () => {
    const { m, sim } = await mundoConSimulador();
    await m.conectar("onedrive");
    const g = await m.generado();
    expect(g.outputs[0].deliveredIn).toBe("onedrive");
    expect(await m.conexiones()).toHaveLength(1);
    sim.peticiones.length = 0;
    await m.ok("DELETE", "org", { cookie: m.admin, body: { confirmacion: "Empresa Prueba" } });
    expect(await m.conexiones()).toEqual([]);
    expect(sim.peticiones).toEqual([]);
  });
});
