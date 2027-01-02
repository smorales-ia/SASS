# Spec · tarea 152 · Tope de llamadas en el cotejo con IA de documentos muy grandes (#108)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #152

## 1. Objetivo
El cotejo del núcleo (`capabase_core`, `compareRead`) deja de hacer una llamada pagada por cada parte de 60.000
caracteres sin tope: coteja con IA como máximo `LLM_COTEJO_MAX_PARTES` partes (10 por omisión), y lo que no encontró en
ellas lo coteja el lector local sobre el texto completo, con una marca en el resultado. Sirve a los dos nichos antes de
configurar una clave de IA en producción; la pantalla no cambia. Además fija con una prueba que la lectura de un
documento que no cabe en el modelo cae al lector local con su aviso (hoy ya pasa, no hay prueba).

## 2. Contexto (fuentes)
- **RF-68** (Spec §1.14) · un dato «calza» solo si aparece completo y en su contexto; lo que no se puede comprobar queda
  «Revísalo tú» (`unreadable`), nunca como coincidente. La regla única es `compareItem`
  (`capabase_core/src/engine/cotejo.ts:20-47`): con `ai` = `null` coteja el lector local sobre el texto.
- **RF-65** (Spec §1.13) · cada dato leído guarda su origen: en la lectura, uno del lector local queda con origen
  `heuristic` (`capabase_core/src/engine/capabase.ts:3055-3058`). Aplica al punto 4 (C8), no al cotejo.
- **ADR-013** · el lector local «sirve de respaldo si la IA falla»; la interfaz nunca nombra modelos ni proveedores.
- **RO-130** (`docs/brain/reglas/capa-servidor.md`) · un bucle de llamadas a la IA dentro de un trabajo de la cola llama
  a `seguirEnCurso` antes de cada una (el cotejo del cierre, `capabase.ts:3392`, corre en la cola).
- **RN-12** · RO-86 · solo datos inventados en las pruebas.
- **Issue #152** «Qué se pide» 1–4 (pedido del responsable): fija el tope, su validación como `parseMaxTokens`
  (`capabase_core/src/ai/gateway.ts:86-91`), el respaldo al lector local, la documentación y la revisión de la lectura.
  La Spec no tiene una RF del gateway ni del costo de la IA (ver §8).
- Premisa medida (FA-48), las citas del issue son exactas: partes de `MAX_CHARS_PER_PART = 60_000`
  (`capabase_core/src/ai/lectura.ts:8`; la recepción buscó «60000» y el número lleva `_`); bucle sin tope en
  `capabase.ts:4002-4020`; 25 MB en `capabase.ts:479`; cierre en `capabase.ts:3392`; `docsXml` junta las partes en un
  mensaje en `capabase_core/src/ai/prompts.ts:23-31`. Hoy un dato no hallado en ninguna parte queda `unreadable` sin
  pasar por el lector local (spec #108 C10, `capabase_core/test/lectura-ia.test.ts` › «C10 · …»).
- Sin ⚠ en el mapa para RF-65 ni RF-68. Sin adjuntos. Sin pedidos hermanos; ninguna spec deja nada a #152 (Grep `→ #152`
  sin resultados).

## 3. Alcance
**SÍ**
- `LLM_COTEJO_MAX_PARTES` fija cuántas partes de un documento coteja la IA como máximo: entero positivo, con espacios
  alrededor admitidos; ausente, vacío o inválido (no solo dígitos, `0`, negativo, decimal) vale **10** (S1). Se lee del
  entorno al crear el `Capabase` o en cada cotejo, nunca al cargar el módulo (para que la prueba la fije con
  `vi.stubEnv`).
- Un documento con más partes que el tope: la IA coteja solo las partes 1 a N, en orden, cada una pidiendo solo lo que
  las anteriores no encontraron (como hoy). Los datos que siguen pendientes tras la parte N se cotejan con el lector
  local sobre el texto completo (`compareItem` con `ai` = `null`); los hallados por la IA siguen su camino de hoy (S2).
