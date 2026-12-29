# Spec · tarea 89 · Términos y privacidad: propuesta completa de los textos y correcciones de la portada

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #89

## 1. Objetivo
Reemplazar los textos de `/terminos` y `/privacidad` del nicho jurídico por la propuesta completa del responsable
(versión 0.2, aún «Versión preliminar» y con los datos legales en `______`), y corregir las frases públicas de la
portada, de `/precios` y de Configuración → Privacidad que prometen algo que el código no hace. Es para quien visita la
portada o los textos legales sin sesión y para las personas de un estudio que vuelven a entrar y aceptan la versión nueva.

## 2. Contexto (fuentes)
- Spec RF-55 (§1.12): `/terminos` y `/privacidad` con versión y fecha; «Versión preliminar» hasta que el responsable apruebe; datos legales en `______`; al cambiar la versión, cada persona la acepta al volver a entrar.
- Spec RF-53 (§1.12): portada con el resguardo de datos y preguntas frecuentes; textos en el pack; sin cifras de ahorro no comprobadas.
- Spec RF-42 (§1.9): `/precios` pública con los planes visibles. Spec RF-57 (§1.12): `precioMensual` es neto, la pantalla muestra «{precio} + IVA» y el total lo entrega el servidor.
- Spec RF-75 (§1.15): retención de 24 meses por omisión en el nicho jurídico. Spec RN-06 (§1.1): textos sobrios, sin exclamaciones ni nombres de modelos o proveedores de IA.
- Spec RF-77 (§1.15): solo como referencia de la prueba «RF-77 · C35», que cambia de contenido.
- ADR-010 (datos ausentes en `______`) · RO-99 (`docs/brain/reglas/tests.md`: pruebas que fijan el texto anterior se actualizan en esta tarea).
- Skill `reglas-proyecto` §Mensajes: un texto legal solo promete lo que el código hace hoy (contraste en §6).
- Código contrastado: `capabase_core/src/cobro/morosidad.ts` (`DIAS_GRACIA = 10`, `DIAS_AVISO = [7, 3]` y el aviso del día 0), `capabase_core/src/plataforma/suscripciones.ts` (14 días de prueba), `capabase_core/src/plataforma/soporte.ts` (30 minutos, solo lectura, motivo, bitácora y aviso), `capabase_core/src/seguimiento/enlaces.ts` (90 días), `capabase_core/src/entrada/correo-entrada.ts` (30 días, sin cuerpo), `capabase_core/src/engine/capabase.ts` `deleteOrg` y `capabase_core/docs/PRIVACIDAD.md` §4, §7 y §8 (plazos, baja y respaldos), `docs/brain/despliegue.md` (región US East).
- Sin ⚠ en las filas del mapa usadas. Sin adjuntos.

## 3. Alcance
**SÍ**
- `capausuario_nicho_juridico/lib/legal.ts` pasa a ser, línea por línea, el contenido del Anexo A (versión `0.2`, fecha `2026-12-29`, `preliminar: true`, cinco datos de la empresa en `______`).
- Portada (`capausuario_nicho_juridico/lib/pack.ts`): `branding.tagline`, `branding.venta.titulo` y el tercer ítem de `branding.venta.resguardo` (título y texto) con los literales de C8. Nada más del pack cambia.
- Preguntas frecuentes por omisión (`capa_estructura_sass/src/publico/preguntas-frecuentes.tsx`, la usan los dos nichos): respuestas de «¿Qué pasa al terminar la prueba?» y «¿Cómo pago?» con los literales de C8.
- Tarjeta pública de plan: bajo «Por mes», la línea «Total con IVA: {formatoCLP(plan.precioTotal)}» solo con precio en pesos y `precioTotal` no vacío; el total sale del servidor, la pantalla no lo calcula.
- Configuración → Privacidad del nicho jurídico: el primer compromiso de la lista cambia al literal de C12.
- Pruebas que fijan el texto anterior (RO-99): `legal.test.ts` C27 (fecha), `retencion.test.ts` «RF-77 · C35» (pasa a comprobar C4 y C5; C23 sigue igual y en verde) y `precios.test.tsx` «C9 · preguntas frecuentes».

