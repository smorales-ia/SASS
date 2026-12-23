/**
 * RF-51 · segundo factor en el núcleo (C1 a C15 y C17 a C22). Reloj simulado, correo en consola, sin red.
 * Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import PizZip from "pizzip";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { base32Decode, totp } from "../src/plataforma/totp";
import type { Pack } from "../src/types";

const T = new Date("2026-12-01T12:00:00.000Z").getTime();
const CLAVE = "clave-de-prueba";
const ADMIN = "admin@prueba.test";
const EDITOR = "editor@prueba.test";
const CODIGO_ERRADO = { error: "El código no es válido. Revisa tu app de autenticación y vuelve a intentar." };
const TERMINO = { error: "Tu sesión terminó. Vuelve a entrar." };
const DEMASIADOS = { error: "Demasiados intentos. Espera unos minutos y vuelve a intentar." };
const EXIGE = "Tu empresa exige el segundo factor.";
const RESPALDO = /^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};
const COOKIE = sessionCookieName(pack.id);

type Metodo = "GET" | "POST" | "PATCH" | "DELETE";
type Fila = Record<string, any>;

const avanzar = (segundos: number) => vi.setSystemTime(Date.now() + segundos * 1000);
const codigoDe = (secreto: string, desfase = 0) => totp(base32Decode(secreto), Math.floor(Date.now() / 1000) + desfase);
/** Seis dígitos que no valen en ningún paso de la ventana */
const codigoErrado = (secreto: string) => {
  const validos = [-30, 0, 30].map((d) => codigoDe(secreto, d));
  return ["000000", "111111", "222222", "333333"].find((c) => !validos.includes(c))!;
};
const cookieDe = (res: Response) => {
  const par = res.headers.getSetCookie().map((c) => c.split(";")[0]).find((c) => c.startsWith(`${COOKIE}=`) && c !== `${COOKIE}=`);
  return par;
};

async function esperar(res: Response, status: number, cuerpo?: Fila, etiqueta = "") {
  const texto = await res.text();
  expect(res.status, `${etiqueta} ${texto}`).toBe(status);
  if (cuerpo) expect(JSON.parse(texto), etiqueta).toEqual(cuerpo);
}

async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "segundo-factor-"));
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = (metodo: Metodo, ruta: string, init: { cookie?: string; body?: unknown; ip?: string; bearer?: string } = {}) =>
    h[metodo](
      new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: {
          ...(init.cookie ? { cookie: init.cookie } : {}),
          ...(init.ip ? { "x-real-ip": init.ip } : {}),
          ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
          ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      }),
      { params: Promise.resolve({ path: ruta.split("/") }) },
    );

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: email.split("@")[0], email, password: CLAVE } });
    expect(res.status).toBe(201);
    return cookieDe(res)!;
  };
  const admin = await registrar("Estudio Prueba", ADMIN);
  const otro = await registrar("Otra Prueba", "otro@prueba.test");
  const usuarios = () => store.collection<any>("users").find() as Promise<Fila[]>;
  const usuario = async (email: string) => (await usuarios()).find((u) => u.email === email)!;
  await store.collection<any>("users").insert({
    id: "usr_editor_prueba",
    orgId: (await usuario(ADMIN)).orgId,
    email: EDITOR,
    name: "editor",
    role: "editor",
    passwordHash: await hashPassword(CLAVE),
    createdAt: new Date().toISOString(),
    correoVerificado: true,
  });

  const login = (email = EDITOR, ip?: string) => llamar("POST", "auth/login", { ip, body: { email, password: CLAVE } });
  const loginTotp = (challenge: string, code: string, ip?: string) => llamar("POST", "auth/login/totp", { ip, body: { challenge, code } });
  const sesionDe = async (email: string) => {
    const res = await login(email);
    expect(res.status).toBe(200);
    return cookieDe(res)!;
  };
  const editor = await sesionDe(EDITOR);

  const factor = async (cookie: string) => ((await (await llamar("GET", "auth/me", { cookie })).json()) as Fila).user.segundoFactor;
  const setup = async (cookie = editor) => {
    const res = await llamar("POST", "auth/totp/setup", { cookie });
    expect(res.status, "setup").toBe(200);
    return (await res.json()) as { secret: string; otpauth: string };
  };
  /** Activa el factor y adelanta el reloj para que el paso usado no estorbe a los códigos que siguen */
  async function activar(cookie = editor) {
    const { secret } = await setup(cookie);
    const res = await llamar("POST", "auth/totp/enable", { cookie, body: { code: codigoDe(secret) } });
    expect(res.status, "enable").toBe(200);
    const { backupCodes } = (await res.json()) as { backupCodes: string[] };
    avanzar(90);
    return { secret, backupCodes };
  }
  /** `auth/login` de quien tiene un paso pendiente: su `challenge` */
  async function desafio(email = EDITOR, ip?: string) {
    const res = await login(email, ip);
    expect(res.status).toBe(200);
    const cuerpo = (await res.json()) as Fila;
    expect(cuerpo.segundoFactor, "el ingreso pide el segundo factor").toBeTruthy();
    return cuerpo as { segundoFactor: string; challenge: string; secret: string; otpauth: string };
  }

  const bitacora = async (accion: string) =>
    (((await (await llamar("GET", "audit", { cookie: admin })).json()) as { items: Fila[] }).items).filter((e) => e.action === accion);
  const avisos = async (evento: string) => ((await store.collection<any>("avisos").find()) as Fila[]).filter((a) => a.evento === evento);
  const sesiones = async () => (await store.collection<any>("sesiones").find()).length;
  const exigir = async (valor: boolean) => expect((await llamar("PATCH", "settings", { cookie: admin, body: { exigirSegundoFactor: valor } })).status).toBe(200);

  return { store, llamar, admin, otro, editor, usuario, usuarios, login, loginTotp, sesionDe, factor, setup, activar, desafio, bitacora, avisos, sesiones, exigir };
}
type Mundo = Awaited<ReturnType<typeof armar>>;

