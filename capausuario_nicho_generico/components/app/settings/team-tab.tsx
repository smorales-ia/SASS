"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckIcon, CopyIcon, KeyRoundIcon, LoaderIcon, Trash2Icon, UserPlusIcon, UsersIcon } from "lucide-react";
import { toast } from "sonner";
import { api, type PublicUser, type Role } from "@capabase/core/client";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { EmptyState } from "@/components/app/empty-state";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { initials } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/jobs";

const ROLES: Role[] = ["admin", "editor", "lector"];
const ROLE_HINTS: Record<Role, string> = {
  admin: "Gestiona el equipo y las preferencias",
  editor: "Crea y edita documentos",
  lector: "Solo ve y descarga documentos",
};

export function TeamTab() {
  const { user: me, isAdmin } = useSession();
  const [members, setMembers] = useState<PublicUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [credentials, setCredentials] = useState<{ email: string; password: string; reset?: boolean } | null>(null);
  const [toReset, setToReset] = useState<PublicUser | null>(null);
  const [toRemove, setToRemove] = useState<PublicUser | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setMembers(await api.team());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const changeRole = async (member: PublicUser, role: Role) => {
    try {
      const updated = await api.setRole(member.id, role);
      setMembers((list) => list?.map((m) => (m.id === updated.id ? updated : m)) ?? null);
      toast.success(`${updated.name} ahora es ${ROLE_LABELS[role]}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const remove = async () => {
    if (!toRemove) return;
    try {
      await api.removeMember(toRemove.id);
      setMembers((list) => list?.filter((m) => m.id !== toRemove.id) ?? null);
      toast.success(`Quitamos a ${toRemove.name} del equipo`);
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    }
  };

  const resetAccess = async () => {
    if (!toReset) return;
    try {
      const { temporaryPassword } = await api.resetMemberPassword(toReset.id);
      setCredentials({ email: toReset.email, password: temporaryPassword, reset: true });
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    }
  };

  const resetButton = (m: PublicUser) => (
    <Button variant="ghost" size="icon" aria-label={`Restablecer el acceso de ${m.name}`} onClick={() => setToReset(m)}>
      <KeyRoundIcon aria-hidden />
    </Button>
  );

  const inviteButton = isAdmin && (
    <Button onClick={() => setInviteOpen(true)}>
      <UserPlusIcon aria-hidden />
      Invitar a alguien
    </Button>
  );

  let body: React.ReactNode;
  if (error) body = <ErrorState title="No pudimos cargar tu equipo" description={error} onRetry={() => void load()} />;
  else if (!members)
    body = (
      <div className="flex flex-col gap-3">
        <LoadingNote>Cargando tu equipo…</LoadingNote>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  else if (members.length <= 1)
    body = (
      <EmptyState
        icon={UsersIcon}
        title="Todavía trabajas en solitario"
        description={isAdmin ? "Invita a otras personas de tu organización para que generen y revisen documentos contigo." : "Cuando la persona administradora invite a más personas, aparecerán aquí."}
        action={inviteButton}
        className="border-0 bg-transparent"
      />
    );
  else
    body = (
      <>
        <Table className="hidden md:table">
          <TableHeader>
            <TableRow>
              <TableHead>Persona</TableHead>
              <TableHead>Rol</TableHead>
              {isAdmin && (
                <TableHead className="w-24 text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <MemberIdentity member={m} isMe={m.id === me.id} />
                </TableCell>
                <TableCell>
                  <RoleControl member={m} editable={isAdmin && m.id !== me.id} onChange={(r) => void changeRole(m, r)} />
                </TableCell>
                {isAdmin && (
                  <TableCell className="text-right">
                    {m.id !== me.id && (
                      <>
                        {resetButton(m)}
                        <Button variant="ghost" size="icon" aria-label={`Quitar a ${m.name} del equipo`} onClick={() => setToRemove(m)}>
                          <Trash2Icon aria-hidden />
                        </Button>
                      </>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ul className="flex flex-col gap-3 md:hidden">
          {members.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 rounded-lg border p-3">
              <MemberIdentity member={m} isMe={m.id === me.id} />
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <RoleControl member={m} editable={isAdmin && m.id !== me.id} onChange={(r) => void changeRole(m, r)} />
                </div>
                {isAdmin && m.id !== me.id && (
                  <>
                    {resetButton(m)}
                    <Button variant="ghost" size="icon" aria-label={`Quitar a ${m.name} del equipo`} onClick={() => setToRemove(m)}>
                      <Trash2Icon aria-hidden />
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </>
    );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="font-semibold">Equipo</CardTitle>
          <CardDescription>Personas con acceso a los documentos de tu organización.</CardDescription>
        </div>
        {members && members.length > 1 && inviteButton}
      </CardHeader>
      <CardContent>{body}</CardContent>

      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvited={(member, password) => {
          setMembers((list) => [...(list ?? []), member]);
          setCredentials({ email: member.email, password });
        }}
      />
      <CredentialsDialog credentials={credentials} onClose={() => setCredentials(null)} />
      <ConfirmDialog
        open={!!toReset}
        onOpenChange={(o) => !o && setToReset(null)}
        title="¿Restablecer el acceso de esta persona?"
        description={toReset ? `Crearemos una contraseña temporal nueva para ${toReset.name} (${toReset.email}). La actual dejará de funcionar.` : ""}
        confirmLabel="Restablecer"
        busyLabel="Restableciendo…"
        onConfirm={resetAccess}
      />
      <ConfirmDialog
        open={!!toRemove}
        onOpenChange={(o) => !o && setToRemove(null)}
        title="¿Quitar a esta persona del equipo?"
        description={toRemove ? `${toRemove.name} (${toRemove.email}) ya no podrá entrar. Los documentos de la organización se conservan.` : ""}
        confirmLabel="Quitar"
        busyLabel="Quitando…"
        destructive
        onConfirm={remove}
      />
    </Card>
  );
}

function MemberIdentity({ member, isMe }: { member: PublicUser; isMe: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-9">
        <AvatarFallback className="bg-muted text-xs font-semibold text-primary dark:text-foreground">{initials(member.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="flex items-center gap-2 truncate font-medium text-foreground">
          {member.name}
          {isMe && <Badge variant="secondary">Tú</Badge>}
        </p>
        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      </div>
    </div>
  );
}

function RoleControl({ member, editable, onChange }: { member: PublicUser; editable: boolean; onChange: (r: Role) => void }) {
  if (!editable) return <Badge variant="outline">{ROLE_LABELS[member.role]}</Badge>;
  return (
    <Select value={member.role} onValueChange={(v) => onChange(v as Role)}>
      <SelectTrigger className="w-full md:w-36" aria-label={`Rol de ${member.name}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((r) => (
          <SelectItem key={r} value={r}>
            {ROLE_LABELS[r]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function InviteDialog({ open, onOpenChange, onInvited }: { open: boolean; onOpenChange: (o: boolean) => void; onInvited: (m: PublicUser, password: string) => void }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setEmail("");
    setName("");
    setRole("editor");
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.invite({ email: email.trim(), name: name.trim() || undefined, role });
      onOpenChange(false);
      reset();
      onInvited(res.user, res.temporaryPassword);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Invitar a alguien</DialogTitle>
            <DialogDescription>Crearemos su acceso con una contraseña temporal que podrá cambiar desde su perfil.</DialogDescription>
          </DialogHeader>
          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="inv-email">Correo</Label>
            <Input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="off" placeholder="nombre@organizacion.com" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="inv-name">Nombre (opcional)</Label>
            <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="inv-role">Rol</Label>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger id="inv-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABELS[r]} · {ROLE_HINTS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy || !email.trim()}>
              {busy ? <LoaderIcon className="animate-spin" aria-hidden /> : <UserPlusIcon aria-hidden />}
              {busy ? "Invitando…" : "Invitar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CredentialsDialog({ credentials, onClose }: { credentials: { email: string; password: string; reset?: boolean } | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!credentials) return;
    try {
      await navigator.clipboard.writeText(credentials.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No pudimos copiar. Selecciona la contraseña y cópiala a mano.");
    }
  };
  return (
    <Dialog open={!!credentials} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{credentials?.reset ? "Acceso restablecido" : "Invitación creada"}</DialogTitle>
          <DialogDescription>
            Entrega esta contraseña temporal a {credentials?.email} por un canal seguro. Solo se muestra esta vez.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <Input readOnly value={credentials?.password ?? ""} className="font-mono" aria-label="Contraseña temporal" onFocus={(e) => e.currentTarget.select()} />
          <Button type="button" variant="outline" onClick={() => void copy()} aria-label="Copiar contraseña temporal">
            {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
            {copied ? "Copiada" : "Copiar"}
          </Button>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Listo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
