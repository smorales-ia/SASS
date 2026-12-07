export interface PiePublicoProps {
  productName: string;
}

/** Pie de una página pública: por ahora solo el nombre del producto (Respuesta RF-42 · P3). */
export function PiePublico({ productName }: PiePublicoProps) {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-muted-foreground">{productName}</p>
      </div>
    </footer>
  );
}
