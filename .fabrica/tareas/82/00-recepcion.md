# Recepción · tarea 82 · Contrato de conversión con el embudo iapro

- **Interfaz:** APP
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| §1.9 Interfaces comunes | 125 · 14 | Sección que el issue nombra como «§1.9 bienvenida o §1.10 pantallas». |
| RF-36 Pantallas de acceso (crear cuenta) | 131 · 1 | Alta de `/crear-cuenta`: aquí se conservan `origen`, `l` y `utm_*`. |
| RF-37 Bienvenida | 132 · 1 | Alternativa que nombra el issue (§1.9 bienvenida). |
| RN-09 | 149 (§1.1 fila del mapa: 34) · 1 | El issue cita RN-09 para «sin variables no se envía nada y la app funciona igual». La RN-09 de la Spec trata de la ausencia de proveedor de correo (ver Dudas). |
| Requisito nuevo sin RF (lo pide el issue) | — | Conversión al embudo: alta, primer pago y cancelación. No existe en la Spec hoy. |

El issue nombra «§1.10 pantallas»: en la Spec §1.10 (línea 139 · 12) son los proveedores de pago (RF-43, RF-44), no pantallas. Ver Dudas.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capausuario_nicho_juridico/app/crear-cuenta/page.tsx | existe | Página de alta del nicho jurídico; recibe `origen`, `l`, `utm_*` del enlace de entrada. |
| capa_estructura_sass/src/acceso/paginas.tsx | existe | Página común de crear cuenta (RF-36); pasa los parámetros al formulario. |
| capa_estructura_sass/src/acceso/form-crear-cuenta.tsx | existe | Formulario de alta; ya trae la casilla de términos y privacidad (`casilla-terminos.tsx`), de ahí sale `privacidadAceptadaEn`. |
| capabase_core/src/plataforma/suscripciones.ts | existe | Único que cambia el estado de la cuenta (`crearPrueba`, `pagoConfirmado`, `cerrarCancelacion`): aquí se dispara el aviso. |
| capabase_core/src/cobro/aplicar.ts | existe | Aplica el pago confirmado; posible punto para «primer pago». |
| capabase_core/src/api/handler.ts | existe | Solo si el alta o la cancelación pasan por una ruta del handler (a confirmar en la spec). |
| capabase_core/src/embudo/conversion.ts | a crear | Cliente del aviso: firma HMAC-SHA256, reintentos 5xx o red, sin romper el alta ni el pago. Núcleo, porque sirve a todos los nichos. |
| capabase_core/test/embudo-conversion.test.ts | a crear | Prueba con `fetch` simulado: firma, reintentos, 4xx sin reintento, sin variables no envía nada. |
| capa_estructura_sass/01-diseno-construccion.md | existe | §15 de variables de entorno: anotar `EMBUDO_URL` y `CONVERSION_HMAC_SECRET` (sin valores). |

## Riesgo previsible
**alto.** `capabase_core/src/api/**` es riesgo alto según la skill `reglas-proyecto`, y el cambio toca el cobro y el estado de la cuenta (`suscripciones.ts`, `cobro/aplicar.ts`). Si el cambio llega a `capausuario_nicho_*/app/api/**`, sería medio. No toca rutas del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número (otro repo) | La ruta `POST /api/conversion` del embudo ya está hecha en `smorales-ia/sitio_embudo_venta` (PR #126). No es de este repo y no la puedo leer aquí. | issue #82 «Estado del otro lado» |

## Dudas
- **Momento de «cuenta cancelada».** El issue dice «al cancelarse la cuenta». En el código hay dos momentos: la marca `cancelarAlFinal` (la persona pide cancelar) y `cerrarCancelacion` (vence el período y pasa a `suspendida (cancelacion)`). La spec debe elegir uno; supuesto: el de `cerrarCancelacion`, porque es cuando la cuenta se cierra. Lo decide el redactor y `<responsable>` corrige.
- **«Primer pago confirmado».** `pagoConfirmado` también corre en los cobros siguientes. La spec debe decir cómo se reconoce el primero (p. ej. transición desde `prueba`). Supuesto del redactor: la primera vez que la cuenta pasa a `activa` desde `prueba`.
- **Dónde se guarda `origen`, `l` y `utm_*` durante el alta.** El issue dice «arrastrarlo por todo el alta», pero no dice si va en la URL, en `sessionStorage` o en una cookie, ni cuánto dura. La spec decide.
- **`privacidadAceptadaEn`.** La casilla de términos existe en el formulario (`casilla-terminos.tsx`), pero la Spec (RF-36) no dice que se guarde la fecha de aceptación. Si no hay fecha guardada, el aviso no puede llevar el campo que exige el embudo (422). Pregunta para la spec: ¿se guarda la fecha en el alta? Si no existe el dato, sale como decisión de producto.
- **Sección que nombra el issue.** Pide «§1.9 bienvenida o §1.10 pantallas». En la Spec, §1.9 trae RF-36/RF-37 y §1.10 son los proveedores de pago. Supuesto: el requisito va en §1.9 (RF-36 y RF-37). El redactor lo escribe ahí.
- **RN-09.** El issue la cita como «sin variables no se envía nada y la app funciona igual». La RN-09 de la Spec es otra (proveedor de correo). Supuesto: el requisito nuevo lleva su propia RN o se deja escrito en la spec sin citar RN-09. Lo decide el redactor.
- **Requisito nuevo en la Spec.** El issue pide que la Spec se amplíe. Es un cambio de alcance del producto y lo pide `<responsable>`, así que no se bloquea. El redactor escribe el requisito como nuevo, sin número, hasta que el mapa le asigne uno.
- **Variables en Doppler.** `EMBUDO_URL` y `CONVERSION_HMAC_SECRET` van en Doppler (`dev` y `prd`) y el secreto en Railway lo pone `<responsable>` a mano. El código no puede depender de que existan: sin variables, no se envía nada y la app sigue. Eso no bloquea la construcción.
- **Verificación de la ruta del embudo.** La ruta y su tolerancia de 300 s vienen del issue. No se pueden comprobar desde este repo.
