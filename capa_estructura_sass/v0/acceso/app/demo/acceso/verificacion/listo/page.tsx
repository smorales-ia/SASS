import type { Metadata } from "next";

import { DemoVerificacion } from "../../_demos";

export const metadata: Metadata = { title: "Correo verificado" };

export default function Page() {
  return <DemoVerificacion estado="listo" />;
}
