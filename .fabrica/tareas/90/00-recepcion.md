# Recepción · tarea 90 · Baja de la cuenta: cancelar el cobro en la pasarela y dar pantalla para exportar y dar de baja

- **Interfaz:** APP
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-24 | 83 (§1.6) | Cambiar, cancelar y reanudar. El issue pide ampliarla: la baja cancela en la pasarela. Sin ⚠ en el mapa. |
| RF-75 | 210 (§1.14) | Registro y eliminación. El issue pide ampliarla: exportar y dar de baja desde Privacidad. Sin ⚠ en el mapa. |

Sin RN nombrada. La Spec se edita en el mismo PR (`docs/_md/**` es riesgo alto; `pnpm spec:mapa` en el mismo commit).

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | existe | `deleteOrg` (l. 3962) y `exportOrg` (l. 3912): aquí va la cancelación previa a cualquier borrado |
| capabase_core/src/cobro/ (módulo de la regla de baja) | a crear, opcional | si conviene separar la regla de cancelación; el issue lo deja a criterio |
| capabase_core/src/plataforma/suscripciones.ts | existe | estados y marcas de la suscripción (`suscripcionExterna`, `intentos`, `canceladaEnPasarela`); solo se lee, no cambia estados |
| capabase_core/src/cobro/proveedor.ts, lemonsqueezy.ts, flow.ts, mercadopago.ts | existen | llamadas `anular` / `cancelar` por proveedor; Lemon Squeezy sin `anular` usa `cancelar` |
| capabase_core/src/api/handler.ts | existe | ruta `DELETE org` (l. 580) y mapeo de 502 y 409; también `GET org/export` (l. 575) |
| capabase_core/src/client.ts | existe | `exportOrgUrl` (l. 514) y `deleteOrg` (l. 516): ya existen en el SDK |
| capabase_core/src/cobro/contrato.test-kit.ts | existe | batería común de proveedores que debe seguir en verde |
| capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx | existe | pantalla donde va la sección «Tus datos» |
| capa_estructura_sass/src/componentes/configuracion/seccion-privacidad.tsx | existe | ya hay una sección de privacidad: revisar antes de crear otra (FA-125) |
| capa_estructura_sass/src/componentes/configuracion/ (componente nuevo de «Tus datos» y diálogo) | a crear | el issue pide un componente nuevo |
| capabase_core/docs/PRIVACIDAD.md | existe | §7: paso nuevo y lo que queda en la carpeta externa |
| capabase_core/docs/CONTRATO-UI.md | existe | si describe esa pantalla |
| docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md (ruta de `rutas.spec`) | existe | ampliar RF-24 (§1.6) y RF-75 (§1.14) |
| docs/brain/spec-mapa.md | existe | regenerar con `pnpm spec:mapa` |

No se tocan (el issue lo dice): capausuario_nicho_juridico/lib/legal.ts, lib/pack.ts, components/app/privacidad.tsx.

## Adjuntos
No hay `adjuntos/INDICE.md`: no aplica.

## Riesgo previsible
**Alto.** Toca `capabase_core/src/engine/**` (riesgo alto para el revisor-riesgo: `engine/capabase.ts`), la lógica de cobro (`cobro/`) y el borrado definitivo de datos, y `docs/_md/**` (la Spec) es alto en el contrato de la fábrica. Ninguna ruta del pedido es de la lista del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #89 | Textos legales y portada: `capausuario_nicho_juridico/lib/legal.ts`, `lib/pack.ts` y `components/app/privacidad.tsx`. Va en paralelo; esta tarea no los toca. | issue §Archivos («No tocar»); §Fuera de alcance |
| sin número | Ajustar los textos de portada y términos para decir que la baja y la exportación se hacen desde Configuración → Privacidad. Tarea aparte, no construida aquí. | issue §Fuera de alcance |

No hay `.fabrica/tareas/89/`: el #89 se cita tal como lo nombra el issue; no se verificó su estado.

## Dudas
- **Dos pedidos en un issue (RF-24 y RF-75) con dos capas (núcleo y paquete común).** Se construye como una tarea, con la Spec mostrando las dos partes. Si `<responsable>` prefiere partirla: (a) la baja cancela en la pasarela (RF-24, núcleo); (b) la sección «Tus datos» (RF-75, paquete común).
- **Textos que afirman hechos:** «Los cobros y sus facturas se conservan por ley», «los respaldos se reemplazan en unas 8 semanas», «El período ya pagado no se devuelve» y «se cancela tu plan de inmediato». La skill `reglas-proyecto` exige contrastarlos con el código antes de dejarlos en la pantalla. Lo resuelve el redactor con `capabase_core/src/engine/retencion.ts` y el código de cobro; si no se puede contrastar, no se deja el texto.
- **Lemon Squeezy sin `anular`:** el issue ya fija `cancelar`; el redactor confirma la firma del proveedor en `lemonsqueezy.ts`.
- **Componente existente:** `seccion-privacidad.tsx` ya existe. El issue pide un componente nuevo: la spec decide si se amplía el existente o se crea otro (sin duplicar).
- **Códigos de respuesta:** 502 y 409 con textos fijos (los da el issue, son literales). Hay que comprobar que el handler los devuelve así y que el SDK los muestra en el diálogo (C10).
- **Cancelación y orden (C1):** el issue exige cancelar antes del primer borrado; si la pasarela ya cobró en el mismo instante, el redactor lo deja como supuesto escrito en la spec.
- Ninguna decisión de producto pendiente: las cuatro del issue ya están tomadas.

## Pedido de cifra
No aplica: el «Listo cuando» son criterios C1..C11, no depende de una medición fuera de la nube.
