"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlertIcon, InfoIcon, LoaderIcon } from "lucide-react";
import { api } from "@capabase/core/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const DEMO = { email: "demo@generador.local", password: "demo12345" };

type Mode = "login" | "register";

/** Ingreso y registro de una organización; la sesión la deja la API en una cookie */
export function AccessCard({ showDemoHint }: { showDemoHint: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [orgName, setOrgName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") await api.login(email, password);
      else await api.register({ orgName, name, email, password });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo no salió bien. Inténtalo de nuevo.");
      setBusy(false);
    }
  };

  const isLogin = mode === "login";

  return (
    <div className="mx-auto w-full max-w-md">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{isLogin ? "Entra a tu cuenta" : "Crea tu cuenta"}</CardTitle>
          <CardDescription>
            {isLogin ? "Usa el correo y la contraseña de tu organización." : "Crea un espacio privado para tu organización. Serás su persona administradora."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit}>
            <FieldGroup>
              {error && (
                <Alert variant="destructive" role="alert" className="border-destructive/30">
                  <CircleAlertIcon aria-hidden />
                  <AlertTitle>{isLogin ? "No pudimos iniciar tu sesión" : "No pudimos crear tu cuenta"}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {!isLogin && (
                <>
                  <Field>
                    <FieldLabel htmlFor="org">Organización</FieldLabel>
                    <Input id="org" value={orgName} onChange={(e) => setOrgName(e.target.value)} autoComplete="organization" required placeholder="Nombre de tu organización" />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="name">Nombre</FieldLabel>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required placeholder="Tu nombre" />
                  </Field>
                </>
              )}
              <Field>
                <FieldLabel htmlFor="email">Correo</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  placeholder="nombre@organizacion.com"
                  aria-invalid={!!error || undefined}
                />
              </Field>
              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="password">Contraseña</FieldLabel>
                  {isLogin && <ForgotPasswordDialog />}
                </div>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={isLogin ? undefined : 8}
                  aria-describedby={!isLogin ? "password-hint" : undefined}
                  aria-invalid={!!error || undefined}
                />
                {!isLogin && <FieldDescription id="password-hint">Al menos 8 caracteres.</FieldDescription>}
              </Field>
              <Button type="submit" size="lg" className="h-10 text-base" disabled={busy}>
                {busy && <LoaderIcon className="animate-spin" aria-hidden />}
                {busy ? (isLogin ? "Entrando…" : "Creando tu cuenta…") : isLogin ? "Entrar" : "Crear cuenta"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        {isLogin ? "¿Tu organización aún no tiene cuenta? " : "¿Ya tienes una cuenta? "}
        <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:underline" onClick={() => switchMode(isLogin ? "register" : "login")}>
          {isLogin ? "Crear una cuenta" : "Entrar"}
        </button>
      </p>

      {showDemoHint && isLogin && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-dashed bg-card/60 p-3 text-xs text-muted-foreground">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <p>
            Entorno de desarrollo. Usuario de demostración: <span className="font-mono">{DEMO.email}</span> · <span className="font-mono">{DEMO.password}</span>.{" "}
            <button
              type="button"
              className="font-semibold text-primary underline-offset-4 hover:underline"
              onClick={() => {
                setEmail(DEMO.email);
                setPassword(DEMO.password);
              }}
            >
              Completar
            </button>
          </p>
        </div>
      )}
    </div>
  );
}

function ForgotPasswordDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:underline">
          Olvidé mi contraseña
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Recuperar el acceso</DialogTitle>
          <DialogDescription>
            Pide a la persona administradora de tu organización que te restablezca el acceso. Tus documentos siguen guardados en el espacio de tu organización.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button>Entendido</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
