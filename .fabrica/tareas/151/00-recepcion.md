# Recepción · tarea 151 · Términos y privacidad: alinear baja y descarga con la app y ajustar plazos

- **Interfaz:** APP
- **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-55 | 184 (§1.12) | Términos y privacidad públicos: `/terminos` y `/privacidad`, versión y fecha; el texto de partida es borrador con `______` y «Versión preliminar» |
| §1.12 | 178 · 10 | Sección que contiene RF-53 a RF-57 (venta y planes por operación) |
| RN-05 | 32 (§1.1) | Montos en CLP sin decimales: sustenta que el punto 6 (USD) no aplica (Respuesta 4) |

Fuentes de contraste (no son la Spec, el texto del legal debe prometer solo lo que hacen): `capabase_core/src/cobro/baja.ts` (`cancelarCobroEnBaja`, cancela en la pasarela antes de borrar; si falla, 502 y no se da de baja) y `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` (enlace «Descargar datos» y baja con el nombre exacto de la cuenta). Con ellas, los puntos 1 y 2 del issue coinciden con el código.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/legal.ts | existe | `TEXTOS_LEGALES`: baja (:119-120), entrega de datos (:128 y :248), devolución (:105), proveedor nuevo (:139), tope (:154), precios (:81), Ley 21.719 (:249) |
| capausuario_nicho_juridico/lib/legal.test.ts | existe | Pruebas de los textos de #115 (fija `preliminar` y frases de «Para qué» y «Quién más»): se actualizan |
| capausuario_nicho_juridico/legal.test.ts | existe | Pruebas de la tarea 89 (origen de los textos): fija `version` distinta de 0.1 y la estructura de `pack.legal`; revisar si hace falta tocarlo al cambiar la versión |
| capabase_core/src/cobro/baja.ts | existe | Solo contraste (no se toca) |
| capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx | existe | Solo contraste de la ruta «Configuración → Privacidad» (no se toca) |

## Riesgo previsible
bajo. Cambia solo textos en `capausuario_nicho_juridico/lib/legal.ts` (lib pura) y sus pruebas. No toca `app/api/**`, configuración, `docs/brain/**` ni la Spec. Nada de la lista de alto ni medio.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| — | Ninguno: el issue nombra #89, #90 y #115 como antecedentes o pruebas, no como pedidos a otro número | issue §Cuerpo, §Cambios 1, §Pruebas |

## Dudas
- Punto 3 (devolución por servicio no disponible): resuelto por la Respuesta 1 → «más de 24 horas seguidas por una causa nuestra». Sin bloqueo.
- Punto 7 (Ley 21.719, legal.ts:249): resuelto por la Respuesta 2, con el párrafo literal. La spec lo usa tal cual; la mención «1-dic-2026» del issue no entra al texto.
- Puntos 4, 5 y 6: la Respuesta 4 omite lo de USD (el cobro es en CLP, RN-05); la Respuesta 5 deja el monto del piso del tope en `______`. Se siguen.
- Versión y fecha (Respuesta 3): el issue dice que no se suben, pero el encabezado de `legal.ts` dice que al cambiar el texto se sube `version` y `fecha`, y el índice dice que subir la versión obliga a aceptar de nuevo. Se sigue la Respuesta 3 (decisión escrita del responsable); la spec lo deja anotado como contradicción a confirmar por `<responsable>`.
- Plazo de 10 días hábiles para la entrega de datos y la baja (punto 2): ningún código lo cumple, lo cumple una persona. El índice lo marca como plazo comercial sin ADR y pregunta pendiente. El issue lo fija; se redacta tal cual y se anota.
- Punto 1: «la baja es inmediata» se contrasta con `baja.ts`: cancela el cobro antes de borrar y, si la pasarela falla, no da de baja. El texto debe decir lo mismo.
- Punto 2: «Descarga todos los datos» se contrasta con `seccion-tus-datos.tsx` (botón «Descargar datos»): coincide.
- La spec debe decidir si el ajuste de `legal.test.ts` (raíz, tarea 89) cambia algo; el issue nombra solo las pruebas de #115.
