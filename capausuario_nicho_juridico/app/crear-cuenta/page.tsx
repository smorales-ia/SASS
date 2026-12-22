import CrearCuenta from "@capabase/estructura/rutas/crear-cuenta";
import { pack } from "@/lib/pack";

export default function CrearCuentaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { productName, lineasAcceso, correoSoporte } = pack.branding;
  return (
    <CrearCuenta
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
