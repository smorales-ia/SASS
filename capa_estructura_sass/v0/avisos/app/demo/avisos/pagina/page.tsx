import type { Metadata } from "next";
import Link from "next/link";

import { PRODUCTO_DEMO, avisosDeEjemplo } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { DemoPagina } from "../_demo/demo-pagina";

export const metadata: Metadata = { title: "Página de avisos · Demostración" };
export const dynamic = "force-dynamic";

const ESTADOS = [
  { valor: "lista", etiqueta: "Con avisos" },
  { valor: "sin_leer", etiqueta: "Filtro sin leer" },
  { valor: "al_dia", etiqueta: "Sin leer vacío" },
  { valor: "vacio", etiqueta: "Sin avisos" },
  { valor: "cargando", etiqueta: "Cargando" },
  { valor: "error", etiqueta: "Error" },
] as const;

type Estado = (typeof ESTADOS)[number]["valor"];

export default async function Page({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado: crudo } = await searchParams;
  const estado: Estado = ESTADOS.some((e) => e.valor === crudo) ? (crudo as Estado) : "lista";
  const ahora = new Date();

  const avisos =
    estado === "vacio" || estado === "cargando" || estado === "error"
      ? []
      : estado === "al_dia"
        ? avisosDeEjemplo(ahora, 12, 0)
        : avisosDeEjemplo(ahora, 12, 4);

  return (
    <DemoPagina
      key={estado}
      avisosIniciales={avisos}
      ahora={ahora.toISOString()}
      productName={PRODUCTO_DEMO}
      estadoInicial={estado === "cargando" ? "cargando" : estado === "error" ? "error" : "listo"}
      filtroInicial={estado === "sin_leer" || estado === "al_dia" ? "sin_leer" : "todos"}
    >
      <nav aria-label="Estados de la demostración" className="flex flex-col gap-2">
        <Link href="/demo" className="self-start rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Volver a demostraciones
        </Link>
        <ul className="flex flex-wrap gap-2">
          {ESTADOS.map((e) => (
            <li key={e.valor}>
              <Link
                href={e.valor === "lista" ? "/demo/avisos/pagina" : `/demo/avisos/pagina?estado=${e.valor}`}
                aria-current={estado === e.valor ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-md border px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  estado === e.valor ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
                )}
              >
                {e.etiqueta}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </DemoPagina>
  );
}
