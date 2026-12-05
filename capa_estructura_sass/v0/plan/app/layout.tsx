import { Analytics } from "@vercel/analytics/next"
import type { Metadata, Viewport } from "next"
import { Toaster } from "sonner"
import "./globals.css"

export const metadata: Metadata = {
  title: "Pantallas de estructura",
  description: "Demos de las pantallas comunes de configuración: plan, cobros y facturación.",
}

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f8f7f4",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-CL" className="bg-background">
      <body className="font-sans antialiased">
        {children}
        <Toaster position="bottom-center" closeButton />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
