import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function DemoAccesoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="border-b border-border bg-muted px-4 py-2 text-sm sm:px-8">
        <Link
          href="/demo"
          className="inline-flex items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Demostración · Volver al índice
        </Link>
      </div>
      {children}
    </>
  );
}
