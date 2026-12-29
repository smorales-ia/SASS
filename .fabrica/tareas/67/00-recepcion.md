# Recepción · tarea 67 · Tanda 5: carpeta, cola, noche y envíos

- **Interfaz:** APP
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-43 | 148 · 1 (§1.10 · 139 · 12) | Flow, pasa la batería de contrato de RF-18 |
| RF-44 | 149 · 1 (§1.10) | Lemon Squeezy, pasa la batería de contrato de RF-18 |
| RF-76 | 216 · 1 (§1.15 · 212 · 12) | Volver a depositar: 5 reintentos de guardar en carpeta |
| RF-77 | 217 · 1 (§1.15) | Carpeta del cliente: interna, onedrive, google_drive |
| RF-78 | 218 · 1 (§1.15) | Carpeta vigilada cada 15 min; depende de RF-66 (tanda 3, en `dev`) |
| RF-79 | 219 · 1 (§1.15) | Cola persistente en la base; 3 reintentos por trabajo |
| RF-80 | 220 · 1 (§1.15) | Trabajo nocturno apagado por omisión |
| RF-81 | 221 · 1 (§1.15) | Envío a la notaría con confirmación (registro de RF-70, en `dev`) |
| RF-82 | 222 · 1 (§1.15) | Equivalencias tras tres correcciones iguales |
| RN-11 | 183 · 1 (§1.13) | Ningún documento sale de la app sin aprobación humana; aplica a la vista previa nocturna |

Sin ⚠ en el mapa para estos IDs. Fuente del alcance: `capa_estructura_sass/06-plan-cierre-tandas.md`, fila 5 (RF-43, 44, 76–82).

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/src/store/store.ts | existe | contrato de almacenes; la cola nueva entra aquí (RO-106) |
| capabase_core/src/store/postgres-store.ts | existe | cola en la base con bloqueo entre servidores (RF-79) |
| capabase_core/src/store/file-store.ts | existe | mismo contrato que Postgres (RO-106) |
| capabase_core/src/tareas/tareas.ts | existe | revisor de tareas del propio servidor: trabajo nocturno y carpeta vigilada |
| capabase_core/src/engine/capabase.ts | existe | leer y generar pasan por la cola (RF-79) |
| capabase_core/src/storage/storage.ts | existe | interfaz de archivos; la carpeta de entrega se separa del bucket (RF-77) |
| capabase_core/src/storage/s3-storage.ts | existe | la implementación `interna` se mantiene (ADR-030) |
| capabase_core/src/cobro/proveedor.ts | existe | interfaz `ProveedorCobro` (RF-18) donde se enchufan Flow y Lemon Squeezy |
| capabase_core/src/cobro/contrato.test-kit.ts | existe | batería de contrato de RF-18 |
| capabase_core/src/cobro/mercadopago.ts | existe | referencia de un adaptador ya construido |
| capabase_core/src/plataforma/planes.ts | existe | el plan guarda id de variante y `precioUsd` (RF-44) |
| capabase_core/src/avisos/correo.ts | existe | correo resumen de la mañana (RF-80) y envío a la notaría (RF-81) |
| capabase_core/src/api/rutas.ts | existe | filas nuevas de `RUTAS` con sesión y rol (RO-118) |
| capabase_core/src/api/handler.ts | existe | notificaciones y vueltas de Flow y Lemon Squeezy, carpeta, cola |
| capabase_core/src/types.ts | existe | tipos de cuenta de carpeta, cola y trabajo nocturno |
| capabase_core/src/cobro/flow.ts | a crear | adaptador `flow` (RF-43) |
| capabase_core/src/cobro/lemonsqueezy.ts | a crear | adaptador `lemonsqueezy` (RF-44) |
| capabase_core/src/carpeta/ (interna, onedrive, google-drive, contrato) | a crear | conector de la carpeta del cliente (RF-77) |
| capabase_core/src/cola/ | a crear | cola persistente (RF-79), si no cabe en `store/` |
| capabase_core/test/ | existe | pruebas nuevas por bloque y batería de contrato compartida |
| capa_estructura_sass/referencias/flow-api-suscripciones.md | existe | referencia de Flow (lectura) |
| capa_estructura_sass/referencias/lemonsqueezy-suscripciones.md | existe | referencia de Lemon Squeezy (lectura) |
| capa_estructura_sass/referencias/onedrive.md | existe | referencia de OneDrive (lectura); Google Drive no tiene referencia |

## Riesgo previsible
**alto.** Toca `capabase_core/src/engine/capabase.ts` (leer y generar por la cola) y `capabase_core/src/api/**` (rutas de Flow, Lemon Squeezy, carpeta y cola). Ambas son riesgo alto según la skill `reglas-proyecto`. Ningún archivo del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) está en el alcance. Sin llave de tanda en el issue.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #68 | claves reales de Flow y Lemon Squeezy, confirmación con cuenta real, matrices reales, pago real y salida a producción | `capa_estructura_sass/06-plan-cierre-tandas.md` fila 6; ADR-050 (lo externo se confirma al final) |

Las tandas 1 a 4 (#63 a #66) están en `dev` y no son alcance de este pedido.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | cola persistente | RF-79 | sí |
| 2 | carpeta: volver a guardar y conectores | RF-76, RF-77 | no |
| 3 | carpeta vigilada | RF-78 | no |
| 4 | trabajo nocturno | RF-80 | no |
| 5 | envío a notaría y correcciones | RF-81, RF-82 | no |
| 6 | Flow | RF-43 | no |
| 7 | Lemon Squeezy | RF-44 | no |
| 8 | integración | INT-1 | no |

## Dudas
- **Dos reintentos distintos:** RF-76 reintenta el guardado en carpeta hasta 5 veces; RF-79 reintenta cada trabajo de la cola hasta 3. Son cosas distintas: la spec los escribe por separado. Supuesto para el redactor.
- **Exclusión entre servidores (RF-79):** en `postgres-store.ts` con bloqueo de fila; en `file-store.ts` y en memoria, con exclusión dentro del proceso. Supuesto simple, escrito en la spec.
- **Google Drive sin referencia:** se construye contra la misma batería que OneDrive, con los campos «por confirmar», como pide el issue. No bloquea.
- **Flow y Lemon Squeezy sin cuenta:** se prueban con respuestas simuladas y quedan apagados sin sus variables (`FLOW_*`, `LEMONSQUEEZY_*`). Ningún valor de secreto se lee ni se escribe.
- **Trabajo nocturno (RF-80):** la hora es America/Santiago (22:00 y 06:00). El revisor de tareas del servidor (`tareas/tareas.ts`) lo sostiene, según ADR-050. Supuesto: reutilizar ese revisor.
- **Modo tanda:** es un pedido de 9 RF por diseño del plan (tanda 5). No se parte.
- Ninguna pregunta de producto.
- Archivo sobrante por error mío: `.fabrica/tareas/67/00-recepcion.md.tmp-unused` (vacío de contenido útil; no lo uso, borrarlo a mano).
