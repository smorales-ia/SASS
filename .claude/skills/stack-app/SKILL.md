---
name: stack-app
description: Lo propio de Fabrica SaaS documental para los agentes de la fábrica (skill de proyecto de nombre fijo, DF-028). La armó instalar.mjs nuevo desde las fichas de plataforma; complétala con lo del proyecto.
---

# stack-app · Fabrica SaaS documental

Skill de proyecto de nombre fijo: si choca con la spec de una tarea, gana esta skill y se reporta.

## Innegociables
- Mismo stack en el paquete `capa_estructura_sass/` y en los dos nichos: Next.js 15.5, React 19.1, Tailwind CSS 4,
  primitivas de `radix-ui` estilo `radix-nova`, iconos `lucide-react`, avisos `sonner`; nunca Next 16 ni
  `@base-ui/react` (`capa_estructura_sass/01-diseno-construccion.md` §13.1, RF-34).
- Pantallas comunes con las primitivas propias de `capa_estructura_sass/src/ui/`; colores solo por las variables CSS
  de tema de RF-34 (nada de clases de color fijas ni utilidades fuera del tema), así cada nicho aplica el suyo.
- Componentes por props y contenedores que llaman al SDK (`@capabase/core/client`); la fuente visual `v0/` se adapta,
  nunca se copia lo simulado. Ningún término de un rubro en las pantallas comunes (ADR-045).
- Textos y feedback: skill `reglas-proyecto` §Mensajes y §Regla D.

## Móvil
- Interfaces de teléfono: todas las pantallas de los dos nichos y del paquete `capa_estructura_sass/` (RF-34, diseño
  §13.1). A 375 px nada se desborda en horizontal y las tablas pasan a tarjetas apiladas
  (`capa_estructura_sass/04-prompts-v0.md`, «CALIDAD OBLIGATORIA»).
- Teclado: foco visible, etiqueta en cada campo, diálogos con título, botones con texto o `aria-label`.

<!-- plataforma railway · inicio (la pone instalar.mjs desde su ficha; no la edites aquí) -->
## Railway

Sección para la skill `stack-app` de un proyecto que se hospeda en Railway. Lo propio del proyecto (servicios, sus
dominios, qué rama despliega cada ambiente) va en la config y en la skill del proyecto.

### Ambientes
- Un ambiente de Railway por rama protegida: integración → dev, qa → qa, producción → prd (DF-004). Cada uno
  despliega solo desde su rama, con la integración de GitHub; una sesión nunca despliega a mano.
- Las variables de cada ambiente llegan desde el gestor de secretos (integración o token de servicio de su config),
  no escritas a mano en el panel.
- `RAILWAY_GIT_COMMIT_SHA` dice qué commit corre: sirve para el chequeo de salud y para la versión de los errores.
- Los dominios `*.up.railway.app` son provisorios; producción usa un dominio propio verificado.

### Build y arranque
- La configuración del despliegue (en este proyecto, un `railway.json` por app: `capausuario_nicho_generico/railway.json`
  y `capausuario_nicho_juridico/railway.json`) vive en el repo y es riesgo alto: cambia lo que corre en producción.
- Un chequeo de salud (`/api/health` o el que el proyecto defina) sin sesión, sin datos y con respuesta fija.
- Las dependencias se instalan con el lockfile congelado; el build no lee secretos que no necesita.

### Qué mira cada agente
- **revisor-seguridad:** un secreto escrito en la configuración del despliegue; un servicio expuesto sin necesidad.
- **revisor-riesgo:** cualquier archivo de configuración del despliegue es `alto`.
<!-- plataforma railway · fin -->

<!-- plataforma doppler · inicio (la pone instalar.mjs desde su ficha; no la edites aquí) -->
## Doppler

Sección para la skill `stack-app` de un proyecto cuyos secretos viven en Doppler (DF-005). Lo propio del proyecto
(nombre del proyecto en Doppler, qué variables lleva cada config) va en la config y en la skill del proyecto.

### Dónde viven
- Un proyecto de Doppler con una config por ambiente: `dev`, `qa` y `prd`. El hosting y GitHub Actions reciben los
  valores por la integración de Doppler o por un token de servicio de su config; nunca copiados a mano.
