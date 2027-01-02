/**
 * #63 RF-22 · tope del cuerpo de las rutas con sesión que reciben un archivo: 413 con o sin `content-length`, sin leerlo
 * entero y sin escribir nada. Datos inventados (RO-86); base en memoria y almacenamiento en una carpeta temporal, sin red.
 * C2 va en `consola-catalogo.test.ts` y C8 se mide con comandos.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const MAX = 1_048_576;
const SOBRE_EL_TOPE = MAX + 64 * 1024 + 1; // 1 114 113
const TROZO = 65_536;
const GRANDE = '{"error":"Supera el máximo de 1 MB por archivo"}';
const SIN_SESION = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const IP = "203.0.113.7";
const TIPO_PRUEBA = "multipart/form-data; boundary=----prueba";

type Ent = { id: string } & Record<string, any>;
type Handlers = Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
type Metodo = "GET" | "POST" | "PUT" | "PATCH";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [
    { id: "t", name: "T", description: "", category: "", mode: "fixed", review: "optional" },
    { id: "con-intake", name: "Con ingreso", description: "", category: "", mode: "fixed", review: "optional", intake: { titleField: "dato.titulo", groupField: "dato.grupo" } },
  ],
};

const dirs: string[] = [];

function pedir(h: Handlers, metodo: Metodo, ruta: string, cabeceras: Record<string, string> = {}, body?: BodyInit) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...cabeceras },
    ...(body !== undefined ? { body, duplex: "half" } : {}),
  } as RequestInit);
  return { req, res: h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) }) };
}

const json = (h: Handlers, ruta: string, cuerpo: unknown, cookie?: string) =>
  pedir(h, "POST", ruta, { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, JSON.stringify(cuerpo)).res;

async function mundo() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "topes-cuerpo-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(dir, "f"));
  const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "s", correo, maxFileBytes: MAX });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Handlers;

  const alta = await json(h, "auth/register", { orgName: "Empresa Prueba A", name: "Ana Prueba", email: "ana@prueba.test", password: "secreta123" });
  expect(alta.status).toBe(201);
  const oid = (await alta.json()).org.id as string;
  const ana = (alta.headers.get("set-cookie") ?? "").split(";")[0];

  const creado = await json(h, "jobs", { templateId: "t" }, ana);
  expect(creado.status).toBe(201);
  const job = (await creado.json()).id as string;

  const olga = (await entrarComoOperador(app, createHandlers(app), { email: "olga@prueba.test", nombre: "Olga Prueba", ip: IP })).cookie;
  const pago = await json(h, `plataforma/orgs/${oid}/payments`, { monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo: "2026-12", motivo: "Motivo de prueba" }, olga);
  expect(pago.status).toBe(201);
  const cobros = () => store.paraEmpresa(oid).collection<Ent>("cobros").find();
  const cobro = (await cobros())[0].id;

  const archivosDelTrabajo = async () => (await (await pedir(h, "GET", `jobs/${job}`, { cookie: ana }).res).json()).files as Ent[];

  /** Las cinco rutas que reciben un archivo, con su sesión y el nombre del campo del formulario */
  const rutas: Array<{ metodo: Metodo; ruta: string; cookie: string; campo: string }> = [
    { metodo: "PUT", ruta: "templates/t/docx", cookie: ana, campo: "file" },
    { metodo: "POST", ruta: "templates/t/docx", cookie: ana, campo: "file" },
    { metodo: "POST", ruta: `jobs/${job}/files`, cookie: ana, campo: "files" },
    { metodo: "POST", ruta: `jobs/${job}/compare`, cookie: ana, campo: "file" },
    { metodo: "PUT", ruta: `plataforma/payments/${cobro}/invoice`, cookie: olga, campo: "file" },
  ];

  /** #46 · las otras tres rutas que reciben un archivo, aparte para no cambiar lo que recorren los casos de #63 */
  const rutasNuevas: typeof rutas = [
    { metodo: "POST", ruta: "templates/t/matrices", cookie: ana, campo: "file" },
    { metodo: "POST", ruta: "templates/con-intake/intake", cookie: ana, campo: "file" },
    { metodo: "POST", ruta: `jobs/${job}/closing/files`, cookie: ana, campo: "files" },
  ];

  const guardar = vi.spyOn(app.storage, "put");
  return { app, h, ana, olga, job, cobro, cobros, archivosDelTrabajo, rutas, rutasNuevas, guardar };
}

