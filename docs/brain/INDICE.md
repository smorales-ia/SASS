# Índice del brain de Fabrica SaaS documental

Cerebro propio del proyecto. El de la fábrica está aparte en `.fabrica/brain/` y se actualiza solo (ADR-025).

| Tema | Dónde |
|---|---|
| Puesta en marcha: los pasos del responsable con su botón exacto | [puesta-en-marcha.md](puesta-en-marcha.md) |
| Trabajo con el responsable (idioma, qué pedirle, mergear) y gajes del entorno (Actions, guardia, Windows, v0, n8n) | [trabajo-con-el-responsable.md](trabajo-con-el-responsable.md) |
| Arquitectura y por qué de cada pieza | [ARQUITECTURA.md](../../ARQUITECTURA.md) |
| Decisiones del proyecto (ADR) | [decisiones/README.md](decisiones/README.md) |
| Reglas de comandos (RO) | [reglas/comandos.md](reglas/comandos.md) |
| Reglas de la capa de servidor: sesión y rol por ruta, tope de cuerpo, contrato de los almacenes (RO) | [reglas/capa-servidor.md](reglas/capa-servidor.md) |
| Reglas de pruebas: un agregado no rompe pruebas viejas; una prueba que corre las diarias mueve el reloj al día siguiente (RO) | [reglas/tests.md](reglas/tests.md) |
| Reglas de interfaz de este proyecto (Regla D de feedback al guardar, mensajes, stack y versiones prohibidas, móvil: todas las pantallas a 375 px en `stack-app` §Móvil): viven en las skills de proyecto y se leen como cualquier tema | [reglas-proyecto](../../.claude/skills/reglas-proyecto/SKILL.md) · [stack-app](../../.claude/skills/stack-app/SKILL.md) |
| Reglas de una carpeta: no hay `CLAUDE.md` en el núcleo ni en los nichos; lo propio de cada carpeta vive en las 4 skills de proyecto | [reglas-proyecto](../../.claude/skills/reglas-proyecto/SKILL.md) · [plataforma-datos](../../.claude/skills/plataforma-datos/SKILL.md) |
| Etiquetas derivadas de una plantilla (de qué campos sale cada una, p. ej. la cédula en palabras): `OutputTemplate.derivedTags` (`capabase_core/src/types.ts:195`) y la tabla `ESCRITURA_DERIVED_TAGS` del jurídico | [lib/pack.ts](../../capausuario_nicho_juridico/lib/pack.ts) |
| Reglas de la fábrica (FA: comandos, grep, guardia, carriles; no se editan aquí) | [.fabrica/brain/reglas.md](../../.fabrica/brain/reglas.md) |
| Bitácora de aprendizajes (historia, no fuente de datos actuales) | [aprendizajes.md](../aprendizajes.md) |
| Especificación (capítulos por interfaz) | [Especificación](../_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md) · mapa: [spec-mapa.md](spec-mapa.md) |
| Núcleo: API, pack, variables | [capabase_core/README.md](../../capabase_core/README.md) |
| Núcleo por carpeta: estados de la cuenta (los cambia `src/plataforma/suscripciones.ts`; `cuenta.ts` solo los lee), planes, cobros de la consola (`src/plataforma/cobros.ts`), proveedores de cobro (`src/cobro/`), almacenes (`src/store/`), rutas (`src/api/rutas.ts`) | [capabase_core/src/](../../capabase_core/src/index.ts) |
| Núcleo tras generar (tanda #66): etapas y visto bueno (`src/engine/stages.ts`, `respuesta.ts`), correo de entrada (`src/entrada/`), seguimiento público por token (`src/seguimiento/`), plazos (`src/plazos/`), informe mensual y exportar (`src/reportes/`), retención (`src/engine/retencion.ts`) | [capabase_core/src/](../../capabase_core/src/index.ts) |
| Tareas programadas (vencimientos, resumen mensual, limpieza, respaldo): las corre el motor del núcleo, no una plataforma de automatización | [src/tareas/tareas.ts](../../capabase_core/src/tareas/tareas.ts) |
| Núcleo tras la tanda #67: carpeta del cliente (`src/carpeta/`: OneDrive, Google Drive e interna), cola persistente con reintentos (`src/cola/cola.ts`), trabajo de la noche (`src/noche/noche.ts`), carpeta vigilada (`src/tareas/carpeta-vigilada.ts`), envío por correo (`src/engine/envio.ts`) y equivalencias (`src/engine/equivalencias.ts`) | [capabase_core/src/](../../capabase_core/src/index.ts) |
| Colecciones por empresa: se abren solo con `paraEmpresa(...)` (`src/datos/para-empresa.ts`); cada colección nueva se suma a `POR_EMPRESA` de `capabase_core/test/aislamiento.test.ts` (hoy se escribe a mano); el único que abre todas es `src/datos/todas-las-colecciones.ts` (respaldo) | [para-empresa.ts](../../capabase_core/src/datos/para-empresa.ts) · [aislamiento.test.ts](../../capabase_core/test/aislamiento.test.ts) |
| SDK del navegador: el texto canónico sin red es `SIN_CONEXION` (exportado); solo reexporta módulos puros; nada que importe, ni de forma transitiva, `src/util/misc.ts` (usa `node:crypto`); lo puro va en `src/engine/values.ts` o `src/types.ts` | [client.ts](../../capabase_core/src/client.ts) |
| Nombres y rutas de archivo: `safeFileName` (`src/util/misc.ts`) cambia separadores y caracteres de control; `joinRel` (`src/storage/storage.ts`) rechaza `..` con 400 y el almacén comprueba que la ruta quede en su raíz; el correo de entrada decodifica el nombre del adjunto antes de sanearlo (`src/entrada/brevo.ts`) | [misc.ts](../../capabase_core/src/util/misc.ts) · [storage.ts](../../capabase_core/src/storage/storage.ts) |
| Qué llega al navegador en la sesión: la empresa entera salvo `perfilFacturacion` (`sinPerfil` de `src/cuentas/facturacion.ts`), así que un campo nuevo de `Org` sale por omisión; aviso al sitio de ventas (`src/embudo/conversion.ts`; el diseño del lado del embudo vive en el repo `smorales-ia/sitio_embudo_venta`) | [facturacion.ts](../../capabase_core/src/cuentas/facturacion.ts) · [conversion.ts](../../capabase_core/src/embudo/conversion.ts) |
| Variables de entorno nuevas del núcleo y dónde se anota un secreto nuevo | [diseño §15](../../capa_estructura_sass/01-diseno-construccion.md) · su valor solo en Doppler (skill `stack-app`) |
| Pantallas comunes ya construidas (paquete `@capabase/estructura`) | [capa_estructura_sass/src/](../../capa_estructura_sass/src/index.ts) |
| Contrato para construir o reemplazar una interfaz (endpoints, flujo, estados, errores) | [CONTRATO-UI.md](../../capabase_core/docs/CONTRATO-UI.md) |
| Despliegue en Railway: servicios, variables, volumen y lo que hace el responsable | [despliegue.md](despliegue.md) |
| Ambientes de la app (dev y prd del nicho jurídico): URLs, identificadores de Railway, DNS, Brevo, Doppler y lo pendiente (ADR-048) | [puesta-en-marcha.md §Ambientes de la app](puesta-en-marcha.md#ambientes-de-la-app-8-dic-2026) |
| Nicho jurídico: dominio, plantilla, muestras | [lib/pack.ts](../../capausuario_nicho_juridico/lib/pack.ts) · spec del cliente en `idea_base/spec/` (local, fuera de git) |
| Nicho genérico: pantallas | `idea_base/prototipo/PROMPT_V0_SAAS_DOCUMENTAL.txt` (local, fuera de git) |
| Capa estructural de todo SaaS: diseño, plan por tandas, requisitos, prompts de v0 y APIs de pago (ADR-034) | [capa_estructura_sass/](../../capa_estructura_sass/README.md) |
| Plan de cierre del producto: tandas 1 a 5, última etapa del responsable y lo que queda fuera (ADR-050) | [06-plan-cierre-tandas.md](../../capa_estructura_sass/06-plan-cierre-tandas.md) |
| Privacidad (Ley 21.719): datos, retención, exportar, baja, bitácora | [capabase_core/docs/PRIVACIDAD.md](../../capabase_core/docs/PRIVACIDAD.md) |
| Investigación comercial del nicho jurídico: nichos, fuentes de prospección, competencia y planes, estrategia de venta y plan de acción (11-12-2026) | `docs/investigacion/` (archivos fechados; los precios son propuesta hasta que el responsable los fije en la consola de planes) |
