# Borrador para el barrido · tarea #84 (no es una decisión)
Copia de la fábrica (`es_fabrica: false`): lo de alcance `factory` o `plataforma:*` va al buzón, sin propuesta. Capturas en `aprendizajes/`.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| revisor-seguridad-03, redactor-spec-01 | brevo/nombre-adjunto-codificado | nueva; alias spec/nombre-adjunto-codificado | bitácora + buzón (plataforma:brevo); el dato es de confianza inferida (una muestra) | 05-revisor-seguridad-vuelta1:76-96 · 01-redactor-spec:31-49 |
| revisor-riesgo-01, aprobador-01, revisor-seguridad-01 | spec/nivel-riesgo-plantilla-nicho | sí (#65, bitácora); alias spec/nivel-riesgo-esperado, spec/nivel-riesgo-reglas-proyecto, spec/nivel-esperado-vs-config | 2.a tarea: bitácora + buzón (check en estado.mjs o alcance.mjs). Choque de alcance: el libro dice `proyecto`, riesgo y aprobador dicen `factory` (cambiarlo va por carril reglas); seguridad propone ampliar `reglas-proyecto` | 07-revisor-riesgo:24-43 · 06-aprobador-vuelta1:25-42 · 05-revisor-seguridad-vuelta1:33-53 |
| revisor-seguridad-02 | api/decodificar-antes-de-sanear | nueva (cercana: api/nombre-de-archivo-saneado) | registro: cita de RO-110 | 05-revisor-seguridad-vuelta1:56-74 |
| redactor-spec-02, constructor-01 | comun/sin-terminos-del-rubro-en-comentarios | sí; alias spec/terminos-rubro-en-nucleo, tests/terminos-rubro-en-lo-comun | registro: ocurrencia; lo verifica C21. constructor-01 cita RO-99, encaje débil (RO-99 trata de no romper pruebas viejas) | 01-redactor-spec:52-64 · 03-constructor-vuelta1:25-39 |
| redactor-spec-03 | spec/rf69-nombre-adjunto | nueva | registro, sin issue: se trató como corrección de transporte | 01-redactor-spec:67-79 |
| probador-rojo-01 | tests/rojo-por-asercion | sí (bitácora) | registro: cita | 02-probador-rojo:20-34 |
| constructor-02 | metodo/reutilizar-antes-de-crear | sí | registro: cita (FA-125) | 03-constructor-vuelta1:42-54 |
| auditor-ciego-01 | tests/reproducir-regla-fuera-del-test | nueva | captura (factory; sin síntoma ni causa, no se envía) | 08-auditor-ciego:20-33 |
| auditor-ciego-02 | tests/diff-sin-lineas-borradas | nueva | captura (igual que la anterior) | 08-auditor-ciego:36-48 |
| auditor-ciego-03 | spec/nombres-codigo-espanol-capa-estructural | cercana (#18): propongo alias spec/convencion-idioma-modulo-existente | bitácora. Si el barrido las da por la misma, son 2 tareas: la skill dice «código en inglés» y `brevo.ts` usa español | 08-auditor-ciego:51-63 |
| recepcion-01 | brain/brain (firma sin tema) | no procede | ninguno: `docs/brain/INDICE.md:22` ya nombra `src/entrada/`; no corregir el índice | 00-recepcion:30-42 |

## Capturas inválidas (se saltan)
- `09-director.json`: `resumen` > 200 en director-01 (291) y director-02 (204); `destino_sugerido` fuera de lista en ambos (`agente:…`); `DF-063` no cumple el patrón de `reglas_relacionadas`.
  Si se corrige: director-01 → entorno/node-modules-desfasado (ya `enviada`, solo suma ocurrencia); director-02 → spec/nivel-riesgo-plantilla-nicho.

## `lecturas.no_encontrado`
- recepcion: fila del índice para el correo de entrada. Sí existe (`INDICE.md:22`; BC-26 de la batería ya lo pregunta).
- redactor-spec: cómo codifica el proveedor `Attachments[].Name`. Solo estaba en el issue; cubierto por la fila de Brevo.
- revisor-seguridad: qué neutraliza `safeFileName` y dónde se rechaza `..`. Se halló en `util/misc.ts:39-46`, `storage/storage.ts:28-53` y `readers/index.ts:59-65`; candidata a tema del brain y a pregunta de la batería.
