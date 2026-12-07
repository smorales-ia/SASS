"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@capabase/core/client";
import { Check, FileCheck2, Files, Loader2, LockKeyhole, Scale, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandMark, BrandName } from "@/components/app/brand";
import { ThemeToggle } from "@/components/app/theme-toggle";

const TRUST = [
  { icon: ShieldCheck, text: "Tus documentos son tuyos" },
  { icon: FileCheck2, text: "Plantilla fija: el sistema solo lee, nunca redacta" },
  { icon: LockKeyhole, text: "Nada sale sin tu aprobación" },
];

export default function LoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  // Si ya hay una sesión válida, entra directo
  useEffect(() => {
    let alive = true;
    api
      .me()
      .then(() => alive && router.replace("/inicio"))
      .catch(() => alive && setChecking(false));
    return () => {
      alive = false;
    };
  }, [router]);

  return (
    <main className="min-h-svh bg-background text-foreground">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3">
          <BrandMark className="size-10" />
          <BrandName />
        </Link>
        <div className="flex items-center gap-2">
          <a href="#acceso" className="hidden text-sm font-semibold text-link hover:underline sm:inline">
            Acceder a mi espacio
          </a>
          <ThemeToggle />
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:pt-14 lg:pb-24">
        <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5 text-brand" aria-hidden /> De los insumos del comprador a la escritura lista para revisar
          </div>
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-tight text-balance text-primary sm:text-5xl lg:text-6xl">
            Tus escrituras de compraventa, leídas, revisadas por ti y listas en minutos
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg lg:mx-0">
            Compraventa con mutuo hipotecario endosable y subsidio habitacional. El sistema lee los datos de la ODE y sus anexos; tú decides cada dato y la plantilla fija hace el resto.
          </p>
          <Illustration />
        </div>

        <div id="acceso" className="mx-auto w-full max-w-md scroll-mt-6 lg:mx-0 lg:ml-auto">
          {checking ? (
            <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Revisando si ya tienes una sesión abierta…
            </p>
          ) : (
            <AccessLinks />
          )}
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <ul className="mx-auto grid max-w-7xl gap-5 px-5 py-7 sm:grid-cols-3 sm:px-8">
          {TRUST.map((t, i) => (
            <li key={t.text} className={i === 0 ? "flex items-center justify-center gap-3 text-sm font-medium text-primary sm:justify-start" : i === 2 ? "flex items-center justify-center gap-3 text-sm font-medium text-primary sm:justify-end" : "flex items-center justify-center gap-3 text-sm font-medium text-primary"}>
              <t.icon className="size-5 shrink-0 text-link" aria-hidden />
              {t.text}
            </li>
          ))}
        </ul>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>Escritura en un clic</span>
        <span>Hecho para abogados escrituradores en Chile</span>
      </footer>
    </main>
  );
}

/** Tarjetas apiladas, como en el diseño de v0: los insumos entran y la escritura sale lista para revisar */
function Illustration() {
  return (
    <div className="relative mx-auto mt-11 flex h-48 max-w-lg items-center justify-center sm:h-64 lg:mx-0" aria-hidden>
      <div className="absolute top-7 left-[13%] h-36 w-28 -rotate-12 rounded-xl border border-border bg-card shadow-sm sm:h-44 sm:w-36" />
      <div className="absolute top-3 left-[32%] h-40 w-32 rotate-3 rounded-xl border border-border bg-muted shadow-sm sm:h-48 sm:w-40" />
      <div className="relative top-5 left-8 grid h-40 w-32 place-items-center rounded-xl border border-border bg-card shadow-lg sm:h-48 sm:w-40">
        <div className="flex flex-col items-center gap-3 text-primary">
          <span className="grid size-14 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Scale className="size-7" />
          </span>
          <span className="h-1.5 w-16 rounded bg-muted" />
          <span className="h-1.5 w-12 rounded bg-muted" />
          <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-brand px-2 py-1 text-[10px] font-semibold text-brand-foreground">
            <Check className="size-3" /> Lista para revisar
          </span>
        </div>
      </div>
      <div className="absolute top-16 right-[8%] hidden h-20 w-20 place-items-center rounded-2xl border border-border bg-card text-link shadow-sm sm:grid">
        <Files className="size-8" />
      </div>
    </div>
  );
}

/** Enlaces a las pantallas comunes de entrar y crear cuenta (reemplazan el formulario de la portada) */
function AccessLinks() {
  return (
    <Card className="border border-border shadow-[0_16px_50px_rgba(11,36,71,0.08)] ring-0">
      <CardHeader className="pb-1">
        <p className="text-xs font-semibold tracking-[0.14em] text-link uppercase">Tu espacio privado</p>
        <CardTitle className="text-2xl font-bold text-primary">Bienvenido</CardTitle>
        <p className="text-sm text-muted-foreground">Ingresa con el correo y la contraseña de tu estudio.</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button asChild variant="brand" className="mt-1 h-11 w-full">
          <Link href="/entrar">Entrar</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 w-full">
          <Link href="/crear-cuenta">Crear la cuenta de mi estudio</Link>
        </Button>
        <div className="mt-3 flex items-center gap-2 rounded-md bg-muted px-3 py-2.5 text-xs text-primary">
          <LockKeyhole className="size-4 shrink-0" aria-hidden />
          <span>Acceso privado a las operaciones y la carpeta de tu estudio</span>
        </div>
      </CardContent>
    </Card>
  );
}
