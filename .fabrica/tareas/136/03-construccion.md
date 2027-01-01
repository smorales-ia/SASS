# Construcción · tarea 136 · vuelta 2
Estado: LISTA

Vuelta 2: los 3 pendientes de `06-aprobacion.json` (vuelta 1), más una lectura de la misma forma en un archivo de §4.
Solo pruebas del núcleo; `capabase_core/src` sin cambios. Lo de la vuelta 1 (29 archivos de §4) sigue igual y está en
el commit `523e5bc` y anteriores.

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/test/verificacion.test.ts | M | C6: `tokenDeQuien` usa el ayudante del archivo, `confirmacionDe(estado, email)` (pendiente 1). C12: la invitación a dario@example.com con `correoCon(estado.llamadas, { asunto: "Carla te invitó a Empresa Prueba", para })`, asunto tal como sale con los datos del caso (`{invitador} te invitó a {empresa}`, `src/avisos/textos.ts:41`); se quita el `expect(msg).toBeDefined()` (pendiente 2) |
| capabase_core/test/consola-catalogo.test.ts | M | C24: el alta de quique@prueba.test con `correoCon(..., { asunto: "Tu acceso a la consola de Producto Prueba", para })` (`TEXTO_ALTA_OPERADOR`, `src/avisos/textos.ts:163`, con `productName` del pack del archivo) (pendiente 3) |
| capabase_core/test/avisos-registro.test.ts | M | C24: `primeras.find((p) => p.para === n.para)` leía el original solo por destinatario; pasa a `correoCon(primeras, { asunto: n.asunto, para: n.para })`. Misma forma que los pendientes, en un archivo de §4 (ver Desvíos) |

## Criterios → test que lo cubre
- C1–C3 → `capabase_core/test/ayudantes/correos.test.ts` (3 casos, verdes; sin cambios en esta vuelta)
- C4 → `grep -rln '"GET health"' capabase_core/test` = solo `capabase_core/test/ayudantes/rutas-publicas.ts`; los 6 casos en verde (suite completa)
- C5 → sin cambios desde la vuelta 1; `solo-lectura` e `integracion-consola` en verde (suite completa)
- C6 → el `grep -rnP` largo de la spec sin salida (exit 1); `grep -rln 'ayudantes/correos' capabase_core/test` = 19 archivos
- C7 → el `grep -rnP` sin salida (exit 1); `avisos-preferencias.test.ts` en verde
- C8 → `git diff origin/dev...HEAD -- 'capabase_core/test/*.test.ts' ':(exclude).fabrica' | grep -cP …` = `0`; lo mismo sobre el árbol sin commitear = `0`
- C9 → `pnpm --filter @capabase/core test`: 139 archivos, 1610 casos en verde, código 0; `git diff origin/dev...HEAD --stat -- 'capabase_core/src'` vacío
- Además: `pnpm typecheck` en verde en los 4 paquetes; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/136/01-spec.md` → «SIN PLANTILLAS», código 0

## Pendientes del aprobador (vuelta 1)
1. `verificacion.test.ts:197` → `const tokenDeQuien = (email: string) => tokenDe(confirmacionDe(estado, email).texto);`.
   `grep -nP '\.find\(\((m|c)\) => (m|c)\.para ===' capabase_core/test/verificacion.test.ts` sin salida; caso «C6 · el enlace vence a las 24 horas» en verde.
2. `verificacion.test.ts:308` → `correoCon` con asunto «Carla te invitó a Empresa Prueba» y para dario@example.com; sin el
   `toBeDefined`. Mismo grep sin salida; caso «C12 · quien acepta una invitación queda verificado» en verde.
3. `consola-catalogo.test.ts:404` → `correoCon` con asunto «Tu acceso a la consola de Producto Prueba» y para
   quique@prueba.test. El pendiente decía «el asunto del alta de operador que el archivo ya usa en C21», pero C21 de ese
   archivo usa «Tu cuenta quedó suspendida» (reintento de un aviso); el del alta sale de `TEXTO_ALTA_OPERADOR` con el
   `productName` del pack del archivo («Producto Prueba»), igual que `operadores.test.ts:30`. `grep -nP …` sobre el
   archivo sin salida; caso «C24 · invitar y desactivar operadores queda en la bitácora» en verde. El grep de C6 sigue
   sin salida y C8 sigue en 0.

## Desvíos
- `avisos-registro.test.ts:501` (C24) buscaba el correo original solo por destinatario sobre toda la lista de envíos, la
  forma que la spec §2 cuenta como lectura por posición y que el aprobador pidió corregir en los otros dos archivos. Está
  en §4 y dentro del alcance SÍ («cada lectura de un correo por posición de los 19 archivos medidos»); se corrigió para
  no dejarlo a una vuelta 3. El caso queda más estricto (el original debe tener el mismo asunto y ser único).
- Búsqueda amplia `grep -rnP '\.(find|filter)\(\(?\w+\)? => \w+\.para ===' capabase_core/test`: lo que queda son conteos
  (`filter(...)` con `toHaveLength`/`toEqual([])`, se quedan por §3 NO) y `bienvenida-secuencia.test.ts:255-256`, que
  busca por destinatario dentro de `m.mails(ASUNTO_REC)` (ya filtrado por asunto: cumple).
- Fuera de §4, no tocado (FA-128): `capabase_core/test/facturacion.test.ts:344` busca el correo de invitación solo por
  destinatario (`.find((x) => x.para === "invitado@prueba.test")`). No estaba en la medición de la spec ni en §4 (CE1);
  queda como nota para otro pedido.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno
