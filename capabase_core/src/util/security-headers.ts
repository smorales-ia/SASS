/**
 * Cabeceras de seguridad de las páginas y la API de cada nicho (RF-46), armadas en un solo lugar del núcleo para que
 * ningún nicho las copie (ADR-002). Función pura: sin Node ni Next, la usa `next.config.ts` con `headers()`.
 */
export interface SecurityHeader {
  key: string;
  value: string;
}

/**
 * CSP sin orígenes ajenos. Lleva `'unsafe-inline'` en scripts y estilos porque Next 15 hidrata con scripts en línea y
 * la app usa `style={…}`; fuera de producción suma `'unsafe-eval'`, que pide el modo de desarrollo de Next. No lleva
 * `form-action` ni `navigate-to`: la página de pago (y el ingreso con Google) se alcanzan por navegación de nivel
 * superior, que así no queda bloqueada. El visor pide el texto con `fetch` al mismo origen (`connect-src 'self'`).
 */
function contentSecurityPolicy(production: boolean, conexiones: readonly string[]): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${production ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    ["connect-src 'self'", ...conexiones].join(" "),
    "base-uri 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}

/**
 * Las cabeceras de RF-46. `Strict-Transport-Security` sale solo en producción y sin `includeSubDomains` ni `preload`:
 * la app vive en un subdominio y no obliga a los demás sitios del dominio (respuesta RF-46 · P1 del issue #64).
 * `conexiones` suma orígenes a `connect-src` (RF-48: el de ingesta de Sentry); sin ellos, o con `[]`, la CSP es la de RF-46.
 */
export function securityHeaders({ production, conexiones = [] }: { production: boolean; conexiones?: readonly string[] }): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(production, conexiones) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
  if (production) headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  return headers;
}
