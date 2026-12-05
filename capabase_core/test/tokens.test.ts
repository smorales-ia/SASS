/**
 * RF-09 · tokens de un solo uso (`capabase_core/src/auth/tokens.ts`). Datos inventados; sin red. C13 es un comando
 * (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers } from "../src/server";
import type { Store } from "../src/server";
import { consumeToken, countTokens, createToken, deleteOrgTokens, listTokens, readToken, revokeTokens, tokenLink } from "../src/auth/tokens";
import type { Pack } from "../src/types";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const MIN = 60_000;
const HORA = 3_600_000;
const DIA = 86_400_000;
const M1 = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
const M2 = "Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.";
const TIPOS = ["verificacion", "recuperacion", "invitacion", "alta_operador"] as const;
const DURACION: Record<(typeof TIPOS)[number], number> = { verificacion: DIA, recuperacion: HORA, invitacion: 7 * DIA, alta_operador: DIA };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const enT = (ms: number) => vi.setSystemTime(ms);
const todos = (store: Store) => store.collection<any>("tokens").find();
const hashDe = (t: string) => createHash("sha256").update(t).digest("hex");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("RF-09 · tokens de un solo uso", () => {
  it("C1 · 32 bytes aleatorios en base64url", async () => {
    const store = new MemoryStore();
    const a = await createToken(store, { tipo: "verificacion", email: "ana@example.com" });
    const b = await createToken(store, { tipo: "verificacion", email: "beto@example.com" });
    for (const x of [a, b]) {
      expect(x.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(Buffer.from(x.token, "base64url").length).toBe(32);
    }
    expect(a.token).not.toBe(b.token);
  });

  it("C2 · se guarda solo el SHA-256", async () => {
    const store = new MemoryStore();
    const { token, record } = await createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a", rol: "editor", invitadoPor: "usr_a" });
    const regs = await todos(store);
    expect(regs).toHaveLength(1);
    expect(regs[0]).toMatchObject({ tipo: "invitacion", email: "nuevo@example.com", oid: "org_a", rol: "editor", invitadoPor: "usr_a", hash: hashDe(token) });
    expect(new Date(regs[0].creado).getTime()).toBe(T);
    expect(regs[0].usado).not.toBe(true);
    expect(regs[0].anulado).not.toBe(true);
    expect(JSON.stringify(regs)).not.toContain(token);
    expect(JSON.stringify(record)).not.toContain(token);
  });

  it("C3 · vencimiento por tipo", async () => {
    const store = new MemoryStore();
    for (const tipo of TIPOS) await createToken(store, { tipo, email: `${tipo}@example.com` });
    const regs = await todos(store);
    expect(regs).toHaveLength(4);
    for (const tipo of TIPOS) {
      const r = regs.find((x) => x.tipo === tipo);
      expect(new Date(r.expira).getTime() - T, tipo).toBe(DURACION[tipo]);
    }
  });

  it("C4 · un token vencido responde 410", async () => {
    for (const tipo of TIPOS) {
      enT(T);
      const store = new MemoryStore();
      const uno = await createToken(store, { tipo, email: "uno@example.com" });
      const dos = await createToken(store, { tipo, email: "dos@example.com" });
      enT(T + DURACION[tipo] - MIN);
      await expect(consumeToken(store, tipo, uno.token), tipo).resolves.toMatchObject({ tipo, email: "uno@example.com" });
      enT(T + DURACION[tipo] + MIN);
      await expect(consumeToken(store, tipo, dos.token), tipo).rejects.toMatchObject({ status: 410, message: tipo === "invitacion" ? M2 : M1 });
      const reg = (await todos(store)).find((r) => r.email === "dos@example.com");
      expect(reg.usado, tipo).not.toBe(true);
    }
  });

  it("C5 · un token usado responde 410", async () => {
    const store = new MemoryStore();
    const { token } = await createToken(store, { tipo: "recuperacion", email: "ana@example.com" });
    enT(T + MIN);
    await expect(consumeToken(store, "recuperacion", token)).resolves.toMatchObject({ tipo: "recuperacion" });
    expect((await todos(store))[0].usado).toBe(true);
    await expect(consumeToken(store, "recuperacion", token)).rejects.toMatchObject({ status: 410, message: M1 });
  });

  it("C6 · se consume una sola vez dentro de un update atómico", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tokens-fs-"));
    const db = await PGlite.create();
    const stores: Array<[string, Store]> = [
      ["MemoryStore", new MemoryStore()],
      ["FileStore", new FileStore(dir)],
      ["PostgresStore", new PostgresStore(db)],
    ];
    try {
      for (const [nombre, store] of stores) {
        const { token } = await createToken(store, { tipo: "verificacion", email: "ana@example.com" });
        const res = await Promise.allSettled([consumeToken(store, "verificacion", token), consumeToken(store, "verificacion", token)]);
        expect(res.filter((r) => r.status === "fulfilled"), nombre).toHaveLength(1);
        const rechazada = res.find((r) => r.status === "rejected") as PromiseRejectedResult;
        expect(rechazada, nombre).toBeDefined();
        expect(rechazada.reason.status, nombre).toBe(410);
      }
    } finally {
      await db.close();
      await fs.rm(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it("C7 · un token de otro tipo no vale", async () => {
    const store = new MemoryStore();
    const { token } = await createToken(store, { tipo: "verificacion", email: "ana@example.com" });
    await expect(consumeToken(store, "recuperacion", token)).rejects.toMatchObject({ status: 410, message: M1 });
    await expect(readToken(store, "invitacion", token)).rejects.toMatchObject({ status: 410, message: M2 });
    await expect(consumeToken(store, "verificacion", token)).resolves.toMatchObject({ tipo: "verificacion" });
  });

  it("C8 · un token que no existe no cambia nada", async () => {
    const store = new MemoryStore();
    await createToken(store, { tipo: "verificacion", email: "ana@example.com" });
    const copia = JSON.stringify(await todos(store));
    await expect(consumeToken(store, "verificacion", "A".repeat(43))).rejects.toMatchObject({ status: 410, message: M1 });
    expect(JSON.stringify(await todos(store))).toBe(copia);
  });

  it("C9 · leer sin consumir", async () => {
    const store = new MemoryStore();
    const uno = await createToken(store, { tipo: "invitacion", email: "uno@example.com", oid: "org_a", rol: "editor" });
    const dos = await createToken(store, { tipo: "invitacion", email: "dos@example.com", oid: "org_a", rol: "lector" });
    enT(T + HORA);
    for (let i = 0; i < 2; i++) {
      await expect(readToken(store, "invitacion", uno.token)).resolves.toMatchObject({ email: "uno@example.com", rol: "editor" });
    }
    expect((await todos(store)).find((r) => r.email === "uno@example.com").usado).not.toBe(true);
    await expect(consumeToken(store, "invitacion", uno.token)).resolves.toMatchObject({ email: "uno@example.com" });
    await expect(readToken(store, "invitacion", uno.token)).rejects.toMatchObject({ status: 410, message: M2 });
    enT(T + 7 * DIA + MIN);
    await expect(readToken(store, "invitacion", dos.token)).rejects.toMatchObject({ status: 410, message: M2 });
  });

  it("C10 · enlaces con CAPABASE_APP_URL", () => {
    for (const base of ["https://app.example.com", "https://app.example.com/"]) {
      vi.stubEnv("CAPABASE_APP_URL", base);
      expect(tokenLink("verificacion", "tok_prueba")).toBe("https://app.example.com/acceso/verificar?t=tok_prueba");
      expect(tokenLink("recuperacion", "tok_prueba")).toBe("https://app.example.com/acceso/restablecer?t=tok_prueba");
      expect(tokenLink("invitacion", "tok_prueba")).toBe("https://app.example.com/acceso/invitacion?t=tok_prueba");
      expect(tokenLink("alta_operador", "tok_prueba")).toBe("https://app.example.com/plataforma/alta?t=tok_prueba");
    }
  });
});

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

/** Capabase con Ana («Estudio Prueba») y, si se pide, Beto («Estudio Otro»); el correo es un doble que no envía */
async function mundo(conBeto = false) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "tokens-"));
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo });
  const h = createHandlers(app);
  const registrar = async (orgName: string, name: string, email: string, password: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password } });
    expect(res.status).toBe(201);
    const cookie = cookieDe(res);
    const me = await (await llamar(h, "GET", "auth/me", { cookie })).json();
    return { cookie, id: me.user.id as string, oid: me.org.id as string };
  };
  const ana = await registrar("Estudio Prueba", "Ana", "ana@example.com", "secreta123");
  const beto = conBeto ? await registrar("Estudio Otro", "Beto", "beto@example.com", "secreta456") : undefined;
  return { app, h, ana, beto };
}

