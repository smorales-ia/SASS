"use client";

import { useRef, useState } from "react";
import { api, type PackInfo } from "@capabase/core/client";
import Matrices from "@capabase/estructura/rutas/matrices";
import { Copy, Download, FileStack, Loader2, RotateCcw, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/app/states";
import { useTrail } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { errorMessage } from "@/lib/format";
import { useResource } from "@/lib/use-resource";

const CLAUSES = ["antecedentes", "objeto", "compraventa", "precio", "subsidio", "mutuo", "condiciones", "hipoteca", "seguros", "fiador", "mandatario", "alzamiento", "sernac", "gastos", "domicilio"];

const DERIVED: Array<{ tag: string; text: string }> = [
  { tag: "{hoy}", text: "Fecha del día de generación, en forma larga (también {hoy_palabras})." },
  { tag: "{comprador.don}", text: "“don” o “doña” según el tratamiento del comprador (igual para {fiador.don})." },
  { tag: "{comprador.domiciliado}", text: "“domiciliado” o “domiciliada”." },
  { tag: "{comprador.elComprador}", text: "“el comprador” o “la compradora”." },
  { tag: "{comprador.estadoCivilTexto}", text: "Estado civil con su régimen, en la forma de la escritura (por ejemplo, “casada y separada totalmente de bienes”)." },
  { tag: "{comprador.cedulaTexto}", text: "“cédula nacional de identidad” o “cédula de identidad para extranjeros”, según el tipo de cédula elegido (igual para {comprador.conyugeCedulaTexto}, {fiador.cedulaTexto} y {mandatario.cedulaTexto})." },
  { tag: "{mandatario.don}", text: "“don” o “doña” según el tratamiento del mandatario. Sin tratamiento queda en blanco." },
  { tag: "{mandatario.elMandatario}", text: "“el mandatario” o “la mandataria”. Sin tratamiento queda en blanco." },
  { tag: "{mandatario.estadoCivilTexto}", text: "Estado civil del mandatario en masculino o femenino, sin régimen (por ejemplo, “casada”). Sin tratamiento queda en blanco." },
  { tag: "{mutuaria.representanteDon}", text: "“don” o “doña” según el tratamiento del representante de la mutuaria. Sin tratamiento queda en blanco." },
  { tag: "{mutuaria.representanteEstadoCivilTexto}", text: "Estado civil del representante de la mutuaria en masculino o femenino, sin régimen. Sin tratamiento queda en blanco." },
];

const CONDITIONALS: Array<{ tag: string; text: string }> = [
  { tag: "{#fiador.tiene}…{/fiador.tiene}", text: "Solo si hay fiador solidario. Sin fiador no queda ninguna mención." },
  { tag: "{#tieneAlzamiento}…{/tieneAlzamiento}", text: "Solo si hay banco alzante." },
  { tag: "{#tieneMandatario}…{/tieneMandatario}", text: "Solo si comparece un mandatario." },
  { tag: "{#inmueble.esDepartamento}…{/inmueble.esDepartamento}", text: "Solo para departamentos (también {#inmueble.esCasa})." },
  { tag: "{#comprador.compareceConyuge}…{/comprador.compareceConyuge}", text: "Cuando el comprador está casado en sociedad conyugal y se indicó el cónyuge." },
  { tag: "{^fiador.tiene}…{/fiador.tiene}", text: "El signo ^ invierte la condición: el texto sale solo si NO se cumple." },
];

export default function PlantillasPage() {
  useTrail([{ label: "Plantillas" }]);
  const { pack, isAdmin } = useSession();
  const templates = useResource(() => api.listTemplates());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Estudio"
        title="Plantillas"
        description="La escritura sale siempre de una plantilla fija: el mismo texto, solo cambian los datos que apruebas. Puedes usar tu propia matriz en Word."
      />
      <Alert className="border-border bg-card">
        <ShieldCheck className="text-link" aria-hidden />
        <AlertTitle>El sistema nunca redacta la escritura</AlertTitle>
        <AlertDescription>Con los mismos datos aprobados, la escritura generada es idéntica cada vez.</AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label="Plantillas disponibles" className="space-y-4">
          {templates.error ? (
            <ErrorState title="No pudimos cargar las plantillas" error={templates.error} onRetry={() => void templates.reload()} />
          ) : templates.loading && !templates.data ? (
            <LoadingState label="Cargando las plantillas…" />
          ) : !templates.data?.length ? (
            <EmptyState icon={FileStack} title="No hay plantillas fijas" />
          ) : (
            templates.data.map((t) => (
              <TemplateCard
                key={t.id}
                t={t}
                description={pack.templates.find((p) => p.id === t.id)?.description}
                pack={pack}
                isAdmin={isAdmin}
                onChanged={() => void templates.reload()}
              />
            ))
          )}
          {!isAdmin ? <p className="text-xs text-muted-foreground">Solo la persona administradora del estudio puede cambiar las plantillas.</p> : null}
        </section>
        <TagReference />
      </div>
    </div>
  );
}

