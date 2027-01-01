# Recepción · tarea 48 · [lección a código] Juntar el cálculo del día en Santiago

**Interfaz:** `APP` (scope `fabrica-saas-documental`) · transversal en la parte de la factory (chequeo del gate).
**Tipo:** `refactor` (`commits.tipos`).

## Requisitos
- No hay RF ni RN de la Spec en el pedido. Es una lección del bibliotecario (`duplicado/dia-en-santiago`, `aprendizaje-a-codigo`), no un requisito de producto.
- Lo que pide el cuerpo: (1) mover la ayuda `diaEnSantiago` a `capabase_core/src/util/`; (2) un chequeo del gate que falle si aparece otra definición de `diaEnSantiago` fuera de ese archivo.
- Regla del proyecto que aplica a (1): `docs/brain/INDICE.md`, fila SDK del navegador: lo puro va en `src/engine/values.ts` o `src/types.ts`, y nada que importe `src/util/misc.ts` (usa `node:crypto`). Una ayuda de fecha usada también en el navegador no puede ir a `misc.ts`. Ver Dudas.

## Archivos probables
- `capabase_core/src/util/chile.ts` → existe. Candidato natural para la ayuda (ya tiene utilidades de localización chilena, sin dependencias), pero no contiene `diaEnSantiago` hoy.
- `capabase_core/src/util/misc.ts` → existe. No sirve si la ayuda se usa en el navegador (ver INDICE, fila SDK).
- Chequeo del gate (`factory.config.json` §gate y el workflow de gate en `.github/`) → a crear o a tocar, no comprobado. Es una ruta que ningún agente puede escribir (ver Riesgo).
- Búsqueda hecha: Grep de `diaEnSantiago` en el repo, excluidas las tareas, da **0 coincidencias en código**; solo aparece en `docs/aprendizajes.md:63,72` y en `.fabrica/aprendizajes/registro.json:354`.

## Riesgo previsible
- **Alto:** el chequeo del gate toca `.github/**` y/o `scripts/fabrica/**` (ruta alta del contrato de riesgo, y en la lista del candado para agentes). Un agente no puede escribirlo: la tarea quedará **BLOQUEADA** más adelante, salvo que la llave de tanda la abra (este issue no trae «Llave de tanda»).
- **Bajo a medio:** el refactor de `capabase_core/src/util/` no cae en ruta de riesgo alto de `riesgo.reglas_proyecto`; si una ayuda de fecha pasa a `capabase_core/src/engine/**` o `src/datos/**`, sube a alto.

## Dudas
1. **Premisa no verificada (FA-48).** El pedido dice que `diaEnSantiago` está copiada en el núcleo (#18, #22). En el repo de hoy no existe ninguna función con ese nombre. Hay en cambio muchos `timeZone: "America/Santiago"` y `ZONA` locales (p. ej. `capabase_core/src/noche/noche.ts`, `capabase_core/src/plataforma/limites.ts`, `capabase_core/src/plataforma/consola.ts`, `capabase_core/src/cobro/morosidad.ts`, `capa_estructura_sass/src/lib/formato.ts`). Puede que ya se haya corregido o que tenga otro nombre. `<responsable>` debe confirmar si quiere (a) cerrar el pedido porque la copia ya no está, o (b) que se haga una ayuda común de zona/día de Santiago, lo que tocaría varios módulos de `capabase_core/src/**` de riesgo alto (`noche/`, `plataforma/`, `cobro/`) y del nicho.
2. **Ubicación:** si la ayuda es pura y la usa también el SDK del navegador, la regla del INDICE dice `src/engine/values.ts` o `src/types.ts`, no `src/util/`. El pedido dice `util/`. Se sigue el pedido solo si no toca el SDK.
3. **Chequeo del gate:** qué debe comprobar exactamente (¿un grep de la definición?, ¿en qué paso?) no lo dice el pedido. Es parte de la tarea que la factory no puede escribir.
4. No hay RF de la Spec: no se usa el carril de tanda. Una sola tarea.

## Pedidos hermanos
Sin pedidos hermanos. El pedido no deja nada a «otro pedido».

## Sin adjuntos
No existe `<T>/adjuntos/INDICE.md`.
