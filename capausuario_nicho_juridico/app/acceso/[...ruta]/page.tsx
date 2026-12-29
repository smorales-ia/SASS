import Acceso from "@capabase/estructura/rutas/acceso";
import { pack } from "@/lib/pack";

export default function AccesoPage({
  params,
  searchParams,
}: {
  params: Promise<{ ruta: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { productName, lineasAcceso, correoSoporte } = pack.branding;
  return (
    <Acceso
      productName={productName}
      lineasAcceso={lineasAcceso}
      correoSoporte={correoSoporte}
      hrefInicio="/inicio"
      hrefTerminos="/terminos"
      hrefPrivacidad="/privacidad"
      params={params}
      searchParams={searchParams}
    />
  );
}
