/**
 * RF-30 · textos fijos de los avisos y aviso de contraseña cambiada. C12 y C13 son comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { TEXTOS_AVISOS as textosTipado, textoAviso } from "../src/avisos/textos";
import { catalogoAvisos } from "../src/avisos/catalogo";

const TEXTOS_AVISOS = textosTipado as unknown as Record<string, { asunto: string; cuerpo: string }>;
import type { Pack } from "../src/types";

const V = {
  producto: "Producto Prueba",
  nombre: "Persona Prueba",
  empresa: "Empresa Prueba",
  enlace: "https://app.prueba.test/x",
  dias: "3",
  invitador: "Admin Prueba",
  rol: "editor",
  fecha: "5 de diciembre de 2026",
  plan: "Profesional",
  monto: "12.000",
  periodo: "diciembre de 2026",
  motivo: "Motivo Prueba",
  porcentaje: "80",
  usados: "24",
  limite: "30",
  // RF-56: la unidad del cupo llega como variable (`pack.branding.jobNoun.plural`)
  unidad: "operaciones",
  trabajo: "Trabajo Prueba",
  operador: "Operador Prueba",
  proveedor: "OneDrive",
};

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

const CUOTA = {
  asunto: "Usaste el 80 % de tu plan este mes",
  cuerpo: "Empresa Prueba usó 24 de 30 operaciones del plan Profesional este mes. Puedes cambiar de plan en https://app.prueba.test/x.",
};
const ESPERADO: Record<string, { asunto: string; cuerpo: string }> = {
  carpeta_vencida: {
    asunto: "El acceso a tu carpeta venció",
    cuerpo: "El acceso de Empresa Prueba a su carpeta en OneDrive venció. Los documentos nuevos se guardan en la carpeta interna de Producto Prueba. Conéctala de nuevo en https://app.prueba.test/x.",
  },
  bienvenida: {
    asunto: "Tu cuenta en Producto Prueba está lista",
    cuerpo: "Hola Persona Prueba. Creaste la cuenta de Empresa Prueba. Tienes 3 días de prueba con todas las funciones. Te dejamos los primeros pasos en https://app.prueba.test/x.",
  },
  verificar_correo: {
    asunto: "Confirma tu correo",
    cuerpo: "Hola Persona Prueba. Para confirmar tu correo en Producto Prueba, usa este enlace: https://app.prueba.test/x. Vence en 24 horas.",
  },
  invitacion: {
    asunto: "Admin Prueba te invitó a Empresa Prueba",
    cuerpo: "Admin Prueba te invitó a trabajar en Empresa Prueba en Producto Prueba con el rol editor. Acepta la invitación en https://app.prueba.test/x. Vence en 7 días.",
  },
  recuperar_contrasena: {
    asunto: "Crea una contraseña nueva",
    cuerpo: "Recibimos un pedido para crear una contraseña nueva en Producto Prueba. Usa este enlace: https://app.prueba.test/x. Vence en 1 hora. Si no lo pediste, ignora este correo.",
  },
  contrasena_cambiada: {
    asunto: "Tu contraseña cambió",
    cuerpo: "La contraseña de tu cuenta en Producto Prueba cambió el 5 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.",
  },
  bienvenida_recordatorio: {
    asunto: "Tu primer documento en Producto Prueba",
    cuerpo: "Hola Persona Prueba. Aún no generas tu primer documento. Puedes probar con un documento de muestra en https://app.prueba.test/x.",
  },
  prueba_por_terminar: {
    asunto: "Tu prueba termina en 3 días",
    cuerpo: "La prueba de Empresa Prueba en Producto Prueba termina el 5 de diciembre de 2026. Para seguir generando documentos, elige un plan en https://app.prueba.test/x. Tus datos se conservan.",
  },
  prueba_terminada: {
    asunto: "Tu prueba terminó",
    cuerpo: "La prueba de Empresa Prueba terminó. Tu cuenta quedó en solo lectura: puedes ver y exportar tus datos. Para seguir, elige un plan en https://app.prueba.test/x.",
  },
  pago_recibido: {
    asunto: "Recibimos tu pago",
    cuerpo: "Recibimos el pago de 12.000 por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.",
  },
  pago_fallido: {
    asunto: "No pudimos cobrar tu plan",
    cuerpo: "No pudimos cobrar el plan Profesional de Empresa Prueba: Motivo Prueba. Actualiza el medio de pago en https://app.prueba.test/x antes del 5 de diciembre de 2026 para evitar la suspensión.",
  },
  cuenta_suspendida: {
    asunto: "Tu cuenta quedó suspendida",
    cuerpo: "La cuenta de Empresa Prueba en Producto Prueba quedó suspendida (Motivo Prueba). Puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan en https://app.prueba.test/x.",
  },
  cuenta_reactivada: {
    asunto: "Tu cuenta está activa",
    cuerpo: "La cuenta de Empresa Prueba en Producto Prueba está activa otra vez.",
  },
  cuota_80: CUOTA,
  cuota_100: CUOTA,
  trabajo_listo: {
    asunto: "Un documento espera tu revisión",
    cuerpo: "El trabajo «Trabajo Prueba» está listo para revisar en https://app.prueba.test/x.",
  },
  soporte_ingreso: {
    asunto: "Ingreso de soporte en tu cuenta",
    cuerpo: "Operador Prueba ingresó a Empresa Prueba en modo solo lectura el 5 de diciembre de 2026 por este motivo: Motivo Prueba.",
  },
  operador_pago_sin_plan: {
    asunto: "Pago sin plan asociado",
    cuerpo: "Empresa Prueba pagó 12.000 y el pago no corresponde a ningún plan pedido. Revísalo en la consola: https://app.prueba.test/x.",
  },
  operador_cobro_vencido: {
    asunto: "Cobro automático sin pago",
    cuerpo: "Empresa Prueba no registra un pago del cobro automático desde el 5 de diciembre de 2026. La cuenta quedó con el pago pendiente. Revísala en la consola: https://app.prueba.test/x.",
  },
  operador_pago_devuelto: {
    asunto: "Pago devuelto",
    cuerpo: "El pago de 12.000 de Empresa Prueba fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en la consola: https://app.prueba.test/x.",
  },
  segundo_factor_quitado: {
    asunto: "Quitaron tu segundo factor",
    cuerpo: "Un administrador de Empresa Prueba quitó el segundo factor de tu cuenta en Producto Prueba el 5 de diciembre de 2026. Puedes volver a activarlo en Seguridad.",
  },
  segundo_factor_desactivado: {
    asunto: "Tu segundo factor se desactivó",
    cuerpo: "El segundo factor de tu cuenta en Producto Prueba se desactivó el 5 de diciembre de 2026. Si no fuiste tú, escríbenos respondiendo este correo.",
  },
  codigos_respaldo_nuevos: {
    asunto: "Tus códigos de respaldo cambiaron",
    cuerpo: "Se generaron 10 códigos de respaldo nuevos para tu cuenta en Producto Prueba el 5 de diciembre de 2026. Los anteriores ya no sirven. Si no fuiste tú, escríbenos respondiendo este correo.",
  },
  operador_respaldo_atrasado: {
    asunto: "Sin respaldo hace más de 48 horas",
    cuerpo: "Producto Prueba lleva más de 48 horas sin un respaldo nuevo. Último respaldo: 5 de diciembre de 2026. Revisa la consola: https://app.prueba.test/x.",
  },
  operador_pago_manual: {
    asunto: "Pedido de plan con pago manual",
    cuerpo: "Empresa Prueba pidió el plan Profesional. Coordina el pago y regístralo en la consola: https://app.prueba.test/x.",
  },
};

describe("RF-30 · textos fijos", () => {
  it("C1 · los eventos (#92 suma operador_cobro_vencido; #67 carpeta_vencida y carpeta_vigilada; la tabla, los dos de #63, los cuatro de #64 y los de #66 RF-72 y RF-74)", () => {
    expect(Object.keys(TEXTOS_AVISOS).sort()).toEqual(EVENTOS);
  });

  it("C2 · cada texto es el de la tabla con sus variables", () => {
    // el texto de `vencimiento_proximo` (#66 RF-72) lo mide literal tareas-vencimientos.test.ts · C9
    // el de `resumen_mensual` (#66 RF-74) lo mide literal tareas-resumen-mensual.test.ts · C12
    // el de `carpeta_vigilada` (#67 RF-78) lo mide literal carpeta-vigilada.test.ts · C12
    // el de `resumen_noche` (#67 RF-80) lo mide literal trabajo-nocturno.test.ts · C16
    for (const e of EVENTOS.filter((x) => x !== "vencimiento_proximo" && x !== "resumen_mensual" && x !== "carpeta_vigilada" && x !== "resumen_noche")) {
      expect(textoAviso(e, V), e).toEqual(ESPERADO[e]);
    }
  });

  it("C16 · textos del segundo factor", () => {
    for (const e of ["segundo_factor_quitado", "segundo_factor_desactivado", "codigos_respaldo_nuevos"]) {
      const entrada = (catalogoAvisos as unknown as Record<string, { destinatarios: string; canales: string[]; apagable: boolean }>)[e];
      expect(entrada, e).toMatchObject({ destinatarios: "usuario", canales: ["correo"], apagable: false });
      expect(textoAviso(e, V), e).toEqual(ESPERADO[e]);
    }
  });

  it("C3 · sin variables sin reemplazar", () => {
    for (const e of EVENTOS) {
      const t = textoAviso(e, V);
      expect(t.asunto, e).not.toMatch(/[{}]/);
      expect(t.cuerpo, e).not.toMatch(/[{}]/);
    }
  });

  it("C4 · una variable sin valor sale ______", () => {
    const esperado = "Hola ______. Para confirmar tu correo en Producto Prueba, usa este enlace: https://app.prueba.test/v. Vence en 24 horas.";
    const base = { producto: "Producto Prueba", enlace: "https://app.prueba.test/v" };
    expect(textoAviso("verificar_correo", base).cuerpo).toBe(esperado);
    expect(textoAviso("verificar_correo", { ...base, nombre: "" }).cuerpo).toBe(esperado);
  });

  it("C5 · un valor con llaves queda literal", () => {
    const t = textoAviso("bienvenida", { ...V, nombre: "{empresa}" });
    expect(t.cuerpo.startsWith("Hola {empresa}. Creaste la cuenta de Empresa Prueba.")).toBe(true);
  });

  it("C6 · RN-06 sin exclamaciones ni proveedores de IA", () => {
    for (const e of EVENTOS) {
      for (const t of [TEXTOS_AVISOS[e].asunto, TEXTOS_AVISOS[e].cuerpo]) {
        expect(t.length, e).toBeGreaterThan(0);
        expect(t, e).not.toContain("!");
        expect(t, e).not.toContain("¡");
        expect(t, e).not.toMatch(/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i);
      }
    }
  });

  it("C7 · un evento sin texto lanza", () => {
    expect(() => textoAviso("evento_inexistente", V)).toThrowError(/evento_inexistente/);
  });
});

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
interface Mundo {
  app: Capabase;
  store: MemoryStore;
  h: Handlers;
  cookie: string;
  uid1: string;
  uid2: string;
}

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function entrar(h: Handlers, email: string, password: string): Promise<string> {
  const res = await llamar(h, "POST", "auth/login", { body: { email, password } });
  expect(res.status).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

/** Escenario E: un `Capabase` con `MemoryStore`, sin `CORREO_PROVEEDOR`, reloj en 2026-12-05T02:30:00Z */
async function escenarioE(correo?: { proveedor: "consola"; enviar: (m: unknown) => Promise<void> }): Promise<Mundo> {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "textos-"));
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir, store, storage: new LocalStorage(path.join(dataDir, "f")), gateway: new LocalGateway(), secret: "s", demo: false, ...(correo ? { correo: correo as never } : {}) });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Handlers;
  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Persona Uno", email: "persona1@prueba.test", password: "clave-vieja-1" } });
  expect(reg.status).toBe(201);
  const cookie = (reg.headers.get("set-cookie") ?? "").split(";")[0];
  const u1 = (await store.collection<any>("users").find()).find((x) => x.email === "persona1@prueba.test");
  const uid2 = "usr_persona2_prueba";
  await store.collection<any>("users").insert({ id: uid2, orgId: u1.orgId, email: "persona2@prueba.test", name: "Persona Dos", role: "editor", passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() });
  for (const r of await store.collection<any>("avisos").find()) await store.collection<any>("avisos").remove(r.id);
  return { app, store, h, cookie, uid1: u1.id, uid2 };
}

