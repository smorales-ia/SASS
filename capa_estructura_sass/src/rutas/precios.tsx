import { PaginaPreciosConectada } from "../publico/precios-conectada";

/** Punto de montaje de `/precios` (RF-35): la página pública de planes (RF-42). No recibe valores del nicho. */
export default function Precios() {
  return <PaginaPreciosConectada />;
}
