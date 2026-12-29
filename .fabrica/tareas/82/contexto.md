# Contexto · tarea 82 (solo punteros)

## Filas del INDICE
- Capa estructural de todo SaaS (diseño, requisitos, prompts v0, APIs de pago): `capa_estructura_sass/` (ADR-034)
- Núcleo: API, pack, variables: `capabase_core/README.md`
- Núcleo por carpeta: estados de la cuenta (`src/plataforma/suscripciones.ts`), cobro (`src/cobro/`), rutas (`src/api/rutas.ts`)
- Variables de entorno nuevas del núcleo y dónde se anota un secreto: `capa_estructura_sass/01-diseno-construccion.md` §15 · su valor solo en Doppler (skill `stack-app`)
- Reglas de la capa de servidor: `docs/brain/reglas/capa-servidor.md`
- Privacidad (Ley 21.719): `capabase_core/docs/PRIVACIDAD.md`

## Reglas (RO) que aplican
- RO-110 · Todo cuerpo que llega de internet se acota antes de leerlo (`docs/brain/reglas/capa-servidor.md`)
- RO-118 · Sesión y rol en cada ruta del handler (`docs/brain/reglas/capa-servidor.md`)

## Skills de proyecto
- `reglas-proyecto`: núcleo para lo que sirve a más de un nicho; mensajes canónicos; riesgo alto en `capabase_core/src/api/**`, `src/engine/**`, `src/auth/**`
- `stack-app`: secretos nuevos en la ficha de la herramienta, su valor solo en Doppler
- `plataforma-datos`: estados de la cuenta; solo `suscripciones.ts` los cambia

## Tramos de la Spec (por el mapa)
- §1.9 Interfaces comunes · línea 125 · 14 líneas (RF-36 en 131, RF-37 en 132)
- §1.10 Proveedores de pago preparados · línea 139 · 12 líneas (no es pantallas)
- RN-09 · fila del mapa en línea 149 (ver `00-recepcion.md` · Dudas)

## CLAUDE.md de carpeta que se cargarán
- Ninguno: no hay `CLAUDE.md` en el núcleo ni en los nichos (`docs/brain/INDICE.md`).
