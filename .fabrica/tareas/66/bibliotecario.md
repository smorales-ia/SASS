# Bibliotecario · tarea #66 (borrador para el barrido, no decisión) · 2026-12-24
Bloqueada en bloque base 1/7 tras 3 vueltas · gate 2 verdes / 1 rojo · revisión 1 aprobado, 7 cambios (`recolectar-senales.mjs tarea 66`). Copia (`es_fabrica: false`): lo de alcance factory/plataforma va al buzón, sin propuesta.

| ítem (captura) | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| campo nuevo rompe `toEqual` ajeno (06-aprob-v1, 03-constr-v1, 02-rojo-v2, 04-gate-v1) | tests/prueba-previa-fragil-ante-cambio-aditivo | alias · RO-99 regla | ocurrencia + **fuga** (costó la vuelta 1) | cierre3-integracion.test.ts:313, :424 |
| conteo fijo de `solo-lectura.test.ts` (RF-70, RF-73, RF-72, INT-1) | spec/tanda-conteos-compartidos | alias (captura) · RF-70 cita RO-99 | ocurrencia 2.ª tarea (#64, #66); buzón si ya trae síntoma/causa/prevención | solo-lectura.test.ts:222; 01-spec-RF-72.md:162 |
| ruta con otro primer tramo no entra a GRUPOS (RF-69) | tests/solo-lectura-grupos | nueva | bitácora; candidata a check (issue `aprendizaje-a-codigo`) | solo-lectura.test.ts:210 |
| `mensajeDeError` no exportado por el paquete (RF-67, rev-seg v2/v3) | brain/skill-mensaje-de-error-ruta-falsa | nueva (`dato_brain_falso`, 3 capturas) | **[.claude]** corregir skill `reglas-proyecto` §Mensajes, carril reglas | SKILL.md:31; capa_estructura_sass/package.json:9-15 (sin `./comun`); lib/format.ts:4 |
| error crudo / código interno en la bitácora de la operación (rev-seg v2/v3, rev-ux v3, aprob v3) | ui/mensaje-tecnico-al-usuario | alias (bitácora, issue AA7) | ocurrencia + fuga; costo alto (motivo del bloqueo) ⇒ RO | capabase.ts:2167, :2189, :2399 |
| literal del núcleo reescrito en la pantalla (rev-cod v3, aprob v3) | datos/constante-con-dos-fuentes-asuntos | alias (bitácora + propuesta skill) | ocurrencia + fuga (la skill ya lo dice §Estructura) | informe-final/page.tsx:473; capabase.ts:2024 |
| copiar en vez de reusar/exportar pieza hermana (rev-cod v2, constr v3 FA-125) | reutilizacion/fila-aviso-duplicada | alias (bitácora) | ocurrencia + fuga | capabase.ts (rev-cod v2); constr-v3 cita FA-125 |
| reusar `FieldRow` sin su cola de guardado ni su acción (aprob v2, rev-ux v2, rev-ui v2) | ui/componente-reusado-sin-su-contexto | nueva (3 capturas, 1 vuelta) | bitácora; RO candidata (costó vuelta 3) | informe-final/page.tsx:296, :352 |
| botón de EmptyState a 32 px en teléfono (rev-ui v3) | ui/toque-menor-44-revision-parcial | alias (enviada) | solo ocurrencia | informe-final/page.tsx:57 |
| campo "lo escribe la persona" leído por la IA (aprob v2, rev-cod v2, rev-seg v3) | spec/campo-manual-sin-aliases-lo-lee-la-ia | nueva | bitácora + RO (vuelta del aprobador); `manual` en `FieldDef` como guarda | capabase.ts:1831; types.ts:58 |
| lectura en segundo plano pisa lo guardado (aprob v2, rev-cod v2) | api/lectura-en-segundo-plano-pisa-cambio-humano | nueva | bitácora + RO (vuelta del aprobador) | capabase.ts:2066 |
| arreglo del núcleo sin prueba permanente (rev-cod v3, constr v3) | factory/pendiente-seguridad-sin-test | alias (enviada) | solo ocurrencia | capabase.ts:2087 (motivo de bloqueo) |
| medias nuevas en la vuelta 3 (aprob v3, director) | factory/tanda-hallazgo-diferido-se-pierde | alias? (enviada) — confirmar en barrido | ocurrencia o firma nueva de fábrica → buzón | 05-rev-ux.json; estado.json bloqueo |
| pendiente que pide un literal sin decir "exportar del SDK" (aprob v3) | factory/pendiente-literal-sin-ruta-de-import | nueva | buzón (factory) | informe-final/page.tsx:473 |
| re-spec en paralelo rompe costuras/nombres entre hermanas (RF-67/69/70/71/73/74/75, director) | tanda/specs-paralelas-se-contradicen | alias (enviada) · también `factory/tanda-respec-orden` | solo ocurrencia (7 capturas) | 01-spec-RF-67.md:73, :123; 01-spec-RF-69.md:121; 01-spec-INT-1.md:52-54 |
| cita CN equivocada a hermana (RF-75) | spec/tanda-citas-cruzadas-a-sn-cn | alias (captura) | ocurrencia | 01-spec-RF-69.md:162 |
| §4 editada a mitad de bloque sin dueño (director, no_enc aprob v1) | factory/probador-rojo-fuera-de-tabla-4 | alias (enviada) | solo ocurrencia | 06-aprobador-bloque1-vuelta1.json (no_encontrado) |
| `node_modules` incompleto (02-rojo, constr v1-v3 FA-138) | entorno/node-modules-desfasado | alias (enviada) | ocurrencia; FA-138 aplicada = cita | 03-constructor-bloque1-vuelta1.json |
| grep a ruta que aún no existe marcado como ciego (RF-73) | factory/ceguera-bloquea-rg-acotado | alias (enviada) | solo ocurrencia | .claude/hooks/ceguera.mjs:203 |
| redactor sin Edit (RF-73) | factory/redactor-sin-edit | existe (captura) | ocurrencia; buzón si ya hay síntoma/causa/prevención | 01-spec-RF-73.md |
| firma de función de pantalla sin fijar (02-rojo) | spec/ayudantes-y-literales-fijados | alias (captura) | ocurrencia | 02-pruebas.md |
| decisiones de producto solo en issue.md (RF-67/68/69/70/71/72/74/75, INT-1: 12 ítems) | spec/respuestas-sin-volver-a-la-spec | alias (issue AA7 decision-de-producto) | solo ocurrencia; listar RF en el pedido | issue.md:16-33; Spec v0_3_0.md:202-210 |
| promesa pública sobre carpeta de entrega (RF-75) | texto-legal/promesa-que-el-nucleo-no-cumple | alias (bitácora) | ocurrencia | lib/legal.ts:90 |
| issue vs skill de mensajes literales (RF-75) | spec/issue-contra-mensajes-literales | nueva (ganó la skill) | bitácora | issue.md:16 |
| `normalizeText` pierde saltos de línea (RF-68) | spec/normalizar-pierde-lineas | nueva | bitácora | capabase_core/src/util/text.ts:7 |
| citas `regla_aplicada`: RO-118 (rutas), ADR-045 grep, enlace http(s) | api/capa-servidor-sesion-y-rol · comun/sin-terminos-del-rubro-en-comentarios · ui/enlace-con-texto-del-usuario-codificado | alias | solo cita | rutas.ts:133; lib/informe-final.ts:58 |

Inválidas: ninguna (todas parsean); sin `sintoma` en las de 01-redactor-spec-INT-1 (no viajan al buzón todavía).
`lecturas.no_encontrado` (→ índice/tema + pregunta para la batería, carril reglas):
- 00-recepcion: fila del INDICE para correo de entrada / visto bueno; motor de la tarea diaria de vencimientos (skill `plataforma-automatizacion` vacía).
- RF-67: nombre del hecho de RF-69/70 para la etapa · RF-68: «en su contexto» · RF-74: texto de bitácora de exportación.
- rev-seg v2: ¿`job.audit` es superficie de usuario? · rev-seg v3: cómo se marca un dato manual para que no viaje a la IA.
- aprob v1: quién suma a §4 una prueba existente rota por diseño.
