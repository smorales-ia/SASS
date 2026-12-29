# Bibliotecario · tarea #82 · borrador para el barrido (no decide nada)

Etapa `pr`, 1 vuelta, riesgo alto. Copia de la fábrica (`es_fabrica: false`). Reemplaza al borrador de cuando estaba
bloqueada. «Alias» = propuesta de sumar a una firma del libro mayor. Capturas citadas sin la carpeta `aprendizajes/`.

| Ítem | Firma propuesta | ¿Existe? (o alias de) | Destino propuesto (escalera) | Evidencia (captura:línea) |
|---|---|---|---|---|
| seguridad-01, aprobador-01, codigo-01, auditor-03 · `Org.embudo` sale en la sesión (`sinPerfil` quita solo el perfil) | `api/org-campo-nuevo-sale-al-cliente` (juntar `api/campo-interno-en-sesion`, `api/sesion-expone-campos-internos-org`, `spec/campo-nuevo-en-entidad-de-sesion`) | No | 1 entrada de bitácora + issue pedido `aprendizaje-a-codigo` (prueba: la sesión no trae `embudo`); RO solo si se repite (media, 1 tarea) | 05-revisor-seguridad:31 · 06-aprobador:28 · 05-revisor-codigo:25 · 08-auditor:64 |
| ux-01, auditor-02 · la política de privacidad no nombra el `token` que se envía | `spec/texto-legal-campos-enviados` (juntar `spec/texto-legal-enumeracion-vs-cuerpo`) | Alias de `texto-legal/promesa-que-el-nucleo-no-cumple` (`reglas-proyecto` §Mensajes) | Sumar ocurrencia; si el texto debe nombrar el token es decisión de producto (Duda o issue `decision-de-producto`) | 05-revisor-ux:18 · 08-auditor:44 |
| auditor-01 · el candado bloquea `pnpm --filter <carpeta>` | `factory/candado-filter-carpeta-auditor` | Alias de `factory/candado-grep-carpeta-usar-herramienta-grep` (`enviada`) | Sumar ocurrencia; ya viajó al buzón | 08-auditor:23 |
| seguridad-03 · el candado lee una regex de grep como ruta | `factory/candado-regex-como-ruta` | Alias de `factory/candado-regex-con-angulos` (`enviada`; otro carácter, misma causa) | Sumar ocurrencia; confirmar el alias | 05-revisor-seguridad:76 |
| riesgo-01 · `capabase_core/src/embudo/**` sin regla de riesgo | `factory/carpeta-nucleo-sin-regla-riesgo` | Alias de `factory/riesgo-avisos-sin-regla` | Sumar ocurrencia; si no tiene pedido abierto, issue para `riesgo.reglas_proyecto` (config del proyecto) | 07-riesgo:22 |
| aprobador-02 · secreto nuevo sin su nombre en la config | `secretos/nombre-en-config-del-proyecto` | Alias de `secretos/variable-nueva-con-nombre-documentado` (`enviada`) | Sumar ocurrencia (la regla existe en `stack-app` §Doppler y no se aplicó: ver si es fuga) | 06-aprobador:50 |
| riesgo-02 · variables nuevas que el gate no verifica | `secretos/variable-nueva-sin-verificar` | Alias probable de `secretos/env-nueva-sin-regla` (`enviada`) | Sumar ocurrencia | 07-riesgo:42 |
| probador-rojo-01 · el arranque toma el candado de las diarias | `tests/diarias-candado-del-arranque` | Alias de `tests/diaria-candado-tomado-por-el-arranque` (ya tiene `tests/diarias-del-arranque`) | Sumar ocurrencia; fuga a revisar (ya está en la bitácora) | 02-probador-rojo:22 |
| seguridad-02 · aviso saliente: log sin cuerpo ni secretos | `secretos/log-sin-cuerpo-webhook-saliente` | Alias de `secretos/error-proveedor-en-log` | Cita (`regla_aplicada`) | 05-revisor-seguridad:56 |
| codigo-02 · la marca «ya avisado» se decide dentro del `update` | `api/marca-fuera-del-update` | No (vecina: `api/proceso-unico-vs-replicas`, `enviada`) | captura (baja, inferida) | 05-revisor-codigo:39 |
| recepcion-01 · el pedido cita §1.10 como pantallas | `spec/seccion-nombrada-no-coincide` | No (distinta de `spec/cita-linea-issue-envejece`) | captura | 00-recepcion:31 |

## Capturas inválidas (se saltan; no cumplen `.fabrica/aprendizajes.schema.json`)
- `01-redactor-spec.json`: `items[4].resumen` de 203 (máx. 200). Sin enrutar: `spec/requisito-sin-rf` (falta el RF del
  aviso en la Spec), `spec/texto-legal-sin-subir-version`, `spec/cita-del-pedido-no-coincide` (misma causa que
  recepcion-01), `factory/hermano-sin-spec-legible` y `factory/fa137-mencion-suelta-git-diff` (vecina de `spec/fa137-mencion-en-prosa`).
- `03-constructor-vuelta1.json`: `items[1].resumen` de 236. Sin enrutar: constructor-01 a 04 (entre ellas, lección
  `tests/temporizadores-simulados-reintentos`: el reintento usa el `setTimeout` global).
- `09-director.json` (con cambios sin commit al leerla): `items[2].resumen` de 257 y `reglas_relacionadas` = `DF-108`, fuera
  del patrón. Sin enrutar: etiqueta de disparo repuesta, privacidad en envío externo y PR borrador ya existente (422).

## `lecturas.no_encontrado` (todos: corregir índice o tema + pregunta para la batería ciega)
- Qué campos de `Org` llegan al navegador (05-revisor-seguridad:24): la de más peso. Qué secretos del producto van en
  `factory.config.json` (05-revisor-codigo:18). Cómo correr la tarea `cobros` en una prueba (02-probador-rojo:17).
- Diseño del embudo en otro repo (00-recepcion:23). Spec de #89 sin git (01:28) y quién sube una fila a la Spec (01:33),
  aunque su captura sea inválida. CE1 no admite un archivo avisado fuera de §4 (06-aprobador:20; alcance fábrica).
