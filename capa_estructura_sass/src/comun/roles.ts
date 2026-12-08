import type { Role } from "@capabase/core/client";

export const etiquetaRol: Record<Role, string> = {
  admin: "Administrador",
  editor: "Editor",
  lector: "Lector",
};

export const descripcionRol: Record<Role, string> = {
  admin: "Administra la empresa, el equipo y el plan.",
  editor: "Crea y revisa trabajos.",
  lector: "Ve y descarga.",
};
