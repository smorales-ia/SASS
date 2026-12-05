import type { Metadata } from "next";

import { PRODUCTO_DEMO, franjasDeEjemplo } from "@/lib/mock";
import { FranjaCuenta } from "@/components/estructura/avisos/franja-cuenta";
import { BarraDemo, EncabezadoDemo } from "@/app/demo/_componentes/demo-ui";

export const metadata: Metadata = { title: "Franja de soporte · Demostración" };

export default function Page() {
  return (
    <>
      <BarraDemo productName={PRODUCTO_DEMO} />
      <FranjaCuenta franjas={[franjasDeEjemplo.soporte, franjasDeEjemplo.prueba]} />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
        <EncabezadoDemo
          titulo="Franja de soporte"
          descripcion="Desplázate hacia abajo: la franja de soporte queda fija en la parte superior mientras dure la sesión."
        />
        <ul className="flex flex-col gap-3" aria-label="Contenido de ejemplo">
          {Array.from({ length: 14 }).map((_, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-lg border bg-card p-4">
              <div className="h-3 w-1/3 rounded bg-muted" aria-hidden="true" />
              <div className="h-3 w-full rounded bg-muted" aria-hidden="true" />
              <div className="h-3 w-2/3 rounded bg-muted" aria-hidden="true" />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
