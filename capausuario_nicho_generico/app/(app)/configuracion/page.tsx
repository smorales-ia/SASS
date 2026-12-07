import { redirect } from "next/navigation";

/** `/configuracion` lleva a Perfil: cada sección tiene su ruta dentro del marco de Configuración (RF-38). */
export default function ConfiguracionPage(): never {
  redirect("/configuracion/perfil");
}
