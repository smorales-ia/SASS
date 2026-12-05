import type { Rol } from "./tipos-estructura"

export const etiquetasRol: Record<Rol, string> = {
  admin: "Administrador",
  editor: "Editor",
  lector: "Lector",
}

export const descripcionesRol: Record<Rol, string> = {
  admin: "gestiona miembros, plan y facturación",
  editor: "crea y revisa contenido",
  lector: "solo puede ver los resultados",
}

export const ordenRoles: Rol[] = ["admin", "editor", "lector"]
