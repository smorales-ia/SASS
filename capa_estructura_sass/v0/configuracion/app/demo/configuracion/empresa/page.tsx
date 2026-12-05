import { DemoEmpresa } from "../_demo/demos";
import { rolDesde, type SearchParams } from "../_demo/utilidades";

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rol = rolDesde(sp.rol);
  return <DemoEmpresa key={`${rol}-${sp.caso}`} rol={rol} vacia={sp.caso === "vacia"} />;
}
