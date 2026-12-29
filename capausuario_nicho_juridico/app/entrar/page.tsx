import Entrar from "@capabase/estructura/rutas/entrar";
import { pack } from "@/lib/pack";

export default function EntrarPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { productName, lineasAcceso, correoSoporte } = pack.branding;
  return (
    <Entrar
      productName={productName}
      lineasAcceso={lineasAcceso}
      correoSoporte={correoSoporte}
      hrefInicio="/inicio"
      hrefTerminos="/terminos"
      hrefPrivacidad="/privacidad"
      searchParams={searchParams}
    />
  );
}
