import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { pack } from "@/lib/pack";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: pack.branding.productName,
    template: `%s · ${pack.branding.productName}`,
  },
  description: `${pack.branding.tagline}. Sube tus archivos, elige una plantilla y recibe un borrador listo para revisar.`,
  applicationName: pack.branding.productName,
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#0f4c81",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="bg-background">
      <body className="min-h-svh font-sans antialiased">
        <TooltipProvider delayDuration={300}>
          {children}
          <Toaster position="top-center" />
        </TooltipProvider>
      </body>
    </html>
  );
}
