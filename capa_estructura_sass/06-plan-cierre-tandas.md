# Plan de cierre · cinco tandas y una última etapa del responsable

> **Qué es:** el orden para completar «Escritura en un clic» con la fábrica. **Requisitos:** Spec §1.10–§1.15.
> **Decisión:** ADR-050. **Vigente desde:** 21-dic-2026. Reemplaza a [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md),
> que ya se cumplió (tandas A, B y C).

## 1. En una mirada

| Etapa | Issue | Qué deja listo | Requisitos | Parte cuando |
|---|---|---|---|---|
| **1 · Cobro seguro y robustez** | [SASS#63](https://github.com/smorales-ia/SASS/issues/63) | Los 6 fallos de cobro, tareas diarias sin depender de un reinicio, topes de tamaño | RF-14, 18, 21–24, 28, 35 | **partió el 21-dic-2026** |
| **2 · Seguridad, acceso y venta** | [SASS#64](https://github.com/smorales-ia/SASS/issues/64) | Archivos sin riesgo, Google, segundo factor, página de venta, contacto, textos legales, plan por operaciones, IVA, errores y respaldo | RF-45 a RF-57 | la 1 y los requisitos nuevos están en `dev` |
| **3 · Escritura** | [SASS#65](https://github.com/smorales-ia/SASS/issues/65) | Matriz por mutuaria y proyecto, segundo comprador, insumos completos, validaciones cruzadas, origen de cada dato, lote | RF-58 a RF-66 | la 2 está en `dev` |
| **4 · Visto bueno e informe** | [SASS#66](https://github.com/smorales-ia/SASS/issues/66) | Correo de visto bueno, respuesta en la cadena, informe final en la misma operación, vencimientos, seguimiento, reportes | RF-67 a RF-75 | la 3 está en `dev` |
| **5 · Carpeta, noche y envíos** | [SASS#67](https://github.com/smorales-ia/SASS/issues/67) | Carpeta del cliente, cola que sobrevive a un reinicio, trabajo nocturno, envío a notaría, Flow y Lemon Squeezy | RF-43, 44, 76–82 | la 4 está en `dev` |
| **6 · Solo el responsable o su PC** | [SASS#68](https://github.com/smorales-ia/SASS/issues/68) | Decisiones, claves, matrices reales, pago real, salida a producción | §5 | en paralelo; termina después de la 5 |

**Por qué en serie:** las cinco tocan los mismos archivos del núcleo (`api/handler.ts`, `engine/capabase.ts`), y la fábrica
no deja que dos tandas cambien el mismo archivo a la vez. **Por qué este orden:** primero lo que puede cobrar mal o
exponer datos; después lo que permite vender; después el trabajo del abogado, de la escritura al cierre; al final lo que
depende de cuentas ajenas.

**Cuánto demora:** las tandas A, B y C tomaron entre 17 y 24 horas cada una, desde el issue hasta el merge, contando las
esperas por el responsable. Las del cierre pueden variar.

## 2. Lo que hace el responsable en cada tanda (desde el celular)

1. **Tras las specs:** la fábrica deja un PR borrador `[TANDA]` con la etiqueta `revision-responsable` y se detiene. Leer
   «Preguntas»; si hay, responder en el issue bajo «## Respuestas»; quitar la etiqueta. Sin ese paso no construye.
2. **Al terminar:** leer «Qué decides tú» en el PR, «Ready for review» y merge a `dev`.
3. **Partir la siguiente:** abrir su issue y ponerle la etiqueta `fabrica`. Solo una tanda a la vez, y no antes de que la
   anterior quede sin reparaciones pendientes (FA-187).

La pausa y el merge son candados de la fábrica para el código de la app; este plan no los quita.

## 3. Antes de la tanda 2

La fábrica rechaza una tanda cuyos requisitos no estén en `dev`: el PR que trae este plan y la Spec v0.3.0 debe estar
mergeado antes de poner la etiqueta a la tanda 2.

## 4. Supuestos tomados (se corrigen en la revisión)

| Tema | Supuesto |
|---|---|
| Correo de visto bueno | el abogado reenvía a una dirección propia; la app no entra a su casilla (ADR-050) |
| Respuesta a la mutuaria | sale con el remitente de la app y la contestación llega al correo del abogado |
| Carpeta del cliente | se construyen OneDrive y Google Drive, porque el cliente no ha confirmado cuál usa |
| Límite del plan | cuenta operaciones; borrar una ya procesada no devuelve el cupo |
| Precio | neto en la consola; se cobra con IVA |
| Retención | 24 meses por omisión en el nicho jurídico, configurable |
| Trabajo nocturno | se construye, apagado, y el operador lo habilita: tiene precio aparte |
| Flow y Lemon Squeezy | se construyen apagados; Mercado Pago sigue siendo el proveedor |
| Pantallas nuevas | con los componentes existentes, sin pasar por v0 |

## 5. Última etapa: solo el responsable o su PC

**A · Decisiones**

| Qué | Dónde |
|---|---|
| Precios netos de los planes | consola: `/plataforma` → Planes |
| Textos de términos y privacidad | revisar «Versión preliminar» en `/terminos` y `/privacidad`; idealmente con un abogado |
| Datos de transferencia | Doppler → `sass-juridico` → `prd` → `CAPABASE_COBRO_INSTRUCCIONES` |
| Precio del trabajo nocturno | decisión comercial; se habilita por empresa en la consola |
| Enlace de alta de operador sin correo | responder en [SASS#50](https://github.com/smorales-ia/SASS/issues/50) |

**B · Cuentas y claves.** Se crean con la cuenta del responsable y se pegan en Doppler → `sass-juridico` → `dev` y `prd`;
nunca en el chat, un issue ni el repo.

| Para | Se obtiene en | Variables |
|---|---|---|
| Continuar con Google | Google Cloud → Credenciales → ID de cliente de OAuth | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Errores | Sentry → proyecto nuevo | `SENTRY_DSN` |
| Correo de entrada | Brevo → webhook de entrada; Cloudflare → dos registros MX ([referencia](referencias/brevo-correo-entrada.md)) | `CORREO_ENTRADA_DOMINIO`, `CORREO_ENTRADA_SECRETO` |
| Carpeta del cliente | Microsoft Entra o Google Cloud, según lo que use ([referencia](referencias/onedrive.md)) | las que defina la tanda 5 |
| Cifrado de credenciales | generador de Doppler | `CAPABASE_CLAVE_CIFRADO` |
| Flow y Lemon Squeezy | solo si se van a usar | las de RF-43 y RF-44 |

**C · En el PC, con una sesión de Claude.** Los documentos reales viven en `idea_base/`, fuera de git, y no pueden ir a la
nube (RN-12):
1. Convertir las matrices reales a plantillas con etiquetas y subirlas por la app, después de la tanda 3.
2. Probar 2 o 3 operaciones reales por matriz y comparar palabra por palabra con las escrituras del cliente.
3. Contrastar con las cuentas reales, en `dev`, los campos «por confirmar» de cada adaptador.

**D · Del cliente.** Dónde vive su carpeta y su autorización; matriz de la segunda mutuaria y un juego de ejemplo de la
tercera; qué revisa en el visto bueno y desde qué correos le llega; datos de proyectos, representantes, personerías y
apoderados; acuerdo de confidencialidad y plazo de conservación.

**E · Salida a producción.** Merge de la promoción `dev` → `main`; planes en la consola de producción (la semilla nueva no
cambia una base que ya tiene planes); un pago real con su devolución; restaurar un respaldo en una base vacía; revisión
externa de seguridad.

## 6. Qué queda fuera, y por qué

«Completo» es la spec del cliente (incluido el trabajo nocturno), los requisitos ya escritos, los pendientes conocidos y
las brechas que la investigación comercial del 11-dic-2026 marca «construir ahora». No entran:

| Fuera | Razón |
|---|---|
| Boleta o factura electrónica automática | exige contratar un emisor; con pocos clientes se sube el PDF en la consola |
| Consulta automática al Conservador | no hay servicio público; se registra la carátula y el enlace |
| Estudio de títulos con IA | otro nicho |
| Firma avanzada, API pública, complemento de Word, chat sobre el expediente, roles de terceros, SSO | la investigación los deja para cuando un cliente los pida |
| Redacción con IA | contradice ADR-009 |
| Ambiente `qa` y nicho genérico desplegado | hasta el primer cliente (ADR-048) |