/** Bytes de un `FormData` y su `content-type`, como los manda el navegador */
async function serializar(fd: FormData) {
  const res = new Response(fd);
  return { tipo: res.headers.get("content-type")!, bytes: new Uint8Array(await res.arrayBuffer()) };
}

/** Un cuerpo por flujo sin `content-length`, un trozo por `pull`; `entregados.n` cuenta los trozos entregados */
function porTrozos(trozos: Uint8Array[]) {
  const entregados = { n: 0 };
  const flujo = new ReadableStream<Uint8Array>(
    {
      pull(c) {
        if (entregados.n >= trozos.length) return c.close();
        c.enqueue(trozos[entregados.n].slice());
        entregados.n += 1;
      },
    },
    { highWaterMark: 0 },
  );
  return { flujo, entregados };
}

const partir = (bytes: Uint8Array) => Array.from({ length: Math.ceil(bytes.length / TROZO) }, (_, i) => bytes.subarray(i * TROZO, (i + 1) * TROZO));

/** 64 trozos de 65 536 bytes (4 MiB) que juntos forman un multipart bien formado con un solo archivo */
function multipartGrande(campo: string) {
  const texto = new TextEncoder();
  const inicio = texto.encode(`------prueba\r\nContent-Disposition: form-data; name="${campo}"; filename="grande.txt"\r\nContent-Type: text/plain\r\n\r\n`);
  const fin = texto.encode("\r\n------prueba--\r\n");
  const todo = new Uint8Array(64 * TROZO).fill(97);
  todo.set(inicio, 0);
  todo.set(fin, todo.length - fin.length);
  return partir(todo);
}

