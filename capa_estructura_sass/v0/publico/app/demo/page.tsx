import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Demostraciones",
  description: "Índice de pantallas de demostración y sus estados.",
};

interface Demo {
  href: string;
  titulo: string;
  descripcion: string;
}

interface GrupoDemo {
  id: string;
  titulo: string;
  pantallas: { titulo: string; demos: Demo[] }[];
}

const GRUPOS: GrupoDemo[] = [
  {
    id: "publico",
    titulo: "Público",
    pantallas: [
      {
        titulo: "Página de precios",
        demos: [
          { href: "/demo/publico/precios", titulo: "Tres planes con precio", descripcion: "Incluye un plan oculto que no se muestra." },
          { href: "/demo/publico/precios/a-convenir", titulo: "Con un plan a convenir", descripcion: "El plan sin precio muestra «Contactar»." },
          { href: "/demo/publico/precios/movil", titulo: "En móvil", descripcion: "Vista a 375 px de ancho." },
          { href: "/demo/publico/precios/cargando", titulo: "Cargando", descripcion: "Tarjetas en estado de carga." },
          { href: "/demo/publico/precios/error", titulo: "Error al cargar", descripcion: "El primer reintento falla y el segundo funciona." },
          { href: "/demo/publico/precios/vacio", titulo: "Sin planes", descripcion: "No hay planes visibles." },
        ],
      },
    ],
  },
];

export default function IndiceDemos() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Demostraciones</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Cada pantalla usa datos de ejemplo y simula las acciones con un retardo de 600 ms.
        </p>
      </div>

      {GRUPOS.map((grupo) => (
        <section key={grupo.id} aria-labelledby={`grupo-${grupo.id}`} className="flex flex-col gap-6">
          <h2 id={`grupo-${grupo.id}`} className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            {grupo.titulo}
          </h2>
          {grupo.pantallas.map((pantalla) => (
            <div key={pantalla.titulo} className="flex flex-col gap-3">
              <h3 className="text-base font-semibold">{pantalla.titulo}</h3>
              <ul className="divide-y rounded-lg border bg-card">
                {pantalla.demos.map((demo) => (
                  <li key={demo.href}>
                    <Link
                      href={demo.href}
                      className="flex items-center justify-between gap-4 rounded-lg px-4 py-3 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm font-medium">{demo.titulo}</span>
                        <span className="text-sm text-muted-foreground">{demo.descripcion}</span>
                      </span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
