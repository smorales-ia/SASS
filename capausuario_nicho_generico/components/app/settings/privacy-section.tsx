"use client";

import { useEffect, useState } from "react";
import { LoaderIcon, SaveIcon, ShieldCheckIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@capabase/core/client";
import { ErrorState } from "@/components/app/error-state";
import { LoadingNote } from "@/components/app/page-header";
import { useSession } from "@/components/app/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

const RETENTION = [
  { value: "30", label: "30 días" },
  { value: "90", label: "90 días" },
  { value: "0", label: "Indefinido" },
];

/** Privacidad del nicho (movida desde las preferencias): plazo de conservación de los documentos, con su guardado. */
export function PrivacySection() {
  const { isAdmin, setOrg } = useSession();
  const [retention, setRetention] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const org = await api.settings();
      const days = String(org.settings.retentionDays);
      setRetention(RETENTION.some((r) => r.value === days) ? days : "90");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (retention === null) return;
    setBusy(true);
    try {
      const org = await api.updateSettings({ retentionDays: Number(retention) });
      setOrg(org);
      toast.success("Guardamos el plazo de conservación");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState title="No pudimos cargar la privacidad" description={error} onRetry={() => void load()} />;
  if (retention === null)
    return (
      <div className="flex flex-col gap-3">
        <LoadingNote>Cargando la privacidad…</LoadingNote>
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );

  const disabled = !isAdmin;

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Card className="border-primary/20 bg-accent/40 shadow-none ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-semibold">
            <ShieldCheckIcon className="size-5 text-primary" aria-hidden />
            Privacidad
          </CardTitle>
          <CardDescription>Tus documentos son tuyos. Se guardan en un espacio privado y cifrado de tu organización, y no los usamos para entrenar modelos.</CardDescription>
        </CardHeader>
        <CardContent>
          <Field className="max-w-xs">
            <FieldLabel htmlFor="pr-retention">Conservar documentos durante</FieldLabel>
            <Select value={retention} onValueChange={setRetention} disabled={disabled}>
              <SelectTrigger id="pr-retention" className="w-full bg-card">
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
            <FieldDescription className="text-xs">Pasado ese plazo, los documentos y sus archivos se eliminan. Indefinido los conserva hasta que los elimines.</FieldDescription>
          </Field>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? <LoaderIcon className="animate-spin" aria-hidden /> : <SaveIcon aria-hidden />}
            {busy ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      )}
    </form>
  );
}