**NO**
- Llenar los datos legales o pasar `preliminar` a `false`: lo decide el responsable.
- Crear una pantalla para exportar los datos o dar de baja, o cambiar la baja, el cobro, la morosidad o la retención (nada de `capabase_core/`).
- Reescribir, resumir o agregar cláusulas al texto del Anexo A, aunque una frase parezca mejorable.
- El texto «con todas las funciones» de la prueba y cualquier otro texto de la portada o de `/precios` no listado en C8.
- Los textos con «exportar» del núcleo (mensaje 402 de RF-13, avisos `prueba_terminada` y `cuenta_suspendida`), `capa_estructura_sass/v0/**` y los documentos `capa_estructura_sass/0*.md`.
- La tarjeta de plan interna de `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` y el diálogo de contratar.
- `capabase_core/docs/PRIVACIDAD.md` y la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/legal.ts` | modificar | reemplazo completo por el Anexo A |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `branding.tagline`, `branding.venta.titulo`, tercer ítem de `branding.venta.resguardo` |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | modificar | primer compromiso de la lista |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | modificar | dos respuestas de la lista por omisión |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | modificar | línea «Total con IVA» desde `precioTotal` |
| `capausuario_nicho_juridico/legal.test.ts` | modificar | C27 con fecha `2026-12-29`; casos de C1, C2, C3, C6, C7 y C12 |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | modificar | «RF-77 · C35» comprueba C4 y C5; C23 sin cambios |
| `capausuario_nicho_juridico/venta.test.ts` | modificar | caso de C8 (portada); C2 y C3 sin cambios |
| `capa_estructura_sass/src/publico/precios.test.tsx` | modificar | «C9 · preguntas frecuentes» con las respuestas nuevas (C8) |
| `capa_estructura_sass/src/publico/tarjeta-plan-total.test.tsx` | crear | casos de C9 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 89`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `pack.legal` del nicho jurídico · Cuando se lee · Entonces `version` es `"0.2"`, `fecha` es `"2026-12-29"` y `preliminar` es `true`; y el caso C27 existente espera `fecha` `"2026-12-29"`
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C1 · versión 0.2 en borrador» y «C27 · textos de partida en borrador»
- **C2** · Dado `pack.legal` · Cuando se listan los `titulo` · Entonces `terminos` trae, en este orden, «Quién presta el servicio», «Qué es el servicio», «Qué no hace el servicio», «Tu revisión y tu aprobación», «Cuentas y accesos», «Uso permitido», «Período de prueba», «Planes, precios y pagos», «Cambiar o cancelar tu plan», «Atraso en el pago», «Devoluciones», «Suspensión y término por nuestra parte», «Baja de la cuenta», «Tus datos y tus documentos son tuyos», «Encargo de tratamiento de datos personales», «Confidencialidad y secreto profesional», «Disponibilidad y responsabilidad», «Cambios a estos términos», «Ley aplicable y contacto» (19); y `privacidad`, en este orden, «Quién trata tus datos», «Qué datos guardamos», «Para qué los usamos», «Quién más los procesa», «Datos fuera de Chile», «Cómo los protegemos», «Cuánto tiempo los guardamos», «Qué pasa si das de baja la cuenta», «Tus derechos», «Cookies», «Cambios a esta política» (11). La página sin sesión muestra «Versión preliminar» y «Versión 0.2 · 29 de diciembre de 2026» con el componente que ya existe
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C2 · secciones en orden»; el render de versión, fecha larga y «Versión preliminar» lo cubre `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C13 · página de términos o privacidad», sin cambios y en verde
- **C3** · Dados `pack.legal.terminos` y `pack.legal.privacidad` · Cuando se unen todos sus textos · Entonces cada uno contiene `Razón social: ______`, `RUT: ______`, `Domicilio: ______`, `Representante legal: ______` y `Correo de contacto: ______`; ninguno contiene «!» ni «¡»; y ninguno calza con la expresión `/\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Copilot|DeepSeek|Railway|Postgres|Supabase|AWS|Amazon|Cloudflare|Brevo|Sentry|Flow|Mercado ?Pago|Lemon ?Squeezy|Doppler)\b/i` (Google, OneDrive y Google Drive sí pueden aparecer: son servicios que la persona elige conectar)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C3 · datos en blanco y sin proveedores»
- **C4** · Dada la sección «Cuánto tiempo los guardamos» de `privacidad` · Cuando se unen sus párrafos · Entonces contienen «24 meses si no lo cambia», `pack.defaultRetentionDays` es `730` y la etiqueta de `PLAZOS_RETENCION` (`capausuario_nicho_juridico/lib/retencion.ts`) cuyo `value` es `pack.defaultRetentionDays` es «24 meses»
  · **Verifica:** `capausuario_nicho_juridico/lib/retencion.test.ts` › «RF-77 · C35 · la política dice qué se borra en la carpeta externa» (reescrito); «C23 · los textos públicos cuentan lo que hace la retención» sigue igual y en verde
- **C5** · Dada la sección «Qué pasa si das de baja la cuenta» de `privacidad` · Cuando se unen sus párrafos · Entonces contienen «La baja no borra los archivos que la app dejó en tu carpeta de OneDrive o Google Drive»
  · **Verifica:** `capausuario_nicho_juridico/lib/retencion.test.ts` › «RF-77 · C35 · la política dice qué se borra en la carpeta externa»
- **C6** · Dada la sección «Atraso en el pago» de `terminos` · Cuando se unen sus párrafos · Entonces contienen «ese mismo día, a los 3 días y a los 7 días» y «Durante 10 días», y esos números son los de `capabase_core/src/cobro/morosidad.ts`: `DIAS_GRACIA` es `10` y `DIAS_AVISO` es `[7, 3]` (el test lee esas dos constantes del archivo fuente, sin tocarlo)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C6 · atraso en el pago calza con la morosidad»
- **C7** · Dada una persona que aceptó la versión `0.1` · Cuando vuelve a entrar · Entonces el núcleo responde `{ terminosPendientes: true }` sin abrir sesión y, al aceptar, guarda la versión vigente (comportamiento de RF-55 que ya existe; esta tarea solo exige que `pack.legal.version` no sea `"0.1"`)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C7 · la versión nueva pide aceptar otra vez» (afirma `version !== "0.1"`) y `capabase_core/test/terminos.test.ts` › «C4 · versión cambiada no abre sesión» y «C5 · aceptar al volver a entrar», sin cambios y en verde
- **C8** · Dados la portada y `/precios` · Cuando se leen sus textos · Entonces `pack.branding.tagline` es «Tus escrituras de compraventa, leídas y revisadas por ti, sobre la matriz de tu estudio»; `pack.branding.venta.titulo` es «Tus escrituras de compraventa, leídas, revisadas por ti y listas para enviar a la notaría»; el tercer ítem de `pack.branding.venta.resguardo.items` tiene `titulo` «Tus datos siguen siendo tuyos» y `texto` «Descargas cada documento cuando quieras y nos pides un archivo con todos los datos de tu estudio. Si te vas, pides la baja y los borramos del servicio; la política de privacidad detalla qué se conserva por un tiempo. Lo que quedó en tu carpeta de OneDrive o Google Drive lo administras tú.»; la respuesta de «¿Qué pasa al terminar la prueba?» es «Tu cuenta queda en solo lectura: puedes ver y descargar tus documentos. No borramos nada por el término de la prueba. Para seguir generando documentos, eliges un plan.» y la de «¿Cómo pago?» es «Con tarjeta, en la página segura de nuestro procesador de pagos. Si prefieres transferencia, escríbenos y la coordinamos. Cada pago tiene su factura y no guardamos datos de tu tarjeta.»; y ya no aparecen «listas para firmar», «listas en minutos», «la baja los borra», «exportar todo» ni «transferencia con factura»
  · **Verifica:** `capausuario_nicho_juridico/venta.test.ts` › «C8 · portada sin promesas que el código no cumple»; `capa_estructura_sass/src/publico/precios.test.tsx` › «C9 · preguntas frecuentes» (con las dos respuestas nuevas); y `git grep -n -e 'listas para firmar' -e 'listas en minutos' -e 'la baja los borra' -e 'exportar todo' -e 'transferencia con factura' -- capausuario_nicho_juridico/lib/pack.ts capausuario_nicho_juridico/lib/legal.ts capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` sin salida
- **C9** · Dado un plan con `precioMensual` `"49900"` y `precioTotal` `"59381"` · Cuando se dibuja `TarjetaPlan` · Entonces se ven «$49.900», «+ IVA», «Por mes» y «Total con IVA: $59.381», con «Total con IVA» después de «Por mes»; con `precioMensual` `"49900"` y `precioTotal` `"60000"` se ve «Total con IVA: $60.000» (el total no se calcula en la pantalla); y con `precioMensual` `""`, con `precioTotal` ausente, con `precioTotal` `""` o con `precioUsd` `"49.00"` no aparece «Total con IVA»
  · **Verifica:** `capa_estructura_sass/src/publico/tarjeta-plan-total.test.tsx` › «C9 · total con IVA en la tarjeta»; `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C25 · la tarjeta pública sigue con + IVA» y `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` › «C21 · precios en dólares», sin cambios y en verde
