"use client";

import { useState } from "react";
import { api, type OrgSettings, type PublicUser, type Role } from "@capabase/core/client";
import { Check, Copy, Loader2, LockKeyhole, LogOut, Mail, MoreHorizontal, Settings2, ShieldCheck, UserPlus, UserRound, Users } from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_LABEL } from "@/components/app/app-header";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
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
    <div className="space-y-7">
      <PageHeader title="Configuración" description="Administra tu perfil, las personas del estudio y las preferencias de trabajo." />
      <Tabs defaultValue="perfil">
        <TabsList className="mb-2 grid h-auto w-full grid-cols-3 sm:w-fit">
          <TabsTrigger value="perfil">
            <UserRound data-icon="inline-start" aria-hidden /> Perfil
          </TabsTrigger>
          <TabsTrigger value="equipo">
            <Users data-icon="inline-start" aria-hidden /> Equipo
          </TabsTrigger>
          <TabsTrigger value="preferencias">
            <Settings2 data-icon="inline-start" aria-hidden /> Preferencias
          </TabsTrigger>
        </TabsList>
        <TabsContent value="perfil" className="pt-3">
          <Profile />
        </TabsContent>
        <TabsContent value="equipo" className="pt-3">
          <Team />
        </TabsContent>
        <TabsContent value="preferencias" className="pt-3">
          <Preferences />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RolePill({ role }: { role: Role }) {
  return <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-primary">{ROLE_LABEL[role]}</span>;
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
    <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="h-fit py-0">
        <CardHeader className="p-5 pb-2">
          <CardTitle className="text-base font-bold text-primary">Tu perfil</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4 p-5 pt-2">
          <Avatar className="size-16">
            <AvatarFallback className="bg-muted text-lg font-bold text-primary">{initials(session.user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-semibold text-primary">{session.user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{session.user.email}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {ROLE_LABEL[session.user.role]} en {session.org.name}
            </p>
            <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => void logout()}>
              <LogOut data-icon="inline-start" aria-hidden /> Cerrar sesión
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-5">
        <Card className="py-0">
          <form onSubmit={saveName}>
            <CardHeader className="p-5 pb-2">
              <CardTitle className="text-base font-bold text-primary">Datos personales</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 p-5 pt-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="p-name">Nombre</Label>
                <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="p-email">Correo electrónico</Label>
                <Input id="p-email" value={session.user.email} readOnly disabled aria-describedby="p-email-hint" />
                <p id="p-email-hint" className="text-xs text-muted-foreground">
                  El correo es tu identificador de acceso; para cambiarlo, pide a la persona administradora que te invite con el nuevo.
                </p>
              </div>
              <div className="flex justify-end border-t border-border pt-4">
                <Button type="submit" variant="brand" disabled={savingName || !name.trim() || name.trim() === session.user.name}>
                  {savingName ? "Guardando…" : "Guardar cambios"}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>

        <Card className="py-0">
          <form onSubmit={savePassword} noValidate>
            <CardHeader className="p-5 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-primary">
                <LockKeyhole className="size-4 text-link" aria-hidden /> Cambiar contraseña
              </CardTitle>
              <p className="text-sm text-muted-foreground">Si entraste con una contraseña temporal, cámbiala aquí.</p>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 pt-2 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="p-cur">Contraseña actual</Label>
                <Input id="p-cur" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="p-new">Nueva contraseña</Label>
                <Input id="p-new" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} aria-describedby="p-new-hint" />
                <p id="p-new-hint" className="text-xs text-muted-foreground">
                  Al menos 8 caracteres.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="p-rep">Repite la nueva</Label>
                <Input id="p-rep" type="password" autoComplete="new-password" value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} aria-invalid={mismatch || undefined} />
                {mismatch ? <p className="text-xs text-danger">No coincide.</p> : null}
              </div>
              {pwError ? (
                <Alert variant="destructive" className="sm:col-span-3">
                  <AlertDescription>{pwError}</AlertDescription>
                </Alert>
              ) : null}
              <div className="flex justify-end border-t border-border pt-4 sm:col-span-3">
                <Button type="submit" variant="outline" disabled={savingPw || !pw.current || !pw.next || !pw.repeat}>
                  {savingPw ? "Cambiando…" : "Cambiar contraseña"}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  );
}

