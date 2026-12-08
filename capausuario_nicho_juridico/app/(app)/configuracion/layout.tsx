import { ConfiguracionMarco } from "@capabase/estructura/configuracion";

/** Marco de Configuración del paquete alrededor de toda ruta de `/configuracion`, con la entrada propia del nicho. */
export default function ConfiguracionLayout({ children }: { children: React.ReactNode }) {
  return <ConfiguracionMarco entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}>{children}</ConfiguracionMarco>;
}
