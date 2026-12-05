import { DemoMarcoVacio } from "../_demo/demos";
import { rolDesde, type SearchParams } from "../_demo/utilidades";

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const rol = rolDesde((await searchParams).rol);
  return (
    <DemoMarcoVacio seccion="plan" rol={rol}>
      <div className="rounded-lg border border-dashed bg-card px-4 py-10 text-center text-sm leading-relaxed text-muted-foreground">
        La sección Plan pertenece a otro grupo de pantallas. Este espacio muestra solo cómo queda dentro del marco.
      </div>
    </DemoMarcoVacio>
  );
}
