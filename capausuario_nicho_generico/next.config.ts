import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El núcleo y la capa estructural se consumen como código fuente TypeScript del monorepo
  transpilePackages: ["@capabase/core", "@capabase/estructura"],
  // Librerías de documentos y el driver de Postgres: deben correr como módulos de Node (fuentes, workers, nativos)
  serverExternalPackages: ["pdfkit", "unpdf", "exceljs", "mammoth", "docx", "docxtemplater", "pizzip", "pg"],
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
};

export default nextConfig;
