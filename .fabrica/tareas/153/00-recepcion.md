# Recepción · tarea 153 · Enlace de alta de operador: nunca en el log y en la respuesta solo fuera de producción (RF-14)

- **Interfaz:** APP | **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-14 | 70 · 1 (§1.5) | Sin ⚠. Cubre los tres puntos del issue: el enlace nunca en el log; sin proveedor de correo, el log avisa sin el enlace; `enlace` en la 201 de invitar solo con `CORREO_PROVEEDOR` en `consola` y `NODE_ENV` distinto de `production`. |
| RF-26 | 79 · (§1.7) | Adaptador de correo: `Correo.enviar` y su proveedor elegido (`correo.proveedor`, que RF-14 lee). Sin cambio de contrato. |
| RN-09 | 149 · 1 (§1.1, línea 36) | Sin proveedor de correo configurado, los avisos quedan en la consola. Lo que el issue pide para el log sale de aquí. |
| RF-30 | 83 · (§1.7) | Textos de `alta_operador` (asunto y cuerpo). No se cambian. |

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `capabase_core/src/plataforma/operadores.ts` | existe | `arrancar()` (líneas 150-152) escribe el enlace en el log con proveedor `consola`; `invitar()` (línea 306) devuelve `enlace` con solo mirar `correo.proveedor === "consola"`, sin `NODE_ENV`. Riesgo alto (`factory.config.json` reglas_proyecto: `capabase_core/src/plataforma/**`). |
| `capabase_core/src/avisos/correo.ts` | existe | `correoFromEnv` (líneas 66-78) cae a `consola` sin aviso si falta `BREVO_API_KEY` o `CORREO_REMITENTE` (o `CORREO_WEBHOOK_*`). Hace falta distinguir «sin proveedor» para el aviso del log. Riesgo alto (`capabase_core/src/avisos/**`). |
| `capabase_core/src/client-types.ts` | existe | Línea 38: comentario de `InvitacionOperador` («`enlace` llega solo con el proveedor de correo `consola`»); el issue pide ajustarlo a la regla de `NODE_ENV`. Sin riesgo de regla (no está en la lista). |
| `capabase_core/test/operadores.test.ts` | existe | Prueba C6 (línea 261: «sin correo el enlace sale una vez en el log») contradice RF-14 y hay que cambiarla. Prueba C30 (línea 750: la respuesta trae `enlace` con consola) hay que acotarla a desarrollo y agregar el caso producción. Es prueba del núcleo (revisor-codigo la mira). |
| `capabase_core/test/operadores-correo-real.test.ts` | existe | Pruebas de RF-14 con Brevo y webhook (C1 a C5). Deben seguir en verde; revisar que ninguna dependa del enlace en el log. |

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | Nada. El issue pide los tres puntos de RF-14 completos; no deja nada a otro pedido. | issue.md, «Qué se pide» 1-3 · Spec §1.5 (línea 70) |

## Dudas
- **Texto del log sin proveedor.** RF-14 dice que «el log avisa que falta configurarlo, sin el enlace», sin dar el texto. El constructor lo redacta en español sobrio, sin exclamaciones, sin nombres técnicos del secreto; no es un literal de la Spec.
- **Lectura de «con `CORREO_PROVEEDOR` en `consola`» (201 de invitar).** Supuesto que se escribe en la spec: el enlace sale solo si la variable `CORREO_PROVEEDOR` vale `consola` de forma explícita y `NODE_ENV` no es `production`. Un `CORREO_PROVEEDOR=brevo` sin `BREVO_API_KEY` cae a `consola` en el adaptador, pero la variable dice `brevo`: no hay enlace (RF-14: «con otro proveedor, nunca»). Si `CORREO_PROVEEDOR` no existe, el adaptador usa `consola` por omisión; RF-14 no lo dice: el redactor decide y lo escribe como supuesto.
- **Efecto en desarrollo.** Sin el enlace en el log, el primer operador de un ambiente de desarrollo solo lo recibe en la respuesta de invitar o en el correo. Es lo que pide RF-14; se anota en el informe final para `<responsable>`.
- **Tests existentes.** C6 y C30 del núcleo contradicen el texto nuevo; probador-rojo los ajusta en su rojo, no se dejan como están.
- **Ninguna decisión de producto.** El issue trae RF-14 completo y no hay cifras ni frenos pendientes.

## Riesgo previsible
alto: `capabase_core/src/plataforma/operadores.ts` y `capabase_core/src/avisos/correo.ts` caen en `factory.config.json` → `riesgo.reglas_proyecto` (nivel alto, con `excepto_tests`). No toca rutas del candado ni la tabla `FIJAS`. Para revisor-seguridad: el enlace lleva el secreto TOTP del alta, así que el cambio de no escribirlo en el log es de seguridad.
