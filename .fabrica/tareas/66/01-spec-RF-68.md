# Spec · tarea 66 · RF-68 · Cotejo por mutuaria (bloque 2 de la tanda «cierre 4»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 2 «cotejo por mutuaria»

## 1. Objetivo
Quien coteja el borrador de la notaría en una operación del nicho jurídico (rol editor o admin) ve «Calza» solo cuando el
dato aparece completo en el documento, y ve «Revísalo tú» en lo que no se pudo comprobar. Así una coincidencia parcial
(un RUT dentro de otro, un monto dentro de otro, un nombre más corto que el del borrador) deja de pasar por buena. Además,
cada mutuaria elige en su mantenedor qué datos se cotejan, y sin elección se cotejan los de la lista por omisión de RF-68.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-68** (leída por el mapa: línea 203, sin ⚠). Sus tres partes: (a) cada mutuaria define qué datos se
  cotejan, y por omisión son los actuales más CAE, régimen, segundo comprador, fiador, fecha y región de la resolución;
  (b) un dato «calza» solo si aparece completo y en su contexto, y un RUT, monto o fecha exige igualdad exacta; (c) lo que
  no se puede comprobar queda «Revísalo tú», nunca como coincidente (texto literal de la Spec).
- Spec §1.13 · RN-12 (solo muestras ficticias en pruebas) · Spec §1.13 · RF-59 (el cotejo considera al segundo
  comprador: la prueba C13 de `lib/segundo-comprador.test.ts` exige el par `comprador2.*` de cada `comprador.*`) · RF-63
  (precedente del campo de mantenedor por mutuaria con una casilla por opción: `insumosExigidos`).
- ADR-002 y skill `reglas-proyecto` §Estructura: lo que sirve a más de un nicho va al núcleo. ADR-045: el núcleo no
  nombra el rubro, así que la elección se declara con nombres genéricos (`catalog`, `field`) y lo jurídico vive en
  `lib/pack.ts`. ADR-010 (nada se envía solo: la respuesta sigue siendo un borrador editable).
- RO-99 (`docs/brain/reglas/tests.md`): las pruebas que fijan la lista de campos de «Mutuarias» o el resultado del cotejo
  de la muestra van en §4 (`lib/insumos.test.ts:105`, `tests/flujo-escritura.test.ts:125-128`).
- Issue #66, notas: «Hoy el cotejo da por buena una coincidencia parcial de texto: RF-68 lo corrige y su prueba lo
  demuestra» · «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» · «Lo genérico va en
  el núcleo sin términos del rubro (ADR-045)» · «Solo muestras ficticias» · «Pantallas con los componentes existentes, a
  375 px sin desborde». El issue no trae «Respuestas».
