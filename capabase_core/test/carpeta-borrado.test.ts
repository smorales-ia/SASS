/**
 * Tarea 67 · bloque 2 · RF-77 · borrado en la carpeta externa en la baja, la retención y el cierre (C19 y C30 a C34):
 * solo lo que la app creó y sigue sin cambios. `fetch` simulado: sin red. Datos inventados.
 */
import { afterEach, describe, expect, it } from "vitest";
import { CARPETA, type MundoCarpeta, type Sim, limpiarMundos, mundoConSimulador } from "./carpeta-contrato.test";

afterEach(limpiarMundos);

const DEJADOS = "archivos dejados en la carpeta";
const dejados = async (m: MundoCarpeta) => (await m.bitacora()).filter((e) => e.action === DEJADOS);

/** El trabajo de C19: salida, copia de un insumo y copia suelta de un insumo quitado, más un archivo que no es de la app */
async function trabajo(m: MundoCarpeta, sim: Sim) {
  await m.conectar("onedrive");
  const j = await m.crear();
  const conFicha = await m.subir(j.id, "ficha.txt", "Nombre: Cliente Prueba");
  const conQuitado = await m.subir(j.id, "quitado.txt", "texto que se quita");
  const quitado = conQuitado.files.find((f) => f.name === "quitado.txt")!;
  await m.ok("DELETE", `jobs/${j.id}/files/${quitado.id}`, { cookie: m.editor });
  await m.ok("POST", `jobs/${j.id}/process`, { cookie: m.editor, body: {} });
  await m.esperar(j.id, (x) => x.status === "pendiente_revision");
  await m.confirmar(j.id);
  const g = await m.aprobar(j.id);
  expect(g.status).toBe("generada");
  const salida = g.outputs[0].deliveredItem?.id;
  const ficha = conFicha.files[0].folderCopyItem?.id;
  const suelta = sim.buscar(`${CARPETA}/Clientes/Cliente Prueba/quitado.txt`)?.id;
  expect([salida, ficha, suelta].filter(Boolean), `en OneDrive: ${sim.archivos().join(", ")}`).toHaveLength(3);
  const ajeno = sim.poner(`${CARPETA}/Clientes/Cliente Prueba/ajeno.txt`, "ajeno").id;
  const interna = g.outputs[0].deliveredTo!;
  await m.storage.put(`${m.raiz}/${interna}`, Buffer.from("archivo de la interna"));
  return { id: j.id, salida: salida!, ficha: ficha!, suelta: suelta!, ajeno, interna };
}

async function conTrabajo() {
  const { m, sim } = await mundoConSimulador();
  const t = await trabajo(m, sim);
  sim.peticiones.length = 0;
  return { m, sim, t };
}

const baja = (m: MundoCarpeta, id: string) => m.ok("DELETE", `jobs/${id}`, { cookie: m.editor });

/** El plazo de retención ya pasó */
async function vencer(m: MundoCarpeta, id: string, modo: "borrar" | "anonimizar") {
  await m.store.collection<{ id: string; settings: Record<string, unknown> }>("orgs").update(m.oid, (o) => {
    o.settings.retentionDays = 30;
    o.settings.retentionMode = modo;
  });
  await m.jobs.update(id, (j) => void (j.updatedAt = new Date(Date.now() - 31 * 86_400_000).toISOString()));
}