function Team() {
  const { session, isAdmin } = useSession();
  const team = useResource(() => api.team());
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState<PublicUser | null>(null);
  const [resetFor, setResetFor] = useState<{ user: PublicUser; temporaryPassword: string } | null>(null);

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

  async function resetPassword(u: PublicUser) {
    try {
      const r = await api.resetMemberPassword(u.id);
      setResetFor({ user: u, temporaryPassword: r.temporaryPassword });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const members = team.data ?? [];
  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-primary">Personas del estudio</h2>
          <p className="text-sm text-muted-foreground">{isAdmin ? "Invita a procuradores o colegas y define qué puede hacer cada uno." : "Solo la persona administradora puede invitar o cambiar roles."}</p>
        </div>
        {isAdmin ? (
          <Button variant="brand" onClick={() => setInviteOpen(true)}>
            <UserPlus data-icon="inline-start" aria-hidden /> Invitar a alguien
          </Button>
        ) : null}
      </div>

      {team.error ? (
        <ErrorState title="No pudimos cargar el equipo" error={team.error} onRetry={() => void team.reload()} />
      ) : team.loading && !team.data ? (
        <LoadingState label="Cargando el equipo…" />
      ) : members.length <= 1 && isAdmin ? (
        <EmptyState icon={Users} title="Todavía trabajas en solitario" description="Invita a alguien para revisar y preparar escrituras contigo." action={<Button variant="brand" onClick={() => setInviteOpen(true)}><UserPlus data-icon="inline-start" aria-hidden /> Invitar a alguien</Button>} />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Miembro</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead className="pr-4 text-right">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((u) => {
                  const me = u.id === session.user.id;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9">
                            <AvatarFallback className="bg-muted text-xs font-semibold text-primary">{initials(u.name)}</AvatarFallback>
                          </Avatar>
                          <span className="font-semibold text-primary">
                            {u.name} {me ? <span className="text-xs font-normal text-muted-foreground">(tú)</span> : null}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {u.email}
                        <span className="block text-xs">desde {formatDate(u.createdAt)}</span>
                      </TableCell>
                      <TableCell>
                        <RolePill role={u.role} />
                      </TableCell>
                      <TableCell className="pr-4 text-right">{isAdmin && !me ? <MemberMenu user={u} onRole={(r) => void setRole(u, r)} onReset={() => void resetPassword(u)} onRemove={() => setRemoving(u)} /> : null}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <ul className="flex flex-col gap-3 md:hidden">
            {members.map((u) => {
              const me = u.id === session.user.id;
              return (
                <li key={u.id}>
                  <Card className="py-0">
                    <CardContent className="flex items-center gap-3 p-4">
                      <Avatar className="size-10">
                        <AvatarFallback className="bg-muted text-xs font-semibold text-primary">{initials(u.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-primary">
                          {u.name} {me ? <span className="text-xs font-normal text-muted-foreground">(tú)</span> : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                      </div>
                      <RolePill role={u.role} />
                      {isAdmin && !me ? <MemberMenu user={u} onRole={(r) => void setRole(u, r)} onReset={() => void resetPassword(u)} onRemove={() => setRemoving(u)} /> : null}
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <ul className="mt-4 space-y-0.5 text-xs text-muted-foreground">
        {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
          <li key={r}>
            <span className="font-semibold text-primary">{ROLE_LABEL[r]}:</span> {ROLE_HELP[r]}.
          </li>
        ))}
      </ul>

      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} onInvited={() => void team.reload()} />

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar a {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Perderá el acceso al estudio de inmediato. Las operaciones que hizo se conservan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removing) void remove(removing);
                setRemoving(null);
              }}
              className="bg-danger text-white hover:bg-danger/90"
            >
              Quitar acceso
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TemporaryPasswordDialog data={resetFor} onClose={() => setResetFor(null)} title="Contraseña restablecida" />
    </div>
  );
}

function MemberMenu({ user, onRole, onReset, onRemove }: { user: PublicUser; onRole: (r: Role) => void; onReset: () => void; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Acciones para ${user.name}`}>
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Cambiar rol</DropdownMenuLabel>
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <DropdownMenuItem key={r} disabled={r === user.role} onSelect={() => onRole(r)}>
            {r === user.role ? <Check aria-hidden /> : <span className="size-4" aria-hidden />}
            {ROLE_LABEL[r]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onReset}>
          <LockKeyhole aria-hidden /> Restablecer contraseña
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onRemove} className="text-danger focus:text-danger">
          <LogOut aria-hidden /> Quitar del estudio
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TemporaryPasswordDialog({ data, onClose, title }: { data: { user: PublicUser; temporaryPassword: string } | null; onClose: () => void; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog
      open={!!data}
      onOpenChange={(o) => {
        if (!o) {
          setCopied(false);
          onClose();
        }
      }}
    >
      <DialogContent>
        {data ? (
          <>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>Entrégale a {data.user.name} su contraseña temporal por un canal seguro. Por seguridad se muestra solo esta vez.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="tmp-pass">Contraseña temporal de {data.user.email}</Label>
              <div className="flex gap-2">
                <Input id="tmp-pass" readOnly value={data.temporaryPassword} className="font-mono" onFocus={(e) => e.currentTarget.select()} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(data.temporaryPassword);
                      setCopied(true);
                    } catch {
                      toast.error("No pudimos copiar. Selecciónala y cópiala a mano.");
                    }
                  }}
                >
                  {copied ? <Check data-icon="inline-start" aria-hidden /> : <Copy data-icon="inline-start" aria-hidden />} {copied ? "Copiada" : "Copiar"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Podrá cambiarla en Configuración, pestaña Perfil.</p>
            </div>
            <DialogFooter>
              <Button variant="brand" onClick={onClose}>
                Listo
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function InviteDialog({ open, onOpenChange, onInvited }: { open: boolean; onOpenChange: (o: boolean) => void; onInvited: () => void }) {
  const [form, setForm] = useState({ email: "", name: "", role: "editor" as Role });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ user: PublicUser; temporaryPassword: string } | null>(null);

  function close(o: boolean) {
    if (!o) {
      setForm({ email: "", name: "", role: "editor" });
      setError(null);
      setCreated(null);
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

  if (created) return <TemporaryPasswordDialog data={created} onClose={() => close(false)} title="Invitación creada" />;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Invitar a una persona</DialogTitle>
            <DialogDescription>Se crea su acceso con una contraseña temporal que verás una sola vez.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="inv-email">Correo electrónico</Label>
            <Input id="inv-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nombre@estudio.cl" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="inv-name">Nombre</Label>
            <Input id="inv-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="inv-role">Rol</Label>
            <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as Role })}>
              <SelectTrigger id="inv-role" className="w-full">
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
              {saving ? "Invitando…" : "Crear el acceso"}
            </Button>
          </DialogFooter>
        </form>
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
    <form onSubmit={save} className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <Card className="h-fit py-0">
        <CardHeader className="p-5 pb-2">
          <CardTitle className="text-base font-bold text-primary">Preferencias del estudio</CardTitle>
          <p className="text-sm text-muted-foreground">{isAdmin ? "Se aplican a todo el equipo." : "Solo la persona administradora puede cambiarlas."}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 p-5 pt-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="pref-org">Nombre del estudio</Label>
            <Input id="pref-org" value={orgName} onChange={(e) => setOrgName(e.target.value)} disabled={!isAdmin} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pref-fmt">Formato de descarga predeterminado</Label>
              <Select value={s.defaultFormat} onValueChange={(v) => setS({ ...s, defaultFormat: v as OrgSettings["defaultFormat"] })} disabled={!isAdmin}>
                <SelectTrigger id="pref-fmt" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="docx">Word (.docx)</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pref-lvl">Nivel de lectura predeterminado</Label>
              <Select value={s.defaultLevel} onValueChange={(v) => setS({ ...s, defaultLevel: v as OrgSettings["defaultLevel"] })} disabled={!isAdmin}>
                <SelectTrigger id="pref-lvl" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="rapido">Rápido</SelectItem>
                  <SelectItem value="equilibrado">Equilibrado</SelectItem>
                  <SelectItem value="maxima">Máxima precisión</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Aplica cuando la lectura asistida está activada.</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 size-4 text-link" aria-hidden />
              <div>
                <Label htmlFor="pref-mail" className="text-sm font-semibold text-primary">
                  Avisos por correo
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">Recibe una nota cuando una escritura quede lista. Requiere que la instalación tenga configurado el envío de correo.</p>
              </div>
            </div>
            <Switch id="pref-mail" checked={s.notifyByEmail} onCheckedChange={(v) => setS({ ...s, notifyByEmail: v })} disabled={!isAdmin} />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-5">
        <Card className="border-0 bg-ink py-0 text-ink-foreground ring-0">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="size-5 text-gold" aria-hidden />
              <h3 className="font-semibold">Privacidad en primer lugar</h3>
            </div>
            <ul className="space-y-2 text-sm leading-6 text-ink-foreground/80">
              <li>Tus documentos y los datos de tus clientes son tuyos: solo los ve tu estudio.</li>
              <li>La escritura se genera con tu plantilla fija. El sistema solo lee datos; nunca redacta.</li>
              <li>Nada se genera ni se envía sin tu aprobación. Cada corrección queda registrada con quién y cuándo.</li>
              <li>{pack.ai.configured ? "La lectura asistida está activada: los documentos se envían al servicio configurado solo para leer los datos." : "La lectura asistida no está activada: los documentos se leen en el propio servidor, sin enviarse a terceros."}</li>
            </ul>
            <div className="mt-4 flex items-center gap-2 text-xs text-ink-foreground/80">
              <LockKeyhole className="size-4" aria-hidden /> Tus documentos son tuyos
            </div>
          </CardContent>
        </Card>
        <Card className="py-0">
          <CardHeader className="p-5 pb-2">
            <CardTitle className="text-base font-bold text-primary">Retención de archivos</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 p-5 pt-2">
            <Label htmlFor="pref-ret">Conservar los documentos en la app</Label>
            <Select value={String(s.retentionDays)} onValueChange={(v) => setS({ ...s, retentionDays: Number(v) })} disabled={!isAdmin}>
              <SelectTrigger id="pref-ret" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="30">30 días</SelectItem>
                <SelectItem value="90">90 días</SelectItem>
                <SelectItem value="0">Indefinidamente</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs leading-5 text-muted-foreground">Después de ese plazo se borran los insumos y documentos de la app. Tu carpeta no se toca.</p>
          </CardContent>
        </Card>
        {!pack.ai.configured ? (
          <Alert>
            <AlertTitle>Lector local</AlertTitle>
            <AlertDescription>Sin lectura asistida, los documentos escaneados o poco legibles pueden quedar con más datos por completar a mano.</AlertDescription>
          </Alert>
        ) : null}
        {isAdmin ? (
          <div className="flex justify-end">
            <Button type="submit" variant="brand" disabled={saving || !dirty}>
              {saving ? "Guardando…" : "Guardar preferencias"}
            </Button>
          </div>
        ) : null}
      </div>
    </form>
  );
}
