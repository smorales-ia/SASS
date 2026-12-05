import type { SeccionConfiguracion } from "@/components/estructura/configuracion";

export const RETARDO_MS = 600;

export function esperar(ms = RETARDO_MS) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export type RolDemo = "admin" | "lector";

export function rolDesde(valor: string | string[] | undefined): RolDemo {
  return valor === "lector" ? "lector" : "admin";
}

export function hrefsDemo(rol: RolDemo): Record<SeccionConfiguracion, string> {
  const sufijo = rol === "lector" ? "?rol=lector" : "";
  const secciones: SeccionConfiguracion[] = ["perfil", "empresa", "equipo", "seguridad", "avisos", "plan", "privacidad"];
  return Object.fromEntries(
    secciones.map((s) => [s, `/demo/configuracion/${s}${sufijo}`]),
  ) as Record<SeccionConfiguracion, string>;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
