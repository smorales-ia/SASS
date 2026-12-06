import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Destino de demostración",
};

export default async function DestinoDemo({
  searchParams,
}: {
  searchParams: Promise<{ para?: string | string[] }>;
}) {
  const { para } = await searchParams;
  const destino = Array.isArray(para) ? para[0] : para;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-4 px-4 py-12">
      <h1 className="text-xl font-semibold">Destino de demostración</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        En el producto, este enlace lleva a la página{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">{destino ?? "sin indicar"}</code>.
        Cada producto define el destino real por props.
      </p>
      <Button asChild variant="outline" className="self-start">
        <Link href="/demo">Volver al índice</Link>
      </Button>
    </main>
  );
}
