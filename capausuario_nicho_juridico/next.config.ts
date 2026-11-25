import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El núcleo se consume como código fuente TypeScript del monorepo
  transpilePackages: ["@capabase/core"],
  // Librerías de documentos que deben correr como módulos de Node (fuentes, workers)
  serverExternalPackages: ["pdfkit", "unpdf", "exceljs", "mammoth", "docx", "docxtemplater", "pizzip"],
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
};

export default nextConfig;
