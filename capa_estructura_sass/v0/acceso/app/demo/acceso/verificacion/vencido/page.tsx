import type { Metadata } from "next";

import { DemoVerificacion } from "../../_demos";

export const metadata: Metadata = { title: "Enlace vencido" };

export default function Page() {
  return <DemoVerificacion estado="vencido" />;
}
