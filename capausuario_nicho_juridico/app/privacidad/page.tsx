import { notFound } from "next/navigation";
import Condiciones from "@capabase/estructura/rutas/condiciones";
import { pack } from "@/lib/pack";

/** Política de privacidad del nicho (RF-55), con su versión y fecha; página pública */
export default function PrivacidadPage() {
  if (!pack.legal) notFound();
  return <Condiciones documento="privacidad" productName={pack.branding.productName} textos={pack.legal} />;
}
