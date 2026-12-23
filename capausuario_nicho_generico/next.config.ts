import type { NextConfig } from "next";
import { securityHeaders } from "@capabase/core";

const nextConfig: NextConfig = {
  // El núcleo y la capa estructural se consumen como código fuente TypeScript del monorepo
  transpilePackages: ["@capabase/core", "@capabase/estructura"],
  // Librerías de documentos y el driver de Postgres: deben correr como módulos de Node (fuentes, workers, nativos)
  serverExternalPackages: ["pdfkit", "unpdf", "exceljs", "mammoth", "docx", "docxtemplater", "pizzip", "pg"],
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
  // Cabeceras de seguridad en toda ruta: páginas, consola y API (RF-46); HSTS solo en producción
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders({ production: process.env.NODE_ENV === "production" }) }];
  },
};

export default nextConfig;
