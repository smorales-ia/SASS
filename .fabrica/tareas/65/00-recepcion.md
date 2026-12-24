# Recepción · tarea 65 · tanda 3 «Escritura» (SASS#65)

**Interfaz:** `APP` (scope `fabrica-saas-documental`) · **Tipo:** `feat` · **Modo:** tanda (sin llave: la cabecera de `issue.md` no trae «Llave de tanda»).

## Requisitos
Spec: `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md` (mapa: `docs/brain/spec-mapa.md`).

| ID | Sección (línea inicial, líneas) | Nota |
|---|---|---|
| RN-10, RN-11, RN-12 | §1.13 (178, 20) líneas 182-184 | reglas que el issue cita |
| RF-58 | §1.13 · línea 188 | el mapa la marca «retirada» (ver Dudas) |
| RF-59 | §1.13 · línea 189 | |
| RF-60 | §1.13 · línea 190 | |
| RF-61 | §1.13 · línea 191 | |
| RF-62 | §1.13 · línea 192 | |
| RF-63 | §1.13 · línea 193 | |
| RF-64 | §1.13 · línea 194 | |
| RF-65 | §1.13 · línea 195 | |
| RF-66 | §1.13 · línea 196 | |
| RF-21 | §1.6 Cobro (73, 12) · línea 80 | detalles de la tanda 1 (pendientes PR #69) |
| RF-23 | §1.6 Cobro · línea 82 | idem |

Lo que el issue pide de cobro (a)-(d) va en «Requisitos» del pedido: (a) anular el intento de Mercado Pago al contratar un plan manual; (b) `POST account/resume` sobre una suscripción ya cancelada en Mercado Pago responde 409 sin llamar al proveedor; (c) fallo al anular un intento sin pagar queda como 502; (d) confirmar que un pago de una suscripción cancelada deja `cancelarAlFinal`.

**Archivos probables:**
- `capausuario_nicho_juridico/lib/pack.ts` → existe (dominio jurídico: etiquetas, matrices, operaciones).
- `capausuario_nicho_juridico/lib/legal.ts` → existe.
- `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` → existe (matrices por mutuaria, RF-58).
- `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx` → existe (RF-61).
- `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx` → existe (RF-66).
- `capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx` → existe (RF-63, RF-64).
- `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` → existe (RF-62).
- `capabase_core/src/cobro/contratar.ts`, `cambios.ts`, `mercadopago.ts`, `manual.ts`, `aplicar.ts`, `morosidad.ts` → existen (RF-21, RF-23 y pedido (a)-(d)).
- `capabase_core/src/api/handler.ts` (línea 462, `POST account/resume`) y `capabase_core/src/api/rutas.ts` → existen.
- `capabase_core/src/cobro/contrato.test-kit.ts` → existe (batería de contrato).
- `capausuario_nicho_juridico/muestras/` → existe (datos ficticios de la operación de ejemplo; único insumo de prueba permitido).
- Módulos de matrices, validaciones cruzadas, origen por dato y lote en el núcleo → a crear; la ruta la fija la spec (lo genérico va al núcleo sin términos del rubro, ADR-045).

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | matrices y mantenedores | RF-58, RF-61 | sí |
| 2 | personas: segundo comprador y datos | RF-59, RF-60 | no |
| 3 | insumos completos | RF-63 | no |
| 4 | validaciones cruzadas | RF-64 | no |
| 5 | origen y confianza por dato | RF-65 | no |
| 6 | lista, búsqueda y archivo | RF-62 | no |
| 7 | crear desde insumos y en lote | RF-66 | no |
| 8 | cobro: detalles de la tanda 1 | RF-21, RF-23 | no |
| 9 | integración | INT-1 | no |

## Riesgo previsible
- `capabase_core/src/api/**` (handler y rutas de `account/resume`) es riesgo **alto** según la skill `reglas-proyecto` (afecta a todos los nichos); tocarlo lo sube a alto.
- Los `app/api/**` de los nichos, si una ruta nueva de matrices o lote entra ahí, son riesgo **medio** (capa de servidor).
- Tanda de 9 bloques con núcleo y nicho: es probable que supere `frenos.limite_lineas_riesgo` → riesgo medio como mínimo.
- Ninguna ruta del pedido cae en el candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).
- Datos: RN-12 manda; el pedido usa solo `muestras/` y matrices ficticias. Sin datos de clientes en el issue (no hay adjuntos).

## Pedidos hermanos
| # o «sin número» | Qué se le deja | Cita |
|---|---|---|
| #63 (tanda 1, cobro) | RF-21 y RF-23 ya fueron de la tanda 1; el pendiente del PR #69 se trae aquí | `issue.md` «Cobro (pendientes del PR #69…)»; plan §1 |
| #64, #66, #67 | RF-45 a RF-57, RF-67 a RF-75, RF-43/44, RF-76 a RF-82: fuera de esta tanda | `capa_estructura_sass/06-plan-cierre-tandas.md` §1 |

No hay alcance de esta pantalla dejado a otro pedido sin dueño.

## Dudas
1. **RF-58 marcada «retirada» en el mapa.** `docs/brain/spec-mapa.md` (fila RF-58) la marca así, pero el texto de la Spec (línea 188) no la retira: la palabra aparece dentro de la enumeración de estados («`borrador`, `vigente`, `retirada`»). Es un falso positivo del generador del mapa. Supuesto: RF-58 es vigente. Lo ve `<responsable>` o el estado si rechaza la tanda.
2. **Cobro (b): texto del 409.** La Spec no trae el literal. El issue pide «un texto que diga que hay que volver a contratar». Lo redacta el redactor siguiendo §Mensajes (tuteo, sin exclamaciones) y lo deja escrito en la spec.
3. **Cobro (a): alcance.** La Spec (RF-20, RF-21) no dice que al contratar un manual se anule el intento de Mercado Pago. Lo fija el pedido (a); el supuesto queda escrito en la spec.
4. **RF-62 «carpetas distintas».** Dos operaciones del mismo comprador y proyecto usan carpetas distintas. La carpeta del cliente es de RF-77 (tanda 5). Supuesto: carpeta interna de la app; la spec lo escribe.
5. **RF-63 correo.** «Prepara un correo» sin envío desde la app. El envío con confirmación de RF-70 es de la tanda 4; supuesto: se abre el programa de correo con el texto (contrato de RF-70), sin depender de la tanda 4. La spec lo escribe.
6. **Decisión de producto:** ninguna. El issue pide resolver con el supuesto más simple.
7. **Varios requisitos en un issue:** sí, 11 RF. Está pensado como tanda (`modo tanda`); no se propone partir más.
