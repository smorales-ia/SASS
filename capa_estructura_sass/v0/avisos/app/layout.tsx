import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";

import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Demostraciones", template: "%s" },
  description: "Pantallas comunes de cuenta, equipo, avisos y facturación, con datos de ejemplo.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f8f7f4",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CL" className="bg-background">
      <body>
        {children}
        <Toaster position="bottom-right" />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
