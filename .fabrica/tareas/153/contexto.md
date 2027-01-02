# Contexto · tarea 153 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Núcleo por carpeta (plataforma, operadores, cobros): fila «Núcleo por carpeta» → `capabase_core/src/`.
- Variables de entorno nuevas del núcleo y secreto nuevo: fila «Variables de entorno nuevas del núcleo» → `capa_estructura_sass/01-diseno-construccion.md` §15 (no cambia, solo contexto del secreto).
- Reglas de la capa de servidor (RO-106 a RO-130): fila «Reglas de la capa de servidor» → `docs/brain/reglas/capa-servidor.md`.
- Reglas de pruebas (RO-119 y RO-120): fila «Reglas de pruebas» → `docs/brain/reglas/tests.md`.
- Valores de prueba del núcleo (`secreta123`, `@prueba.test`) → `capabase_core/test/`.
- SDK del navegador (`client.ts`, `client-types.ts`) → fila «SDK del navegador» → `capabase_core/src/client.ts`.

## ADR y RO que aplican
- ADR-034 · Capa estructural propia (consola del operador en `/plataforma`, TOTP obligatorio, avisos por Brevo o webhook) → `docs/brain/decisiones/ADR-034-capa-estructural-propia.md`.
- RO-119 · Una prueba que lee el código fuente no se pasa subiendo un número → `docs/brain/reglas/tests.md`. Aplica si un test de la construcción busca texto en `operadores.ts` (ignorar comentarios).
- RO-120 · Una prueba que corre las diarias mueve el reloj → `docs/brain/reglas/tests.md`. Solo si la prueba llama a `POST plataforma/tareas`; no es el caso de RF-14.
- RO-118 · Sesión y rol en cada ruta del handler → `docs/brain/reglas/capa-servidor.md`. No aplica: no hay ruta nueva. Si una prueba nueva muta con cookie, manda `Origin`.
- Sin ADR propio para RF-14 ni para el log de correo (`docs/brain/decisiones/README.md`, sin fila de operadores).

## Tramos de la Spec (docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md)
- RF-14 · línea 70, 1 línea (§1.5). Fila del mapa: `docs/brain/spec-mapa.md`, RF-14.
- RF-26 · Adaptador de correo · línea 79 (§1.7 · mapa línea 92).
- RF-30 · Textos de los avisos · línea 83 (§1.7 · mapa línea 96).
- RN-09 · Sin proveedor de correo, los avisos quedan en la consola · línea 36 (§1.1 · mapa línea 149).

## Código probable (Glob/Grep confirmados)
- `capabase_core/src/plataforma/operadores.ts`: `arrancar` (líneas 136-153), `enviarAlta` (160-173), `invitar` (295-307).
- `capabase_core/src/avisos/correo.ts`: `correoFromEnv` (66-78), `correoConsola` (83).
- `capabase_core/src/client-types.ts`: comentario línea 38.
- `capabase_core/test/operadores.test.ts` (C4, C6 línea 261, C30 línea 750) y `capabase_core/test/operadores-correo-real.test.ts`.

## CLAUDE.md de carpeta que se cargarán
- Ninguno. No hay `CLAUDE.md` en `capabase_core/` ni en los nichos (`docs/brain/INDICE.md`, fila «Reglas de una carpeta»).
