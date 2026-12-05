import { DemoPerfil } from "../_demo/demos";
import { rolDesde, type SearchParams } from "../_demo/utilidades";

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const rol = rolDesde(sp.rol);
  return <DemoPerfil key={`${rol}-${sp.correo}`} rol={rol} correoVerificado={sp.correo !== "sin-confirmar"} />;
}
