# Tanda #27 · Tanda: capa estructural C · interfaces comunes

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 9 · listos 0 · parciales 0 · bloqueados 0 · por hacer 9
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | paquete y montaje | RF-34, RF-35 | sí | spec | — | 0 | — |
| 2 | acceso | RF-36 | no | spec | — | 0 | — |
| 3 | bienvenida | RF-37 | no | spec | — | 0 | — |
| 4 | configuración | RF-38 | no | spec | — | 0 | — |
| 5 | plan y facturación | RF-39 | no | spec | — | 0 | — |
| 6 | avisos y franjas | RF-40 | no | spec | — | 0 | — |
| 7 | consola del operador | RF-41 | no | spec | — | 0 | — |
| 8 | precios | RF-42 | no | spec | — | 0 | — |
| 9 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-34 | 1 | lista | — |
| RF-35 | 1 | lista | — |
| RF-36 | 2 | lista | — |
| RF-37 | 3 | lista | — |
| RF-38 | 4 | lista | — |
| RF-39 | 5 | lista | — |
| RF-40 | 6 | lista | — |
| RF-41 | 7 | lista | — |
| RF-42 | 8 | lista | — |
| INT-1 | 9 | lista | — |

## Preguntas para smorales-ia
- **RF-34** · P1 · ¿La lista de variables de RF-34 es cerrada (solo esas 10) o incluye sus parejas `-foreground`, `--input` y `--ring` que trae el prompt base de v0? · **Bloquea:** no · **Se resuelve con:** Spec RF-34 (la lista literal después de «solo»; esta spec la toma cerrada, S1). Si el responsable la amplía, cambia la Spec y la lista de C9 (c).
- **RF-35** · P1 · ¿El redirect sin sesión debería ir a `/entrar` en vez de a la portada `/`? · **Bloquea:** no · **Se resuelve con:** Spec RF-35 no cambia el destino; diseño §13.2 dice que la portada enlaza a `/entrar`. Se mantiene `/`.
- **RF-35** · P2 · ¿La consola necesita una redirección en el middleware para `/plataforma/**` sin cookie de operador? · **Bloquea:** no · **Se resuelve con:** spec de RF-41 de esta tanda (Spec RF-41 «entrar en dos pasos»); RF-35 solo la deja fuera del redirect de usuario.
- **RF-35** · P3 · `/configuracion/privacidad` re-exporta un módulo del paquete; si RF-38 decide que «la actual, movida aquí» sigue siendo código del nicho, su spec cambia ese archivo de página del nicho · **Bloquea:** no · **Se resuelve con:** spec de RF-38 (Spec RF-38).
- **RF-36** · P1 · ¿Crear cuenta lleva la casilla «Acepto los términos y la política de privacidad» de `v0/acceso`, y a qué páginas enlaza? · **Bloquea:** no (la spec la deja fuera: RF-36 enumera los campos y no hay páginas de términos) · **Se resuelve con:** Spec RF-36; una RF de páginas legales si se quiere.
- **RF-36** · P2 · ¿Crear cuenta muestra «Incluye {n} días de prueba…»? Exige que un endpoint público entregue los días de prueba (RN-07 prohíbe la constante) · **Bloquea:** no (la spec la deja fuera) · **Se resuelve con:** Spec RF-10/RF-11 (`GET plans` o `GET pack` con los días de prueba).
- **RF-36** · P3 · ¿Qué tres líneas («Así funciona {producto}») y qué correo de soporte muestra cada nicho en el marco de acceso? · **Bloquea:** no (sin ellas el marco no muestra panel ni pie, S4) · **Se resuelve con:** `pack.branding` o una línea en la Spec RF-35.
- **RF-36** · P4 · La portada de cada nicho sigue con su tarjeta de acceso hasta que el montaje (RF-35, diseño §13.2) la enlace a `/entrar` y `/crear-cuenta`; ¿lo hace el bloque 1 o el de integración? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-35.md` y `01-spec-INT-1.md` de esta tanda.
- **RF-37** · P1 · ¿«La primera vez que entra el admin» es el admin que nunca entró con contraseña, una sola vez por navegador (S1), o solo la sesión que abre «Crear cuenta» (y entonces RF-36 redirige a `/bienvenida`)? · **Bloquea:** no · **Se resuelve con:** Spec RF-37 y diseño §11 (no lo precisan); `01-spec-RF-31.md:254` de #22.
- **RF-37** · P2 · Con un `jobNoun` femenino (jurídico: «operación», `capausuario_nicho_juridico/lib/pack.ts:305`) los textos de la v0 salen «Primer operación», «Crear un operación» y «Tu primer operación quedó pendiente.»: ¿se dejan literales como la v0 (supuesto de esta spec) o se reescriben sin artículo ni adjetivo? · **Bloquea:** no · **Se resuelve con:** v0 `asistente-bienvenida.tsx:84,108-109`, `lista-bienvenida.tsx:52`, `paso-primer-trabajo.tsx:82`; RN-06.
- **RF-37** · P3 · ¿La tarjeta «Primeros pasos» la ven solo los admin (S3) o todas las personas de la empresa? · **Bloquea:** no · **Se resuelve con:** Spec RF-37 (no nombra roles); `handler.ts:241` («cualquier rol lee»).
- **RF-37** · P4 · ¿La tarjeta del trabajo de muestra se muestra siempre y el 404 lleva a «Nuevo trabajo» (S4, RF-32), o el núcleo debe decir de antemano si el pack tiene muestras (cambio a RF-32, otro pedido)? · **Bloquea:** no · **Se resuelve con:** Spec RF-32; `types.ts:265-269`; diseño §11.
- **RF-37** · P5 · Contrato con el montaje de RF-35 (bloque 1): ¿el nicho monta `PaginaBienvenida` y `ListaBienvenida` desde `@capabase/estructura` pasándoles `hrefInicio` y `hrefNuevoTrabajo`, como supone esta spec? Si `01-spec-RF-35.md` elige otros nombres o una configuración común del paquete, se alinea en INT-1 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-35.md` y `01-spec-INT-1.md` de esta tanda.
- **RF-37** · P6 · ¿El bloque 1 (RF-34) deja la configuración de pruebas del paquete (vitest, entorno de navegador, Testing Library) que piden C4–C27 (S5)? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-34.md` de esta tanda.
- **RF-38** · P1 · ¿Qué rótulo (y descripción, si la hay) muestra cada evento en Configuración › Avisos? La Spec fija solo el asunto del correo (RF-30) y v0 trae eventos inventados que no son los del catálogo · **Bloquea:** no (se construye con S4) · **Se resuelve con:** Spec RF-27/RF-30, `capabase_core/src/avisos/catalogo.ts`
- **RF-38** · P2 · ¿Qué pasa con la página actual `/configuracion` de cada nicho (pestañas Perfil, Equipo y Preferencias)? ¿Redirige a `/configuracion/perfil`? ¿Y dónde quedan las preferencias de documentos (idioma, formato, nivel, aviso por correo), que RF-38 no nombra? · **Bloquea:** no (este bloque no la toca, salvo sacar la privacidad) · **Se resuelve con:** Spec RF-35/RF-38, diseño §13.2
- **RF-39** · P1 · Una persona que no es admin (o la sesión de soporte), ¿ve en Plan solo la tarjeta y el uso con «Solo un administrador puede cambiar esto», sin selector ni historial (S4)? · **Bloquea:** no (S4) · **Se resuelve con:** Spec RF-39 y RF-38 (no dicen qué ve cada rol en Plan); respuesta de smorales-ia.
- **RF-39** · P2 · Con la cuenta en `pago_pendiente` o `suspendida (impago)`, ¿qué hace «Actualizar medio de pago» (franja de RF-11 y botón del v0)? No hay endpoint para eso ni campo `ultimoErrorPago` en `GET account`; hoy se deja fuera · **Bloquea:** no · **Se resuelve con:** Spec RF-39 y RF-23; respuesta de smorales-ia (si se quiere, es una RF nueva del núcleo).
- **RF-39** · P3 · En `prueba` y `suspendida`, ¿el selector deja contratar también el plan de la cuenta, sin marcarlo «Tu plan» (S3)? · **Bloquea:** no (S3) · **Se resuelve con:** Spec RF-39 y Respuestas RF-20 · P1 y P3 de #22; respuesta de smorales-ia.
- **RF-40** · P1 · ¿La franja de cuota dice «Usaste {usados} de {limite} trabajos de este mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de {mes}.» con «Ver planes», y sale igual al 100 % y en una cuenta suspendida? · **Bloquea:** no · **Se resuelve con:** Spec RF-40 (sin texto) y `v0/avisos/lib/mock.ts:50-54`; la spec RF-11 de la tanda #18 la dejó fuera por no tener texto (su S8). Esta spec toma S1 y S2; otra respuesta cambia solo el texto de C1, C2 y C17.
- **RF-40** · P2 · ¿Cada aviso debe llevar a su pantalla al pulsarlo? RF-30 dice que «los enlaces llevan a la pantalla indicada», pero `GET notifications` no entrega el enlace (`capabase_core/src/avisos/avisos.ts:48`). · **Bloquea:** no · **Se resuelve con:** Spec RF-25 (lo que entrega el canal app). Esta spec solo marca leído al pulsar; sumar el enlace cambia RF-25 en el núcleo y sería otra tarea.
- **RF-41** · P1 · ¿Se agrega al núcleo una ruta que diga quién es el operador de la sesión, para mostrar su nombre y correo en el marco y marcar «(tú)» en Operadores, como el v0? · **Bloquea:** no (S9) · **Se resuelve con:** Spec RF-14/RF-16 (no la listan; `rutas.ts:110-138`); respuesta de smorales-ia.
- **RF-41** · P2 · ¿Se acepta una dependencia nueva en el paquete para dibujar el QR del alta (S3), o la inscripción queda solo con la clave escrita a mano? · **Bloquea:** no (S3) · **Se resuelve con:** `.fabrica/tareas/18/01-spec-RF-14.md:143-144` y el v0 (`alta-operador.tsx:156-161`); respuesta de smorales-ia.
- **RF-41** · P3 · ¿A qué pantalla de la app lleva «Entrar como soporte»: `/avisos` (S7) o el inicio de cada nicho? · **Bloquea:** no · **Se resuelve con:** Spec RF-17 y RF-41 (no lo dicen); respuesta de smorales-ia.
- **RF-41** · P4 · Con el proveedor de correo `consola`, `POST plataforma/operators` devuelve el enlace de alta y no lo deja en el log (`operadores.ts:303-311`): ¿la consola lo muestra al invitar, para que se pueda probar sin correo? · **Bloquea:** no (se deja fuera) · **Se resuelve con:** Spec RF-14 y RN-09; respuesta de smorales-ia.
- **RF-42** · P1 · ¿A dónde lleva «Contactar» en `/precios` para un plan sin precio (y en la lista vacía)? La spec lo manda a `/crear-cuenta` (S2) · **Bloquea:** no · **Se resuelve con:** Spec RF-42 (no dice el destino), RN-07 y diseño §7.1; respuesta de smorales-ia (una página o un correo de contacto sería un dato nuevo del pack o una RF).
- **RF-42** · P2 · ¿`/precios` muestra «Empieza con {n} días de prueba con todas las funciones. No pedimos tarjeta.»? Exige que una ruta pública entregue los días de prueba (RN-07 prohíbe la constante; misma pregunta que `01-spec-RF-36.md` P2) · **Bloquea:** no (la spec la deja fuera) · **Se resuelve con:** Spec RF-10/RF-11 (`GET plans` o `GET pack` con los días de prueba); respuesta de smorales-ia.
- **RF-42** · P3 · ¿El pie lleva enlaces a «Términos de servicio» y «Política de privacidad»? No hay páginas públicas a las que enlazar (misma pregunta que `01-spec-RF-36.md` P1) · **Bloquea:** no (la spec los deja fuera) · **Se resuelve con:** una RF de páginas legales si se quiere.
- **INT-1** · P1 · Choque entre specs de la tanda sobre el archivo de página del nicho: RF-35 · C5 pide que cada uno «re-exporte por defecto» `@capabase/estructura/rutas/<módulo>`; RF-36 · C27 pide `"/dashboard"`/`"/inicio"` en las de acceso; RF-38 · C31 pide que las 12 de configuración contengan `@capabase/estructura/configuracion` (que `…/rutas/configuracion-<x>` no contiene) y RF-38 §3 que Privacidad reciba el contenido de cada nicho; y la bienvenida necesita los valores del nicho (C5 de aquí). Un mismo archivo no cumple a la vez un `export { default } from …` literal y esos textos. ¿Qué criterio cede? Propuesta: RF-35 · C5 se lee «importa su pantalla de `@capabase/estructura` y la exporta por defecto, pasando solo valores del nicho», y RF-38 · C31 acepta también `@capabase/estructura/rutas/configuracion-<x>`. · **Bloquea:** no para INT-1 (C2 y C5 valen con las dos formas); sí conviene resolverlo antes de construir el bloque 2, porque el test de RF-35 · C5 queda en un bloque cerrado y no se toca · **Se resuelve con:** Spec RF-35 («re-exportan las rutas comunes») y RF-38 («Privacidad (la actual, movida aquí)»); `01-spec-RF-35.md` P3; respuesta de smorales-ia.
- **INT-1** · P2 · Entorno de pruebas del paquete: RF-34 · S3 lo fija en node sin `jsdom`, mientras RF-36, RF-37, RF-38 y RF-39 (bloques 2–5) prueban con clics y suponen `jsdom` y Testing Library dejados por el bloque 1, y solo RF-40 (bloque 6) los suma. ¿Se suman en el bloque 1? · **Bloquea:** no (INT-1 los suma solo si faltan, S1) · **Se resuelve con:** `01-spec-RF-34.md` S3 y `01-spec-RF-40.md` S4; respuesta de smorales-ia.
- **INT-1** · P3 · Carpetas comunes repetidas: `src/comun/` (RF-36, RF-37, RF-40) y `src/componentes/comun/` (RF-39, RF-41) traen cada una su `use-accion` y su botón con gerundio; `src/lib/formato.ts` lo crean «si falta» RF-38, RF-39, RF-40, RF-41 y RF-42. INT-1 no los unifica (sería rehacer bloques); el revisor de código lo verá como duplicación. ¿Se fija una sola carpeta en las specs antes de construir? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-36.md` §4, `01-spec-RF-39.md` §4 y S1, `01-spec-RF-40.md` S5; respuesta de smorales-ia.
