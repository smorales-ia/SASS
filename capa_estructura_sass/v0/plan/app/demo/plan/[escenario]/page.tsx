import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { escenariosPlan, type EscenarioPlanId } from "@/lib/mock"
import { MarcoDemo } from "@/app/demo/_comun/marco-demo"
import { DemoPlan } from "@/app/demo/plan/_demo/demo-plan"

type Props = { params: Promise<{ escenario: string }> }

function esEscenario(valor: string): valor is EscenarioPlanId {
  return Object.hasOwn(escenariosPlan, valor)
}

export function generateStaticParams() {
  return Object.keys(escenariosPlan).map((escenario) => ({ escenario }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { escenario } = await params
  return { title: esEscenario(escenario) ? `Plan · ${escenariosPlan[escenario].titulo}` : "Plan" }
}

export default async function Page({ params }: Props) {
  const { escenario } = await params
  if (!esEscenario(escenario)) notFound()
  const datos = escenariosPlan[escenario]
  return (
    <MarcoDemo titulo={datos.titulo} descripcion={datos.descripcion}>
      <DemoPlan key={escenario} escenario={escenario} />
    </MarcoDemo>
  )
}