- **C10** · Dadas la portada, `/precios`, `/terminos` y `/privacidad` a 375 px · Cuando se abren · Entonces no hay desplazamiento horizontal; la línea nueva de la tarjeta no fija anchos ni impide el corte de línea
  · **Verifica:** `git grep -n -E 'whitespace-nowrap|min-w-|w-\[' -- capa_estructura_sass/src/publico/tarjeta-plan.tsx` sin salida (jsdom no mide el ancho: por eso es un comando); las fotos del robot de capturas del PR a 375 px como apoyo visual
- **C11** · Dado el Anexo A de esta spec · Cuando se compara con `capausuario_nicho_juridico/lib/legal.ts` · Entonces son idénticos línea por línea (el archivo termina con un salto de línea)
  · **Verifica:** el comando del Anexo A, sin salida
- **C12** · Dada la pantalla Configuración → Privacidad del nicho jurídico · Cuando se lee su lista de compromisos · Entonces el primer `<li>` dice «Tus documentos y los datos de tus clientes son tuyos: ningún otro estudio los ve. Si nuestro soporte necesita entrar, lo hace en solo lectura y te avisamos.» y el archivo ya no contiene «solo los ve tu estudio»
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C12 · compromiso de privacidad con el ingreso de soporte» (lee el fuente de `components/app/privacidad.tsx`, como C29 lee las páginas: el nicho no transforma JSX en vitest)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras en la base ni en el orquestador; solo textos y una línea de pantalla.
- **Riesgo de seguridad:** ninguno nuevo; no toca rutas del handler, sesión ni roles.
- **Nivel esperado:** bajo (componentes, pack y tests). Lo sube a **medio** pasar las 400 líneas de código cambiadas (`frenos.limite_lineas_riesgo`): `legal.ts` sola cambia unas 100 líneas quitadas y unas 260 agregadas, así que es probable que quede en medio. Lo subiría a alto tocar `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**`, cualquier `CLAUDE.md` o `docs/_md/**`, que esta spec excluye.
- **S1 · Contraste del texto legal con el código** (skill `reglas-proyecto` §Mensajes, que gana sobre el pedido): calzan con el código los 14 días de prueba (`plataforma/suscripciones.ts`), los 10 días de gracia y los avisos de los días 0, 3 y 7 (`cobro/morosidad.ts`), los 24 meses (`pack.defaultRetentionDays` 730), el ingreso de soporte de 30 minutos en solo lectura con motivo, bitácora y aviso (`plataforma/soporte.ts`), el enlace de seguimiento de 90 días con empresa, código, etapa y fechas (`seguimiento/enlaces.ts`), los correos por asociar de 30 días sin cuerpo (`entrada/correo-entrada.ts`), la bitácora de 365 días, las sesiones 30 días tras vencer, los contactos 12 meses, los cobros hasta 6 años, los respaldos diarios sin archivos que salen en unas 8 semanas (`capabase_core/docs/PRIVACIDAD.md` §4 y §8), lo que borra y lo que deja la baja (`deleteOrg`: personas, operaciones, matrices, bitácora, correos, enlaces, ajustes y archivos propios; quedan cobros y `bitacora_plataforma`; no se toca la carpeta externa) y el alojamiento en EE. UU. (`docs/brain/despliegue.md`, US East).
- **S2 · Compromisos que ningún código cumple, porque los hace una persona:** devolución en 10 días en la primera contratación y a más tardar en 45 días, aviso de 30 días por cambio de precio, 60 días para el cierre del servicio, 15 días por un proveedor nuevo, 10 días hábiles para entregar los datos o ejecutar la baja, y el tope de 12 meses pagados. El issue los marca como «propuestas comerciales por confirmar» y el texto sigue como «Versión preliminar»: se copian tal cual y se dejan como P1 para el responsable.
- **S3 · Pedir los datos o la baja por correo:** `GET org/export` y `DELETE org` existen en la API sin pantalla; el texto nuevo los ofrece por el correo de contacto (lo ejecuta un operador), no por un botón. Así deja de prometer algo que la pantalla no hace.
- **S4 · Contraste no hecho a fondo:** no se verificó una por una en el código cada categoría de dato de «Qué datos guardamos» (huella de contraseña, segundo factor cifrado, IP y dispositivo, preferencias de avisos) más allá de `capabase_core/docs/PRIVACIDAD.md` §2, ni que la tarea diaria `respaldo` corra hoy en producción; se dan por ciertos según ese documento.
- **S5 · «sin `precioTotal`»** incluye `precioTotal` ausente y `precioTotal` `""`, que es lo que entrega `precioConIva` sin precio (`capabase_core/src/cobro/iva.ts`). La línea del total es un detalle del pedido compatible con RF-57: la tarjeta sigue con «{precio} + IVA» y el total sale del servidor (`GET plans` ya lo entrega).
- **S6 · RN-02 dice «exportar todo»** y la respuesta nueva de la prueba solo dice «ver y descargar»: el texto se ajusta a lo que la pantalla ofrece hoy; la diferencia entre la Spec y el código queda como P2.

