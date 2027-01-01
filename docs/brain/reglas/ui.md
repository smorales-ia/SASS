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
