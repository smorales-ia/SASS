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