- Recepción de la tarea: bloque 2, sin ⚠, sin pedidos hermanos para este bloque. Búsqueda de `→ #66` en las specs de las
  demás tareas: solo RF-71 (de #64, es del bloque 1); nada se deja a RF-68. Las demás specs de la tanda aún no existen.
- Código medido (FA-48), 24-dic-2026:
  - `capabase_core/src/engine/capabase.ts:2109-2178` `compare`: los campos salen siempre de `cfg.fields` (no hay
    elección por ítem de mantenedor). Sin IA busca cada variante con `ntext.includes(...)` sobre el texto normalizado
    (línea 2144), sin mirar qué hay antes o después: «1.111.111-1» se encuentra dentro de «11.111.111-1» y «2.400» dentro
    de «2.400,50».
  - `capabase.ts:2436-2454` `sameValue` privado: en texto da por buena la inclusión en cualquiera de los dos sentidos
    (`b.includes(a) || a.includes(b)`, línea 2451); en una lista de opciones basta con que el texto contenga la raíz
    (línea 2446); una fecha cae en el caso de texto. `variantsOf` (2411-2429) y `enumStem` (2431-2434) son privados.
  - Con IA (líneas 2140-2142) se toma el `found` que devuelve el modelo sin comprobar que esté en el documento.
  - `capabase_core/src/ai/heuristic.ts:35-38` `findField`: sin `aliases` no lee nada (devuelve `null`).
  - `capausuario_nicho_juridico/lib/pack.ts:797-814`: `visto-bueno` coteja 16 campos; `inscripciones-cbr`, 6. El
    mantenedor `mutuarias` (`pack.ts:537-563`) termina en `correoVistoBueno` e `insumosExigidos`.
  - `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx:26`: el estado `unreadable` se muestra
    «No se pudo leer».
  - `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx:336-362` `InsumosExigidosField`: patrón de casillas que
    se repite aquí.
  - Muestras ficticias medidas: `muestras/Operación de ejemplo/Borrador notaría con diferencia - Rojas Muñoz.pdf` no trae
    CAE, ni fecha ni región de la resolución; `Inscripciones CBR ejemplo - Rojas Muñoz.pdf` trae un dato por línea (el
    nombre del deudor termina en fin de línea y la línea siguiente empieza con «RUT Deudor:»).

## 3. Alcance
**SÍ**
- (a) Núcleo: `CompareConfig` admite un `fieldsBy?: { catalog: string; field: string }` opcional. Con él, el cotejo lee
  el ítem del mantenedor `catalog` que el trabajo tiene elegido (`job.selections[catalog]`), en su versión actual, y de
  su campo `field` toma la lista de claves separadas por coma. Se cotejan las claves de `cfg.fields` que estén en esa
  lista, en el orden de `cfg.fields`. Sin `fieldsBy`, sin ítem elegido, con el ítem borrado, con el campo vacío o sin
  ninguna clave válida, se cotejan todas las de `cfg.fields`.
- (a) Núcleo: funciones puras `compareFieldList(value)` y `compareFieldsFor(cfg, value)` en el módulo nuevo
  `capabase_core/src/engine/cotejo.ts`, exportadas también desde `@capabase/core/client` (la pantalla del mantenedor las
  importa del SDK).
- (a) Nicho jurídico: `visto-bueno` pasa a cotejar por omisión los 16 de hoy y, al final y en este orden,
  `credito.cae`, `comprador.regimen`, `comprador2.regimen`, `fiador.nombre`, `fiador.rut`, `fiador.estadoCivil`,
  `fiador.regimen`, `resolucion.fecha` y `resolucion.region` (25 en total, S1). Lleva
  `fieldsBy: { catalog: "mutuarias", field: "datosCotejo" }`.
- (a) Nicho jurídico: el mantenedor «Mutuarias» suma el campo
  `{ key: "datosCotejo", label: "Datos que se cotejan", type: "text", hint: "Si no marcas ninguno, se cotejan todos los de la lista." }`
  justo antes de `insumosExigidos` (S2).
- (a) Pantalla Mantenedores: `datosCotejo` se edita con una casilla por clave del cotejo que lo declara en `fieldsBy`, con
  la etiqueta del campo (`pack.fields`). Se guarda con el botón «Guardar» del formulario, como `insumosExigidos`.
- (b) Núcleo, regla de «completo» para el cotejo sin IA. Se mide sobre el texto normalizado (`normalizeText`), salvo R3,
  que mira los saltos de línea del texto original:
  - **R1** (todo tipo): el carácter justo antes y el justo después de la ocurrencia no son letra ni dígito.
  - **R2** (`rut`, `money`, `number`, `percent`, `date`): además, antes no hay `.` ni `,` precedido de un dígito, y
    después no hay `.`, `,` ni `-` seguido de un dígito.
  - **R3** (`text` y `longtext` cuyo valor mostrado tiene más de una palabra): después de la ocurrencia, el siguiente
    carácter que no es espacio, en la misma línea del texto original, no es letra ni dígito. El fin de línea y el fin del
    texto cuentan como límite.
  - En una lista de opciones (`enum`), la ocurrencia es una palabra entera igual al valor mostrado, al valor guardado o
    a la raíz (`enumStem`) seguida de `a`, `o`, `as` u `os`, y cumple R1.
  - Sin una ocurrencia completa se usa, como hoy, el lector por rótulo (`findField`). Si tampoco hay lectura, el dato
    queda `unreadable` con `found: null`.
- (b) Núcleo, igualdad exacta (reemplaza al `sameValue` privado de `capabase.ts`): un monto, número o porcentaje se compara
  con `equalDecimals`; un RUT, con `cleanRut`; una fecha, con el valor mostrado (`formatDateLong`) o el guardado, tras
  normalizar; un texto, con igualdad tras normalizar, sin inclusión; una opción, con la regla de palabra entera de arriba.
- (b) Núcleo, cotejo con IA: si el `found` del modelo no es igual (regla anterior), queda `mismatch`. Si es igual, queda
  `match` solo si alguna variante del valor esperado aparece completa (R1–R3) en el texto del documento. Si no aparece,
  queda `unreadable` con `found: null`.
- (b) Lo anterior vale para todos los cotejos del pack, también `inscripciones-cbr`: la regla de «calza» es una sola en el
  núcleo.
- (c) Pantalla del cotejo: el estado `unreadable` se muestra «Revísalo tú» (texto literal de RF-68), en la tabla y en las
  tarjetas de móvil. `allMatch` sigue siendo falso si hay al menos un ítem que no es `match`.
- Las pruebas que hoy fijan lo que cambia se ajustan sin perder lo que comprueban (RO-99):
  `capausuario_nicho_juridico/lib/insumos.test.ts:105` (lista de campos de «Mutuarias») y
  `capausuario_nicho_juridico/tests/flujo-escritura.test.ts:125-128` (los no coincidentes del borrador de muestra).

**NO**
- Las validaciones cruzadas entre documentos (RF-64): su `sameValue` exportado de `capabase_core/src/engine/cross-check.ts`
  no se toca.
- Volver a calcular cotejos ya guardados (`job.comparisons`): conservan su estado.
- Cambiar el texto de la respuesta (`approvalText`, `fixedObservations`, el pedido de observaciones a la IA), el resumen
  «N elementos no calzan o no se pudieron leer», «No encontrado» ni el contador «N diferencias» de «Cotejos anteriores».
- Preparar o enviar la respuesta por correo, sus destinatarios y su registro: es RF-70 (bloque 3 de esta tanda · Spec
  §1.14). La tarea #66 es una tanda y su spec de RF-70 aún no existe, así que se cita el bloque.
- Cotejar los papeles del Conservador dentro del informe final, en la misma operación: es RF-71 (bloque 1 de esta tanda ·
  Spec §1.14). Aquí `inscripciones-cbr` solo hereda la regla de «calza».
- Agregar a la lista elegible datos que no estén en la lista por omisión (S1 · P1).
- `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts`: la ruta `POST jobs/:id/compare` no cambia.
- El nicho genérico: no tiene pantalla de cotejo. Lo del núcleo le llega igual.
- Refactor de `compare` fuera de lo que nombra esta spec, migrar los ítems de mantenedor ya guardados (sin el campo valen
  todos) y dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/engine/cotejo.ts` | crear | puras: `compareFieldList`, `compareFieldsFor`, `compareItem` (R1–R3, igualdad exacta, IA comprobada en el texto); ahí pasan `variantsOf` y `enumStem` desde `capabase.ts`; sin imports de Node |
| `capabase_core/src/engine/capabase.ts` | modificar | `compare` usa `compareFieldsFor` con el ítem elegido en `fieldsBy.catalog` y `compareItem` por campo; se quitan `variantsOf`, `enumStem` y el `sameValue` privado |
| `capabase_core/src/types.ts` | modificar | `CompareConfig.fieldsBy?: { catalog: string; field: string }` |
| `capabase_core/src/client.ts` | modificar | reexporta `compareFieldList` y `compareFieldsFor` |
| `capabase_core/test/cotejo.test.ts` | crear | C1–C9 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | lista por omisión de 25 y `fieldsBy` en `visto-bueno`; campo `datosCotejo` en `mutuarias` |
| `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` | crear | C10, C11 y C14 |
| `capausuario_nicho_juridico/lib/insumos.test.ts` | modificar | línea 105: la lista de claves de «Mutuarias» suma `datosCotejo` antes de `insumosExigidos` (C12) |
| `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` | modificar | líneas 125-128: lo no coincidente del borrador de muestra con la lista nueva (C13) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx` | modificar | `unreadable` → «Revísalo tú» (C15) |
| `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx` | modificar | casillas de `datosCotejo` (C16) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066). Aquí no aplica: no toca plantillas.