/** El mantenedor de una matriz (RF-58) como lo pide el panel: id, rótulo con que se elige y campo del nombre */
function catalogoMatriz(pack: PackInfo, templateId: string, catalogId: string | undefined) {
  if (!catalogId) return undefined;
  const label = pack.templates.find((p) => p.id === templateId)?.requires?.find((r) => r.catalog === catalogId)?.label;
  const def = pack.catalogs.find((c) => c.id === catalogId);
  return { id: catalogId, label: label ?? def?.singular ?? catalogId, campoTitulo: def?.titleField ?? "nombre" };
}

function TemplateCard({
  t,
  description,
  pack,
  isAdmin,
  onChanged,
}: {
  t: { id: string; name: string; hidden: boolean; editable: boolean; custom: boolean };
  description?: string;
  pack: PackInfo;
  isAdmin: boolean;
  onChanged: () => void;
}) {
  // Con `matrixBy` la plantilla se genera desde matrices por mutuaria y proyecto (RF-58): el panel reemplaza a la
  // subida de la plantilla propia; la propia anterior sigue descargable para volver a subirla como matriz
  const matrixBy = pack.templates.find((p) => p.id === t.id)?.matrixBy;
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    try {
      await api.uploadTemplateDocx(t.id, file);
      toast.success(`Tu plantilla para “${t.name}” quedó activa. Las próximas generaciones la usarán.`);
      onChanged();
    } catch (e) {
      setError(errorMessage(e, "No pudimos usar ese archivo."));
    } finally {
      setUploading(false);
    }
  }

  async function reset() {
    try {
      await api.resetTemplateDocx(t.id);
      toast.success("Se restauró la plantilla base.");
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold text-primary">
          {t.name}
          {/* Con `matrixBy` ni la propia ni la base generan (RF-58 · S6): la insignia no se muestra */}
          {!matrixBy && t.custom ? (
            <span className="rounded-md bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-ink">Tu plantilla</span>
          ) : null}
          {!matrixBy && !t.custom ? (
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-primary">Plantilla base</span>
          ) : null}
          {t.hidden ? <span className="rounded-md border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">Se genera junto con la escritura</span> : null}
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="space-y-3">
        {matrixBy ? (
          <Matrices
            templateId={t.id}
            catalogo={catalogoMatriz(pack, t.id, matrixBy.catalog)!}
            catalogoOpcional={catalogoMatriz(pack, t.id, matrixBy.optionalCatalog)}
            isAdmin={isAdmin}
          />
        ) : null}
        {!t.editable && !matrixBy ? (
          <p className="text-sm text-muted-foreground">
            Su estructura es fija y la arma el sistema. Puedes reemplazarla subiendo un Word con etiquetas.
          </p>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>No se aceptó la plantilla</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2 border-t py-3">
        {t.editable ? (
          <Button asChild variant="outline" size="sm">
            <a href={api.templateDocxUrl(t.id)} download>
              <Download aria-hidden /> Descargar Word {t.custom ? "actual" : "base"}
            </a>
          </Button>
        ) : null}
        {isAdmin && !matrixBy ? (
          <>
            <Button size="sm" variant="brand" onClick={() => inputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
              {uploading ? "Validando la plantilla…" : "Subir mi matriz (.docx)"}
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".docx"
              className="sr-only"
              tabIndex={-1}
              aria-label={`Archivo Word para ${t.name}`}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
            {t.custom ? (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="ghost">
                    <RotateCcw aria-hidden /> Restaurar la base
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>¿Volver a la plantilla base?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Se deja de usar tu matriz para “{t.name}”. Las escrituras ya generadas no cambian. Si quieres conservar tu archivo, descárgalo antes.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void reset()}>Restaurar la base</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : null}
          </>
        ) : null}
      </CardFooter>
    </Card>
  );
}

function TagCode({ tag }: { tag: string }) {
  return (
    <button
      type="button"
      className="group inline-flex max-w-full items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-left font-mono text-xs break-all outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(tag);
          toast.success(`Copiado ${tag}`);
        } catch {
          toast.error("No pudimos copiar la etiqueta.");
        }
      }}
      aria-label={`Copiar la etiqueta ${tag}`}
    >
      {tag}
      <Copy className="size-3 shrink-0 opacity-0 group-hover:opacity-60" aria-hidden />
    </button>
  );
}

