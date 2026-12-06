import type { Rol } from "@/lib/tipos-estructura";

export const etiquetaRol: Record<Rol, string> = {
  admin: "Administrador",
  editor: "Editor",
  lector: "Lector",
};

export const descripcionRol: Record<Rol, string> = {
  admin: "Administra la empresa, el equipo y el plan.",
  editor: "Crea y revisa trabajos.",
  lector: "Ve y descarga.",
};
