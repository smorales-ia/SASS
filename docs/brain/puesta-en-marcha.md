# Puesta en marcha de Fabrica SaaS documental

Pasos del responsable (smorales-ia) para que la fábrica trabaje en `smorales-ia/SASS`, en este orden.
Cada paso dice su botón exacto. Aquí no va ningún valor secreto: solo nombres; cada valor lo pegas tú donde dice el paso.

1. Crear el repositorio `smorales-ia/SASS` en GitHub y subir esta carpeta · Botón: «Create repository».
   - Después, desde esta carpeta, en tu terminal (privado, sin archivos `README` ni `.gitignore` creados por GitHub):
     `git init -b main` · `git add -A` · `git commit -m "chore: proyecto inicial con la fábrica"` ·
     `git remote add origin https://github.com/smorales-ia/SASS.git` · `git push -u origin main` ·
     `git switch -c dev` · `git push -u origin dev` · `git remote set-head origin --auto`.
   - Con eso el guardia de comandos ya encuentra `factory.config.json` en el remoto y las sesiones vuelven a poder
     correr comandos. Primera verificación: `node scripts/fabrica/config.mjs validar` y `pnpm spec:mapa`.
2. Ambiente de nube para la fábrica · Botón: «claude.ai/code → Ambientes (Environments) → Nuevo».
   - Repositorio: `smorales-ia/SASS`. Red: «Limitada», con estos dominios: `github.com`, `*.githubusercontent.com`, `registry.npmjs.org`, `*.up.railway.app`, `api.doppler.com`, `cli.doppler.com`, `sentry.io`, `*.ingest.sentry.io`.
   - Variables (pon el nombre aquí y el valor en el ambiente, nunca en el repo): `RAILWAY_TOKEN`, `DOPPLER_TOKEN`, `SENTRY_AUTH_TOKEN`.
3. Rutina «Fábrica» (disparo por API) en claude.ai/code/routines · Botón: «Add API trigger» → «Generate token».
   - La URL y el token se ven una sola vez: pégalos directo en el environment del paso 5 como `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN`.
4. Rutina «Reanudador» (programada) en claude.ai/code/routines · Botón: «Cada hora».
   - Retoma una tarea cortada o empieza un issue que no arrancó; sin nada que hacer, termina.
5. Environment `fabrica` de GitHub · Botón: «Settings → Environments → New environment».
   - Deployment branches and tags: solo `main`. Secretos: `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN`.
6. Ruleset de las ramas · Botón: «Settings → Rules → Rulesets → New branch ruleset».
   - Target branches: `dev`, `qa`, `main`. Reglas: «Restrict deletions», «Require a pull request before merging», «Require status checks to pass» (`gate` y `secretos`) y «Block force pushes».

## Estado de esta instalación (6-dic-2026)

Identificadores propios de esta instalación (no son secretos; no viajan con la fábrica, `.fabrica/brain/rutinas.md` §Receta manual).

**Desde el 6-dic-2026 la fábrica trabaja con la cuenta Pro** (la gemela, cuenta `qualitycl`; en claude.ai su plan se ve
como «Max», pero para el repo es la «Pro»: usa el par `_PRO`). Se cambió con el botón `fabrica-cuenta` → `pro` (DF-092),
que dejó la etiqueta `fabrica-cuenta-pro`. Para volver: el mismo botón con `max`, encender el Reanudador de la Max y
pausar el de la Pro.

