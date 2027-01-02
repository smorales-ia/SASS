# Contexto · tarea 151 (punteros, no copias)

## Filas del INDICE
- «Términos y privacidad públicos de un nicho» → `docs/brain/INDICE.md` (fila de `legal.ts`): `TEXTOS_LEGALES`, `version`/`fecha`/`preliminar`; subir la versión obliga a aceptar de nuevo; plazos comerciales sin ADR.
- «Baja de la empresa y exportar sus datos» → fila de `PRIVACIDAD.md §7`, `baja.ts`, `seccion-tus-datos.tsx`.
- «Privacidad (Ley 21.719)» → `capabase_core/docs/PRIVACIDAD.md`.

## ADR y RO que aplican
- ADR: ninguno sobre términos (el índice lo dice). ADR-010 (nada se aprueba ni envía sin una persona) aplica de fondo.
- RO: ninguna RO de `docs/brain/reglas/` trata textos legales. Aplica la skill `reglas-proyecto` §Mensajes (un texto legal solo promete lo que el código hace).

## Tramos de la Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md`)
- §1.12 Venta y planes por operación: línea 178, 10 líneas.
- RF-55 (Términos y privacidad públicos): línea 184, dentro de §1.12.
- RN-05 (montos CLP): línea 32, §1.1.

## Archivos y código de contraste
- `capausuario_nicho_juridico/lib/legal.ts` (existe)
- `capausuario_nicho_juridico/lib/legal.test.ts` (existe; pruebas de #115)
- `capausuario_nicho_juridico/legal.test.ts` (existe; pruebas de la tarea 89)
- `capabase_core/src/cobro/baja.ts` (existe; cancela la pasarela en la baja)
- `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` (existe; descarga y baja)

## CLAUDE.md de carpeta que se cargarán
- Ninguno en `capausuario_nicho_juridico/` ni `capabase_core/` (el proyecto no tiene CLAUDE.md por carpeta; lo propio vive en las skills).
