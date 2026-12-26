"use client";

import { useState } from "react";
import { api, type OrgSettings } from "@capabase/core/client";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { EquivalenciasGuardadas } from "@/components/app/equivalencias-guardadas";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";

type Documentos = Pick<OrgSettings, "defaultFormat" | "defaultLevel" | "notifyByEmail">;

const deAjustes = (s: OrgSettings): Documentos => ({ defaultFormat: s.defaultFormat, defaultLevel: s.defaultLevel, notifyByEmail: s.notifyByEmail });

/** Preferencias de los documentos del estudio (formato, nivel de lectura y avisos por correo), dentro de Configuración. */
export default function ConfiguracionDocumentosPage() {
  useTrail([{ label: "Configuración", href: "/configuracion" }, { label: "Documentos" }]);
  const { session, pack, isAdmin, refresh } = useSession();
  const [s, setS] = useState<Documentos>(deAjustes(session.org.settings));
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(s) !== JSON.stringify(deAjustes(session.org.settings));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings(s);
      await refresh();
      toast.success("Preferencias guardadas.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
    <form onSubmit={save} className="flex flex-col gap-5">
      <Card className="h-fit py-0">
        <CardHeader className="p-5 pb-2">
          <CardTitle className="text-base font-bold text-primary">Preferencias de documentos</CardTitle>
          <p className="text-sm text-muted-foreground">{isAdmin ? "Se aplican a todo el equipo." : "Solo la persona administradora puede cambiarlas."}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 p-5 pt-2">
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
    </form>
    {/* #67 RF-82: fuera del formulario, así un botón del bloque no envía las preferencias */}
    <EquivalenciasGuardadas />
    </div>
  );
}