| Pieza | Estado | Identificador |
|---|---|---|
| Repo | `smorales-ia/SASS` privado, ramas `main` y `dev` | — |
| App de Claude en GitHub | con acceso a SASS (además de if-ejecutiva y fabrica) | instalación `169454361` |
| Ruleset (paso 6) | activo en `dev`, `qa`, `main`: borrado, force push, PR (0 aprobaciones), checks `gate` y `secretos` | `ramas-protegidas` · `28103955` |
| Environment `fabrica` (paso 5) | solo `main` puede usarlo; secretos `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN` cargados el 28-nov-2026 con la rutina de la cuenta Max (principal); par de la Pro (`FABRICA_FIRE_URL_PRO`, `FABRICA_FIRE_TOKEN_PRO`, DF-092) cargado el 6-dic-2026 con el token regenerado ese día | — |
| Rutina «Fábrica · SASS» (paso 3) · cuenta Max (principal) | creada 27-nov-2026 por API, Opus 5.5 fijo, sin conectores, ambiente «fabrica-sass» de la Max; disparo por API con token desde el 28-nov-2026. Desde el 6-dic-2026 el disparo no la llama (manda la Pro) | `trig_01NQ4jm9zqfH5sb2ThFg2mNg` |
| Rutina «Fábrica · SASS» · cuenta Pro (gemela) | creada 26-nov-2026, Opus 5.5 fijo, sin conectores, ambiente «fabrica-sass» de la Pro; **encendida** y con token nuevo desde el 6-dic-2026: es la que llama el disparo | `trig_01SD9Rpu1SNPQsLXnJEcuEzJ` |
| Etiqueta `fabrica` | creada: ponerla en un issue dispara la rutina «Fábrica». **No crear** a mano `fabrica-pausa` ni `fabrica-motor-respaldo`: su sola existencia pausa la fábrica o cambia de motor | — |
| Etiqueta `fabrica-cuenta-pro` | **existe** desde el 6-dic-2026 (la creó el botón `fabrica-cuenta`): el disparo usa la Pro. Se pone o se borra solo con ese botón | — |
| Libro mayor | **no existe** (a propósito): con él, el cerebro de la fábrica falla en un proyecto consumidor; sin él, el barrido del Reanudador falla sin efecto. Arreglo pedido a la fábrica en `.fabrica/sesiones/2026-11-26-instalacion-fabrica-en-sass.json` | — |
| Rutina «Reanudador · SASS» (paso 4) · cuenta Max (principal) | creada 27-nov-2026 por API, `52 * * * *` UTC, Opus 5.5 fijo, sin conectores, ambiente «fabrica-sass» de la Max; **pausada** desde el 6-dic-2026 (nunca dos Reanudadores a la vez) | `trig_01LcquYebMQhQxQ7RjrFfwiJ` |
| Rutina «Reanudador · SASS» · cuenta Pro (gemela) | creada 26-nov-2026, `52 * * * *` UTC, Opus 5.5 fijo, sin conectores; **encendida** desde el 6-dic-2026 | `trig_01EBsGXnQZ1jeGQbnQKuwTdt` |
| Ambiente de nube (paso 2) · cuenta Pro | «fabrica-sass»: repo SASS, red Limitada con los 8 dominios del paso 2 (+ administradores de paquetes), script de arranque de `.fabrica/brain/rutinas.md` y `BASH_DEFAULT_TIMEOUT_MS=600000`. Las dos rutinas lo usan. No se reutiliza «fabrica» (es de if-ejecutiva y trae sus tokens). **Faltan** los tokens del paso 2: van en «Secretos de red», nunca en «Variables de entorno» (que son visibles) | `env_01GkRpVUYn9LyfFQjPj9VnLN` |
| Ambiente de nube (paso 2) · cuenta Max | «fabrica-sass» creado el 27-nov-2026: repo SASS, red Limitada con los 8 dominios del paso 2 (+ administradores de paquetes), script de arranque de `.fabrica/brain/rutinas.md` y `BASH_DEFAULT_TIMEOUT_MS=600000`. Las dos rutinas de la Max lo usan (una rutina solo puede usar ambientes de su propia cuenta, y la API de rutinas ignora `environment_variables`: el tope por comando solo entra por el ambiente). **Faltan** los tokens del paso 2: van en «Secretos de red», nunca en «Variables de entorno» (que son visibles) | `env_011tFTXjE3Xi1SpW6NfhVFvd` |

**Al cambiar de cuenta (lección del 6-dic-2026):** el botón `fabrica-cuenta` toma toda tarea viva como de la cuenta
anterior: la deja en relevo y lanza una sesión nueva. Si el Reanudador de la cuenta nueva ya la había retomado antes
del botón, quedan dos sesiones con la misma tarea. Revisar con `list_runs` del Reanudador nuevo y archivar en claude.ai
la sesión más vieja (la que no hizo el último commit de la rama). Mejor aún: apretar el botón antes de encender el
Reanudador de la cuenta nueva.

## Ambientes de la app (8-dic-2026)

Dos ambientes del nicho jurídico, sin qa hasta el primer cliente (ADR-048). Cómo se configura cada servicio y qué
variable va en cada uno: [despliegue.md](despliegue.md). Aquí solo identificadores, nunca valores secretos.

