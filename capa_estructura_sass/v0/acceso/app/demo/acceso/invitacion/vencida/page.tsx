import type { Metadata } from "next";

import { DemoInvitacion } from "../../_demos";

export const metadata: Metadata = { title: "Invitación vencida" };

export default function Page() {
  return <DemoInvitacion estado="vencida" />;
}
