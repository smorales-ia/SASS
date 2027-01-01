# Recepción · tarea #135 · [lección a código] Los tres almacenes tratan igual un registro repetido

**Interfaz:** APP (`interfaces`, única; transversal al núcleo, sin pantalla).
**Tipo:** `fix` · **scope:** `fabrica-saas-documental`.

## Requisitos
- RO-106 (`docs/brain/reglas/capa-servidor.md` línea 6): `MemoryStore`, `FileStore` y `PostgresStore` deben responder igual a un insert con id repetido. El issue pide la prueba de contrato que corra los tres.
- Sin RF/RN de la Spec (el issue es una lección del libro mayor, no un requisito de producto). No se usó el mapa de la Spec.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `capabase_core/src/store/file-store.ts` | existe | `MemoryStore` (línea 148) sobrescribe en silencio un id repetido; el `insert` de `FileStore` ya lanza `Duplicado` (línea 67). El RO cita `:143`: verificar la línea exacta al construir. |
| `capabase_core/test/store-contrato.test.ts` | a crear | prueba de contrato que corre insert con id repetido, findOne y update en los tres almacenes |
| `capabase_core/src/store/postgres-store.ts` | existe | solo lectura de referencia: ya lanza `Duplicado` (línea 197); no se espera cambio |
| `docs/brain/reglas/capa-servidor.md` | existe | RO-106 ya existe y dice «Hoy no»: cerrar la regla cuando la prueba pase es decisión del bibliotecario (PR «Aprendizajes · reglas»), no de esta tarea (ruta `docs/brain/**` es riesgo alto) |

## Riesgo previsible
- Ninguno de nivel alto o medio: `capabase_core/src/store/**` y `capabase_core/test/**` son código y tests de núcleo, no `src/api/**` ni `src/engine/**`, ni `.claude/`, `.github/` ni `*.check.mjs`.
- Ruta protegida: no toca el candado. `docs/brain/reglas/**` no se toca aquí.

## Dudas
1. **RO-106 ya existe** en `docs/brain/reglas/capa-servidor.md`. El issue dice «Regla propuesta: RO-106 (PR «Aprendizajes · reglas»)», pero la regla está escrita. Sugerencia: la tarea no edita la RO; el bibliotecario la cierra cuando la prueba exista.
2. **Prueba con PostgresStore**: `capabase_core/test/postgres-store.test.ts` necesita una base. El issue pide que el contrato corra los tres almacenes; si en la nube no hay Postgres, la prueba debe saltarse el tercero con un aviso explícito, o se escribe contra el `MemoryStore`+`FileStore` y se anota el resto. Decide el redactor con la forma que ya usa `postgres-store.test.ts`.
3. **Arreglo de `MemoryStore`**: el issue pide la prueba; para que pase, `MemoryStore.insert` debe lanzar `Duplicado: <id>` como los otros dos. Se asume esa corrección (técnica, no de producto); el redactor la pone en «Alcance SÍ».
4. El RO cita `file-store.ts:143`; la clase `MemoryStore` empieza en la línea 148. Verificar al construir.

## Pedidos hermanos
Sin pedidos hermanos: el issue es una sola lección.

Sin bloqueo: la tarea sigue.
