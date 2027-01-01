# Bibliotecario · tarea #92 (borrador para el barrido, no es decisión)

Copia (`proyecto.es_fabrica: false`): lo de alcance `factory` va al buzón de salida (FB-08), sin propuesta local.

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 | spec/rf-multiples | nueva (lo dice `.claude/skills/fabrica/SKILL.md:38`, «una RF por tarea») | buzón (factory) o solo historia | 00-recepcion.json · issue.md:14 |
| redactor-spec-01 + director-01 | factory/respec-antes-de-mezcla (una firma para las dos) | nueva; choca con `.claude/skills/fabrica/SKILL.md:333-337` (RESPEC relanza redactor antes de la mezcla) | buzón (factory, severidad alta) | 01-redactor-spec.json · issue.md:51; 09-director.json |
| redactor-spec-02 | spec/mora-pasarela-vencida | nueva | issue pedido `decision-de-producto` (o sumar a spec/respuestas-sin-volver-a-la-spec) | Spec v0_3_0:82 · issue.md:30 |
| redactor-spec-03 | spec/aviso-operador-sin-texto | alias de spec/respuestas-sin-volver-a-la-spec (alias `spec/aviso-sin-fila-en-rf30`) | suma ocurrencia | avisos/textos.ts:99 |
| redactor-spec-04 | spec/suscripcion-viva-sin-definicion | nueva | issue pedido `decision-de-producto` | suscripciones.ts:229 · cambios.ts:69 |
| redactor-spec-05 | spec/baja-sin-requisito | alias de spec/respuestas-sin-volver-a-la-spec (alias `spec/requisito-sin-rf`) | suma ocurrencia | issue.md:55 |
| redactor-spec-06 | tests/conteo-fijo-avisos | alias de tests/prueba-previa-fragil-ante-cambio-aditivo (RO-99; alias `tests/conteo-eventos-aviso`) | cita RO-99 (aplicada) | avisos-preferencias.test.ts:233 · cobro-manual.test.ts:307 |
| redactor-spec-07 | factory/redactor-sin-bash | alias de factory/redactor-sin-bash-ni-edit (`enviada`) | suma ocurrencia | 01-redactor-spec.json |
| probador-rojo-01 + aprobador-01 + auditor-01 | spec/estado-http-sin-medir (una firma para las tres) | posible alias de factory/spec-integracion-sin-medir-forma-de-respuesta (`enviada`) | suma ocurrencia; si no es alias, buzón | consola-acciones.test.ts:340 · 01-spec.md:120 · cobro-suscripcion-viva.test.ts:280 |
| constructor-01 | metodo/premisa-medida-antes | alias de metodo/premisa-medida-antes-de-construir | cita | 03-constructor-vuelta1.json |
| constructor-02 | api/regla-unica-suscripcion-viva | alias de reutilizacion/fila-aviso-duplicada (alias `cobro/regla-unica-cancelada-en-pasarela`) | cita | suscripciones.ts:54 · baja.ts:26 |
| constructor-03 | api/marca-pasarela-de-suscripcion | nueva (ver marcas en skill plataforma-datos) | bitácora #92 | suscripciones.ts:245, :191 |
| constructor-04 | entorno/dependencias-faltantes-nube | alias de nube/instalar-antes-de-vitest (FA-138) | cita | 03-constructor-vuelta1.json |
| revisor-codigo-01 | api/dos-suscripciones-vivas-tras-pago-manual | nueva (hallazgo P2, fuera de alcance) | bitácora #92 + issue pedido `aprendizaje-a-codigo` (contratar.ts) | contratar.ts:106 |
| revisor-seguridad-01 | secretos/tests-con-valores-falsos | alias de secretos/falso-positivo-stubenv-en-test | cita | cobro-suscripcion-viva.test.ts:666 |
| revisor-seguridad-02 | tests/mutacion-con-cookie-sin-origin | alias de tests/integracion-sin-origin-csrf (bitácora #67); 2.ª tarea | regla RO (o ampliar RO-118, que ya tiene alias `tests/csrf-origin-no-ejercitado`) + issue a código | cobro-baja-viva.test.ts:231 · handler.ts:120 |
| revisor-seguridad-03 | api/irreversible-cancela-antes-de-borrar | alias de api/irreversible-externo-sin-traza | cita | capabase.ts:3984 · cobro-baja-viva.test.ts:359 |
| revisor-ux-01 | ui/termino-doble-pasarela | nueva («procesador de pagos» también en docs/brain/puesta-en-marcha.md:89) | bitácora #92 | detalle-empresa.tsx:69 |
| revisor-riesgo-01 | factory/riesgo-reglas-proyecto-cobro | alias de factory/riesgo-avisos-sin-regla (escalón código) | cita | 07-revisor-riesgo.json |
| revisor-riesgo-02 | factory/riesgo-tipo-persistido-suscripcion | nueva | issue pedido `aprendizaje-a-codigo` (riesgo.reglas_proyecto de types.ts) | types.ts:1470 |
| revisor-riesgo-03 | factory/riesgo-plazo-supuesto-pasarela | nueva | bitácora #92 (no se puede comprobar con fetch simulado) | morosidad.ts:55 |
| auditor-02 | spec/marca-con-ciclo-de-vida | alias de spec/marca-sin-transicion-que-la-limpie | cita (skill plataforma-datos) | suscripciones.ts:236, :257 |
| auditor-03 | comandos/pnpm-filter-nombre-paquete | nueva (docs/brain/reglas/comandos.md:10 no dice el nombre del paquete) | bitácora #92; con 2.ª tarea, línea en comandos.md | 08-auditor-ciego.json |

Capturas inválidas: ninguna. 04-probador-gate y 05-revisor-ui sin ítems.
Varios `linea` vienen sin valor (`undefined`) en 01, 02, 03, 05-seguridad, 06, 07, 08 y 09: evidencia sin línea.

`lecturas.no_encontrado`:
- 00-recepcion: ruta HTTP de `account/subscribe` y su 409 (INDICE.md, capa-servidor.md) ⇒ fila en el índice + pregunta para la batería.
- 00-recepcion: qué ADR o RO fija «una sola suscripción viva» ⇒ no existe; ligado a redactor-spec-04.
- 01-redactor-spec: `cancelarCobroEnBaja` en cobro/baja.ts ⇒ no estaba por la rama sin mezclar (redactor-spec-01).
- 01-redactor-spec: texto del aviso a operadores por mora de pasarela ⇒ no existe en la Spec (redactor-spec-03).
