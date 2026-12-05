import type { Metadata } from "next";
import Link from "next/link";

import { PRODUCTO_DEMO } from "@/lib/mock";
import { BarraDemo } from "./_componentes/demo-ui";

export const metadata: Metadata = { title: "Demostraciones" };

const GRUPOS: { titulo: string; paginas: { titulo: string; href: string; estados: { etiqueta: string; href: string }[] }[] }[] = [
  {
    titulo: "Avisos",
    paginas: [
      {
        titulo: "Campana de avisos",
        href: "/demo/avisos/campana",
        estados: [
          { etiqueta: "Sin avisos", href: "/demo/avisos/campana#vacia" },
          { etiqueta: "3 sin leer", href: "/demo/avisos/campana#tres" },
          { etiqueta: "12 sin leer", href: "/demo/avisos/campana#doce" },
          { etiqueta: "Cargando", href: "/demo/avisos/campana#cargando" },
          { etiqueta: "Error", href: "/demo/avisos/campana#error" },
        ],
      },
      {
        titulo: "Página de avisos",
        href: "/demo/avisos/pagina",
        estados: [
          { etiqueta: "Filtro sin leer", href: "/demo/avisos/pagina?estado=sin_leer" },
          { etiqueta: "Sin leer vacío", href: "/demo/avisos/pagina?estado=al_dia" },
          { etiqueta: "Sin avisos", href: "/demo/avisos/pagina?estado=vacio" },
          { etiqueta: "Cargando", href: "/demo/avisos/pagina?estado=cargando" },
          { etiqueta: "Error", href: "/demo/avisos/pagina?estado=error" },
        ],
      },
      {
        titulo: "Franjas de cuenta",
        href: "/demo/avisos/franjas",
        estados: [
          { etiqueta: "Prueba", href: "/demo/avisos/franjas#prueba" },
          { etiqueta: "Correo sin verificar", href: "/demo/avisos/franjas#correo" },
          { etiqueta: "Cuota", href: "/demo/avisos/franjas#cuota" },
          { etiqueta: "Pago pendiente", href: "/demo/avisos/franjas#pago" },
          { etiqueta: "Suspendida", href: "/demo/avisos/franjas#suspendida" },
          { etiqueta: "Varias juntas", href: "/demo/avisos/franjas#varias" },
        ],
      },
      { titulo: "Franja de soporte a página completa", href: "/demo/avisos/soporte", estados: [] },
    ],
  },
];

const enlace = "rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function Page() {
  return (
    <>
      <BarraDemo productName={PRODUCTO_DEMO} />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-balance">Demostraciones</h1>
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
            Pantallas comunes a los productos, con datos de ejemplo. Las acciones esperan 600 ms y puedes simular errores.
          </p>
        </div>
        {GRUPOS.map((grupo) => (
          <section key={grupo.titulo} aria-labelledby={`grupo-${grupo.titulo}`} className="flex flex-col gap-3">
            <h2 id={`grupo-${grupo.titulo}`} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {grupo.titulo}
            </h2>
            <ul className="divide-y rounded-lg border bg-card">
              {grupo.paginas.map((p) => (
                <li key={p.href} className="flex flex-col gap-2 p-4">
                  <Link href={p.href} className={`${enlace} self-start font-medium text-primary hover:underline`}>
                    {p.titulo}
                  </Link>
                  {p.estados.length > 0 && (
                    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={`Estados de ${p.titulo}`}>
                      {p.estados.map((e) => (
                        <li key={e.href}>
                          <Link href={e.href} className={`${enlace} text-muted-foreground hover:text-foreground hover:underline`}>
                            {e.etiqueta}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
