BLOQUEADO: candado de la factory — ningún agente puede escribir la Spec (`docs/_md/`); ¿aplicas tú los textos de §5 en una sesión fuera de la factory, o decides otra vía?

# Spec · tarea 134 · Llevar a la Especificación lo respondido en las tandas #18, #22 y #27

Estado: BLOQUEADO — la decisión de producto está tomada y los textos de §5 están completos; falta quién los escriba.

- **Interfaz:** APP (transversal) · **Tipo:** docs · **Scope:** fabrica-saas-documental · **Issue:** #134

**Por qué está bloqueada:** `.claude/hooks/candado.mjs:107` deja `docs/_md/**` cerrado al constructor, y
`.claude/agents/constructor.md:50` manda `BLOQUEADO` cuando una tarea lo necesita. La llave de tanda tampoco lo abre
(`.claude/hooks/llave.mjs:50-69`), y este issue no trae llave. No se rodea con otro agente ni con la terminal.

## 1. Objetivo
Que la Especificación diga lo que el responsable ya respondió en #18, #22 y #27 (límites, plazos de conservación,
textos de error, historial de cobros, días de prueba, bienvenida), para que las tareas siguientes no vuelvan a
encontrar esos huecos. No cambia código ni comportamiento.

## 2. Contexto (fuentes)
- `issue.md` §Respuestas de #134: «Sí»; lo que choque o no esté claro queda como supuesto.
- Respuestas: `.fabrica/tareas/18/issue.md`, `.fabrica/tareas/22/issue.md`, `.fabrica/tareas/27/issue.md` (§Respuestas, leídas enteras).
- Spec §1.1–§1.9 (destino) y §1.10–§1.15 (versión 0.3.0, posterior a las respuestas: manda donde choca). El mapa no marca ⚠ en las RF tocadas.
- Premisa medida (FA-48): ninguno de los textos nuevos de §5 está hoy en la Spec. Se contrastaron con el código las
  reglas que trabajos posteriores podían haber cambiado (cobro, mora, avisos, baja, acceso, pantallas); las
  diferencias están en §6.
- `CLAUDE.md`, skills `reglas-proyecto` (§Mensajes) y `leer-spec` (mapa en el mismo cambio). ADR y RO: ninguno aplica.

## 3. Alcance
**SÍ**
- Las respuestas explícitas que cambian lo que el producto hace, muestra, guarda o quién puede, en las filas de §1.3 a §1.9.
- La fila `alta_operador` y las reglas de texto bajo la tabla de RF-30.
- Versión 0.3.1 de la Spec: nombre del archivo, cuerpo, historial, enlace del índice y mapa.

