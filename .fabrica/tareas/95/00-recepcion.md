# Recepción · tarea 95 · Escritura: exigir solo lo que usa la matriz y respetar los números

- **Interfaz:** APP | **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RN-10 | 182 · 1 | Citado en el issue. Matriz vigente de la mutuaria; sin matriz no se genera. |
| RN-11 | 183 · 1 | Citado en el issue. Aprobación humana antes de entregar. |
| RF-60 | 190 · 1 | Citado en el issue. Su texto trata cédula, RUT y régimen patrimonial; no trata obligatoriedad por matriz, bodega, decimales ni nacionalidad (ver Dudas). |
| RF-61 | 191 · 1 | Citado en el issue. Su texto trata mantenedores (bancos, apoderados, proyectos); no trata los puntos del issue (ver Dudas). |
| RF-58 | 188 · 1 | No citado por el issue, pero implicado: «Subir valida las etiquetas y muestra las que faltan o sobran» y la matriz vigente por mutuaria. |
| §1.13 | 178 · 20 | Sección completa de matrices, datos e insumos. |

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/pack.ts | existe | Campos obligatorios (`required`, líneas 32 a 145), `inmueble.tieneBodega = !!inm.bodega` (línea 384), montos UF (línea 19), nacionalidad (campo `comprador.nacionalidad`, línea 32), plantilla de frases. |
| capabase_core/src/engine/values.ts | existe | Formato de montos y decimales (`decimals`), etiqueta UF sin decimales si el núcleo la arma. |
| capabase_core/src/engine/capabase.ts | existe | Validación de campos obligatorios y revisión antes de aprobar (`decimals`, `faltan`). |
| capabase_core/src/engine/data.ts | existe | Mismo tipo de chequeo de campos; revisar si aplica. |
| capabase_core/test/matrices.test.ts | existe | Pruebas de matrices del núcleo; a ampliar con el caso sin etiquetas. |
| capausuario_nicho_juridico/tests/matrices.test.ts | existe | Pruebas de matrices del nicho; a ampliar con C1 a C7. |
| capausuario_nicho_juridico/muestras/ | existe | Datos ficticios para C7 (RO-86). No se usa `idea_base/`. |
| capausuario_nicho_juridico/tests/ (archivo nuevo para la lista corta de gentilicios o el caso de bodega) | a crear, si hace falta | Decide el redactor; el candado no toca `*.check.mjs`. |

## Riesgo previsible
- Medio como mínimo: toca el núcleo `capabase_core/src/`. Si toca `capabase_core/src/engine/**`, la skill `reglas-proyecto` lo marca alto para revisor-riesgo.
- Ninguna ruta de §Candado por agente (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`). No queda bloqueado por candado.
- Si el diff de código supera `frenos.limite_lineas_riesgo`, sube a medio.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número («issue hermano de datos que faltan») | Nada de esta tarea queda a él según el issue. Comparte `lib/pack.ts`; el orden es este primero. | issue.md, Notas |

## Dudas
- **Ajuste de citas de RF (no bloquea):** el issue cita RF-60 y RF-61, pero sus textos no describen lo que el issue pide (obligatoriedad por matriz, bodega y estacionamiento, decimales de UF, nacionalidad). El tema más cercano es RF-58 (validación de etiquetas). El redactor decide cómo citar; propongo que `<responsable>` confirme las RF en el issue.
- **Varias RF y varios puntos en un issue (no bloquea):** cuatro problemas y siete criterios (C1 a C7). Propongo partirlo en dos tareas: (a) campos obligatorios por matriz, bodega y estacionamiento, nacionalidad; (b) decimales de montos y etiqueta de UF sin decimales. Si `<responsable>` prefiere una sola, sigue como está.
- **Nombre de la etiqueta nueva de UF sin decimales (no bloquea):** el issue no dice cómo se llama en la matriz. Supuesto: el redactor la nombra en la spec y C5 la usa tal cual.
- **Lista corta de gentilicios (no bloquea):** el issue dice «una lista corta escrita en el pack» y no da la lista. Supuesto: solo los gentilicios chileno/a y los que ya nombra la ayuda del campo; el resto queda como se escribió.
- **ADR-045 citado por la regla de núcleo sin términos del rubro (no bloquea):** ADR-045 trata el diseño v2 de la interfaz genérica y el vocabulario de la interfaz. La regla «lo que sirve a más de un nicho va al núcleo» está en ADR-002 y en la skill `reglas-proyecto`. El redactor cita esas.
- **Matriz que no usa la etiqueta, en el texto del issue:** «Tu matriz no usa estos datos» es un texto de interfaz fijado por el pedido; va literal.
- **Mensajes (sin conflicto):** el issue no trae mensajes de error nuevos más allá de «Tu matriz no usa estos datos». Cualquier texto nuevo va con la skill `reglas-proyecto` §Mensajes.
- No hay adjuntos (`adjuntos/INDICE.md` no existe). No hay `BLOQUEADO`.
