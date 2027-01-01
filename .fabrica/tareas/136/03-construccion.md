# Construcción · tarea 136 · vuelta 1
Estado: LISTA

Solo pruebas del núcleo (`capabase_core/test/**`); `capabase_core/src` sin cambios. Los 29 archivos de §4 y nada más
(26 modificados, 2 creados por el constructor, más `ayudantes/correos.test.ts` que ya trajo el probador).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/test/ayudantes/correos.ts | A | `correoCon(lista, { asunto, para })` (el único que coincide; con 0 o más de 1 lanza un `Error` que nombra asunto, destinatario y lo enviado) y `correosCon` (todos, en orden de envío). Genéricas sobre el tipo del elemento (C1–C3) |
| capabase_core/test/ayudantes/rutas-publicas.ts | A | `PUBLICAS_PERMITIDAS`, la única copia (mismo contenido y comentarios que tenía `aislamiento.test.ts`) (C4) |
| capabase_core/test/aislamiento.test.ts | M | importa `PUBLICAS_PERMITIDAS` en vez de definirla; C1 sigue con igualdad exacta vía `publicasFueraDeLista` (C4) |
| capabase_core/test/integracion-acceso-venta.test.ts | M | C9 compara con `[...PUBLICAS_PERMITIDAS].sort()` (C4) |
| capabase_core/test/integracion-cobro.test.ts | M | C8, igual (C4) |
| capabase_core/test/integracion-cuentas.test.ts | M | C10, igual (C4) |
| capabase_core/test/integracion-cierre4.test.ts | M | C17: la lista `antes` se va; igualdad exacta con `PUBLICAS_PERMITIDAS` y presencia de las dos rutas que sumó esa tanda (C4) |
| capabase_core/test/integracion-cierre5.test.ts | M | C23 con la constante importada y sin la copia local; `toHaveLength(29)` pasa a presencia de `operador_cobro_vencido` (el `toMatchObject` sigue); el correo del envío (C14) con `correoCon` por el asunto = nombre de la salida (`src/engine/envio.ts:80`) y el contacto (C4, C6, C7) |
| capabase_core/test/solo-lectura.test.ts | M | sin `toHaveLength(43)` ni «las 43 rutas»: el conteo queda atado a la tabla de peticiones (`claves` = `Object.keys(tabla)`), más una presencia para que no compare dos vacías (C5, RO-119) |
| capabase_core/test/integracion-consola.test.ts | M | C12: toda ruta `plataforma/auth/` va sin sesión; las `plataforma/` sin sesión = esas + `POST plataforma/tareas`; presencia de `POST plataforma/auth/login` (C5) |
| capabase_core/test/avisos-catalogo.test.ts | M | C8 y C9 por asunto y destinatario (C6) |
| capabase_core/test/avisos-preferencias.test.ts | M | C7 de emisión con `correoCon`; C1 sin 13 y 11 (ya se compara cada item con `BLOQUEADOS`; queda que haya de los dos grupos); C14 sin 29 (presencia + la comparación con `APAGABLES`) (C6, C7) |
| capabase_core/test/avisos-registro.test.ts | M | C17: los tres correos con token por asunto y destinatario (C6) |
| capabase_core/test/bienvenida-secuencia.test.ts | M | `enviados[1]` → `correoCon` con `ASUNTO_BIENVENIDA` (C6) |
| capabase_core/test/cobro-manual.test.ts | M | `m[0]` → `correoCon(m, PEDIDO_A_OP1)`; el segundo pedido de C4 con `correosCon(...)[1]` (C6) |
| capabase_core/test/cobro-pagos-perdidos.test.ts | M | `aOp1[0]` → `correoCon` (el conteo `aOp1` se queda) (C6) |
| capabase_core/test/cobro-plan-pagado.test.ts | M | C4 con `correoCon` (C6) |
| capabase_core/test/consola-catalogo.test.ts | M | C21 con `correoCon` (C6) |
| capabase_core/test/core.test.ts | M | «el último» correo → `correoCon` con el asunto de `textoAviso("invitacion", …)` (C6) |
| capabase_core/test/envio-documento.test.ts | M | el ayudante `mensaje(m, i)` pasa a `enviados(m)` + `correoCon`/`correosCon` por el nombre de la salida y el contacto (C6) |
| capabase_core/test/integracion-bienvenida.test.ts | M | `deAna[0]`/`deAna[1]` → `correoCon` por asunto (C6) |
| capabase_core/test/invitaciones.test.ts | M | `invitarYLeer` busca la invitación por asunto de la empresa que invita y destinatario (la más nueva dentro de `correosCon`); C2, C13, C17, C26 y C28 por asunto y destinatario (C6) |
| capabase_core/test/operadores.test.ts | M | `llamadasA` pasa a `altasA` (= `correosCon` con el asunto del alta); C4, C7 y C20 con `correoCon`/`correosCon` (C6) |
| capabase_core/test/operadores-correo-real.test.ts | M | `altaA(para)`: busca la petición por `subject`/`asunto` y `to[0].email`/`para` del cuerpo (C6) |
| capabase_core/test/privacidad.test.ts | M | los dos «el último» → `correoCon` con el asunto de `textoAviso("invitacion", …)` (C6) |
| capabase_core/test/respuesta.test.ts | M | el ayudante `mensaje(m, i)` pasa a `enviados(m)` + `correoCon`; los dos envíos en cadena de C7 con `correosCon(...)[1]` (C6) |
| capabase_core/test/soporte.test.ts | M | C10 con `correoCon` (C6) |
| capabase_core/test/verificacion.test.ts | M | `confirmacionDe(estado, para)`; el reenvío de C8 con `correosCon(...)[1]`; C1 y C21 por asunto y destinatario (C6) |

