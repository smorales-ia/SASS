import Acceso from "@capabase/estructura/rutas/acceso";

export default function AccesoPage({ params }: { params: Promise<{ ruta: string[] }> }) {
  return <Acceso hrefInicio="/dashboard" params={params} />;
}
