import type { Metadata } from "next";

import { DemoRestablecer } from "../_demos";

export const metadata: Metadata = { title: "Restablecer contraseña" };

export default function Page() {
  return <DemoRestablecer />;
}
