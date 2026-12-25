# Recepción · #66 · Tanda cierre 4: visto bueno, informe final y seguimiento

**Interfaz:** APP (`interfaces`: id `APP`, scope `fabrica-saas-documental`).
**Tipo:** feat · **Commit:** `feat(fabrica-saas-documental): …`

## Requisitos

Spec v0.3.0 · §1.14 «Visto bueno, informe final y seguimiento» (línea 198, 14 líneas). Cada RF es una fila de la tabla de §1.14 (1 línea cada una).

| RF | Tema | Línea (§) |
|---|---|---|
| RF-67 | Etapas de la operación | 202 (§1.14) |
| RF-68 | Cotejo por mutuaria | 203 (§1.14) |
| RF-69 | Correo de visto bueno (entrada) | 204 (§1.14) |
| RF-70 | Responder el visto bueno | 205 (§1.14) · cruza §1.15 |
| RF-71 | Informe final de la operación | 206 (§1.14) · cruza §1.12 |
| RF-72 | Plazos y vencimientos | 207 (§1.14) |
| RF-73 | Seguimiento por enlace | 208 (§1.14) |
| RF-74 | Reportes (Excel, vista mensual) | 209 (§1.14) |
| RF-75 | Registro y eliminación | 210 (§1.14) |

Relacionadas, citadas por el issue: RN-10 (línea 182, §1.13: escritura solo desde matriz vigente), RN-11 (línea 183: ningún documento sale a la carpeta del cliente; cruza §1.15), RN-12 (línea 184: ningún dato personal real en repo ni en issue), ADR-010 (confirmación humana, sin invención), ADR-045 (núcleo genérico, sin términos del rubro).

Sin ⚠ en el mapa para estos IDs.

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | etapas e informe final | RF-67, RF-71 | sí |
| 2 | cotejo por mutuaria | RF-68 | no |
| 3 | correo de visto bueno y respuesta | RF-69, RF-70 | no |
| 4 | plazos y vencimientos | RF-72 | no |
| 5 | seguimiento por enlace | RF-73 | no |
| 6 | reportes, registro y eliminación | RF-74, RF-75 | no |
| 7 | integración | INT-1 | no |

Orden tomado del issue («Orden sugerido»). Bloque 1 es base: etapas y el informe final sostienen el cotejo y la respuesta.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/lista-operaciones.ts` | existe | RF-67 filtro por etapa; RF-74 exportación filtrada |
| `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` | existe | prueba de lo anterior |
| `capausuario_nicho_juridico/lib/borrar-operacion.ts` | existe | RF-75 borrado de archivos, correos y enlaces de la operación |
| `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` | existe | prueba de lo anterior |
| `capausuario_nicho_juridico/tests/informe-final.test.ts` | existe | RF-71 (prueba del informe final ya presente) |
| `capabase_core/src/avisos/correo.ts` | existe | RF-69/70/72 envío y avisos; va al núcleo (sin términos del rubro) |
| `capabase_core/src/api/handler.ts` | existe | rutas nuevas (entrada de correo, enlace de seguimiento, exportación) |
| `capabase_core/src/plataforma/bitacora.ts` | existe | RF-75 registro de ver/descargar/exportar (revisar si es la bitácora de la operación o la de plataforma) |
| `capa_estructura_sass/referencias/brevo-correo-entrada.md` | existe | referencia de la API de correo de entrada (no se edita) |
| `capa_estructura_sass/06-plan-cierre-tandas.md` | existe | plan del cierre (no se edita) |
| rutas de la entrada de correo, de seguimiento por enlace y de reportes | a crear | ninguna ruta con esos nombres existe hoy (Glob) |
| pruebas en `capabase_core/test/` para lo del núcleo | a crear | revisor-codigo lo exige |

## Riesgo previsible

- **Medio** (mínimo): toca la capa de servidor (`app/api/**` o el handler) y borra archivos (RF-75): contrato de riesgo de `scripts/fabrica/riesgo.mjs`.
- **Alto, posible:** si la ruta de entrada de correo necesita quedar fuera del middleware de autenticación, o si el despliegue (variables `CORREO_ENTRADA_*` en el panel de Railway) cambia, toca lo alto. Lo decide el constructor; se anota aquí.
- **Seguridad (revisor-seguridad):** `POST entrada/correo/:secreto` es pública por diseño: exige secreto aleatorio, lista de remitentes por mutuaria y tope de tamaño (RF-69). `CORREO_ENTRADA_SECRETO` es secreto: solo en Doppler, nunca en el repo ni en pruebas.
- **Seguridad:** enlace de seguimiento (RF-73) sin documentos, montos ni RUT; 32 bytes aleatorios.
- Ninguna ruta de este issue cae en el candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos

| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | informes finales creados como operación aparte: siguen abriendo, no se migran | issue, Notas: «Los informes finales ya creados como operación aparte siguen abriendo» |

No hay «otro pedido» que la Spec de esta pantalla necesite. Los cierres 1 a 3 del plan no se citan en el issue como pendientes de esta tanda.

## Dudas

1. **Documentación de la API de correo de entrada:** la nube no llega a la documentación externa. El issue pide que lo no comprobado quede en una tabla «por confirmar» dentro de la spec. Se hace así; no bloquea.
2. **Tarea diaria `vencimientos` (RF-72) y resumen del día 1 (RF-74):** la Spec pide una tarea diaria. No se encontró en el brain qué motor la corre (la skill `plataforma-automatizacion` aún no tiene contenido). El redactor debe escribir el supuesto en la spec.
3. **Entrada de correo sin sesión:** el supuesto del issue (la app no se conecta a la casilla; recibe lo reenviado) está tomado. Falta confirmar en la spec el orden de las validaciones (secreto, remitente autorizado, tope de tamaño, no repetir mensaje) antes de cualquier escritura.
4. **Sin preguntas de producto:** el issue dice que lo que la Spec no diga se resuelve con el supuesto más simple, escrito en la spec.

## Adjuntos

No hay adjuntos.
