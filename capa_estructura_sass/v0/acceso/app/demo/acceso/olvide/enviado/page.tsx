import type { Metadata } from "next";

import { DemoOlvide } from "../../_demos";

export const metadata: Metadata = { title: "Enlace enviado" };

export default function Page() {
  return <DemoOlvide enviado />;
}
