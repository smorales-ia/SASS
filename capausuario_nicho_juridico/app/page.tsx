"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@capabase/core/client";
import { FileCheck2, KeyRound, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/app/brand";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { errorMessage } from "@/lib/format";

const IS_DEV = process.env.NODE_ENV === "development";

const TRUST = [
  { icon: LockKeyhole, title: "Tus documentos son tuyos", text: "Cada estudio tiene su propio espacio. Nadie más ve tus operaciones ni tus carpetas." },
  { icon: FileCheck2, title: "Plantilla fija, nunca redactada", text: "El sistema solo lee los datos. La escritura sale siempre con tu texto aprobado." },
  { icon: ShieldCheck, title: "Nada sale sin tu aprobación", text: "Revisas cada dato con el documento al lado. Sin tu aprobación no se genera ni se envía nada." },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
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
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-ink-foreground lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark className="size-10" />
          <span className="font-heading text-xl font-semibold">Escritura en un clic</span>
        </div>
        <div className="max-w-lg space-y-8">
          <div className="space-y-3">
            <h1 className="text-4xl leading-tight font-semibold">Tus escrituras de compraventa, leídas, revisadas por ti y listas en minutos.</h1>
            <p className="text-ink-foreground/75">
              Compraventa con mutuo hipotecario endosable y subsidio habitacional. Tú decides cada dato; la plantilla hace el resto.
            </p>
          </div>
          <ul className="space-y-5">
            {TRUST.map((t) => (
              <li key={t.title} className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                  <t.icon className="size-4 text-gold" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{t.title}</span>
                  <span className="block text-sm text-ink-foreground/70">{t.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-foreground/50">Hecho para abogados escrituradores en Chile.</p>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between p-4 lg:justify-end">
          <div className="flex items-center gap-2 lg:hidden">
            <BrandMark />
            <span className="font-heading font-semibold">Escritura en un clic</span>
          </div>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-10">
          <div className="w-full max-w-sm space-y-6">
            {checking ? (
              <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Revisando si ya tienes una sesión abierta…
              </p>
            ) : mode === "login" ? (
              <LoginForm onRegister={() => setMode("register")} onDone={() => router.replace("/inicio")} />
            ) : (
              <RegisterForm onLogin={() => setMode("login")} onDone={() => router.replace("/inicio")} />
            )}
            <ul className="space-y-2 text-xs text-muted-foreground lg:hidden">
              {TRUST.map((t) => (
                <li key={t.title} className="flex items-center gap-2">
                  <t.icon className="size-3.5 shrink-0 text-gold-ink" aria-hidden />
                  {t.title}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}

function LoginForm({ onRegister, onDone }: { onRegister: () => void; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.login(email.trim(), password);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Ingresar</CardTitle>
        <CardDescription>Entra con el correo y la contraseña de tu estudio.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Correo</Label>
            <Input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Contraseña</Label>
              <ForgotPasswordDialog />
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10"
            />
          </div>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" variant="brand" className="h-10 w-full" disabled={loading || !email || !password}>
            {loading ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Entrando…
              </>
            ) : (
              "Entrar"
            )}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            ¿Tu estudio aún no tiene cuenta?{" "}
            <button type="button" onClick={onRegister} className="font-medium text-foreground underline underline-offset-4 hover:text-brand">
              Crear una cuenta
            </button>
          </p>
          {IS_DEV ? (
            <div className="rounded-md border border-dashed bg-muted/50 p-3 text-xs text-muted-foreground">
              <p>
                Entorno de desarrollo. Usuario de prueba: <span className="font-mono text-foreground">demo@escritura.local</span> /{" "}
                <span className="font-mono text-foreground">demo12345</span>
              </p>
              <button
                type="button"
                className="mt-1 font-medium text-foreground underline underline-offset-4"
                onClick={() => {
                  setEmail("demo@escritura.local");
                  setPassword("demo12345");
                }}
              >
                Usar el usuario de prueba
              </button>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function ForgotPasswordDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Olvidé mi contraseña
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4" aria-hidden /> Recuperar el acceso
          </DialogTitle>
          <DialogDescription>
            Por seguridad, las contraseñas las restablece la persona que administra tu estudio en el sistema.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 text-sm">
          <p>Pídele que entre a Configuración, pestaña Equipo, y te vuelva a invitar con tu correo: recibirás una contraseña temporal que podrás cambiar en tu perfil.</p>
          <p className="text-muted-foreground">Si tú administras el estudio y perdiste el acceso, escribe al equipo de soporte de tu instalación.</p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Entendido</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RegisterForm({ onLogin, onDone }: { onLogin: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ orgName: "", name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const short = form.password.length > 0 && form.password.length < 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.register({ orgName: form.orgName.trim(), name: form.name.trim(), email: form.email.trim(), password: form.password });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Crear una cuenta</CardTitle>
        <CardDescription>Abre el espacio de tu estudio. Después podrás invitar a tu equipo.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="reg-org">Estudio u organización</Label>
            <Input id="reg-org" autoComplete="organization" required value={form.orgName} onChange={set("orgName")} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">Tu nombre</Label>
            <Input id="reg-name" autoComplete="name" required value={form.name} onChange={set("name")} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Correo</Label>
            <Input id="reg-email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} className="h-10" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Contraseña</Label>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              aria-describedby="reg-password-hint"
              aria-invalid={short || undefined}
              value={form.password}
              onChange={set("password")}
              className="h-10"
            />
            <p id="reg-password-hint" className={short ? "text-xs text-warning" : "text-xs text-muted-foreground"}>
              Al menos 8 caracteres.
            </p>
          </div>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Button
            type="submit"
            variant="brand"
            className="h-10 w-full"
            disabled={loading || !form.orgName.trim() || !form.name.trim() || !form.email.trim() || form.password.length < 8}
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Creando tu espacio…
              </>
            ) : (
              "Crear cuenta"
            )}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tienes cuenta?{" "}
            <button type="button" onClick={onLogin} className="font-medium text-foreground underline underline-offset-4 hover:text-brand">
              Ingresar
            </button>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
