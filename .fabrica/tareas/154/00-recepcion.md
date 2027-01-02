# Recepción · tarea 154

**Interfaz:** `APP` (scope `fabrica-saas-documental`)
**Tipo:** `feat`
**Commit:** `feat(fabrica-saas-documental): ...`

## Requisitos

| Requisito | Spec (línea · líneas) | Qué pide |
|---|---|---|
| RF-39 · Plan y facturación | `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md` · 144 · 1 | En `prueba` o `suspendida`, «Contactar» de un plan sin precio abre un diálogo que resume el plan y avisa que un operador coordina el pago, con «Enviar pedido» y «Cancelar». Solo «Enviar pedido» llama a `POST account/subscribe`; mientras el envío va, el botón queda deshabilitado. Con la cuenta suspendida o con cancelación en curso, Plan enlaza a «Tus datos» en Privacidad. |
| RF-38 · Configuración (Privacidad) | idem · 143 · 1 | Privacidad trae «Tus datos» para el admin (descargar .zip de `GET org/export` y dar de baja). Es el destino del enlace. |
| RN-06 · textos fijos | idem · 33 · 1 (citada en §1.7 y §1.9) | Textos fijos en español sobrio, sin exclamaciones. Aplica a «Enviar pedido», «Cancelar» y al enlace. |

Notas del mapa: RF-38 y RF-39 no tienen ⚠ en `docs/brain/spec-mapa.md`. Las dos filas son de una línea cada una.

Pedido del issue no cubierto por la Spec: el texto del enlace. El issue dice «Descargar tus datos»; RF-39 dice «Tus datos». Va a Dudas.

Contrato del SDK: el «Contactar» público de `/precios` (RF-42, RF-54) no cambia. Fuera de alcance.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | existe | Líneas 137-142: `contactar` llama a `api.subscribe` con un clic. Cambia para abrir el diálogo en modo pago manual. |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | existe | Ya trae «instrucciones del pago manual» (L48, L79). Se reutiliza en modo pago manual. |
| `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` | existe | Expone `onContactar` (L27-30, L170-182). Se lee; cambia solo si hace falta pasar el diálogo. |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | existe | Textos de suspensión con «puedes ver y exportar tus datos» (L18-22). Agrega el enlace a «Tus datos». |
| `capa_estructura_sass/src/componentes/plan/dialogo-cancelar.tsx` | existe | Texto «podrás ver y exportar tus datos» (L43). Agrega el enlace. |
| `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` | existe | Ancla de «Tus datos» (L30-33). Destino del enlace; no cambia. |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | existe | Prueba C12 «contactar por un plan sin precio» (L329). Hay que ajustarla al diálogo. |
| `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` | existe | Ruta `/configuracion/privacidad` del nicho jurídico. Si el enlace va por ruta, se confirma aquí. |
| `capabase_core/src/cobro/contratar.ts` | existe, no se toca | Solo referencia del issue. El contrato de `POST account/subscribe` no cambia. |

## Riesgo previsible

Ninguno de nivel alto o medio. Ninguna ruta toca `capa_estructura_sass` en `app/api/**`, `.claude/`, `.github/`, `*.check.mjs` ni `FIJAS`. Riesgo **bajo** según el contrato.

## Pedidos hermanos

Ninguno. El issue no nombra otro pedido ni otro número.

## Dudas

1. **Texto del enlace.** El issue pide «Descargar tus datos» y RF-39 dice «enlaza a «Tus datos»». El redactor elige; no bloquea. Propuesta: usar «Tus datos» para cumplir la Spec, salvo que `<responsable>` fije el otro texto.
2. **Feedback de progreso (Regla D).** El issue pide solo el botón deshabilitado. La skill `reglas-proyecto` §Regla D exige el texto en gerundio con «…» (U+2026) mientras dura el envío, p. ej. «Enviando…», y que un error rehabilite el botón con el mensaje junto al formulario. Se aplica la skill.
3. **Ruta de «Privacidad» en el nicho genérico.** Con Glob solo aparece `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx`. Si el enlace apunta a `/configuracion/privacidad` y el genérico no tiene esa ruta, el enlace fallaría allí. Lo confirma el redactor.
4. **Cancelar y cerrar.** El texto «Cancelar» del diálogo debe quedar con la misma acción de «Cancelar» que ya existe en `dialogo-contratar.tsx`. Sin ambigüedad de producto.

No hay `BLOQUEADO`.