| Pieza | Estado | Identificador |
|---|---|---|
| Workspace de Railway | el que ya se paga (Hobby), compartido con otros proyectos de iapro; SASS va en su propio proyecto | `afeba0b2-f155-40b1-842a-76b62dae712a` |
| Proyecto `sass` de Railway | ambientes `production` (rama `main`) y `dev` (rama `dev`), región US East (Virginia) | `ab6a7297-d83a-4652-8a3f-e51e758ea4c8` |
| Ambiente `production` | servicio `juridico` en línea · `https://juridico.iapro.cl/api/health` y `https://juridico-production-73df60b5.up.railway.app/api/health` responden 200 · `DEMO_DISABLED=true` | `384f8682-c15c-4433-96a1-52f0528428c2` |
| Ambiente `dev` | servicio `juridico` en línea · `https://juridico-dev.up.railway.app/api/health` responde 200 · con usuario de demostración | `1caebc5a-37a3-49c8-8efd-ce2d8046861c` |
| Servicio `juridico` (mismo id en los dos ambientes) | build, arranque, chequeo y watch paths en el panel (sin Config as Code), «Wait for CI» encendido, puerto 8080 | `abb10f83-c2de-4ea0-9ed9-1324eb4f8658` |
| Postgres (uno por ambiente) | volumen `postgres-volume`; la app entra por la red privada (`DATABASE_SSL=false`) | servicio `5eb2edd2-64f3-465a-ab4f-a445f75f8649` |
| Bucket S3 (uno por ambiente, privado) | `shelved-lockerbox`, endpoint `https://t3.storageapi.dev`, región `auto`, prefijo `juridico` | `1c7e89a1-fc8b-4e88-b9b5-ad253168941c` |
| App de Railway en GitHub | con acceso a `smorales-ia/SASS` | instalación `144479042` |
| DNS en Cloudflare (`iapro.cl`, nube gris) | `juridico` CNAME a Railway y `_railway-verify.juridico` TXT; `correo.juridico` TXT con el código de Brevo, `brevo1._domainkey.correo.juridico` y `brevo2._domainkey.correo.juridico` CNAME (DKIM), `_dmarc.correo.juridico` TXT | — |
| Brevo (cuenta de iapro, plan gratuito) | dominio `correo.juridico.iapro.cl` autenticado; remitente «Escritura en un clic» `no-responder@correo.juridico.iapro.cl` verificado; bloqueo de IP desconocidas apagado para API y SMTP. Claves API `sass-juridico-dev` y `sass-juridico-prd` (8-dic-2026, acceso restringido a «Emails transaccionales», caducan el 8-dic-2027 o tras 90 días sin uso). Envío real comprobado el 8-dic-2026: el enlace de alta de operador llegó desde dev y desde prd. Queda un `juridico.iapro.cl` sin autenticar que se puede borrar | — |
| Doppler (workplace `iapro`, plan Developer) | proyecto `sass-juridico` con configs `dev` y `prd` (la `stg` queda vacía). Conexión `railway-sass` (token de cuenta) con dos sincronizaciones «In Sync»: `dev` → `sass` / `dev` / `juridico` y `prd` → `sass` / `production` / `juridico`, con redespliegue al sincronizar. Ya tienen `SESSION_SECRET` y `CAPABASE_CRON_SECRET` (generados en Doppler, distintos por config) `BREVO_API_KEY` (una clave de Brevo por config), y `MP_ACCESS_TOKEN` (de prueba en `dev`, de producción en `prd`) y `MP_WEBHOOK_SECRET` (el mismo en las dos), y `CAPABASE_OPERADOR_EMAIL` (un correo de iapro del responsable, el mismo en las dos; no es secreto, pero va aquí para cargarlo en un solo lugar mientras Railway no tenga sesión abierta). Al guardar, Doppler ofrece aplicar el cambio también a la config raíz de otros ambientes: sirve para valores iguales en `dev` y `prd`, nunca para secretos que deben ser distintos | `sass-juridico` |
| Mercado Pago | la cuenta cobra como «iapro» (su otra aplicación, «Baratin Chile», es de otro negocio y no se toca). Aplicación **«Escritura en un clic»** (número 4997758294189483), solución «Suscripciones», con credenciales de producción activas (industria «Servicio de informática», sitio `https://juridico.iapro.cl`). El formulario «Crear aplicación» del panel respondía **403** (`POST /developers/panel/api/applications`, código DXP07-TC8OVYZWCE1N) aunque obtenía el token de reCAPTCHA; la creó el asistente de Developers → Soporte → Contáctanos. Cada entrada a crear o abrir una aplicación pide un código por SMS o WhatsApp. Webhooks: modo prueba → `https://juridico-dev.up.railway.app/api/cobro/mercadopago/notificacion`; modo productivo → `https://juridico.iapro.cl/api/cobro/mercadopago/notificacion`; evento «Planes y suscripciones». La «Clave secreta» es una sola para la aplicación (no tocar «Restablecer firma secreta»: cambia la de los dos ambientes). Las credenciales de prueba son las del vendedor de prueba que Mercado Pago crea solo (Credenciales de prueba); con ellas se prueban las suscripciones en `dev`. Comprobado el 8-dic-2026: una notificación sin firma responde 401 en los dos ambientes (sin credenciales respondía 404) | `4997758294189483` |
| Sentry | **sin proyecto todavía**: la app no trae el SDK. Se crea junto con esa tarea, con los ambientes `dev` y `production` | — |

