import { Suspense } from "react";

import { PaginaPlan, PlanCargando } from "../contenedores/configuracion-plan";

/**
 * Punto de montaje de `/configuracion/plan`: la pantalla de Plan del paquete (RF-39). `PaginaPlan` lee `?pago=` con
 * `useSearchParams`, por eso va dentro de `Suspense` (así `next build` no falla al prerenderizar la página).
 */
export default function ConfiguracionPlan() {
  return (
    <Suspense fallback={<PlanCargando />}>
      <PaginaPlan />
    </Suspense>
  );
}