/** Un aviso, por correo, para el editor */
async function unAvisoAlEditor(m: Mundo, evento: string) {
  const uid = (await m.usuario(EDITOR)).id;
  const regs = await m.avisos(evento);
  expect(regs, evento).toHaveLength(1);
  expect(regs[0]).toMatchObject({ uid, canal: "correo" });
}

describe("RF-51 · segundo factor", () => {
  beforeEach(() => {
    vi.stubEnv("CORREO_PROVEEDOR", "");
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("C1 · setup deja un secreto pendiente y cifrado", async () => {
    const m = await armar();
    const { secret, otpauth } = await m.setup();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(otpauth.startsWith("otpauth://totp/")).toBe(true);
    expect(otpauth).toContain(`secret=${secret}`);
    expect(otpauth).toContain("issuer=");
    expect(otpauth).toContain("digits=6");
    expect(await m.factor(m.editor)).toBe(false);
    expect(JSON.stringify(await m.usuario(EDITOR))).not.toContain(secret);
  });

  it("C2 · enable activa el factor y entrega 10 códigos", async () => {
    const m = await armar();
    const { secret, backupCodes } = await m.activar();
    expect(backupCodes).toHaveLength(10);
    expect(new Set(backupCodes).size).toBe(10);
    for (const c of backupCodes) expect(c).toMatch(RESPALDO);
    expect(await m.factor(m.editor)).toBe(true);
    const registro = JSON.stringify(await m.usuario(EDITOR));
    expect(registro).not.toContain(secret);
    for (const c of backupCodes) expect(registro).not.toContain(c);
  });

  it("C3 · enable con código errado o sin setup", async () => {
    const m = await armar();
    const { secret } = await m.setup();
    await esperar(await m.llamar("POST", "auth/totp/enable", { cookie: m.editor, body: { code: codigoErrado(secret) } }), 400, CODIGO_ERRADO, "errado");
    await esperar(await m.llamar("POST", "auth/totp/enable", { cookie: m.admin, body: { code: "123456" } }), 400, CODIGO_ERRADO, "sin setup");
    expect(await m.factor(m.editor)).toBe(false);
    expect(await m.factor(m.admin)).toBe(false);
  });

  it("C4 · setup con el factor activo", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    await esperar(await m.llamar("POST", "auth/totp/setup", { cookie: m.editor }), 409, { error: "El segundo factor ya está activo." });
    const { challenge } = await m.desafio();
    const res = await m.loginTotp(challenge, codigoDe(secret));
    expect(res.status).toBe(200);
    expect(cookieDe(res)).toBeTruthy();
  });

  it("C5 · solo sale el booleano", async () => {
    const m = await armar();
    await m.activar();
    const registro = await m.usuario(EDITOR);
    const { passwordHash: _p, ...resto } = registro;
    const guardado = JSON.stringify(resto);
    const secretos = guardado.match(/v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) ?? [];
    const huellas = guardado.match(/\b[0-9a-f]{64}\b/g) ?? [];
    expect(secretos.length, "el secreto cifrado está guardado").toBeGreaterThanOrEqual(1);
    expect(huellas.length, "las huellas de los códigos están guardadas").toBeGreaterThanOrEqual(10);

    const team = await (await m.llamar("GET", "team", { cookie: m.admin })).text();
    const yo = await (await m.llamar("GET", "auth/me", { cookie: m.editor })).text();
    const zip = await m.llamar("GET", "org/export", { cookie: m.admin });
    expect(zip.status).toBe(200);
    const personas = new PizZip(Buffer.from(await zip.arrayBuffer())).file("personas.json")!.asText();
    const miembro = (lista: Fila[]) => lista.find((u) => u.email === EDITOR)!;
    expect(miembro((JSON.parse(team) as Fila).miembros).segundoFactor).toBe(true);
    expect((JSON.parse(yo) as Fila).user.segundoFactor).toBe(true);
    expect(miembro(JSON.parse(personas) as Fila[]).segundoFactor).toBe(true);
    for (const texto of [team, yo, personas]) for (const x of [...secretos, ...huellas]) expect(texto).not.toContain(x);
  });

  it("C6 · la contraseña sola no abre sesión", async () => {
    const m = await armar();
    await m.activar();
    const sesionesAntes = await m.sesiones();
    const ingresosAntes = (await m.bitacora("inicio de sesión")).length;
    const res = await m.login();
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toBeNull();
    const cuerpo = (await res.json()) as Fila;
    expect(cuerpo.segundoFactor).toBe("codigo");
    expect(typeof cuerpo.challenge).toBe("string");
    expect(await m.sesiones()).toBe(sesionesAntes);
    expect(await m.bitacora("inicio de sesión")).toHaveLength(ingresosAntes);
  });

  it("C7 · el código abre la sesión", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    const ingresosAntes = (await m.bitacora("inicio de sesión")).length;
    const { challenge } = await m.desafio();
    const res = await m.loginTotp(challenge, codigoDe(secret));
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toMatch(/Max-Age=1209600\b/);
    expect(((await res.json()) as Fila).user.email).toBe(EDITOR);
    expect((await m.llamar("GET", "auth/me", { cookie: cookieDe(res) })).status).toBe(200);
    expect(await m.bitacora("inicio de sesión")).toHaveLength(ingresosAntes + 1);
  });

  it("C8 · código de respaldo de un solo uso", async () => {
    const m = await armar();
    const { backupCodes } = await m.activar();
    const a = await m.desafio();
    expect((await m.loginTotp(a.challenge, backupCodes[0])).status).toBe(200);
    const b = await m.desafio();
    await esperar(await m.loginTotp(b.challenge, backupCodes[0]), 401, CODIGO_ERRADO);
  });

  it("C9 · código TOTP ya usado", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    const code = codigoDe(secret);
    expect((await m.loginTotp((await m.desafio()).challenge, code)).status).toBe(200);
    await esperar(await m.loginTotp((await m.desafio()).challenge, code), 401, CODIGO_ERRADO);
  });

  it("C10 · challenge vencido, alterado o gastado", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    const viejo = (await m.desafio()).challenge;
    avanzar(6 * 60);
    await esperar(await m.loginTotp(viejo, codigoDe(secret)), 401, TERMINO, "vencido");

    const bueno = (await m.desafio()).challenge;
    const i = Math.floor(bueno.length / 2);
    const alterado = `${bueno.slice(0, i)}${bueno[i] === "A" ? "B" : "A"}${bueno.slice(i + 1)}`;
    await esperar(await m.loginTotp(alterado, codigoDe(secret)), 401, TERMINO, "alterado");
    await esperar(await m.llamar("GET", "auth/me", { bearer: bueno }), 401, TERMINO, "como sesión");

    expect((await m.loginTotp(bueno, codigoDe(secret))).status).toBe(200);
    avanzar(30);
    await esperar(await m.loginTotp(bueno, codigoDe(secret)), 401, TERMINO, "gastado");
  });

  it("C11 · los códigos errados cuentan en intentos", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    const ip = "203.0.113.7";
    for (let n = 1; n <= 8; n++) {
      const { challenge } = await m.desafio(EDITOR, ip);
      await esperar(await m.loginTotp(challenge, codigoErrado(secret), ip), 401, CODIGO_ERRADO, `fallo ${n}`);
    }
    // el `challenge` del 9.º se pide desde otra IP, que no está bloqueada
    const { challenge } = await m.desafio(EDITOR, "203.0.113.99");
    await esperar(await m.loginTotp(challenge, codigoDe(secret), ip), 429, DEMASIADOS, "código correcto");
    await esperar(await m.login(EDITOR, ip), 429, DEMASIADOS, "contraseña correcta");
  });

  it("C12 · solo un admin exige el factor", async () => {
    const m = await armar();
    await m.exigir(true);
    const ajustes = async () => ((await (await m.llamar("GET", "settings", { cookie: m.admin })).json()) as Fila).settings;
    expect((await ajustes()).exigirSegundoFactor).toBe(true);
    await esperar(await m.llamar("PATCH", "settings", { cookie: m.editor, body: { exigirSegundoFactor: false } }), 403, { error: "Tu rol no permite esta acción" });
    expect((await ajustes()).exigirSegundoFactor).toBe(true);
  });

  it("C13 · inscribir al entrar cuando la empresa lo exige", async () => {
    const m = await armar();
    await m.exigir(true);
    const res = await m.login();
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toBeNull();
    const paso = (await res.json()) as Fila;
    expect(paso.segundoFactor).toBe("inscribir");
    expect(typeof paso.challenge).toBe("string");
    expect(paso.secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(paso.otpauth).toContain(`secret=${paso.secret}`);
    const fin = await m.loginTotp(paso.challenge, codigoDe(paso.secret));
    expect(fin.status).toBe(200);
    expect(cookieDe(fin)).toBeTruthy();
    expect(((await fin.json()) as Fila).backupCodes).toHaveLength(10);
    expect((await m.desafio()).segundoFactor).toBe("codigo");
  });

  it("C14 · sin factor ni exigencia, entrar no cambia", async () => {
    const m = await armar();
    const res = await m.login();
    expect(res.status).toBe(200);
    expect(cookieDe(res)).toBeTruthy();
    const cuerpo = (await res.json()) as Fila;
    expect(cuerpo.user.email).toBe(EDITOR);
    expect(cuerpo.challenge).toBeUndefined();
  });

  it("C15 · un admin quita el factor de otra persona", async () => {
    const m = await armar();
    await m.activar();
    const id = (await m.usuario(EDITOR)).id;
    await esperar(await m.llamar("DELETE", `team/${id}/totp`, { cookie: m.admin }), 200, { ok: true });
    const team = (await (await m.llamar("GET", "team", { cookie: m.admin })).json()) as { miembros: Fila[] };
    expect(team.miembros.find((u) => u.id === id)!.segundoFactor).toBe(false);
    const res = await m.login();
    expect(cookieDe(res)).toBeTruthy();
    expect(((await res.json()) as Fila).challenge).toBeUndefined();
    const entradas = await m.bitacora("segundo factor quitado");
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({ by: ADMIN, detail: EDITOR });
    await unAvisoAlEditor(m, "segundo_factor_quitado");
  });

  it("C17 · quitar: rol, a sí mismo, otra empresa y sin factor", async () => {
    const m = await armar();
    await m.activar();
    const editorId = (await m.usuario(EDITOR)).id;
    const adminId = (await m.usuario(ADMIN)).id;
    await esperar(await m.llamar("DELETE", `team/${adminId}/totp`, { cookie: m.editor }), 403, { error: "Tu rol no permite esta acción" }, "(a)");
    // para (d) hace falta una persona sin factor que no sea el admin que llama
    await m.store.collection<any>("users").insert({ id: "usr_lector_prueba", orgId: (await m.usuario(ADMIN)).orgId, email: "lector@prueba.test", name: "lector", role: "lector", passwordHash: "x", createdAt: new Date().toISOString() });
    await m.activar(m.admin);
    await esperar(await m.llamar("DELETE", `team/${adminId}/totp`, { cookie: m.admin }), 400, { error: "No puedes quitar tu propio segundo factor" }, "(b)");
    expect(await m.factor(m.admin)).toBe(true);
    await esperar(await m.llamar("DELETE", `team/${editorId}/totp`, { cookie: m.otro }), 404, { error: "La persona no existe" }, "(c)");
    expect(await m.factor(m.editor)).toBe(true);
    await esperar(await m.llamar("DELETE", "team/usr_lector_prueba/totp", { cookie: m.admin }), 200, undefined, "(d)");
    expect(await m.bitacora("segundo factor quitado")).toHaveLength(0);
    expect(await m.avisos("segundo_factor_quitado")).toHaveLength(0);
  });

  it("C18 · la persona desactiva su factor con el código de su app", async () => {
    const m = await armar();
    const { secret, backupCodes } = await m.activar();
    await esperar(await m.llamar("POST", "auth/totp/disable", { cookie: m.editor, body: { code: codigoDe(secret) } }), 200, { ok: true });
    expect(await m.factor(m.editor)).toBe(false);
    const res = await m.login();
    expect(cookieDe(res)).toBeTruthy();
    expect(((await res.json()) as Fila).challenge).toBeUndefined();
    const entradas = await m.bitacora("segundo factor desactivado");
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({ by: EDITOR, detail: EDITOR });
    await unAvisoAlEditor(m, "segundo_factor_desactivado");
    const nuevos = await m.activar();
    expect(nuevos.backupCodes).toHaveLength(10);
    for (const c of nuevos.backupCodes) expect(backupCodes).not.toContain(c);
    const paso = await m.desafio();
    expect(paso.segundoFactor).toBe("codigo");
    await esperar(await m.loginTotp(paso.challenge, backupCodes[1]), 401, CODIGO_ERRADO);
  });

  it("C19 · desactivar con código errado, de respaldo o sin factor", async () => {
    const m = await armar();
    const { secret, backupCodes } = await m.activar();
    const desactivar = (cookie: string, code: string) => m.llamar("POST", "auth/totp/disable", { cookie, body: { code } });
    await esperar(await desactivar(m.editor, codigoErrado(secret)), 400, CODIGO_ERRADO, "(a)");
    expect(await m.factor(m.editor)).toBe(true);
    expect(await m.bitacora("segundo factor desactivado")).toHaveLength(0);
    await esperar(await desactivar(m.editor, backupCodes[0]), 200, { ok: true }, "(b)");
    expect(await m.factor(m.editor)).toBe(false);
    await esperar(await desactivar(m.admin, "123456"), 400, CODIGO_ERRADO, "(c)");
  });

  it("C20 · con la exigencia no se desactiva", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    await m.exigir(true);
    await esperar(await m.llamar("POST", "auth/totp/disable", { cookie: m.editor, body: { code: codigoDe(secret) } }), 409, { error: EXIGE });
    expect(await m.factor(m.editor)).toBe(true);
    expect(await m.bitacora("segundo factor desactivado")).toHaveLength(0);
    expect(await m.avisos("segundo_factor_desactivado")).toHaveLength(0);
  });

  it("C21 · generar códigos de respaldo nuevos", async () => {
    const m = await armar();
    const { secret, backupCodes } = await m.activar();
    await m.exigir(true);
    const generar = (code: string) => m.llamar("POST", "auth/totp/backup-codes", { cookie: m.editor, body: { code } });
    const res = await generar(codigoDe(secret));
    expect(res.status).toBe(200);
    const nuevos = ((await res.json()) as Fila).backupCodes as string[];
    expect(nuevos).toHaveLength(10);
    expect(new Set(nuevos).size).toBe(10);
    for (const c of nuevos) {
      expect(c).toMatch(RESPALDO);
      expect(backupCodes).not.toContain(c);
    }
    const registro = JSON.stringify(await m.usuario(EDITOR));
    for (const c of nuevos) expect(registro).not.toContain(c);
    await esperar(await m.loginTotp((await m.desafio()).challenge, backupCodes[0]), 401, CODIGO_ERRADO);
    expect((await m.loginTotp((await m.desafio()).challenge, nuevos[0])).status).toBe(200);
    const entradas = await m.bitacora("códigos de respaldo nuevos");
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({ by: EDITOR, detail: EDITOR });
    await unAvisoAlEditor(m, "codigos_respaldo_nuevos");
    await esperar(await generar(codigoErrado(secret)), 400, CODIGO_ERRADO);
    expect(await m.bitacora("códigos de respaldo nuevos")).toHaveLength(1);
    expect(await m.avisos("codigos_respaldo_nuevos")).toHaveLength(1);
  });

  it("C22 · desactivar y generar cuentan en intentos", async () => {
    const m = await armar();
    const { secret } = await m.activar();
    const ip = "203.0.113.8";
    const pedir = (ruta: string, code: string) => m.llamar("POST", ruta, { cookie: m.editor, ip, body: { code } });
    for (const ruta of ["auth/totp/disable", "auth/totp/backup-codes"]) {
      for (let n = 1; n <= 4; n++) await esperar(await pedir(ruta, codigoErrado(secret)), 400, CODIGO_ERRADO, `${ruta} ${n}`);
    }
    await esperar(await pedir("auth/totp/disable", codigoDe(secret)), 429, DEMASIADOS, "9.º");
    expect(await m.factor(m.editor)).toBe(true);
    await esperar(await m.login(EDITOR, ip), 429, DEMASIADOS, "contraseña");
  });
});