**Del cambio.** Todos los datos son inventados: «Juan Prueba», RUT `1.111.111-1` y `11.111.111-1`, montos de ejemplo.
Firma de las puras de `capabase_core/src/engine/cotejo.ts`:
`compareFieldList(value: string | undefined): string[]` ·
`compareFieldsFor(cfg: CompareConfig, value: string | undefined): string[]` ·
`compareItem(def: FieldDef, raw: string, text: string, ai?: { found: string | null; quote?: string | null } | null): { found: string | null; quote?: string; status: CompareStatus }`
(`text` es el texto leído del documento, con sus saltos de línea; `ai` ausente o `null` = cotejo sin IA).
**Pack de prueba del núcleo** (C2 y C9): campos `cliente.rut` (`rut`), `precio` y `credito` (`money`, `decimals: 2`),
los tres **sin `aliases`**; el mantenedor `entidades` con un campo de texto `camposCotejo`; una plantilla que lo pide en
`requires` y otra que no lo pide.

- **C1** · Dado `cfg.fields = ["a", "b", "c"]` · Cuando se llama `compareFieldList` y `compareFieldsFor(cfg, v)`, importadas
  desde `../src/client` · Entonces `compareFieldList("b, a,,")` es `["b", "a"]` y `compareFieldList(undefined)` es `[]`.
  `compareFieldsFor` da `["a", "b", "c"]` con `undefined`, con `""` y con `"zzz"`; da `["a", "b"]` con `"b, a"` y da
  `["a"]` con `"a,zzz"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C1 · lista de datos a cotejar y su omisión»
- **C2** · Dado el pack de prueba con el cotejo `vb` (`fields: ["cliente.rut", "precio", "credito"]`,
  `fieldsBy: { catalog: "entidades", field: "camposCotejo" }`) y un trabajo de la plantilla que pide `entidades`, con el
  ítem E elegido y los tres datos aprobados · Cuando E tiene `camposCotejo = "precio"` y se llama
  `app.compare(s, id, "vb", …)` · Entonces `items.map(i => i.key)` es `["precio"]`. Tras `updateCatalogItem` de E con
  `camposCotejo = ""`, el mismo cotejo da `["cliente.rut", "precio", "credito"]`. Un trabajo de la plantilla que no pide
  `entidades`, con los tres datos aprobados, da también los tres.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C2 · el ítem elegido define qué se coteja»
- **C3** · Dado un campo `rut` sin `aliases` y el valor guardado `1111111-1` · Cuando se llama `compareItem` con el texto
  «Comparece don Juan Prueba, cédula número 11.111.111-1.» · Entonces `status` es `"unreadable"` y `found` es `null`.
  Con el texto «Comparece don Juan Prueba, cédula número 1.111.111-1.», `status` es `"match"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C3 · un RUT dentro de otro no calza»
