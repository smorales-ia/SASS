# Recepción · tarea 94 · Lector local: no tomar signos ni rótulos como datos

- **Interfaz:** APP (`capitulo_spec` 1) · **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-65 | 195 · 1 (§1.13) | Origen y confianza por dato: el lector guarda documento, página, fragmento y nivel. Relación directa con el lector local (la revisión ordena primero los de nivel bajo). |
| RF-63 | 193 · 1 (§1.13) | «Insumos completos»: trata de la validez de archivos al subir (dañado, con clave, página ilegible). **No cubre** la lectura de valores; el issue la cita, ver Dudas. |
| RN-10 | 182 · 1 (§1.13) | Trata de la matriz vigente de la mutuaria (escritura). **No es** la regla «ante la duda, vacío» que el issue le atribuye; ver Dudas. |

Sin ⚠ en el mapa para estos IDs. Reglas de núcleo que aplican (no del mapa): ADR-013 (lector local sin IA), ADR-045 (ningún término de rubro en el núcleo), CLAUDE.md «Lo que no está en los documentos queda vacío».

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/src/ai/heuristic.ts | existe | Lector local: `findField`, `aliasRegex`, `sliceAfterAlias`, `discoverPairs`, `localDraft`. Es donde se acepta el valor y se toman los rótulos. |
| capabase_core/test/origen-confianza.test.ts | existe | Prueba del origen «heuristic» y del nivel por dato; debe seguir en verde. |
| capabase_core/test/lector-local.test.ts | a crear | Pruebas C1 a C5 con datos generados por script (ficticios). Nombre propuesto; el redactor lo fija. |
| capausuario_nicho_juridico/muestras/ | existe | C6: muestras que hoy se leen bien (PDF y XLSX de «Operación de ejemplo»). Solo lectura; no copiar sus datos. |
| capabase_core/src/types.ts | existe | Tipos `FieldDef.aliases`, `SourceDoc`. Solo lectura, si la regla de rótulos necesita la lista completa de aliases del template. |

## Riesgo previsible
**bajo.** Toca `capabase_core/src/ai/**` (no es `engine/**`, `auth/**` ni `api/**`, los de riesgo alto del proyecto) y pruebas. No toca rutas del candado ni `.claude/`, `.github/` ni `*.check.mjs`. Si la regla de rótulos se implementa en `engine/`, el riesgo sube a alto (revisor-riesgo lo decide con el diff).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| ninguno | — | El issue no nombra otro pedido. |

## Dudas
- **RN-10 mal citada.** El issue dice «Un campo vacío es mejor que uno equivocado (RN-10)». La RN-10 de la Spec (§1.13, línea 182) trata de la matriz vigente. El principio de «vacío antes que inventado» está en CLAUDE.md («Lo que no está en los documentos queda vacío») y en la Spec como regla de no inventar. La spec debe citar esa fuente, no RN-10. No frena.
- **RF-63 no describe lo pedido.** El issue la pide como requisito, pero su texto trata de archivos dañados o con clave. Sin ella el cambio se justifica con RF-65 y CLAUDE.md. Propuesta para `<responsable>`: quitar RF-63 del issue o confirmar que se pidió por otra razón. No frena.
- **Dos RF y una RN en un issue.** Son requisitos sueltos de un solo defecto (lector local). No hace falta partir; si `<responsable>` prefiere una RF por tarea, se separa RF-65 del resto.
- **C6 pide muestras del genérico** (`capausuario_nicho_generico/muestras/`). La carpeta no existe en el repo (Glob sin resultados). El redactor debe usar solo las del jurídico o declarar el alcance NO de las del genérico. No frena.
- **Rótulos de otros campos.** La firma actual `findField(field, docs)` solo recibe el campo y sus aliases. Para «un valor que es un rótulo de otro campo» (C2, C3, C4) hace falta la lista de aliases de todo el template. El redactor fija cómo llega (parámetro nuevo o ya disponible en `localDraft`). Es decisión técnica, no de producto. No frena.
- **Dato de cliente en las muestras.** Los nombres de archivo de `muestras/` llevan apellidos de personas. No se copian ni se citan en el código; los ejemplos de la spec usan datos inventados (Ana Ejemplo, 795, 9,50).
- Ninguna decisión de producto pendiente. El issue no pide cambios de interfaz ni de textos visibles.
