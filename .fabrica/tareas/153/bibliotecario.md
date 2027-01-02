# Bibliotecario · tarea #153 (borrador para el barrido, no decide)

Evidencia: `archivo:línea` del `id` en `aprendizajes/`.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| redactor-spec-01 | spec/rf14-proveedor-efectivo-o-variable | nueva | issue pedido `decision-de-producto` | 01-redactor-spec.json:24 |
| redactor-spec-02 | spec/rf26-aviso-caida-a-consola | nueva | issue pedido `decision-de-producto` | 01-redactor-spec.json:43 |
| redactor-spec-03 | tests/prueba-vieja-contradice-spec | alias de tests/prueba-previa-fragil-ante-cambio-aditivo (RO-99 ya cubre invertir) | cita de RO-99, sin fuga | 01-redactor-spec.json:62 |
| probador-rojo-01 | tests/rf14-enlace-en-log-rojo | nueva | bitácora (historia) | 02-probador-rojo.json:18 |
| revisor-codigo-01 | spec/documentos-con-comportamiento-viejo | nueva (RO-99 solo pide buscar pruebas; cercana: ui/texto-vecino-desactualizado) | buzón de salida (factory, completa) | 05-revisor-codigo-vuelta1.json:20 |
| revisor-seguridad-01 | secretos/enlace-un-solo-uso-en-log | alias de secretos/enlace-de-alta-en-log-consola | cita RF-14/RF-26; anotar que #153 atiende ese choque | 05-revisor-seguridad-vuelta1.json:34 |
| revisor-seguridad-02 | secretos/node-env-lista-negra | nueva | buzón de salida (plataforma:nextjs, completa) | 05-revisor-seguridad-vuelta1.json:52 |
| aprobador-01 | factory/gate-sha-vigente | alias de factory/aprobar-con-sha-del-gate | cita | 06-aprobador-vuelta1.json:25 |
| aprobador-02 | tests/stubenv-limpieza | nueva (cercana: secretos/falso-positivo-stubenv-en-test, otro tema) | buzón de salida (plataforma:vitest, completa) | 06-aprobador-vuelta1.json:43 |
| revisor-riesgo-01 | factory/riesgo-plataforma-nucleo | nueva (cercana: factory/riesgo-avisos-sin-regla, ya en código) | cita | 07-revisor-riesgo.json:24 |
| revisor-riesgo-02 | entorno/node-env-produccion-no-verificable | nueva (misma raíz que seguridad-02) | bitácora; dato a medir en docs/brain/despliegue.md; check como issue pedido si se repite | 07-revisor-riesgo.json:43 |
| auditor-ciego-01 | spec/criterio-log-medible | nueva | cita | 08-auditor-ciego.json:22 |
| auditor-ciego-02 | spec/comentario-sdk-desalineado | nueva (cercana: metodo/comentario-desactualizado) | bitácora | 08-auditor-ciego.json:39 |
| auditor-ciego-03 | factory/ce3-aviso-pegado | nueva | cita | 08-auditor-ciego.json:56 |
| director-01 | relevo/limite-uso-reset-futuro | nueva (`relevo` no es un dominio del esquema) | captura; sin síntoma ni causa, no va al buzón | 09-director.json (id director-01) |

## Capturas inválidas (se saltan según el modo tarea)
- `03-constructor-vuelta1.json:25` y `:40`: los id `constructor-vuelta1-01/02` no cumplen `^[a-z-]+-[0-9]{2}$`. Son dos
  `regla_aplicada` (metodo/aviso-log-solo-lo-que-hace, RF-14; tests/aviso-unico-en-log, FA-125); el barrido decide si las cuenta.
- `04-probador-gate-vuelta1.json`: falta `lecturas.no_encontrado`; no trae ítems.

## `lecturas.no_encontrado` (índice y batería ciega)
- `00-recepcion.json:28`: ¿qué archivo del núcleo decide el enlace de alta de operador y su envío?
  Hallado en `capabase_core/src/plataforma/operadores.ts`.
- `05-revisor-seguridad-vuelta1.json:26`: ¿qué fija `NODE_ENV=production` en el servicio de Railway?
