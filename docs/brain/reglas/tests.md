# Reglas de pruebas del proyecto

Reglas RO sobre cómo se escriben las pruebas del núcleo y de los nichos. Numeración: la de `comandos.md`.

- **RO-99 · Un cambio que solo agrega no rompe pruebas viejas:** una prueba no fija a mano lo que una tarea futura
  puede ampliar. El número o la lista de rutas sale de la tabla `RUTAS` de `capabase_core/src/api/rutas.ts`, no de un
  número escrito en la prueba; un correo se busca por asunto y destinatario con `correoCon` o `correosCon`
  (`capabase_core/test/ayudantes/correos.ts`), nunca por posición ni «el último»: buscarlo solo por destinatario en la
  lista entera (`.find((m) => m.para === …)`, `reverse().find`, `.at(-1)`, desestructurar la lista) también es por
  posición, y un índice solo vale dentro de lo que devuelve `correosCon`; un cuerpo de respuesta se compara por los
  campos que la prueba mide, no entero; un espía se limpia después de preparar el caso y antes de medir «sin efectos».
  Quien redacta una spec que agrega una ruta, un correo o un campo busca con grep las pruebas que los cuentan y las
  lista en §4. Lo mismo con un valor por omisión nuevo (un plazo, un tope por IP, una semilla): busca las pruebas que
  adelantan el reloj con una sesión abierta, repiten pedidos desde la misma IP o dependen de la semilla, y las lista
  en §4. Una lista que una prueba repite en varios sitios sale de una sola constante del archivo. Si la spec invierte
  un comportamiento (lo que se conservaba ahora se borra), su redactor busca con grep las pruebas que fijan lo viejo y
  las lista en §4. Síntoma: pruebas de bloques cerrados se rompieron por un agregado (gate rojo en #18, vueltas de los
  bloques 1 y 5 en #22, vuelta del bloque 7 y CE1 en la auditoría de #27; en #64, 17 pruebas por el cierre por
  inactividad y el tope por IP, vueltas de los bloques 2, 5 y 6 y CE1; en #66, 10 fugas y gates rojos en los bloques
  3, 5 y 6; en #136, 2 fugas por correos buscados solo por destinatario). Causa: la prueba fijaba un conteo o una
  posición, o daba por hecho el valor por omisión de antes. Desde 2026-12-08, #18 · #22 · #27 · #64 · #66 · #136.
- **RO-119 · Una prueba que lee el código fuente no se pasa subiendo un número:** un guardia que busca en el código
  (una expresión sobre `handler.ts`, un `grep` de un criterio) también ve los comentarios: los salta antes de contar, o
  quien escribe el código no nombra ahí lo que el guardia busca. Cuenta la función que importa (`formularioConTope(`),
  no la llamada con sus argumentos ni el nombre del parámetro (`req`). Sus conteos se atan entre sí o a la tabla que
  los origina (filas probadas = sitios hallados), nunca dos números sueltos que se suben a mano. TypeScript 7 no expone
  `createSourceFile`: el guardia trabaja sobre el texto. Síntoma: en #18 un criterio de `grep` contaba el nombre de una
  colección escrito en un comentario; en #46 `req.text()` aparecía en un comentario de `handler.ts` y el guardia de
  topes se ponía verde subiendo 7 y 8 sin sumar la ruta (cinco capturas). Desde 2026-12-29, #18 · #46.
- **RO-120 · Una prueba que corre las tareas diarias mueve el reloj al día siguiente:** al armar el núcleo, su
  `init()` (lo que espera `whenReady`) ya corre las diarias y deja su candado `<tarea>:<AAAA-MM-DD>` en
  `tareas_corridas` (`capabase_core/src/tareas/tareas.ts`); otra corrida el mismo día las salta sin error. La prueba
  que llama a `POST plataforma/tareas` o al `correr` de las tareas después de armar el núcleo adelanta el reloj al día
  siguiente (o arma el caso antes del arranque), y su spec lo dice. Síntoma: respuesta 200 y la tarea no hizo nada (la
  cancelación vencida no se cerró, el cobro no corrió). Causa: el candado del día lo tomó el arranque. Desde
  2026-12-29, #64 · #66 · #82.
