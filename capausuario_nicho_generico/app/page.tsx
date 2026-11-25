import { CloudOffIcon, LockKeyholeIcon, ShieldCheckIcon } from "lucide-react";
import { BrandMark } from "@/components/app/brand-mark";
import { HeroIllustration } from "@/components/app/hero-illustration";
import { AccessCard } from "@/components/app/access-card";
import { ThemeToggle } from "@/components/app/theme-toggle";

const TRUST = [
  { icon: ShieldCheckIcon, title: "Tus documentos son tuyos", text: "Solo tu organización puede verlos y puedes eliminarlos cuando quieras." },
  { icon: LockKeyholeIcon, title: "Espacio privado y cifrado", text: "Cada organización trabaja en un espacio separado y protegido." },
  { icon: CloudOffIcon, title: "No usamos tus datos para entrenar modelos", text: "Tus archivos se usan solo para generar tus documentos." },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-navy text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <BrandMark />
          <ThemeToggle className="text-white hover:bg-white/10 hover:text-white" />
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-navy pb-36 text-white dark:border-b dark:border-white/10" aria-labelledby="titular">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pt-10 text-center md:pt-14">
            <h1 id="titular" className="text-3xl leading-tight text-balance sm:text-4xl md:text-5xl">
              Convierte tus documentos en el documento que necesitas
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/80 md:text-lg">Sube tus archivos, elige qué quieres generar y descarga el resultado en minutos</p>
            <HeroIllustration className="mt-8 w-full max-w-sm" />
          </div>
        </section>

        <section className="-mt-28 px-4 pb-14" aria-label="Acceso">
          <AccessCard showDemoHint={process.env.NODE_ENV === "development"} />
        </section>
      </main>

      <footer className="border-t bg-muted dark:bg-card">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3 md:px-6">
          {TRUST.map((t) => (
            <div key={t.title} className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-card text-primary ring-1 ring-border dark:bg-muted dark:text-foreground" aria-hidden>
                <t.icon className="size-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.title}</p>
                <p className="text-sm text-muted-foreground">{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