## 7. Preguntas abiertas
- P1 · ¿Se publican en `/terminos` (dev es público) los plazos comerciales de S2, que ningún código cumple y que ejecuta una persona, mientras el texto sea «Versión preliminar»? · **Bloquea:** no · **Se resuelve con:** issue #89 «Supuestos» (los da por propuestas por confirmar) y skill `reglas-proyecto` §Mensajes.
- P2 · RN-02 y RF-13 prometen exportar todo con la cuenta suspendida y los avisos `prueba_terminada` y `cuenta_suspendida` dicen «puedes ver y exportar tus datos», pero ninguna pantalla ofrece exportar (`GET org/export` solo en la API): ¿se construye la pantalla o se ajusta la Spec? · **Bloquea:** no · **Se resuelve con:** Spec RN-02 (§1.1), RF-13; `capabase_core/docs/PRIVACIDAD.md` §6.

## 8. Fuera de la Spec
- La frase sobre el sistema de gestión comercial en «Para qué los usamos»: el issue la deja al PR de #82 si ese aviso entra a `dev`; #82 no tiene spec en el repo y la Spec no la pide para esta pantalla. No entra.
- Llenar los datos legales y aprobar los textos (`preliminar: false`): decisión del responsable, con un abogado si quiere.

## Anexo A · contenido literal de `capausuario_nicho_juridico/lib/legal.ts`

Comando de C11 (desde la raíz del repo; sin salida = idénticos):

~~~bash
diff <(awk '/^```ts$/{f=1;next} /^```$/{f=0} f' .fabrica/tareas/89/01-spec.md) capausuario_nicho_juridico/lib/legal.ts
~~~