**Operador de la consola:** en `prd` ya existe (alta hecha el 8-dic-2026, con segundo factor). En `dev` el enlace de alta
llegó al mismo correo y vence a las 24 horas; si vence, basta reiniciar el servicio de
`dev`: al arrancar sin operadores ni enlace vigente, envía uno nuevo (`capabase_core/src/plataforma/operadores.ts`). **Prueba de cobro en `dev` (8-dic-2026):** el plan «Inicial» de `dev` tiene un precio de prueba ($1.000; en `prd`
los tres planes siguen «A convenir» hasta que el responsable fije precios). Una notaría de prueba contrata, la app crea
la suscripción y lleva al pago de Mercado Pago. Aprendido: (1) el correo de facturación debe ser el **correo real del
comprador de prueba** (`test_user_<número>@testuser.com`, que el panel no muestra pero está en el HTML de «Cuentas de
prueba»); con otro correo `POST /preapproval` responde 400; (2) pagar con «Tarjeta» sin cuenta falla («Una de las
partes … es de prueba»): hay que entrar como el comprador de prueba (usuario y contraseña de «Cuentas de prueba»; el
código de verificación es el que muestra la misma tarjeta); (3) con la Mastercard de prueba y titular APRO el pago
salió rechazado dos veces; con **«Dinero disponible»** del comprador de prueba (saldo de prueba) salió **aprobado**
(«Ya te suscribiste», próximo cobro el 9 de enero); (4) las notificaciones de ese pago llegaron a `prd`, no a `dev`,
y `prd` respondió con error (Mercado Pago 404 y 403: su credencial no ve pagos de prueba): en `dev` el cobro solo
entra por la tarea `cobros` o por «Acciones → Sincronizar con el procesador de pagos» en la consola; (5) esa
sincronización dio primero «0 eventos nuevos»: el adaptador comparaba el `status` de la cuota con `approved`, pero en
`/authorized_payments` ese campo es el de la cuota (`scheduled`, `processed`, `recycling`, `canceled`) y el
resultado del pago va en `payment.status`. Corregido en el PR #37 (`POR_CONFIRMAR_MP` de
`capabase_core/src/cobro/mercadopago.ts`); tras desplegarlo, la misma sincronización dio «1 eventos nuevos» y la
notaría quedó **activa en el plan Inicial**, con el cobro de $1.000 «Pagado» en su historial (sin folio: no hay emisor
de boletas configurado). **Flujo de cobro con Mercado Pago comprobado de punta a punta en `dev`.** (6) Railway espera
el CI antes de desplegar: si falla cualquier chequeo de GitHub, aunque no sea del código (el 8-dic-2026 fue
`fabrica-cierre.yml`, inválido en la fábrica 1.1.5), salta el despliegue («CI check suite failed»). Con el `gate` en
verde se despliega a mano: Railway → servicio `juridico` → el despliegue «SKIPPED» → ⋮ → «Deploy commit».

**Para renovar la clave de Brevo** (una por ambiente, para poder revocarlas por separado): en Brevo → Settings → SMTP y API →
Claves API y MCP → «Generar clave API», nombre `sass-juridico-dev` (después `sass-juridico-prd`), acceso «Restringido»
con «Emails transaccionales: Todos» y nada más (la app solo llama a `/v3/smtp/email`), botón «Generar», copiar la clave
(se muestra una sola vez) y pegarla en Doppler → `sass-juridico` → config `dev` (o `prd`) → fila `BREVO_API_KEY` → Save.
La clave caduca al año o tras 90 días sin uso. Brevo puede pedir antes un código de 6 dígitos enviado al correo de la
cuenta. Al guardar, Doppler la lleva a Railway y redespliega; la prueba es que un aviso de cuenta llegue por correo en
vez de quedar en el log. Doppler ya no deja entrar con correo y clave desde el navegador integrado de Claude (su
verificación anti-robots falla ahí): se entra desde Chrome y se importan al panel solo las cookies de
`dashboard.doppler.com`.
