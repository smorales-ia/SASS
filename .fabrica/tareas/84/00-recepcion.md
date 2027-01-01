# Recepción · tarea #84 · Nombre legible del adjunto en el correo de entrada

**Interfaz:** `APP` (scope `fabrica-saas-documental`; el núcleo `capabase_core` sirve a los dos nichos, pero la interfaz registrada es APP).
**Tipo:** `fix` (es un bug: el nombre llega codificado y la app lo muestra así).
**Commit sugerido:** `fix(fabrica-saas-documental): decodificar el nombre del adjunto del correo de entrada`

## Requisitos
- **RF-69** · Correo de visto bueno (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`, línea 204, §1.14; tramo de 1 línea en el mapa: «204 (§1.14)»). Define el correo de entrada, la asociación del adjunto y «Por asociar». El issue no cita un RF ni una RN: se asocia por tema.
- **RN-06** · textos fijos en español (mapa: «31 (§1.1)»). Aplica solo si el cambio añade algún mensaje visible; el issue no pide ninguno.
- Sin ⚠ en las filas consultadas.

Criterios del issue (C1–C5): nombre codificado → legible (C1); nombre legible queda igual (C2); `%` no decodificable no rompe el proceso (C3); el nombre decodificado sigue por `safeFileName`, sin `%2F` ni `..%2F` que salgan de la carpeta (C4); la detección de tipo sigue con el nombre decodificado (C5).

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `capabase_core/src/entrada/brevo.ts` | existe | `leerAviso`, línea 85: `nombre: texto(a.Name)` sin decodificar. Lugar natural de la decodificación. |
| `capabase_core/src/entrada/correo-entrada.ts` | existe | Líneas 264 y 268: `isSupported(safeFileName(a.nombre))` y `safeFileName(elegido.nombre)`; el nombre que se guarda y se cotea sale de aquí (C1, C4, C5). |
| `capabase_core/src/util/misc.ts` | existe | `safeFileName` (línea 39). Se reutiliza; no se cambia. |
| `capabase_core/test/correo-entrada.test.ts` | existe | Pruebas del correo de entrada: aquí van los casos C1–C5 (se reutilizan sus fixtures). |

## Lo que el issue no dice (Dudas)
- **Regla para `+`:** el supuesto del issue es que Brevo codifica espacios como `+`. Un nombre con `+` y sin `%XX` es ambiguo. La Spec del pedido la elige y la deja escrita (el issue ya lo asigna al redactor). No es decisión de producto.
- **Diferencia `Name` vs. nombre guardado:** el issue apunta a `leerAviso`, pero el nombre también pasa por `safeFileName` en `correo-entrada.ts`. Se decodifica antes de `safeFileName` para que C4 se cumpla; el redactor lo fija en la Spec.
- **Correos ya recibidos:** fuera de alcance según el issue (no se renombran). Sin duda.
- **Una sola muestra real:** el supuesto es explícito; no bloquea.

Varias RF: no aplica. Es una sola RF (RF-69) y un solo bug.

## Riesgo previsible
- `capabase_core/src/entrada/brevo.ts` y `correo-entrada.ts` no están en las listas de riesgo alto (`app/api/**`, `.github/**`, `.claude/**`, `scripts/fabrica/**`, etc.) ni en `riesgo.reglas_proyecto` del proyecto. Probable nivel **bajo**.
- `capabase_core/src/engine/**`, `src/auth/**` y `src/api/**` (riesgo alto según skill `reglas-proyecto`) **no** se tocan. Si la construcción llegara a tocar `src/api/**`, subiría a alto: anotar.
- La ruta del correo entrante (`entrega` por `POST entrada/correo/:secreto`) queda fuera; no se toca la firma ni el secreto.
- Ninguna ruta de esta tarea está en el candado por agente.

## Pedidos hermanos
Ninguno. El issue no nombra otro pedido.

## Adjuntos
No hay `adjuntos/INDICE.md` para esta tarea.
