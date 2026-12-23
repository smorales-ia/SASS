import type { NextConfig } from "next";
import { origenSentry, securityHeaders } from "@capabase/core";

const nextConfig: NextConfig = {
  // El núcleo y la capa estructural se consumen como código fuente TypeScript del monorepo
  transpilePackages: ["@capabase/core", "@capabase/estructura"],
  // Librerías de documentos y el driver de Postgres: deben correr como módulos de Node (fuentes, workers, nativos)
  serverExternalPackages: ["pdfkit", "unpdf", "exceljs", "mammoth", "docx", "docxtemplater", "pizzip", "pg"],
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
  // Registro de errores del navegador (RF-48): se fija al construir desde las variables del servidor; vacías sin ellas
  env: {
    NEXT_PUBLIC_SENTRY_DSN: process.env.SENTRY_DSN ?? "",
    NEXT_PUBLIC_SENTRY_AMBIENTE: process.env.RAILWAY_ENVIRONMENT_NAME ?? "",
    NEXT_PUBLIC_SENTRY_VERSION: process.env.RAILWAY_GIT_COMMIT_SHA ?? "",
  },
  // Cabeceras de seguridad en toda ruta: páginas, consola y API (RF-46); HSTS solo en producción. Con `SENTRY_DSN`, la
  // CSP abre solo el origen de ingesta de Sentry, sin la clave (RF-48)
  async headers() {
    const sentry = origenSentry(process.env.SENTRY_DSN);
    return [
      {
        source: "/:path*",
        headers: securityHeaders({ production: process.env.NODE_ENV === "production", ...(sentry ? { conexiones: [sentry] } : {}) }),
      },
    ];
  },
};

export default nextConfig;
