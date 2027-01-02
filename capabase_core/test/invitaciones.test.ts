/**
 * RF-08 · invitaciones por enlace. Datos inventados; el correo es un doble de `Correo.enviar`, nunca red.
 * C20 a C24 y C31 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Pack } from "../src/types";
import { correoCon, correosCon } from "./ayudantes/correos";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const MIN = 60_000;
const HORA = 3_600_000;
const DIA = 86_400_000;
const TERMINO = "Tu sesión terminó. Vuelve a entrar.";
const SIN_ROL = "Tu rol no permite esta acción";
const YA_EXISTE = "Ya existe una cuenta con ese correo";
const ENLACE = /\/acceso\/(?:invitacion|restablecer)\?t=([A-Za-z0-9_-]{43})/;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

interface Mensaje {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}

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
const enT = (ms: number) => vi.setSystemTime(ms);
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tokenDe = (m: Mensaje) => {
  const r = m.texto.match(ENLACE);
  expect(r, `sin enlace en: ${m.texto}`).not.toBeNull();
  return r![1];
};

async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "invit-"));
  const llamadas: Mensaje[] = [];
  const estado = { falla: false, intentos: 0 };
  const correo = {
    proveedor: "consola" as const,
    enviar: async (m: Mensaje) => {
      estado.intentos++;
      if (estado.falla) throw new Error("falla de prueba");
      llamadas.push(m);
    },
  };
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cookie = cookieDe(res);
    const info = await (await llamar(h, "GET", "auth/me", { cookie })).json();
    await store.collection<any>("users").update(info.user.id, (u) => {
      u.correoVerificado = true;
    });
    return { cookie, id: info.user.id as string, oid: info.org.id as string };
  };
  const A = await registrar("Empresa Prueba", "Admin Prueba", "admin@prueba.test");
  const B = await registrar("Empresa Otra", "Admin Otra", "otra@prueba.test");
  // sin cierre por inactividad (RF-52): la cookie del admin de A se usa con el reloj días después
  await store.collection<any>("orgs").update(A.oid, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
  const miembro = async (id: string, email: string, role: string) => {
    await store.collection<any>("users").insert({ id, orgId: A.oid, email, name: email.split("@")[0], role, passwordHash: await hashPassword("secreta456"), createdAt: new Date(T).toISOString() } as never);
  };
  await miembro("usr_editor_a", "editor@prueba.test", "editor");
  await miembro("usr_lector_a", "lector@prueba.test", "lector");
  const entrar = async (email: string, password = "secreta456") => {
    const res = await llamar(h, "POST", "auth/login", { body: { email, password } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };
  // los correos de verificación del registro no son de esta prueba
  await esperaReal(60);
  llamadas.length = 0;
  estado.intentos = 0;

  const invitar = (cookie: string, email: string, role = "editor", name?: string) => llamar(h, "POST", "team", { cookie, body: { email, role, ...(name !== undefined ? { name } : {}) } });
  const equipo = async (cookie: string) => {
    const res = await llamar(h, "GET", "team", { cookie });
    expect(res.status).toBe(200);
    return res.json();
  };
  const aceptar = (token: string, name: string, password: string) => llamar(h, "POST", `auth/invitation/${token}/accept`, { body: { name, password } });
  const esperarLlamadas = async (n: number) => {
    const t0 = performance.now();
    while (llamadas.length < n && performance.now() - t0 < 1000) await esperaReal(10);
    expect(llamadas.length).toBeGreaterThanOrEqual(n);
  };
  const users = () => store.collection<any>("users").find();
  return { app, h, store, A, B, llamadas, estado, entrar, invitar, equipo, aceptar, esperarLlamadas, users };
}
type Mundo = Awaited<ReturnType<typeof armar>>;

/** Invita y devuelve la respuesta, el cuerpo y el token del correo */
async function invitarYLeer(m: Mundo, cookie: string, email: string, role = "editor", name?: string) {
  const antes = m.llamadas.length;
  const res = await m.invitar(cookie, email, role, name);
  const cuerpo = await res.json();
  await m.esperarLlamadas(antes + 1);
  // la invitación se busca por asunto y destinatario (RO-99); si la misma empresa invitó antes a ese correo, la más nueva
  const mismas = correosCon(m.llamadas, { asunto: cookie === m.B.cookie ? INVITA_B : INVITA_A, para: email });
  return { res, cuerpo, token: tokenDe(mismas.at(-1)!) };
}

