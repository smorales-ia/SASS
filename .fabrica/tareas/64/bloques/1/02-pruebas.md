# Pruebas en rojo · tarea 64 · bloque 1/7 «archivos y cabeceras» (RF-45, RF-46)

## Cn → test

### RF-45
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/archivos-servidos.test.ts` | C1 · el tipo sale del nombre y los bytes | `Cannot find module '/src/util/file-type'` (módulo que la spec crea; import dinámico, solo cae este caso) |
| C2 | idem | C2 · un .txt subido como text/html sale como texto plano | `expected 'text/html' to be 'text/plain; charset=utf-8'` |
| C3 | idem | C3 · el registro guarda el tipo decidido, no el declarado | `expected 'text/html' to be 'text/plain; charset=utf-8'` |
| C4 | idem | C4 · lo ya guardado también se sirve por extensión y contenido | `expected 'text/html' to be 'text/plain; charset=utf-8'` |
| C5 | idem | C5 · un PDF real se ve en línea y se descarga con download=1 | `nosniff: expected null to be 'nosniff'` |
| C6 | idem | C6 · un PDF cuyo contenido no es PDF se descarga | `expected 'application/pdf' to be 'application/octet-stream'` |
| C7 | idem | C7 · lo que no es de los cinco tipos se descarga aunque no pida download | `expected 'inline; filename="contrato.docx"…' to match /^attachment;/` |
| C8 | idem | C8 · las salidas: solo el PDF en línea, todas con nosniff y CSP | `pdf nosniff: expected null to be 'nosniff'` |
| C9 | idem | C9 · exportación y plantilla llevan nosniff y CSP | `org/export nosniff: expected null to be 'nosniff'` |
| C10 | idem | C10 · archivo inexistente responde 404 sin cambiar el mensaje | **pasa hoy** (guarda de no regresión: el 404 y su mensaje ya existen) |
| C11 | `capabase_core/test/historial-cobros.test.ts` | C11 · RF-45 · la factura lleva nosniff y CSP | `expected null to be 'nosniff'` |

### RF-46
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/cabeceras-seguridad.test.ts` | C1 · cabeceras en producción | `TypeError: securityHeaders is not a function` (export que la spec crea) |
| C2 | idem | C2 · sin HSTS fuera de producción | idem |
| C3 | idem | C3 · CSP sin orígenes ajenos | idem |
| C4 | idem | C4 · visor y paso a pago no quedan bloqueados | idem |
| C5 | `capausuario_nicho_juridico/cabeceras.test.ts` | C5 · jurídico en producción: cabeceras en toda ruta | `/ X-Content-Type-Options: expected null to be 'nosniff'` |
| C6 | idem | C6 · jurídico fuera de producción: sin HSTS | idem |
| C7 | `capausuario_nicho_generico/cabeceras.test.ts` | C7 · genérico: mismas cabeceras que el jurídico | idem |

## Comandos y resumen
- `(cd capabase_core && pnpm exec vitest run test/archivos-servidos.test.ts test/historial-cobros.test.ts test/cabeceras-seguridad.test.ts)`
  → 14 fallidos, 10 pasados (los 9 casos viejos de `historial-cobros` y RF-45 · C10).
- `(cd capausuario_nicho_juridico && pnpm exec vitest run cabeceras.test.ts)` → 2 fallidos, 0 pasados.
- `(cd capausuario_nicho_generico && pnpm exec vitest run cabeceras.test.ts)` → 1 fallido, 0 pasados.
- `pnpm typecheck` se detiene en el núcleo; `pnpm exec tsc --noEmit` en cada nicho corre aparte. Los errores son
  solo de los tests nuevos y todos vienen de lo que falta: `TS2307 ../src/util/file-type` y `TS2305 securityHeaders`
  (los `TS7006/7031/18046/2339` de `cabeceras-seguridad.test.ts` son su cascada). Se resuelven al crear el módulo y
  exportar `securityHeaders({ production }): { key: string; value: string }[]`.

## Cn sin test de vitest
| Cn | Verificación | Motivo | Hoy |
|---|---|---|---|
| RF-45 · C12 | `rg -n '"Content-Disposition"' capabase_core/src` → 1 línea | mide la forma del código | 5 líneas |
| RF-45 · C13 | `rg -n '\b(f\|file)\.mime\b' capabase_core/src` y `rg -n 'f\.type' capabase_core/src/api/handler.ts` → nada | la lectura con IA solo corre con proveedor configurado | 3 y 1 líneas |
| RF-46 · C8 | `pnpm build` → código 0 | build real (paso del gate) | no corrido |
| RF-46 · C9 | los tres comandos `vitest run` y las seis búsquedas `grep -c -F` de la spec | son casos ya existentes que deben seguir en verde | las seis búsquedas imprimen `1`; los tres comandos no corridos aquí |

## Vuelta 3 · caso de guarda pedido por el aprobador
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| RF-45 · C13 (guarda de `readAll`) | `capabase_core/test/archivos-servidos.test.ts` | C13 · una imagen cuyos bytes no calzan con su extensión no va a la lectura con IA | **pasa hoy** (guarda de no regresión: la condición ya está en `capabase.ts`) |

- Comando: `(cd capabase_core && pnpm exec vitest run test/archivos-servidos.test.ts)` → 11 pasados, 0 fallidos.
- `pnpm typecheck` → los cuatro proyectos terminan en `Done`.
- `mundo()` acepta ahora un `gateway` opcional (por defecto `LocalGateway`); el caso usa un doble sin red.
- **No medido:** que el caso se ponga rojo al invertir la condición de `capabase.ts`. El probador no puede editar la app
  y el candado rechazó copiar el núcleo a un temporal. Por lectura del código (no ejecutado), sin la guarda
  `falsa.jpg` iría a la lectura con IA y caería la aserción de una sola imagen.
- Sin commit: lo hace el director (`test(fabrica-saas-documental)`).

## Candado
- `capabase_core/test/archivos-servidos.test.ts` (nuevo)
- `capabase_core/test/cabeceras-seguridad.test.ts` (nuevo)
- `capabase_core/test/historial-cobros.test.ts` (solo se agregó el `describe` con C11)
- `capausuario_nicho_juridico/cabeceras.test.ts` (nuevo)
- `capausuario_nicho_generico/cabeceras.test.ts` (nuevo)