beforeEach(() => {
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#63 RF-22 · tope del cuerpo de las rutas que reciben un archivo", () => {
  it("C1 · con content-length sobre el tope las cinco rutas responden 413 sin leer el cuerpo", async () => {
    const w = await mundo();
    const vistas: unknown[] = [];
    for (const r of w.rutas) {
      const fd = new FormData();
      fd.set(r.campo, new File(["texto inventado"], "nota.txt", { type: "text/plain" }));
      const { tipo, bytes } = await serializar(fd);
      const { req, res } = pedir(w.h, r.metodo, r.ruta, { cookie: r.cookie, "content-type": tipo, "content-length": String(SOBRE_EL_TOPE) }, bytes);
      const salida = await res;
      vistas.push({ ruta: `${r.metodo} ${r.ruta}`, status: salida.status, cuerpo: await salida.text(), leyo: req.bodyUsed });
    }
    expect(vistas).toEqual(w.rutas.map((r) => ({ ruta: `${r.metodo} ${r.ruta}`, status: 413, cuerpo: GRANDE, leyo: false })));
    expect(w.guardar).not.toHaveBeenCalled();
  });

  it("C3 · sin content-length las cinco rutas cortan el cuerpo al pasar el tope y responden 413", async () => {
    const w = await mundo();
    const vistas: unknown[] = [];
    for (const r of w.rutas) {
      const { flujo, entregados } = porTrozos(multipartGrande(r.campo));
      const salida = await pedir(w.h, r.metodo, r.ruta, { cookie: r.cookie, "content-type": TIPO_PRUEBA }, flujo).res;
      vistas.push({ ruta: `${r.metodo} ${r.ruta}`, status: salida.status, cuerpo: await salida.text(), sinLeerEntero: entregados.n <= 24 });
    }
    expect(vistas).toEqual(w.rutas.map((r) => ({ ruta: `${r.metodo} ${r.ruta}`, status: 413, cuerpo: GRANDE, sinLeerEntero: true })));
    expect(w.guardar).not.toHaveBeenCalled();
  });

  it("C4 · un cuerpo dentro del tope sin content-length llega entero a la factura", async () => {
    const w = await mundo();
    const pdf = new Uint8Array(524_288).map((_, i) => i % 251);
    pdf.set(new TextEncoder().encode("%PDF-1.4\n"), 0);
    const fd = new FormData();
    fd.set("folio", "F-200");
    fd.set("file", new File([pdf], "factura.pdf", { type: "application/pdf" }));
    const { tipo, bytes } = await serializar(fd);
    const salida = await pedir(w.h, "PUT", `plataforma/payments/${w.cobro}/invoice`, { cookie: w.olga, "content-type": tipo }, porTrozos(partir(bytes)).flujo).res;
    expect(salida.status).toBe(200);
    const guardado = (await w.cobros()).find((c) => c.id === w.cobro)!;
    expect(guardado.factura.folio).toBe("F-200");
    expect(w.guardar).toHaveBeenCalledTimes(1);
    const enDisco = Buffer.from(await w.app.storage.get(guardado.factura.archivo));
    expect(enDisco.length).toBe(pdf.length);
    expect(enDisco.equals(Buffer.from(pdf))).toBe(true);
  });

  it("C5 · sin sesión responde 401 antes del tope y sin leer el cuerpo", async () => {
    const w = await mundo();
    const { req, res } = pedir(w.h, "POST", `jobs/${w.job}/files`, { "content-type": TIPO_PRUEBA, "content-length": String(SOBRE_EL_TOPE) }, "cuerpo inventado");
    const salida = await res;
    expect(salida.status).toBe(401);
    expect(await salida.text()).toBe(SIN_SESION);
    expect(req.bodyUsed).toBe(false);
  });

  it("C6 · varios archivos que juntos pasan el tope de uno responden 413", async () => {
    const w = await mundo();
    const fd = new FormData();
    for (const nombre of ["a.txt", "b.txt"]) fd.append("files", new File(["a".repeat(614_400)], nombre, { type: "text/plain" }));
    const { tipo, bytes } = await serializar(fd);
    const enviar = async (cabeceras: Record<string, string>, body: BodyInit) => {
      const salida = await pedir(w.h, "POST", `jobs/${w.job}/files`, { cookie: w.ana, "content-type": tipo, ...cabeceras }, body).res;
      return { status: salida.status, cuerpo: await salida.text() };
    };
    const conLargo = await enviar({ "content-length": String(bytes.length) }, bytes);
    const porFlujo = await enviar({}, porTrozos(partir(bytes)).flujo);
    expect([conLargo.status, porFlujo.status]).toEqual([413, 413]);
    expect([conLargo.cuerpo, porFlujo.cuerpo]).toEqual([GRANDE, GRANDE]);
    expect(w.guardar).not.toHaveBeenCalled();
    expect(await w.archivosDelTrabajo()).toEqual([]);
  });

  it("C7 · un archivo dentro del tope sin content-length se agrega al trabajo", async () => {
    const w = await mundo();
    const fd = new FormData();
    fd.set("files", new File(["a".repeat(524_288)], "nota.txt", { type: "text/plain" }));
    const { tipo, bytes } = await serializar(fd);
    const salida = await pedir(w.h, "POST", `jobs/${w.job}/files`, { cookie: w.ana, "content-type": tipo }, porTrozos(partir(bytes)).flujo).res;
    expect(salida.status).toBe(200);
    const j = await salida.json();
    expect(j.rejected).toEqual([]);
    expect(j.job.files).toHaveLength(1);
    expect(j.job.files[0]).toMatchObject({ name: "nota.txt", size: 524_288 });
    expect(w.guardar).toHaveBeenCalled();
    expect(await w.archivosDelTrabajo()).toHaveLength(1);
  });
});