- **C4** · Dado un campo `money` con `decimals: 2`, sin `aliases`, y el valor guardado `2400` · Cuando se llama
  `compareItem` con «Precio 2.400,50 UF.» y con «Precio 12.400,00 UF.» · Entonces las dos veces `status` es `"unreadable"`.
  Con «Precio 2.400,00 UF.», `status` es `"match"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C4 · un monto dentro de otro no calza»
- **C5** · Dado un campo `date` sin `aliases` y el valor guardado `2024-03-05` · Cuando se llama `compareItem` con
  «Resolución de fecha 15 de marzo de 2024.» · Entonces `status` es `"unreadable"`. Con «Resolución de fecha 5 de marzo de
  2024.», `status` es `"match"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C5 · una fecha exige igualdad exacta»
- **C6** · Dado un campo `text` sin `aliases` y el valor guardado `Juan Prueba` · Cuando se llama `compareItem` con
  «Comparece don Juan Prueba Soto, chileno.» · Entonces `status` es `"unreadable"`. Con «Comparece don Juan Prueba,
  chileno.» y con «Deudor: Juan Prueba\nRUT Deudor: 1.111.111-1», `status` es `"match"`. Con el mismo campo y
  `aliases: ["Nombre"]`, el texto «Nombre: Juan Prueba Soto» da `status` `"mismatch"` y `found` `"Juan Prueba Soto"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C6 · un nombre parcial no calza»
- **C7** · Dado un campo `enum` con `options: ["Soltero(a)", "Casado(a)"]`, sin `aliases`, y el valor guardado `Soltero(a)` ·
  Cuando se llama `compareItem` con «doña Ana Prueba, soltera, empleada.» · Entonces `status` es `"match"` y `found` es
  `"soltera"`. Con «estado civil: soltería declarada.», `status` no es `"match"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C7 · una opción calza solo como palabra entera»
