/**
 * RF-29 · catálogo de eventos de aviso. El módulo de avisos se arma en la prueba con
 * `new Avisos({ store, correo, catalogo, producto })` (contrato fijado en 02-pruebas.md). C12 es un comando.
 */
import { describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { Avisos } from "../src/avisos/avisos";
import { catalogoAvisos as catalogoTipado } from "../src/avisos/catalogo";
import { TEXTOS_AVISOS as textosTipado } from "../src/avisos/textos";
import type { Pack } from "../src/types";
import { correoCon } from "./ayudantes/correos";

type Entrada = { destinatarios: string; canales: string[]; apagable: boolean; asunto: string; cuerpo: string };
const catalogoAvisos = catalogoTipado as unknown as Record<string, Entrada>;
const TEXTOS_AVISOS = textosTipado as unknown as Record<string, { asunto: string; cuerpo: string }>;

const EVENTOS = [
  "bienvenida",
  "bienvenida_recordatorio",
  "carpeta_vencida",
  "carpeta_vigilada",
  "codigos_respaldo_nuevos",
  "contrasena_cambiada",
  "cuenta_reactivada",
  "cuenta_suspendida",
  "cuota_100",
  "cuota_80",
  "invitacion",
  "operador_cobro_vencido",
  "operador_pago_devuelto",
  "operador_pago_manual",
  "operador_pago_sin_plan",
  "operador_respaldo_atrasado",
  "pago_fallido",
  "pago_recibido",
  "prueba_por_terminar",
  "prueba_terminada",
  "recuperar_contrasena",
  "resumen_mensual",
  "resumen_noche",
  "segundo_factor_desactivado",
  "segundo_factor_quitado",
  "soporte_ingreso",
  "trabajo_listo",
  "vencimiento_proximo",
  "verificar_correo",
];
const APAGABLES = ["bienvenida", "bienvenida_recordatorio", "prueba_por_terminar", "cuota_80", "cuota_100", "trabajo_listo", "vencimiento_proximo", "resumen_mensual", "carpeta_vencida", "carpeta_vigilada", "resumen_noche"];
const SOLO_CORREO = ["verificar_correo", "recuperar_contrasena", "invitacion", "operador_pago_manual", "operador_pago_sin_plan", "operador_pago_devuelto", "operador_cobro_vencido", "segundo_factor_quitado", "segundo_factor_desactivado", "codigos_respaldo_nuevos", "operador_respaldo_atrasado", "resumen_mensual", "resumen_noche"];

const A ="org_a_prueba";
const B = "org_b_prueba";
const E = "usr_editor1";
const F = "usr_editor_b";

async function sembrar() {
  const store = new MemoryStore();
  const users = store.collection<any>("users");
  const base = { passwordHash: "x", createdAt: "2026-12-01T00:00:00.000Z" };
  await store.collection<any>("orgs").insert({ id: A, name: "Empresa Prueba", packId: "demo", settings: {}, createdAt: base.createdAt });
  await store.collection<any>("orgs").insert({ id: B, name: "Otra Empresa", packId: "demo", settings: {}, createdAt: base.createdAt });
  await users.insert({ id: "usr_admin1", orgId: A, email: "admin1@prueba.test", name: "Admin Uno", role: "admin", ...base });
  await users.insert({ id: E, orgId: A, email: "editor1@prueba.test", name: "Editor Uno", role: "editor", ...base });
  await users.insert({ id: F, orgId: B, email: "editor.b@prueba.test", name: "Editor B", role: "editor", ...base });
  const enviar = vi.fn(async (_m: { para: string; asunto: string; texto: string; html: string }) => undefined);
  const avisos = new Avisos({ store, correo: { proveedor: "consola", enviar }, catalogo: catalogoTipado, producto: "Producto Prueba" });
  return { store, avisos, enviar };
}

describe("RF-29 · catálogo de eventos", () => {
  it("C1 · el catálogo trae los 27 eventos (#67 RF-77, carpeta_vencida, y RF-78, carpeta_vigilada; RF-30, los dos de #63, los cuatro de #64 y los de #66 RF-72 y RF-74)", () => {
    expect(Object.keys(catalogoAvisos).sort()).toEqual(EVENTOS);
  });

  it("C14 · resumen_mensual va a los admins, solo correo y apagable (#66 RF-74)", () => {
    expect(catalogoAvisos.resumen_mensual).toMatchObject({ destinatarios: "admins", canales: ["correo"], apagable: true, asunto: "Tu resumen mensual" });
  });

  it("C2 · destinatarios según la columna A quién", () => {
    const usuario = ["vencimiento_proximo", "bienvenida", "verificar_correo", "recuperar_contrasena", "contrasena_cambiada", "trabajo_listo", "segundo_factor_quitado", "segundo_factor_desactivado", "codigos_respaldo_nuevos", "resumen_noche"]; // #67 RF-80
    for (const e of EVENTOS) {
      const esperado = usuario.includes(e) ? "usuario" : e === "invitacion" ? "invitado" : ["operador_pago_manual", "operador_pago_sin_plan", "operador_pago_devuelto", "operador_cobro_vencido", "operador_respaldo_atrasado"].includes(e) ? "operadores" : "admins";
      expect(catalogoAvisos[e].destinatarios, e).toBe(esperado);
    }
  });

  it("C3 · canales de cada evento", () => {
    for (const e of EVENTOS) {
      expect(catalogoAvisos[e].canales, e).toEqual(SOLO_CORREO.includes(e) ? ["correo"] : ["app", "correo"]);
    }
  });

  it("C4 · seguridad y cobro no se apagan", () => {
    for (const e of EVENTOS) {
      expect(typeof catalogoAvisos[e].apagable, e).toBe("boolean");
      expect(catalogoAvisos[e].apagable, e).toBe(APAGABLES.includes(e));
    }
  });

  it("C5 · el texto de cada evento es el de RF-30", () => {
    expect(Object.keys(TEXTOS_AVISOS).sort()).toEqual(Object.keys(catalogoAvisos).sort());
    for (const e of EVENTOS) {
      expect(catalogoAvisos[e].asunto, e).toBe(TEXTOS_AVISOS[e].asunto);
      expect(catalogoAvisos[e].cuerpo, e).toBe(TEXTOS_AVISOS[e].cuerpo);
    }
  });

  it("C6 · textos sobrios según RN-06", () => {
    for (const e of EVENTOS) {
      for (const t of [catalogoAvisos[e].asunto, catalogoAvisos[e].cuerpo]) {
        expect(t.length, e).toBeGreaterThan(0);
        expect(t, e).not.toContain("!");
        expect(t, e).not.toContain("¡");
        expect(t, e).not.toMatch(/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i);
      }
    }
  });

  it("C7 · un evento fuera del catálogo no emite nada", async () => {
    const { store, avisos, enviar } = await sembrar();
    await expect(avisos.emitir("evento_inexistente", { orgId: A, periodo: "2026-12" })).rejects.toThrow();
    expect(await store.collection("avisos").find()).toHaveLength(0);
    expect(enviar).toHaveBeenCalledTimes(0);
  });

  it("C8 · usuario: la persona dada, por app y correo, con el producto del módulo", async () => {
    const { store, avisos, enviar } = await sembrar();
    await avisos.emitir("contrasena_cambiada", { orgId: A, uid: E, fecha: "1 de diciembre de 2026", periodo: "2026-12-01T10:00", producto: "Otro Producto" });
    const regs = await store.collection<any>("avisos").find();
    expect(regs).toHaveLength(2);
    expect(regs.map((r) => r.canal).sort()).toEqual(["app", "correo"]);
    for (const r of regs) {
      expect(r.uid).toBe(E);
      expect(r.evento).toBe("contrasena_cambiada");
      expect(r.cuerpo).toContain("Producto Prueba");
      expect(r.cuerpo).not.toContain("Otro Producto");
      expect(r.cuerpo).not.toContain("{producto}");
    }
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(correoCon(enviar.mock.calls.map((c) => c[0]), { asunto: "Tu contraseña cambió", para: "editor1@prueba.test" }).para).toBe("editor1@prueba.test");
    expect(regs.some((r) => r.uid === "usr_admin1")).toBe(false);
  });

  it("C9 · invitado: solo correo, sin uid", async () => {
    const { store, avisos, enviar } = await sembrar();
    await avisos.emitir("invitacion", { orgId: A, email: "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace: "https://app.prueba.test/x", periodo: "inv-1" });
    const regs = await store.collection<any>("avisos").find();
    expect(regs).toHaveLength(1);
    expect(regs[0].canal).toBe("correo");
    expect(regs[0].uid).toBeUndefined();
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(correoCon(enviar.mock.calls.map((c) => c[0]), { asunto: "Admin Prueba te invitó a Empresa Prueba", para: "invitada@prueba.test" }).para).toBe("invitada@prueba.test");
  });

  it("C10 · un uid de otra empresa no recibe el aviso", async () => {
    const { store, avisos, enviar } = await sembrar();
    await avisos.emitir("contrasena_cambiada", { orgId: A, uid: F, fecha: "1 de diciembre de 2026", periodo: "p-1" }).catch(() => undefined);
    expect(await store.collection("avisos").find()).toHaveLength(0);
    expect(enviar).toHaveBeenCalledTimes(0);
  });

  it("C11 · el motor usa el nombre de producto del pack", async () => {
    vi.stubEnv("CORREO_PROVEEDOR", "");
    const pack: Pack = {
      id: "demo",
      name: "Demo",
      branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
      documentTypes: [],
      fields: [],
      templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    };
    const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "catalogo-"));
    const store = new MemoryStore();
    const app = new Capabase({ pack, dataDir, store, storage: new LocalStorage(path.join(dataDir, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
    await app.whenReady();
    const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
    const res = await h.POST(
      new Request("http://localhost/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" }) }),
      { params: Promise.resolve({ path: ["auth", "register"] }) },
    );
    expect(res.status).toBe(201);
    const u = (await store.collection<any>("users").find()).find((x) => x.email === "admin@prueba.test");
    for (const r of await store.collection<any>("avisos").find()) await store.collection<any>("avisos").remove(r.id);
    await app.avisos.emitir("cuenta_reactivada", { orgId: u.orgId, empresa: "Empresa Prueba", periodo: "2026-12" });
    const regs = await store.collection<any>("avisos").find();
    expect(regs.map((r) => r.canal).sort()).toEqual(["app", "correo"]);
    for (const r of regs) {
      expect(r.uid).toBe(u.id);
      expect(r.cuerpo).toContain("Producto Prueba");
      expect(r.cuerpo).not.toContain("{producto}");
    }
    vi.unstubAllEnvs();
  });
});

describe("#63 RF-23 · el aviso del pago devuelto", () => {
  it("RF-23 · C8 · operador_pago_devuelto va a operadores, solo por correo y no se apaga", async () => {
    const asunto = "Pago devuelto";
    const cuerpo = "El pago de {monto} de {empresa} fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en la consola: {enlace}.";
    expect(catalogoAvisos.operador_pago_devuelto).toEqual({ destinatarios: "operadores", canales: ["correo"], apagable: false, asunto, cuerpo });
    expect(TEXTOS_AVISOS.operador_pago_devuelto).toEqual({ asunto, cuerpo });

    const pack: Pack = {
      id: "demo",
      name: "Demo",
      branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
      documentTypes: [],
      fields: [],
      templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    };
    const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "catalogo-dev-"));
    const app = new Capabase({ pack, dataDir, store: new MemoryStore(), storage: new LocalStorage(path.join(dataDir, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
    await app.whenReady();
    const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
    const registro = await h.POST(
      new Request("http://localhost/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" }) }),
      { params: Promise.resolve({ path: ["auth", "register"] }) },
    );
    expect(registro.status).toBe(201);
    const cookie = (registro.headers.get("set-cookie") ?? "").split(";")[0];
    const res = await h.GET(new Request("http://localhost/api/notifications/preferences", { headers: { cookie } }), { params: Promise.resolve({ path: ["notifications", "preferences"] }) });
    expect(res.status).toBe(200);
    const items = (await res.json()).items as Array<{ evento: string }>;
    expect(items.length).toBeGreaterThan(0);
    expect(items.map((i) => i.evento)).not.toContain("operador_pago_devuelto");
    await fs.rm(dataDir, { recursive: true, force: true });
  });
});

describe("#64 RF-49 · el aviso de respaldo atrasado", () => {
  it("RF-49 · C9 · operador_respaldo_atrasado", () => {
    const asunto = "Sin respaldo hace más de 48 horas";
    const cuerpo = "{producto} lleva más de 48 horas sin un respaldo nuevo. Último respaldo: {fecha}. Revisa la consola: {enlace}.";
    expect(catalogoAvisos.operador_respaldo_atrasado).toEqual({ destinatarios: "operadores", canales: ["correo"], apagable: false, asunto, cuerpo });
    expect(TEXTOS_AVISOS.operador_respaldo_atrasado).toEqual({ asunto, cuerpo });
  });
});
