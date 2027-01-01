# Spec · tarea 151 · Términos y privacidad: alinear baja y descarga con la app y ajustar plazos

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #151 · **Respuestas:** issue.md §Respuestas 1–5

## 1. Objetivo
Los términos y la política de privacidad del nicho jurídico (`/terminos` y `/privacidad`, que lee cualquier visitante y
acepta quien crea la cuenta) dicen hoy que la baja y la entrega de datos se piden por correo. Desde #90 el administrador
las hace solo desde Configuración → Privacidad. Esta tarea cambia nueve párrafos de `TEXTOS_LEGALES` para que digan lo que
hace la app y fija los plazos que pidió el responsable. El texto sigue como borrador.

## 2. Contexto (fuentes)
- RF-55 (Spec §1.12): `/terminos` y `/privacidad` muestran los textos del nicho con versión y fecha; los textos de partida
  son un borrador con los datos de la empresa en `______` y se muestran como «Versión preliminar» hasta que el responsable
  los apruebe. El contenido lo decide el responsable: aquí, con issue.md §Cambios 1–7 y §Respuestas 1–5.
- RN-07 (Spec §1.1): un plan sin precio se muestra «A convenir» (el rótulo literal que usa el párrafo de precios, C6).
- RN-05 (Spec §1.1): montos en CLP. Sustenta la Respuesta 4 (no se menciona el cobro en dólares).
- ADR-010: nada se aprueba sin una persona. `preliminar: true` y los datos de la empresa en `______` no cambian.
- Skill `reglas-proyecto` §Mensajes: un texto legal promete solo lo que el código hace hoy. Se contrastó con:
  - `capabase_core/docs/PRIVACIDAD.md` §6 y §7: el administrador descarga el `.zip` y da de baja desde Configuración →
    Privacidad, sección «Tus datos»;
  - `capabase_core/src/cobro/baja.ts`: la baja cancela el cobro en la pasarela antes de borrar; si la pasarela falla,
    responde 502 y no da de baja;
  - `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx`: «Descargar todos los datos» y «Dar de
    baja la cuenta»; `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx` solo la muestra al
    administrador;
  - `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.tsx:24`: la entrada «Privacidad» del menú de
    configuración lleva a `/configuracion/privacidad`.
- `docs/brain/INDICE.md` (fila de `legal.ts`): subir la versión obliga a aceptar de nuevo. Los plazos comerciales que
  cumple una persona y no el código no tienen ADR (pregunta pendiente, P3).
- El mapa no marca ⚠ en RF-55, RN-05 ni RN-07.

## 3. Alcance
**SÍ** (todo en `TEXTOS_LEGALES` de `capausuario_nicho_juridico/lib/legal.ts`)
- Términos, «Baja de la cuenta»: la baja la hace el administrador desde Configuración → Privacidad, es inmediata, cancela el
  cobro en la pasarela y no se puede deshacer. Sale el párrafo que pide cancelar el plan antes de la baja (issue §Cambios 1).
- Términos, «Tus datos y tus documentos son tuyos», y privacidad, «Tus derechos»: el administrador descarga todos los datos
  desde Configuración → Privacidad y, si no puede, los pide por correo con entrega en 10 días hábiles (issue §Cambios 2).
- Términos, «Devoluciones»: «no disponible» pasa a ser «más de 24 horas seguidas por una causa nuestra» (Respuesta 1).
- Términos, «Encargo de tratamiento de datos personales»: excepción de urgencia al aviso de 15 días. Oponerse equivale a
  cancelar con devolución de lo no usado (issue §Cambios 4).
- Términos, «Disponibilidad y responsabilidad»: el piso del tope pasa de un mes del plan a `______` UF (issue §Cambios 5 ·
  Respuesta 5).
- Términos, «Planes, precios y pagos»: el precio es neto más total con IVA, o «A convenir» (issue §Cambios 6 · RN-07). Sin
  mencionar dólares (Respuesta 4).
- Privacidad, «Tus derechos»: el reclamo ante la Agencia de Protección de Datos Personales va sin «cuando entre en
  funciones» (Respuesta 2).
- Pruebas nuevas de estos textos en `capausuario_nicho_juridico/lib/legal.test.ts` (issue §Pruebas).

**NO**
- Cambiar `version` («0.2»), `fecha` («2026-12-29») o `preliminar` (`true`), ni llenar `DATOS_EMPRESA` (Respuesta 3 · issue
  §Cuerpo).
