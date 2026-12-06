import { SeccionPrivacidad } from "@/components/estructura/configuracion";
import { DemoMarcoVacio } from "../_demo/demos";
import { rolDesde, type SearchParams } from "../_demo/utilidades";

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const rol = rolDesde((await searchParams).rol);
  return (
    <DemoMarcoVacio seccion="privacidad" rol={rol}>
      <SeccionPrivacidad>
        <div className="rounded-lg border border-dashed bg-card px-4 py-10 text-center text-sm leading-relaxed text-muted-foreground">
          Aquí va la sección Privacidad existente, que se pasa como children.
        </div>
      </SeccionPrivacidad>
    </DemoMarcoVacio>
  );
}
