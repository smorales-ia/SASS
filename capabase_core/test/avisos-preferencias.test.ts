/**
 * RF-27 · preferencias de avisos por correo. C12 se mide con la matriz de aislamiento (`aislamiento.test.ts` y
 * `casos-preferencias.ts`) y C15 con un comando (ver 02-pruebas.md).
 */
import { describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { Avisos } from "../src/avisos/avisos";
import { catalogoAvisos as catalogoTipado } from "../src/avisos/catalogo";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { correoCon } from "./ayudantes/correos";

const catalogoAvisos = catalogoTipado as unknown as Record<string, { destinatarios: string; canales: string[]; apagable: boolean }>;

const ITEMS_19 = [
  "bienvenida",
  "verificar_correo",
  "invitacion",
  "recuperar_contrasena",
  "contrasena_cambiada",
  "bienvenida_recordatorio",
  "prueba_por_terminar",
  "prueba_terminada",
  "pago_recibido",
  "pago_fallido",
  "cuenta_suspendida",
  "cuenta_reactivada",
  "cuota_80",
  "cuota_100",
  "trabajo_listo",
  "soporte_ingreso",
  "segundo_factor_quitado",
  "segundo_factor_desactivado",
  "codigos_respaldo_nuevos",
  "vencimiento_proximo",
  "resumen_mensual",
  "carpeta_vencida",
  "carpeta_vigilada",
  "resumen_noche",
];
const BLOQUEADOS = ["verificar_correo", "recuperar_contrasena", "contrasena_cambiada", "invitacion", "pago_recibido", "pago_fallido", "prueba_terminada", "cuenta_suspendida", "cuenta_reactivada", "soporte_ingreso", "segundo_factor_quitado", "segundo_factor_desactivado", "codigos_respaldo_nuevos"];
const APAGABLES = ["bienvenida", "bienvenida_recordatorio", "prueba_por_terminar", "cuota_80", "cuota_100", "trabajo_listo", "vencimiento_proximo", "resumen_mensual", "carpeta_vencida", "carpeta_vigilada", "resumen_noche"];

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
type Item = { evento: string; correo: boolean; bloqueado: boolean };

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function entrar(h: Handlers, email: string): Promise<string> {
  const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
  expect(res.status).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

interface Mundo {
  store: MemoryStore;
  h: Handlers;
  c: Record<"admin1" | "admin2" | "editor" | "lector" | "otro", string>;
}

async function armar(): Promise<Mundo> {
  vi.stubEnv("CORREO_PROVEEDOR", "");
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "prefs-"));
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir, store, storage: new LocalStorage(path.join(dataDir, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Handlers;
  const reg = (orgName: string, email: string) => llamar(h, "POST", "auth/register", { body: { orgName, name: email.split("@")[0], email, password: "secreta123" } });
  expect((await reg("Empresa Prueba", "admin1@prueba.test")).status).toBe(201);
  expect((await reg("Otra Empresa", "otro@prueba.test")).status).toBe(201);
  const a1 = (await store.collection<any>("users").find()).find((x) => x.email === "admin1@prueba.test");
  const passwordHash = await hashPassword("secreta123");
  for (const [email, role] of [["admin2@prueba.test", "admin"], ["editor@prueba.test", "editor"], ["lector@prueba.test", "lector"]]) {
    await store.collection<any>("users").insert({ id: `usr_${email.split("@")[0]}`, orgId: a1.orgId, email, name: email.split("@")[0], role, passwordHash, createdAt: new Date().toISOString() });
  }
  const c = {
    admin1: await entrar(h, "admin1@prueba.test"),
    admin2: await entrar(h, "admin2@prueba.test"),
    editor: await entrar(h, "editor@prueba.test"),
    lector: await entrar(h, "lector@prueba.test"),
    otro: await entrar(h, "otro@prueba.test"),
  };
  return { store, h, c };
}

const getPrefs = async (m: Mundo, cookie: string) => {
  const res = await llamar(m.h, "GET", "notifications/preferences", { cookie });
  expect(res.status).toBe(200);
  return ((await res.json()) as { items: Item[] }).items;
};
const putPrefs = async (m: Mundo, cookie: string, body: unknown) => {
  const res = await llamar(m.h, "PUT", "notifications/preferences", { cookie, body });
  expect(res.status).toBe(200);
  return ((await res.json()) as { items: Item[] }).items;
};
const userDe = async (m: Mundo, email: string) => (await m.store.collection<any>("users").find()).find((x) => x.email === email);
const por = (items: Item[], e: string) => items.find((i) => i.evento === e)!;

describe("RF-27 · preferencias de avisos", () => {
  it("C1 · GET lista los eventos con lo que se puede apagar", async () => {
    const m = await armar();
    const items = await getPrefs(m, m.c.admin1);
    const delCatalogo = Object.keys(catalogoAvisos).filter((e) => catalogoAvisos[e].canales.includes("correo") && catalogoAvisos[e].destinatarios !== "operadores");
    expect(items.map((i) => i.evento)).toEqual(delCatalogo);
    expect([...items.map((i) => i.evento)].sort()).toEqual([...ITEMS_19].sort());
    for (const i of items) {
      expect(i.correo, i.evento).toBe(true);
      expect(i.bloqueado, i.evento).toBe(BLOQUEADOS.includes(i.evento));
      expect(i.bloqueado, i.evento).toBe(!catalogoAvisos[i.evento].apagable);
    }
    // sin cuentas a mano (RO-99): cada item ya se compara con BLOQUEADOS arriba; aquí, que haya de los dos grupos
    expect(items.some((i) => i.bloqueado)).toBe(true);
    expect(items.some((i) => !i.bloqueado)).toBe(true); // #67 RF-80, resumen_noche
    // C14 de #66 RF-74: llega por omisión y cada admin puede apagarlo
    expect(items.find((i) => i.evento === "resumen_mensual")).toEqual({ evento: "resumen_mensual", correo: true, bloqueado: false });
    expect(items.some((i) => i.evento === "operador_pago_manual")).toBe(false);
  });

  it("C2 · apagar un evento por correo", async () => {
    const m = await armar();
    const items = await putPrefs(m, m.c.admin1, { correo: { trabajo_listo: false } });
    expect(por(items, "trabajo_listo").correo).toBe(false);
    expect(await getPrefs(m, m.c.admin1)).toEqual(items);
    expect((await userDe(m, "admin1@prueba.test")).preferenciasAvisos.trabajo_listo).toBe(false);
  });

  it("C3 · un PUT solo cambia los eventos que nombra", async () => {
    const m = await armar();
    await putPrefs(m, m.c.admin1, { correo: { trabajo_listo: false } });
    const tras1 = await putPrefs(m, m.c.admin1, { correo: { cuota_80: false } });
    expect(por(tras1, "trabajo_listo").correo).toBe(false);
    expect(por(tras1, "cuota_80").correo).toBe(false);
    const tras2 = await putPrefs(m, m.c.admin1, { correo: { trabajo_listo: true } });
    expect(por(tras2, "trabajo_listo").correo).toBe(true);
    expect(por(tras2, "cuota_80").correo).toBe(false);
  });

  it("C4 · los de seguridad y cobro no se apagan", async () => {
    const m = await armar();
    const body = { correo: Object.fromEntries(BLOQUEADOS.map((e) => [e, false])) };
    const items = await putPrefs(m, m.c.admin1, body);
    for (const e of BLOQUEADOS) {
      expect(por(items, e).correo, e).toBe(true);
      expect(por(items, e).bloqueado, e).toBe(true);
    }
    const guardadas = (await userDe(m, "admin1@prueba.test")).preferenciasAvisos ?? {};
    for (const e of BLOQUEADOS) expect(guardadas[e], e).not.toBe(false);
  });

  it("C5 · lo que no es un evento de la lista ni un booleano se ignora", async () => {
    const m = await armar();
    const base = await getPrefs(m, m.c.admin1);
    const a = await putPrefs(m, m.c.admin1, { correo: { evento_inexistente: false, trabajo_listo: "no", operador_pago_manual: false } });
    const b = await putPrefs(m, m.c.admin1, {});
    const c = await putPrefs(m, m.c.admin1, { correo: "nada" });
    for (const items of [a, b, c]) expect(items).toEqual(base);
    const guardadas = (await userDe(m, "admin1@prueba.test")).preferenciasAvisos ?? {};
    for (const k of ["evento_inexistente", "trabajo_listo", "operador_pago_manual"]) expect(Object.keys(guardadas)).not.toContain(k);
  });

  it("C6 · la preferencia es de cada persona", async () => {
    const m = await armar();
    await putPrefs(m, m.c.admin1, { correo: { trabajo_listo: false } });
    expect(por(await getPrefs(m, m.c.admin1), "trabajo_listo").correo).toBe(false); // gemelo de presencia
    const antes = [await userDe(m, "admin2@prueba.test"), await userDe(m, "otro@prueba.test")];
    expect(por(await getPrefs(m, m.c.admin2), "trabajo_listo").correo).toBe(true);
    expect(por(await getPrefs(m, m.c.otro), "trabajo_listo").correo).toBe(true);
    expect([await userDe(m, "admin2@prueba.test"), await userDe(m, "otro@prueba.test")]).toEqual(antes);
  });

  it("C9 · editor y lector eligen sus avisos", async () => {
    const m = await armar();
    for (const cookie of [m.c.editor, m.c.lector]) {
      expect((await getPrefs(m, cookie)).map((i) => i.evento).sort()).toEqual([...ITEMS_19].sort());
      const items = await putPrefs(m, cookie, { correo: { trabajo_listo: false } });
      expect(por(items, "trabajo_listo").correo).toBe(false);
      expect(por(await getPrefs(m, cookie), "trabajo_listo").correo).toBe(false);
    }
  });

  it("C10 · sin sesión responde 401", async () => {
    const m = await armar();
    const antes = await m.store.collection<any>("users").find();
    const g = await llamar(m.h, "GET", "notifications/preferences");
    const p = await llamar(m.h, "PUT", "notifications/preferences", { body: { correo: { trabajo_listo: false } } });
    for (const res of [g, p]) {
      expect(res.status).toBe(401);
      expect((await res.json()).error).toBe("Tu sesión terminó. Vuelve a entrar.");
    }
    expect(await m.store.collection<any>("users").find()).toEqual(antes);
  });

  it("C11 · las rutas de preferencias están en RUTAS con sesión", () => {
    for (const metodo of ["GET", "PUT"]) {
      const r = RUTAS.find((x) => x.metodo === metodo && x.patron === "notifications/preferences");
      expect(r, metodo).toBeDefined();
      expect(r!.sesion).toBe(true);
      expect(r!.operador).toBeFalsy();
    }
  });

  it("C13 · GET team no muestra las preferencias de nadie", async () => {
    const m = await armar();
    await putPrefs(m, m.c.admin1, { correo: { trabajo_listo: false } });
    await putPrefs(m, m.c.editor, { correo: { cuota_80: false } });
    expect((await userDe(m, "editor@prueba.test")).preferenciasAvisos.cuota_80).toBe(false); // gemelo de presencia
    for (const cookie of [m.c.admin1, m.c.editor]) {
      const res = await llamar(m.h, "GET", "team", { cookie });
      expect(res.status).toBe(200);
      expect(JSON.stringify(await res.json())).not.toContain("preferenciasAvisos");
    }
  });

  it("C14 · apagable de cada evento según la regla única", () => {
    // sin el total a mano (RO-99): la regla se comprueba evento por evento y contra APAGABLES; esta presencia evita un barrido vacío
    expect(Object.keys(catalogoAvisos)).toContain("operador_cobro_vencido"); // #92
    for (const e of Object.keys(catalogoAvisos)) expect(catalogoAvisos[e].apagable, e).toBe(APAGABLES.includes(e));
    expect(Object.keys(catalogoAvisos).filter((e) => catalogoAvisos[e].apagable).sort()).toEqual([...APAGABLES].sort());
  });
});

describe("RF-27 · emitir respeta la preferencia", () => {
  async function armarEmision(prefs: Record<string, boolean>) {
    const store = new MemoryStore();
    const base = { passwordHash: "x", createdAt: "2026-12-01T00:00:00.000Z" };
    await store.collection<any>("orgs").insert({ id: "org_a", name: "Empresa Prueba", packId: "demo", settings: {}, createdAt: base.createdAt });
    await store.collection<any>("users").insert({ id: "usr_admin1", orgId: "org_a", email: "admin1@prueba.test", name: "Admin Uno", role: "admin", preferenciasAvisos: prefs, ...base });
    await store.collection<any>("users").insert({ id: "usr_admin2", orgId: "org_a", email: "admin2@prueba.test", name: "Admin Dos", role: "admin", ...base });
    const enviar = vi.fn(async (_m: { para: string; asunto: string; texto: string; html: string }) => undefined);
    const avisos = new Avisos({ store, correo: { proveedor: "consola", enviar }, catalogo: catalogoTipado, producto: "Producto Prueba" });
    return { store, avisos, enviar };
  }

  it("C7 · emitir no crea el correo que la persona apagó", async () => {
    const { store, avisos, enviar } = await armarEmision({ cuota_80: false });
    await avisos.emitir("cuota_80", { orgId: "org_a", periodo: "2026-12", empresa: "Empresa Prueba", usados: "24", limite: "30", plan: "Inicial", porcentaje: "80", enlace: "https://app.prueba.test/cuenta" });
    const regs = await store.collection<any>("avisos").find();
    expect(regs).toHaveLength(3);
    expect(regs.filter((r) => r.canal === "app").map((r) => r.uid).sort()).toEqual(["usr_admin1", "usr_admin2"]);
    expect(regs.filter((r) => r.canal === "correo").map((r) => r.uid)).toEqual(["usr_admin2"]);
    expect(enviar).toHaveBeenCalledTimes(1);
    const enviados = enviar.mock.calls.map((c) => c[0]);
    expect(correoCon(enviados, { asunto: "Usaste el 80 % de tu plan este mes", para: "admin2@prueba.test" }).para).toBe("admin2@prueba.test");
  });

  it("C8 · un evento que no se apaga sale igual por correo", async () => {
    const { store, avisos, enviar } = await armarEmision({ pago_fallido: false });
    await avisos.emitir("pago_fallido", { orgId: "org_a", periodo: "2026-12", empresa: "Empresa Prueba", plan: "Inicial", motivo: "tarjeta rechazada", fecha: "10-12-2026", enlace: "https://app.prueba.test/cuenta" });
    const regs = await store.collection<any>("avisos").find();
    expect(regs).toHaveLength(4);
    expect(regs.filter((r) => r.canal === "correo").map((r) => r.uid).sort()).toEqual(["usr_admin1", "usr_admin2"]);
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(enviar.mock.calls.map((c) => c[0].para)).toContain("admin1@prueba.test");
  });
});
