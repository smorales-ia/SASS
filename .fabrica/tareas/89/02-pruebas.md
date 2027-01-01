# Pruebas en rojo · tarea 89 · vuelta 0

Rutas cortas: `J/` = `capausuario_nicho_juridico/` · `E/` = `capa_estructura_sass/src/`.

## Cn → test

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `J/legal.test.ts` | C1 · versión 0.2 en borrador | `expected { version: '0.1', … } to deeply equal { version: '0.2', … }` |
| C1 | `J/legal.test.ts` | C27 · textos de partida en borrador (fecha nueva) | `expected '2026-12-22' to be '2026-12-29'` |
| C2 | `J/legal.test.ts` | C2 · secciones en orden | lista actual de 6 títulos frente a 19 |
| C3 | `J/legal.test.ts` | C3 · datos en blanco y sin proveedores | `terminos: … to contain 'Representante legal: ______'` |
| C4 | `J/lib/retencion.test.ts` | RF-77 · C35 (reescrito) | `to contain '24 meses si no lo cambia'` |
| C5 | `J/lib/retencion.test.ts` | RF-77 · C35 (mismo caso) | hoy lo tapa la aserción de C4; la sección «Qué pasa si das de baja la cuenta» no existe |
| C6 | `J/legal.test.ts` | C6 · atraso en el pago calza con la morosidad | `falta la sección «Atraso en el pago»` (las constantes 10 y [7, 3] ya pasan) |
| C7 | `J/legal.test.ts` | C7 · la versión nueva pide aceptar otra vez | `expected '0.1' not to be '0.1'` |
| C8 | `J/venta.test.ts` | C8 · portada sin promesas que el código no cumple | `tagline` actual «… listas en minutos» |
| C8 | `E/publico/precios.test.tsx` | C9 · preguntas frecuentes (respuestas nuevas) | la pantalla trae «puedes ver y exportar todo» |
| C9 | `E/publico/tarjeta-plan-total.test.tsx` (nuevo) | C9 · total con IVA en la tarjeta | `to contain 'Total con IVA: $59.381'` |
| C12 | `J/legal.test.ts` | C12 · compromiso de privacidad con el ingreso de soporte | recibe «… solo los ve tu estudio.» |

## Comandos y resumen

- `cd capausuario_nicho_juridico && pnpm exec vitest run legal.test.ts lib/retencion.test.ts venta.test.ts` → 9 fallidos, 7 pasados (16).
- `cd capa_estructura_sass && pnpm exec vitest run src/publico/precios.test.tsx src/publico/tarjeta-plan-total.test.tsx` → 2 fallidos, 13 pasados (15).
- `pnpm typecheck` → los 4 proyectos en verde (tras `pnpm install --frozen-lockfile`: faltaba `@sentry/nextjs` en `node_modules`).
- Ya en verde y deben seguir así: `E/publico/condiciones.test.tsx`, `E/componentes/plan/precio-iva.test.tsx`,
  `E/componentes/plan/precio-usd.test.tsx` (15 pasados) y `capabase_core/test/terminos.test.ts` (12 pasados).

## Cn sin test propio

- **C10** (375 px): jsdom no mide el ancho. Se verifica con
  `git grep -n -E 'whitespace-nowrap|min-w-|w-\[' -- capa_estructura_sass/src/publico/tarjeta-plan.tsx` sin salida
  (hoy ya sin salida) y las fotos del robot de capturas del PR.
- **C11** (Anexo A idéntico): comando de la spec
  `diff <(awk '/^```ts$/{f=1;next} /^```$/{f=0} f' .fabrica/tareas/89/01-spec.md) capausuario_nicho_juridico/lib/legal.ts`,
  sin salida. Copiar el texto en un test duplicaría el anexo.
- **C8**, parte `git grep` de la spec: se corre aparte; el caso de `venta.test.ts` barre las mismas frases en `pack` y `TEXTOS_LEGALES`.

## Candado

- `capausuario_nicho_juridico/legal.test.ts`
- `capausuario_nicho_juridico/lib/retencion.test.ts`
- `capausuario_nicho_juridico/venta.test.ts`
- `capa_estructura_sass/src/publico/precios.test.tsx`
- `capa_estructura_sass/src/publico/tarjeta-plan-total.test.tsx`