function TagReference() {
  const { pack } = useSession();
  const groups = new Map<string, typeof pack.fields>();
  for (const f of pack.fields) {
    const g = f.group ?? "Otros";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(f);
  }
  const amounts = pack.fields.filter((f) => f.type === "money" || f.type === "number" || f.type === "percent");

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle className="text-base font-bold text-primary">Referencia de etiquetas</CardTitle>
        <CardDescription>
          Escribe las etiquetas entre llaves en tu Word, tal cual aparecen aquí. Un dato ausente sale como “______” para completarlo a mano; nunca se inventa. Haz clic en una etiqueta para copiarla.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" defaultValue={["Comprador"]}>
          {[...groups.entries()].map(([g, list]) => (
            <AccordionItem key={g} value={g}>
              <AccordionTrigger>{g}</AccordionTrigger>
              <AccordionContent>
                <dl className="space-y-1.5">
                  {list.map((f) => (
                    <div key={f.key} className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start gap-2 text-sm">
                      <dt>
                        <TagCode tag={`{${f.key}}`} />
                      </dt>
                      <dd className="text-muted-foreground">{f.label}</dd>
                    </div>
                  ))}
                </dl>
              </AccordionContent>
            </AccordionItem>
          ))}
          <AccordionItem value="derivadas">
            <AccordionTrigger>Montos, superficies, fechas y RUT</AccordionTrigger>
            <AccordionContent className="space-y-2 text-sm">
              <p>
                <TagCode tag="{clave_palabras}" /> escribe en palabras los montos, las superficies y las fechas, según la convención notarial. Por ejemplo <TagCode tag="{credito.monto_palabras}" />.
              </p>
              <p>
                En un RUT escribe el número, “guion” y el dígito verificador: <TagCode tag="{comprador.rut_palabras}" /> da “once millones ciento once mil ciento once guion uno”. Si el RUT falta o no es válido, queda en blanco.
              </p>
              <p>
                <TagCode tag="{clave_raw}" /> entrega el valor sin formato (con punto decimal), para montos, números y fechas.
              </p>
              <p className="text-xs text-muted-foreground">Disponible para: {amounts.map((f) => f.label.toLowerCase()).join(", ")}, y las fechas.</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="gramatica">
            <AccordionTrigger>Fecha y gramática legal</AccordionTrigger>
            <AccordionContent>
              <dl className="space-y-2 text-sm">
                {DERIVED.map((d) => (
                  <div key={d.tag} className="space-y-0.5">
                    <dt>
                      <TagCode tag={d.tag} />
                    </dt>
                    <dd className="text-muted-foreground">{d.text}</dd>
                  </div>
                ))}
              </dl>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="clausulas">
            <AccordionTrigger>Numeración de cláusulas</AccordionTrigger>
            <AccordionContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">
                <TagCode tag="{n.clausula}" /> escribe el ordinal de la cláusula (PRIMERA, SEGUNDA…). Si una cláusula no aplica, las demás se renumeran sin dejar huecos.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CLAUSES.map((c) => (
                  <TagCode key={c} tag={`{n.${c}}`} />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="condicionales">
            <AccordionTrigger>Partes condicionales</AccordionTrigger>
            <AccordionContent>
              <dl className="space-y-2 text-sm">
                {CONDITIONALS.map((d) => (
                  <div key={d.tag} className="space-y-0.5">
                    <dt>
                      <TagCode tag={d.tag} />
                    </dt>
                    <dd className="text-muted-foreground">{d.text}</dd>
                  </div>
                ))}
              </dl>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
