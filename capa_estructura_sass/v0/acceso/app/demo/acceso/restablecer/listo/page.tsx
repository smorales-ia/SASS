import type { Metadata } from "next";

import { DemoRestablecer } from "../../_demos";

export const metadata: Metadata = { title: "Contraseña cambiada" };

export default function Page() {
  return <DemoRestablecer estado="listo" />;
}
