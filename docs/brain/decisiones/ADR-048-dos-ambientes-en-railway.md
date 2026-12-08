# ADR-048 · Dos ambientes (dev y prd) del nicho jurídico en el Railway ya pagado, con datos y archivos en Railway

- **Fecha:** 08-dic-2026 · **Decidió:** el responsable (ambientes, nicho, cuenta y dominio) y el equipo técnico (el resto, con criterio delegado) · **Estado:** vigente hasta el primer cliente

**Decisión.** Mientras SASS no tenga su primer cliente se despliega lo mínimo, para no gastar en herramientas:

- **Dos ambientes, sin qa.** `dev` (rama `dev`) y `production` (rama `main`). La promoción es `dev` → `main` por PR. Las
  menciones a `qa` que quedan en `factory.config.json` (ramas de promoción, ambientes de Sentry) y en el ruleset
  `ramas-protegidas` no estorban: la rama `qa` no existe y nada despliega desde ella.
- **Un nicho.** Solo se despliega `capausuario_nicho_juridico` (producto «Escritura en un clic», plantilla fija
  `plantillas/escritura-compraventa-mutuo.docx`). El nicho genérico sigue en el repo y en el gate, sin servicio.
- **Un Railway.** Proyecto propio `sass` dentro del workspace que ya se paga para las tasaciones (plan Hobby). No
  comparte servicios, bases, variables ni dominios con los proyectos de otros clientes. SASS solo suma su consumo.
- **Todo en Railway y en una región.** En cada ambiente hay un Postgres (ADR-029), un bucket privado compatible con S3
  (ADR-030) y el servicio `juridico`, todo en US East (Virginia). El servicio toma las credenciales con variables de
  referencia (`${{Postgres.DATABASE_URL}}`, `${{shelved-lockerbox.BUCKET}}`, …), así que ninguna clave de la base ni
  del bucket pasa por una persona.
- **Postgres sin TLS dentro de la red privada.** `DATABASE_SSL=false`: la app habla con la base por
  `postgres.railway.internal`, una red privada cifrada con WireGuard, y el Postgres de Railway no trae un certificado
  firmado por una CA pública que se pueda verificar con `DATABASE_SSL_CA`. Si algún día la base queda fuera de Railway,
  se vuelve a `DATABASE_SSL=true` con su CA.
- **Bucket de Railway por host virtual.** `STORAGE_S3_FORCE_PATH_STYLE=false` y `STORAGE_S3_PREFIX=juridico`. El
  endpoint lo da el propio bucket.
- **Build y arranque a mano en el panel.** Railway dejó obsoleto «Config as Code»: un servicio que nunca lo usó no puede
  activarlo desde el 28-ago-2026, y los que lo usan dejan de leerlo el 1-ene-2027. El build, el arranque, el chequeo
  `/api/health` y las watch paths se fijaron en el panel con los mismos valores de `capausuario_nicho_juridico/railway.json`,
  que queda como referencia de esos valores. «Wait for CI» está encendido: Railway despliega un commit solo cuando su
  `gate` pasa.
- **Dominios.** Producción en `juridico.iapro.cl` (CNAME y TXT de verificación en Cloudflare, nube gris), además de su
  `*.up.railway.app`. Dev solo en `juridico-dev.up.railway.app`.
- **Correo con Brevo en `correo.juridico.iapro.cl`.** No en `juridico.iapro.cl`: ese nombre ya es un CNAME hacia
  Railway y el DNS no deja ponerle además el TXT de verificación de Brevo. El subdominio aparte mantiene la reputación de
  envío separada de la del resto de `iapro.cl` (que ya envía desde `correo.iapro.cl`). Remitente
  `no-responder@correo.juridico.iapro.cl`, verificado.
- **Secretos en Doppler.** Proyecto `sass-juridico`, configs `dev` y `prd` (la `stg` que Doppler crea sola queda vacía).
  Doppler sincroniza hacia el servicio `juridico` de cada ambiente; las variables que no son secretas y las de
  referencia se dejaron en Railway.
- **Ingreso con Google, no Clerk.** Se mantiene el inicio de sesión propio de ADR-034 y se le agrega Google con OpenID
  Connect en una tanda aparte. Clerk se descartó: guarda los datos solo en EE. UU. (transferencia internacional bajo la
  Ley 21.719), exige su propio dominio y obligaría a reconectar la multiempresa, las sesiones y la consola.

**Consecuencias.** El costo fijo nuevo es cero: Postgres, bucket y servicio se cobran por uso en la cuenta ya pagada, y
Brevo, Doppler y Cloudflare quedan en sus planes gratuitos. A cambio, SASS comparte la cuenta de Railway de otro
cliente: hay que mirar su consumo y, si el panel lo permite, ponerle un tope. Sin qa, lo que pasa el gate en `dev` llega
a producción en el siguiente PR a `main`. No hay un ambiente intermedio con datos parecidos a los reales. Dev
es público y trae el usuario de demostración con la clave por defecto del repo (`capausuario_nicho_juridico/lib/capabase.ts`):
cualquiera con el repo entra, así que dev nunca lleva datos reales (un `DEMO_PASSWORD` propio en Doppler lo cierra).
Producción queda con el registro abierto (`CAPABASE_ALLOW_SIGNUP` sin definir) hasta que el responsable decida si
vende por invitación. Al llegar el primer
cliente se revisan con un ADR nuevo las cuatro cosas: qa, más nichos, una cuenta de Railway propia y la región (los
datos de clientes chilenos hoy quedan en EE. UU.). Los identificadores de cada pieza están en
`docs/brain/puesta-en-marcha.md`; las variables, en `docs/brain/despliegue.md`.
