import type { Metadata } from "next";

import { PRODUCTO_DEMO, avisosDeEjemplo } from "@/lib/mock";
import { EncabezadoDemo } from "@/app/demo/_componentes/demo-ui";
import { DemoCampana } from "../_demo/demo-campana";

export const metadata: Metadata = { title: "Campana de avisos · Demostración" };
export const dynamic = "force-dynamic";

export default function Page() {
  const ahora = new Date();
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8">
      <EncabezadoDemo
        titulo="Campana de avisos"
        descripcion="Botón compacto para la barra de navegación. Muestra los 5 avisos más recientes y el total sin leer, con máximo 9+."
      />
      <DemoCampana
        ahora={ahora.toISOString()}
        productName={PRODUCTO_DEMO}
        casos={[
          { id: "vacia", titulo: "Sin avisos", avisos: [] },
          { id: "tres", titulo: "3 avisos sin leer", avisos: avisosDeEjemplo(ahora, 3, 3) },
          { id: "doce", titulo: "12 avisos sin leer", avisos: avisosDeEjemplo(ahora, 12, 12) },
          { id: "cargando", titulo: "Cargando", avisos: [], estado: "cargando" },
          { id: "error", titulo: "Error al cargar", avisos: [], estado: "error" },
        ]}
      />
    </main>
  );
}