- Tocar el comentario de cabecera de `legal.ts` (líneas 1–9), aunque diga que al cambiar el texto se sube la versión (P1).
- Cambiar otros párrafos, aunque nombren la baja o los plazos: «Cambios a estos términos» («pedir tus datos y la baja»),
  privacidad «Qué pasa si das de baja la cuenta» («antes de pedir la baja») y la lista de casos de «Devoluciones» (P4).
  Tampoco el arrepentimiento (10 días), los 45 días para devolver, el aviso de precio (30 días), el cierre (60 días), el tope
  de 12 meses, la mora, la prueba ni la conservación (issue §No cambian).
- Cambiar los textos de la portada en `capausuario_nicho_juridico/lib/pack.ts` (resguardo «Tus datos siguen siendo tuyos»,
  fijado por `capausuario_nicho_juridico/venta.test.ts` C8) (P4).
- Tocar `capabase_core/` o `capa_estructura_sass/` (la baja, la descarga y sus pantallas ya existen: #90).
- Cambiar `capausuario_nicho_juridico/legal.test.ts` (tarea 89): su C1 sigue en verde porque la versión y la fecha no cambian.
- Mencionar un cobro en dólares o la pasarela por su nombre (Respuesta 4; C3 de la tarea 89 prohíbe nombres de proveedores).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/legal.ts` | modificar | los 9 párrafos de C1–C7 |
| `capausuario_nicho_juridico/lib/legal.test.ts` | modificar | un `describe` nuevo «tarea 151» con C1–C9 (el de la tarea 82 queda igual) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** «Párrafo» es un elemento de `parrafos` de la sección con ese `titulo` exacto, en `TEXTOS_LEGALES.terminos`
o `TEXTOS_LEGALES.privacidad`. Cada texto exigido va en su propia línea entre acentos graves, que no forman parte del
texto: se compara carácter por carácter, con «→» U+2192, `______` de seis guiones bajos y las comillas angulares tal cual.

- **C1** · Dado `TEXTOS_LEGALES.terminos`, sección «Baja de la cuenta» · Cuando se leen sus `parrafos` · Entonces son
  exactamente 2, en este orden: (1) el texto de abajo y (2) el párrafo actual que empieza con «La baja borra del servicio
  las personas, las operaciones, los documentos, las matrices y los ajustes de tu estudio.», sin cambios. Ningún párrafo de
  `terminos` contiene «ejecutamos dentro de 10 días hábiles» ni «cancélalo antes de pedir la baja».
  `Cancelar el plan no borra los datos. El administrador da de baja la cuenta desde Configuración → Privacidad. La baja es inmediata, cancela el cobro en la pasarela y no se puede deshacer; descarga antes lo que necesites.`
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C1 · la baja se hace desde Privacidad y es inmediata»
- **C2** · Dado `TEXTOS_LEGALES` · Cuando se leen `terminos` «Tus datos y tus documentos son tuyos» y `privacidad` «Tus
  derechos» · Entonces el segundo párrafo (índice 1) de la primera y el tercero (índice 2) de la segunda son los dos
  exactamente el texto de abajo. Las dos secciones siguen con 3 y 4 párrafos, y los demás párrafos de cada una no cambian
  (salvo el de C7). Ningún párrafo de `terminos` ni de `privacidad` contiene «Lo entregamos dentro de 10 días hábiles» ni
  «un archivo con todos los datos del estudio o la baja de la cuenta».
  `El administrador descarga todos los datos desde Configuración → Privacidad en cualquier momento. Si no puede, lo pide al correo de contacto y se entrega en 10 días hábiles.`
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C2 · la descarga de todos los datos se hace desde Privacidad»
- **C3** · Dado `terminos`, sección «Devoluciones» · Cuando se lee su segundo párrafo (índice 1) · Entonces es exactamente
  el texto de abajo.
  `Devolvemos también los cobros duplicados o hechos por error y la parte del período en que el servicio no estuvo disponible por más de 24 horas seguidas por una causa nuestra. Fuera de esos casos y de los que fija la ley, un período ya iniciado no se devuelve.`
  · **Respuesta:** issue.md §Respuestas 1
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C3 · no disponible son más de 24 horas seguidas»
- **C4** · Dado `terminos`, sección «Encargo de tratamiento de datos personales» · Cuando se lee su quinto párrafo (índice
  4) · Entonces es exactamente el texto de abajo.
  `Tu estudio nos autoriza a encargar parte del tratamiento a las categorías de proveedores que indica la política de privacidad, solo para prestar el servicio, y seguimos respondiendo ante ti por ellos. Puedes pedir la lista vigente al correo de contacto. Si vamos a sumar o cambiar un proveedor que trate tus documentos, te avisamos con al menos 15 días de anticipación, salvo urgencia de seguridad o continuidad, en cuyo caso avisamos apenas se haga. Puedes oponerte, lo que equivale a cancelar tu plan con devolución de la parte no usada del período pagado.`
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C4 · proveedor nuevo con excepción de urgencia»
- **C5** · Dado `terminos`, sección «Disponibilidad y responsabilidad» · Cuando se lee su tercer párrafo (índice 2) ·
  Entonces es exactamente el texto de abajo, y ningún párrafo de `terminos` contiene «un mes del plan».
  `Nuestra responsabilidad total se limita a lo que tu estudio pagó en los 12 meses anteriores al hecho o, si es mayor o estaba en prueba, a ______ UF. Este límite no se aplica en caso de dolo o culpa grave, ni a los derechos que la ley no permite limitar.`
  · **Respuesta:** issue.md §Respuestas 5
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C5 · piso del tope en UF sin monto»
- **C6** · Dado `terminos`, sección «Planes, precios y pagos» · Cuando se lee su primer párrafo (índice 0) · Entonces es
  exactamente el texto de abajo (con «A convenir» entre comillas angulares dentro del texto), y ningún párrafo de
  `terminos` ni de `privacidad` contiene «USD», «US$» ni «dólar» (sin distinguir mayúsculas).
  `Los planes, con su precio mensual neto y su total con IVA, o «A convenir», y sus límites de operaciones y personas, se muestran en la página de planes. Antes de contratar ves el neto, el IVA y el total que se va a cobrar.`
  · **Respuesta:** issue.md §Respuestas 4
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C6 · precio neto y total con IVA o A convenir, sin dólares»
- **C7** · Dado `privacidad`, sección «Tus derechos» · Cuando se lee su cuarto párrafo (índice 3) · Entonces es exactamente
  el texto de abajo, y ningún párrafo de `privacidad` contiene «cuando entre en funciones».
  `Si no respondemos o no estás de acuerdo con la respuesta, puedes reclamar ante la Agencia de Protección de Datos Personales o ante los tribunales.`
  · **Respuesta:** issue.md §Respuestas 2
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C7 · reclamo ante la Agencia sin condición»
- **C8** · Dado el código de la app (fuentes de §2) · Cuando la prueba lee, como texto,
  `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` y
  `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.tsx`, y comprueba que existe
  `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` · Entonces el primero contiene «Descargar todos
  los datos» y «Dar de baja la cuenta», el segundo contiene `etiqueta: "Privacidad", href: "/configuracion/privacidad"` y el
  archivo existe. Así, la ruta «Configuración → Privacidad» que nombran C1 y C2 existe en el código. Si una pantalla cambia
  de nombre, la prueba falla antes de que el texto legal prometa algo que no está.
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C8 · la baja y la descarga existen en Configuración → Privacidad»
- **C9** · Dado `TEXTOS_LEGALES` tras el cambio · Cuando se leen · Entonces `version` es «0.2», `fecha` es «2026-12-29» y
  `preliminar` es `true`. En `terminos`, «Devoluciones» contiene «dentro de los 10 días siguientes al pago» y «a más tardar
  dentro de 45 días»; «Planes, precios y pagos», «al menos 30 días de anticipación»; «Suspensión y término por nuestra
  parte», «al menos 60 días de anticipación»; «Período de prueba», «14 días de prueba gratuita»; «Atraso en el pago»,
  «Durante 10 días». En `privacidad`, «Cuánto tiempo los guardamos» contiene «24 meses si no lo cambia» y «en unas 8
  semanas». Los dos documentos siguen conteniendo «Razón social: ______» y «Correo de contacto: ______».
  · **Respuesta:** issue.md §Respuestas 3
  · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C9 · versión, borrador y plazos que no cambian». Además,
  `git diff --unified=0 origin/dev...HEAD -- capausuario_nicho_juridico/lib/legal.ts ':(exclude).fabrica'`: las líneas que
  empiezan con un solo `-` son 9 y son los párrafos que en `origin/dev` están en las líneas 81, 105, 119, 120, 128, 139,
  154, 248 y 249 de `legal.ts`.

No aplica la Regla D ni un camino de error en pantalla: la tarea no agrega una mutación ni un botón, solo cambia textos que
se muestran fijos.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No escribe en la base ni en la pasarela; solo cambia texto estático.
- **Riesgo legal:** el texto sigue en borrador («Versión preliminar»). Con la versión en «0.2» (Respuesta 3), quien ya
  aceptó la 0.2 no ve el aviso para aceptar de nuevo (RF-55 lo pide solo cuando cambia la versión). Como el texto no está
  aprobado, la Respuesta 3 manda (P1).
- **Nivel esperado: bajo.** `lib/legal.ts` y su prueba no están en la lista alta ni media de `referencia.md` §Contrato de
  riesgo ni en la skill `reglas-proyecto` §Qué mira cada agente. Subiría a **medio** si el diff tocara `app/api/**` o pasara
  el límite de líneas, y a **alto** si tocara `capabase_core/src/**`, un `CLAUDE.md`, `docs/_md/**` o `docs/brain/**`:
  todo eso está en el NO.
- **S1 · «La baja es inmediata»** (texto literal de issue §Cambios 1) vale cuando la baja se completa. Si la pasarela
  falla (502) o la suscripción necesita revisión (409), la cuenta no se da de baja y el administrador ve el mensaje del
  núcleo (`capabase_core/src/cobro/baja.ts:20-21` · `PRIVACIDAD.md` §7). El texto no promete una baja que no ocurra.
- **S2 · Los plazos en días y horas** (10 días hábiles para entregar los datos si el administrador no puede descargarlos,
  24 horas seguidas, 15 días de aviso, la devolución de lo no usado) los cumple una persona, no el código. Los fija el
  responsable en el issue (issue §Cambios 2 y 4 · Respuesta 1).
- **S3 · «A convenir»** va con mayúscula inicial, como lo muestra la app (RN-07 · `capa_estructura_sass/src/lib/formato.ts:43`).
  El issue lo escribe en minúscula.
- **S4 · Las pruebas «de #115»** que nombra el issue son `capausuario_nicho_juridico/lib/legal.test.ts` (recepción). Su
  cabecera dice «Tarea 82 · C15». Ninguna prueba actual fija los 9 párrafos que cambian, comprobado con Grep de «días
  hábiles», «entre en funciones» y «un mes del plan» en `*.test.ts`. Por eso las pruebas de esta tarea se agregan como un
  `describe` nuevo. `capausuario_nicho_juridico/venta.test.ts` C8 prohíbe en los textos públicos «la baja los borra» y
  «exportar todo»: los textos de C1–C7 no las contienen.

## 7. Preguntas abiertas
- P1 · El comentario de cabecera de `legal.ts` (líneas 4–5) y el propio párrafo «Cambios a estos términos» dicen que un
  cambio de texto publica una versión nueva. La Respuesta 3 la deja en 0.2 mientras el texto sea preliminar. ¿Al aprobar el
  texto se sube la versión y se actualiza ese comentario? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas 3 ·
  RF-55
- P2 · RF-44 (Spec §1.10) tiene un cobro en dólares con Lemon Squeezy (`capa_estructura_sass/src/publico/tarjeta-plan.tsx:20`
  muestra `precioUsd`). La Respuesta 4 deja fuera los dólares porque el jurídico cobra en pesos. Si algún día el jurídico
  activa ese cobro, el párrafo de precios (C6) quedaría incompleto. · **Bloquea:** no · **Se resuelve con:** issue.md
  §Respuestas 4 · RF-44
- P3 · Los plazos comerciales que cumple una persona (10 días hábiles, 24 horas, 15 días, la devolución de lo no usado)
  siguen sin ADR, como ya anota el índice. ¿Se registran en un ADR al aprobar los textos? · **Bloquea:** no · **Se resuelve
  con:** `docs/brain/INDICE.md` (fila de `legal.ts`)
- P4 · Otros textos siguen hablando de «pedir» la baja o los datos: «Cambios a estos términos», privacidad «Qué pasa si das
  de baja la cuenta» y el resguardo de la portada en `lib/pack.ts` («nos pides un archivo… pides la baja»). «Devoluciones»
  tampoco lista la devolución por oponerse a un proveedor nuevo ni la del cierre del servicio. El issue no los nombra. ¿Van
  en otro pedido? · **Bloquea:** no · **Se resuelve con:** issue.md §Cambios (solo nombra las líneas 81, 105, 119-120, 128,
  139, 154, 248 y 249)

## 8. Fuera de la Spec
- El contenido de cada cláusula (plazos, tope en UF, excepción de urgencia, devoluciones) no lo fija la Spec: RF-55 solo
  exige los textos, su versión y su borrador. Entra porque lo decide el responsable en el issue y sus Respuestas.
- La mención de un cobro en dólares (issue §Cambios 6, segunda frase) no entra: la Respuesta 4 la omite.
- La fecha «1-dic-2026» de issue §Cambios 7 no entra al texto: la Respuesta 2 fija el párrafo literal sin fecha.