/** Asuntos del correo `invitacion` de cada empresa («{invitador} te invitó a {empresa}») */
const INVITA_A = "Admin Prueba te invitó a Empresa Prueba";
const INVITA_B = "Admin Otra te invitó a Empresa Otra";
const RESTABLECER = "Crea una contraseña nueva";

beforeEach(() => {
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("RF-08 · invitaciones por enlace", () => {
  it("C1 · invitar crea una invitación de 7 días sin usuario", async () => {
    const m = await armar();
    const res = await m.invitar(m.A.cookie, "nueva@prueba.test", "editor", "Nueva Persona");
    expect(res.status).toBe(201);
    const cuerpo = await res.json();
    expect(Object.keys(cuerpo).sort()).toEqual(["email", "enviada", "id", "rol", "vence"]);
    expect(cuerpo.email).toBe("nueva@prueba.test");
    expect(cuerpo.rol).toBe("editor");
    expect(new Date(cuerpo.enviada).getTime()).toBe(T);
    expect(new Date(cuerpo.vence).getTime()).toBe(T + 604_800_000);
    expect((await m.users()).map((u) => u.email)).not.toContain("nueva@prueba.test");
    const audit = await (await llamar(m.h, "GET", "audit", { cookie: m.A.cookie })).json();
    expect(audit.items.find((e: any) => e.action === "persona invitada")?.detail).toBe("nueva@prueba.test (editor)");
  });

  it("C2 · el enlace sale en el correo invitacion", async () => {
    const m = await armar();
    await invitarYLeer(m, m.A.cookie, "nueva@prueba.test", "editor", "Nueva Persona");
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(1);
    const c = correoCon(m.llamadas, { asunto: INVITA_A, para: "nueva@prueba.test" });
    expect(c.para).toBe("nueva@prueba.test");
    expect(c.asunto).toBe("Admin Prueba te invitó a Empresa Prueba");
    expect(c.texto).toMatch(/https:\/\/app\.prueba\.test\/acceso\/invitacion\?t=[A-Za-z0-9_-]{43}/);
    expect(c.texto).toContain("Vence en 7 días.");
    expect(c.html).toContain("Aceptar invitación");
    expect(c.html).toContain(c.texto.match(/https:\/\/app\.prueba\.test\/acceso\/invitacion\?t=[A-Za-z0-9_-]{43}/)![0]);
    const reg = (await m.store.collection<any>("avisos").find()).find((a) => a.evento === "invitacion");
    expect(reg).toMatchObject({ evento: "invitacion", canal: "correo", orgId: m.A.oid });
  });

  it("C3 · ni el token ni el enlace quedan en el store", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "nueva@prueba.test", "editor", "Nueva Persona");
    const tokens = await m.store.collection<any>("tokens").find();
    expect(tokens.length).toBeGreaterThan(0); // gemelo de presencia: la invitación sí está guardada
    for (const col of ["tokens", "avisos", "users", "orgs", "org_audit"]) {
      expect(JSON.stringify(await m.store.collection<any>(col).find()), col).not.toContain(token);
    }
    const avisos = JSON.stringify(await m.store.collection<any>("avisos").find());
    expect(avisos).toContain("invitacion");
    expect(avisos).not.toContain("acceso/invitacion?t=");
  });

  it("C4 · ver la invitación por su enlace", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "nueva@prueba.test", "editor", "Nueva Persona");
    const res = await llamar(m.h, "GET", `auth/invitation/${token}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ empresa: "Empresa Prueba", invitador: "Admin Prueba", rol: "editor", email: "nueva@prueba.test" });
  });

  it("C5 · aceptar crea el usuario verificado y abre su sesión", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "nueva@prueba.test", "editor", "Nueva Persona");
    const res = await m.aceptar(token, "Nueva Persona", "clave-nueva-1");
    expect(res.status).toBe(201);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie.startsWith(`${sessionCookieName(pack.id)}=`)).toBe(true);
    const info = await (await llamar(m.h, "GET", "auth/me", { cookie: cookieDe(res) })).json();
    expect(info.user).toMatchObject({ email: "nueva@prueba.test", role: "editor", name: "Nueva Persona" });
    expect(info.org.id).toBe(m.A.oid);
    const u = (await m.users()).find((x) => x.email === "nueva@prueba.test");
    expect(u.correoVerificado).toBe(true);
    expect((await m.store.collection<any>("sesiones").find()).some((s) => s.uid === u.id)).toBe(true);
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "nueva@prueba.test", password: "clave-nueva-1" } })).status).toBe(200);
  });

  it("C6 · el enlace se usa una sola vez", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "nueva@prueba.test", "editor", "Nueva Persona");
    expect((await m.aceptar(token, "Nueva Persona", "clave-nueva-1")).status).toBe(201);
    const otra = await m.aceptar(token, "Nueva Persona", "otra-clave-2");
    expect(otra.status).toBe(410);
    expect((await otra.json()).error).toBeTruthy();
    const ver = await llamar(m.h, "GET", `auth/invitation/${token}`);
    expect(ver.status).toBe(410);
    expect((await ver.json()).error).toBeTruthy();
    expect((await m.users()).filter((u) => u.email === "nueva@prueba.test")).toHaveLength(1);
    const eq = await m.equipo(m.A.cookie);
    expect(eq.miembros.map((u: any) => u.email)).toContain("nueva@prueba.test");
    expect(eq.invitaciones).toEqual([]);
  });

  it("C7 · la invitación vence a los 7 días", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "tarde@prueba.test", "editor");
    enT(T + 7 * DIA - MIN);
    expect((await llamar(m.h, "GET", `auth/invitation/${token}`)).status).toBe(200);
    enT(T + 7 * DIA + MIN);
    expect((await llamar(m.h, "GET", `auth/invitation/${token}`)).status).toBe(410);
    expect((await m.aceptar(token, "Tarde", "clave-nueva-1")).status).toBe(410);
    expect((await m.users()).map((u) => u.email)).not.toContain("tarde@prueba.test");
  });

  it("C8 · contraseña corta no consume el enlace", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "corta@prueba.test", "editor");
    const res = await m.aceptar(token, "Corta", "corta");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("La contraseña debe tener al menos 8 caracteres");
    expect((await m.users()).map((u) => u.email)).not.toContain("corta@prueba.test");
    expect((await llamar(m.h, "GET", `auth/invitation/${token}`)).status).toBe(200);
  });

  it("C9 · correo con cuenta en esta base responde 409", async () => {
    const m = await armar();
    for (const [email, role] of [
      ["admin@prueba.test", "editor"],
      ["OTRA@prueba.test", "lector"],
    ]) {
      const res = await m.invitar(m.A.cookie, email, role);
      expect(res.status, email).toBe(409);
      expect((await res.json()).error).toBe(YA_EXISTE);
    }
    expect((await m.equipo(m.A.cookie)).invitaciones).toEqual([]);
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(0);
  });

  it("C10 · aceptar con un correo que ya tiene cuenta responde 409", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "doble@prueba.test", "editor");
    const reg = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Empresa Tercera", name: "Doble", email: "doble@prueba.test", password: "secreta789" } });
    expect(reg.status).toBe(201);
    const res = await m.aceptar(token, "Doble", "clave-nueva-1");
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe(YA_EXISTE);
    const dobles = (await m.users()).filter((u) => u.email === "doble@prueba.test");
    expect(dobles).toHaveLength(1);
    const org = (await m.store.collection<any>("orgs").find()).find((o) => o.name === "Empresa Tercera");
    expect(dobles[0].orgId).toBe(org.id);
  });

  it("C11 · correo o rol inválidos no invitan", async () => {
    const m = await armar();
    const r1 = await m.invitar(m.A.cookie, "no-es-correo", "editor");
    expect(r1.status).toBe(400);
    expect((await r1.json()).error).toBe("Revisa el correo: no parece válido");
    const r2 = await m.invitar(m.A.cookie, "rol@prueba.test", "jefe");
    expect(r2.status).toBe(400);
    expect((await r2.json()).error).toBe("Rol no válido");
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(0);
  });

  it("C12 · GET team lista miembros e invitaciones pendientes", async () => {
    const m = await armar();
    await invitarYLeer(m, m.A.cookie, "vieja@prueba.test", "lector");
    enT(T + 8 * DIA);
    await invitarYLeer(m, m.A.cookie, "uno@prueba.test", "editor");
    await invitarYLeer(m, m.A.cookie, "dos@prueba.test", "lector");
    const tres = await invitarYLeer(m, m.A.cookie, "tres@prueba.test", "editor");
    const cuatro = await invitarYLeer(m, m.A.cookie, "cuatro@prueba.test", "editor");
    expect((await m.aceptar(tres.token, "Tres", "clave-nueva-1")).status).toBe(201);
    expect((await llamar(m.h, "DELETE", `team/invitations/${cuatro.cuerpo.id}`, { cookie: m.A.cookie })).status).toBe(200);
    const res = await llamar(m.h, "GET", "team", { cookie: m.A.cookie });
    expect(res.status).toBe(200);
    const eq = await res.json();
    expect(Object.keys(eq).sort()).toEqual(["invitaciones", "miembros"]);
    expect(eq.invitaciones.map((i: any) => i.email).sort()).toEqual(["dos@prueba.test", "uno@prueba.test"]);
    for (const i of eq.invitaciones) expect(Object.keys(i).sort()).toEqual(["email", "enviada", "id", "rol", "vence"]);
    expect(eq.miembros.map((u: any) => u.email).sort()).toEqual(["admin@prueba.test", "editor@prueba.test", "lector@prueba.test", "tres@prueba.test"]);
    for (const u of eq.miembros) {
      expect(u).not.toHaveProperty("passwordHash");
      expect(u).not.toHaveProperty("preferenciasAvisos");
    }
  });

  it("C13 · reenviar manda un enlace nuevo por 7 días y anula el anterior", async () => {
    const m = await armar();
    const { cuerpo, token: t1 } = await invitarYLeer(m, m.A.cookie, "reenvio@prueba.test", "editor");
    enT(T + 2 * DIA);
    const res = await llamar(m.h, "POST", `team/invitations/${cuerpo.id}/resend`, { cookie: m.A.cookie });
    expect(res.status).toBe(200);
    await m.esperarLlamadas(2);
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(2);
    // la invitación y su reenvío: mismo asunto y destinatario, el segundo es el reenvío
    const reenvio = correosCon(m.llamadas, { asunto: INVITA_A, para: "reenvio@prueba.test" })[1]!;
    expect(reenvio.para).toBe("reenvio@prueba.test");
    const t2 = tokenDe(reenvio);
    expect(t2).not.toBe(t1);
    expect((await llamar(m.h, "GET", `auth/invitation/${t2}`)).status).toBe(200);
    expect((await llamar(m.h, "GET", `auth/invitation/${t1}`)).status).toBe(410);
    const eq = await m.equipo(m.A.cookie);
    const items = eq.invitaciones.filter((i: any) => i.email === "reenvio@prueba.test");
    expect(eq.invitaciones).toHaveLength(1);
    expect(items).toHaveLength(1);
    expect(new Date(items[0].vence).getTime()).toBe(T + 2 * DIA + 604_800_000);
  });

  it("C14 · anular deja el enlace sin efecto", async () => {
    const m = await armar();
    const { cuerpo, token } = await invitarYLeer(m, m.A.cookie, "anulada@prueba.test", "editor");
    const del = await llamar(m.h, "DELETE", `team/invitations/${cuerpo.id}`, { cookie: m.A.cookie });
    expect(del.status).toBe(200);
    expect((await m.equipo(m.A.cookie)).invitaciones).toEqual([]);
    expect((await llamar(m.h, "GET", `auth/invitation/${token}`)).status).toBe(410);
    expect((await m.aceptar(token, "Anulada", "clave-nueva-1")).status).toBe(410);
    expect((await m.users()).map((u) => u.email)).not.toContain("anulada@prueba.test");
  });

  it("C15 · solo un admin gestiona invitaciones", async () => {
    const m = await armar();
    const { cuerpo } = await invitarYLeer(m, m.A.cookie, "vigente@prueba.test", "editor");
    const adminId = (await m.users()).find((u) => u.email === "admin@prueba.test").id;
    const cEditor = await m.entrar("editor@prueba.test");
    const cLector = await m.entrar("lector@prueba.test");
    const rutas: Array<[string, string, unknown?]> = [
      ["POST", "team", { email: "x@prueba.test", role: "lector" }],
      ["POST", `team/invitations/${cuerpo.id}/resend`, {}],
      ["DELETE", `team/invitations/${cuerpo.id}`],
      ["POST", `team/${adminId}/reset-link`, {}],
    ];
    const antes = m.llamadas.length;
    for (const cookie of [cEditor, cLector]) {
      for (const [metodo, ruta, body] of rutas) {
        const res = await llamar(m.h, metodo, ruta, { cookie, body });
        expect(res.status, `${metodo} ${ruta}`).toBe(403);
        expect((await res.json()).error).toBe(SIN_ROL);
      }
    }
    for (const [metodo, ruta, body] of rutas) {
      const res = await llamar(m.h, metodo, ruta, { body });
      expect(res.status, `${metodo} ${ruta}`).toBe(401);
      expect((await res.json()).error).toBe(TERMINO);
    }
    expect((await m.equipo(m.A.cookie)).invitaciones.map((i: any) => i.id)).toContain(cuerpo.id);
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(antes);
  });

  it("C16 · invitaciones y miembros de otra empresa responden 404", async () => {
    const m = await armar();
    const { cuerpo } = await invitarYLeer(m, m.A.cookie, "secreta@prueba.test", "editor");
    const antes = m.llamadas.length;
    const rutas: Array<[string, string, unknown?]> = [
      ["POST", `team/invitations/${cuerpo.id}/resend`, {}],
      ["DELETE", `team/invitations/${cuerpo.id}`],
      ["POST", "team/usr_editor_a/reset-link", {}],
    ];
    for (const [metodo, ruta, body] of rutas) {
      const res = await llamar(m.h, metodo, ruta, { cookie: m.B.cookie, body });
      const texto = await res.text();
      expect(res.status, `${metodo} ${ruta}`).toBe(404);
      expect(texto).not.toContain("secreta@prueba.test");
      expect(texto).not.toContain("editor@prueba.test");
    }
    const deB = JSON.stringify(await m.equipo(m.B.cookie));
    expect(deB).not.toContain("secreta@prueba.test");
    expect((await m.equipo(m.A.cookie)).invitaciones.map((i: any) => i.id)).toContain(cuerpo.id);
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(antes);
  });

  it("C17 · reset-link envía el enlace sin cambiar la contraseña", async () => {
    const m = await armar();
    const res = await llamar(m.h, "POST", "team/usr_editor_a/reset-link", { cookie: m.A.cookie, body: {} });
    expect(res.status).toBe(200);
    expect(await res.json()).not.toHaveProperty("temporaryPassword");
    await m.esperarLlamadas(1);
    await esperaReal(50);
    expect(m.llamadas).toHaveLength(1);
    const c = correoCon(m.llamadas, { asunto: RESTABLECER, para: "editor@prueba.test" });
    expect(c.para).toBe("editor@prueba.test");
    expect(c.asunto).toBe("Crea una contraseña nueva");
    expect(c.texto).toMatch(/https:\/\/app\.prueba\.test\/acceso\/restablecer\?t=[A-Za-z0-9_-]{43}/);
    expect(c.html).toContain("Crear contraseña nueva");
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "editor@prueba.test", password: "secreta456" } })).status).toBe(200);
    const audit = await (await llamar(m.h, "GET", "audit", { cookie: m.A.cookie })).json();
    const reg = audit.items.find((e: any) => e.action === "acceso restablecido");
    expect(reg?.detail).toBe("editor@prueba.test");
  });

  it("C18 · reset-password ya no existe", async () => {
    const m = await armar();
    const res = await llamar(m.h, "POST", "team/usr_editor_a/reset-password", { cookie: m.A.cookie, body: {} });
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe("Ruta no encontrada");
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "editor@prueba.test", password: "secreta456" } })).status).toBe(200);
  });

  it("C19 · aceptar sin nombre usa el del correo", async () => {
    const m = await armar();
    const { token } = await invitarYLeer(m, m.A.cookie, "sinnombre@prueba.test", "editor");
    const res = await m.aceptar(token, "", "clave-nueva-1");
    expect(res.status).toBe(201);
    const u = (await m.users()).find((x) => x.email === "sinnombre@prueba.test");
    expect(u.name).toBe("sinnombre");
  });

  it("C25 · invitar de nuevo desde la misma empresa deja un solo enlace vigente", async () => {
    const m = await armar();
    const { token: t1 } = await invitarYLeer(m, m.A.cookie, "repetida@prueba.test", "editor");
    enT(T + HORA);
    const { res, token: t2 } = await invitarYLeer(m, m.A.cookie, "repetida@prueba.test", "lector");
    expect(res.status).toBe(201);
    expect(t2).not.toBe(t1);
    expect(m.llamadas).toHaveLength(2);
    expect((await llamar(m.h, "GET", `auth/invitation/${t1}`)).status).toBe(410);
    const ver = await llamar(m.h, "GET", `auth/invitation/${t2}`);
    expect(ver.status).toBe(200);
    expect((await ver.json()).rol).toBe("lector");
    const items = (await m.equipo(m.A.cookie)).invitaciones.filter((i: any) => i.email === "repetida@prueba.test");
    expect(items).toHaveLength(1);
  });

  it("C26 · un correo de invitación fallido no se reintenta y se reenvía", async () => {
    const m = await armar();
    m.estado.falla = true;
    const res = await m.invitar(m.A.cookie, "falla@prueba.test", "lector");
    expect(res.status).toBe(201);
    const cuerpo = await res.json();
    const t0 = performance.now();
    while (m.estado.intentos < 1 && performance.now() - t0 < 1000) await esperaReal(10);
    await esperaReal(50);
    await m.app.avisos.reintentar(new Date(T + 100 * HORA));
    const avisos = (await m.store.collection<any>("avisos").find()).filter((a) => a.evento === "invitacion");
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ canal: "correo", estado: "fallido" });
    expect(JSON.stringify(avisos)).not.toContain("acceso/invitacion?t=");
    expect(m.estado.intentos).toBe(1);
    expect((await m.equipo(m.A.cookie)).invitaciones.map((i: any) => i.email)).toContain("falla@prueba.test");
    m.estado.falla = false;
    const re = await llamar(m.h, "POST", `team/invitations/${cuerpo.id}/resend`, { cookie: m.A.cookie, body: {} });
    expect(re.status).toBe(200);
    await m.esperarLlamadas(1);
    const reenviada = correoCon(m.llamadas, { asunto: INVITA_A, para: "falla@prueba.test" });
    expect(reenviada.para).toBe("falla@prueba.test");
    expect(reenviada.texto).toContain("https://app.prueba.test/acceso/invitacion?t=");
  });

  it("C27 · la baja borra las invitaciones y tokens de la empresa", async () => {
    const m = await armar();
    const { token: tp } = await invitarYLeer(m, m.A.cookie, "pendiente@prueba.test", "editor");
    expect((await llamar(m.h, "POST", "team/usr_editor_a/reset-link", { cookie: m.A.cookie, body: {} })).status).toBe(200);
    await m.esperarLlamadas(2);
    await invitarYLeer(m, m.B.cookie, "de-b@prueba.test", "lector");
    expect(JSON.stringify(await m.store.collection<any>("tokens").find())).toContain(m.A.oid);
    const res = await llamar(m.h, "DELETE", "org", { cookie: m.A.cookie, body: { confirmacion: "Empresa Prueba" } });
    expect(res.status).toBe(200);
    const tokens = JSON.stringify(await m.store.collection<any>("tokens").find());
    expect(tokens).not.toContain(m.A.oid);
    expect(tokens).not.toContain("pendiente@prueba.test");
    expect(tokens).not.toContain("editor@prueba.test");
    expect((await llamar(m.h, "GET", `auth/invitation/${tp}`)).status).toBeGreaterThanOrEqual(400);
    expect((await m.equipo(m.B.cookie)).invitaciones.map((i: any) => i.email)).toContain("de-b@prueba.test");
  });

  it("C28 · un reset-link nuevo anula el anterior", async () => {
    const m = await armar();
    expect((await llamar(m.h, "POST", "team/usr_editor_a/reset-link", { cookie: m.A.cookie, body: {} })).status).toBe(200);
    await m.esperarLlamadas(1);
    const enlaces = () => correosCon(m.llamadas, { asunto: RESTABLECER, para: "editor@prueba.test" });
    const r1 = tokenDe(enlaces()[0]!);
    enT(T + MIN);
    expect((await llamar(m.h, "POST", "team/usr_editor_a/reset-link", { cookie: m.A.cookie, body: {} })).status).toBe(200);
    await m.esperarLlamadas(2);
    const r2 = tokenDe(enlaces()[1]!);
    expect(r2).not.toBe(r1);
    const res = await llamar(m.h, "POST", "auth/reset", { body: { token: r1, password: "clave-nueva-2" } });
    expect(res.status).toBe(410);
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "editor@prueba.test", password: "secreta456" } })).status).toBe(200);
  });

  it("C29 · la invitación de otra empresa no anula la de A", async () => {
    const m = await armar();
    const { token: ta } = await invitarYLeer(m, m.A.cookie, "compartida@prueba.test", "editor");
    const idA = (await m.equipo(m.A.cookie)).invitaciones.find((i: any) => i.email === "compartida@prueba.test").id;
    enT(T + HORA);
    const { res, token: tb } = await invitarYLeer(m, m.B.cookie, "compartida@prueba.test", "lector");
    expect(res.status).toBe(201);
    expect(tb).not.toBe(ta);
    const verA = await (await llamar(m.h, "GET", `auth/invitation/${ta}`)).json();
    expect(verA).toMatchObject({ empresa: "Empresa Prueba", rol: "editor" });
    const verB = await (await llamar(m.h, "GET", `auth/invitation/${tb}`)).json();
    expect(verB).toMatchObject({ empresa: "Empresa Otra", rol: "lector" });
    const deA = (await m.equipo(m.A.cookie)).invitaciones.filter((i: any) => i.email === "compartida@prueba.test");
    const deB = (await m.equipo(m.B.cookie)).invitaciones.filter((i: any) => i.email === "compartida@prueba.test");
    expect(deA).toHaveLength(1);
    expect(deA[0].id).toBe(idA);
    expect(deB).toHaveLength(1);
  });

  it("C30 · aceptada una invitación, la de otra empresa responde 409", async () => {
    const m = await armar();
    const { token: ta } = await invitarYLeer(m, m.A.cookie, "compartida@prueba.test", "editor");
    enT(T + HORA);
    const { token: tb } = await invitarYLeer(m, m.B.cookie, "compartida@prueba.test", "lector");
    expect((await m.aceptar(tb, "Compartida", "clave-nueva-1")).status).toBe(201);
    const segunda = await m.aceptar(ta, "Compartida", "clave-nueva-2");
    expect(segunda.status).toBe(409);
    expect((await segunda.json()).error).toBe(YA_EXISTE);
    const us = (await m.users()).filter((u) => u.email === "compartida@prueba.test");
    expect(us).toHaveLength(1);
    expect(us[0].orgId).toBe(m.B.oid);
    expect(us[0].role).toBe("lector");
  });
});
