import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Escritura en un clic", template: "%s · Escritura en un clic" },
  description: "Escrituras de compraventa con mutuo hipotecario y subsidio habitacional: los datos se leen, tú los revisas y apruebas, y la escritura sale con tu plantilla fija.",
  applicationName: "Escritura en un clic",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff3ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0b2447" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-svh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
