import type { PackLegal } from "@capabase/core/client";

import { type DocumentoCondiciones, PaginaCondiciones } from "../publico/pagina-condiciones";

export interface CondicionesProps {
  /** `terminos` para `/terminos`, `privacidad` para `/privacidad` */
  documento: DocumentoCondiciones;
  productName: string;
  /** Los textos del pack del nicho, con su versión y fecha (RF-55) */
  textos: PackLegal;
}

/** Punto de montaje de `/terminos` y `/privacidad` (RF-35, RF-55): el nicho pasa los textos de su pack. */
export default function Condiciones({ documento, productName, textos }: CondicionesProps) {
  return <PaginaCondiciones documento={documento} productName={productName} textos={textos} />;
}
