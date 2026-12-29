/**
 * RF-64 · validaciones cruzadas del nicho (C15, C16 y C26). Documentos inventados (RN-12); solo el cruce puro, sin red.
 */
import { describe, expect, it } from "vitest";
import * as servidor from "@capabase/core/server";
import type { FieldDef, FieldValue } from "@capabase/core";
import { pack } from "./pack";

interface Config {
  fields: Array<{ key: string; documentTypes: string[] }>;
  identityField?: string;
  people?: Array<{ identityField: string; fields: Record<string, string> }>;
}
interface Doc {
  fileId: string;
  name: string;
  documentType: string;
  text: string;
}
type CrossCheckFn = (config: Config, fields: FieldDef[], docs: Doc[], values: Record<string, FieldValue>) => { checks: Array<{ field: string }>; identities: Record<string, string> };

const declarado = () => (pack as unknown as { crossCheck?: Config }).crossCheck;

/** Los `field` de las diferencias, ordenados */
function cruzar(docs: Doc[], values: Record<string, FieldValue> = {}) {
  const fn = (servidor as unknown as { crossCheck?: CrossCheckFn }).crossCheck;
  expect(typeof fn, "crossCheck exportado por @capabase/core/server").toBe("function");
  expect(declarado(), "pack.crossCheck").toBeDefined();
  return fn!(declarado()!, pack.fields, docs, values)
    .checks.map((c) => c.field)
    .sort();
}

const doc = (fileId: string, documentType: string, ...lineas: string[]): Doc => ({ fileId, name: `${fileId}.txt`, documentType, text: lineas.join("\n") });
const CERTIFICADO_SIN_RUT = doc("fil_cert", "certificado", "Estado Civil: Casado(a)");

describe("RF-64 · nicho jurídico", () => {
  it("C15 · el nicho declara los datos de RF-64 y del segundo comprador", () => {
    const D = ["ode", "hoja-resumen", "resolucion-subsidio"];
    const claves = ["comprador.rut", "comprador.nombre", "precio", "credito.monto", "ahorro", "subsidio.total", "credito.plazo", "credito.tasa", "resolucion.numero", "resolucion.fecha"];
    expect(declarado()).toEqual({
      fields: [...claves.map((key) => ({ key, documentTypes: D })), { key: "comprador.estadoCivil", documentTypes: ["ode", "hoja-resumen", "certificado"] }],
      identityField: "comprador.rut",
      people: [
        {
          identityField: "comprador2.rut",
          fields: { "comprador.rut": "comprador2.rut", "comprador.nombre": "comprador2.nombre", "comprador.estadoCivil": "comprador2.estadoCivil" },
        },
      ],
    });
    const existentes = pack.fields.map((f) => f.key);
    for (const key of ["comprador2.rut", "comprador2.nombre", "comprador2.estadoCivil"]) expect(existentes).toContain(key);
  });

  it("C16 · con los rótulos del nicho, precio y estado civil se cruzan", () => {
    const docs = [
      doc("fil_ode", "ode", "Precio Compraventa: 2.400,00 UF", "Estado Civil: Soltero(a)"),
      doc("fil_hoja", "hoja-resumen", "Precio Compraventa: 2.450,00 UF"),
      CERTIFICADO_SIN_RUT,
    ];
    expect(cruzar(docs)).toEqual(["comprador.estadoCivil", "precio"]);
  });

  it("C26 · el segundo comprador se cruza solo cuando su RUT lo identifica", () => {
    const values = { "comprador.rut": "12.345.678-5", "comprador2.tiene": "true", "comprador2.rut": "33.333.333-3" };
    const ode = doc("fil_ode", "ode", "RUT: 12.345.678-5", "Estado Civil: Soltero(a)");
    const certificados = [
      doc("fil_cert_a", "certificado", "RUT: 33.333.333-3", "Estado Civil: Casado(a)"),
      doc("fil_cert_b", "certificado", "RUT: 33.333.333-3", "Estado Civil: Soltero(a)"),
    ];
    expect(cruzar([ode, ...certificados], values)).toEqual(["comprador2.estadoCivil"]);
    expect(cruzar([ode, CERTIFICADO_SIN_RUT], values)).toEqual([]);
  });
});