**NO**
- Cambiar código, pruebas, `capabase_core/docs/PRIVACIDAD.md` o archivos de la factory.
- Crear RF o RN nuevas.
- Transcribir los supuestos aceptados en bloque («Todas las demás preguntas…») (S1).
- Transcribir respuestas que solo reparten la construcción o las pruebas (S2).
- Reponer respuestas que un requisito posterior reemplazó (S3, S4).
- Sumar reglas decididas en otros issues (#63, #65, #90, #91, #92, #123) o de RF-43 en adelante (S5).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md` | borrar (renombrar) | pasa a `v0_3_1` |
| `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_1.md` | crear (renombrado) | C1 a C33 |
| `docs/brain/spec-mapa.md` | modificar | regenerado con `pnpm spec:mapa`, no a mano |
| `docs/brain/INDICE.md` | modificar | enlace a la Spec (línea 20) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 134`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/134/` · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Cada texto de abajo se escribe literal. «Al final de RF-xx» = al final de la celda del requisito, tras un
espacio y antes del ` |` de cierre, sin cambiar lo anterior. `SPEC` en los comandos =
`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_1.md`. Cada `grep` de C2 a C33 debe imprimir `1`.

- **C1** · Dado la Spec 0.3.0 · Cuando se publica el cambio · Entonces el archivo se llama como `SPEC`, la línea 3 dice
  `**v0.3.1**`, el historial suma arriba «- 0.3.1 · 01-ene-2027 · respuestas de las tandas A, B y C (#18, #22, #27) en
  §1.3–§1.9; sin requisitos nuevos.» (en una línea), el enlace de `docs/brain/INDICE.md` apunta a `v0_3_1` y el mapa está al día.
  · **Verifica:** `pnpm spec:check` sale con código 0.

### §1.3 y §1.4

- **C2** · Dado RF-06 · Cuando se aplica · Entonces al final de RF-06: «Las personas que ya existían al sumar la verificación quedan verificadas; solo las cuentas nuevas nacen sin verificar.»
  · **Respuesta:** #18 RF-06 · P1 · **Verifica:** `grep -cF 'solo las cuentas nuevas nacen sin verificar' SPEC`
- **C3** · Dado RF-07 · Cuando se aplica · Entonces al final de RF-07: «El máximo de 3 cuenta los enlaces de recuperación creados para ese correo en la hora móvil previa, sea cual sea el resultado del envío; no cuentan los pedidos que el límite rechaza ni los de correos sin cuenta.»
  · **Respuesta:** #18 RF-07 · P1 · **Verifica:** `grep -cF 'en la hora móvil previa' SPEC`
- **C4** · Dado RF-09 · Cuando se aplica · Entonces al final de RF-09: «Pedir un enlace nuevo del mismo tipo para el mismo correo anula los anteriores: queda uno vigente. En las invitaciones la anulación es solo dentro de la misma empresa: la invitación de otra empresa no cambia la primera, cuyo enlace sigue valiendo y sigue en `GET team`; aceptada una, aceptar la otra responde 409 «Ya existe una cuenta con ese correo» (RN-08).»
  · **Respuesta:** #18 RF-09 · P5 y RF-08 · P1 · **Verifica:** `grep -cF 'la anulación es solo dentro de la misma empresa' SPEC`
- **C5** · Dado RF-10 · Cuando se aplica · Entonces al final de RF-10: «`GET plans` entrega además `diasPrueba` (de `CAPABASE_DIAS_PRUEBA`).»
  · **Respuesta:** #27 RF-36 · P2 · **Verifica:** `grep -cF 'entrega además `diasPrueba`' SPEC`
- **C6** · Dado RF-11 · Cuando se aplica · Entonces al final de RF-11: «`GET account` entrega también, a cualquier rol, `cancelarAlFinal` (siempre) y `planProximo` (misma forma que el plan, solo si existe).»
  · **Respuesta:** #22 RF-24 · P5 · **Verifica:** `grep -cF 'misma forma que el plan, solo si existe' SPEC`

### §1.5

- **C7** · Dado RF-14 · Cuando se aplica · Entonces al final de RF-14: «El alta envía el correo `alta_operador` (textos en RF-30), cuyo enlace vence en 24 horas. Un código errado responde 401 (400 en el alta) «El código no es válido. Revisa tu app de autenticación y vuelve a intentar.». Fuera de `CAPABASE_OPERADOR_IPS`, toda ruta `plataforma/…` responde 404 «Ruta no encontrada», salvo `POST plataforma/tareas` (RF-28). Si falla el envío al invitar a un operador, el enlace queda anulado, no se guarda aviso y responde 502 «No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.»; con `CORREO_PROVEEDOR` en `consola`, la respuesta 201 trae `enlace`, y con otro proveedor nunca.»
  · **Respuesta:** #18 RF-14, RF-14 · P2 y P3; #22 RF-28 · P1 · **Verifica:** `grep -cF 'la respuesta 201 trae `enlace`' SPEC`
- **C8** · Dado RF-16 · Cuando se aplica · Entonces al final de RF-16: «La baja de la empresa (`DELETE org`) no borra sus cobros ni las filas de la bitácora de plataforma que la nombran (tratamiento propio del operador por obligación legal y seguridad), con el id de la empresa como único vínculo; los cobros se conservan mientras dure la obligación tributaria de guardar respaldos (hasta 6 años); `GET plataforma/payments` los sigue listando con `empresa` vacío, y el detalle de la bitácora lleva ids, nunca correos ni nombres de personas. `sync` consulta al proveedor de cobro elegido, con la cuenta en cualquier estado, aplica lo que informa y anota en ambas bitácoras «<proveedor>: <n> eventos nuevos» («cobro manual: sin cambios» con `manual`); si el proveedor falla, responde 502 «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.», sin bitácora ni cambios.»
  · **Respuesta:** #18 RF-16 · P1; #22 RF-18 · P4 · **Verifica:** `grep -cF 'los sigue listando con `empresa` vacío' SPEC`

### §1.6

- **C9** · Dado RF-18 · Cuando se aplica · Entonces al final de RF-18: «Con `manual`, el período nuevo empieza en la fecha más tardía entre el pago y el fin vigente (en prueba, el fin de la prueba); con un proveedor con día de cobro propio, en el instante en que se aplica el pago. Termina un mes calendario después, a la misma hora UTC (si ese día no existe, el último del mes). La suspensión del operador manda: un pago confirmado crea el cobro, actualiza período y proveedor y avisa `pago_recibido`, pero la cuenta sigue suspendida hasta que un operador la reactive. Un pago rechazado nunca pasa una cuenta suspendida a `pago_pendiente`. Un pago confirmado que saca la cuenta de `suspendida (impago)` o `suspendida (cancelacion)` avisa `cuenta_reactivada`.»
  · **Respuesta:** #22 RF-18 · P1 y P3 · **Verifica:** `grep -cF 'La suspensión del operador manda' SPEC`
- **C10** · Dado RF-19 · Cuando se aplica · Entonces al final de RF-19: «`PUT` acepta campos vacíos (se exigen solo al contratar). Un RUT no vacío inválido responde 400 «Revisa el RUT: no parece válido» y un correo no vacío inválido, 400 «Revisa el correo de facturación: no parece válido», sin guardar; el RUT válido se guarda normalizado. Ninguna sesión trae el perfil de facturación: el admin lo lee solo por `GET account/billing-profile`.»
  · **Respuesta:** #22 RF-19 · P1 a P4 · **Verifica:** `grep -cF 'Ninguna sesión trae el perfil de facturación' SPEC`
- **C11** · Dado RF-20 · Cuando se aplica · Entonces al final de RF-20: «`POST account/subscribe` comprueba en este orden, sin dejar efectos si falla: rol admin (403), correo confirmado (403), plan (400 «El plan no existe», también un plan oculto que no sea el de la cuenta), datos de facturación, plan ya contratado (RF-21) y miembros (409 «Quita personas antes de cambiar a este plan»); recién entonces llama al proveedor y avisa. El plan pedido queda como plan próximo, sin tocar plan, estado ni período y sin crear cobro, y pasa a ser el plan de la cuenta al confirmarse el pago. El aviso a operadores se reintenta como los demás (RF-25); guarda el id del operador, nunca su correo, y si el operador ya no existe o está inactivo queda `fallido` con «El operador ya no está activo».»
  · **Respuesta:** #22 RF-19 · P5 y RF-20 · P1 a P3 · **Verifica:** `grep -cF 'El plan pedido queda como plan próximo' SPEC`
- **C12** · Dado RF-21 · Cuando se aplica · Entonces al final de RF-21: «Si una consulta a Mercado Pago falla o pasa de 10 segundos, la notificación responde 500 «Algo no salió bien. Inténtalo de nuevo en unos segundos.» sin efectos, para que Mercado Pago la reintente. Sin `CAPABASE_APP_URL` se usa `manual`. Con la cuenta `activa` o `pago_pendiente`, `POST account/subscribe` responde 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.» sin llamar al proveedor (salvo la suscripción que el proveedor canceló, RF-23); en `prueba`, o `suspendida` por `fin_prueba` o `cancelacion`, se contrata.»
  · **Respuesta:** #22 RF-21 · P2 a P4 · **Verifica:** `grep -cF 'para que Mercado Pago la reintente' SPEC`
- **C13** · Dado RF-22 · Cuando se aplica · Entonces al final de RF-22: «Solo admins: editor, lector y sesión de soporte reciben 403 «Tu rol no permite esta acción» antes de buscar el cobro; el admin accede también con la cuenta suspendida. Un cobro propio sin factura responde 404 «El cobro no tiene factura»; uno ajeno o inexistente, 404 «El cobro no existe».»
  · **Respuesta:** #22 RF-22 · P1 y P2 · **Verifica:** `grep -cF 'Un cobro propio sin factura responde 404' SPEC`
- **C14** · Dado RF-23 · Cuando se aplica · Entonces su última frase («La tarea diaria `cobros` corre `sincronizar` de cada suscripción activa.») se reemplaza por: «La tarea diaria `cobros` corre `sincronizar`, con un proveedor distinto de `manual`, de las suscripciones `activa`, `pago_pendiente` y en `prueba` con plan próximo. Con cobro manual el motivo de la mora es «no recibimos el pago del período», y los avisos de los días 3 y 7 lo repiten. Al suspender por impago se avisa `cuenta_suspendida` con motivo «falta de pago» (una mora nueva vuelve a avisar). Una `suscripcion_cancelada` que llega en mora queda registrada sin cambiar estado ni motivo: la mora sigue hasta la suspensión.»
  · **Respuesta:** #22 RF-23 · P1, P2, P4 y P5 · **Verifica:** `grep -cF 'la mora sigue hasta la suspensión' SPEC`
- **C15** · Dado RF-24 · Cuando se aplica · Entonces al final de RF-24: «`change-plan`, `cancel` y `resume` son solo de admins (403 «Tu rol no permite esta acción», antes de toda otra comprobación) y no exigen correo confirmado. `change-plan` comprueba en orden: plan (400 «El plan no existe», también uno oculto que no sea el de la cuenta), estado, cancelación pendiente (409 «Tu plan tiene una cancelación pendiente. Reanúdalo para cambiar de plan.», con un proveedor que permite reanudar), miembros, plan sin precio con Mercado Pago (409 «Este plan es a convenir. Escríbenos para coordinar el cambio.»; con `manual` se permite), proveedor y cambio. En `prueba` o `suspendida`, `change-plan` y `cancel` responden 409 «Tu cuenta no tiene un plan en curso»; `cancel` con una cancelación pendiente, 409 «Tu plan ya tiene una cancelación pendiente»; `resume` sin ella, 409 «Tu plan no tiene una cancelación pendiente». Al cerrar una cancelación se avisa `cuenta_suspendida` con motivo «plan cancelado».»
  · **Respuesta:** #22 RF-24 · P1 a P4 y P6 · **Verifica:** `grep -cF 'Al cerrar una cancelación se avisa' SPEC`

### §1.7

- **C16** · Dado RF-25 · Cuando se aplica · Entonces al final de RF-25: «Los correos con un enlace de un solo uso (verificación, recuperación, invitación y alta de operador) no guardan el enlace ni el token en el aviso y no se reintentan. Si fallan, los de verificación, recuperación e invitación quedan `fallido` y se pide un enlace nuevo; el de alta de operador no deja aviso (RF-14). La baja de la empresa borra sus avisos, sesiones, tokens, invitaciones y suscripción.»
  · **Respuesta:** #18 INT-1 · P7, RF-14 · P2 y RF-25 · P2 · **Verifica:** `grep -cF 'no guardan el enlace ni el token en el aviso' SPEC`
- **C17** · Dado RF-26 · Cuando se aplica · Entonces al final de RF-26: «El botón del correo dice: `verificar_correo` «Confirmar mi correo», `recuperar_contrasena` «Crear contraseña nueva», `invitacion` «Aceptar invitación», `alta_operador` «Crear mi acceso», y cualquier otro evento con enlace «Abrir {producto}»; sin enlace no hay botón.»
  · **Respuesta:** #18 INT-1 · P6 · **Verifica:** `grep -cF 'sin enlace no hay botón' SPEC`
- **C18** · Dado RF-27 · Cuando se aplica · Entonces la frase «Los de seguridad (verificar correo, recuperar contraseña, contraseña cambiada, invitación) y los de cobro no se pueden apagar.» se reemplaza por: «De los eventos de la tabla de RF-30 se pueden apagar solo `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo`; los demás, entre ellos los de seguridad, los de cobro (con `pago_recibido`) y `soporte_ingreso`, salen siempre. Los avisos a operadores no aparecen en las preferencias de una persona. `GET team` no devuelve las preferencias de avisos de nadie; cada persona ve las suyas en `GET notifications/preferences`.»
  · **Respuesta:** #18 INT-1 · P9, RF-27 · P1 y P3 · **Verifica:** `grep -cF 'Los avisos a operadores no aparecen en las preferencias' SPEC`
- **C19** · Dado RF-28 · Cuando se aplica · Entonces al final de RF-28: «`POST plataforma/tareas` es la única ruta `plataforma/…` fuera de `CAPABASE_OPERADOR_IPS`; sin el Bearer correcto responde 401 «No autorizado». Una tarea que falla suelta su candado y la llamada siguiente la reintenta; un candado tomado y sin terminar se respeta hasta el período siguiente. El motor espera las diarias del arranque antes de quedar listo, y un error en ellas no lo impide. `cuota` avisa solo el umbral más alto: `cuota_100` con lo usado igual o sobre el límite; si no, `cuota_80` desde el 80 %.»
  · **Respuesta:** #22 RF-28 · P1 a P5 · **Verifica:** `grep -cF 'avisa solo el umbral más alto' SPEC`
- **C20** · Dado la tabla «Textos de avisos» · Cuando se aplica · Entonces tras la fila `operador_pago_manual` hay una fila con evento `alta_operador`, «A quién» = «el operador invitado», asunto «Tu acceso a la consola de {producto}» y cuerpo «Te dieron acceso a la consola de {producto}. Crea tu contraseña y configura tu app de autenticación en {enlace}. Vence en 24 horas.».
  · **Respuesta:** #18 RF-14 · **Verifica:** `grep -cF '| `alta_operador` | el operador invitado |' SPEC`
- **C21** · Dado la misma tabla · Cuando se aplica · Entonces debajo de ella, separado por una línea en blanco y antes de §1.8, está:

  ```
  Reglas de los textos de RF-30:

  - `{monto}` en CLP se escribe «$49.000» y `{periodo}` con el nombre del mes y el año («diciembre de 2026»); la clave de idempotencia y el período del cobro siguen como `AAAA-MM`.
  - `{plan}` de `pago_recibido` es el plan pagado; el de `pago_fallido`, el plan próximo si lo hay.
  - Una plantilla que dice «{dias} días» con `dias` igual a 1 escribe «1 día».
  - Impago, cancelación y suspensión del operador avisan `cuenta_suspendida` a los admins; el fin de la prueba avisa solo `prueba_terminada`.
  ```
  · **Respuesta:** #22 regla común, RF-18 · P2, RF-33 · P2 y P6, INT-1 · P3 · **Verifica:** `grep -cF 'Reglas de los textos de RF-30' SPEC`

### §1.8

- **C22** · Dado RF-31 · Cuando se aplica · Entonces al final de RF-31: «`empresa` sigue sin hacer mientras el nombre, sin espacios a los lados, esté vacío o sea «Mi organización». `equipo` se cumple con cualquier invitación creada, en cualquier estado, o con más de una persona; «trabajo generado» es un trabajo con al menos una salida. Un paso cumplido no se deshace: la tarea `bienvenida` lo deja marcado. Lo lee cualquier rol; `skip` y `hide` son solo de admins (403 «Tu rol no permite esta acción») y `skip` de otro paso responde «Este paso no se puede omitir».»
  · **Respuesta:** #22 RF-31 · P1 a P6 e INT-1 · P1 · **Verifica:** `grep -cF 'Un paso cumplido no se deshace' SPEC`
- **C23** · Dado RF-32 · Cuando se aplica · Entonces al final de RF-32: «Sin muestras, el mensaje es «Este producto no tiene documentos de muestra». Solo admin y editor crean el trabajo de muestra (201); lector y soporte reciben 403.»
  · **Respuesta:** #22 RF-32 · P1 y P2 · **Verifica:** `grep -cF 'Solo admin y editor crean el trabajo de muestra' SPEC`
- **C24** · Dado RF-33 · Cuando se aplica · Entonces al final de RF-33: «El recordatorio sale en la primera corrida entre las 72 horas y los 7 días desde el alta sin trabajo generado, una sola vez a cada admin y con su nombre. `prueba_terminada` se recupera en cualquier corrida de los 7 días siguientes al fin de la prueba, sin duplicarse.»
  · **Respuesta:** #22 RF-33 · P1, P4 y P5 · **Verifica:** `grep -cF 'una sola vez a cada admin y con su nombre' SPEC`

### §1.9

- **C25** · Dado RF-34 · Cuando se aplica · Entonces el paréntesis de variables (de `--background` a `--radius`) se reemplaza por: «(`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--muted`, `--muted-foreground`, `--card`, `--card-foreground`, `--border`, `--input`, `--ring`, `--destructive`, `--warning`, `--success`, `--radius`; el texto sobre `--primary` usa `text-primary-foreground`, sobre `--destructive` usa `text-background`, y el foco visible usa `--ring`)».
  · **Respuesta:** #27 RF-34 · P1 · **Verifica:** `grep -cF 'el foco visible usa `--ring`' SPEC`
- **C26** · Dado RF-35 · Cuando se aplica · Entonces al final de RF-35: «Sin sesión, una ruta protegida lleva a `/entrar?volver=<ruta>` (solo rutas relativas del mismo sitio; otra cosa se ignora) y tras entrar se vuelve a ella; sin `volver`, al inicio del nicho. Sin sesión de operador, `/plataforma/**` lleva a `/plataforma/entrar` (salvo el ingreso y el alta). La portada de cada nicho enlaza a `/entrar` y `/crear-cuenta`.»
  · **Respuesta:** #27 RF-35 · P1 y P2, RF-36 · P4 · **Verifica:** `grep -cF '/entrar?volver=<ruta>' SPEC`
- **C27** · Dado RF-36 · Cuando se aplica · Entonces al final de RF-36: «Crear cuenta muestra «Incluye {n} días de prueba con todas las funciones. No pedimos tarjeta.» con el `diasPrueba` de `GET plans`; con 0 o sin el dato, no aparece. `pack.branding` admite `lineasAcceso` (hasta 3 textos) y `correoSoporte`, opcionales.»
  · **Respuesta:** #27 RF-36 · P2 y P3 · **Verifica:** `grep -cF '`lineasAcceso` (hasta 3 textos)' SPEC`
- **C28** · Dado RF-37 · Cuando se aplica · Entonces al final de RF-37: «La primera vez es la de un admin sin ingreso anterior, una vez por persona y navegador. Ningún texto pone artículo ni adjetivo con género delante del nombre del trabajo («Tu {jobNoun} inicial», «Crear {jobNoun}», «Tu {jobNoun} quedó pendiente.»). La lista de pasos la ven solo los admins. La tarjeta del trabajo de muestra se muestra siempre; si no hay muestras, lleva a «Nuevo trabajo».»
  · **Respuesta:** #27 RF-37 · P1 a P4 · **Verifica:** `grep -cF 'La lista de pasos la ven solo los admins' SPEC`
- **C29** · Dado RF-38 · Cuando se aplica · Entonces al final de RF-38: «`/configuracion` lleva a `/configuracion/perfil`. En Avisos cada evento se rotula con su asunto de RF-30, sin descripción. Privacidad es pantalla del paquete con el contenido que entrega cada nicho. El menú acepta entradas propias del nicho (las preferencias de documentos, en `/configuracion/documentos`).»
  · **Respuesta:** #27 RF-35 · P3, RF-38 · P1 y P2 · **Verifica:** `grep -cF 'El menú acepta entradas propias del nicho' SPEC`
- **C30** · Dado RF-39 · Cuando se aplica · Entonces al final de RF-39: «Quien no es admin ve plan y uso, sin acciones ni historial. En `prueba` y `suspendida` ninguna tarjeta se marca «Tu plan».»
  · **Respuesta:** #27 RF-39 · P1 y P3 · **Verifica:** `grep -cF 'ninguna tarjeta se marca «Tu plan»' SPEC`
- **C31** · Dado RF-40 · Cuando se aplica · Entonces al final de RF-40: «La franja de cuota dice, bajo el límite, «Usaste {usados} de {limite} {unidad} de este mes. Al llegar al límite no podrás iniciar más {unidad} hasta el 1 de {mes}.» y, en el límite, «Llegaste al límite de {limite} {unidad} de este mes. Podrás iniciar más {unidad} el 1 de {mes} o al cambiar de plan.», ambas con «Ver planes»; `{unidad}` es el plural de lo que cuenta el cupo (RF-56). Con la cuenta suspendida no sale: manda la de suspensión. La franja de pago pendiente dice qué pasó y enlaza a Plan. Un aviso queda leído solo al pulsarlo o con marcar todo.»
  · **Respuesta:** #27 RF-39 · P2, RF-40 · P1 y P2 · **Verifica:** `grep -cF 'es el plural de lo que cuenta el cupo' SPEC`
- **C32** · Dado RF-41 · Cuando se aplica · Entonces al final de RF-41: «La consola muestra nombre y correo del operador (`GET plataforma/me`, solo lectura, 401 sin sesión) y «(tú)» junto a él en Operadores. El alta muestra el código QR, generado sin red, y la clave escrita. «Entrar como soporte» lleva al inicio del nicho. Si invitar a un operador devuelve el enlace (proveedor `consola`), se muestra con «Copiar enlace».»
  · **Respuesta:** #27 RF-41 · P1 a P4 · **Verifica:** `grep -cF 'se muestra con «Copiar enlace»' SPEC`
- **C33** · Dado RF-42 · Cuando se aplica · Entonces al final de RF-42: «Con días de prueba (`diasPrueba` de `GET plans`), la página los anuncia, con todas las funciones y sin pedir tarjeta.»
  · **Respuesta:** #27 RF-42 · P2 · **Verifica:** `grep -cF 'la página los anuncia' SPEC`

### Cierre

- **C34** · Dado el diff de la Spec · Cuando se revisa · Entonces las únicas líneas anteriores que cambian son la de versión
  y las filas RF-06, 07, 09, 10, 11, 14, 16, 18 a 28, 31 a 42 (31 líneas en total); fuera de las frases que C14, C18 y
  C25 reemplazan, cada una conserva su texto anterior, y no hay ningún ID nuevo.
  · **Verifica:** `git diff -M --word-diff origin/dev...HEAD -- docs/_md ':(exclude).fabrica'`; y `grep -cE '^\| (RF|RN)-[0-9]+ \|' SPEC` imprime `94`, como hoy.

## 6. Riesgos y supuestos
- **Riesgo:** nivel **alto** (`docs/_md/**`): nunca entra solo. Sin escrituras a base ni orquestador. La Spec pasa a ser
  norma: un texto mal transcrito guiará a las tareas siguientes, así que conviene revisarlo fila por fila.
- **Riesgo:** otra rama que cambie la Spec chocará con el renombrado.
- **S1** · «Las respuestas que di» = las líneas explícitas. Los «se acepta el supuesto» en bloque (tres tandas, más de 30
  specs) no se transcriben. Las aceptaciones con número (#27: S1, S3, S4) sí, con el contenido de la spec rehecha.
- **S2** · No entran las respuestas de construcción o pruebas: #18 INT-1 · P1 a P5 y P8, RF-14 · P1, el texto de
  `PRIVACIDAD.md` (RF-05 · P1, RF-08) y la firma de `htmlCorreo`; #22 RF-21 · P1, RF-23 · P3, INT-1 · P2; #27 RF-37 · P5 y
  P6, las condiciones de la dependencia del QR, INT-1 · P1 a P3 y la regla común.
- **S3** · Manda la Spec posterior: sin casilla de términos (#27 RF-36 · P1, RF-42 · P3) la reemplazó RF-55; «Contactar»
  por `mailto:` (RF-42 · P1) la reemplazó RF-54 (`/contacto`).
- **S4** · RF-40 · P1 decía «trabajos» y «trabajos nuevos»; con RF-56 se escribe el texto que hoy entrega el núcleo, con
  `{unidad}` (`capabase_core/src/plataforma/cuenta.ts:85-87`).
- **S5** · Donde un issue posterior o RF-43 cambió una respuesta, se escribe solo lo que sigue siendo cierto y no la
  regla nueva: #22 RF-23 · P4 («las suspendidas no» se sincronizan; #63 y #91 lo cambiaron), RF-21 · P4 («desde
  suspendida se contrata»; #92 y #123 agregan 409) y RF-24 · P3 (Flow no reanuda). Queda pendiente llevar esas reglas.
- **S6** · RF-27: la lista de apagables se limita a los eventos de la tabla de RF-30; el núcleo tiene hoy más eventos
  (`capabase_core/src/avisos/catalogo.ts:62-81`), decididos en otras tandas.
- **S7** · Choque entre dos respuestas de #18: INT-1 · P7 dice que el alta de operador queda `fallido`; RF-14 · P2,
  posterior, que no deja aviso. Se escribe la posterior (C16).
- **S8** · Los cobros «hasta 6 años»: #18 dejó la tarea de borrado a RF-28 y no se definió ninguna
  (`capabase_core/docs/PRIVACIDAD.md:94`: la aplicación no los borra). La Spec dice solo cuánto se conservan.
- **S9** · RF-42: `/precios` usa hoy «Empieza con {n} días de prueba…» y no el literal de Crear cuenta; la Spec no fija
  el literal de precios.
- **S10** · Cambio de norma sin requisitos nuevos = versión 0.3.1, con el nombre del archivo igual al del cuerpo
  (`scripts/brain/spec-mapa.mjs:251`; skill `leer-spec`).

## 7. Preguntas abiertas
- P1 · ¿Quién escribe la Spec? La factory no puede. Opciones: una sesión normal (fuera de la factory) que aplique §4 y §5,
  o tú a mano; después `pnpm spec:mapa` y `pnpm spec:check`. · **Bloquea:** sí · **Se resuelve con:** tu respuesta en el issue.
- P2 · ¿Quieres también en la Spec los supuestos aceptados en bloque (S1)? Sería otra tarea. · **Bloquea:** no ·
  **Se resuelve con:** issue.md §Respuestas.
- P3 · La recepción propone partir en tres tareas. Se deja en una: el issue pide una y es un solo archivo normativo. ·
  **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas.

## 8. Fuera de la Spec
- «Actualizar medio de pago» en Plan y el enlace de cada aviso en `GET notifications`: las respuestas (#27 RF-39 · P2 y
  RF-40 · P2) los dejaron para issues de seguimiento; no se escriben como requisito.
- Una tarea que borre los cobros al cumplirse el plazo (S8).
