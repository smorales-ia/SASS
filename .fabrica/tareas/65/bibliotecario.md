# Bibliotecario · tarea #65 (borrador para el barrido, no decide)
292 ítems (87 `regla_aplicada`: solo citas). Registro: 2 firmas ya existen, 1 es alias, el resto nuevas por nombre. Aquí van agrupadas las de peso; lo no listado → bitácora (proyecto) o buzón (factory/plataforma; copia: `es_fabrica:false`).
Capturas en `aprendizajes/`: apr=06-aprobador · rv-X=05-revisor-X · spec-X=01-redactor-spec-X · con=03-constructor · rojo=02-probador-rojo · gate=04-probador-gate · dir=09-director · aud=08-auditor-ciego · rie=07-revisor-riesgo · bNvK=bloqueN-vueltaK.

| ítem → firma | ¿existe? (o alias) | destino propuesto (escalera) | evidencia (captura:línea) |
|---|---|---|---|
| Toque < 44 px: `ui/objetivo-tactil-44`, `ui/toque-menor-44*`, `ui/dialogo-y-toque-movil`, `ui/enlace-sin-alto-de-toque`, `ui/casilla-toque-bajo-44` | alias de `ui/select-toque-menor-44`; FA-139 cubre 375 px | costo alto, vueltas en varios bloques: línea en `stack-app` §Móvil + issue a código (check) | apr-b6v1:83 · apr-b1v2:27 |
| `ui/toque-44-sin-skill-de-proyecto` | nueva | misma propuesta: 44 px no está en ninguna skill | apr-b1v2:47 |
| Alto por variante que no se anula: `ui/clase-con-variante-no-se-anula-sin-variante`, `ui/select-alto-por-variante`, `ui/tabs-wrap-altura-fija`, `tailwind/*` | nuevas; fundir entre sí | buzón `plataforma:tailwind`/`shadcn` | apr-b1v1:26 |
| Copiar en vez de exportar: `ui/texto-y-ayudante-duplicados`, `ui/logica-del-nucleo-duplicada`, `api/logica-con-dos-fuentes`, `core/ayudante-no-apto-navegador` | cercana a `reutilizacion/*`; `reglas-proyecto` ya lo dice (fuga) | RO + issue a código (grep de literales repetidos) | rv-codigo-b7v1:48 · apr-b5v1:46 |
| `spec/grep-de-literal-fuerza-copia` | nueva | buzón (factory) | apr-b7v1:66 |
| Guardar fuera de la cola: `ui/guardado-fuera-de-(la-)cola`, `ui/mutacion-fuera-de-la-cola` | nuevas; una sola firma | RO (provocó vuelta) + prueba | apr-b4v1:25 |
| `lectura/alias-prefijo-de-otro-campo`, `spec/rotulo-corto-calza-con-otro-campo`, `api/heuristica-sin-umbral`, `spec/lectura-de-baja-confianza` | nuevas | RO del lector local (2 vueltas) | apr-b7v1:22 · apr-b4v1:48 |
| Marca de suscripción: `spec/marca-sin-transicion-que-la-limpie`, `spec/marca-limpia-en-cada-rama-del-evento`, `spec/marca-limpiada-fuera-de-spec` | `plataforma-datos` ya lo dice (bitácora #63): fuga | RO (cobro, producción) + prueba por cada camino | apr-b8v1:22 |
| Cobro: `codigo/pago-intento-hereda-cancelacion`, `api/anulacion-pasarela-irreversible`, `api/anulacion-externa-sin-rastro` | cercana a `api/irreversible-externo-sin-traza` | RO, `critica` (irreversible) | rie:86 · rv-seguridad-b8v1:30 |
| `.gitleaksignore` del director: `factory/excepcion-secretos-fuera-de-alcance`, `tanda/archivo-del-director-*`, `secretos/gitleaksignore-sin-riesgo` | nuevas; fundir | costo alto (3 vueltas, CE1, secretos): buzón (factory) | dir:31 · rv-codigo-b1v1:33 |
| Arreglo de vuelta sin prueba: `factory/*-sin-prueba*`, `tests/correccion-de-vuelta-sin-prueba`, `aprobador/arreglo-nucleo-sin-probador` | alias de `tests/arreglo-vuelta-sin-test` | buzón, sumar ocurrencias | apr-b3v2:21 |
| Desvío y error en pantalla: `factory/desvio-sin-prueba`, `tests/desvio-sin-prueba` / `ui/error-tecnico-docxtemplater`, `ui/texto-tecnico-en-pantalla` | la segunda: alias de `ui/mensaje-tecnico-al-usuario` | buzón / RO si no estaba ya | apr-b5v1:70 · rv-seguridad-b1v1:82 |
| `entorno/node-modules-(desfasado, desactualizado, parcial)`, `entorno/dependencia-sin-instalar` | alias de `entorno/node-modules-paquete-nuevo`; FA-138 | buzón (FA-138 no cubre carpeta desfasada) | gate-vuelta1:30 · aud:74 |
| Lint en test nuevo: `tests/lint-*` | cercana a `tests/lint-no-explicit-any` | buzón (lint antes del rojo) | apr-b2v1:21 |
| `api/nucleo-carpeta-nueva-sin-regla-riesgo`, `api/generador-plantilla-fija-sin-riesgo` | nuevas | issue a código: `riesgo.reglas_proyecto` en la config | rie:24 |
| `api/get-que-escribe-almacenamiento` (3 vueltas de rv-seguridad) | nueva | bitácora; issue a código si sigue | rv-seguridad-b6v1:33 |
| Pantalla: `ui/dialogo-sin-alto-maximo`, `ui/texto-largo-sin-corte`, `ui/pagina-vacia-tras-quitar`, orden que salta al editar, `truncate` | nuevas; fundir por tema | una RO «pantalla en teléfono y listas» | apr-b3v1:22 · apr-b6v1:21 |
| `showIf` en cadena: `api/showif-sin-cadena`, `api/cotejo-sin-showif`, `api/cotejo-usa-campos-inactivos` | nuevas; una firma | bitácora + decisión pendiente | apr-b2v2:21 |
| Decisiones de producto `spec/rf-*` sin literal o sin fórmula (RF-23, 58–66) | nuevas | issue `decision-de-producto`, antes descartar lo ya contestado en las respuestas | spec-RF-23:37 · spec-RF-65:36 |
| `spec/mapa-estado-falso`, `spec/mapa-retirada-falso-positivo` | una sola firma | buzón (factory) | recep:36 |
| `nube/instalar-antes-de-vitest` · `metodo/diff-por-bloque-en-tanda` | existen | solo sumar cita u ocurrencia | con-b9v1:38 · rv-seguridad-b6v1:76 |

**Capturas inválidas:** `04-probador-gate-bloque5-vuelta1.json` (falta `issue`): se salta (no trae ítems).
**`lecturas.no_encontrado` (20; índice/tema + pregunta de batería):** 44 px de toque (3) · diff que acota un bloque o si se revisa `.gitleaksignore` (2) · GET que escribe (1) · `node_modules` desfasado (1) · CLAUDE.md de carpeta y mapa con RF «retirada» (2) · etiquetas derivadas (3) · literales, fórmula o dato sin definir de RF-23/62/63/65/66 (5) · docxtemplater (2) · cambio de una línea fuera de §4 (1).
