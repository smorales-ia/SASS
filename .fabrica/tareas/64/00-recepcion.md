# Recepción · tarea 64 · Tanda: cierre 2 · seguridad, acceso y venta

- **Interfaz:** APP | transversal no aplica (la tanda toca núcleo y nicho jurídico; las interfaces de la config son `APP`)
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-45 | 159 · 1 (§1.11, 151 · 17) | Archivos servidos sin riesgo: tipo por extensión y contenido, también para lo ya guardado |
| RF-46 | 160 · 1 (§1.11) | Cabeceras de seguridad; visor y paso a pago deben seguir funcionando |
| RF-47 | 161 · 1 (§1.11) | Límite por IP; se guarda en `intentos` con IP en SHA-256; amplía RF-05 |
| RF-48 | 162 · 1 (§1.11) | Registro de errores con `SENTRY_DSN`; sin datos personales ni cuerpos |
| RF-49 | 163 · 1 (§1.11) | Respaldo diario (tarea de RF-28); retención 14 diarios y 8 semanales; restauración solo sobre base vacía |
| RF-50 | 164 · 1 (§1.11) | Ingreso con Google (OIDC, `state`, `nonce`, PKCE); se apaga sin variables |
| RF-51 | 165 · 1 (§1.11) | Segundo factor TOTP con las piezas de RF-14; mismo `plataforma/totp.ts` que indica el issue |
| RF-52 | 166 · 1 (§1.11) | Cierre por inactividad: 30 min, 1 h, 8 h (omisión) o nunca |
| RF-53 | 172 · 1 (§1.12, 168 · 10) | Página de venta del nicho jurídico; los planes salen de RF-42 |
| RF-54 | 173 · 1 (§1.12) | Contacto `/contacto` y `POST contacto`; 5 por hora por IP; campo trampa |
| RF-55 | 174 · 1 (§1.12) | `/terminos` y `/privacidad` con versión y fecha; «Versión preliminar» hasta aprobación |
| RF-56 | 175 · 1 (§1.12) | `trabajosMes` cuenta operaciones (incluye informe final RF-71, tanda 4); semilla de planes RF-10 |
| RF-57 | 176 · 1 (§1.12) | `precioMensual` neto; IVA con `CAPABASE_IVA` (19 por omisión); cobro guarda neto, IVA y total |
| INT-1 | — (bloque de integración de la tanda) | No es una RF de la Spec |

Lectura: la Spec se leyó solo en §1.11 (líneas 151 a 167) y §1.12 (168 a 177). Ningún ID del pedido tiene ⚠ en el mapa.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | archivos y cabeceras | RF-45, RF-46 | sí |
| 2 | límites por IP e inactividad | RF-47, RF-52 | no |
| 3 | ingreso con Google y segundo factor | RF-50, RF-51 | no |
| 4 | operaciones como unidad e IVA | RF-56, RF-57 | no |
| 5 | página de venta, contacto y textos legales | RF-53, RF-54, RF-55 | no |
| 6 | errores y respaldo | RF-48, RF-49 | no |
| 7 | integración | INT-1 | no |