const cambios = (m: Mundo) => m.store.collection<any>("avisos").find((r: any) => r.evento === "contrasena_cambiada");

describe("RF-30 · aviso de contraseña cambiada", () => {
  beforeEach(() => {
    vi.stubEnv("CORREO_PROVEEDOR", "");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T02:30:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  const CUERPO = "La contraseña de tu cuenta en Producto Prueba cambió el 4 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.";

  it("C8 · cambiar la contraseña emite contrasena_cambiada", async () => {
    const m1 = await escenarioE();
    const r1 = await llamar(m1.h, "POST", "auth/password", { cookie: m1.cookie, body: { current: "clave-vieja-1", next: "clave-nueva-1" } });
    expect(r1.status).toBe(200);
    const m2 = await escenarioE();
    const r2 = await llamar(m2.h, "PATCH", "auth/profile", { cookie: m2.cookie, body: { currentPassword: "clave-vieja-1", password: "clave-nueva-1" } });
    expect(r2.status).toBe(200);
    for (const m of [m1, m2]) {
      const regs = await cambios(m);
      const correos = regs.filter((r: any) => r.canal === "correo");
      expect(correos).toHaveLength(1);
      expect(correos[0].uid).toBe(m.uid1);
      expect(correos[0].asunto).toBe("Tu contraseña cambió");
      expect(correos[0].cuerpo).toBe(CUERPO);
      expect(regs.some((r: any) => r.uid === m.uid2)).toBe(false);
    }
  });

  it("C9 · dos cambios dan dos avisos", async () => {
    const m = await escenarioE();
    const r1 = await llamar(m.h, "POST", "auth/password", { cookie: m.cookie, body: { current: "clave-vieja-1", next: "clave-nueva-1" } });
    expect(r1.status).toBe(200);
    vi.setSystemTime(new Date("2026-12-05T02:30:01Z"));
    const cookie2 = await entrar(m.h, "persona1@prueba.test", "clave-nueva-1");
    const r2 = await llamar(m.h, "POST", "auth/password", { cookie: cookie2, body: { current: "clave-nueva-1", next: "clave-nueva-2" } });
    expect(r2.status).toBe(200);
    const correos = (await cambios(m)).filter((r: any) => r.canal === "correo");
    expect(correos).toHaveLength(2);
    for (const r of correos) expect(r.uid).toBe(m.uid1);
    expect(correos[0].clave).not.toBe(correos[1].clave);
  });

  it("C10 · un cambio rechazado no emite aviso", async () => {
    const m = await escenarioE();
    const a = await llamar(m.h, "POST", "auth/password", { cookie: m.cookie, body: { current: "otra-clave-1", next: "clave-nueva-1" } });
    expect(a.status).toBe(400);
    expect((await a.json()).error).toBe("La contraseña actual no coincide");
    const b = await llamar(m.h, "PATCH", "auth/profile", { cookie: m.cookie, body: { currentPassword: "otra-clave-1", password: "clave-nueva-1" } });
    expect(b.status).toBe(400);
    expect((await b.json()).error).toBe("La contraseña actual no coincide");
    const c = await llamar(m.h, "POST", "auth/password", { cookie: m.cookie, body: { current: "clave-vieja-1", next: "corta" } });
    expect(c.status).toBe(400);
    expect((await c.json()).error).toBe("La contraseña debe tener al menos 8 caracteres");
    expect(await cambios(m)).toHaveLength(0);
  });

  it("C11 · un correo que falla no frena el cambio", async () => {
    const doble = { proveedor: "consola" as const, enviar: vi.fn(async () => Promise.reject(new Error("falla de prueba"))) };
    const m = await escenarioE(doble);
    const res = await llamar(m.h, "POST", "auth/password", { cookie: m.cookie, body: { current: "clave-vieja-1", next: "clave-nueva-1" } });
    expect(res.status).toBe(200);
    const login = await llamar(m.h, "POST", "auth/login", { body: { email: "persona1@prueba.test", password: "clave-nueva-1" } });
    expect(login.status).toBe(200);
    const correos = (await cambios(m)).filter((r: any) => r.canal === "correo" && r.uid === m.uid1);
    expect(correos).toHaveLength(1);
    expect(correos[0].estado).toBe("pendiente");
    expect(doble.enviar).toHaveBeenCalled();
  });
});
