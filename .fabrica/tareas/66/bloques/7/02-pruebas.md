# Pruebas · tarea 66 · bloque 7/7 · INT-1 (integración)

## Resultado
Las 16 pruebas pasan sobre el código de los bloques 1 a 6: **no hay rojo**. Este bloque solo agrega pruebas (spec §3 y §4) y
la fila condicional de §4 no aplica (`solo-lectura.test.ts` ya dice `toHaveLength(38)` y su tabla trae las 9 mutaciones).
El constructor no tiene código de la app que escribir.

## Cn → prueba
Núcleo = `capabase_core/test/integracion-cierre4.test.ts` · Nicho = `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`

| Cn | Archivo | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | Núcleo | C1 · el visto bueno recibido se responde en su cadena y un reenvío nunca vuelve a quien reenvió | pasa (ver desvío 1) |
| C2 | Núcleo | C2 · correo y respuesta llevan la etapa y vuelve desde observaciones | pasa |
| C3 | Nicho | C3 · el visto bueno por correo, sus respuestas y el reenvío de la abogada llevan la operación a Visto bueno dado | pasa |
| C4 | Nicho | C4 · la carátula y el informe definitivo llevan la operación a Informe final listo | pasa |
| C5 | Nicho | C5 · ver y descargar el informe final quedan en la bitácora | pasa |
| C6 | Nicho | C6 · el Excel filtrado por etapa trae la fecha de cada etapa y deja una línea | pasa (ver desvío 2) |
| C7 | Nicho | C7 · el vencimiento avisa al responsable asignado | pasa (ver desvío 3) |
| C8 | Nicho | C8 · el seguimiento público muestra la etapa real sin datos personales ni plazos | pasa |
| C9 | Nicho | C9 · borrar la operación se lleva sus correos, enlaces, plazos, archivos y accesos | pasa |
| C10 | Nicho | C10 · la operación anonimizada sigue en el reporte mensual sin datos personales | pasa |
| C11 | Nicho | C11 · roles y empresa en las rutas de la tanda | pasa |
| C12 | Nicho | C12 · solo el seguimiento es público | pasa |
| C13 | Nicho | C13 · de Inicio a la lista por etapa y de cada aviso a su pantalla | pasa |
| C14 | Nicho | C14 · los enlaces de la tanda llevan a pantallas que existen y las pantallas compartidas conservan cada bloque | pasa |
| C15 | Nicho | C15 · el pack final trae lo de cada bloque y sus referencias existen | pasa |
| C17 | Núcleo | C17 · rutas, tareas y avisos finales de la tanda | pasa |

## Desvíos de la spec (premisa medida, FA-48)
1. **C1** pide que ninguna llamada a `enviar` vaya a «editor@prueba.test» como `para`. No puede cumplirse: el editor es el
   responsable y recibe por correo su aviso `trabajo_listo` (INT-1 · P3, C2). La prueba fija que ninguna **respuesta** le
   llega y que lo único que recibe son esos avisos. Medido: `expected [ 'editor@prueba.test', …(2) ] to not include`.
2. **C6** pide «Comprador» «CAMILA ANDREA ROJAS MUÑOZ». La columna es `filaOperacion` (RF-62 y RF-74 · C18): el nombre con
   que se creó la operación, que C3 fija en «Camila Rojas Muñoz». La prueba usa ese valor. Cambiar el código rompería
   RF-74 · C18. Si `smorales-ia` quiere el nombre leído en el Excel, es un cambio de producto.
3. **C7**: el arranque del motor corre las tareas diarias y toma el candado de hoy. La prueba borra el registro
   `vencimientos:<hoy>` de `tareas_corridas` para dejar la tarea «pendiente», como pide el criterio.

## Comandos corridos
- `pnpm exec vitest run test/integracion-cierre4.test.ts` (en `capabase_core`): 3 pasados, 0 fallidos.
- `pnpm exec vitest run tests/cierre4-integracion.test.ts` (en `capausuario_nicho_juridico`): 13 pasados, 0 fallidos.
- `pnpm typecheck` (tras `pnpm install --frozen-lockfile`, que faltaba `@sentry/nextjs`): los 4 paquetes `Done`.
- C17: `pnpm --filter @capabase/core exec vitest run` con sus 6 archivos: 68 pasados; el `grep -c "toHaveLength(38)"` da `1`.
- C18: los dos `git diff` (con el `grep -niE` de términos del rubro): sin salida.
- C19: el `git diff --stat`: sin salida.

## Vuelta 2 (pendiente del aprobador)
En `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`, solo tipos, sin cambiar casos ni aserciones: el
genérico por defecto de `ok` pasa de `Record<string, any>` a `Record<string, unknown>`, y la llamada que lee
`preparada.asuntos` declara `<{ asuntos: Record<string, string> }>` (con solo el primer cambio, `tsc` daba TS18046).

- `pnpm --filter capausuario_nicho_juridico lint`: 0 errores, 5 avisos.
- `pnpm typecheck`: los 4 paquetes `Done`.
- `pnpm exec vitest run tests/cierre4-integracion.test.ts` (en `capausuario_nicho_juridico`): 13 pasados, 0 fallidos.

## Sin caso de vitest
- **C16:** ocho comandos (suites, typecheck y `pnpm build`). Aquí solo se corrió el typecheck; el resto es del gate.
- **C18 y C19:** se miden con `git diff`, según la spec.

## Candado
- `capabase_core/test/integracion-cierre4.test.ts`
- `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`
