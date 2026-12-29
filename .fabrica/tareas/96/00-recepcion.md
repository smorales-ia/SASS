# Recepción · tarea 96 · Escritura: datos que faltan de mandatario, crédito, inmueble y proyecto

- **Interfaz:** APP
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RN-10 | 182 · 1 (§1.13, tramo §1.13 = 178 · 20) | matriz vigente de la mutuaria; sin matriz no se genera nada |
| RF-60 | 190 · 1 (§1.13) | tipo de cédula, RUT en palabras, régimen patrimonial; el issue pide además tratamiento, nacionalidad, estado civil y profesión del mandatario (no están en el RF) |
| RF-61 | 191 · 1 (§1.13) | Bancos alzantes, Apoderados, Proyectos con mutuarias, vendedor, direcciones y roles por unidad; el issue suma superficies, deslindes, piso, torre, manzana, tipo, precios y el resto de datos de proyecto (no están en el RF) |
| RF-63 | 193 · 1 (§1.13) | lectura de insumos (ODE, hoja resumen); el criterio C6 del issue se apoya en la lectura por campo (RF-63 y RF-65, origen por dato, 195 · 1) |

Sin ⚠ en estas filas del mapa. Los campos de crédito, período de gracia, inmueble y subsidio no aparecen en §1.13: ver Dudas.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/pack.ts | existe | dominio jurídico: etiquetas de la matriz, `ESCRITURA_DERIVED_TAGS`, aliases de lectura (el issue pide que lo jurídico vaya aquí) |
| capausuario_nicho_juridico/tests/mantenedores-completos.test.ts | existe | ya cubre parte de RF-61: la spec debe partir de lo que hay (FA-125) |
| capausuario_nicho_juridico/tests/flujo-escritura.test.ts | existe | base para C1 y C2 (Word sin `______` y con `______`) |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | existe | mantenedor Proyectos, Bancos alzantes y Apoderados (C4, C5) |
| capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx | existe | elegir proyecto y unidad, proponer datos del mantenedor con confirmación (C4) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx | existe | lectura de ODE y hoja resumen (C6) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | existe | revisión a 375 px sin desplazamiento horizontal (C8) |
| capausuario_nicho_juridico/app/(app)/plantillas/page.tsx | existe | ayuda de etiquetas de la matriz que lista las nuevas |
| capausuario_nicho_juridico/scripts/generar-muestras.mjs | existe | muestras ficticias nuevas por script (RN-12, RO-86) |
| capabase_core/src/engine/capabase.ts | existe | parte genérica (datos de operación y generación) si se mueve al núcleo; ruta de riesgo alto |
| capabase_core/src/types.ts | existe | tipos de operación, proyecto y unidad si el núcleo los define |
| capabase_core/src/datos/para-empresa.ts | existe | solo si Bancos alzantes o Apoderados son colecciones nuevas por empresa |
| capausuario_nicho_juridico/app/api/**  | existe | solo si el mantenedor agrega rutas nuevas (RO-118: cada ruta con sesión y rol) |

## Riesgo previsible
**alto.** Si el cambio genérico toca `capabase_core/src/engine/**` (o `src/api/**` para rutas nuevas), el nivel es alto según el skill `reglas-proyecto`. Si solo cambia el pack jurídico y las pantallas, medio por `app/api/**` si hay rutas nuevas. Ninguna ruta del candado de agentes.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | regla «Tu matriz no usa estos datos» (exigir solo lo que usa la matriz): los datos que la matriz no usa no estorban en la revisión; no tiene número ni spec en `.fabrica/tareas/` | issue §Pantalla y §Notas («issue hermano», comparten `capausuario_nicho_juridico/lib/pack.ts`) |

La Spec no pide esa regla para esta pantalla (búsqueda en §1.13 sin resultado), así que no es `BLOQUEADO: alcance sin dueño`. Queda como duda para el responsable.

## Dudas
- **Campos fuera de la Spec.** Crédito (fecha y notaría de protocolización, impuesto al mutuo, gastos operacionales, primas), período de gracia, inmueble (precios por unidad, roles, piso, torre, manzana, tipo de casa, lámina), subsidio, y mandatario (tratamiento, nacionalidad, estado civil, profesión) no tienen RF en §1.13. Supuesto de la fábrica: son etiquetas opcionales de la operación, con aliases para la lectura, y el redactor los escribe como requisitos supuestos en la spec, con la confirmación de una persona. Lo confirma `<responsable>` en la revisión.
- **Mantenedor Proyectos.** RF-61 pide mutuarias, vendedor, direcciones y roles por unidad. El issue suma superficies, deslindes, piso, torre, manzana, tipo, precios, domicilio de la vendedora, representante y segundo representante, inscripciones que se alzan, préstamo de enlace, profesionales y acta. Supuesto: se agregan como campos opcionales de unidad y proyecto; si la unidad no los trae, se usan los del proyecto, como hoy.
- **Tratamiento del mandatario.** El issue pide concordancia «don» / «doña» y «el mandatario» / «la mandataria». Supuesto: el tratamiento lo elige la persona; si falta, la frase no concuerda por sexo y queda en `______`, sin inventar.
- **Sumas.** Precio por unidad contra precio total y monto total del mutuo se validan con `sumDecimals` y `equalDecimals`, con los avisos de validación existentes (issue §Notas).
- **Tamaño.** El pedido trae RF-60, RF-61, RF-63 y RN-10 y más de 30 campos nuevos. Propuesta para `<responsable>`: partir en tres tareas: (1) datos de la operación (RF-60 y campos de crédito, inmueble, subsidio), (2) mantenedores Proyectos, Bancos alzantes y Apoderados (RF-61), (3) lectura de ODE y hoja resumen (RF-63, C6). C7 (compatibilidad con lo guardado) va en cada una. Si se construye junto, la spec lo cubre como un bloque.
- **Regla de revisión del hermano** (ver Pedidos hermanos). Supuesto: esta tarea no agrega bloqueos por datos que la matriz no usa.
- **Lo que no dice el issue** (qué se hace con el vacío de un campo nuevo en la revisión): supuesto más simple, sin aviso nuevo; las validaciones existentes avisan solo las sumas.