describe("RF-77 · borrado fuera", () => {
  it("C19 · la baja borra fuera solo lo propio sin cambios", async () => {
    const { m, sim, t } = await conTrabajo();
    await baja(m, t.id);
    expect(await m.jobs.get(t.id)).toBeFalsy();
    for (const id of [t.salida, t.ficha, t.suelta]) expect(sim.item(id), id).toBeUndefined();
    expect(sim.item(t.ajeno)).toBeDefined();
    expect(sim.peticiones.filter((p) => p.url.includes(t.ajeno) || p.cuerpo.includes(t.ajeno))).toEqual([]);
    expect((await m.leerArchivo(t.interna))?.toString("utf8")).toBe("archivo de la interna");
    expect(await dejados(m)).toEqual([]);
  });

  it("C30 · lo cambiado se deja y la bitácora lo dice", async () => {
    const { m, sim, t } = await conTrabajo();
    sim.cambiar(t.ficha);
    await baja(m, t.id);
    expect(sim.item(t.salida)).toBeUndefined();
    expect(sim.item(t.suelta)).toBeUndefined();
    expect(sim.item(t.ficha)?.bytes.toString("utf8")).toBe("Nombre: Cliente Prueba!");
    const lineas = await dejados(m);
    expect(lineas).toHaveLength(1);
    expect(lineas[0]).toMatchObject({ by: "editor@ejemplo.cl", detail: "Se dejó 1 archivo en OneDrive. Motivo: cambios hechos fuera de la app." });
    expect(lineas[0].jobId).toBeUndefined();
  });

  it("C31 · carpeta desconectada o vencida: no se toca", async () => {
    for (const [caso, motivo] of [["desconectada", "carpeta desconectada"], ["vencida", "acceso a la carpeta vencido"]]) {
      const { m, sim, t } = await conTrabajo();
      if (caso === "desconectada") expect((await m.llamar("DELETE", "carpeta", { cookie: m.admin })).status).toBe(200);
      else {
        const col = m.store.paraEmpresa(m.oid).collection<{ id: string; estado: string; vencidaEn?: string }>("conexiones_carpeta");
        const [c] = await col.find();
        await col.update(c.id, (x) => {
          x.estado = "vencida";
          x.vencidaEn = new Date().toISOString();
        });
      }
      sim.peticiones.length = 0;
      await baja(m, t.id);
      expect(sim.peticiones, caso).toEqual([]);
      for (const id of [t.salida, t.ficha, t.suelta]) expect(sim.item(id), `${caso} ${id}`).toBeDefined();
      const lineas = await dejados(m);
      expect(lineas.map((l) => l.detail), caso).toEqual([`Se dejaron 3 archivos en OneDrive. Motivo: ${motivo}.`]);
      await limpiarMundos();
    }
  });

  it("C32 · una falla del proveedor no frena la baja", async () => {
    for (const caso of ["503", "invalid_grant"]) {
      const { m, sim, t } = await conTrabajo();
      if (caso === "503") sim.estado.falla = () => 503;
      else sim.estado.invalidGrant = true;
      await baja(m, t.id);
      expect(await m.jobs.get(t.id), caso).toBeFalsy();
      for (const id of [t.salida, t.ficha, t.suelta]) expect(sim.item(id), `${caso} ${id}`).toBeDefined();
      const motivo = caso === "503" ? "el proveedor no respondió" : "acceso a la carpeta vencido";
      expect((await dejados(m)).map((l) => l.detail), caso).toEqual([`Se dejaron 3 archivos en OneDrive. Motivo: ${motivo}.`]);
      if (caso === "invalid_grant") expect((await m.conexiones())[0].estado).toBe("vencida");
      await limpiarMundos();
    }
  });

  it("C33 · la retención borra fuera lo propio sin cambios", async () => {
    const uno = await conTrabajo();
    await vencer(uno.m, uno.t.id, "borrar");
    await uno.m.app.purgeExpired();
    expect(await uno.m.jobs.get(uno.t.id)).toBeFalsy();
    for (const id of [uno.t.salida, uno.t.ficha, uno.t.suelta]) expect(uno.sim.item(id), id).toBeUndefined();
    expect(uno.sim.item(uno.t.ajeno)).toBeDefined();
    await limpiarMundos();

    const dos = await conTrabajo();
    dos.sim.cambiar(dos.t.ficha);
    await vencer(dos.m, dos.t.id, "anonimizar");
    await dos.m.app.purgeExpired();
    expect((await dos.m.jobs.get(dos.t.id))?.anonymizedAt).toBeTruthy();
    expect(dos.sim.item(dos.t.salida)).toBeUndefined();
    expect(dos.sim.item(dos.t.suelta)).toBeUndefined();
    expect(dos.sim.item(dos.t.ficha)).toBeDefined();
    const lineas = await dejados(dos.m);
    expect(lineas).toHaveLength(1);
    expect(lineas[0]).toMatchObject({ by: "sistema", detail: "Se dejó 1 archivo en OneDrive. Motivo: cambios hechos fuera de la app." });
  });

  it("C34 · el informe definitivo reemplaza fuera solo lo propio sin cambios", async () => {
    for (const caso of ["sin cambios", "cambiado", "desconectada"]) {
      const { m, sim } = await mundoConSimulador();
      await m.conectar("onedrive");
      const g = await m.generado("Cliente Prueba", "doc");
      expect(g.status).toBe("generada");
      const borrador = g.outputs.find((o) => o.templateId === "doc-borrador")!;
      const od = borrador.deliveredItem?.id;
      expect(od, `${caso}: el borrador se entregó fuera`).toBeDefined();
      if (caso === "cambiado") sim.cambiar(od!);
      if (caso === "desconectada") expect((await m.llamar("DELETE", "carpeta", { cookie: m.admin })).status).toBe(200);
      sim.peticiones.length = 0;

      const c = await m.cerrar(g.id);
      expect(c.closing?.status, caso).toBe("generada");
      const nueva = c.outputs.find((o) => o.templateId === "doc-cierre")!;
      expect(c.outputs.find((o) => o.id === borrador.id)?.replacedBy, caso).toBe(nueva.id);
      const linea = c.audit.find((a) => a.action === "cierre generado")!.detail!;
      if (caso === "sin cambios") {
        expect(sim.item(od!)).toBeUndefined();
        expect(nueva.deliveredIn).toBe("onedrive");
        expect(linea).not.toContain("El borrador de la carpeta");
      } else if (caso === "cambiado") {
        expect(sim.item(od!)).toBeDefined();
        expect(linea.endsWith(" · El borrador de la carpeta se modificó fuera de la app y se dejó donde estaba.")).toBe(true);
      } else {
        expect(sim.peticiones).toEqual([]);
        expect(sim.item(od!)).toBeDefined();
        expect(nueva.deliveredIn).toBeUndefined();
        expect(await m.leerArchivo(nueva.deliveredTo!)).not.toBeNull();
        expect(linea.endsWith(" · El borrador de la carpeta se dejó en OneDrive. Motivo: carpeta desconectada.")).toBe(true);
      }
      await limpiarMundos();
    }
  });
});