describe("RF-09 · tokens de un solo uso · rutas y baja", () => {
  it("C11 · verificar y restablecer con enlace vencido o usado", async () => {
    const { app, h, ana } = await mundo();
    const ver = await createToken(app.store, { tipo: "verificacion", email: "ana@example.com", uid: ana.id, oid: ana.oid });
    await consumeToken(app.store, "verificacion", ver.token);
    const rec = await createToken(app.store, { tipo: "recuperacion", email: "ana@example.com", uid: ana.id, oid: ana.oid });
    const r1 = await llamar(h, "POST", "auth/verify", { cookie: ana.cookie, body: { token: ver.token } });
    expect(r1.status).toBe(410);
    expect((await r1.json()).error).toBe(M1);
    enT(T + 61 * MIN);
    const r2 = await llamar(h, "POST", "auth/reset", { body: { token: rec.token, password: "clave-nueva-1" } });
    expect(r2.status).toBe(410);
    expect((await r2.json()).error).toBe(M1);
    const login = await llamar(h, "POST", "auth/login", { body: { email: "ana@example.com", password: "secreta123" } });
    expect(login.status).toBe(200);
  });

  it("C12 · invitación vencida o usada", async () => {
    const { app, h, ana } = await mundo();
    const usada = await createToken(app.store, { tipo: "invitacion", email: "nuevo@example.com", oid: ana.oid, rol: "editor", invitadoPor: ana.id });
    await consumeToken(app.store, "invitacion", usada.token);
    const otra = await createToken(app.store, { tipo: "invitacion", email: "otro@example.com", oid: ana.oid, rol: "editor", invitadoPor: ana.id });
    const r1 = await llamar(h, "GET", `auth/invitation/${usada.token}`);
    expect(r1.status).toBe(410);
    expect((await r1.json()).error).toBe(M2);
    enT(T + 7 * DIA + MIN);
    const r2 = await llamar(h, "POST", `auth/invitation/${otra.token}/accept`, { body: { name: "Otro Prueba", password: "secreta456" } });
    expect(r2.status).toBe(410);
    expect((await r2.json()).error).toBe(M2);
    const emails = (await app.store.collection<any>("users").find()).map((u) => u.email);
    expect(emails).not.toContain("nuevo@example.com");
    expect(emails).not.toContain("otro@example.com");
  });

  it("C14 · un enlace nuevo anula los anteriores del mismo tipo y correo", async () => {
    const store = new MemoryStore();
    const a1 = await createToken(store, { tipo: "verificacion", email: "ana@example.com" });
    const b1 = await createToken(store, { tipo: "verificacion", email: "beto@example.com" });
    const r1 = await createToken(store, { tipo: "recuperacion", email: "ana@example.com" });
    const i1 = await createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" });
    enT(T + MIN);
    const a2 = await createToken(store, { tipo: "verificacion", email: "ana@example.com" });
    const i2 = await createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" });
    const regs = await todos(store);
    const de = (t: { token: string }) => regs.find((r) => r.hash === hashDe(t.token));
    expect(de(a1).anulado).toBe(true);
    expect(de(a1).usado).not.toBe(true);
    expect(de(i1).anulado).toBe(true);
    expect(de(i1).usado).not.toBe(true);
    expect(de(b1).anulado).not.toBe(true);
    expect(de(r1).anulado).not.toBe(true);
    await expect(consumeToken(store, "verificacion", a1.token)).rejects.toMatchObject({ status: 410, message: M1 });
    await expect(consumeToken(store, "invitacion", i1.token)).rejects.toMatchObject({ status: 410, message: M2 });
    await expect(consumeToken(store, "verificacion", a2.token)).resolves.toMatchObject({ email: "ana@example.com" });
    await expect(consumeToken(store, "invitacion", i2.token)).resolves.toMatchObject({ email: "nuevo@example.com" });
    await expect(consumeToken(store, "verificacion", b1.token)).resolves.toMatchObject({ email: "beto@example.com" });
    await expect(consumeToken(store, "recuperacion", r1.token)).resolves.toMatchObject({ email: "ana@example.com" });
  });

  it("C15 · listar los vigentes y anular a mano", async () => {
    const store = new MemoryStore();
    const uno = await createToken(store, { tipo: "invitacion", email: "uno@example.com", oid: "org_a" });
    const dos = await createToken(store, { tipo: "invitacion", email: "dos@example.com", oid: "org_a" });
    await createToken(store, { tipo: "invitacion", email: "tres@example.com", oid: "org_a" });
    await createToken(store, { tipo: "invitacion", email: "cuatro@example.com", oid: "org_b" });
    await createToken(store, { tipo: "recuperacion", email: "cinco@example.com", oid: "org_a" });
    await consumeToken(store, "invitacion", uno.token);
    enT(T + MIN);
    const filtro = { tipo: "invitacion", oid: "org_a" };
    const primera = await listTokens(store, filtro);
    expect(primera.map((r: any) => r.email).sort()).toEqual(["dos@example.com", "tres@example.com"]);
    for (const r of primera) expect(r).not.toHaveProperty("hash");
    expect(await revokeTokens(store, { id: dos.record.id })).toBe(1);
    expect((await listTokens(store, filtro)).map((r: any) => r.email)).toEqual(["tres@example.com"]);
    await expect(readToken(store, "invitacion", dos.token)).rejects.toMatchObject({ status: 410, message: M2 });
    enT(T + 7 * DIA + MIN);
    expect(await listTokens(store, filtro)).toEqual([]);
  });

  it("C16 · borrar los tokens de una empresa", async () => {
    const store = new MemoryStore();
    await createToken(store, { tipo: "invitacion", email: "uno@example.com", oid: "org_a" });
    await createToken(store, { tipo: "verificacion", email: "ana@example.com", uid: "usr_a" });
    await createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c", oid: "org_a" });
    await createToken(store, { tipo: "invitacion", email: "dos@example.com", oid: "org_b" });
    await createToken(store, { tipo: "verificacion", email: "beto@example.com", uid: "usr_b", oid: "org_b" });
    await deleteOrgTokens(store, "org_a", ["usr_a"]);
    const quedan = (await todos(store)).map((r) => r.email).sort();
    expect(quedan).toEqual(["beto@example.com", "dos@example.com"]);
  });

  it("C17 · la baja de la empresa borra sus tokens", async () => {
    const { app, h, ana, beto } = await mundo(true);
    const nuevo = await createToken(app.store, { tipo: "invitacion", email: "nuevo@example.com", oid: ana.oid, rol: "editor", invitadoPor: ana.id });
    await createToken(app.store, { tipo: "recuperacion", email: "ana@example.com", uid: ana.id, oid: ana.oid });
    const otro = await createToken(app.store, { tipo: "invitacion", email: "otro@example.com", oid: beto!.oid, rol: "lector", invitadoPor: beto!.id });
    const antes = (await todos(app.store)).find((r) => r.hash === hashDe(otro.token));
    expect(antes).toBeDefined();
    const res = await llamar(h, "DELETE", "org", { cookie: ana.cookie, body: { confirmacion: "Estudio Prueba" } });
    expect(res.status).toBe(200);
    const regs = await todos(app.store);
    expect(regs.filter((r) => r.oid === ana.oid || r.uid === ana.id)).toEqual([]);
    expect(regs.find((r) => r.hash === hashDe(otro.token))?.id).toBe(antes.id);
    const r = await llamar(h, "GET", `auth/invitation/${nuevo.token}`);
    expect(r.status).toBe(410);
    expect((await r.json()).error).toBe(M2);
  });

  it("C18 · una invitación de otra empresa no anula la de A", async () => {
    const store = new MemoryStore();
    const iA = await createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" });
    const rA = await createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c", oid: "org_a" });
    const antes = (await todos(store)).find((r) => r.hash === hashDe(iA.token));
    enT(T + MIN);
    const iB = await createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_b" });
    const rB = await createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c2", oid: "org_b" });
    const regs = await todos(store);
    const deA = regs.find((r) => r.hash === hashDe(iA.token));
    expect(deA.anulado).not.toBe(true);
    expect(deA.usado).not.toBe(true);
    expect({ id: deA.id, oid: deA.oid, expira: deA.expira, hash: deA.hash }).toEqual({ id: antes.id, oid: antes.oid, expira: antes.expira, hash: antes.hash });
    expect(regs.find((r) => r.hash === hashDe(rA.token)).anulado).toBe(true);
    expect(await listTokens(store, { tipo: "invitacion", oid: "org_a" })).toHaveLength(1);
    expect((await listTokens(store, { tipo: "invitacion", oid: "org_a" }))[0].id).toBe(antes.id);
    await expect(consumeToken(store, "invitacion", iB.token)).resolves.toMatchObject({ oid: "org_b" });
    await expect(readToken(store, "invitacion", iA.token)).resolves.toMatchObject({ oid: "org_a" });
    await expect(consumeToken(store, "recuperacion", rA.token)).rejects.toMatchObject({ status: 410, message: M1 });
    await expect(consumeToken(store, "recuperacion", rB.token)).resolves.toMatchObject({ email: "carla@example.com" });
  });

  it("C19 · contar los tokens creados desde una hora", async () => {
    const store = new MemoryStore();
    const email = "carla@example.com";
    await createToken(store, { tipo: "recuperacion", email });
    enT(T + 10 * MIN);
    const r2 = await createToken(store, { tipo: "recuperacion", email });
    enT(T + 11 * MIN);
    await consumeToken(store, "recuperacion", r2.token);
    enT(T + 20 * MIN);
    await createToken(store, { tipo: "recuperacion", email });
    await createToken(store, { tipo: "recuperacion", email: "otra@example.com" });
    await createToken(store, { tipo: "verificacion", email });
    const copia = JSON.stringify(await todos(store));
    const filtro = { tipo: "recuperacion", email };
    enT(T + 30 * MIN);
    expect(await countTokens(store, filtro, new Date(Date.now() - HORA))).toBe(3);
    enT(T + 65 * MIN);
    expect(await countTokens(store, filtro, new Date(Date.now() - HORA))).toBe(2);
    expect(await countTokens(store, { tipo: "recuperacion", email: "otra@example.com" }, new Date(Date.now() - HORA))).toBe(1);
    expect(JSON.stringify(await todos(store))).toBe(copia);
  });
});
