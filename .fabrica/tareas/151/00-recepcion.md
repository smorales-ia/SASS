BLOQUEADO: decisión de producto — ¿«no disponible» (legal.ts:105) se define como «más de 24 horas seguidas por causa nuestra» o se quita la parte proporcional? Y el punto 7 (Ley 21.719, legal.ts:249) pide «la redacción vigente desde el 1-dic-2026», que el issue no trae: ¿qué texto literal usar?

# Recepción · tarea 151 · Términos y privacidad: alinear baja y descarga con la app y ajustar plazos

- **Interfaz:** APP | transversal no aplica
- **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-55 | 183 (§1.12) | Términos y privacidad públicos: `/terminos` y `/privacidad`, versión y fecha; el texto de partida es borrador con `______` y «Versión preliminar» |
| §1.12 | 177 · 10 | Sección que contiene RF-53 a RF-57 (venta y planes) |

Fuentes de contraste (no son la Spec): `capabase_core/src/cobro/baja.ts` (`cancelarCobroEnBaja`, cancela la pasarela antes de borrar) y `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` (descarga de todos los datos y baja inmediata con el nombre de la cuenta). Con ellas, los puntos 1 y 2 del issue sí coinciden con el código.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/legal.ts | existe | Textos de `TEXTOS_LEGALES`: baja (:119-120), entrega de datos (:128 y :248), devolución (:105), proveedor nuevo (:139), tope (:154), precios (:81), Ley 21.719 (:249) |
| capausuario_nicho_juridico/lib/legal.test.ts | existe | Pruebas de los textos (fija `preliminar` y frases de «Para qué» y «Quién más»); son las de #115 que el issue nombra |
| capausuario_nicho_juridico/legal.test.ts | existe | Segundo archivo con el mismo nombre en la raíz del nicho: confirmar en la spec si es el de #115 o uno ajeno |

## Riesgo previsible
bajo. Cambia solo textos en `capausuario_nicho_juridico/lib/legal.ts` (lib pura) y sus pruebas. No toca servidor (`app/api/**`), ni configuración, ni `docs/brain/**`. Nada en la lista de alto ni medio.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #89 | seguimiento del que nace este pedido; no se construye aquí | issue §Cuerpo (título) |
| #90 | baja con cancelación de cobro: ya construida (`baja.ts`), solo se cita | issue §Cambios 1 |
| #115 | pruebas que fijan los textos: se actualizan aquí | issue §Pruebas |

## Dudas
- Punto 3 (devolución por servicio no disponible): el issue deja dos salidas (definir 24 h o quitar). Nada en el código mide caídas, así que la definición no se puede comprobar. Va a `BLOQUEADO` arriba para que `<responsable>` elija.
- Punto 7 (Ley 21.719): el issue no da la redacción literal. No se inventa; la spec la pide al responsable.
- Punto 5 (tope): el monto queda en `______` según el issue; no se inventa el valor.
- Punto 6 (precios en USD): es condicional («si se cobra por una pasarela en dólares»). Hay que confirmar con el responsable si hoy el cobro es en USD; el código de precios (`CAPABASE_IVA`, `precioMensual` neto) sugiere CLP (RN-05), así que la frase USD probablemente no aplica.
- Cambiar el texto sin subir `version` ni `fecha` de `TEXTOS_LEGALES`: el índice dice que subir la versión obliga a aceptar de nuevo. El issue no lo pide; la spec debe decidirlo.
- Plazo de 10 días hábiles para la entrega de datos y la baja (punto 2): según el índice es un plazo comercial sin ADR; el issue lo mantiene, no se cuestiona aquí.
- Riesgo de la lectura: el `PRIVACIDAD.md` (`capabase_core/docs/PRIVACIDAD.md` §7) ya dice que la baja es inmediata; no se toca.
- El issue no trae RF ni RN: sus cambios son textos de la Spec §1.12 (RF-55). No hay que partir el pedido.
