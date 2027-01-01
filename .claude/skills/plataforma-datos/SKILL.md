---
name: plataforma-datos
description: Lo propio de Fabrica SaaS documental para los agentes de la fábrica (skill de proyecto de nombre fijo, DF-028). La armó instalar.mjs nuevo desde las fichas de plataforma; complétala con lo del proyecto.
---

# plataforma-datos · Fabrica SaaS documental

Skill de proyecto de nombre fijo: si choca con la spec de una tarea, gana esta skill y se reporta.

Aún no tiene plataforma: ninguna ficha elegida corresponde a esta skill. Escribe aquí lo propio del proyecto.

## Estados de la cuenta (la máquina de estados de la suscripción)
- Estados: `prueba`, `activa`, `pago_pendiente` y `suspendida`, con `suspendidaPor` = `fin_prueba`, `impago`,
  `operador` o `cancelacion` (`capabase_core/src/types.ts:592-593`).
- Solo los cambia `capabase_core/src/plataforma/suscripciones.ts`, cada uno en un `update` (`cambiar`); `cuenta.ts` solo
  los lee. Transiciones: alta → `prueba` (`crearPrueba`); fin de la prueba → `suspendida (fin_prueba)`
  (`cerrarPrueba`); pago confirmado → `activa` (`pagoConfirmado`, salvo `suspendida (operador)`); impago →
  `pago_pendiente` (`entrarEnMora`, la llama `cobro/morosidad.ts`) → `suspendida (impago)` (`suspenderPorImpago`);
  cancelación vencida → `suspendida (cancelacion)` (`cerrarCancelacion`); el operador suspende y reactiva.
- `cancelarAlFinal`, `planProximo`, los intentos, `suscripcionExternaCancelada` y `proveedorSuscripcion` (la pasarela
  que cobra la suscripción: la escribe `pagoConfirmado` y se borra con `suscripcionExterna`, #92) son marcas, no
  estados: una spec que agrega una dice qué transición la lee y qué la limpia (bitácora, tarea #63).
- No hay tabla de auditoría propia: una tanda con clase «estados» mide el rastro en `eventos_cobro`
  (`cobro/aplicar.ts:95`), `tareas_corridas` (`tareas/tareas.ts:97`), `bitacora_plataforma`
  (`plataforma/bitacora.ts:39`) y los avisos.
