# Recepción · tarea #136 · pruebas que cuentan a mano

**Interfaz:** APP (scope `fabrica-saas-documental`). Tipo de commit: `test`.

Lección a código del bibliotecario (tests/prueba-previa-fragil-ante-cambio-aditivo): una prueba de `capabase_core/test/` no debe fijar a mano el número de rutas ni depender de la posición de un correo. No es una RF de la Spec: no hay mapa que citar.

## Requisitos
- **RO-99** (`docs/brain/reglas/tests.md`, línea 5): ya vigente desde 2026-12-08. Exige que el número o la lista de rutas salga de `RUTAS` (`capabase_core/src/api/rutas.ts:23`), que un correo se busque por asunto y destinatario, y que un cuerpo se compare por los campos que la prueba mide.
- **Criterio del pedido (no de la Spec):** una prueba nueva o corregida que cuente rutas lee `RUTAS`; los ayudantes de correo buscan por asunto. Las pruebas que hoy cuentan rutas con número escrito deben quedar en el alcance.

## Archivos probables
- `capabase_core/test/*.test.ts` (los que cuentan rutas o leen correos por posición) → existen. Búsqueda realizada: `correos[0]`, `.at(-1)` y similares aparecen en 13 archivos de prueba (33 coincidencias, p. ej. `avisos-textos.test.ts`, `cierre.test.ts`, `etapas.test.ts`, `morosidad`). Cuáles cuentan rutas y cuáles leen un correo por posición sin filtrar por asunto: lo decide el redactor con la salida literal de la búsqueda (FA-02).
- Conteos escritos a mano que no son de rutas (`avisos-preferencias.test.ts:130-233`, `avisos-registro.test.ts`): fuera de lo pedido salvo que el redactor los justifique.
- `capabase_core/src/api/rutas.ts` → existe. No se toca: es la fuente de `RUTAS` (riesgo alto por `capabase_core/src/api/**`; no debe cambiar).

## Riesgo previsible
- Solo pruebas del núcleo (`*.test.ts`). Ninguna ruta del candado ni de la factory. Riesgo esperado: bajo, salvo que las líneas cambiadas superen el límite (medio). `capabase_core/src/api/**` no se toca.

## Dudas
1. **La regla ya existe.** El issue propone «Regla propuesta: RO-99», pero RO-99 ya está en `docs/brain/reglas/tests.md` desde 2026-12-08 (con los síntomas de #18, #22, #27, #64, #66). La tarea no puede ser crear la regla: es comprobar que las pruebas la cumplen y corregir las que no. El redactor debe partir de esa premisa (FA-48: medir antes de construir).
2. Algunas pruebas ya importan `RUTAS` (p. ej. `integracion-consola.test.ts`, `sesiones.test.ts:367`); otras fijan números. Qué archivos entran exactamente lo decide la búsqueda del redactor, no esta recepción.
3. No hay decisión de producto ni alcance sin dueño: no se bloquea.

## Pedidos hermanos
Ninguno. El issue no cita otro pedido.
