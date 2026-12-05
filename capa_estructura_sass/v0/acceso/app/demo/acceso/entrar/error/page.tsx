import type { Metadata } from "next";

import { DemoEntrar } from "../../_demos";

export const metadata: Metadata = { title: "Entrar con error" };

export default function Page() {
  return <DemoEntrar conError />;
}
