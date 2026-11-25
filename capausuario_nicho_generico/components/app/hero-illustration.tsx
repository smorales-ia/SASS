/** Ilustración abstracta: varios documentos fuente que se convierten en uno nuevo */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 160" className={className} role="img" aria-label="Varios documentos que se transforman en un documento nuevo">
      <g fill="none" strokeWidth="2">
        {/* documentos fuente */}
        <g transform="translate(18 34) rotate(-8 40 50)">
          <rect width="72" height="92" rx="8" fill="#FFFFFF" fillOpacity="0.08" stroke="#FFFFFF" strokeOpacity="0.5" />
          <path d="M14 22h44M14 34h36M14 46h44M14 58h28" stroke="#FFFFFF" strokeOpacity="0.5" strokeLinecap="round" />
        </g>
        <g transform="translate(48 28)">
          <rect width="72" height="92" rx="8" fill="#FFFFFF" fillOpacity="0.12" stroke="#FFFFFF" strokeOpacity="0.7" />
          <path d="M14 22h44M14 34h44M14 46h30M14 58h44M14 70h22" stroke="#FFFFFF" strokeOpacity="0.7" strokeLinecap="round" />
        </g>
        {/* flujo */}
        <path d="M146 80h52" stroke="#E88C30" strokeLinecap="round" strokeDasharray="2 8" strokeWidth="3" />
        <path d="M192 70l12 10-12 10" stroke="#E88C30" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
        {/* documento resultado */}
        <g transform="translate(226 18)">
          <rect width="100" height="124" rx="10" fill="#FFFFFF" stroke="#FFFFFF" />
          <rect x="16" y="18" width="46" height="8" rx="4" fill="#0B2447" />
          <path d="M16 42h68M16 54h68M16 66h52" stroke="#0B2447" strokeOpacity="0.35" strokeLinecap="round" />
          <rect x="16" y="80" width="68" height="26" rx="4" fill="#E8F0FF" />
          <circle cx="84" cy="18" r="10" fill="#E88C30" />
          <path d="M79 18l4 4 6-7" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