- La nube de la fábrica lee solo `dev`, con un token de servicio **de solo lectura** (`DOPPLER_TOKEN`) que se genera
  para ella y se puede revocar por separado. Nunca un token de `qa` ni de `prd` en una sesión.
- Nada de archivos `.env*` en el repo; uno local nunca se sube.

### Cómo se usan
- Nunca se lee `.env*`, Doppler ni las variables de entorno para mostrarlas, ni se imprime un secreto: un secreto se
  comprueba por nombre y largo. En un informe va el archivo, la línea y el tipo; nunca el valor.
- Un secreto nuevo: su nombre en la ficha de la herramienta que lo usa y en la config del proyecto; su valor, solo en
  Doppler.
- Rotar un secreto es cambiarlo en Doppler y redeplegar; el repo no cambia.

### Qué mira cada agente
- **revisor-seguridad:** un valor de secreto en el código, un test, un log o un informe; un `.env*` agregado al repo;
  una sesión con un token que no es el de solo lectura de `dev`.
<!-- plataforma doppler · fin -->

<!-- plataforma sentry · inicio (la pone instalar.mjs desde su ficha; no la edites aquí) -->
## Sentry

Sección para la skill `stack-app` de un proyecto que manda sus errores a Sentry (DF-018). Lo propio del proyecto
(organización, proyecto, ambientes que se reportan) va en la config y en la skill del proyecto.

### Qué se envía
- Servidor: un ayudante único que envía el error con un origen fijo, el método y la **ruta como patrón** (con
  `[id]`, nunca el id real). Se llama con `void`, nunca con `await`: un aviso no frena la respuesta.
- Navegador: una etiqueta fija y el tipo de error; nunca el mensaje ni el stack con datos del usuario.
- Nunca el cuerpo de una respuesta, el payload, `process.env`, un secreto ni un id de un registro. Un orquestador
  caído se avisa con su status («<servicio> respondió <status>»).
- Primero `console.error` y después el aviso: el log del hosting sigue siendo la primera pista.

### Ambientes y claves
- Solo se reportan los ambientes que el proyecto liste (qa y producción, por lo común); desarrollo no manda nada.
- El DSN no es secreto (`NEXT_PUBLIC_SENTRY_DSN`). `SENTRY_AUTH_TOKEN` (subir source maps, leer issues) es secreto:
  solo en el build y en GitHub Actions.
- Un recolector de la fábrica puede leer los issues nuevos y abrir un pedido: solo con un token de lectura.

### Nunca en tests ni en la fábrica
- Tests con el ayudante mockeado; afirmar que se llamó con la ruta como patrón y sin el cuerpo.

### Qué mira cada agente
- **revisor-seguridad:** un aviso con el payload, un secreto o datos personales; el token en el cliente.
- **revisor-codigo:** el aviso con `void` y la ruta como patrón; un error sin manejar que no llega a Sentry.
<!-- plataforma sentry · fin -->

## Lo propio de este proyecto (ADR-048, hasta el primer cliente)

Prevalece sobre las secciones de plataforma de arriba donde choquen.
- **Ambientes:** solo `dev` (rama `dev`) y `production` (rama `main`) en el proyecto `sass` de Railway; no hay qa. Solo
  se despliega el servicio `juridico`; el nicho genérico no tiene servicio.
- **Build y arranque en el panel:** Railway dejó obsoleto Config as Code, así que `capausuario_nicho_*/railway.json` no
  manda; queda como referencia de los valores del panel (`docs/brain/despliegue.md`). Sigue tratándose como riesgo
  alto: si cambia, hay que cambiar el panel igual, y eso lo hace una persona.
- **Variables:** las secretas vienen de Doppler (`sass-juridico`, configs `dev` y `prd`); las de referencia
  (`${{Postgres.DATABASE_URL}}`, bucket) y las no secretas viven en el panel de Railway.
- **Dev es público y trae el usuario de demostración** con la clave por defecto del repo: dev nunca lleva datos reales.
- **Sentry:** `dev` y `production` envían sus errores, separados por `RAILWAY_ENVIRONMENT_NAME`
  (`docs/brain/despliegue.md`); `plataformas.errores.ambientes` de la config dice solo qué ambientes lee el recolector.
