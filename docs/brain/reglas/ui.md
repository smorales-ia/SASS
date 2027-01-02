# Reglas de las pantallas del proyecto

Reglas RO sobre cómo una pantalla de los nichos o de `capa_estructura_sass/` guarda, bloquea y avisa. Completan la
Regla D y §Mensajes de la skill `reglas-proyecto`. Numeración: la de `comandos.md`.

- **RO-121 · Un guardado rechazado deja la pantalla diciendo la verdad:** si un error de guardado conserva lo escrito
  (el borrador queda en pantalla), toda acción que lee el valor guardado (aprobar, confirmar, generar, volver al valor
  anterior) queda bloqueada mientras haya un valor sin guardar, y nada dice «Cambios guardados». El bloqueo se ata a
  esa condición, no a que exista un error: un guardado que falló sin dejar un valor distinto en pantalla (una
  confirmación) deja reintentar (Regla D). Un error, una nota o un bloqueo vive y muere con lo que lo resuelve: se quita
  al cambiar el valor y al ocultarse o desmontarse su campo o su fila, y solo cuenta lo que hoy está en pantalla. La
  spec que cambia cuándo se limpia un borrador lista las acciones que leen el valor guardado y les pone un criterio; el
  pendiente que deshabilita un control dice cómo se reintenta. Síntoma: en #93, «Aprobar y generar» quedó habilitado con
  un valor no guardado (vuelta 1 del aprobador); su arreglo dejó «Confirmar» sin reintento y el error de un campo apagado
  bloqueando sin fila donde corregirlo (vuelta 2); en #67 y #93, una nota que no se quitaba al cambiar el valor.
  Desde 2026-12-30, #67 · #93.

- **RO-125 · Un cambio del núcleo se sigue hasta cada lector de las apps:** cuando el núcleo cambia qué exige, cómo
  formatea o qué cota o guardia pone a un campo o a una función (obligatorio efectivo, una opción de formato, un corte),
  la spec busca con grep a cada llamador en el núcleo, los nichos y `capa_estructura_sass/` (p. ej. `formatNumber(`,
  `parseNumber(`, `normalizeValue(`, `field.required`) y suma a §4, con un criterio, cada uno que muestra, reenvía o da
  por hecho ese valor. La pantalla lee lo efectivo que da el núcleo (p. ej. `job.unusedFields`), no la definición del
  pack. Síntoma: en #95 la fila de la revisión pintaba obligatorio un dato que el núcleo ya no exigía (leía
  `field.required` del pack) y `toEditable` no recibió `keepDecimals`, así que un cruce guardaba el dividendo sin sus
  ceros (vuelta 1 del aprobador); en #93, quitar el corte de `normalizeValue` dejaba sin cota a llamadores no listados;
  en #67, `regenerate` quedó sin la guardia de en curso de los otros llamadores. Desde 2027-01-01, #67 · #93 · #95.

- **RO-129 · Un dato o un mantenedor que pasa a opcional se sigue en cada pantalla que lo muestra:** volver opcional
  un `requires` (`required: false`) o sumar un enum opcional obliga a la spec a buscar con grep quién recorre
  `requires` (`requires?.some`, `requires?.map`: la pantalla de lote, el vacío de Mantenedores, nueva operación) y a
  poner cada pantalla en §4 o en el NO. El vacío de algo opcional no dice que falta para seguir. Un Select opcional
  trae su opción para volver a vacío (`Sin elegir` en `mantenedores/page.tsx`, `SIN_ITEM` en
  `operaciones/nueva/page.tsx`), con `value=""` y no `undefined` para seguir controlado, y un placeholder que no dice
  «pendiente». Síntoma: en #96 Bancos alzantes y Apoderados decían «Agrega el primero para poder crear operaciones.»
  siendo opcionales, el tratamiento del representante no se podía quitar una vez elegido y la pantalla de lote pintaba
  todo `requires` (vuelta 1 del aprobador). Causa: la spec agregó `required: false` sin revisar quién lee `requires`.
  Desde 2027-01-01, #96.

- **RO-131 · Una relectura se ata al dato que cambia, no a un botón:** cada camino que termina bien una mutación sobre
  lo que la pantalla muestra (otro componente que llama a la misma API, un diálogo que confirma, un pedido que se queda
  en la misma pantalla) vuelve a leer ese dato, igual que el camino principal (p. ej. `recargarCuenta` en
  `capa_estructura_sass/src/contenedores/configuracion-plan.tsx`). La spec que agrega una mutación o un camino nuevo
  busca con grep los llamadores de esa API en la página y pone a cada uno un criterio de relectura. Síntoma: en #67 la
  relectura de propuestas colgaba de `save` y «Usar este valor» de `cross-checks.tsx` no la disparaba (vuelta 1 del
  aprobador, bloque 5); en #154, tras «Enviar pedido» del pago manual, Plan no vuelve a leer la cuenta
  (`configuracion-plan.tsx:181`), que sí se relee tras cambiar, cancelar o reanudar. Resto conocido: ese camino de
  Plan (issue pedido). Desde 2027-01-02, #67 · #154.
