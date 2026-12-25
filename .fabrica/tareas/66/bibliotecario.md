# Bibliotecario · tarea #66 (borrador para el barrido, no decisión) · 2026-12-25 · reemplaza el del bloqueo
Cerrada en etapa `pr`, aprobador «listo» · gate 15 verdes / 6 rojos · revisión 38 aprobado, 22 cambios · aprobador 13 «otra vuelta» · 297 ítems, 258 firmas, 20 con fuga · auditoría FALLA solo por CE1 (`recolectar-senales.mjs tarea 66`, 09-director-cierre). Copia: alcance factory/plataforma va al buzón si trae síntoma, causa y prevención. Sin números RO libres (comandos.md:6-7): «RO nueva» = bitácora hasta que la fábrica los separe.
Rutas de captura abreviadas (en `aprendizajes/`, sin `.json`). Agrupado por tema; el barrido reparte las firmas restantes una a una.

| ítem (firmas) | firma destino | ¿existe? (alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| listas/conteos fijos de rutas, tareas, eventos y espía de correo (`tests/lista-fija-*`, `conteo-*`, `spec/ruta-nueva-*`, `solo-lectura-cuenta-fija`, ~14) | tests/prueba-previa-fragil-ante-cambio-aditivo | RO-99 (ya 57 ocurrencias) | ocurrencia + **fuga**; issue `aprendizaje-a-codigo` (check en el gate) | 06-aprobador-bloque6-vuelta1: tareas.test.ts:45 |
| toque < 44 px (`ui/toque-*`, `select-opciones-bajo-44px`, `proyecto/minimo-tactil-*`) | ui/toque-menor-44-revision-parcial | alias (enviada) · ui/select-toque-menor-44 | **[.claude]** skill `stack-app` §Móvil: fijar el mínimo (se descartó 3 veces) | 05-revisor-ui-bloque1-vuelta1: informe-final/page.tsx:57 |
| diálogos: alto máximo, foco sin Trigger | ui/dialogo-sin-alto-maximo · ui/dialogo-sin-trigger-pierde-foco | existen (bitácora) | ocurrencia en 2.ª tarea; candidata a check | 05-revisor-ui-bloque5-vuelta3: seguimiento-enlaces.tsx:162 |
| selector con búsqueda conserva el valor oculto (`ui/select*`, `seleccion-oculta-*`) | ui/seleccion-oculta-tras-buscar | nueva (5 alias) | bitácora (1 vuelta) | 05-revisor-ux-bloque3-vuelta2: por-asociar/page.tsx:189 |
| reescribir en vez de exportar (`metodo/reutiliz*`, `ui/constante-del-nucleo-*`, `pieza-existente-*`, `literal-con-dos-fuentes`, `extractor-rut-*`) | metodo/reutilizar-antes-de-crear | alias (captura); la skill ya lo dice §Estructura | ocurrencia + fuga (FA-125) | 06-aprobador-bloque6-vuelta2: lib/reportes.ts:25 |
| error crudo / código interno en la bitácora de la operación | ui/mensaje-tecnico-al-usuario | alias (registro a confirmar) | ocurrencia; costó el bloqueo | 05-revisor-seguridad-bloque1-vuelta1: capabase.ts:2189 |
| `mensajeDeError` no exportado por el paquete | brain/skill-mensaje-de-error-ruta-falsa | nueva (`dato_brain_falso`) | **[.claude]** corregir `reglas-proyecto` §Mensajes | 05-revisor-seguridad-bloque1-vuelta2: lib/format.ts:4 |
| lectura tardía pisa lo guardado; campo manual leído por la IA | api/lectura-en-segundo-plano-pisa-cambio-humano · spec/campo-manual-sin-aliases-lo-lee-la-ia | nuevas (alta) | bitácora (RO pendiente de número) | 06-aprobador-bloque1-vuelta2: capabase.ts:2066, :1831 |
| corte a 300 caracteres y saltos perdidos (`api/texto-cortado-al-guardar`, `spec/lista-en-campo-text-*`) | api/texto-cortado-al-guardar | nueva (alta) | bitácora + guarda en test (`proyecto`, FA-48 fuga) | 05-revisor-codigo-bloque2-vuelta1: values.ts:48 |
| copias y adjuntos huérfanos o mal borrados; purga contra RF-75 · S4 | api/borrado-deja-copia-huerfana | nueva | bitácora; fuga FA-51 | 06-aprobador-bloque6-vuelta2: capabase.ts:1792, :3101 |
| webhook: reintento concurrente, réplicas | store/contrato-unico-insert-duplicado | alias · RO-106 | ocurrencia | 06-aprobador-bloque3-vuelta2: correo-entrada.ts:238 |
| rol/tope de cuerpo en rutas de archivo | api/cuerpo-sin-tope · api/capa-servidor-sesion-y-rol | RO-110 · RO-118 | cita/ocurrencia; aclarar el orden rol/cuerpo | 05-revisor-seguridad-bloque1-vuelta1: handler.ts:631 |
| carpetas nuevas `entrada/`, `seguimiento/` sin regla de riesgo | factory/riesgo-avisos-sin-regla | alias (código) | **[.claude]** `riesgo.reglas_proyecto` en la config, carril reglas | 07-revisor-riesgo: rutas.ts:49, :51 |
| `middleware.ts` anclado a la raíz (alta) | factory/riesgo-patrones-anclados-raiz | alias (enviada) | solo ocurrencia | 07-revisor-riesgo: riesgo.mjs:113 |
| specs paralelas se contradicen (`spec/tanda-*`, `costura-*`, `hermanas-*`, `coleccion-global-*`) | tanda/specs-paralelas-se-contradicen | alias (enviada) | solo ocurrencia; `respec-orden` → buzón | 09-director; 01-redactor-spec-RF-71 |
| alcance §4/CE1 en tanda (`factory/ce1-*`, `alcance-*`, `fuera-de-seccion4-*`, `tanda/ce1-*`) | factory/alcance-tanda | alias (captura) · tanda/ce1-sin-freno-al-cerrar-bloque | buzón (tumbó la auditoría) | 09-director-cierre; 08-auditor-ciego |
| revisión omitida o sin rastro | factory/revision-omitida-gate-rojo | alias (enviada) | ocurrencia; «sin informes» → buzón | 05-revisor-seguridad-bloque5-vuelta2: `git show 214f7aa` |
| candado/guardia bloquea lecturas (`factory/candado-*`, `guardia-*`, `ceguera-*`) | factory/candado-regex-con-angulos y vecinas | varias enviadas | ocurrencia; formas nuevas → buzón | 05-revisor-seguridad-bloque6-vuelta2 |
| `any` en test del candado; lint sin correr | tests/lint-no-explicit-any-en-test-del-candado | existe (enviada), **fuga** | solo ocurrencia | 06-aprobador-bloque7-vuelta1: cierre4-integracion.test.ts:135 |
| `node_modules` atrasado | entorno/node-modules-desfasado | alias (enviada) | solo ocurrencia | 04-probador-gate-vuelta1 |
| textos públicos prometen de más (retención, carpeta) | texto-legal/promesa-que-el-nucleo-no-cumple | bitácora | ocurrencia | 01-redactor-spec-RF-75: lib/legal.ts:90 |
| decisiones de producto fuera de la Spec (`spec/rf6x-7x-*`, `respuestas-*`, `etapas-*`, `textos-*`) | spec/respuestas-sin-volver-a-la-spec | alias (issue AA7 `decision-de-producto`) | ocurrencia; listar las RF en el pedido | 01-redactor-spec-RF-67: issue.md:33 |
| reglas aplicadas: RO-118 (19), FA-125 (12), RN-12 (9), FA-48 (8), FA-111/128 (7), RO-86 (6) | — | existen | solo cita | ítems `regla_aplicada` |

**Capturas inválidas (3, para saltar o corregir):** 03-constructor-bloque4-vuelta1 (ítem 1: firma mal formada) · 03-constructor-bloque5-vuelta3 (ítem 2: mayúsculas en la firma) · 04-probador-gate-bloque4-vuelta2 (falta `issue`).
**`lecturas.no_encontrado` (21 → índice/tema y batería, carril reglas):**
- Producto/índice: INDICE sin fila para correo de entrada y visto bueno; motor de vencimientos (00-recepcion) · hechos de etapa, «en su contexto», texto de bitácora al exportar (RF-67/68/74).
- Código/seguridad: qué carga el SDK del navegador (constr-b2) · pruebas con lista de rutas (constr-b3) · rol antes o después del multipart, `job.audit` como superficie, dato manual hacia la IA, URL en logs de Railway (rev-seguridad b1, b3).
- UI: mínimo de 44 px (rev-ui b1, aprob b5).
- Fábrica (buzón): bloque reabierto ya construido y nombre de sus capturas (rojo, constr, rev-seg, rev-ui, gate b7) · quién toca tests del candado y suma filas a §4 (rev-codigo b1, aprob b1) · archivo fuera de §4 justificado por una skill (auditor).
