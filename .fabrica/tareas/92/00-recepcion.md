# Recepción · tarea 92 · Cobro: una sola suscripción viva por empresa y corte cierto al cancelar

**Interfaz:** `APP` (la única de `interfaces` en `factory.config.json`; cubre `capabase_core/` y `capa_estructura_sass/`).
**Tipo:** `fix` (etiqueta `bug`) · **Scope:** `fabrica-saas-documental`.

## Requisitos

| Requisito | Qué dice (en una línea) | Mapa de la Spec |
|---|---|---|
| RF-21 | Mercado Pago: alta de suscripción con pago pendiente y su vuelta; la cuenta contrata por la pasarela. | línea 80 · §1.6 · 1 línea |
| RF-23 | Morosidad: `pago_pendiente` con `morosaDesde`, avisos día 0/3/7, suspensión por impago; cobro manual con período vencido pasa a `pago_pendiente`. | línea 82 · §1.6 · 1 línea |
| RF-24 | Cambiar, cancelar y reanudar por la pasarela; cancelación con corte al final del período. | línea 83 · §1.6 · 1 línea |

Sin ⚠ en el mapa para RF-21, RF-23 y RF-24. Lo que pide el issue (C1 a C7) va contra estas tres filas; la Spec no tiene
definiciones nuevas para «suscripción viva» ni para el plazo de 12 días: lo decide la spec de la tarea con el supuesto más simple.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `capabase_core/src/cobro/contratar.ts` | existe | `anularAnteriores` solo mira las suspendidas por impago (punto 1; C1). |
| `capabase_core/src/cobro/cambios.ts` | existe | `proveedorDe` ignora la suscripción externa tras un pago manual (punto 2; C2 a C4). |
| `capabase_core/src/plataforma/suscripciones.ts` | existe | `pagoConfirmado` deja el proveedor en `manual` (punto 2); única pieza que cambia estados (skill `plataforma-datos`). |
| `capabase_core/src/cobro/morosidad.ts` | existe | la regla de vencimiento solo mira el cobro manual (punto 3; C5 y C6). |
| `capabase_core/src/plataforma/consola.ts` y `acciones.ts` | existen | suspender y registrar pago en la consola; textos de aviso (C7). |
| `capabase_core/src/cobro/contrato.test-kit.ts` | existe | batería común que debe seguir en verde con las cuatro pasarelas. |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | existe | diálogos de suspender y de registrar pago con su texto (C7; 375 px). |
| `capabase_core/src/api/rutas.ts` y el handler de `account/*` | existen (si la 409 va en una ruta) | riesgo alto (ver abajo) y RO-118 para una ruta nueva. |
| `capabase_core/test/cobro-*.test.ts` y `integracion-cobro*.test.ts` | existen; se agregan pruebas | C1 a C7 con pasarelas simuladas, sin red. |

## Riesgo previsible

- Si la 409 de C1 o cualquier ruta nueva toca `capabase_core/src/api/**` (handler, `rutas.ts`): **alto** según la skill
  `reglas-proyecto` (revisor-riesgo). Una ruta nueva exige fila en `RUTAS` y su caso de aislamiento (RO-118).
- `capabase_core/src/plataforma/suscripciones.ts` cambia transiciones de la cuenta (skill `plataforma-datos`): revisar con
  cuidado, no es alto por la lista del contrato de riesgo.
- Nada del issue pide tocar `.claude/`, `.github/`, `*.check.mjs` ni `.fabrica/`: no hay bloqueo de candado previsto.

## Pedidos hermanos

| #N o «sin número» | Qué se le deja | Cita |
|---|---|---|
| #82 y #90 | nada de esta tarea; el issue pide ir después de ellos si se cruzan los archivos (orden de reserva, no alcance) | issue.md, Notas |
| «issue hermano de pagos perdidos» | sin número y sin spec: el issue no le deja ningún requisito de esta tarea (solo orden) | issue.md, Notas |

No hay alcance sin dueño: los tres RF y los criterios C1 a C7 están en esta tarea.

## Dudas

1. **Varias RF en un issue.** Trae RF-21, RF-23 y RF-24. La skill `reglas-proyecto` pide una RF por tarea. Propuesta de
   partir: (a) RF-24 cancelación y cambio por la suscripción viva (C2, C3, C4); (b) RF-23 morosidad y sincronización (C5, C6);
   (c) RF-21 contratación y suspensión del operador (C1, C7). Sigo con la tarea única porque el issue lo pide así; el
   responsable decide si la parte.
2. **RF-21 es de Mercado Pago.** El issue pide que la 409 de C1 no llame a la pasarela; esa parte toca el alta de
   `account/subscribe`. El supuesto: la regla va antes de cualquier llamada a la pasarela, para todos los proveedores.
3. **Plazo de 12 días y 13 días (C5).** El issue lo fija; la constante con nombre y su razón se escriben en la spec.
4. **Texto de la 409 y de los diálogos.** Son literales del issue; la spec los copia tal cual (skill `reglas-proyecto` §Mensajes).
5. **Punto 3 del issue en el cobro manual.** La Spec (RF-23) ya dice que un período vencido con cobro manual pasa a
   `pago_pendiente`; el issue extiende la misma regla a la pasarela. No choca, pero la spec debe decir cómo se mide «sin pago nuevo».
