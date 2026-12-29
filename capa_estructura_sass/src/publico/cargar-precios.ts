import type { api, Plan } from "@capabase/core/client";

/** Lo que lee la página de precios del SDK: solo rutas públicas. */
export type SdkPrecios = Pick<typeof api, "pack" | "plans" | "trialDays">;

export interface DatosPrecios {
  productName: string;
  correoSoporte: string | undefined;
  planes: Plan[];
  diasPrueba: number;
  /** La unidad del cupo en plural, la del pack (RF-56); sin ella en el pack, `undefined` y la tarjeta dice «trabajos». */
  jobNounPlural?: string;
}

/**
 * Lee el pack, los planes y los días de prueba. Un error del pack o de los planes sale tal cual (el mensaje del núcleo);
 * si fallan los días de prueba, quedan en 0 y la línea de prueba no se muestra (Respuesta RF-42 · P2).
 */
export async function cargarPrecios(sdk: SdkPrecios): Promise<DatosPrecios> {
  const [pack, planes, diasPrueba] = await Promise.all([sdk.pack(), sdk.plans(), sdk.trialDays().catch(() => 0)]);
  return {
    productName: pack.branding.productName,
    correoSoporte: pack.branding.correoSoporte,
    planes,
    diasPrueba,
    jobNounPlural: pack.branding.jobNoun?.plural?.trim() || undefined,
  };
}

/** Destino de «Contactar»: un correo al soporte del nicho si lo tiene; si no, crear cuenta (Respuesta RF-42 · P1). */
export function destinoContacto(correoSoporte: string | undefined): string {
  const correo = typeof correoSoporte === "string" ? correoSoporte.trim() : "";
  return correo ? `mailto:${correo}` : "/crear-cuenta";
}
