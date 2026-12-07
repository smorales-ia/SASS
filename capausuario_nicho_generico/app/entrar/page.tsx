import Entrar from "@capabase/estructura/rutas/entrar";

export default function EntrarPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <Entrar hrefInicio="/dashboard" searchParams={searchParams} />;
}