- Si en ese caso quedó al menos un dato pendiente que cotejó el lector local, el resultado (`CompareResult`) trae
  `localReader: "size"`; en cualquier otro caso el resultado no trae la propiedad `localReader` (S3).
- Un documento con partes dentro del tope, uno de una sola parte, una falla de una llamada y el cotejo sin clave quedan
  como hoy, sin `localReader` (S4).
- La lectura (`extractFields`) de un documento que el proveedor rechaza por tamaño (4xx) cae al lector local con la nota
  «La lectura con IA falló; se usó el lector local. Revisa con más cuidado.»: hoy ya pasa (S5); entra una prueba que lo fija.
- `docs/brain/despliegue.md` documenta `LLM_COTEJO_MAX_PARTES`, su valor por omisión y el costo (una llamada de máxima
  precisión por parte cotejada).

**NO**
- Cualquier pantalla (`visto-bueno/page.tsx`, `informe-final/page.tsx`) o texto visible nuevo: mostrar la marca pide un
  texto literal que no existe (§7 P1).
- Marcar con `localReader` el cotejo que cae al lector local por una falla de la IA (hoy sin marca, §7 P2).
- Poner tope o partir la lectura (`extractionMessages`) o el borrador (`draftMessages`): siguen mandando el documento
  entero en un mensaje.
