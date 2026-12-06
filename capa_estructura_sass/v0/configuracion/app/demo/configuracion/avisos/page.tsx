import { DemoAvisos, type CasoLista } from "../_demo/demos";
import { rolDesde, type SearchParams } from "../_demo/utilidades";

const CASOS: CasoLista[] = ["normal", "cargando", "error", "vacio"];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rol = rolDesde(sp.rol);
  const caso = CASOS.find((c) => c === sp.caso) ?? "normal";
  return <DemoAvisos key={`${rol}-${caso}`} rol={rol} caso={caso} />;
}
