import { DemoEquipo, type CasoEquipo } from "../_demo/demos";
import { rolDesde, type SearchParams } from "../_demo/utilidades";

const CASOS: CasoEquipo[] = ["normal", "limite", "invitaciones", "cargando", "error"];

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rol = rolDesde(sp.rol);
  const caso = CASOS.find((c) => c === sp.caso) ?? "normal";
  return <DemoEquipo key={`${rol}-${caso}`} rol={rol} caso={caso} />;
}
