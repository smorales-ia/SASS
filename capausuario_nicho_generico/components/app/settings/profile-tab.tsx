"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderIcon, LogOutIcon, SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@capabase/core/client";
import { useSession } from "@/components/app/session-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { signOut } from "@/lib/auth";
import { initials } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/jobs";

export function ProfileTab() {
  const router = useRouter();
  const { user, org, setUser } = useSession();
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const passwordError = newPassword && newPassword.length < 8 ? "La contraseña nueva debe tener al menos 8 caracteres." : newPassword && !currentPassword ? "Escribe tu contraseña actual para cambiarla." : null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordError) return;
    setBusy(true);
    try {
      const updated = await api.updateProfile({ name: name.trim(), ...(newPassword ? { password: newPassword, currentPassword } : {}) });
      setUser(updated);
      setName(updated.name);
      setCurrentPassword("");
      setNewPassword("");
      toast.success(newPassword ? "Guardamos tu perfil y tu nueva contraseña" : "Guardamos tu perfil");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Perfil</CardTitle>
          <CardDescription>Así te ve el resto de tu organización.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarFallback className="bg-primary text-xl font-bold text-primary-foreground">{initials(name || user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">{user.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {org.name} · {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="pf-name">Nombre</Label>
              <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={120} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pf-email">Correo</Label>
              <Input id="pf-email" value={user.email} readOnly disabled aria-describedby="pf-email-hint" />
              <p id="pf-email-hint" className="text-xs text-muted-foreground">
                El correo identifica tu cuenta y no se puede cambiar.
              </p>
            </div>
          </div>
          <Separator />
          <fieldset className="grid gap-4">
            <legend className="mb-1 text-sm font-semibold text-foreground">Cambiar contraseña (opcional)</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="pf-current">Contraseña actual</Label>
                <Input id="pf-current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pf-new">Contraseña nueva</Label>
                <Input
                  id="pf-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  aria-invalid={!!passwordError || undefined}
                  aria-describedby="pf-new-hint"
                />
                <p id="pf-new-hint" className={passwordError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                  {passwordError ?? "Al menos 8 caracteres."}
                </p>
              </div>
            </div>
          </fieldset>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={leaving}
            onClick={() => {
              setLeaving(true);
              void signOut(router);
            }}
          >
            <LogOutIcon aria-hidden />
            {leaving ? "Cerrando sesión…" : "Cerrar sesión"}
          </Button>
          <Button type="submit" variant="accent" disabled={busy || !name.trim() || !!passwordError}>
            {busy ? <LoaderIcon className="animate-spin" aria-hidden /> : <SaveIcon aria-hidden />}
            {busy ? "Guardando…" : "Guardar"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