- **C8** · Dado un campo `text` con el valor `Juan Prueba` y un campo `rut` con el valor `1111111-1` · Cuando se llama
  `compareItem` con lo que devolvería la IA (`ai`) · Entonces:
  - `ai.found = "Juan Prueba Soto"` da `"mismatch"`, y `ai.found = "Prueba"` también da `"mismatch"`;
  - `ai.found = "Juan Prueba"` con el texto «Comparece don Juan Prueba Soto.» da `"unreadable"` con `found: null`;
  - `ai.found = "Juan Prueba"` con «Comparece don Juan Prueba, chileno.» da `"match"`;
  - para el RUT, `ai.found = "1.111.111-1"` con el texto «número 11.111.111-1» da `"unreadable"`.
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C8 · lo que dice la IA se comprueba en el documento»
- **C9** · Dado un trabajo de la plantilla que no pide `entidades`, con `cliente.rut = 1111111-1`, `precio = 2400` y
  `credito = 821.25` aprobados, sin IA (`gateway.configured` falso) · Cuando se coteja `vb` con el texto «RUT
  11.111.111-1. Precio 2.400,00 UF. Crédito 821,25 UF.» · Entonces `cliente.rut` es `"unreadable"`, `precio` y `credito`
  son `"match"`, `allMatch` es `false`, y `reply` no es el `approvalText` y contiene «no permite leer este dato».
  · **Verifica:** `capabase_core/test/cotejo.test.ts` › «C9 · lo no comprobado nunca da visto bueno»
- **C10** · Dado el pack del nicho jurídico · Cuando se lee `pack.compare` · Entonces el `fields` de `visto-bueno` es,
  exactamente y en orden: `comprador.nombre`, `comprador.rut`, `comprador.estadoCivil`, `comprador2.nombre`,
  `comprador2.rut`, `comprador2.estadoCivil`, `vendedor.rut`, `inmueble.rol`, `precio`, `ahorro`, `subsidio.total`,
  `credito.monto`, `credito.plazo`, `credito.tasa`, `credito.dividendo`, `resolucion.numero`, `credito.cae`,
  `comprador.regimen`, `comprador2.regimen`, `fiador.nombre`, `fiador.rut`, `fiador.estadoCivil`, `fiador.regimen`,
  `resolucion.fecha`, `resolucion.region`. Cada una existe en `pack.fields`. Su `fieldsBy` es
  `{ catalog: "mutuarias", field: "datosCotejo" }`. `inscripciones-cbr` conserva sus 6 campos y no tiene `fieldsBy`. En
  `mutuarias`, el campo `datosCotejo` es igual a
  `{ key: "datosCotejo", label: "Datos que se cotejan", type: "text", hint: "Si no marcas ninguno, se cotejan todos los de la lista." }`
  y va justo antes de `insumosExigidos`.
  · **Verifica:** `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` › «C10 · lista por omisión y campo de la mutuaria»
