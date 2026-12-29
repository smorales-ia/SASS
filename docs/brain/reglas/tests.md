# Reglas de pruebas del proyecto

Reglas RO sobre cómo se escriben las pruebas del núcleo y de los nichos. Numeración: la de `comandos.md`.

- **RO-99 · Un cambio que solo agrega no rompe pruebas viejas:** una prueba no fija a mano lo que una tarea futura
  puede ampliar. El número o la lista de rutas sale de la tabla `RUTAS` de `capabase_core/src/api/rutas.ts`, no de un
  número escrito en la prueba; un correo se busca por asunto y destinatario, nunca por posición ni «el último»; un
  cuerpo de respuesta se compara por los campos que la prueba mide, no entero; un espía se limpia después de preparar
  el caso y antes de medir «sin efectos». Quien redacta una spec que agrega una ruta, un correo o un campo busca con
  grep las pruebas que los cuentan y las lista en §4. Lo mismo con un valor por omisión nuevo (un plazo, un tope por
  IP, una semilla): busca las pruebas que adelantan el reloj con una sesión abierta, repiten pedidos desde la misma IP o
  dependen de la semilla, y las lista en §4. Una lista que una prueba repite en varios sitios sale de una sola
  constante del archivo. Si la spec invierte un comportamiento (lo que se conservaba ahora se borra), su redactor busca
  con grep las pruebas que fijan lo viejo y las lista en §4. Síntoma: pruebas de bloques cerrados se rompieron por un
  agregado (gate rojo en #18, vueltas de los bloques 1 y 5 en #22, vuelta del bloque 7 y CE1 en la auditoría de #27; en
  #64, 17 pruebas por el cierre por inactividad y el tope por IP, vueltas de los bloques 2, 5 y 6 y CE1; en #66, 10
  fugas y gates rojos en los bloques 3, 5 y 6). Causa: la prueba fijaba un conteo o una posición, o daba por hecho el
  valor por omisión de antes. Desde 2026-12-08, #18 · #22 · #27 · #64 · #66.
