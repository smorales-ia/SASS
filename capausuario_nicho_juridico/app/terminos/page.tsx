import { notFound } from "next/navigation";
import Condiciones from "@capabase/estructura/rutas/condiciones";
import { pack } from "@/lib/pack";

/** Términos de servicio del nicho (RF-55), con su versión y fecha; página pública */
export default function TerminosPage() {
  if (!pack.legal) notFound();
  return <Condiciones documento="terminos" productName={pack.branding.productName} textos={pack.legal} />;
}