- **C11** · Dado una operación de la muestra ficticia con datos aprobados (como en `tests/flujo-escritura.test.ts`) y su
  mutuaria actualizada con `datosCotejo = "comprador.rut,precio"` · Cuando se llama
  `app.compare(s, id, "visto-bueno", …)` con el borrador de muestra · Entonces `items.map(i => i.key)` es
  `["comprador.rut", "precio"]` y los dos son `"match"`. Tras dejar `datosCotejo = ""`, `items` trae `comprador.nombre` y
  `credito.monto`, y toda clave de `items` está en la lista de C10.
  · **Verifica:** `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` › «C11 · la mutuaria de la operación elige los datos»
- **C12** · Dado el pack del nicho jurídico · Cuando corre la prueba existente «C19 · Mutuarias trae el campo de insumos
  exigidos» · Entonces pasa con la lista `["nombre", "rut", "domicilio", "representante", "representanteRut", "personeria",
  "correoVistoBueno", "datosCotejo", "insumosExigidos"]`, y `campos.at(-1)` sigue siendo el de `insumosExigidos`.
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C19 · Mutuarias trae el campo de insumos exigidos»
- **C13** · Dado la muestra ficticia `Borrador notaría con diferencia - Rojas Muñoz.pdf` y la lista por omisión de C10 ·
  Cuando corre la prueba existente de `tests/flujo-escritura.test.ts` · Entonces lo comprueba así:
  - de los ítems cuya clave está entre los 16 de hoy, el único que no es `"match"` es `credito.monto`;
  - todo otro ítem que no es `"match"` es una de las 9 claves nuevas y su estado es `"unreadable"`;
  - `reply` contiene `debe decir "1.650,00"`.
  `tests/informe-final.test.ts` (cotejo `inscripciones-cbr`, con sus 4 `"match"` y `credito.monto` como única diferencia)
  y «C12» y «C13» de `lib/segundo-comprador.test.ts` pasan sin cambios.
  · **Verifica:** `capausuario_nicho_juridico/tests/flujo-escritura.test.ts`, `capausuario_nicho_juridico/tests/informe-final.test.ts` y `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` en verde
- **C14** · Dado la operación de C11 con su mutuaria sin `datosCotejo` y un borrador de texto armado en la prueba con el
  nombre aprobado del comprador sin su última palabra, seguido de «, chilena», y con su RUT aprobado escrito con un dígito
  más delante · Cuando se coteja `visto-bueno` · Entonces `comprador.nombre` y `comprador.rut` no son `"match"` y
  `allMatch` es `false`.
  · **Verifica:** `capausuario_nicho_juridico/tests/cotejo-por-mutuaria.test.ts` › «C14 · una coincidencia parcial ya no calza»
- **C15** · Dado la pantalla del cotejo · Cuando se busca el texto del estado `unreadable` · Entonces
  `rg -n -g '!.fabrica' 'Revísalo tú' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'` da 1
  línea, la de `unreadable` en `STATUS_UI`, y
  `rg -c -g '!.fabrica' '"No se pudo leer"' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  no da nada (sale con 1). Hoy la primera no da nada y la segunda da 1 (línea 26). Se verifica con búsquedas de texto
  porque el nicho no tiene pruebas de componentes (`*.test.tsx`); la tabla y las tarjetas usan el mismo `STATUS_UI`.
  · **Verifica:** las dos búsquedas citadas en este criterio
- **C16** · Dado la pantalla Mantenedores · Cuando se buscan las casillas de `datosCotejo` · Entonces:
  - `rg -n -g '!.fabrica' 'fieldsBy' 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'` da al menos 1 línea;
  - `rg -n -g '!.fabrica' 'compareFieldList' 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'` da al menos
    1 línea, y su import viene de `@capabase/core/client`;
  - el grupo de casillas de `datosCotejo` tiene el mismo marcado que el de `insumosExigidos` (`page.tsx:340-358` de hoy),
    sea con un componente propio o con uno que compartan los dos: `role="group"` con `aria-label={field.label}`, la
    rejilla `grid gap-2 sm:grid-cols-2`, una `Checkbox` por clave con su `Label htmlFor` (con `min-h-11 sm:min-h-0` y
    `break-words`, así a 375 px no desborda), `disabled` en solo lectura y la ayuda `field.hint` debajo;
  - `rg -c -g '!.fabrica' 'Guardando…' 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'` sigue en 1. Marcar
    no llama al servidor: se guarda con el botón del formulario, que ya cumple la Regla D, y un error se muestra en su
    `Alert`.
  · **Verifica:** las tres búsquedas citadas en este criterio y la lectura del componente (no hay pruebas de componentes
  en el nicho)