## Criterios → test que lo cubre
- C1 → `capabase_core/test/ayudantes/correos.test.ts` › «C1 · encuentra el correo por asunto y destinatario aunque se agregue otro antes» (verde, `pnpm exec vitest run test/ayudantes/correos.test.ts`: 3/3)
- C2 → mismo archivo › «C2 · sin coincidencia o con dos coincidencias lanza un error que nombra lo buscado» (verde)
- C3 → mismo archivo › «C3 · correosCon devuelve todos los que coinciden en el orden de envío» (verde)
- C4 → `grep -rln '"GET health"' capabase_core/test` = solo `capabase_core/test/ayudantes/rutas-publicas.ts`;
  `grep -rln 'PUBLICAS_PERMITIDAS'` = los 7 de la spec (ayudante, aislamiento, acceso-venta, cobro, cuentas, cierre4,
  cierre5); los 6 archivos en verde
- C5 → los dos `grep -nP` sin salida; `grep -c 'POST plataforma/auth/login'` = 1 y `"POST plataforma/tareas"` = 1;
  `solo-lectura` e `integracion-consola` en verde
- C6 → el `grep -rnP` largo sin salida; `grep -rln 'ayudantes/correos' capabase_core/test` lista 19 archivos (los 19 de §4)
- C7 → el `grep -rnP` sin salida; `avisos-preferencias.test.ts` en verde
- C8 → `git diff origin/dev...HEAD … | grep -cP '^-\s*(it|describe)…'` = 0, y lo mismo sobre el árbol sin commitear = 0
- C9 → `pnpm --filter @capabase/core test`: 139 archivos y 1610 casos en verde, código 0; `git diff --stat -- capabase_core/src` vacío
- Además: `pnpm typecheck` en verde en los 4 paquetes; `node scripts/fabrica/base-vigente.mjs revisar --spec …` → «SIN PLANTILLAS», código 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `invitaciones.test.ts:125` leía «el último» correo (`m.llamadas[m.llamadas.length - 1]`), forma que el grep de C6 no
  busca pero que RO-99 prohíbe y que está en un archivo de §4: también pasó a asunto y destinatario (dentro de
  `correosCon`, la más nueva, S1). Lo mismo con `invitaciones[invitaciones.length - 1]` de `operadores.test.ts` («una sesión emitida antes de desactivar y volver a dar de alta no vale…»), que
  ya queda dentro de `altasA` (= `correosCon`), así que no se tocó.
- Los asuntos con variables («{invitador} te invitó a {empresa}») se arman con `textoAviso` del núcleo donde el caso
  tiene la sesión a mano (`core`, `privacidad`), o se escriben tal cual salen con los datos inventados del caso
  (`invitaciones`, `avisos-*`), como ya hacían otras pruebas. Ningún asunto nuevo en `src/`.
- Se conservan, como manda §3 NO, los conteos de envíos de un caso (`toHaveBeenCalledTimes`, `toHaveLength` de la lista)
  y el `toEqual` de `[para, asunto]` de `bienvenida-secuencia.test.ts` C1 (mide qué correos salen, no lee uno por posición).
- `verificacion.test.ts` C19 y las lecturas ya filtradas por asunto (p. ej. `confirma()[1]`) no se tocaron: ya cumplen.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno
