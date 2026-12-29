# Reglas de la capa de servidor del núcleo

Las lee el revisor de seguridad cuando el diff toca `capabase_core/src/api/**`, `src/store/**` o un módulo del motor
que responde a una ruta. Numeración: la de `comandos.md`.

- **RO-106 · Los tres almacenes cumplen el mismo contrato:** `MemoryStore`, `FileStore` y `PostgresStore` responden
  igual a la misma operación. Hoy no: `MemoryStore.insert` sobrescribe un id repetido
  (`capabase_core/src/store/file-store.ts:143`) y los otros dos lanzan «Duplicado». Mientras no lo cierre una prueba de
  contrato que corra los tres, la unicidad o la idempotencia no se apoya en que `insert` falle: se arma con un id
  determinista y una lectura que confirma, y su prueba corre en los tres almacenes. Una spec no da por hecho «lanza
  Duplicado» sin citar el almacén. Síntoma: contadores, idempotencia y unicidad resueltos a mano módulo por módulo en
  #18; la spec de #22 asumió «Duplicado» en los tres. Desde 2026-12-08, #18 · #22.
- **RO-110 · Todo cuerpo que llega de internet se acota antes de leerlo:** una ruta que lee un archivo o el aviso de un
  proveedor lo hace con un lector con tope de `capabase_core/src/api/handler.ts`, todos sobre `bytesConTope`:
  `formularioConTope` o `cuerpoDeArchivo` para archivos (tope `app.maxFileBytes` con `exigirLargo` primero, un archivo
  por petición) y el de la notificación de cobro (`TOPE_NOTIFICACION`); nunca `formData()`, `req.text()` ni
  `arrayBuffer()` directos. Con `content-length` mayor, 413 sin leer nada; sin esa cabecera (o con una falsa) se lee por
  trozos y se corta apenas pasa el tope, también 413. La sesión va antes del tope (RO-118) y la firma del aviso,
  después. Lo prueba `capabase_core/test/topes-cuerpo.test.ts`, con un guardia que cuenta los lectores de archivo del
  handler: una ruta de archivo nueva suma su caso ahí. Un cuerpo JSON público usa `bodyAcotado` o `cuerpoContacto`
  (16 KB). Resto conocido: `body()` lee `req.json()` sin tope en las rutas con sesión y en el alta de operador por
  enlace (issue pedido `api/json-publico-sin-tope`); `jobs/:id/files`, `jobs/:id/closing/files` y `jobs/:id/compare`
  exigen el rol dentro del motor, después del tope (issue pedido `api/rol-despues-del-tope`); y un envío cortado a
  mitad de la subida sale como error inesperado (500). Síntoma: la
  subida de la factura sin tope costó la vuelta del bloque 7 en #18 y el aviso de pago leído entero antes de validar la
  firma, la del bloque 2 en #22; la tanda #63 lo cerró para archivos y avisos. Desde 2026-12-08, #18 · #22 · #63 · #46
  (al día el 2026-12-29).
- **RO-118 · Sesión y rol en cada ruta del handler:** toda ruta nueva tiene su fila en `RUTAS`
  (`capabase_core/src/api/rutas.ts`), pública o con sesión, y su caso de aislamiento; una pública nueva sin fila falla al
  arrancar. El rol se exige (`app.requireRole`) antes de buscar o escribir: un rol sin permiso no dispara ninguna
  escritura antes de su 403, y lo ajeno responde 404 igual que lo inexistente (RN-01). La sesión de soporte es lector:
  `requireRole(s, "admin")` ya la deja fuera, también en GET. Bloquear todo lo que no es GET no basta para solo lectura:
  las GET que entregan todo (exportar, bitácora) exigen rol. Una ruta pública que pasa a escribir en la base entra en la
  comprobación CSRF, y una prueba que mute con cookie manda la cabecera `Origin` para ejercitarla. Una ruta inexistente
  responde 401 antes que 404 (el handler pide sesión primero). La pantalla no decide permisos: los decide el servidor.
  Síntoma: el revisor de seguridad buscó esta regla y no existía en #18, #22 y #27. Desde 2026-12-08, #18 · #22 · #27.
