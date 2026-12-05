import type { Metadata } from "next";

import { DemoRestablecer } from "../../_demos";

export const metadata: Metadata = { title: "Enlace vencido" };

export default function Page() {
  return <DemoRestablecer estado="vencido" />;
}
