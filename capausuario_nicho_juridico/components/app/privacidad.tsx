"use client";

import { useState } from "react";
import { api } from "@capabase/core/client";
import { BitacoraPrivacidad } from "@capabase/estructura/marco";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";
import { AYUDAS_RETENCION, ETIQUETA_MODO, ETIQUETA_PLAZO, MODOS_RETENCION, PLAZOS_RETENCION, ajustesDeOpcion, opcionDeAjustes, type ModoRetencion } from "@/lib/retencion";

/**
 * Privacidad del estudio (movida desde las preferencias): sus compromisos, la retención de las operaciones (#66 RF-75:
 * borrar o anonimizar después del plazo, o conservar indefinidamente) con su guardado y, solo para un admin, la bitácora.
 */
export function Privacidad() {
  const { session, pack, isAdmin, refresh } = useSession();
  const inicial = opcionDeAjustes(session.org.settings);
  const [modo, setModo] = useState<ModoRetencion>(inicial.modo);
  const [plazo, setPlazo] = useState(String(inicial.plazo));
  const [saving, setSaving] = useState(false);
  // un plazo guardado que no está en la lista (de antes) se sigue mostrando
  const plazos = PLAZOS_RETENCION.some((p) => p.value === inicial.plazo) ? PLAZOS_RETENCION : [...PLAZOS_RETENCION, { value: inicial.plazo, label: `${inicial.plazo} días` }];
  const cambiado = modo !== inicial.modo || (modo !== "indefinida" && Number(plazo) !== inicial.plazo);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings(ajustesDeOpcion({ modo, plazo: Number(plazo) }));
      await refresh();
      toast.success("Retención guardada.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={save} className="flex flex-col gap-5">
        <Card className="border-0 bg-ink py-0 text-ink-foreground ring-0">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="size-5 text-gold" aria-hidden />
              <h3 className="font-semibold">Privacidad en primer lugar</h3>
            </div>
            <ul className="space-y-2 text-sm leading-6 text-ink-foreground/80">
              <li>Tus documentos y los datos de tus clientes son tuyos: ningún otro estudio los ve. Si nuestro soporte necesita entrar, lo hace en solo lectura y te avisamos.</li>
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
          <CardContent className="flex flex-col gap-4 p-5 pt-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pref-ret-modo">{ETIQUETA_MODO}</Label>
              <Select value={modo} onValueChange={(v) => setModo(v as ModoRetencion)} disabled={!isAdmin}>
                <SelectTrigger id="pref-ret-modo" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {MODOS_RETENCION.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {modo !== "indefinida" ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="pref-ret-plazo">{ETIQUETA_PLAZO}</Label>
                <Select value={plazo} onValueChange={setPlazo} disabled={!isAdmin}>
                  <SelectTrigger id="pref-ret-plazo" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {plazos.map((p) => (
                      <SelectItem key={p.value} value={String(p.value)}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <p className="text-xs leading-5 text-muted-foreground">{AYUDAS_RETENCION[modo]}</p>
          </CardContent>
        </Card>
        {isAdmin ? (
          <div className="flex justify-end">
            <Button type="submit" variant="brand" disabled={saving || !cambiado}>
              {saving ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        ) : null}
      </form>
      {isAdmin ? <BitacoraPrivacidad /> : null}
    </div>
  );
}
