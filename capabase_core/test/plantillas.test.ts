import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Pack } from "../src/types";

async function docx(text: string) {
  return Buffer.from(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(text)] })] }] })));
}

describe("plantillas Word propias por organización", () => {
  it("valida, usa la plantilla de la organización y permite restaurar la base", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "tpl-"));
    const base = path.join(tmp, "base.docx");
    await fs.writeFile(base, await docx("BASE {nombre}"));
    const pack: Pack = {
      id: "t",
      name: "t",
      branding: { productName: "t", jobNoun: { singular: "x", plural: "x" } },
      documentTypes: [],
      fields: [{ key: "nombre", label: "Nombre", type: "text", aliases: ["Nombre"] }],
      templates: [{ id: "doc", name: "Doc", description: "", category: "", mode: "fixed", review: "optional", fields: ["nombre"], docxPath: base }],
    };
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s" });
    const { session: s } = await app.register({ orgName: "A", name: "A", email: "a@a.cl", password: "12345678" });
    const { session: other } = await app.register({ orgName: "B", name: "B", email: "b@b.cl", password: "12345678" });

    await expect(app.setTemplateDocx(s, "doc", Buffer.from("no es word"))).rejects.toThrow(/Word/);
    await expect(app.setTemplateDocx(s, "doc", await docx("ROTA {nombre"))).rejects.toThrow(/etiquetas/);
    await app.setTemplateDocx(s, "doc", await docx("PROPIA {nombre}"));
    expect((await app.listTemplates(s))[0].custom).toBe(true);
    expect((await app.listTemplates(other))[0].custom).toBe(false);

    const run = async (sess: typeof s) => {
      let job = await app.createJob(sess, { templateId: "doc" });
      ({ job } = await app.addFiles(sess, job.id, [{ name: "a.txt", data: Buffer.from("Nombre: Ana") }]));
      await app.process(sess, job.id);
      for (let i = 0; i < 200 && job.status !== "generada"; i++) {
        await new Promise((r) => setTimeout(r, 30));
        job = await app.getJob(sess, job.id);
      }
      return (await app.renderOutput(sess, job.id, job.outputs[0].id, "md")).data as string;
    };
    expect(await run(s)).toContain("PROPIA Ana");
    expect(await run(other)).toContain("BASE Ana");
    await app.resetTemplateDocx(s, "doc");
    expect(await run(s)).toContain("BASE Ana");
  });
});
