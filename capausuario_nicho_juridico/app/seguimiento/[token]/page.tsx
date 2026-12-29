import type { Metadata } from "next";
import { SeguimientoPublico } from "@/components/app/seguimiento-publico";

/** #66 RF-73: página pública de un enlace de seguimiento; sin sesión y fuera de los buscadores */
export const metadata: Metadata = {
  title: "Seguimiento de la operación",
  robots: { index: false, follow: false },
};

export default async function SeguimientoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SeguimientoPublico token={token} />;
}
