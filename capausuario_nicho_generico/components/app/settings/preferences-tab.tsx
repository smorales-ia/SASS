"use client";

import { useEffect, useState } from "react";
import { InfoIcon, LoaderIcon, SaveIcon, ShieldCheckIcon } from "lucide-react";
import { toast } from "sonner";
import { api, type OrgSettings, type ProcessingLevel } from "@capabase/core/client";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { FORMAT_OPTIONS, LANGUAGES, LEVEL_OPTIONS } from "@/lib/jobs";

const RETENTION = [
  { value: "30", label: "30 días" },
  { value: "90", label: "90 días" },
  { value: "0", label: "Indefinido" },
];

export function PreferencesTab() {
  const { isAdmin, setOrg } = useSession();
  const [settings, setSettings] = useState<OrgSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const org = await api.settings();
      setSettings(org.settings);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const set = <K extends keyof OrgSettings>(k: K, v: OrgSettings[K]) => setSettings((s) => (s ? { ...s, [k]: v } : s));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setBusy(true);
    try {
      const org = await api.updateSettings(settings);
      setSettings(org.settings);
      setOrg(org);
      toast.success("Guardamos tus preferencias");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState title="No pudimos cargar las preferencias" description={error} onRetry={() => void load()} />;
  if (!settings)
    return (
      <div className="flex flex-col gap-3">
        <LoadingNote>Cargando las preferencias…</LoadingNote>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );

  const disabled = !isAdmin;
  const retention = RETENTION.some((r) => r.value === String(settings.retentionDays)) ? String(settings.retentionDays) : "90";

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="font-semibold">Preferencias</CardTitle>
          <CardDescription>Valores predeterminados para los documentos nuevos de tu organización.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          {disabled && (
            <p className="flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm text-foreground">
              <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              Solo una persona administradora puede cambiar las preferencias.
            </p>
          )}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="pr-lang">Idioma de los documentos</Label>
              <Select value={settings.language} onValueChange={(v) => set("language", v)} disabled={disabled}>
                <SelectTrigger id="pr-lang" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pr-format">Formato de descarga predeterminado</Label>
              <Select value={settings.defaultFormat} onValueChange={(v) => set("defaultFormat", v as OrgSettings["defaultFormat"])} disabled={disabled}>
                <SelectTrigger id="pr-format" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMAT_OPTIONS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pr-level">Nivel de procesamiento predeterminado</Label>
              <Select value={settings.defaultLevel} onValueChange={(v) => set("defaultLevel", v as ProcessingLevel)} disabled={disabled}>
                <SelectTrigger id="pr-level" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVEL_OPTIONS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3 sm:self-end">
              <div>
                <Label htmlFor="pr-notify">Avisarme por correo</Label>
                <p className="text-xs text-muted-foreground">Cuando un documento esté listo.</p>
              </div>
              <Switch id="pr-notify" checked={settings.notifyByEmail} onCheckedChange={(v) => set("notifyByEmail", v)} disabled={disabled} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-navy text-white ring-0 dark:ring-1 dark:ring-white/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-semibold">
            <ShieldCheckIcon className="size-5 text-accent" aria-hidden />
            Privacidad
          </CardTitle>
          <CardDescription className="text-white/80">
            Tus documentos son tuyos. Se guardan en un espacio privado y cifrado de tu organización, y no los usamos para entrenar modelos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid max-w-xs gap-1.5">
            <Label htmlFor="pr-retention" className="text-white">
              Conservar documentos durante
            </Label>
            <Select value={retention} onValueChange={(v) => set("retentionDays", Number(v))} disabled={disabled}>
              <SelectTrigger id="pr-retention" className="w-full bg-white text-[#1F2937] dark:bg-white dark:text-[#1F2937] dark:hover:bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RETENTION.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-white/80">Pasado ese plazo, los documentos y sus archivos se eliminan. Indefinido los conserva hasta que los elimines.</p>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button type="submit" variant="accent" size="lg" disabled={busy}>
            {busy ? <LoaderIcon className="animate-spin" aria-hidden /> : <SaveIcon aria-hidden />}
            {busy ? "Guardando…" : "Guardar preferencias"}
          </Button>
        </div>
      )}
    </form>
  );
}
