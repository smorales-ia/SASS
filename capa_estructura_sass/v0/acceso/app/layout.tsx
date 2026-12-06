import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";

import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pantallas de acceso",
  description: "Pantallas comunes de acceso: entrar, crear cuenta, verificar correo, restablecer contraseña e invitaciones.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f8f7f4",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CL" className="bg-background">
      <body className="font-sans text-foreground antialiased">
        {children}
        <Toaster />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
