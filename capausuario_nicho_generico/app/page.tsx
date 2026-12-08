import Link from "next/link";
import { CloudOffIcon, FileCheck2Icon, LockKeyholeIcon, ShieldCheckIcon } from "lucide-react";
import { BrandLogo } from "@/components/app/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { pack } from "@/lib/pack";

const TRUST = [
  { icon: ShieldCheckIcon, title: "Tus documentos son tuyos", text: "Solo tu organización puede verlos y puedes eliminarlos cuando quieras." },
  { icon: LockKeyholeIcon, title: "Espacio privado y cifrado", text: "Cada organización trabaja en un espacio separado y protegido." },
  { icon: CloudOffIcon, title: "No entrenamos modelos con tus datos", text: "Tus archivos se usan solo para preparar tus documentos." },
  { icon: FileCheck2Icon, title: "Siempre revisas antes de usar", text: "Todo resultado es un borrador: lo que no está en tus archivos queda en blanco." },
];

export default function LandingPage() {
  const { productName, tagline } = pack.branding;
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4 md:px-6">
          <BrandLogo name={productName} />
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:px-6 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-16">
          <section aria-labelledby="titular" className="flex flex-col gap-6">
            <div>
              <p className="text-sm font-medium text-primary">{productName}</p>
              <h1 id="titular" className="mt-2 font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl lg:text-5xl">
                {tagline}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty md:text-lg">
                Sube tus archivos, elige una plantilla y recibe en minutos un borrador listo para que lo revises y lo descargues en Word, PDF o Markdown.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {TRUST.map((t) => (
                <li key={t.title} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground" aria-hidden>
                    <t.icon className="size-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t.title}</p>
                    <p className="text-sm text-muted-foreground text-pretty">{t.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Acceso" className="order-first lg:order-none lg:pt-2">
            <Card className="mx-auto w-full max-w-md shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl font-semibold">Entra a tu cuenta</CardTitle>
                <CardDescription>Usa el correo y la contraseña de tu organización, o crea un espacio privado para ella.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Button asChild size="lg" className="h-10 text-base">
                  <Link href="/entrar">Entrar</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-10 text-base">
                  <Link href="/crear-cuenta">Crear una cuenta</Link>
                </Button>
              </CardContent>
            </Card>
          </section>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground md:px-6">
          <span>{productName}</span>
          <span>Espacio privado por organización · Resultados siempre revisables</span>
        </div>
      </footer>
    </div>
  );
}
