import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Marca } from "@/components/estructura/acceso";
import { marcaDemo } from "@/lib/mock";
import { gruposDemo } from "./indice";

export const metadata: Metadata = {
  title: "Demostraciones de pantallas",
  description: "Índice de pantallas comunes y sus estados.",
};

export default function DemoIndice() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-10 px-4 py-8 sm:px-8 sm:py-12">
      <header className="flex flex-col gap-6">
        <Marca productName={marcaDemo.productName} />
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Demostraciones de pantallas</h1>
          <p className="leading-relaxed text-muted-foreground text-pretty">
            Cada página usa datos de ejemplo y simula las acciones con un retardo de 600 ms. El nombre del producto
            es de ejemplo y llega por props.
          </p>
        </div>
      </header>

      <main className="flex flex-col gap-10">
        {gruposDemo.map((grupo) => (
          <section key={grupo.id} aria-labelledby={`grupo-${grupo.id}`} className="flex flex-col gap-3">
            <h2 id={`grupo-${grupo.id}`} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {grupo.titulo}
            </h2>
            <ul className="overflow-hidden rounded-xl border border-border bg-card">
              {grupo.entradas.map((entrada) => (
                <li key={entrada.href} className="border-b border-border last:border-b-0">
                  <Link
                    href={entrada.href}
                    className="flex items-center justify-between gap-4 px-4 py-3.5 outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-medium text-card-foreground">{entrada.titulo}</span>
                      <span className="text-sm leading-relaxed text-muted-foreground text-pretty">{entrada.descripcion}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
