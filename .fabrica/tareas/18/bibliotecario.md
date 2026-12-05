# Bibliotecario · tarea 18 (borrador para el barrido, no decisión) · 2026-12-05
Bloqueada en spec (FA-137, RF-01 C9). 26 capturas, ~100 ítems. Registro: no existe aún (ni local ni en `fabrica/bitacora`) ⇒ toda firma es nueva. Copia (`es_fabrica: false`) ⇒ lo de la fábrica va al buzón, sin propuesta.

| ítems (captura:línea) | firma propuesta | ¿existe? / alias de | destino propuesto | evidencia |
|---|---|---|---|---|
| director:19, RF-05:93 | `spec/fa137-mencion-en-prosa` | nueva; cerca de FA-137 (`fabrica/referencia.md:29`) | buzón → `enviada` (costo alto: bloqueó la tanda) | director:19 «avanzar 18 spec ok» rechaza C9 por «git diff» en paréntesis |
| director:33, INT-1:72, RF-06:73, RF-06:90, RF-07:67, RF-08:88, RF-08:108, RF-10:85 (regla_aplicada), RF-15:87, RF-04:61, RF-04:80 | `tanda/specs-paralelas-se-contradicen` (alias: `factory/tanda-criterio-exactamente-en-bloque-base`, `…-listas-exactas-de-rutas`, `…-diff-de-rama-en-criterio-de-bloque`, `tanda/prueba-de-bloque-base-cerrada-a-rutas-nuevas`, `tanda/grep-de-forma-choca-con-literal-hermano`, `factory/tanda-tests-endpoints-que-cambian`, `…-matriz-desde-enrutador`, `…-rutas-de-operador-en-matriz`) | nueva; DF-041 no lo cubre (Grep «exactamente» en brain/skills: 0) | buzón → `enviada` (11 ocurrencias en 1 tarea) | INT-1 §7 P1–P9; RF-03 C1 «exactamente 5 rutas públicas» |
| INT-1:94, RF-03:80, RF-27:65 | `tanda/matriz-casos-sin-duenio` (alias `spec/tanda-prueba-que-crece-por-bloque`, `spec/tanda-ruta-nueva-sin-caso-de-matriz`) | nueva; ADR-034:8 nombra la matriz sin dueño de casos | buzón (parte fábrica) + bitácora (casos-*.ts del proyecto) | RF-04 y RF-25 sin `casos-*.ts` en §4 |
| RF-02:56, RF-12:88, RF-16:103, RF-17:93, RF-30:81, RF-11:85, RF-26:70 | `tanda/dependencia-de-spec-hermana-ausente` | nueva | buzón → `enviada` | RF-30:81 alcance circular RF-25↔RF-04 |
| RF-05:72, RF-06:123, RF-25:85 | `spec/tests-nucleo-carpeta-test` | ya lo dice `reglas-proyecto` («pruebas en capabase_core/test/») vs `spec-factory/SKILL.md:43` | buzón (choque en skill de fábrica); local: ninguno | 3 redactores resolvieron igual |
| RF-08:127, RF-13:101 | `factory/redactor-spec-sin-edit` | nueva | buzón → `enviada` | Write a ruta equivocada sin poder borrar |
| recepcion:35, RF-09:71 | `spec/mapa-texto-fijo-rf-09` | nueva | buzón: el texto está en `scripts/brain/spec-mapa.mjs:173`, archivo del manifiesto (la copia no lo edita) | `docs/brain/spec-mapa.md:42` vs Spec línea 59 |
| RF-03:38 | `spec/restos-de-borrador-en-la-spec` | nueva | issue pedido `decision-de-producto` (la Spec es del dueño) | Spec líneas 14-19 |
| RF-03:60 | `spec/colecciones-por-empresa-vs-codigo` | nueva | issue pedido `decision-de-producto` | RF-01 nombra colecciones que no existen en el store |
| RF-02:22 | `brain/postgres-store-volumen` | nueva | carril reglas: ADR (no dato fechado); tras construir RF-02 | `ADR-029-postgres-store.md:15` |
| RF-05:51 | `brain/privacidad-intentos` | nueva | tema: `capabase_core/docs/PRIVACIDAD.md:42` tras construir RF-05 | «solo en memoria» |
| RF-10:68, RF-13:68 | `brain/diseno-apoyo-contra-spec` | nueva | bitácora (manda la Spec; diseño de apoyo desfasado) | «Contactar» vs «A convenir»; §16 «borrar» |
| INT-1:55, RF-07:34, RF-08:39, RF-25:33 | `spec/token-en-aviso-y-reintento` | nueva | issue pedido `decision-de-producto` (secreto ⇒ costo alto) | RF-09 SHA-256 vs reintento RF-25 |
| RF-14:60 | `spec/token-alta-en-log` | nueva; choca con `stack-app` §Doppler «nunca se imprime un secreto» | gana la skill; issue `decision-de-producto` | RF-14 vs RF-26 |
| INT-1:38, RF-26:27 | `spec/correo-boton-sin-texto` | nueva | issue `decision-de-producto` | tabla RF-30 sin texto de botón |
| RF-27:31, RF-29:55 | `spec/avisos-eventos-de-cobro` | nueva | issue `decision-de-producto` | RF-27 no lista los «de cobro» |
| RF-14:77, RF-16:86 | `spec/operators-dos-duenos` | nueva | issue `decision-de-producto` | RF-14 y RF-16 dueñas de `plataforma/operators` |
| RF-16:54, RF-17:44 | `spec/motivo-operador` | nueva | issue `decision-de-producto` | RN-04 sin mensaje ni alcance |
| resto de `decision_de_producto_pendiente` (RF-04:28,45 · RF-05:29 · RF-06:41,57 · RF-07:51 · RF-08:56,71 · RF-09:35,55 · RF-10:36,52 · RF-11:35,51,68 · RF-12:38,54,71 · RF-13:35,52 · RF-14:41 · RF-15:38,55 · RF-16:38,70 · RF-17:60,77 · RF-25:52 · RF-26:48 · RF-27:49,82 · RF-29:35,72 · RF-30:33,49,65) | una firma `spec/<slug de la captura>` cada una | nuevas | issue `decision-de-producto` (máx. 3/día: agrupar por bloque) | ver cada captura |
| RF-25:99, RF-10:103, RF-09:88 | `tests/store-insert-duplicado` (+ `tests/consumo-atomico-allsettled`) | nueva (Grep «MemoryStore»: 0) | bitácora; `aprendizaje-a-codigo` si se repite | MemoryStore pisa, File/Postgres lanzan |
| RF-15:71, RF-27:49 | `api/datos-sensibles-en-lecturas` | nueva | bitácora + issue `aprendizaje-a-codigo` (test de claves permitidas) | cuerpo de aviso con token; `publicUser` |
| RF-03:103, RF-13:85, RF-14:93, RF-15:104, RF-29:103 | locales menores | nuevas | bitácora (RF-29:103 código en español vs `reglas-proyecto`: gana la skill, reportar) | — |
| decision_tomada (RF-02:40, RF-06:107, RF-25:69, RF-29:87) | — | — | ninguno | — |

**Captura inválida (saltada):** `01-redactor-spec-RF-01.json` — ítem `redactor-spec-04` con `destino_sugerido: "factory"` fuera del enum. Sus lecciones ya están en director:19 y RF-03:38/60.
**`lecturas.no_encontrado` (candidatas a índice/batería):** pantalla de equipo de cada nicho (recepcion; RF-08 la halló en `team-tab.tsx` y `configuracion/page.tsx` ⇒ falta en INDICE); marca de rutas de operador en RUTAS (RF-15, RF-16, RF-17); canales y eventos de cobro (RF-25, RF-27, RF-29); el resto son huecos de la Spec ⇒ van con su issue de producto.
**Para el barrido:** no hay bitácora del proyecto nombrada en el `CLAUDE.md` raíz ni `registro.json`: crearlos. director:19/33 no traen síntoma/causa/prevención: el pedido del buzón los toma de RF-05:93 o espera.
