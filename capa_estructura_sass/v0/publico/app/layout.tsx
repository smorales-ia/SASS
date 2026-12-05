import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pantallas de estructura",
  description: "Pantallas comunes de cuenta, equipo, facturación y páginas públicas.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f8f7f4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CL" className="bg-background">
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