Se sigue el orden sugerido del issue. «Base» = sí en el bloque 1 porque el issue lo marca como base (cabeceras y descarga de archivos afectan al visor y al paso a pago).

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `capabase_core/src/api/handler.ts` | existe | Ruta `GET jobs/:id/files/:archivo` (línea 381) que RF-45 corrige; rutas nuevas de contacto, Google, TOTP de empresa, respaldo y límites |
| `capabase_core/src/api/rutas.ts` | existe | Una fila de `RUTAS` por ruta nueva (RO-118) |
| `capabase_core/src/auth/intentos.ts` | existe | Límite por IP de RF-47 sobre la colección `intentos` |
| `capabase_core/src/auth/auth.ts`, `auth/sesiones.ts` | existen | Google (RF-50), segundo factor al entrar (RF-51) y cierre por inactividad (RF-52) |
| `capabase_core/src/plataforma/totp.ts` | existe | Reutilizado para RF-51 (TOTP y códigos de respaldo) |
| `capabase_core/src/tareas/tareas.ts`, `tareas/limpieza.ts` | existen | Base de la tarea `respaldo` (RF-49), que hoy no existe |
| `capabase_core/src/tareas/respaldo.ts` | a crear | Tarea diaria de respaldo y retención (RF-49) |
| `capabase_core/src/avisos/avisos.ts`, `avisos/correo.ts` | existen | Aviso a operadores por contacto (RF-54) y correo de quitar segundo factor (RF-51) |
| `capabase_core/src/plataforma/planes.ts`, `plataforma/limites.ts` | existen | Semilla de planes y conteo de `trabajosMes` (RF-56) |
| `capabase_core/src/cobro/contratar.ts`, `cobro/mercadopago.ts`, `cobro/proveedor.ts` | existen | IVA y total al proveedor (RF-57) |
| `capabase_core/src/cobro/contrato.test-kit.ts` | existe | Batería de contrato de Mercado Pago que el issue pide ampliar |
| `capabase_core/src/store/store.ts`, `store/file-store.ts`, `store/postgres-store.ts` | existen | Colecciones nuevas (`intentos`, `contactos`, `respaldos`) en los tres almacenes (RO-106) |
| `capabase_core/src/cuentas/verificacion.ts`, `cuentas/facturacion.ts` | existen | Aceptación de términos y versión al crear cuenta (RF-55) |
| `capausuario_nicho_juridico/middleware.ts` | existe | Cabeceras y autenticación del nicho (RF-46, RF-52); riesgo alto |
| `capausuario_nicho_juridico/next.config.ts` | existe | Cabeceras de seguridad y HSTS en producción (RF-46); riesgo alto |
| `capausuario_nicho_juridico/app/api/[...path]/route.ts` | existe | Monta la API completa; no se edita salvo que la spec lo exija |
| `capausuario_nicho_juridico/app/page.tsx` | existe | Portada de venta (RF-53) |
| `capausuario_nicho_juridico/app/precios/page.tsx` | existe | Botón «Contactar» hacia `/contacto` (RF-42, RF-54) |
| `capausuario_nicho_juridico/app/(app)/configuracion/seguridad/page.tsx` | existe | Activar segundo factor, elegir inactividad y quitar factor (RF-51, RF-52) |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | a crear | RF-54 |
| `capausuario_nicho_juridico/app/terminos/page.tsx`, `app/privacidad/page.tsx` | a crear | RF-55 |
| `capa_estructura_sass/src/publico/`, `capa_estructura_sass/src/acceso/` | existen | Componentes de portada, precios y acceso (`@capabase/estructura`); pantallas nuevas con ellos |
| `capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx` | existe | Sección de Seguridad (RF-51, RF-52) |
| `capa_estructura_sass/src/rutas/acceso.tsx`, `src/rutas/entrar.tsx`, `src/rutas/crear-cuenta.tsx` | existen | Botón «Continuar con Google» (RF-50) y aceptación de términos (RF-55) |
| `package.json` y su lockfile | existen | Única dependencia nueva permitida: SDK oficial de Sentry (RF-48); riesgo alto |

## Riesgo previsible
**alto.** Tocan rutas de riesgo alto del contrato y de la skill `reglas-proyecto`:
- `capabase_core/src/api/handler.ts` y `rutas.ts` (`src/api/**`, alto por skill).
- `capabase_core/src/auth/**` (alto por skill): intentos, Google, segundo factor e inactividad.
- `capausuario_nicho_juridico/middleware.ts` (middleware de autenticación) y `next.config.ts` (configuración del framework).
- `package.json` y lockfile (dependencia del SDK de Sentry).

Medio: `capabase_core/src/cobro/**` y `app/api/**` si se tocan; el cambio de IVA afecta cobros reales.
No toca `.claude/`, `.github/`, `*.check.mjs` ni la tabla `FIJAS`. La tanda no lleva llave (la cabecera del issue no trae «Llave de tanda»).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #66 (tanda 4) | Informe final (RF-71) entra en el conteo de `trabajosMes` cuando exista; en esta tanda el conteo cubre escritura y cotejos | Spec §1.12 RF-56 · `capa_estructura_sass/06-plan-cierre-tandas.md` §1 |
| #67 (tanda 5) | Flow y Lemon Squeezy (RF-43, RF-44) y trabajo nocturno; en esta tanda, Mercado Pago es el único proveedor de cobro | `capa_estructura_sass/06-plan-cierre-tandas.md` §1 y §4 |

## Dudas
- Google y el alta de cuenta (RF-50 y RF-55): RF-55 exige aceptar términos al crear cuenta, pero RF-50 también crea cuenta por Google. La Spec no dice si ese alta también exige aceptar. Supuesto a escribir en la spec: sí, se pide aceptar antes de crear la cuenta por Google.
- RF-45 pide corregir también los archivos ya guardados: la spec debe decir cómo se aplica a los existentes (supuesto simple: se decide al servir, sin migrar).
- RF-57: el redondeo al peso y el monto en `POR_CONFIRMAR_MP` quedan para la prueba con cuenta real; no es decisión de producto.
- Dependencia de tanda 1 (#63): la plan dice que los requisitos de la tanda 1 deben estar en `dev`; el director lo verifica antes de construir.
- Sin decisión de producto: los precios siguen sin decidir y el issue pide no usar cifras reales.
