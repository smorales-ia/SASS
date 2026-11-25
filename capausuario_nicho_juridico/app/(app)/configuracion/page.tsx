"use client";

import { useState } from "react";
import { api, type OrgSettings, type PublicUser, type Role } from "@capabase/core/client";
import { Check, Copy, Loader2, LockKeyhole, LogOut, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_LABEL } from "@/components/app/app-header";
import { PageHeader } from "@/components/app/page-header";
import { ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage, formatDate, initials } from "@/lib/format";
import { useResource } from "@/lib/use-resource";

const ROLE_HELP: Record<Role, string> = {
  admin: "Todo, incluido el equipo, las plantillas y las preferencias",
  editor: "Crea operaciones, revisa, aprueba y edita mantenedores",
  lector: "Solo consulta operaciones y documentos",
};

export default function ConfiguracionPage() {
  useTrail([{ label: "Configuración" }]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Configuración" description="Tu perfil, el equipo del estudio y las preferencias de trabajo." />
      <Tabs defaultValue="perfil">
        <TabsList>
          <TabsTrigger value="perfil">Perfil</TabsTrigger>
          <TabsTrigger value="equipo">Equipo</TabsTrigger>
          <TabsTrigger value="preferencias">Preferencias</TabsTrigger>
        </TabsList>
        <TabsContent value="perfil" className="space-y-6 pt-3">
          <Profile />
        </TabsContent>
        <TabsContent value="equipo" className="pt-3">
          <Team />
        </TabsContent>
        <TabsContent value="preferencias" className="space-y-6 pt-3">
          <Preferences />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Profile() {
  const { session, refresh, logout } = useSession();
  const [name, setName] = useState(session.user.name);
  const [savingName, setSavingName] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", repeat: "" });
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const mismatch = pw.repeat.length > 0 && pw.next !== pw.repeat;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setSavingName(true);
    try {
      await api.updateProfile({ name: name.trim() });
      await refresh();
      toast.success("Nombre actualizado.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (pw.next.length < 8) return setPwError("La contraseña nueva debe tener al menos 8 caracteres.");
    if (pw.next !== pw.repeat) return setPwError("Las contraseñas nuevas no coinciden.");
    setSavingPw(true);
    try {
      await api.updateProfile({ password: pw.next, currentPassword: pw.current });
      setPw({ current: "", next: "", repeat: "" });
      toast.success("Contraseña cambiada.");
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <>
      <Card>
        <form onSubmit={saveName} className="flex flex-col gap-4">
          <CardHeader>
            <CardTitle className="font-heading text-lg font-semibold">Tus datos</CardTitle>
            <CardDescription>
              {session.user.email} · {ROLE_LABEL[session.user.role]} en {session.org.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5 pb-4">
            <Label htmlFor="p-name">Nombre</Label>
            <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-9 max-w-md" />
          </CardContent>
          <CardFooter className="justify-end border-t py-3">
            <Button type="submit" disabled={savingName || !name.trim() || name.trim() === session.user.name}>
              {savingName ? "Guardando…" : "Guardar nombre"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <form onSubmit={savePassword} noValidate className="flex flex-col gap-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold">
              <LockKeyhole className="size-4 text-muted-foreground" aria-hidden /> Cambiar contraseña
            </CardTitle>
            <CardDescription>Si entraste con una contraseña temporal, cámbiala aquí.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pb-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-cur">Contraseña actual</Label>
              <Input id="p-cur" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-new">Nueva contraseña</Label>
              <Input id="p-new" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="h-9" aria-describedby="p-new-hint" />
              <p id="p-new-hint" className="text-xs text-muted-foreground">
                Al menos 8 caracteres.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-rep">Repite la nueva</Label>
              <Input id="p-rep" type="password" autoComplete="new-password" value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} className="h-9" aria-invalid={mismatch || undefined} />
              {mismatch ? <p className="text-xs text-danger">No coincide.</p> : null}
            </div>
            {pwError ? (
              <Alert variant="destructive" className="sm:col-span-3">
                <AlertDescription>{pwError}</AlertDescription>
              </Alert>
            ) : null}
          </CardContent>
          <CardFooter className="justify-end border-t py-3">
            <Button type="submit" disabled={savingPw || !pw.current || !pw.next || !pw.repeat}>
              {savingPw ? "Cambiando…" : "Cambiar contraseña"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card size="sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Cierra tu sesión en este navegador.</p>
          <Button variant="outline" onClick={() => void logout()}>
            <LogOut aria-hidden /> Cerrar sesión
          </Button>
        </CardContent>
      </Card>
    </>
  );
}

function Team() {
  const { session, isAdmin } = useSession();
  const team = useResource(() => api.team());
  const [inviteOpen, setInviteOpen] = useState(false);

  async function setRole(u: PublicUser, role: Role) {
    try {
      await api.setRole(u.id, role);
      toast.success(`${u.name} ahora tiene rol de ${ROLE_LABEL[role].toLowerCase()}.`);
      void team.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function remove(u: PublicUser) {
    try {
      await api.removeMember(u.id);
      toast.success(`${u.name} ya no tiene acceso.`);
      void team.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="font-heading text-lg font-semibold">Equipo del estudio</CardTitle>
        <CardDescription>{isAdmin ? "Invita a procuradores o colegas y define qué puede hacer cada uno." : "Solo la persona administradora puede invitar o cambiar roles."}</CardDescription>
        {isAdmin ? (
          <div className="pt-2">
            <Button variant="brand" onClick={() => setInviteOpen(true)}>
              <UserPlus aria-hidden /> Invitar a alguien
            </Button>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="px-0">
        {team.error ? (
          <div className="px-4">
            <ErrorState title="No pudimos cargar el equipo" error={team.error} onRetry={() => void team.reload()} />
          </div>
        ) : team.loading && !team.data ? (
          <LoadingState label="Cargando el equipo…" />
        ) : (
          <ul className="divide-y">
            {team.data?.map((u) => {
              const me = u.id === session.user.id;
              return (
                <li key={u.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-secondary text-xs font-semibold">{initials(u.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {u.name} {me ? <span className="text-xs font-normal text-muted-foreground">(tú)</span> : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {u.email} · desde {formatDate(u.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAdmin && !me ? (
                      <>
                        <Select value={u.role} onValueChange={(v) => void setRole(u, v as Role)}>
                          <SelectTrigger className="h-8 w-40" aria-label={`Rol de ${u.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                              <SelectItem key={r} value={r}>
                                {ROLE_LABEL[r]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Quitar a ${u.name}`}>
                              <Trash2 aria-hidden />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Quitar a {u.name}?</AlertDialogTitle>
                              <AlertDialogDescription>Perderá el acceso al estudio de inmediato. Las operaciones que hizo se conservan.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => void remove(u)} className="bg-danger text-white hover:bg-danger/90">
                                Quitar acceso
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    ) : (
                      <Badge variant="outline">{ROLE_LABEL[u.role]}</Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
      <CardFooter className="border-t py-3">
        <ul className="space-y-0.5 text-xs text-muted-foreground">
          {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
            <li key={r}>
              <span className="font-medium text-foreground">{ROLE_LABEL[r]}:</span> {ROLE_HELP[r]}.
            </li>
          ))}
        </ul>
      </CardFooter>
      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} onInvited={() => void team.reload()} />
    </Card>
  );
}

function InviteDialog({ open, onOpenChange, onInvited }: { open: boolean; onOpenChange: (o: boolean) => void; onInvited: () => void }) {
  const [form, setForm] = useState({ email: "", name: "", role: "editor" as Role });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ user: PublicUser; temporaryPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function close(o: boolean) {
    if (!o) {
      setForm({ email: "", name: "", role: "editor" });
      setError(null);
      setCreated(null);
      setCopied(false);
    }
    onOpenChange(o);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const r = await api.invite({ email: form.email.trim(), name: form.name.trim() || undefined, role: form.role });
      setCreated(r);
      onInvited();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Invitación creada</DialogTitle>
              <DialogDescription>
                Entrégale a {created.user.name} su contraseña temporal por un canal seguro. Por seguridad se muestra solo esta vez.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="tmp-pass">Contraseña temporal de {created.user.email}</Label>
              <div className="flex gap-2">
                <Input id="tmp-pass" readOnly value={created.temporaryPassword} className="h-9 font-mono" onFocus={(e) => e.currentTarget.select()} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(created.temporaryPassword);
                      setCopied(true);
                    } catch {
                      toast.error("No pudimos copiar. Selecciónala y cópiala a mano.");
                    }
                  }}
                >
                  {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copiada" : "Copiar"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Podrá cambiarla en Configuración, pestaña Perfil.</p>
            </div>
            <DialogFooter>
              <Button onClick={() => close(false)}>Listo</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Invitar a alguien</DialogTitle>
              <DialogDescription>Se crea su acceso con una contraseña temporal que verás una sola vez.</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="inv-email">Correo</Label>
              <Input id="inv-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-name">Nombre</Label>
              <Input id="inv-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-role">Rol</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as Role })}>
                <SelectTrigger id="inv-role" className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{ROLE_HELP[form.role]}.</p>
            </div>
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="brand" disabled={saving || !form.email.trim()}>
                {saving ? <Loader2 className="animate-spin" aria-hidden /> : null}
                {saving ? "Invitando…" : "Invitar"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Preferences() {
  const { session, pack, isAdmin, refresh } = useSession();
  const [orgName, setOrgName] = useState(session.org.name);
  const [s, setS] = useState<OrgSettings>(session.org.settings);
  const [saving, setSaving] = useState(false);
  const dirty = orgName.trim() !== session.org.name || JSON.stringify(s) !== JSON.stringify(session.org.settings);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings({ ...s, orgName: orgName.trim() || undefined });
      await refresh();
      toast.success("Preferencias guardadas.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Card>
        <form onSubmit={save} className="flex flex-col gap-4">
          <CardHeader>
            <CardTitle className="font-heading text-lg font-semibold">Preferencias del estudio</CardTitle>
            <CardDescription>{isAdmin ? "Se aplican a todo el equipo." : "Solo la persona administradora puede cambiarlas."}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 pb-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pref-org">Nombre del estudio</Label>
              <Input id="pref-org" value={orgName} onChange={(e) => setOrgName(e.target.value)} disabled={!isAdmin} className="h-9 max-w-md" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-ret">Conservar los documentos</Label>
              <Select value={String(s.retentionDays)} onValueChange={(v) => setS({ ...s, retentionDays: Number(v) })} disabled={!isAdmin}>
                <SelectTrigger id="pref-ret" className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="30">30 días</SelectItem>
                  <SelectItem value="90">90 días</SelectItem>
                  <SelectItem value="0">Indefinidamente</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Después de ese plazo se borran los insumos y documentos de la app. Tu carpeta no se toca.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-fmt">Formato de descarga preferido</Label>
              <Select value={s.defaultFormat} onValueChange={(v) => setS({ ...s, defaultFormat: v as OrgSettings["defaultFormat"] })} disabled={!isAdmin}>
                <SelectTrigger id="pref-fmt" className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="docx">Word (.docx)</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref-lvl">Nivel de lectura por defecto</Label>
              <Select value={s.defaultLevel} onValueChange={(v) => setS({ ...s, defaultLevel: v as OrgSettings["defaultLevel"] })} disabled={!isAdmin}>
                <SelectTrigger id="pref-lvl" className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="rapido">Rápido</SelectItem>
                  <SelectItem value="equilibrado">Equilibrado</SelectItem>
                  <SelectItem value="maxima">Máxima precisión</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Aplica cuando la lectura con IA está activada.</p>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="pref-mail">Aviso por correo</Label>
                <p className="text-xs text-muted-foreground">Avisar cuando una escritura quede lista. Requiere que la instalación tenga configurado el envío de correo.</p>
              </div>
              <Switch id="pref-mail" checked={s.notifyByEmail} onCheckedChange={(v) => setS({ ...s, notifyByEmail: v })} disabled={!isAdmin} />
            </div>
          </CardContent>
          {isAdmin ? (
            <CardFooter className="justify-end border-t py-3">
              <Button type="submit" disabled={saving || !dirty}>
                {saving ? "Guardando…" : "Guardar preferencias"}
              </Button>
            </CardFooter>
          ) : null}
        </form>
      </Card>

      <Card className="bg-ink text-ink-foreground ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold">
            <ShieldCheck className="size-5 text-gold" aria-hidden /> Privacidad y control
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-ink-foreground/85">
            <li>Tus documentos y los datos de tus clientes son tuyos: solo los ve tu estudio.</li>
            <li>La escritura se genera con tu plantilla fija. El sistema solo lee datos; nunca redacta la escritura.</li>
            <li>Nada se genera ni se envía sin tu aprobación. Cada corrección queda registrada con quién y cuándo.</li>
            <li>
              {pack.ai.configured
                ? "La lectura con IA está activada: los documentos se envían al proveedor de IA configurado solo para leer los datos."
                : "La lectura con IA no está activada: los documentos se leen en el propio servidor, sin enviarse a terceros."}
            </li>
          </ul>
        </CardContent>
      </Card>
      {!pack.ai.configured ? (
        <Alert>
          <AlertTitle>Lector local</AlertTitle>
          <AlertDescription>Sin IA, los documentos escaneados o poco legibles pueden quedar con más datos por completar a mano.</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}
