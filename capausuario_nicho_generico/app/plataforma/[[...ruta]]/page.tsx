import Plataforma from "@capabase/estructura/rutas/plataforma";

export default function PlataformaPage({ params }: { params: Promise<{ ruta?: string[] }> }) {
  return <Plataforma hrefInicio="/dashboard" params={params} />;
}
