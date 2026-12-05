import type { Metadata } from "next";

import { DemoVerificacion } from "../../_demos";

export const metadata: Metadata = { title: "Verificando correo" };

export default function Page() {
  return <DemoVerificacion estado="verificando" />;
}
