/**
 * Tarea 67 · bloque 2 · RF-77 · las entregas del motor por la carpeta de la empresa, el acceso vencido y el texto del
 * aviso (C15 a C18 y C20). `fetch` simulado: sin red. Datos inventados.
 */
import { afterEach, describe, expect, it } from "vitest";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { CARPETA, type MundoCarpeta, limpiarMundos, mundoConSimulador } from "./carpeta-contrato.test";

afterEach(limpiarMundos);

const CARPETA_TRABAJO = "Clientes/Cliente Prueba";
const RUTA_SALIDA = `${CARPETA_TRABAJO}/Escritura — Cliente Prueba.docx`;

const vencidas = async (m: MundoCarpeta) => (await m.avisos()).filter((a) => a.evento === "carpeta_vencida");

/** Conectada, con un segundo admin, y el acceso vence justo antes de aprobar */
async function conAccesoVencido() {
  const { m, sim } = await mundoConSimulador();
  await m.persona("segundo@ejemplo.cl", "admin");
  await m.conectar("onedrive");
  const j = await m.leido();
  sim.estado.invalidGrant = true;
  const g = await m.aprobar(j.id);
  return { m, sim, g };
}

describe("RF-77 · entregas del motor", () => {
  it("C15 · sin conexión, igual que hoy", async () => {
    const { m, sim } = await mundoConSimulador();
    const g = await m.generado();
    expect(g.status).toBe("generada");
    expect(g.outputs[0].deliveredTo).toBe(RUTA_SALIDA);
    expect((await m.leerArchivo(RUTA_SALIDA))?.equals(await m.storage.get(g.outputs[0].path))).toBe(true);
    expect(g.outputs[0]).not.toHaveProperty("deliveredIn");
    expect(g.outputs[0]).not.toHaveProperty("deliveredItem");
    expect(sim.peticiones).toEqual([]);
  });

  it("C16 · conectada, el documento aprobado va a OneDrive", async () => {
    const { m, sim } = await mundoConSimulador();
    await m.conectar("onedrive");
    const g = await m.generado();
    expect(g.status).toBe("generada");
    const o = g.outputs[0];
    const item = sim.buscar(`${CARPETA}/${RUTA_SALIDA}`)!;
    expect(item, `en OneDrive: ${sim.archivos().join(", ")}`).toBeDefined();
    expect(item.bytes.equals(await m.storage.get(o.path))).toBe(true);
    expect(o.deliveredTo).toBe(RUTA_SALIDA);
    expect(o.deliveredIn).toBe("onedrive");
    expect(o.deliveredItem).toEqual({ id: item.id, marca: expect.stringContaining(`,${item.version}`) });
    expect(await m.leerArchivo(RUTA_SALIDA)).toBeNull();
  });

  it("C17 · la copia del insumo va a OneDrive", async () => {
    const { m, sim } = await mundoConSimulador();
    await m.conectar("onedrive");
    const j = await m.crear();
    const despues = await m.subir(j.id, "ficha.txt", "Nombre: Cliente Prueba");
    const f = despues.files[0];
    const item = sim.buscar(`${CARPETA}/${CARPETA_TRABAJO}/ficha.txt`)!;
    expect(item, `en OneDrive: ${sim.archivos().join(", ")}`).toBeDefined();
    expect(item.bytes.toString("utf8")).toBe("Nombre: Cliente Prueba");
    expect(f.folderCopy).toBe(`${CARPETA_TRABAJO}/ficha.txt`);
    expect(f.folderCopyIn).toBe("onedrive");
    expect(f.folderCopyItem).toEqual({ id: item.id, marca: expect.any(String) });
    expect(f.path.startsWith(`orgs/${m.oid}/trabajos/${j.id}/fuentes/`)).toBe(true);
    expect(await m.storage.exists(f.path)).toBe(true);
    expect(await m.leerArchivo(`${CARPETA_TRABAJO}/ficha.txt`)).toBeNull();
  });

  it("C18 · acceso vencido: avisa una vez y guarda en la interna", async () => {
    const { m, sim, g } = await conAccesoVencido();
    expect(g.status).toBe("generada");
    expect(await m.leerArchivo(RUTA_SALIDA)).not.toBeNull();
    expect(g.outputs[0].deliveredTo).toBe(RUTA_SALIDA);
    expect(g.outputs[0].deliveredIn).toBeUndefined();
    const [conexion] = await m.conexiones();
    expect(conexion.estado).toBe("vencida");
    expect(conexion.vencidaEn).toBeTruthy();
    const avisos = await vencidas(m);
    expect(avisos.map((a) => a.canal).sort()).toEqual(["app", "app", "correo", "correo"]);
    expect(new Set(avisos.map((a) => a.uid)).size).toBe(2);

    sim.peticiones.length = 0;
    const otro = await m.generado("Otra Persona");
    expect(otro.status).toBe("generada");
    expect(await m.leerArchivo("Clientes/Otra Persona/Escritura — Otra Persona.docx")).not.toBeNull();
    expect(sim.peticiones).toEqual([]);
    expect(await vencidas(m)).toHaveLength(4);
  });

  it("C20 · texto de carpeta_vencida", async () => {
    const entrada = (catalogoAvisos as unknown as Record<string, unknown>).carpeta_vencida;
    expect(entrada).toMatchObject({
      destinatarios: "admins",
      canales: ["app", "correo"],
      apagable: true,
      asunto: "El acceso a tu carpeta venció",
      cuerpo: "El acceso de {empresa} a su carpeta en {proveedor} venció. Los documentos nuevos se guardan en la carpeta interna de {producto}. Conéctala de nuevo en {enlace}.",
    });
    const { m } = await conAccesoVencido();
    const [aviso] = (await vencidas(m)).filter((a) => a.canal === "app");
    expect(aviso.asunto).toBe("El acceso a tu carpeta venció");
    expect(aviso.cuerpo).toBe(
      "El acceso de Empresa Prueba a su carpeta en OneDrive venció. Los documentos nuevos se guardan en la carpeta interna de Producto Prueba. Conéctala de nuevo en https://app.ejemplo.cl/configuracion/empresa.",
    );
  });
});