```ts
/**
 * Términos de servicio y política de privacidad del nicho jurídico (RF-55): propuesta completa, aún sin aprobar. Los
 * aprueba el responsable (con un abogado si quiere) cambiando `preliminar` a `false` y llenando los datos de la empresa,
 * que quedan en `______` (ADR-010). Al cambiar el texto, se sube `version` y se pone la fecha: cada persona acepta la
 * versión nueva la próxima vez que entra.
 *
 * Lo que dicen del tratamiento de datos sale de `capabase_core/docs/PRIVACIDAD.md` y del código; no nombran modelos ni
 * proveedores, salvo los que la persona elige conectar. Los precios y los límites no van aquí: viven en la consola.
 */
import type { PackLegal } from "@capabase/core";

const SIN_DATO = "______";

/** Los datos de quien presta el servicio: van en los dos textos y quedan en blanco hasta que el responsable los llene */
const DATOS_EMPRESA = [
  `Razón social: ${SIN_DATO}`,
  `RUT: ${SIN_DATO}`,
  `Domicilio: ${SIN_DATO}`,
  `Representante legal: ${SIN_DATO}`,
  `Correo de contacto: ${SIN_DATO}`,
];

export const TEXTOS_LEGALES: PackLegal = {
  version: "0.2",
  fecha: "2026-12-29",
  preliminar: true,
  terminos: [
    {
      titulo: "Quién presta el servicio",
      parrafos: [
        "Escritura en un clic es un servicio prestado por la siguiente empresa:",
        ...DATOS_EMPRESA,
        "En estos términos, «nosotros» es esa empresa y «tu estudio» es el estudio, la empresa o el abogado que contrata. Quien crea la cuenta declara que puede aceptar estos términos en nombre de su estudio.",
      ],
    },
    {
      titulo: "Qué es el servicio",
      parrafos: [
        "El servicio lee los documentos de cada operación que entrega tu estudio, te muestra los datos leídos para que los revises y, con tu aprobación, genera la escritura sobre la matriz de tu estudio. También compara el borrador que te devuelven con los datos aprobados y prepara el informe final de la operación.",
        "La lectura puede usar inteligencia artificial. Esa lectura solo propone datos: no redacta la escritura ni decide por ti. El texto sale de la matriz de tu estudio y se completa con los datos que tú confirmas.",
      ],
    },
    {
      titulo: "Qué no hace el servicio",
      parrafos: [
        "El servicio no presta asesoría legal, no estudia títulos, no reemplaza el criterio del abogado y no actúa ante notarías, conservadores ni otros organismos en nombre de tu estudio.",
        "La lectura automática puede equivocarse u omitir datos, sobre todo en documentos escaneados, incompletos o manuscritos. Por eso cada dato muestra de dónde salió y queda sujeto a tu revisión.",
      ],
    },
    {
      titulo: "Tu revisión y tu aprobación",
      parrafos: [
        "Tu estudio revisa y confirma los datos antes de generar un documento. Ningún documento se envía a un tercero sin que una persona de tu estudio lo confirme, y lo que no está en los documentos queda en blanco.",
        "El contenido final de cada escritura, y la decisión de usarla, firmarla o enviarla, corresponden al abogado que la revisa y la aprueba.",
      ],
    },
    {
      titulo: "Cuentas y accesos",
      parrafos: [
        "Cada persona entra con su propio correo, con contraseña o con su cuenta de Google. El administrador de tu estudio invita a las personas, define su rol y puede quitarles el acceso.",
        "Cuida tus datos de acceso y no los compartas. Puedes activar un segundo factor. Si crees que alguien más entró a tu cuenta, cambia la contraseña, cierra las demás sesiones desde la configuración y avísanos.",
      ],
    },
    {
      titulo: "Uso permitido",
      parrafos: [
        "Tu estudio se compromete a subir solo documentos que tiene derecho a usar y a respetar la ley, el secreto profesional y los derechos de las personas que aparecen en ellos.",
        "No está permitido intentar entrar a los datos de otro estudio, probar la seguridad sin nuestra autorización escrita, revender el acceso ni usar el servicio para fines ilícitos.",
      ],
    },
    {
      titulo: "Período de prueba",
      parrafos: [
        "Una cuenta nueva parte con 14 días de prueba gratuita. No pedimos tarjeta y la prueba no se convierte sola en un plan pagado.",
        "Al terminar la prueba, la cuenta queda en solo lectura: puedes ver y descargar tus operaciones y documentos, pero no crear ni generar otros hasta que elijas un plan. No borramos nada por el término de la prueba; sigue corriendo el plazo de conservación que eligió tu estudio.",
      ],
    },
    {
      titulo: "Planes, precios y pagos",
      parrafos: [
        "Los planes, con su precio mensual neto, su total con IVA y sus límites de operaciones y personas, se muestran en la página de planes. Antes de contratar ves el neto, el IVA y el total que se va a cobrar.",
        "El plan se paga por mes adelantado y se renueva cada mes hasta que lo canceles. El pago con tarjeta se hace en la página del procesador de pagos: no recibimos ni guardamos los datos de tu tarjeta. Si prefieres pagar por transferencia, escríbenos para coordinarlo. Cada pago tiene su factura.",
        "El límite de operaciones cuenta las que tu estudio crea en cada mes calendario; una operación ya procesada cuenta aunque después la borres. Al llegar al límite no cobramos de más: puedes esperar al mes siguiente o cambiar de plan. Algunas funciones, como el trabajo nocturno, no están incluidas en los planes ni en la prueba y se acuerdan aparte.",
        "Si cambiamos el precio de tu plan, te avisamos por correo con al menos 30 días de anticipación. El precio nuevo rige desde el período siguiente a ese aviso y puedes cancelar antes sin costo.",
      ],
    },
    {
      titulo: "Cambiar o cancelar tu plan",
      parrafos: [
        "Puedes cambiar o cancelar tu plan desde la configuración, sin multa ni explicación. El cambio de plan rige desde el próximo período y no se cobran diferencias. Para pasar a un plan con menos personas, primero quita las que sobran.",
        "La cancelación rige al terminar el período pagado: hasta ese día usas el servicio con normalidad y después la cuenta queda en solo lectura.",
      ],
    },
    {
      titulo: "Atraso en el pago",
      parrafos: [
        "Si no recibimos un pago, avisamos por correo a los administradores ese mismo día, a los 3 días y a los 7 días. Durante 10 días la cuenta sigue funcionando con normalidad.",
        "Si pasan esos 10 días sin pago, la cuenta queda suspendida en solo lectura: puedes ver y descargar tus operaciones y documentos, pero no crear ni generar otros. Se reactiva al recibir el pago. No borramos nada por falta de pago; sigue corriendo el plazo de conservación que eligió tu estudio.",
      ],
    },
    {
      titulo: "Devoluciones",
      parrafos: [
        "Si contrataste un plan por primera vez y te arrepientes, puedes pedir la devolución completa dentro de los 10 días siguientes al pago, siempre que tu estudio no haya creado operaciones desde ese pago.",
        "Devolvemos también los cobros duplicados o hechos por error y la parte del período en que el servicio no estuvo disponible por una causa nuestra. Fuera de esos casos y de los que fija la ley, un período ya iniciado no se devuelve.",
        "Pide la devolución al correo de contacto. La hacemos por el mismo medio de pago cuando es posible, a más tardar dentro de 45 días.",
      ],
    },
    {
      titulo: "Suspensión y término por nuestra parte",
      parrafos: [
        "Podemos suspender una cuenta por falta de pago, según lo indicado arriba, o por un uso que infrinja estos términos y ponga en riesgo a otras personas o al servicio. En ese segundo caso explicamos el motivo por correo, damos un plazo para corregirlo cuando la urgencia lo permite y levantamos la suspensión cuando se resuelve.",
        "Si dejamos de ofrecer el servicio, avisamos con al menos 60 días de anticipación para que descargues tus datos y devolvemos la parte no usada del período pagado.",
      ],
    },
    {
      titulo: "Baja de la cuenta",
      parrafos: [
        "Cancelar el plan no borra los datos. Para borrarlos, un administrador de tu estudio pide la baja al correo de contacto; confirmamos la solicitud con esa persona y la ejecutamos dentro de 10 días hábiles. Descarga antes lo que necesites: la baja no se puede deshacer.",
        "Si tienes un plan contratado, cancélalo antes de pedir la baja, para que no se genere otro cobro.",
        "La baja borra del servicio las personas, las operaciones, los documentos, las matrices y los ajustes de tu estudio. No borra los archivos que quedaron en tu propia carpeta de OneDrive o Google Drive: esos los administras tú. Lo que se conserva por un tiempo después de la baja está en la política de privacidad.",
      ],
    },
    {
      titulo: "Tus datos y tus documentos son tuyos",
      parrafos: [
        "Los documentos, las matrices y los datos que tu estudio sube o genera son de tu estudio o de sus clientes. Nos autorizas a tratarlos solo para prestar el servicio.",
        "Puedes descargar cada documento desde la aplicación y pedir al correo de contacto un archivo con todos los datos de tu estudio, sin costo. Lo entregamos dentro de 10 días hábiles a un administrador de la cuenta.",
        "La aplicación, su diseño y su código son nuestros o de quienes nos los licencian. Tu plan te da derecho a usarlos mientras esté vigente.",
      ],
    },
    {
      titulo: "Encargo de tratamiento de datos personales",
      parrafos: [
        "Tu estudio es el responsable de los datos personales que hay en sus documentos y nos encarga tratarlos. Esta sección es ese encargo por escrito.",
        "El objeto es prestar el servicio: guardar los documentos, leer sus datos, generar y comparar documentos, enviarlos cuando tú lo confirmas y dar soporte. Dura mientras exista la cuenta y hasta que se completen los borrados que describe la política de privacidad.",
        "Los datos son los que traen los documentos de una compraventa con financiamiento: identificación, contacto, estado civil y régimen matrimonial, situación económica y crédito, subsidio, y datos del inmueble. Corresponden a compradores, vendedores, sus cónyuges, representantes y otras personas que aparecen en esos documentos.",
        "Nos obligamos a tratarlos solo según tus instrucciones y para ese objeto, a guardar secreto sobre ellos incluso después de terminado el servicio, a aplicar las medidas de seguridad de la política de privacidad, a avisarte sin demora si una vulneración los afecta, a ayudarte a responder las solicitudes de las personas y a borrarlos o devolverlos al terminar.",
        "Tu estudio nos autoriza a encargar parte del tratamiento a las categorías de proveedores que indica la política de privacidad, solo para prestar el servicio, y seguimos respondiendo ante ti por ellos. Puedes pedir la lista vigente al correo de contacto. Si vamos a sumar o cambiar un proveedor que trate tus documentos, te avisamos con al menos 15 días de anticipación y puedes oponerte o cancelar.",
      ],
    },
    {
      titulo: "Confidencialidad y secreto profesional",
      parrafos: [
        "Sabemos que los documentos de tu estudio pueden estar protegidos por el secreto profesional. No los revelamos a terceros ni los revisamos por iniciativa propia; entramos solo si hace falta para darte soporte o si una autoridad competente lo ordena. En ese último caso te avisamos antes, salvo que la ley lo prohíba.",
        "Tu estudio decide qué documentos sube y, cuando corresponde, informa a sus clientes o les pide su autorización.",
      ],
    },
    {
      titulo: "Disponibilidad y responsabilidad",
      parrafos: [
        "Trabajamos para que el servicio esté disponible y resguardado, pero puede tener interrupciones por mantenciones, fallas o causas de terceros. Conserva en tu estudio los documentos originales y una copia de los que generes.",
        "Respondemos por los daños directos que cause nuestro incumplimiento. No respondemos por el contenido de un documento que tu estudio aprobó, por datos equivocados en los documentos que subió ni por fallas de servicios de terceros que tu estudio eligió conectar.",
        "Nuestra responsabilidad total se limita a lo que tu estudio pagó en los 12 meses anteriores al hecho o, si es mayor o estaba en prueba, a un mes del plan que tenía asignado. Este límite no se aplica en caso de dolo o culpa grave, ni a los derechos que la ley no permite limitar.",
      ],
    },
    {
      titulo: "Cambios a estos términos",
      parrafos: [
        "Si cambiamos estos términos o la política de privacidad, publicamos una versión nueva con su fecha y te pedimos aceptarla la próxima vez que entres. Si no estás de acuerdo, puedes cancelar tu plan y pedir tus datos y la baja.",
      ],
    },
    {
      titulo: "Ley aplicable y contacto",
      parrafos: [
        "Estos términos se rigen por la ley chilena. Nada de lo que dicen limita los derechos irrenunciables de tu estudio, incluidos los que la ley da a las micro y pequeñas empresas cuando contratan un servicio.",
        "Si hay un problema, escríbenos primero al correo de contacto para resolverlo. Si no llegamos a acuerdo, conocen los tribunales ordinarios de nuestro domicilio, salvo que la ley te permita elegir otro.",
      ],
    },
  ],
  privacidad: [
    {
      titulo: "Quién trata tus datos",
      parrafos: [
        "Tu estudio decide qué documentos sube, quién tiene acceso y cuánto tiempo se conservan: es el responsable de los datos personales que hay en ellos. Quien presta el servicio los trata por encargo de tu estudio:",
        ...DATOS_EMPRESA,
        "Esa misma empresa es responsable de los datos que usa por cuenta propia: los de las cuentas y accesos, los de facturación y los mensajes de contacto.",
      ],
    },
    {
      titulo: "Qué datos guardamos",
      parrafos: [
        "De las personas de tu estudio: nombre, correo, rol, fecha de alta y último ingreso, sus preferencias de avisos y la versión de estos textos que aceptaron. La contraseña se guarda solo como una huella irreversible. Si entran con Google, guardamos el identificador de esa cuenta; si activan el segundo factor, su clave cifrada.",
        "De cada operación: los documentos que se suben o que la app toma de la carpeta que tu estudio conecta, el texto y los datos leídos con su origen, las correcciones de la revisión, los documentos generados y el registro de quién hizo qué, incluidos los accesos a cada documento.",
        "Esos documentos pueden tener datos de compradores, vendedores, sus cónyuges y representantes: identificación, contacto, estado civil, situación económica, crédito, subsidio y datos del inmueble. Los recibimos de tu estudio o de quien tu estudio autoriza a enviarlos.",
        "De los correos que tu estudio reenvía a su dirección de entrada: el remitente, el asunto, la fecha y el archivo adjunto. No guardamos el texto del correo y nunca entramos a tu casilla.",
        "De cada ingreso: la fecha, la dirección IP y un resumen del dispositivo.",
        "De la facturación: razón social, RUT, giro, dirección y correo de facturación, tu plan, los pagos y sus facturas. Nunca los datos de tu tarjeta.",
        "De quien escribe desde la página de contacto: nombre, correo, empresa, teléfono si lo deja y el mensaje.",
      ],
    },
    {
      titulo: "Para qué los usamos",
      parrafos: [
        "Los documentos y sus datos, solo para prestar el servicio que tu estudio contrató: leerlos, generar y comparar documentos, enviarlos cuando tú lo confirmas y dar soporte. No los vendemos, no los usamos para publicidad ni para entrenar sistemas de inteligencia artificial.",
        "Los datos de cuentas, ingresos y facturación, para dar acceso, avisarte de lo que pasa en tu cuenta, cobrar tu plan, cumplir la ley y cuidar la seguridad del servicio. Los mensajes de contacto, para responderlos.",
        "Tratamos los documentos por el encargo de tu estudio; los datos de cuentas, ingresos y facturación, para cumplir el contrato y nuestras obligaciones legales; y los mensajes de contacto, porque quien escribe nos pide una respuesta. La aplicación no toma decisiones automáticas sobre las personas.",
      ],
    },
    {
      titulo: "Quién más los procesa",
      parrafos: [
        "Usamos proveedores que tratan datos por nuestra cuenta y solo para prestar el servicio: el alojamiento de la aplicación, su base de datos y sus archivos; la lectura automática, que recibe el texto o la imagen de los documentos de cada operación cuando está activada; el envío y la recepción de correos; el procesador de pagos, cuando pagas tu plan; y el registro de errores, que recibe datos técnicos de la falla, sin el contenido de tus documentos.",
        "También intervienen los servicios que tú eliges: Google, si entras con esa cuenta, y OneDrive o Google Drive, si tu estudio conecta su carpeta. Ahí rigen las condiciones que tienes con ellos. Ninguno recibe tu contraseña.",
        "Fuera de eso, un tercero recibe un documento solo si una persona de tu estudio confirma el envío. Quien tiene un enlace de seguimiento ve el nombre de tu estudio, el código de la operación, su etapa y sus fechas, no los documentos; el enlace vence a los 90 días y puedes anularlo antes.",
      ],
    },
    {
      titulo: "Datos fuera de Chile",
      parrafos: [
        "El servicio y sus archivos se alojan en Estados Unidos, y algunos de los proveedores indicados pueden tratar datos en otros países. Esos países pueden tener reglas de protección de datos distintas de las chilenas.",
        "Al usar el servicio, tu estudio nos instruye a tratar los datos en esos lugares para prestarlo. Puedes pedir al correo de contacto la lista vigente de proveedores, con su país y sus condiciones de resguardo.",
      ],
    },
    {
      titulo: "Cómo los protegemos",
      parrafos: [
        "Los datos de cada estudio están separados de los demás. La conexión con la aplicación va cifrada, el acceso depende del rol de cada persona, los intentos de ingreso repetidos se bloquean y cada persona puede activar un segundo factor. La bitácora registra las acciones de tu estudio y los accesos a los documentos.",
        "Si nuestro soporte necesita entrar a la cuenta de tu estudio, lo hace en solo lectura, en sesiones de hasta 30 minutos y con un motivo escrito, que queda en tu bitácora y se avisa a los administradores.",
        "Hacemos un respaldo diario de la base de datos. Ese respaldo no incluye los archivos, así que conserva los originales en tu estudio.",
        "Ningún sistema es infalible. Si una vulneración afecta tus datos, avisamos sin demora a los administradores de tu estudio qué pasó, qué datos alcanzó y qué medidas tomamos.",
      ],
    },
    {
      titulo: "Cuánto tiempo los guardamos",
      parrafos: [
        "Las operaciones, con sus documentos, se conservan el plazo que elige el administrador de tu estudio: 24 meses si no lo cambia, contados desde la última modificación de cada operación. Al vencer, se borran con los archivos que la app guardó en tu carpeta o, si así lo elige, se anonimizan y se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa. También puede elegir conservarlas sin plazo.",
        "En tu carpeta de OneDrive o Google Drive, al vencer el plazo o al borrar una operación, se borran solo los archivos que la app creó y que nadie cambió, mientras siga conectada; los demás los administras tú.",
        "La bitácora de tu estudio se guarda un año, y los accesos a un documento, mientras exista su operación. Los ingresos, hasta 30 días después de que vence la sesión. Los correos recibidos que nadie asocia a una operación, 30 días. Los mensajes de contacto, doce meses. Los cobros y sus facturas, el tiempo que exige la ley tributaria.",
        "Los respaldos de la base de datos se reemplazan de forma escalonada: un dato borrado deja de estar en ellos en unas 8 semanas.",
      ],
    },
    {
      titulo: "Qué pasa si das de baja la cuenta",
      parrafos: [
        "La baja borra del servicio las personas, las operaciones, los documentos, los correos recibidos, las matrices, la bitácora y los ajustes de tu estudio.",
        "Quedan por un tiempo los respaldos, hasta que se reemplazan; los cobros y sus facturas, por obligación tributaria; y el registro de las acciones de nuestro equipo sobre la cuenta, que no lleva nombres ni correos de las personas de tu estudio.",
        "La baja no borra los archivos que la app dejó en tu carpeta de OneDrive o Google Drive: quedan ahí y los administras tú. Si quieres que se borren, elimina las operaciones antes de pedir la baja, con la cuenta activa y la carpeta conectada. Para quitar el permiso de acceso, hazlo también en la configuración de esa cuenta.",
      ],
    },
    {
      titulo: "Tus derechos",
      parrafos: [
        "Puedes pedir, sin costo, saber qué datos tuyos tenemos, corregirlos, eliminarlos, bloquearlos o recibir una copia, y oponerte a un uso, en los casos y con los límites que fija la ley. Escribe al correo de contacto; podemos pedirte acreditar tu identidad y respondemos dentro del plazo legal.",
        "Si tus datos aparecen en los documentos de un estudio, dirígete a ese estudio, que es el responsable. Si nos escribes a nosotros, le enviamos tu solicitud y lo ayudamos a responderla.",
        "El administrador de tu estudio puede descargar los documentos desde la aplicación y pedir al correo de contacto un archivo con todos los datos del estudio o la baja de la cuenta.",
        "Si no respondemos o no estás de acuerdo con la respuesta, puedes reclamar ante los tribunales y, cuando entre en funciones, ante la Agencia de Protección de Datos Personales.",
      ],
    },
    {
      titulo: "Cookies",
      parrafos: ["Usamos solo las cookies necesarias para mantener tu sesión abierta y completar tu ingreso. No usamos cookies de publicidad ni de seguimiento."],
    },
    {
      titulo: "Cambios a esta política",
      parrafos: [
        "Si cambiamos esta política, publicamos una versión nueva con su fecha y te pedimos aceptarla la próxima vez que entres.",
      ],
    },
  ],
};
```
