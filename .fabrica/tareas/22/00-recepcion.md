# Recepción · tarea 22 · Tanda: capa estructural B · cobro, tareas y bienvenida

- **Interfaz:** APP (`interfaces` de factory.config.json: núcleo `capabase_core`, solo backend)
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
Tanda de 11 RF de la Spec v0.2.0 (capítulo §1, mapa `docs/brain/spec-mapa.md`). Ninguna lleva ⚠ en el mapa.

| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-18 | 83 · 1 (§1.6) | Proveedor de cobro e interfaz `ProveedorCobro` con batería de contrato; el mapa la cita también en §1.10 ×3 |
| RF-19 | 84 · 1 (§1.6) | Datos de facturación (`account/billing-profile`), validación RUT con `util/chile.ts` |
| RF-20 | 85 · 1 (§1.6) | Cobro manual (`account/subscribe` con proveedor manual) |
| RF-21 | 86 · 1 (§1.6) | Mercado Pago (suscripción, firma `x-signature`, consulta del recurso) |
| RF-22 | 87 · 1 (§1.6) | Historial y facturas (`account/payments`, interfaz `EmisorDte` manual) |
| RF-23 | 88 · 1 (§1.6) | Morosidad (`pago_pendiente`, `morosaDesde`) |
| RF-24 | 89 · 1 (§1.6) | Cambiar, cancelar y reanudar (`account/change-plan`) |
| RF-28 | 98 · 1 (§1.7) | Tareas programadas (`plataforma/tareas`, idempotente) |
| RF-31 | 127 · 1 (§1.8) | Estado de bienvenida (`GET onboarding`, pasos calculados de los datos) |
| RF-32 | 128 · 1 (§1.8) | Trabajo de muestra (`onboarding/sample-job`; pack `muestras`) |
| RF-33 | 129 · 1 (§1.8) | Secuencia de correos de bienvenida (eventos `bienvenida`, `prueba_*`) |

Diseño de referencia (no es normativo, lo manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` (§9, §11, §12, §14, §15) y
`capa_estructura_sass/referencias/mercadopago-suscripciones.md`. ADR-034 (vigente) fija el marco de la capa estructural.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `capabase_core/src/cobro/` | a crear | Módulo nuevo que pide el issue y ADR-034 (interfaz `ProveedorCobro`, adaptador Mercado Pago, manual) |
| `capabase_core/src/tareas/` | a crear | Módulo nuevo: tareas programadas idempotentes (RF-28, RF-33) |
| `capabase_core/src/bienvenida/` | a crear | Módulo nuevo: estado de bienvenida calculado (RF-31, RF-32) |
| `capabase_core/src/plataforma/cobros.ts` | existe | Cobro de la consola del operador (RF-16 y pagos manuales); revisar solape con `cobro/` antes de duplicar (FA-125) |
| `capabase_core/src/plataforma/suscripciones.ts` | existe | Suscripciones y planes ya existentes; cambiar, cancelar y reanudar (RF-24) pueden reutilizarlos |
| `capabase_core/src/plataforma/planes.ts`, `cuenta.ts` | existe | Planes y estado de cuenta; base de morosidad y cambio de plan |
| `capabase_core/src/datos/cobros-plataforma.ts` | existe | Persistencia de cobros de plataforma |
| `capabase_core/src/api/handler.ts` | existe | Montar las rutas nuevas (`account/*`, `onboarding/*`, `plataforma/tareas`) con sesión y rol en cada una |
| `capabase_core/src/api/rutas.ts` | existe | Tabla de rutas (`RUTAS`, `resolverRuta`) donde se declaran las rutas nuevas |
| `capabase_core/src/types.ts`, `capabase_core/src/index.ts` | existe | Tipos y exportaciones del SDK |
| `capabase_core/src/avisos/catalogo.ts`, `avisos/correo.ts` | existe | Catálogo de avisos y envío de correo para la secuencia de RF-33 |
| `capabase_core/src/util/chile.ts` | existe | `isValidRut`, `cleanRut`, `sumDecimals`, `equalDecimals` (reutilizar; no reimplementar) |
| `capabase_core/test/**` | a crear / existe | Pruebas de contrato de cobro (fetch simulado), tareas, bienvenida y rutas |
| `capausuario_nicho_juridico/lib/pack.ts` | existe | Declara `muestras` para RF-32; solo se lee, la tanda es de núcleo |

## Riesgo previsible
**alto.** Toca `capabase_core/src/api/**` (handler y rutas: riesgo alto según skill `reglas-proyecto`), los módulos
`cobro/**` y `tareas/**` (`factory.config.json` → `riesgo.reglas_proyecto`), y `plataforma/**` y `datos/**` si se
modifican (mismo listado). Revisor-seguridad: sesión y rol en cada ruta nueva; ningún secreto (token de Mercado Pago)
en el código ni en pruebas. Nada de la lista de candado de la factory (`.claude/`, `.github/`, `*.check.mjs`).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número (tarea suelta, cuando exista la cuenta) | RF-43 Flow: adaptador `flow` para empresas chilenas | issue #22 «Notas»; ADR-034 §Decisión; `capa_estructura_sass/02-plan-construccion-tandas.md` §9 |
| sin número (tarea suelta, cuando exista la cuenta) | RF-44 Lemon Squeezy: adaptador para clientes fuera de Chile | issue #22 «Notas»; ADR-034 §Decisión; plan §9 |

RF-43 y RF-44 no son de una pantalla y el propio pedido los deja fuera: no bloquean. La batería de contrato de RF-18 sí
queda en esta tanda, para que enchufarlos después no obligue a tocar el núcleo.

## Dudas
- **Tanda sin llave.** La cabecera de `issue.md` no trae la línea «Llave de tanda»: es una tanda normal, con los RF de la Spec.
- **Orden de bloques.** El issue sugiere un orden («opcional»); se sigue, y la tabla de bloques lo refleja. RF-18, RF-19 y RF-20 van en el bloque base (`sí`).
- **Solape con código existente.** Ya existen `plataforma/cobros.ts`, `plataforma/suscripciones.ts` y `datos/cobros-plataforma.ts`, y el pedido pide módulos nuevos `cobro/`. El redactor debe decir en §4 si `cobro/` reutiliza o reemplaza lo existente (no duplicar).
- **Precondición de la tanda.** El plan (`02-plan-construccion-tandas.md` §Tanda B) dice «empieza cuando A esté mergeada en `dev`». Hay módulos de A (`datos/para-empresa.ts`, `cuentas/`, `plataforma/`) en el árbol; si la mezcla en `dev` no está, lo ve el director, no esta recepción.
- **Mercado Pago.** La API no es accesible desde la nube: todas las pruebas simulan `fetch`. Los puntos que la referencia marca «confirmar» van en una sola tabla del adaptador (pedido: «Notas»).
- **Montos.** Sumas y comparaciones con `sumDecimals` / `equalDecimals` (`util/chile.ts`), nunca `Number` (CLAUDE.md, regla de oro).
- **Solo backend.** No hay pantallas en esta tanda; si la Spec de RF-31 o RF-33 pide textos visibles, van en español sobrio sin signos de exclamación.
- **Ninguna decisión de producto abierta** que el issue no resuelva: no se bloquea.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | proveedor, contrato y facturación | RF-18, RF-19, RF-20 | sí |
| 2 | Mercado Pago | RF-21 | no |
| 3 | historial, morosidad y cambios | RF-22, RF-23, RF-24 | no |
| 4 | tareas programadas | RF-28 | no |
| 5 | bienvenida | RF-31, RF-32, RF-33 | no |
| 6 | integración | INT-1 | no |