/** El texto de `handler.ts` sin comentarios; cadenas y expresiones regulares se conservan (un `//` suyo no es comentario) */
function sinComentarios(fuente: string) {
  const piezas = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|(?<=(?:[(,=:!&|?{;[]|\breturn)\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\//g;
  return fuente.replace(piezas, (todo: string, comentario?: string) => (comentario ? "" : todo));
}

const leerHandler = async () => sinComentarios(await fs.readFile(new URL("../src/api/handler.ts", import.meta.url), "utf8"));

/** Desde dónde hasta dónde va una función de primer nivel (cierra con `}` en la primera columna); `null` si no está */
function tramoDe(codigo: string, nombre: string) {
  const desde = codigo.search(new RegExp(`\\bfunction ${nombre}\\b`));
  if (desde < 0) return null;
  const hasta = codigo.indexOf("\n}", desde);
  return { desde, hasta: hasta < 0 ? codigo.length : hasta };
}

/** Posición y texto de cada coincidencia, diciendo si cae dentro de la función `nombre` */
function usos(codigo: string, patron: RegExp, nombre: string) {
  const tramo = tramoDe(codigo, nombre);
  return [...codigo.matchAll(patron)].map((m) => ({ en: m.index, texto: m[0], dentro: !!tramo && m.index > tramo.desde && m.index < tramo.hasta }));
}

const directas = (codigo: string) => [...codigo.matchAll(/\breq\s*\??\.\s*(?:formData|text|arrayBuffer|blob|json)\s*\(/g)].map((m) => m[0]);
const formData = (codigo: string) => usos(codigo, /\.\s*formData\s*\(/g, "formularioDe");
const cuerpoCrudo = (codigo: string) => usos(codigo, /\breq\s*\??\.\s*body\b/g, "bytesConTope");

/** Cada lectura del cuerpo sin tope de un código sin comentarios */
function lecturasSinTope(codigo: string) {
  const sueltas = directas(codigo);
  // `req.formData()` ya cuenta como lectura directa: no se cuenta dos veces
  const otrosFormData = formData(codigo).filter((u) => !u.dentro && !/\breq\s*\??$/.test(codigo.slice(0, u.en)));
  const otrosBody = cuerpoCrudo(codigo).filter((u) => !u.dentro);
  return [...sueltas, ...otrosFormData.map((u) => u.texto), ...otrosBody.map((u) => u.texto)];
}

describe("#46 · cada ruta que recibe un archivo o un aviso tiene su tope", () => {
  it("C1 · con content-length sobre el tope matrices, intake y cierre responden 413 sin leer el cuerpo", async () => {
    const w = await mundo();
    const vistas: unknown[] = [];
    for (const r of w.rutasNuevas) {
      const fd = new FormData();
      fd.set(r.campo, new File(["texto inventado"], "nota.txt", { type: "text/plain" }));
      const { tipo, bytes } = await serializar(fd);
      const { req, res } = pedir(w.h, r.metodo, r.ruta, { cookie: r.cookie, "content-type": tipo, "content-length": String(SOBRE_EL_TOPE) }, bytes);
      const salida = await res;
      vistas.push({ ruta: `${r.metodo} ${r.ruta}`, status: salida.status, cuerpo: await salida.text(), leyo: req.bodyUsed });
    }
    expect(vistas).toHaveLength(3);
    expect(vistas).toEqual(w.rutasNuevas.map((r) => ({ ruta: `${r.metodo} ${r.ruta}`, status: 413, cuerpo: GRANDE, leyo: false })));
    expect(w.guardar).not.toHaveBeenCalled();
    expect(await w.archivosDelTrabajo()).toEqual([]);
  });

  it("C2 · sin content-length matrices, intake y cierre cortan el cuerpo al pasar el tope y responden 413", async () => {
    const w = await mundo();
    const vistas: unknown[] = [];
    for (const r of w.rutasNuevas) {
      const { flujo, entregados } = porTrozos(multipartGrande(r.campo));
      const salida = await pedir(w.h, r.metodo, r.ruta, { cookie: r.cookie, "content-type": TIPO_PRUEBA }, flujo).res;
      vistas.push({ ruta: `${r.metodo} ${r.ruta}`, status: salida.status, cuerpo: await salida.text(), sinLeerEntero: entregados.n <= 24 });
    }
    expect(vistas).toHaveLength(3);
    expect(vistas).toEqual(w.rutasNuevas.map((r) => ({ ruta: `${r.metodo} ${r.ruta}`, status: 413, cuerpo: GRANDE, sinLeerEntero: true })));
    expect(w.guardar).not.toHaveBeenCalled();
    expect(await w.archivosDelTrabajo()).toEqual([]);
  });

  it("C3 · el handler no lee el cuerpo de una petición sin tope", async () => {
    // el guardia no es vacío y no confunde un comentario
    expect(lecturasSinTope(sinComentarios("const f = await req.formData();"))).toHaveLength(1);
    expect(lecturasSinTope(sinComentarios("// como `req.text()`"))).toHaveLength(0);

    const codigo = await leerHandler();
    expect(directas(codigo), "lectura directa del cuerpo de la petición, sin tope (RO-110)").toEqual([]);
    expect(formData(codigo).map((u) => u.dentro), "`.formData()` va una sola vez, dentro de `formularioDe` (RO-110)").toEqual([true]);
    const crudo = cuerpoCrudo(codigo);
    expect(crudo.length).toBeGreaterThan(0);
    expect(crudo.filter((u) => !u.dentro), "`req.body` solo se lee dentro de `bytesConTope` (RO-110)").toEqual([]);
    expect(lecturasSinTope(codigo)).toEqual([]);
  });

  it("C4 · cada sitio que lee un archivo o un aviso tiene su ruta en la prueba de tope", async () => {
    const w = await mundo();
    const codigo = await leerHandler();
    const cuantas = (patron: RegExp) => [...codigo.matchAll(patron)].length;
    const archivos = cuantas(/await formularioConTope\(req, app\.maxFileBytes\)/g) + cuantas(/await cuerpoDeArchivo\(req, app\.maxFileBytes\)/g);
    const avisos = cuantas(/await textoNotificacion\(req\b/g);
    const aviso = "Se agregó o se quitó una ruta que recibe un archivo o un aviso en handler.ts: súmala a la prueba de tope (o quítala de ella) y ajusta este conteo";

    expect(archivos, aviso).toBe(7);
    expect(avisos, aviso).toBe(2);
    // una fila por ruta; PUT y POST `templates/:id/docx` comparten `subirPlantilla`, por eso 8 filas y 7 sitios
    const probadas = [...w.rutas, ...w.rutasNuevas].map((r) => `${r.metodo} ${r.ruta}`);
    expect(new Set(probadas).size).toBe(8);
    expect(probadas).toHaveLength(8);
  });
});

/**
 * #158 · RO-110 · el cuerpo JSON también tiene tope. Las rutas que no exigen sesión (entrar, crear cuenta, verificar,
 * recuperar y reiniciar la clave, aceptar una invitación y las tres de la consola) se cortan en 64 KiB; el resto, en
 * 1 MiB, holgado para una revisión con textos largos. Sin red: base en memoria y carpeta temporal.
 */
describe("#158 · tope del cuerpo JSON", () => {
  const TOPE_SIN_SESION = 64 * 1024;
  const TOPE_CON_SESION = 1024 * 1024;
  const GRANDE_JSON = '{"error":"Algo no salió bien. Inténtalo de nuevo."}';

  /** Las nueve rutas que leen JSON sin exigir sesión, con un cuerpo válido mínimo */
  const sinSesion: Array<{ metodo: Metodo; ruta: string; cuerpo: Record<string, unknown> }> = [
    { metodo: "POST", ruta: "auth/login", cuerpo: { email: "ana@prueba.test", password: "secreta123" } },
    { metodo: "POST", ruta: "auth/register", cuerpo: { orgName: "E", name: "N", email: "b@prueba.test", password: "secreta123" } },
    { metodo: "POST", ruta: "auth/verify", cuerpo: { token: "t" } },
    { metodo: "POST", ruta: "auth/forgot", cuerpo: { email: "ana@prueba.test" } },
    { metodo: "POST", ruta: "auth/reset", cuerpo: { token: "t", password: "secreta123" } },
    { metodo: "POST", ruta: "auth/invitation/t/accept", cuerpo: { name: "N", password: "secreta123" } },
    { metodo: "POST", ruta: "plataforma/auth/setup/t", cuerpo: { nombre: "N", password: "secreta123" } },
    { metodo: "POST", ruta: "plataforma/auth/login", cuerpo: { email: "olga@prueba.test", password: "secreta123" } },
    { metodo: "POST", ruta: "plataforma/auth/totp", cuerpo: { challenge: "c", code: "000000" } },
  ];

  it("C1 · con content-length sobre 64 KiB las nueve rutas sin sesión responden 413 sin leer el cuerpo", async () => {
    const w = await mundo();
    const vistas: unknown[] = [];
    for (const r of sinSesion) {
      const cuerpo = JSON.stringify(r.cuerpo);
      const { req, res } = pedir(w.h, r.metodo, r.ruta, { "content-type": "application/json", "content-length": String(TOPE_SIN_SESION + 1) }, cuerpo);
      const salida = await res;
      vistas.push({ ruta: `${r.metodo} ${r.ruta}`, status: salida.status, cuerpo: await salida.text(), leyo: req.bodyUsed });
    }
    expect(vistas).toEqual(sinSesion.map((r) => ({ ruta: `${r.metodo} ${r.ruta}`, status: 413, cuerpo: GRANDE_JSON, leyo: false })));
  });

  it("C2 · sin content-length una ruta sin sesión corta el cuerpo al pasar el tope y responde 413", async () => {
    const w = await mundo();
    const trozos = partir(new Uint8Array(8 * TROZO).fill(97)); // 512 KiB en 8 trozos de 64 KiB
    const { flujo, entregados } = porTrozos(trozos);
    const salida = await pedir(w.h, "POST", "auth/login", { "content-type": "application/json" }, flujo).res;
    expect(salida.status).toBe(413);
    expect(await salida.text()).toBe(GRANDE_JSON);
    // se cortó apenas pasó el tope: el segundo trozo ya lo supera y los seis siguientes no se piden
    expect(entregados.n).toBe(2);
    expect(trozos).toHaveLength(8);
  });

  it("C3 · un cuerpo dentro del tope entra igual que antes en una ruta sin sesión", async () => {
    const w = await mundo();
    const salida = await json(w.h, "auth/login", { email: "ana@prueba.test", password: "secreta123" });
    expect(salida.status).toBe(200);
  });

  it("C4 · una ruta con sesión acepta una revisión de 200 KiB y corta sobre 1 MiB", async () => {
    const w = await mundo();
    const largo = "a".repeat(200 * 1024);
    const dentro = await pedir(
      w.h,
      "PATCH",
      `jobs/${w.job}/fields`,
      { cookie: w.ana, "content-type": "application/json" },
      JSON.stringify({ changes: { "dato.libre": { value: largo } } }),
    ).res;
    expect(dentro.status).not.toBe(413);

    const { req, res } = pedir(
      w.h,
      "PATCH",
      `jobs/${w.job}/fields`,
      { cookie: w.ana, "content-type": "application/json", "content-length": String(TOPE_CON_SESION + 1) },
      '{"changes":{}}',
    );
    const fuera = await res;
    expect(fuera.status).toBe(413);
    expect(req.bodyUsed).toBe(false);
  });

  it("C5 · ninguna ruta de handler.ts lee el cuerpo con req.json()", async () => {
    const codigo = await leerHandler();
    expect([...codigo.matchAll(/\breq\s*\??\.\s*json\s*\(/g)].map((m) => m[0]), "el cuerpo JSON se lee con body(), que tiene tope (RO-110)").toEqual([]);
  });
});
