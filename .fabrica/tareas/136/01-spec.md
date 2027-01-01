# Spec · tarea 136 · Que agregar una ruta o un correo no rompa pruebas viejas que cuentan a mano

Estado: LISTA

- **Interfaz:** APP · **Tipo:** test · **Scope:** fabrica-saas-documental · **Issue:** #136

## 1. Objetivo
Las pruebas del núcleo (`capabase_core/test/`) dejan de fijar a mano cuántas rutas hay o cuál es la lista de rutas
públicas, y dejan de leer un correo enviado por su posición («el primero», «el último»). Así, la próxima tarea que
agregue una ruta o un correo no rompe pruebas de bloques ya cerrados ni tiene que tocar archivos fuera de su §4
(síntomas de #18, #22 y #27 que cita el issue). No cambia ningún comportamiento del producto: solo pruebas.

## 2. Contexto (fuentes)
- **RO-99** (`docs/brain/reglas/tests.md`, línea 5): el número o la lista de rutas sale de `RUTAS`
  (`capabase_core/src/api/rutas.ts:23`); un correo se busca por asunto y destinatario, nunca por posición ni «el
  último»; una lista que una prueba repite en varios sitios sale de una sola constante. Vigente desde 2026-12-08: esta
  tarea no crea la regla (el issue la propone como nueva, pero ya existe), la hace cumplir en las pruebas actuales.
- **RO-119** (`docs/brain/reglas/tests.md`, línea 19): los conteos de un guardia se atan a la tabla que los origina,
  nunca dos números sueltos que se suben a mano.
- Issue #136, «Qué check»: las pruebas que fijan cuántas rutas hay leen `RUTAS`; los ayudantes de correo buscan por
  asunto y no por posición.
- Spec del producto: no aplica (ninguna RF ni RN cambia; `contexto.md` §Tramos de la Spec).
- Medición de la premisa (FA-48 · FA-02), búsquedas sobre `capabase_core/test/` al 2027-01-01:
  - Conteos de rutas a mano: `solo-lectura.test.ts:247` (`toHaveLength(43)`, con el número repetido en el
    comentario de la línea 245) e `integracion-consola.test.ts:147-149` (`toHaveLength(5)`, `(5)` y `(6)` sobre las
    rutas `plataforma/`).
  - La lista completa de rutas públicas copiada a mano con `toEqual` en 5 pruebas de integración, además de la
    original de `aislamiento.test.ts:466`: `integracion-acceso-venta.test.ts:557`, `integracion-cobro.test.ts:626`,
    `integracion-cuentas.test.ts:504`, `integracion-cierre4.test.ts:302-324` e `integracion-cierre5.test.ts:846-869`.
    Una ruta pública nueva obliga hoy a editar 6 archivos.
  - Correos leídos por posición sobre la lista completa de envíos, o filtrada solo por destinatario: 80 coincidencias
    en 19 archivos (salida de la búsqueda del criterio C6), p. ej. `enviar.mock.calls[0][0]`
    (`avisos-catalogo.test.ts:142`), «el último» `enviar.mock.calls[enviar.mock.calls.length - 1]`
    (`core.test.ts:354`, `privacidad.test.ts:88,338`), `estado.llamadas[0]` (`verificacion.test.ts`, 12),
    `m.llamadas[0]` (`invitaciones.test.ts`, 8), los ayudantes `mensaje(m, i = 0)` (`respuesta.test.ts:149`,
    `envio-documento.test.ts:166`) y `mensajes(w)` + `m[0]` (`cobro-manual.test.ts:147`).
  - Ya cumplen (no se tocan): las que filtran por asunto antes de leer (`integracion-cobro.test.ts:493`,
    `integracion-cierre5.test.ts:789`, `integracion-cobro-seguro.test.ts:556`, `recuperacion.test.ts:112`,
    `tareas-resumen-mensual.test.ts:100`, `tareas-vencimientos.test.ts:120`, `integracion-consola.test.ts:339`) y las
    que buscan una ruta concreta en `RUTAS` con `find`/`filter` (p. ej. `muestra.test.ts:112`).
- Sin ADR propio de pruebas; sin `CLAUDE.md` en `capabase_core/` (`contexto.md`).

## 3. Alcance
**SÍ**
- Un ayudante de pruebas único para correos, en `capabase_core/test/ayudantes/correos.ts`: `correoCon(lista, { asunto,
  para })` devuelve el único correo de la lista con ese asunto y ese destinatario, esté donde esté; con cero o con más
  de uno lanza un `Error` cuyo mensaje nombra el asunto y el destinatario buscados. `correosCon(lista, { asunto, para })`
  devuelve todos los que coinciden, en el orden en que se enviaron. La lista es de objetos con `para` y `asunto` (la
  forma de `MensajeCorreo`, `capabase_core/src/avisos/correo.ts:14`).
- Cada lectura de un correo por posición de los 19 archivos medidos pasa a `correoCon` (o a `correosCon` cuando el caso
  mide dos correos del mismo asunto y destinatario, p. ej. el primer y el segundo enlace de un reenvío): dentro del
  resultado de `correosCon` el índice sí vale, porque ahí el orden es lo que el caso mide. Los ayudantes locales
  `mensaje(m, i = 0)` de `respuesta.test.ts` y `envio-documento.test.ts` y `mensajes(w)` de `cobro-manual.test.ts`
  buscan por asunto y destinatario (o se reemplazan por `correoCon`).
- En `operadores-correo-real.test.ts` los envíos son peticiones al proveedor de correo: se buscan por asunto y
  destinatario leídos del cuerpo de la petición (los campos que hoy leen `paraDe` y `tokenDe`), no por `envios[0]`.
- La lista de rutas públicas permitidas vive en una sola constante exportada, `PUBLICAS_PERMITIDAS`, en
  `capabase_core/test/ayudantes/rutas-publicas.ts` (mismo contenido que hoy tiene `aislamiento.test.ts:466-479`).
  `aislamiento.test.ts` y las 5 pruebas de integración la importan en vez de copiarla; cada una sigue exigiendo que las
  públicas de `RUTAS` (sin sesión y sin `operador`) sean exactamente esa lista, así que la guarda de seguridad no se
  debilita: una ruta pública nueva se agrega en un solo archivo.
- `solo-lectura.test.ts` deja de fijar el número de mutaciones (`toHaveLength(43)` y «las 43 rutas» del comentario): el
  conteo queda atado a la tabla de peticiones, que ya se compara con la lista de `RUTAS` en la línea 246 (RO-119).
- `integracion-consola.test.ts` (C12) deja de fijar 5, 5 y 6: comprueba con datos de `RUTAS` que toda ruta
  `plataforma/auth/` va sin sesión y que las rutas `plataforma/` sin sesión son exactamente las `plataforma/auth/` más
  `POST plataforma/tareas`, con una presencia (`POST plataforma/auth/login`) para que el conjunto no quede vacío.
- Los conteos a mano del catálogo de correos que están en archivos ya incluidos: `Object.keys(catalogoAvisos)` con
  `toHaveLength(29)` en `avisos-preferencias.test.ts:233` e `integracion-cierre5.test.ts:874`, y los
  `toHaveLength(13)` / `toHaveLength(11)` de `avisos-preferencias.test.ts:130-131`. Son redundantes con las listas
  `APAGABLES`, `BLOQUEADOS` e `ITEMS_19` del mismo archivo (líneas 124, 127, 235) y con el `toMatchObject` de cierre5, y
  un correo nuevo del catálogo los rompe (título del issue: «agregar … un correo»).

**NO**
- `capabase_core/src/**` (ni `rutas.ts` ni ningún correo): riesgo alto y fuera del pedido; ningún comportamiento cambia.
- Contar correos enviados en un mismo caso (`toHaveBeenCalledTimes(n)`, `toHaveLength(n)` de la lista de envíos): RO-99
  prohíbe la posición, no el conteo, y esos conteos miden «exactamente uno» o «sin efectos» en el caso. Se quedan.
- Las listas de rutas concretas que una prueba verifica con `find`, `filter` o `arrayContaining` (p. ej. las 15 de
  `consola-acciones.test.ts:140`, `CON_SESION` de `aislamiento.test.ts`): comprueban presencia, no el total.
- El guardia de topes `topes-cuerpo.test.ts:323-328` (7, 2 y 8 sueltos sobre sitios de `handler.ts`): es un caso de
  RO-119 (no cuenta `RUTAS` ni correos) y atarlo pide decidir cómo se cuentan los sitios compartidos; queda para otro
  pedido del bibliotecario.
- La lista de tareas `TAREAS` copiada entera en `integracion-cierre5.test.ts:871`, los cuerpos de respuesta comparados
  enteros y los conteos de otras colecciones (`avisos-registro.test.ts`, `respaldo.test.ts`, `plazos.test.ts`…): no
  son rutas ni correos.
- Las peticiones HTTP a las pasarelas de cobro leídas por posición (`llamadas[0]` de `cobro-*.test.ts`,
  `integracion-cobro-seguro.test.ts:343`): no son correos.
- `correo.test.ts`: prueba el adaptador de correo con un solo envío por caso; no lee la lista de correos de la app.
- Las pruebas de los nichos (`capausuario_nicho_*`) y cualquier refactor de las pruebas más allá de la lectura de rutas y
  correos (renombrar casos, mover `describe`, cambiar datos).
- Borrar o renombrar un caso (`it(`) de los archivos tocados.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/ayudantes/correos.ts` | crear | `correoCon` y `correosCon` (C1–C3) |
| `capabase_core/test/ayudantes/correos.test.ts` | crear | pruebas de C1–C3 |
| `capabase_core/test/ayudantes/rutas-publicas.ts` | crear | `PUBLICAS_PERMITIDAS`, la única copia (C4) |
| `capabase_core/test/aislamiento.test.ts` | modificar | importa `PUBLICAS_PERMITIDAS` en vez de definirla (C4) |
| `capabase_core/test/integracion-acceso-venta.test.ts` | modificar | C9 compara con `PUBLICAS_PERMITIDAS` (C4) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | C8 compara con `PUBLICAS_PERMITIDAS` (C4) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | C10 compara con `PUBLICAS_PERMITIDAS` (C4) |
| `capabase_core/test/integracion-cierre4.test.ts` | modificar | C17 compara con `PUBLICAS_PERMITIDAS` (C4) |
| `capabase_core/test/integracion-cierre5.test.ts` | modificar | C23 con `PUBLICAS_PERMITIDAS` y sin `toHaveLength(29)`; el correo de la línea 774 con `correoCon` (C4, C6, C7) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | sin `toHaveLength(43)` ni el número en el comentario (C5) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | C12 sin 5, 5 y 6 escritos a mano (C5) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | correos por asunto y destinatario (C6) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | correo de la línea 259 por asunto y destinatario; sin 13, 11 ni 29 a mano (C6, C7) |
| `capabase_core/test/avisos-registro.test.ts` | modificar | correos de las líneas 453-455 por asunto y destinatario (C6) |
| `capabase_core/test/bienvenida-secuencia.test.ts` | modificar | `enviados[1]` por asunto y destinatario (C6) |
| `capabase_core/test/cobro-manual.test.ts` | modificar | `mensajes(w)` + `m[0]`/`m[1]` por asunto y destinatario (C6) |
| `capabase_core/test/cobro-pagos-perdidos.test.ts` | modificar | `aOp1[0]` por asunto y destinatario (C6) |
| `capabase_core/test/cobro-plan-pagado.test.ts` | modificar | `enviar.mock.calls[0][0]` por asunto y destinatario (C6) |
| `capabase_core/test/consola-catalogo.test.ts` | modificar | `enviar.mock.calls[0][0]` por asunto y destinatario (C6) |
| `capabase_core/test/core.test.ts` | modificar | «el último» correo por asunto y destinatario (C6) |
| `capabase_core/test/envio-documento.test.ts` | modificar | ayudante `mensaje(m, i)` por asunto y destinatario (C6) |
| `capabase_core/test/integracion-bienvenida.test.ts` | modificar | `deAna[0]`/`deAna[1]` por asunto y destinatario (C6) |
| `capabase_core/test/invitaciones.test.ts` | modificar | `m.llamadas[n]` por asunto y destinatario (C6) |
| `capabase_core/test/operadores.test.ts` | modificar | `enviar.mock.calls[n]` y `llamadasA(...)[0]` por asunto y destinatario (C6) |
| `capabase_core/test/operadores-correo-real.test.ts` | modificar | `envios[0]` por asunto y destinatario del cuerpo (C6) |
| `capabase_core/test/privacidad.test.ts` | modificar | «el último» correo por asunto y destinatario (C6) |
| `capabase_core/test/respuesta.test.ts` | modificar | ayudante `mensaje(m, i)` por asunto y destinatario (C6) |
| `capabase_core/test/soporte.test.ts` | modificar | `enviar.mock.calls[0][0]` por asunto y destinatario (C6) |
| `capabase_core/test/verificacion.test.ts` | modificar | `estado.llamadas[n]` por asunto y destinatario (C6) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 136`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/136/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado una lista inventada de tres correos `[{ para: "a@prueba.test", asunto: "Uno" }, { para: "b@prueba.test",
  asunto: "Dos" }, { para: "a@prueba.test", asunto: "Dos" }]` · Cuando se llama `correoCon(lista, { asunto: "Dos", para:
  "a@prueba.test" })`, y otra vez con la misma lista con un cuarto correo `{ para: "c@prueba.test", asunto: "Nuevo" }`
  agregado al principio · Entonces las dos llamadas devuelven el mismo objeto, el tercero de la lista original
  (identidad `toBe`), sin depender de su posición
  · **Verifica:** `capabase_core/test/ayudantes/correos.test.ts` › «C1 · encuentra el correo por asunto y destinatario aunque se agregue otro antes»
- **C2** · Dado la lista de C1 · Cuando se llama `correoCon(lista, { asunto: "Tres", para: "a@prueba.test" })` (ninguno
  coincide) y `correoCon([...lista, { para: "a@prueba.test", asunto: "Dos" }], { asunto: "Dos", para: "a@prueba.test" })`
  (dos coinciden) · Entonces ambas lanzan un `Error` y el mensaje de cada uno contiene el asunto y el destinatario
  buscados (`Tres` y `a@prueba.test`; `Dos` y `a@prueba.test`)
  · **Verifica:** `capabase_core/test/ayudantes/correos.test.ts` › «C2 · sin coincidencia o con dos coincidencias lanza un error que nombra lo buscado»
- **C3** · Dado la lista de C1 con un cuarto correo `{ para: "a@prueba.test", asunto: "Dos" }` al final · Cuando se llama
  `correosCon(lista, { asunto: "Dos", para: "a@prueba.test" })` · Entonces devuelve exactamente el tercero y el cuarto,
  en ese orden; y con `{ asunto: "Tres", para: "a@prueba.test" }` devuelve `[]`
  · **Verifica:** `capabase_core/test/ayudantes/correos.test.ts` › «C3 · correosCon devuelve todos los que coinciden en el orden de envío»
- **C4** · Dado el código de la rama · Cuando se corre `grep -rln '"GET health"' capabase_core/test` · Entonces la salida
  es una sola línea, `capabase_core/test/ayudantes/rutas-publicas.ts` (hoy trae 6 archivos), y
  `grep -rln 'PUBLICAS_PERMITIDAS' capabase_core/test` lista `ayudantes/rutas-publicas.ts`, `aislamiento.test.ts`,
  `integracion-acceso-venta.test.ts`, `integracion-cobro.test.ts`, `integracion-cuentas.test.ts`,
  `integracion-cierre4.test.ts` e `integracion-cierre5.test.ts`; los casos «C1 · RUTAS contiene las rutas de hoy y
  ninguna pública fuera de la lista» (aislamiento), «C9 · RUTAS final de la tanda» (acceso-venta), «C8 · RUTAS final y
  rutas de máquina» (cobro), «C10 · RUTAS trae las rutas de toda la tanda con su marca» (cuentas), «C17 · rutas, tareas
  y avisos finales de la tanda» (cierre4) y «C23 · rutas, tareas y avisos finales de la tanda» (cierre5) pasan
  · **Verifica:** los dos `grep` citados y `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/integracion-acceso-venta.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts test/integracion-cierre4.test.ts test/integracion-cierre5.test.ts` en verde
- **C5** · Dado el código de la rama · Cuando se corre
  `grep -nP 'claves\)\.toHaveLength\(\d+\)|las \d+ rutas' capabase_core/test/solo-lectura.test.ts` y
  `grep -nP 'expect\(plat\.filter\(.*\)\)\.toHaveLength\(\d+\)' capabase_core/test/integracion-consola.test.ts` ·
  Entonces ninguno imprime nada (hoy imprimen las líneas 245 y 247, y 147, 148 y 149); `integracion-consola.test.ts`
  contiene `"POST plataforma/auth/login"` y `"POST plataforma/tareas"`; y los casos «C1 · C8 · cuenta suspendida: toda
  mutación de trabajos, mantenedores, plantillas y equipo responde 402» y «C12 · la consola rechaza la sesión de una
  empresa» pasan
  · **Verifica:** los dos `grep` citados, `grep -c 'POST plataforma/auth/login' capabase_core/test/integracion-consola.test.ts` ≥ 1 y `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts test/integracion-consola.test.ts` en verde
- **C6** · Dado el código de la rama · Cuando se corre
  `grep -rnP 'enviar\.mock\.calls\[(\d|\w+\.mock\.calls\.length)|\b(estado|m)\.llamadas\[\d\]|\bllamadas\[\d\]\.(texto|asunto|html|para)|\benviados\[\d\]|\bmensaje\(m(, \d)?\)|\benvios\[\d\]\.(url|cuerpo)|(tokenDe|paraDe)\(envios\[\d\]\)|\bdeAna\[\d\]|\baOp1\[\d\]|llamadasA\([^)]*\)\[\d\]|\bm\[\d\]\.(para|asunto|texto)' capabase_core/test`
  · Entonces no imprime nada (hoy: 80 coincidencias en los 19 archivos de correo de §4); y
  `grep -rln 'ayudantes/correos' capabase_core/test` lista al menos esos 19 archivos
  · **Verifica:** los dos `grep` citados (salida literal, FA-02)
- **C7** · Dado el código de la rama · Cuando se corre
  `grep -rnP 'Object\.keys\(catalogoAvisos\)\)\.toHaveLength\(\d+\)|i\.bloqueado\)\)\.toHaveLength\(\d+\)' capabase_core/test`
  · Entonces no imprime nada (hoy: `avisos-preferencias.test.ts:130,131,233` e `integracion-cierre5.test.ts:874`), y
  los casos «C1 · GET lista los eventos con lo que se puede apagar» y «C14 · apagable de cada evento según la regla
  única» de `avisos-preferencias.test.ts` pasan
  · **Verifica:** el `grep` citado y `pnpm --filter @capabase/core exec vitest run test/avisos-preferencias.test.ts` en verde
- **C8** · Dado la rama frente a `origin/dev` · Cuando se corre
  `git diff origin/dev...HEAD -- 'capabase_core/test/*.test.ts' ':(exclude).fabrica' | grep -cP '^-\s*(it|describe)(\.each\([^)]*\))?\('`
  · Entonces imprime `0`: ningún caso ni bloque de prueba se borra ni se renombra
  · **Verifica:** el comando citado
- **C9** · Dado la rama con todos los cambios · Cuando se corre `pnpm --filter @capabase/core test` (antes,
  `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) · Entonces termina con código 0 y ningún archivo de
  prueba falla; `git diff origin/dev...HEAD --stat -- 'capabase_core/src' ':(exclude).fabrica'` no imprime nada
  · **Verifica:** los dos comandos citados

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. Sin escrituras a la base ni al orquestador: solo archivos de prueba con datos
  inventados (correos `@prueba.test`, `@ejemplo.test`, `@example.com` ya presentes en las pruebas).
- **Riesgo de la prueba:** reescribir una lectura puede aflojar lo que el caso mide. Lo acotan C8 (ningún caso
  borrado), C4 (la guarda de públicas sigue siendo igualdad exacta, ahora contra una sola constante) y C9 (suite verde).
  Un correo que hoy se lee por posición y cuyo asunto no está en la prueba lo saca el constructor del catálogo
  (`capabase_core/src/avisos/`) o del texto que el caso ya verifica, sin escribir asuntos nuevos en el núcleo.
- **Nivel esperado:** bajo. Todo es `capabase_core/test/**`: los `*.test.ts` van a `lineas_tests` y no cuentan para el
  límite de 400 (`frenos.limite_lineas_riesgo`); los dos ayudantes nuevos (`ayudantes/correos.ts`,
  `ayudantes/rutas-publicas.ts`) son código pero de pocas decenas de líneas. Lo subiría a alto tocar
  `capabase_core/src/api/**`, `src/engine/**` o `src/auth/**` (skill `reglas-proyecto`, revisor-riesgo), o
  `package.json`; a medio, superar 400 líneas de código fuera de pruebas o borrar un archivo.
- **Reserva (frenos):** la tabla §4 reserva 29 archivos de prueba; una tarea que toque uno de ellos espera a esta.
- **S1** · Un `index` dentro del resultado de `correosCon` (filtrado por asunto y destinatario) cumple RO-99: la regla
  prohíbe la posición en la lista de envíos, y entre correos del mismo asunto y destinatario el orden es lo que el caso
  mide (reenvío, segundo arranque). Fuente: RO-99, «un correo se busca por asunto y destinatario, nunca por posición».
- **S2** · Centralizar `PUBLICAS_PERMITIDAS` no cambia la guarda: `aislamiento.test.ts` C1 y las 5 de integración
  siguen comparando igualdad exacta. Fuente: RO-99, «una lista que una prueba repite en varios sitios sale de una sola
  constante»; comentario de `integracion-cierre5.test.ts:845` («copiadas literal» de `aislamiento.test.ts`).
- **S3** · Los conteos de correos enviados en un caso se conservan (NO). Fuente: RO-99 nombra posición y «el último»,
  no el número de envíos de un caso.

## 7. Preguntas abiertas
- P1 · ¿El guardia de topes de `topes-cuerpo.test.ts:323-328` (7, 2 y 8 sueltos) se ata a su tabla en otro pedido? ·
  **Bloquea:** no · **Se resuelve con:** RO-119 (`docs/brain/reglas/tests.md:19`); queda en NO y en la captura.

## 8. Fuera de la Spec
- El issue propone «Regla propuesta: RO-99»: la regla ya existe desde 2026-12-08 (`docs/brain/reglas/tests.md:5`). No
  se crea ni se edita ninguna regla; tampoco se toca `docs/brain/**`.
- La tarea no tiene RF ni RN: es una lección del bibliotecario convertida en código de pruebas.
