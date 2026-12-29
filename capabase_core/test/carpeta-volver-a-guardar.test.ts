/**
 * Tarea 67 · bloque 2 · RF-76 · volver a depositar en la carpeta (C1 a C10 y C17 a C19). Motor con `MemoryStore`,
 * almacenamiento temporal que puede «caerse» en la carpeta y `fetch` simulado: sin red. Datos inventados (RN-12).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserFacingError } from "../src/server";
import { TAREAS } from "../src/tareas/tareas";
import { HttpError } from "../src/util/misc";
import { type MundoCarpeta, type SalidaC, type Sim, limpiarMundos, mundoCarpeta, mundoConSimulador } from "./carpeta-contrato.test";

afterEach(limpiarMundos);

const CANONICO = "Algo no salió bien. Inténtalo de nuevo.";
const NO_SE_PUDO = "no se pudo guardar en la carpeta";
const GUARDADO = "guardado en la carpeta";
const RUTA_SALIDA = "Clientes/Cliente Prueba/Escritura — Cliente Prueba.docx";
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Una hora nueva de Santiago */
const hora = (n: number) => new Date(Date.now() + n * 3_600_000);

const salidaDe = async (m: MundoCarpeta, id: string): Promise<SalidaC> => (await m.leer(id)).outputs[0];
const filas = async (m: MundoCarpeta, id: string, action: string) => (await m.leer(id)).audit.filter((a) => a.action === action);
const guardarRuta = (id: string, salida: string) => `jobs/${id}/outputs/${salida}/folder`;

/** Un trabajo generado con la carpeta caída: queda `generada` con la salida pendiente */
async function pendiente(falla: Error = new Error("ECONNRESET cubo-x"), plantilla = "t") {
  const m = await mundoCarpeta();
  const j = await m.leido("Cliente Prueba", plantilla);
  m.storage.caida = falla;
  const g = await m.aprobar(j.id);
  expect(g.status, `la generación no debe fallar con la carpeta caída: ${g.error}`).toBe("generada");
  return { m, id: j.id, salida: g.outputs[0] };
}

const editarSalida = (m: MundoCarpeta, id: string, cambio: (o: Record<string, any>) => void) => m.jobs.update(id, (j) => void j.outputs.forEach(cambio));

/** Empresa conectada a OneDrive con un trabajo cuya subida falló con 503 (el insumo quedó en la interna) */
async function pendienteEnOneDrive() {
  const { m, sim } = await mundoConSimulador();
  const j = await m.leido();
  await m.conectar("onedrive");
  sim.estado.falla = (p) => (p.metodo !== "GET" && !p.url.endsWith("/token") ? 503 : undefined);
  const g = await m.aprobar(j.id);
  expect(g.status).toBe("generada");
  expect(g.outputs[0].folderError).toBeDefined();
  sim.estado.falla = null;
  sim.estado.siguienteId = "item-prueba-1";
  return { m, sim: sim as Sim, id: j.id, salida: g.outputs[0] };
}

describe("RF-76 · volver a depositar en la carpeta", () => {
  it("C1 · la generación sigue con la carpeta caída", async () => {
    const { m, id, salida } = await pendiente();
    expect(salida.deliveredTo).toBeUndefined();
    expect(salida.folderError).toEqual({ reason: CANONICO, attempts: 0, at: expect.stringMatching(ISO) });
    const res = await m.llamar("GET", `jobs/${id}/outputs/${salida.id}?format=docx`, { cookie: m.editor });
    expect(res.status).toBe(200);
    const fila = await filas(m, id, NO_SE_PUDO);
    expect(fila.some((a) => a.detail?.includes(salida.name))).toBe(true);
    expect(JSON.stringify(await m.leer(id))).not.toContain("ECONNRESET");
  });

  it("C2 · el motivo de un error para la pantalla pasa tal cual", async () => {
    const uno = await pendiente(new HttpError(400, "Ruta no permitida"));
    expect(uno.salida.folderError?.reason).toBe("Ruta no permitida");
    const dos = await pendiente(new UserFacingError("La carpeta no acepta el archivo"));
    expect(dos.salida.folderError?.reason).toBe("La carpeta no acepta el archivo");
  });

  it("C3 · la revisión horaria vuelve a guardar", async () => {
    const { m, id, salida } = await pendiente();
    m.storage.caida = null;
    await m.app.tareas.correr(hora(1));
    const o = await salidaDe(m, id);
    expect(o.deliveredTo).toBe(RUTA_SALIDA);
    expect(o.folderError).toBeUndefined();
    expect((await m.leerArchivo(o.deliveredTo!))?.equals(await m.storage.get(salida.path))).toBe(true);
    const fila = await filas(m, id, GUARDADO);
    expect(fila).toHaveLength(1);
    expect(fila[0].by).toBe("sistema");
  });

  it("C4 · hasta 5 reintentos automáticos", async () => {
    const { m, id } = await pendiente();
    const intentos: number[] = [];
    for (let n = 1; n <= 5; n++) {
      const r = await m.app.tareas.correr(hora(n));
      expect(r.tareas.find((t) => t.tarea === "avisos")?.estado).not.toBe("error");
      intentos.push((await salidaDe(m, id)).folderError!.attempts);
    }
    expect(intentos).toEqual([1, 2, 3, 4, 5]);
    const antes = m.storage.putsCarpeta.length;
    const sexta = await m.app.tareas.correr(hora(6));
    expect(sexta.tareas.find((t) => t.tarea === "avisos")?.estado).toBe("corrida");
    expect(m.storage.putsCarpeta).toHaveLength(antes);
    expect((await salidaDe(m, id)).folderError?.attempts).toBe(5);
  });

  it("C5 · volver a guardar nunca pisa un archivo", async () => {
    const { m, id } = await pendiente();
    m.storage.caida = null;
    await m.storage.put(`${m.raiz}/${RUTA_SALIDA}`, Buffer.from("ajeno"));
    await m.app.tareas.correr(hora(1));
    const o = await salidaDe(m, id);
    expect((await m.leerArchivo(RUTA_SALIDA))?.toString("utf8")).toBe("ajeno");
    expect(o.deliveredTo).toBeDefined();
    expect(o.deliveredTo!.endsWith("/Escritura — Cliente Prueba.docx")).toBe(false);
    expect(await m.leerArchivo(o.deliveredTo!)).not.toBeNull();
  });

  it("C6 · una salida reemplazada no vuelve a la carpeta", async () => {
    const { m, id } = await pendiente();
    m.storage.caida = null;
    await editarSalida(m, id, (o) => void (o.replacedBy = "out_nueva"));
    const antes = m.storage.putsCarpeta.length;
    await m.app.tareas.correr(hora(1));
    expect(m.storage.putsCarpeta).toHaveLength(antes);
    expect((await salidaDe(m, id)).deliveredTo).toBeUndefined();
  });

  it("C7 · volver a guardar a mano", async () => {
    const { m, id, salida } = await pendiente();
    await editarSalida(m, id, (o) => void (o.folderError.attempts = 5));
    const antes = (await filas(m, id, NO_SE_PUDO)).length;
    m.storage.caida = new HttpError(400, "Ruta no permitida");
    const mal = await m.ok("POST", guardarRuta(id, salida.id), { cookie: m.editor });
    expect(mal.outputs[0].folderError).toMatchObject({ reason: "Ruta no permitida", attempts: 5 });
    expect(await filas(m, id, NO_SE_PUDO)).toHaveLength(antes + 1);

    m.storage.caida = null;
    const bien = await m.ok("POST", guardarRuta(id, salida.id), { cookie: m.editor });
    expect(bien.id).toBe(id);
    expect(bien.outputs[0].deliveredTo).toBe(RUTA_SALIDA);
    expect(bien.outputs[0].folderError).toBeUndefined();
    expect((await salidaDe(m, id)).deliveredTo).toBe(RUTA_SALIDA);
    const fila = await filas(m, id, GUARDADO);
    expect(fila).toHaveLength(1);
    expect(fila[0].by).toBe("editor@ejemplo.cl");

    const puts = m.storage.putsCarpeta.length;
    await m.ok("POST", guardarRuta(id, salida.id), { cookie: m.editor });
    expect(m.storage.putsCarpeta).toHaveLength(puts);
  });

  it("C8 · permisos de volver a guardar", async () => {
    const { m, id, salida } = await pendiente();
    m.storage.caida = null;
    const puts = m.storage.putsCarpeta.length;
    const antes = await m.jobs.get(id);

    const lector = await m.llamar("POST", guardarRuta(id, salida.id), { cookie: m.lector });
    expect(lector.status).toBe(403);
    expect(await lector.json()).toMatchObject({ error: "Tu rol no permite esta acción" });
    const inexistente = await m.llamar("POST", guardarRuta(id, "out_inventada"), { cookie: m.editor });
    expect(inexistente.status).toBe(404);
    expect(await inexistente.json()).toMatchObject({ error: "El documento generado no existe" });
    expect((await m.llamar("POST", guardarRuta(id, salida.id))).status).toBe(401);
    const otra = await m.llamar("POST", "auth/register", { body: { orgName: "Otra Empresa", name: "Admin Otro", email: "otro@ejemplo.cl", password: "secreta123" } });
    const cookieOtra = (otra.headers.get("set-cookie") ?? "").split(";")[0];
    expect((await m.llamar("POST", guardarRuta(id, salida.id), { cookie: cookieOtra })).status).toBe(404);
    const subs = m.store.paraEmpresa(m.oid).collection<{ id: string; estado: string; suspendidaPor?: string }>("suscripciones");
    const [sus] = await subs.find();
    await subs.update(sus.id, (x) => {
      x.estado = "suspendida";
      x.suspendidaPor = "operador";
    });
    expect((await m.llamar("POST", guardarRuta(id, salida.id), { cookie: m.editor })).status).toBe(402);

    expect(m.storage.putsCarpeta).toHaveLength(puts);
    expect(await m.jobs.get(id)).toEqual(antes);
  });

  it("C9 · la falla al copiar un insumo se informa", async () => {
    const m = await mundoCarpeta();
    const j = await m.crear();
    m.storage.caida = new Error("EACCES interno");
    const res = await m.llamar("POST", `jobs/${j.id}/files`, { cookie: m.editor, form: m.formulario("ficha.txt", "Nombre: Cliente Prueba") });
    expect(res.status).toBe(200);
    const texto = await res.text();
    expect(texto).not.toContain("EACCES");
    expect(JSON.parse(texto).rejected).toEqual([]);
    const archivo = (await m.leer(j.id)).files[0];
    expect(archivo.folderCopy).toBeUndefined();
    expect(archivo.folderCopyError).toBe(CANONICO);
    expect((await m.storage.get(archivo.path)).toString("utf8")).toBe("Nombre: Cliente Prueba");
    expect((await filas(m, j.id, NO_SE_PUDO)).some((a) => a.detail?.includes("ficha.txt"))).toBe(true);
    await limpiarMundos();

    const x = await mundoConSimulador();
    await x.m.conectar("onedrive");
    const otro = await x.m.crear();
    x.sim.estado.falla = (p) => (p.metodo !== "GET" && !p.url.endsWith("/token") ? 503 : undefined);
    await x.m.subir(otro.id, "ficha.txt", "Nombre: Cliente Prueba");
    const fuera = (await x.m.leer(otro.id)).files[0];
    expect(fuera.folderCopyError).toBe(CANONICO);
    expect(fuera.folderCopy).toBeUndefined();
    expect(fuera.folderCopyIn).toBeUndefined();
  });

  it("C10 · sin carpeta de entrega no hay pendiente", async () => {
    const { m, id, salida } = await pendiente(new Error("ECONNRESET"), "sin");
    expect(salida.folderError).toBeUndefined();
    await m.app.tareas.correr(hora(1));
    expect(m.storage.putsCarpeta).toEqual([]);
    expect((await salidaDe(m, id)).deliveredTo).toBeUndefined();
  });

  it("C17 · RF-76 no suma tareas", () => {
    const nombres = TAREAS.map((t) => t.nombre as string).filter((n) => n !== "noche");
    expect(nombres).toEqual(["purga", "prueba", "cobros", "morosidad", "cuota", "bienvenida", "avisos", "limpieza", "respaldo", "vencimientos", "resumen_mensual"]);
    expect(TAREAS.filter((t) => t.nombre.includes("carpeta"))).toEqual([]);
  });

  it("C18 · lo vuelto a guardar en OneDrive guarda el id del archivo", async () => {
    for (const via of ["revision", "boton"] as const) {
      const { m, sim, id, salida } = await pendienteEnOneDrive();
      if (via === "revision") await m.app.tareas.correr(hora(1));
      else await m.ok("POST", guardarRuta(id, salida.id), { cookie: m.editor });
      const o = await salidaDe(m, id);
      expect(o.deliveredTo, via).toBe(RUTA_SALIDA);
      expect(o.deliveredIn, via).toBe("onedrive");
      expect(o.folderError, via).toBeUndefined();
      expect(JSON.stringify(o), via).toContain("item-prueba-1");
      expect(sim.item("item-prueba-1"), via).toBeDefined();
      await limpiarMundos();
    }
  });

  it("C19 · lo vuelto a guardar se borra igual que lo entregado al generar", async () => {
    for (const cambiado of [false, true]) {
      const { m, sim, id } = await pendienteEnOneDrive();
      await m.app.tareas.correr(hora(1));
      expect(sim.item("item-prueba-1")).toBeDefined();
      if (cambiado) sim.cambiar("item-prueba-1");
      await m.ok("DELETE", `jobs/${id}`, { cookie: m.editor });
      const borrados = sim.borrados();
      if (cambiado) {
        expect(borrados).toEqual([]);
        expect(sim.item("item-prueba-1")).toBeDefined();
      } else {
        expect(borrados.length).toBeGreaterThan(0);
        for (const p of borrados) expect(p.url).toContain("item-prueba-1");
        expect(sim.item("item-prueba-1")).toBeUndefined();
      }
      await limpiarMundos();
    }
  });
});
