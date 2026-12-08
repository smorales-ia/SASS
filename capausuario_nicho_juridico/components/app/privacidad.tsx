"use client";

import { useState } from "react";
import { api } from "@capabase/core/client";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";

/** Privacidad del estudio (movida desde las preferencias): sus compromisos y el plazo de retención, con su guardado. */
export function Privacidad() {
  const { session, pack, isAdmin, refresh } = useSession();
  const actual = String(session.org.settings.retentionDays);
  const [retention, setRetention] = useState(actual);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings({ retentionDays: Number(retention) });
      await refresh();
      toast.success("Retención guardada.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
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
          <Select value={retention} onValueChange={setRetention} disabled={!isAdmin}>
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
      {isAdmin ? (
        <div className="flex justify-end">
          <Button type="submit" variant="brand" disabled={saving || retention === actual}>
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
