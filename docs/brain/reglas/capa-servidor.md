# Reglas de la capa de servidor del núcleo

Las lee el revisor de seguridad cuando el diff toca `capabase_core/src/api/**`, `src/store/**`, un módulo del motor
que responde a una ruta o el lector del núcleo (`src/ai/**`, `src/ingreso/**`). Numeración: la de `comandos.md`.

- **RO-106 · Los tres almacenes cumplen el mismo contrato:** `MemoryStore`, `FileStore` y `PostgresStore` responden
  igual a la misma operación. Hoy no: `MemoryStore.insert` sobrescribe un id repetido
  (`capabase_core/src/store/file-store.ts:143`) y los otros dos lanzan «Duplicado». Mientras no lo cierre una prueba de
  contrato que corra los tres, la unicidad o la idempotencia no se apoya en que `insert` falle: se arma con un id
  determinista y una lectura que confirma, y su prueba corre en los tres almacenes. Una spec no da por hecho «lanza
  Duplicado» sin citar el almacén. Síntoma: contadores, idempotencia y unicidad resueltos a mano módulo por módulo en
  #18; la spec de #22 asumió «Duplicado» en los tres. Desde 2026-12-08, #18 · #22.
- **RO-110 · Todo cuerpo que llega de internet se acota antes de leerlo** con un lector con tope de
  `capabase_core/src/api/handler.ts` (sobre `bytesConTope`, `exigirLargo` primero; nunca `formData()`, `req.text()` ni
  `arrayBuffer()` directos): 413 sin leer de más. Lo verifica `capabase_core/test/topes-cuerpo.test.ts` (una ruta de
  archivo nueva suma su caso ahí). Resto conocido: `body()` sin tope en las rutas con sesión (issue pedido
  `api/json-publico-sin-tope`) y `jobs/:id/files`, `jobs/:id/closing/files` y `jobs/:id/compare` exigen el rol después
  del tope (issue pedido `api/rol-despues-del-tope`). Desde 2026-12-08, #18 · #22 · #63 · #46.
- **RO-118 · Sesión y rol en cada ruta del handler:** toda ruta nueva tiene su fila en `RUTAS`
  (`capabase_core/src/api/rutas.ts`), pública o con sesión, y su caso de aislamiento; una pública nueva sin fila falla al
  arrancar. El rol se exige (`app.requireRole`) antes de buscar o escribir: un rol sin permiso no dispara ninguna
  escritura antes de su 403, y lo ajeno responde 404 igual que lo inexistente (RN-01). La sesión de soporte es lector:
  `requireRole(s, "admin")` ya la deja fuera, también en GET. Bloquear todo lo que no es GET no basta para solo lectura:
  las GET que entregan todo (exportar, bitácora) exigen rol. Una ruta pública que pasa a escribir en la base entra en la
  comprobación CSRF, y una prueba que mute con cookie manda la cabecera `Origin` para ejercitarla. Una ruta inexistente
  responde 401 antes que 404 (el handler pide sesión primero). La pantalla no decide permisos: los decide el servidor.
  Síntoma: el revisor de seguridad buscó esta regla y no existía en #18, #22 y #27. Desde 2026-12-08, #18 · #22 · #27.
- **RO-122 · Una escritura irreversible en una pasarela deja su rastro en la base:** anular, cancelar o reembolsar en
  un proveedor de cobro deja, en el mismo flujo, una marca o un evento propio en la base (la suscripción, el intento o
  `eventos_cobro`) que diga qué se hizo, en qué pasarela y sobre qué id, también cuando no había un intento que marcar.
  Cada marca que omite o recuerda una escritura así dice qué transición la lee y cuál la limpia (skill
  `plataforma-datos` §Estados de la cuenta). Síntoma: en #63 una marca de «cancelada en la pasarela» no decía quién la
  leía ni quién la limpiaba (dos vueltas del aprobador en el bloque 3); en #65 contratar un plan manual anulaba en la
  pasarela sin rastro propio; en #123 `marcarAnulado` (`capabase_core/src/cobro/contratar.ts`) solo marca intentos, así
  que una suscripción viva sin intento se anula sin dejar marca. Desde 2026-12-30, #22 · #63 · #65 · #92 · #123.
- **RO-123 · Una expresión regular del núcleo toma su patrón del pack y no se cuelga con el texto del usuario:** el
  patrón sale solo de los rótulos y alias del pack, escapados con `aliasRegex` (`capabase_core/src/ai/heuristic.ts`),
  y un alias vacío se filtra antes, porque vacío calza con todo; el texto del documento subido es solo el sujeto, nunca
  el patrón. La que corre sobre ese texto va anclada, sin dos cuantificadores que puedan repartirse el mismo tramo, y
  un bucle global avanza con un calce vacío. Síntoma: en #65 una vuelta sumó el rótulo del campo a un patrón y hubo que
  volver a trazar su origen hasta el pack; en #94 el lector local armó regex desde los alias del pack y una nueva sobre
  el texto subido (`EXTENDED_LABEL`), revisadas a mano en las dos vueltas. Desde 2027-01-01, #65 · #94.
- **RO-128 · Una marca que cambia la confirmación de un dato vale en cada lugar del núcleo que la calcula:**
  `requiresConfirmation` se calcula al leer (`extractFields`), otra vez al revisar (`reviewFields`) y al cambiar la
  matriz (`confirmacionesPorMatriz`), los tres en `capabase_core/src/engine/capabase.ts`. Una marca nueva de `FieldDef`
  que la cambia (p. ej. `blankOk`) va en un ayudante único que usan los tres (hoy `vacioOpcional`); la spec los lista
  con `grep -n "requiresConfirmation =" capabase_core/src/engine/capabase.ts` y pone un criterio que pase por la
  revisión, no solo por la lectura. Síntoma: en #96 `blankOk` se aplicó al leer y no al revisar, así que un vacío
  opcional volvía a pedir confirmación al guardar otro dato (vuelta 1 del aprobador); la mezcla con #95 sumó el tercer
  sitio. Causa: la spec nombraba «el cálculo de requiresConfirmation» como si fuera uno. Desde 2027-01-01, #96.
- **RO-130 · Un trabajo de la cola que encadena varias llamadas lentas renueva su toma y mira la cancelación entre
  una y otra:** la toma vence a los 15 min sin renovar (`PLAZO_TOMA_MS`, `capabase_core/src/cola/cola.ts`) y `step()`
  solo la renueva entre pasos. Un bucle de llamadas a la IA u otro servicio dentro de un paso llama antes de cada una a
  `seguirEnCurso` (`capabase_core/src/engine/capabase.ts`, por `beforeAsk` de `src/ai/lectura.ts`), que renueva la toma
  con `cola.renovar` y corta con `CancelError` si el trabajo se canceló o ya no es suyo. Ese corte va fuera del `try`
  que convierte una falla de la llamada en otro intento o en el lector local, y fuera de la cola (API pública) no actúa.
  La spec que convierte una llamada en varias dice cómo renueva la toma y qué pasa si se cancela a mitad. Síntoma: en
  #108 la lectura por grupos y el cotejo por partes podían pasar los 15 min: la cola retomaba el trabajo, la lectura se
  pagaba dos veces y un documento cancelado seguía llamando al proveedor (vuelta 1 del aprobador). Desde 2027-01-01,
  #108.
