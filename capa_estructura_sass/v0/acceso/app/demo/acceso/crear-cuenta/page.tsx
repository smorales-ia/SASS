import type { Metadata } from "next";

import { DemoCrearCuenta } from "../_demos";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Page() {
  return <DemoCrearCuenta />;
}
