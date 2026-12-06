"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { cuentaPrueba, productNameDemo } from "@/lib/mock"
import { AvisoVueltaPago, PlanActual } from "@/components/estructura/plan"
import { esperar } from "@/app/demo/_comun/marco-demo"

export function DemoVuelta({ pago }: { pago: string | null }) {
  const router = useRouter()
  return (
    <div className="flex flex-col gap-6">
      <AvisoVueltaPago pago={pago} onCerrar={() => router.replace("/demo/plan/vuelta")} />
      {!pago && (
        <p className="text-sm text-muted-foreground">
          Cerraste el aviso. Usa los enlaces de arriba para volver a verlo.
        </p>
      )}
      <PlanActual
        productName={productNameDemo}
        cuenta={cuentaPrueba}
        onReanudar={async () => {
          await esperar()
        }}
        onActualizarPago={async () => {
          await esperar()
          toast("En la app real, aquí irías a la página del procesador de pagos.")
        }}
      />
    </div>
  )
}