## 6. Riesgos y supuestos
- **Riesgo de datos:** no hay escrituras nuevas ni irreversibles. El cotejo sigue agregando su resultado a
  `job.comparisons` con su línea «cotejo» en la historia del trabajo (`capabase.ts:2176`, ya existe). El campo nuevo de la
  mutuaria se guarda con `updateCatalogItem`, que crea versión, como hoy. No hay orquestador ni correo.
- **Riesgo de producto:** con la regla nueva, más datos quedan «Revísalo tú» en un borrador en prosa sin IA. Por ejemplo,
  un nombre seguido de «y» en la misma línea («don Juan Prueba y doña…») no cumple R3. Es la salida segura que pide RF-68
  (nunca coincidente).
- **Seguridad:** ninguna ruta nueva. `compare` sigue exigiendo cuenta activa y rol editor (`capabase.ts:2110-2111`). El
  ítem del mantenedor se lee del trabajo de la misma empresa (`catalogItems(job.orgId)`).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/**` (`riesgo.reglas_proyecto` de `factory.config.json`:
  «motor común») y la skill `reglas-proyecto` §revisor-riesgo. Nada de esta spec lo baja.
- **S1** · La lista por omisión, según cómo se lee RF-68 (supuesto más simple, issue #66 notas). «Los actuales» son los
  16 de hoy (`pack.ts:802`). «CAE» es `credito.cae`. «Régimen» es el de cada persona del cotejo (`comprador.regimen`,
  `comprador2.regimen`, `fiador.regimen`). «Segundo comprador» ya está en los actuales; suma su régimen, y C13 de
  `segundo-comprador.test.ts` exige el par. «Fiador» es lo mismo que se coteja del comprador: nombre, RUT y estado civil.
  «Fecha y región de la resolución» son `resolucion.fecha` y `resolucion.region`. La mutuaria elige solo dentro de esa
  lista (P1).
- **S2** · Rótulo «Datos que se cotejan» y ayuda «Si no marcas ninguno, se cotejan todos los de la lista.». La Spec no los
  fija, y siguen el patrón de RF-63 («Si no marcas ninguno, se exige la ODE.»).
- **S3** · La elección se lee del ítem actual de la mutuaria, no de la foto congelada al aprobar (`selectionSnapshots`).
  Es configuración, no un dato de la escritura. Así un cambio en el mantenedor rige desde el próximo cotejo.
- **S4** · «Completo y en su contexto» se mide con R1–R3 y, con IA, comprobando el valor en el texto. Es la lectura más
  simple que se puede verificar sin leer al modo humano. La Spec no define «contexto» con más detalle.
- **S5** · Un campo sin valor aprobado no se coteja ni se lista, como hoy (`capabase.ts:2125`).

## 7. Preguntas abiertas
- P1 · ¿Una mutuaria puede agregar al cotejo datos fuera de la lista por omisión de RF-68, o solo elegir dentro de ella?
  · **Bloquea:** no · **Se resuelve con:** Spec §1.14 RF-68 («Cada mutuaria define qué datos se cotejan») y, mientras
  tanto, S1 (solo dentro de la lista).
- P2 · ¿Las 9 claves de la lista por omisión (S1) son las que el abogado entiende por «régimen» y «fiador»?
  · **Bloquea:** no · **Se resuelve con:** Spec §1.14 RF-68 y `capa_estructura_sass/06-plan-cierre-tandas.md` §5 D («qué
  revisa en el visto bueno»).

## 8. Fuera de la Spec
- Nada del issue queda fuera para este bloque: «coincidencia parcial de texto» es RF-68 (b), y «Pantallas con los
  componentes existentes, a 375 px sin desborde» va en C16.
