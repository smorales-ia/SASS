import type { Metadata } from "next";

import type { Franja } from "@/lib/tipos-estructura";
import { PRODUCTO_DEMO, franjasDeEjemplo } from "@/lib/mock";
import { FranjaCuenta } from "@/components/estructura/avisos/franja-cuenta";
import { BarraDemo, CasoDemo, EncabezadoDemo } from "@/app/demo/_componentes/demo-ui";

export const metadata: Metadata = { title: "Franjas de cuenta · Demostración" };

const CASOS: { id: string; titulo: string; franjas: Franja[] }[] = [
  { id: "prueba", titulo: "Prueba", franjas: [franjasDeEjemplo.prueba] },
  { id: "correo", titulo: "Correo sin verificar", franjas: [franjasDeEjemplo.correo_sin_verificar] },
  { id: "cuota", titulo: "Cuota cerca del límite", franjas: [franjasDeEjemplo.cuota] },
  { id: "pago", titulo: "Pago pendiente", franjas: [franjasDeEjemplo.pago_pendiente] },
  { id: "suspendida", titulo: "Cuenta suspendida", franjas: [franjasDeEjemplo.suspendida] },
  { id: "soporte", titulo: "Sesión de soporte", franjas: [franjasDeEjemplo.soporte] },
  {
    id: "varias",
    titulo: "Varias juntas",
    franjas: [franjasDeEjemplo.soporte, franjasDeEjemplo.pago_pendiente, franjasDeEjemplo.cuota, franjasDeEjemplo.correo_sin_verificar],
  },
];

export default function Page() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <EncabezadoDemo
        titulo="Franjas de cuenta"
        descripcion="Se apilan bajo la barra de navegación. La de soporte queda fija arriba al desplazarse; mírala a página completa en la demostración de soporte."
      />
      {CASOS.map((caso) => (
        <CasoDemo key={caso.id} id={caso.id} titulo={caso.titulo}>
          <BarraDemo productName={PRODUCTO_DEMO} />
          <FranjaCuenta franjas={caso.franjas} />
          <div className="flex flex-col gap-2 px-4 py-6">
            <div className="h-3 w-40 rounded bg-muted" aria-hidden="true" />
            <div className="h-3 w-64 max-w-full rounded bg-muted" aria-hidden="true" />
          </div>
        </CasoDemo>
      ))}
    </main>
  );
}