- Cambiar `compareItem` (`cotejo.ts`), el lector local (`ai/heuristic.ts`), `MAX_CHARS_PER_PART`, el límite de 25 MB
  (`maxFileBytes`), los reintentos del gateway ni `LLM_MAX_TOKENS` (C1 de #108 sigue en verde).
- Cotejar partes en paralelo, o rescatar lo completo de una parte cortada.
- Partir o limitar los documentos que van como imagen o PDF adjunto (`vision`).
- Cambiar `capabase_core/README.md`, `capabase_core/docs/CONTRATO-UI.md` (remite a `src/types.ts`), los README de los
  nichos, `ARQUITECTURA.md` ni ADR-013.
- Crear un `.env*` (skill `stack-app` §Doppler).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/engine/capabase.ts` | modificar | `compareRead`: tope de partes, lector local para lo pendiente tras la parte N y `localReader: "size"`; el comentario de `capabase.ts:4006-4007` |
| `capabase_core/src/ai/lectura.ts` | modificar | valor por omisión 10 y lectura y validación de `LLM_COTEJO_MAX_PARTES` (función pura), si el constructor la pone aquí |
| `capabase_core/src/ai/gateway.ts` | modificar (opcional) | solo si generaliza `parseMaxTokens` en un validador de entero positivo con su valor por omisión que usen los dos; `LLM_MAX_TOKENS` no cambia |
| `capabase_core/src/types.ts` | modificar | `CompareResult.localReader?: "size"` con su comentario |
| `capabase_core/test/cotejo-tope.test.ts` | crear | pruebas C1..C8 con gateway doble o `fetch` simulado, sin red |
| `docs/brain/despliegue.md` | modificar | fila de `LLM_COTEJO_MAX_PARTES` (valor por omisión y costo) en la tabla de variables |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 152`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/152/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio.** Armado común (el de `capabase_core/test/lectura-ia.test.ts`, copiado, no importado): pack con el
cotejo `vb`, `MemoryStore`, carpeta temporal, datos inventados; campos `precio` (money, 2 decimales) aprobado en `2400`
y `cliente.rut` (rut) aprobado en `11.111.111-1`; cotejo con `app.compare(session, jobId, "vb", { name: "borrador.txt",
data })`. **D12** = texto de 720.000 caracteres en líneas de 100 (99 caracteres y el salto; `splitText` lo parte en 12
partes) cuyos últimos 100 caracteres terminan en «Precio: 2.400,00 UF» y que no trae ese texto en otro lugar. **Doble de
cotejo** = gateway `configured: true` que en cada llamada JSON con «Datos a buscar» devuelve `found` «2.400,00 UF» para
`precio` solo si su mensaje contiene «Precio: 2.400,00 UF», `found` «11.111.111-1» para `cliente.rut` solo si contiene
«RUT 11.111.111-1», y `null` si no (`quote: null`); a la lectura inicial responde `{"fields": {}}` y a la llamada de texto
del correo, «Correo de prueba.». «Llamadas de cotejo» = las llamadas JSON con «Datos a buscar».

- **C1** · Dado `LLM_COTEJO_MAX_PARTES` sin definir, `precio` aprobado, el doble de cotejo y el documento D12 · Cuando se
  llama `app.compare(…)` · Entonces hubo exactamente 10 llamadas de cotejo, sus bloques `<documento …>` traen
  `parte="1 de 12"` … `parte="10 de 12"` en ese orden, ninguna contiene «Precio: 2.400,00 UF», el ítem `precio` queda
  `status: "match"` (lo halló el lector local en el texto completo) y el resultado trae `localReader: "size"`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C1 · por omisión la IA coteja 10 partes y el lector local el resto»
- **C2** · Dado el caso de C1 con `vi.stubEnv("LLM_COTEJO_MAX_PARTES", v)` antes de crear el `Capabase` · Cuando se llama
  `app.compare(…)` para cada `v` · Entonces el número de llamadas de cotejo es 3 con `v = "3"`, 4 con `" 4 "`, y 10 con
  `v` sin definir, `""`, `"abc"`, `"0"`, `"-5"` y `"2.5"`; en todos, `precio` queda `match` y el resultado trae
  `localReader: "size"`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS»
- **C3** · Dado `LLM_COTEJO_MAX_PARTES` sin definir, `cliente.rut` y `precio` aprobados, el doble de cotejo y un documento
  como D12 (720.000 caracteres o más, más de 10 partes) que trae «RUT 11.111.111-1» en sus primeros 1.000 caracteres y
  «Precio: 2.400,00 UF» solo en sus últimos 100 · Cuando se llama `app.compare(…)` · Entonces hubo exactamente 10
  llamadas de cotejo, la primera pide en «Datos a buscar» las claves `cliente.rut` y `precio` y las otras 9 solo
  `precio`, `cliente.rut` y `precio` quedan `match`, y el resultado trae `localReader: "size"`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C3 · lo hallado por la IA no pasa al lector local»
- **C4** · Dado el caso de C1 con un documento de 720.000 caracteres en líneas de 100 que no trae «Precio: 2.400,00 UF»
  ni otra forma del precio · Cuando se llama `app.compare(…)` · Entonces hubo exactamente 10 llamadas de cotejo,
  `precio` queda `unreadable` (RF-68: nunca como coincidente) y el resultado trae `localReader: "size"`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C4 · lo que el lector local tampoco halla queda para revisar»
- **C5** · Dado `precio` aprobado y el doble de cotejo · Cuando se llama `app.compare(…)` en tres casos: (a) un documento
  de 120.000 caracteres en líneas de 100 sin el precio y `LLM_COTEJO_MAX_PARTES` sin definir; (b) un documento de
  720.000 caracteres con «Precio: 2.400,00 UF» solo en sus primeros 100 y la variable sin definir; (c) D12 con
  `LLM_COTEJO_MAX_PARTES` = `"12"` · Entonces (a) hubo 2 llamadas de cotejo y `precio` queda `unreadable`; (b) hubo 1
  llamada y `precio` queda `match`; (c) hubo 12 llamadas y `precio` queda `match`; y en los tres el resultado no tiene la
  propiedad `localReader`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C5 · dentro del tope el cotejo queda como hoy y sin marca»
- **C6** · Dado el caso de C1 con un doble de cotejo que rechaza su 2.ª llamada de cotejo con
  `new Error("El servicio de IA respondió 400")` · Cuando se llama `app.compare(…)` · Entonces hubo exactamente 2
  llamadas de cotejo, `precio` queda `match` (lector local sobre el texto completo, como hoy) y el resultado no tiene la
  propiedad `localReader`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C6 · una falla de la IA sigue como hoy y sin marca de tamaño»
- **C7** · Dado `gatewayFromEnv({ LLM_MODEL: "modelo-prueba" })` (sin `LLM_API_KEY`, `configured: false`), `fetch`
  espiado con `vi.stubGlobal`, `precio` aprobado y el documento D12 · Cuando se llama `app.compare(…)` · Entonces `fetch`
  no se llamó, `precio` queda `match` y el resultado no tiene la propiedad `localReader`
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C7 · sin clave, el lector local como hoy»
- **C8** · Dado un pack con los campos de texto `a`, `b` y `c` (rótulos «Dato A», «Dato B», «Dato C»), un archivo
  `orden.txt` de 720.000 caracteres o más que empieza con «Dato A: uno.\nDato B: dos.\nDato C: tres.» seguido de líneas de
  relleno, un `OpenAICompatibleGateway` real (`apiKey` «clave-de-prueba», `model` «modelo-prueba») y un `fetch` simulado
  que responde con status `s` y `{"error":{"message":"This model's maximum context length is 200000 tokens."}}` ·
  Cuando se procesa la operación hasta `pendiente_revision`, con `s` = 400 y con `s` = 413 · Entonces en cada caso la
  operación llega a `pendiente_revision` (no a `error_extraccion`), `fetch` se llamó 1 sola vez y `a`, `b` y `c` quedan
  con `origin: "heuristic"` y `note` «La lectura con IA falló; se usó el lector local. Revisa con más cuidado.»
  · **Verifica:** `capabase_core/test/cotejo-tope.test.ts` › «C8 · la lectura de un documento que no cabe cae al lector local con su aviso»
- **C9** · Dado `docs/brain/despliegue.md` tras el cambio · Cuando se corre
  `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` · Entonces imprime al menos una línea, y una de ellas
  contiene también `10`, `60.000` y la palabra «costo» (hoy no imprime nada)
  · **Verifica:** el comando y la salida descrita (documentación: no se prueba con vitest)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado alto:** `capabase_core/src/engine/capabase.ts` está en `capabase_core/src/engine/**` (skill
  `reglas-proyecto` §Qué mira cada agente) y `capabase_core/src/ai/lectura.ts` (y `gateway.ts` si se toca) en
  `capabase_core/src/ai/**` (`riesgo.reglas_proyecto` de `factory.config.json`: «lector local y lectura con IA de todos
  los SaaS»). `types.ts`, el test y `despliegue.md` solos serían bajo. Nada lo sube más: no toca `.env*`, `.claude/`,
  `.github/` ni la configuración del despliegue.
- **Riesgo · datos:** sin escrituras nuevas en la base ni en un orquestador: `localReader` viaja dentro del
  `CompareResult` que el cotejo ya guarda en `job.comparisons` con el `patchJob` de hoy (`capabase.ts:3839` en adelante),
  y solo cuando se dispara (los cotejos viejos no cambian). Ninguna escritura irreversible; en las pruebas no hay red.
- **Riesgo · costo:** con el tope, un documento cuesta como máximo N llamadas de máxima precisión en el cotejo (10 por
  omisión) más la llamada del correo de observaciones, en vez de una por parte (unas 437 con 25 MB según el issue). Un
  tope bajo hace que más datos los coteje el lector local, que no lee tablas en columnas ni escaneados (ADR-013
  «Consecuencias»): se sube en el panel de Railway (no es secreto; skill `stack-app` §Lo propio).
- **Riesgo · calidad:** lo que el lector local da por `match` pasa la misma regla de RF-68 que hoy (`compareItem`); un
  RUT o una opción que solo halla el lector por rótulo queda `unreadable` (`cotejo.ts:43-45`).
- **S1 ·** 10 partes por omisión (≈600.000 caracteres) y la validación como `parseMaxTokens` salen del issue #152 «Qué se
  pide» 1; las cifras de costo (≈US$26 por cotejo con 25 MB) son estimaciones del issue, no medidas, y no deciden nada
  de esta spec.
- **S2 ·** «lo que no se encuentra en esas partes» (issue punto 2) = los datos que siguen pendientes tras la parte N; solo
  ellos pasan por `compareItem` sin IA. Un documento de N partes o menos queda como hoy: lo no hallado en ninguna parte
  queda `unreadable` sin lector local (spec #108 C10 sigue en verde), porque la IA sí vio todo el texto.
- **S3 ·** el «aviso en el resultado» (issue punto 2) es un dato del resultado, `localReader: "size"`, y no un texto de
  pantalla: ni la Spec ni el núcleo tienen un texto para «se usó el lector local por el tamaño», y un mensaje no se
  inventa (skill `reglas-proyecto` §Mensajes). Se pone solo si el lector local se usó de verdad (quedó algún pendiente).
- **S4 ·** si una llamada de una parte falla (también cortada o rechazada por el proveedor), el cotejo sigue como hoy:
  el lector local coteja todo el texto y el resultado no trae `localReader` (`capabase.ts:4022-4026`; spec #108 §3). Un
  `CancelError` (RO-130) se sigue lanzando.
- **S5 ·** punto 4 del issue, medido en el código: un documento que no cabe en el modelo recibe un 4xx del proveedor →
  `ProviderStatusError` sin reintento (`gateway.ts:159-172` y `184`) → `extractFields` usa el lector local para todos los
  datos con la nota de hoy (`capabase.ts:3011-3027` y `3064-3065`); un 5xx o un tiempo agotado hacen lo mismo tras 3
  intentos. No hace falta código: C8 lo fija. Un proveedor que recortara la entrada en silencio y respondiera bien no se
  detecta (fuera de alcance).
- **S6 ·** el cotejo del cierre (`capabase.ts:3392`) usa el mismo `compareRead`: el tope vale por documento también ahí,
  y `seguirEnCurso` se sigue llamando antes de cada llamada de parte (RO-130), ahora como máximo N veces.
- **S7 ·** la marca se llama `localReader` (código en inglés, skill `reglas-proyecto` §Reglas) y es opcional en el tipo:
  las pruebas y pantallas que hoy comparan un `CompareResult` no cambian.

## 7. Preguntas abiertas
- P1 · ¿La pantalla de visto bueno debe mostrar que parte del cotejo lo hizo el lector local por el tamaño, y con qué
  texto literal? Hoy la marca queda solo en el resultado (S3) · **Bloquea:** no · **Se resuelve con:** Spec RF-68 (no
  trae texto para esto) y skill `reglas-proyecto` §Mensajes; iría en otro pedido con el texto dado por el responsable.
- P2 · ¿El cotejo que cae al lector local por una falla de la IA (hoy sin marca) debe llevar también una marca, p. ej.
  `localReader: "error"`? · **Bloquea:** no · **Se resuelve con:** issue #152 punto 2 (solo pide el aviso por tamaño);
  queda como hoy (S4).

## 8. Fuera de la Spec
- La Spec no tiene una RF del gateway de IA ni de su costo: el tope de partes, su variable y la marca `localReader`
  salen del issue #152 (pedido del responsable, pendiente 1 del PR #138) y de ADR-013 (lector local de respaldo). Entran
  al alcance como ajuste del núcleo; convendría una línea en la Spec sobre el tope de costo de la IA (se anota para el
  responsable en la captura de esta etapa).
- Las cifras del issue (≈437 llamadas y ≈US$26 por cotejo con un archivo de 25 MB) son estimaciones: la spec no las
  mide ni las fija en un criterio.
