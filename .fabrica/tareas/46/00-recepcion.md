# Recepción · tarea 46 · [lección a código] Que toda ruta que recibe archivos o avisos de internet tenga un tope de tamaño

- **Interfaz:** APP | fabrica-saas-documental (`capabase_core`, `capausuario_nicho_*`; la de núcleo es la que toca el issue)
- **Tipo:** test · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RO-110 (`docs/brain/reglas/capa-servidor.md:13`) | regla, no está en el mapa de la Spec | Ya existe: el issue propone «Regla propuesta: RO-110», pero RO-110 está escrita y tiene prueba. Ver Dudas. |
| RF-22 (código: «#63 RF-22») | mapa: 75 · 1 (§1.6, «Historial y facturas») | ⚠ el comentario de `handler.ts` y de la prueba cita «RF-22» con otro sentido. No lo usa la spec de esta tarea; verificar antes de citarlo. |

El issue no nombra ninguna RF ni RN de la Spec. Sin requisito de producto nuevo.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/test/topes-cuerpo.test.ts | existe | Prueba de topes de cuerpo: C1, C3, C4, C5, C6, C7 sobre **cinco** rutas (líneas 79-83: `templates/:id/docx` PUT y POST, `jobs/:id/files`, `jobs/:id/compare`, `plataforma/payments/:id/invoice`). Es el lugar natural del check pedido. |
| capabase_core/src/api/handler.ts | existe | Tiene **siete** sitios que llaman `formularioConTope` o `cuerpoDeArchivo` (líneas 505, 608, 623, 652, 694, 707, 835). La ruta `POST jobs/:id/closing/files` (línea 693-694) no está en las cinco de la prueba. Las de 608 y 623 hay que ubicarlas (su clave de ruta no sale en la búsqueda). Cambiarlo = riesgo alto (skill reglas-proyecto). |
| docs/brain/reglas/capa-servidor.md | existe | RO-110 dice «las cinco rutas» y apunta a `bytesConTope` en `:84` (hoy está en `handler.ts:150`). Su «Resto conocido» (líneas 19-20) deja las rutas JSON (`body()`, `handler.ts:221`) sin tope. Corregirla = riesgo alto (`docs/brain/reglas/**`). |
| scripts/fabrica/… (chequeo de gate propuesto) | a crear, si se pide | El «chequeo del gate» que busca `formData()` y `req.text()` vive en la fábrica: candado de tests `*.check.mjs` y ruta alta. Un agente de esta tarea no lo puede escribir sin llave (ver Riesgo). |

## Adjuntos
No hay `adjuntos/INDICE.md` en esta tarea.

## Riesgo previsible
**alto** si se toca `capabase_core/src/api/handler.ts` (la skill reglas-proyecto lo marca alto: `src/api/**`), o `docs/brain/reglas/capa-servidor.md`. Solo test en `capabase_core/test/`: bajo.
Si el chequeo del gate se pide tal cual: toca `scripts/fabrica/**` o `.github/**`, que ningún agente escribe (referencia §Candado por agente). La tarea quedaría BLOQUEADA más adelante, salvo que la llave de tanda la abra. Lo anoto aquí y no lo bloqueo ahora: el alcance real lo decide el redactor.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | Rutas JSON públicas que leen `req.json()` sin tope (`body()`, `handler.ts:221`). El pedido aparece nombrado como `api/json-publico-sin-tope`, sin número de issue. | docs/brain/reglas/capa-servidor.md:19-20 («Resto conocido») |

No es alcance de esta tarea salvo que el responsable lo diga (las rutas JSON no son «archivos» ni «avisos» en el sentido del issue).

## Dudas
- **La lección ya está en gran parte construida (FA-48).** RO-110 existe; el handler acota archivos y el aviso de cobro con `bytesConTope`; la prueba `topes-cuerpo.test.ts` cubre cinco rutas. Lo que falta, según lo que vi: (a) la ruta `jobs/:id/closing/files` (`handler.ts:694`) sin prueba; (b) los sitios de `handler.ts:608` y `:623` sin ruta identificada en la prueba; (c) la corrección de RO-110 (`:84` → `:150`, «cinco rutas»). El redactor debe confirmar (a)-(c) con Grep antes de escribir criterios. Si todo ya está cubierto, la respuesta correcta es cerrar la tarea como ya hecha.
- **«Regla propuesta: RO-110»** del issue no es una regla nueva: RO-110 ya existe con ese tema. No se crea otra.
- **El chequeo del gate propuesto** (busca `formData()` y `req.text()` en `handler.ts`) es una pieza de la fábrica, no del producto. Si se quiere, va como tarea aparte o en tanda con llave. No lo decido aquí.
- **Ruta de la prueba:** el issue pide prueba «del handler (capabase_core/test/)». Eso encaja con `topes-cuerpo.test.ts`; no hace falta un archivo nuevo.
- **Ninguna decisión de producto pendiente.** No se bloquea.
