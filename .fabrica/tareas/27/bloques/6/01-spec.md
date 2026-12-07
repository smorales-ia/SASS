# Spec · bloque 6/9 · avisos y franjas (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-40 · C1». -->

- **Bloque:** 6/9 · **RF:** RF-40 · **Base:** no

---

<!-- 01-spec-RF-40.md -->
# Spec · tarea 27 · Tanda C · RF-40 · Avisos y franjas

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 (tanda, bloque 6/9 «avisos y franjas», RF-40)
- **Rehecha con las Respuestas** de smorales-ia (`issue.md` §Respuestas, 06-12): RF-40 · P1 y P2; RF-34 · P1; RF-39 · P2;
  INT-1 · P2 y P3. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
Toda persona con sesión en un nicho ve en la barra la campana con su contador de avisos sin leer y una lista breve, puede
abrir el centro de avisos `/avisos` para marcar uno o todos como leídos, y ve arriba del contenido las franjas del estado
de su cuenta (prueba, pago pendiente, suspendida, correo sin verificar, sesión de soporte y cuota desde el 80 %). Las piezas
viven en `@capabase/estructura`, adaptadas de `v0/avisos` y conectadas al SDK del núcleo: el servidor decide qué franjas van
y con qué texto, y la interfaz las muestra.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-40** (campana con contador y lista breve, página de avisos con marcar leído y marcar todo, franjas de
  cuenta con los seis tipos, «según `v0/avisos`»). Leída por el mapa (fila RF-40 → línea 141, §1.9). Sin ⚠ en el mapa.
- Spec §1.7 · **RF-25** (canal app: `GET notifications` con contador de no leídos, `POST notifications/:id/read`,
  `POST notifications/read-all`). Spec §1.4 · **RF-11** (`GET account` entrega «las franjas que corresponde mostrar»),
  **RF-12** (trabajos del mes calendario de America/Santiago; crear responde 402 desde el límite), **RF-13** (texto de la
  cuenta suspendida). Spec §1.5 · **RF-17** (franja de soporte). Spec §1.3 · **RF-06** (`POST auth/verify/resend`, uno cada
  60 s). Spec §1.4 · **RF-10** (escribe «1.000» con punto de miles; plan `empresa` con 1.000 trabajos al mes).
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin «!» ni nombres de modelos o proveedores de IA). RN-02 (la
  cuenta suspendida conserva lectura).
- Spec §1.9 · **RF-34** (primitivas con variables de tema; móvil a 375 px; sin lo simulado de v0) y **RF-35** (montaje: los
  nichos importan `CampanaAvisos` y `FranjaCuenta` de `@capabase/estructura/marco` y muestran
  `@capabase/estructura/rutas/avisos` en `/avisos`). ADR-034 (pantallas comunes en el paquete) · ADR-045 (sin términos de rubro).
- **Respuestas** (`issue.md` §Respuestas):
  - **RF-40 · P1** (`issue.md:42`): bajo el 100 % se acepta el texto de la franja de cuota de la spec anterior tal cual; al
    100 %, «Llegaste al límite de {limite} trabajos de este mes. Podrás iniciar trabajos nuevos el 1 de {mes} o al cambiar
    de plan.» con «Ver planes»; con la cuenta suspendida no sale la franja de cuota (manda la de suspensión). Cambian C1, C2 y C17.
  - **RF-40 · P2** (`issue.md:43`): pulsar un aviso solo lo marca leído; el enlace en `GET notifications` va a un issue de
    seguimiento del núcleo (RF-25).
  - **RF-34 · P1** (`issue.md:23`): además de las 10 variables de RF-34 se permiten `--primary-foreground`,
    `--card-foreground`, `--muted-foreground`, `--input` y `--ring`; siguen fuera `--destructive-foreground`,
    `--warning-foreground`, `--success-foreground`, `--popover`, `--accent` y `--secondary`. Texto sobre `--destructive`:
    `text-background`.
  - **RF-39 · P2** (`issue.md:40`): la franja de `pago_pendiente` dice qué pasó y enlaza a Plan; «Actualizar medio de pago»
    como función va a un issue de seguimiento del núcleo (ver §7 P1 sobre la etiqueta).
  - **INT-1 · P2** (`issue.md:52`): `jsdom`, `@testing-library/react` y `@testing-library/user-event` los suma el bloque 1.
  - **INT-1 · P3** (`issue.md:53`): lo compartido entre pantallas en `src/comun/` y los formatos en `src/lib/formato.ts`; el
    primer bloque que los necesita los crea y los siguientes los reutilizan.
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §6 (franja «Confirma tu correo» con «Reenviar», máximo 1 cada
  60 s), §7.2 (franja por estado), §7.3 (franjas de uso al 80 % y al 100 %), §10 (canal app: campana con contador y página),
  §13.2 (piezas del marco). No es la Spec: detalle donde la Spec delega.
- **Fuente visual** (Spec RF-40 «según `v0/avisos`»): `capa_estructura_sass/v0/avisos/components/estructura/avisos/`
  (`campana-avisos.tsx`, `pagina-avisos.tsx`, `franja-cuenta.tsx`, `use-abrir-aviso.ts`),
  `…/compartido/use-accion.ts` y `lib/formato.ts`. Los textos literales de los criterios salen de esos archivos, salvo
  donde se cita otra fuente.
- **Specs hermanas de esta tanda** (lo que dejan a RF-40, comprobado con Grep `RF-40` y `→ #27`): **RF-36** §3 NO deja «la
  franja "Confirma tu correo" con "Reenviar" dentro de la app» y crea `api.resendVerification()` y `src/comun/`
  (`use-accion.ts`, `piezas.tsx` con `BotonAccion` y `MensajeError`); **RF-38** §3 NO deja campana, centro de avisos y
  franjas, y crea `api.account()`, `src/comun/estados-lista.tsx` y `src/lib/formato.ts`; **RF-39** §3 NO deja
  `<FranjaCuenta/>`, la franja de `pago_pendiente` que enlaza a Plan y la franja de cuota; **RF-41** §3 NO deja la franja
  «Sesión de soporte de…»; **RF-35** fija los puntos de montaje (`src/marco/campana-avisos.tsx`, `src/marco/franja-cuenta.tsx`,
  `src/rutas/avisos.tsx`, su S1 y S2); **RF-34** suma `jsdom` y Testing Library (Respuesta INT-1 · P2). La spec RF-11 de la
  tanda #18 dejó fuera la franja `cuota` «sin texto en la Spec ni en el diseño» (su S8).
- **Código medido (FA-48), 07-dic-2026:** `capa_estructura_sass/src/` no existe (lo crea el bloque 1). El núcleo responde
  `GET account` (`capabase_core/src/api/handler.ts:207`) y las tres rutas de avisos (`handler.ts:235-237`;
  `capabase_core/src/avisos/avisos.ts:305-325` devuelve `{ items, unread }` con `id, evento, estado, asunto, cuerpo,
  creado`, sin enlace). `capabase_core/src/plataforma/cuenta.ts:44-50` arma `prueba`, `pago_pendiente` («No pudimos cobrar
  tu plan», acción «Actualizar medio de pago» → `/configuracion/plan`), `suspendida`, `correo_sin_verificar` (sin acción) y
  `soporte`, **pero no `cuota`**; `Franja["tipo"]` (`capabase_core/src/types.ts:615-619`) no la incluye. El límite se
  alcanza con `trabajosDelMes >= trabajosMes` (`plataforma/limites.ts:51`), y `santiagoMonth` y los nombres de mes viven en
  `capabase_core/src/util/chile.ts:272,300`. El SDK (`capabase_core/src/client.ts:79-193`) no tiene métodos de avisos ni
  `account`. Reenviar antes de 60 s responde 429 «Demasiados intentos. Espera unos minutos y vuelve a intentar.»
  (`capabase_core/src/cuentas/verificacion.ts:17,68`). Una sesión de soporte responde 403 «Tu rol no permite esta acción» a
  todo lo que no es GET (`handler.ts:471`). En `v0/avisos`, la acción de la franja suspendida usa
  `text-destructive-foreground` (`franja-cuenta.tsx:36`).
- RO: ninguna RO del brain aplica a este requisito.

## 3. Alcance
**SÍ**
- **Núcleo · franja `cuota`** en `GET account`, solo si el plan tiene límite de trabajos y la cuenta **no** está
  `suspendida` (Respuesta RF-40 · P1):
  - desde el 80 % y bajo el límite (`uso × 100 ≥ límite × 80` y `uso < límite`): «Usaste {usados} de {limite} trabajos de
    este mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de {mes}.»;
  - en el límite o sobre él (`uso ≥ límite`, S2): «Llegaste al límite de {limite} trabajos de este mes. Podrás iniciar
    trabajos nuevos el 1 de {mes} o al cambiar de plan.»;
  - en los dos casos con la acción «Ver planes» → `/configuracion/plan`; {mes} = el mes siguiente al mes calendario de
    America/Santiago, en minúscula; los números con punto de miles (S1).
  - Va después de la franja del estado (`prueba` o `pago_pendiente`) y antes de `correo_sin_verificar` y `soporte`.
    `Franja["tipo"]` suma `"cuota"`.
- **SDK** (`capabase_core/src/client.ts`): `notifications()` → `GET /notifications` (`{ items, unread }`),
  `readNotification(id)` → `POST /notifications/<id con encodeURIComponent>/read`, `readAllNotifications()` →
  `POST /notifications/read-all`; el tipo del aviso de la app exportado por `client-types`. `account()` (bloque 4) y
  `resendVerification()` (bloque 2) se reutilizan; si al construir faltan, se agregan aquí una sola vez.
- **Componentes por props** en `capa_estructura_sass/src/avisos/`, adaptados de `v0/avisos` (mismos textos, primitivas de
  `src/ui/`): `CampanaAvisos` (insignia con «9+» sobre 9, panel con los 5 más recientes, «Marcar todo como leído», «Ver
  todos»), `PaginaAvisos` (resumen, filtro «Todos» / «Sin leer», grupos por día, marcar leído y marcar todo) y
  `FranjaCuenta` (una fila por franja; la de soporte fija arriba; acción como enlace cuando la franja trae `accion`).
- **Contenedores** que llaman al SDK, en los puntos de montaje de RF-35 y sin props: `src/marco/campana-avisos.tsx`
  (carga los avisos al montar y otra vez al abrir el panel), `src/marco/franja-cuenta.tsx` (carga `GET account` al montar)
  y `src/rutas/avisos.tsx` (página `/avisos`). El aviso del núcleo se muestra con `asunto` como título, `cuerpo` como texto,
  `creado` como fecha y leído = `estado === "leido"`. Pulsar un aviso solo lo marca leído, sin navegar (Respuesta RF-40 · P2).
- **Franja de correo sin verificar con «Reenviar»** (dejada por RF-36): botón que llama a `api.resendVerification()`, con
  «Reenviando…» en vuelo y el resultado en la misma franja.
- Errores del núcleo tal como vienen (`ApiError.message`) con `role="alert"`; botón deshabilitado con gerundio mientras
  la acción está en vuelo y vuelta al texto inicial al terminar (Regla D).
- Colores solo con las variables permitidas (Respuesta RF-34 · P1): nada de `--destructive-foreground`,
  `--warning-foreground`, `--success-foreground`, `--popover`, `--accent` ni `--secondary`; texto sobre `--destructive` con
  `text-background` (la clase de `v0/avisos/…/franja-cuenta.tsx:36` se adapta). Ningún ancho mayor a 375 px fuera de un
  punto de quiebre; sin temporizadores de demostración.
- Lo compartido en una sola ubicación (Respuesta INT-1 · P3): `useAccion`, `BotonAccion`, `MensajeError` y los estados de
  lista se reutilizan de `src/comun/` (lo que falte se suma ahí, sin cambiar lo existente); `formatoFechaRelativa`,
  `formatoHora`, `claveDia` y `etiquetaDia` van en `src/lib/formato.ts` (se suman si faltan).

**NO**
- Montar las piezas en los nichos, los archivos de página de `/avisos`, el `matcher` y `@capabase/estructura/marco`
  (→ #27 RF-35, bloque 1 · Spec §1.9 RF-35). Este bloque solo cambia el cuerpo de los tres módulos, sin cambiar su ruta de
  archivo ni su nombre exportado.
- `capa_estructura_sass/package.json`, `pnpm-lock.yaml`, `vitest.config.ts` y las dependencias de prueba `jsdom` y Testing
  Library (→ #27 RF-34, bloque 1 · Spec §1.9 RF-34; Respuesta INT-1 · P2). Si faltan al construir, se anota como pendiente.
- Preferencias de avisos en `/configuracion/avisos` (→ #27 RF-38, bloque 4 · Spec §1.9 RF-38).
- La pantalla Plan, a la que llevan «Elegir plan», la acción de `pago_pendiente` y «Ver planes» (→ #27 RF-39, bloque 5 ·
  Spec §1.9 RF-39), y la pantalla `/acceso/verificar` (→ #27 RF-36, bloque 2 · Spec §1.9 RF-36).
- El registro de avisos de la consola `/plataforma` (→ #27 RF-41, bloque 7 · Spec §1.9 RF-41).
- Cambiar los textos o las acciones de las franjas que el núcleo ya arma (`prueba`, `pago_pendiente`, `suspendida`,
  `correo_sin_verificar`, `soporte`), ni agregarles acciones que el servidor no manda (los textos de `v0/avisos/lib/mock.ts`
  son de muestra). La etiqueta de `pago_pendiente` queda como está (§7 P1).
- «Actualizar medio de pago» como función (ruta o pantalla para cambiar la tarjeta): issue de seguimiento del núcleo
  (Respuesta RF-39 · P2).
- Enlace por aviso para navegar a su pantalla: issue de seguimiento del núcleo (Respuesta RF-40 · P2).
- Refresco periódico del contador, avisos emergentes de `sonner` de las demos y cualquier `setTimeout`/`setInterval`.
- Cambiar `capabase_core/src/avisos/**`, `src/api/**`, `src/engine/**`, `src/auth/**`, `src/cuentas/**`, `src/util/**` u
  otro archivo de `src/plataforma/` que no sea `cuenta.ts`.
- Copiar `lib/mock.ts`, `app/demo/**`, `use-avisos-demo.ts` o la marca de demostración de v0.
- Crear una segunda carpeta común (`src/componentes/comun/`) o copias de `useAccion` o de los formatos (Respuesta INT-1 · P3).
- Actualizar `capabase_core/docs/CONTRATO-UI.md` con los métodos nuevos (§8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/cuenta.ts` | modificar | franja `cuota` (§3, S1, S2), fuera de `suspendida` |
| `capabase_core/src/types.ts` | modificar | `"cuota"` en `Franja["tipo"]` |
| `capabase_core/src/client.ts` | modificar | `notifications`, `readNotification`, `readAllNotifications`; `account` y `resendVerification` solo si faltan |
| `capabase_core/src/client-types.ts` | modificar | exporta el tipo del aviso de la app (`AvisoApp`) |
| `capabase_core/test/cuenta-cuota.test.ts` | crear | C1–C3 |
| `capabase_core/test/client-avisos.test.ts` | crear | C4 (con `fetch` simulado) |
| `capa_estructura_sass/src/avisos/campana-avisos.tsx` | crear | `CampanaAvisos` por props (de v0) |
| `capa_estructura_sass/src/avisos/pagina-avisos.tsx` | crear | `PaginaAvisos` por props (de v0) |
| `capa_estructura_sass/src/avisos/franja-cuenta.tsx` | crear | `FranjaCuenta` por props (de v0) con el botón «Reenviar» |
| `capa_estructura_sass/src/avisos/use-abrir-aviso.ts` | crear | marcar leído al abrir un aviso (de v0, sin navegación) |
| `capa_estructura_sass/src/avisos/aviso-de-api.ts` | crear | aviso del núcleo → aviso de pantalla (§3) |
| `capa_estructura_sass/src/avisos/estilo.test.ts` | crear | C21 |
| `capa_estructura_sass/src/comun/use-accion.ts` | modificar | lo crea el bloque 2: se reutiliza; solo se suma lo que falte (`mensajeDeError`, limpiar el error), sin cambiar lo existente |
| `capa_estructura_sass/src/comun/piezas.tsx` | modificar | lo crea el bloque 2 (`BotonAccion`, `MensajeError`): se reutiliza; solo se suma lo que falte |
| `capa_estructura_sass/src/comun/estados-lista.tsx` | modificar | lo crea el bloque 4: se reutiliza para vacío y error con «Reintentar»; solo se suma lo que falte |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | lo crea el bloque 4: suma `formatoFechaRelativa`, `formatoHora`, `claveDia`, `etiquetaDia` (de v0) si faltan; si no existe, se crea |
| `capa_estructura_sass/src/marco/campana-avisos.tsx` | modificar | contenedor de la campana |
| `capa_estructura_sass/src/marco/franja-cuenta.tsx` | modificar | contenedor de las franjas |
| `capa_estructura_sass/src/rutas/avisos.tsx` | modificar | contenedor de la página `/avisos` |
| `capa_estructura_sass/src/marco/campana-avisos.test.tsx` | crear | C5–C11 |
| `capa_estructura_sass/src/rutas/avisos.test.tsx` | crear | C12–C16 |
| `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` | crear | C17–C20 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (RF-40; con varias RF en el bloque se citan «RF-40 · Cn»). Las pruebas del núcleo corren con
`pnpm --filter @capabase/core test`; las del paquete, con `pnpm --filter @capabase/estructura test`, en jsdom (primera línea
`// @vitest-environment jsdom`, con `@testing-library/react` y `@testing-library/user-event` del bloque 1), con
`@capabase/core/client` y `next/navigation` simulados y datos inventados. RN-06, los términos de rubro y lo simulado de v0
en todo `capa_estructura_sass/src/` ya los miden RF-34 · C18, C19 y C20.

- **C1** · Dado una empresa en estado `activa` con el plan `inicial` (límite 30 trabajos), el correo de la persona
  verificado, sin sesión de soporte, 24 trabajos creados en diciembre de 2026 y el reloj en `2026-12-15T15:00:00Z` ·
  Cuando la persona pide `GET /api/account` · Entonces responde 200 y `franjas` es exactamente
  `[{ "tipo": "cuota", "texto": "Usaste 24 de 30 trabajos de este mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de enero.", "accion": { "etiqueta": "Ver planes", "href": "/configuracion/plan" } }]`
  · **Respuesta:** issue.md §Respuestas RF-40 · P1 («bajo el 100 % se acepta S1 tal cual»)
  · **Verifica:** `capabase_core/test/cuenta-cuota.test.ts` › «C1 · franja de cuota al 80 %»
- **C2** · Dado el caso de C1 con estas variantes: (a) 23 trabajos; (b) 30 trabajos; (c) 35 trabajos; (d) plan `empresa`
  (límite 1000) y 800 trabajos; (e) plan `empresa` y 1000 trabajos; (f) un `planId` que ya no está en el catálogo
  (`limites: null`) y 40 trabajos; (g) 24 trabajos creados entre el 1 y el 30 de diciembre de 2026 (hora de Santiago) y el
  reloj en `2027-01-01T02:00:00Z` (31 de diciembre a las 23:00 en Santiago) · Cuando la persona pide `GET /api/account` en
  cada variante · Entonces en (a) y (f) no hay franja `cuota`; en (b) la franja `cuota` es exactamente
  `{ "tipo": "cuota", "texto": "Llegaste al límite de 30 trabajos de este mes. Podrás iniciar trabajos nuevos el 1 de enero o al cambiar de plan.", "accion": { "etiqueta": "Ver planes", "href": "/configuracion/plan" } }`;
  en (c) su texto es el mismo de (b); en (d) su texto empieza con «Usaste 800 de 1.000 trabajos de este mes.»; en (e) su
  texto es «Llegaste al límite de 1.000 trabajos de este mes. Podrás iniciar trabajos nuevos el 1 de enero o al cambiar de
  plan.»; y en (g) su texto es el de C1 (termina en «hasta el 1 de enero.»)
  · **Respuesta:** issue.md §Respuestas RF-40 · P1 («Al 100 %: "Llegaste al límite de {limite} trabajos de este mes. Podrás iniciar trabajos nuevos el 1 de {mes} o al cambiar de plan."»)
  · **Verifica:** `capabase_core/test/cuenta-cuota.test.ts` › «C2 · bordes y textos de la franja de cuota»
- **C3** · Dado el reloj en `2026-12-15T15:00:00Z` y tres empresas: (a) en `prueba` (plan `profesional`, límite 150) con 120
  trabajos del mes y la persona con `correoVerificado: false`; (b) en `pago_pendiente` (plan `inicial`) con 30 trabajos del
  mes; (c) en `suspendida` con `suspendidaPor: "operador"` (plan `inicial`) con 30 trabajos del mes · Cuando la persona de
  cada una pide `GET /api/account` · Entonces los `tipo` de `franjas`, en orden, son (a) `["prueba", "cuota",
  "correo_sin_verificar"]`, (b) `["pago_pendiente", "cuota"]` y (c) `["suspendida"]`; las franjas `prueba`,
  `pago_pendiente` y `suspendida` tienen el mismo `texto` y la misma `accion` (o su ausencia) que antes del cambio
  (`cuenta.ts:45-47`)
  · **Respuesta:** issue.md §Respuestas RF-40 · P1 («Con la cuenta suspendida no sale la franja de cuota: manda la de suspensión»)
  · **Verifica:** `capabase_core/test/cuenta-cuota.test.ts` › «C3 · orden de las franjas y cuenta suspendida»
- **C4** · Dado `fetch` simulado que responde 200 con `{"items":[],"unread":0}` o `{"ok":true}` · Cuando se llaman
  `api.notifications()`, `api.readNotification("a/1")` y `api.readAllNotifications()` · Entonces `fetch` recibe, en ese
  orden, `GET /api/notifications`, `POST /api/notifications/a%2F1/read` y `POST /api/notifications/read-all`, los tres con
  `credentials: "same-origin"`; con `fetch` que responde 403 `{"error":"Tu rol no permite esta acción"}`,
  `api.readAllNotifications()` rechaza con un `ApiError` de `status` 403 y ese `message` literal; y el texto de
  `capabase_core/src/client.ts` contiene una sola vez cada uno de `"/notifications"`, `"/notifications/read-all"`,
  `"/account"` y `"/auth/verify/resend"` (sin métodos duplicados entre bloques)
  · **Verifica:** `capabase_core/test/client-avisos.test.ts` › «C4 · métodos de avisos del SDK»
- **C5** · Dado `api.notifications` que resuelve `unread: 12` (12 avisos sin leer), `unread: 3` o `unread: 0` · Cuando se
  monta `<CampanaAvisos />` de `@capabase/estructura/marco` · Entonces el botón tiene `aria-label` «Avisos, 12 sin leer» y
  la insignia dice «9+»; con 3, «Avisos, 3 sin leer» y la insignia dice «3»; con 0, «Avisos, 0 sin leer» y no hay insignia
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C5 · contador de la campana»
- **C6** · Dado `api.notifications` con 7 avisos de asunto «Aviso 1» … «Aviso 7» (`creado` creciente, el 7 el más
  nuevo), con «Aviso 7» y «Aviso 6» en estado `enviado` y el resto `leido` · Cuando la persona hace clic en la campana ·
  Entonces el panel muestra el título «Avisos», exactamente 5 avisos en el orden «Aviso 7», «Aviso 6», «Aviso 5», «Aviso 4»,
  «Aviso 3», cada uno con su `cuerpo`; solo los dos primeros llevan el texto «(sin leer)»; hay un enlace «Ver todos» con
  `href="/avisos"`; y `api.notifications` se llamó dos veces (al montar y al abrir)
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C6 · lista breve de los 5 más recientes»
- **C7** · Dado `api.notifications` que resuelve `{ items: [], unread: 0 }` · Cuando abre el panel · Entonces se ve «No
  tienes avisos» y «Aquí verás cuando termine un trabajo o cambie algo en tu empresa.», y el botón «Marcar todo como
  leído» está deshabilitado
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C7 · campana sin avisos»
- **C8** · Dado el panel abierto con `unread: 2` y `api.readAllNotifications` pendiente · Cuando hace clic en «Marcar todo
  como leído» · Entonces mientras la promesa está pendiente el botón dice «Marcando…» y está deshabilitado;
  `api.readAllNotifications` se llamó una vez; al resolver no hay insignia, el `aria-label` es «Avisos, 0 sin leer», ningún
  aviso lleva «(sin leer)» y el botón vuelve a decir «Marcar todo como leído», deshabilitado
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C8 · marcar todo desde la campana»
- **C9** · Dado el panel de C8 y `api.readAllNotifications` que rechaza `ApiError(403, "Tu rol no permite esta acción")`
  · Cuando hace clic en «Marcar todo como leído» · Entonces un elemento `role="alert"` del panel muestra «Tu rol no permite
  esta acción», la insignia sigue en «2» y el botón vuelve a «Marcar todo como leído» habilitado
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C9 · error al marcar todo»
- **C10** · Dado el panel de C6 · Cuando hace clic en «Aviso 7» (sin leer) · Entonces `api.readNotification` se llamó una
  vez con el `id` de «Aviso 7»; `push` y `replace` de `next/navigation` se llamaron 0 veces y `window.location.href` no
  cambió; al resolver, «Aviso 7» ya no lleva «(sin leer)» y el `aria-label` pasa a «Avisos, 1 sin leer»; con
  `api.readNotification` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de
  nuevo.")`, bajo «Aviso 7» aparece un `role="alert"` con ese texto literal y el contador sigue en 2
  · **Respuesta:** issue.md §Respuestas RF-40 · P2 («solo marca leído al pulsar»)
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C10 · marcar leído un aviso»
- **C11** · Dado `api.notifications` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e
  inténtalo de nuevo.")` · Cuando abre el panel y hace clic en «Reintentar» con la siguiente llamada pendiente · Entonces
  antes del clic el panel muestra ese texto literal con `role="alert"` y el botón «Reintentar»; en vuelo el botón dice
  «Reintentando…» y está deshabilitado; al resolver con un aviso «Aviso 1» la lista lo muestra
  · **Verifica:** `capa_estructura_sass/src/marco/campana-avisos.test.tsx` › «C11 · error al cargar y reintentar»
- **C12** · Dado el reloj en `2026-12-06T15:00:00Z` y `api.notifications` con 3 avisos: «Aviso A» (`enviado`, creado
  `2026-12-06T13:00:00Z`), «Aviso B» (`enviado`, `2026-12-06T12:00:00Z`) y «Aviso C» (`leido`, `2026-12-05T15:00:00Z`) ·
  Cuando se monta el `default` de `@capabase/estructura/rutas/avisos` · Entonces mientras la carga está pendiente se ve
  «Cargando tus avisos…» y un elemento con `aria-busy="true"`; al resolver se ve el `h1` «Avisos», «Tienes 2 avisos sin
  leer.», las opciones «Todos» y «Sin leer (2)», el encabezado «Hoy» sobre A y B y el encabezado «Ayer» sobre C
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C12 · página de avisos con datos»
- **C13** · Dado la página de C12 · Cuando hace clic en «Sin leer (2)» · Entonces se ven A y B y no C; y con los 3 avisos
  en `leido`, al elegir «Sin leer» se ven «No tienes avisos sin leer», «Ya revisaste todo. Puedes ver los avisos anteriores
  en Todos.» y un botón «Ver todos» que, al pulsarlo, vuelve a mostrar los 3
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C13 · filtro sin leer»
- **C14** · Dado la página de C12 · Cuando hace clic en «Aviso A» · Entonces `api.readNotification` se llamó una vez con
  su `id`, `push` y `replace` de `next/navigation` se llamaron 0 veces y al resolver se ve «Tienes 1 aviso sin leer.»; al
  marcar también «Aviso B», «Estás al día.»; con `api.readNotification` que rechaza `ApiError(403, "Tu rol no permite esta
  acción")`, bajo «Aviso A» aparece un `role="alert"` con ese texto y sigue «Tienes 2 avisos sin leer.»
  · **Respuesta:** issue.md §Respuestas RF-40 · P2
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C14 · marcar leído en la página»
- **C15** · Dado la página de C12 y `api.readAllNotifications` pendiente · Cuando hace clic en «Marcar todo como leído» ·
  Entonces en vuelo el botón dice «Marcando…» y está deshabilitado; al resolver se ve «Estás al día.» y el botón vuelve a
  «Marcar todo como leído», deshabilitado; con `api.readAllNotifications` que rechaza `ApiError(403, "Tu rol no permite
  esta acción")`, un `role="alert"` muestra ese texto y el botón queda habilitado
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C15 · marcar todo en la página»
- **C16** · Dado `api.notifications` que resuelve `{ items: [], unread: 0 }` · Cuando se monta la página · Entonces se ven
  «No tienes avisos» y «Aquí verás cuando termine un trabajo, se una un miembro o cambie algo en tu cuenta.»; y con
  `api.notifications` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de
  nuevo.")`, se ven «No pudimos cargar tus avisos», ese texto literal con `role="alert"` y el botón «Reintentar», que al
  pulsarlo llama otra vez a `api.notifications`
  · **Verifica:** `capa_estructura_sass/src/rutas/avisos.test.tsx` › «C16 · página vacía y error de carga»
- **C17** · Dado `api.account` que resuelve, en tres montajes distintos, las franjas que el núcleo arma tras este cambio:
  (a) `pago_pendiente` «No pudimos cobrar tu plan» (acción «Actualizar medio de pago» → `/configuracion/plan`) y `cuota`
  «Llegaste al límite de 30 trabajos de este mes. Podrás iniciar trabajos nuevos el 1 de enero o al cambiar de plan.»
  (acción «Ver planes» → `/configuracion/plan`); (b) solo `suspendida` «Cuenta suspendida de prueba» (sin acción); (c) `prueba`
  «Te quedan 9 días de prueba» (acción «Elegir plan» → `/configuracion/plan`) y `cuota` «Usaste 24 de 30 trabajos de este
  mes. Al llegar al límite no podrás iniciar trabajos nuevos hasta el 1 de enero.» (acción «Ver planes») · Cuando se monta
  `<FranjaCuenta />` de `@capabase/estructura/marco` · Entonces dentro de una sección con `aria-label` «Estado de tu cuenta»
  se ven los textos en ese orden; en (a) hay enlaces «Actualizar medio de pago» y «Ver planes», en (c) «Elegir plan» y «Ver
  planes», cada uno con `href="/configuracion/plan"`; en (b) no hay ningún enlace; y solo las franjas `pago_pendiente` (a) y
  `suspendida` (b) llevan el texto oculto «Importante: » (la de cuota no, aun al 100 %)
  · **Respuesta:** issue.md §Respuestas RF-40 · P1 (texto al 100 % y sin cuota en la suspendida) y RF-39 · P2 (la franja de `pago_pendiente` enlaza a Plan)
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C17 · franjas de estado de cuenta»
- **C18** · Dado `api.account` con `franjas` = `[soporte «Sesión de soporte de Operador Prueba · solo lectura · termina a
  las 15:30», prueba «Te quedan 9 días de prueba»]` · Cuando se monta `<FranjaCuenta />` · Entonces la franja de soporte
  queda fuera de la sección «Estado de tu cuenta», tiene `role="status"`, las clases `sticky` y `top-0`, y muestra su texto
  literal; la de prueba queda dentro de la sección
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C18 · franja de sesión de soporte»
- **C19** · Dado `api.account` que resuelve `franjas: []`, o que rechaza `ApiError(0, "No hay conexión con el servidor.
  Revisa tu conexión e inténtalo de nuevo.")` · Cuando se monta `<FranjaCuenta />` · Entonces el contenedor del render queda
  sin texto y sin ninguna `section`, enlace ni botón (la página sigue y nada se rompe)
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C19 · sin franjas o sin cuenta no se dibuja nada»
- **C20** · Dado `api.account` con la franja `correo_sin_verificar` «Confirma tu correo» (sin `accion`) y
  `api.resendVerification` pendiente · Cuando hace clic en el botón «Reenviar» de esa franja · Entonces en vuelo el botón
  dice «Reenviando…» y está deshabilitado; `api.resendVerification` se llamó una vez; al resolver aparece un
  `role="status"` con «Te enviamos un enlace nuevo. Revisa también la carpeta de spam.»; con `api.resendVerification` que
  rechaza `ApiError(429, "Demasiados intentos. Espera unos minutos y vuelve a intentar.")`, un `role="alert"` muestra ese
  texto literal y el botón vuelve a «Reenviar» habilitado
  · **Verifica:** `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` › «C20 · reenviar el enlace de confirmación»
- **C21** · Dado los archivos `*.ts` y `*.tsx` de `capa_estructura_sass/src/avisos/` más `src/marco/campana-avisos.tsx`,
  `src/marco/franja-cuenta.tsx` y `src/rutas/avisos.tsx`, sin los `*.test.*` · Cuando la prueba los recorre · Entonces
  ninguno tiene (a) un color literal, una utilidad de color de la paleta de Tailwind ni una variable de la lista cerrada de
  no permitidas, con las mismas reglas (a), (b) y (c) de RF-34 · C15 (por ejemplo, ningún `text-destructive-foreground`,
  `bg-white` ni `ring-accent`; `text-muted-foreground`, `text-primary-foreground`, `border-input` y `ring-ring` sí se
  permiten); (b) un ancho sin punto de quiebre mayor a 375 px, con la regla de RF-34 · C17; ni (c) `setTimeout(` o
  `setInterval(`. Hoy, sobre `capa_estructura_sass/v0/avisos/components/estructura/avisos/franja-cuenta.tsx`, la regla (a)
  encuentra `text-destructive-foreground` (línea 36): el v0 se adapta a `text-background`
  · **Respuesta:** issue.md §Respuestas RF-34 · P1
  · **Verifica:** `capa_estructura_sass/src/avisos/estilo.test.ts` › «C21 · avisos y franjas usan el tema, caben en 375 px y no simulan tiempos»
- **C22** · Dado el bloque construido · Cuando se corre
  `grep -rnE --exclude='*.test.ts' --exclude='*.test.tsx' "(function|const) (useAccion|BotonAccion|formatoFechaRelativa|formatoHora|claveDia|etiquetaDia)\b" capa_estructura_sass/src` ·
  Entonces cada uno de los seis nombres aparece en una sola línea; las de `useAccion` y `BotonAccion` están en archivos de
  `capa_estructura_sass/src/comun/` y las de los cuatro formatos en `capa_estructura_sass/src/lib/formato.ts`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** el comando y su salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura nueva en el núcleo: `cuenta.ts` solo lee (cuenta trabajos y arma la franja). Desde la
  interfaz, «marcar leído» y «marcar todo» cambian `estado` a `leido` en `avisos` por las rutas que ya existen (RF-25);
  no hay forma de volver a «sin leer» desde la app, sin efecto en correos ni cobros. «Reenviar» manda un correo real por la
  ruta que ya existe (RF-06, uno cada 60 s). Las pruebas usan el `fetch` y el SDK simulados; ningún envío real ni base de
  producción.
- **Riesgo de seguridad:** ninguna ruta nueva del handler. Una sesión de soporte (solo lectura) recibe 403 al marcar
  leído: la interfaz lo muestra (C9, C14, C15). El aviso del núcleo no trae enlace ni token. Nada de `.data/`, `.env*` ni
  `idea_base/`.
- **Nivel esperado: alto** (nunca auto-merge). Lo sube `capabase_core/src/plataforma/cuenta.ts` (`riesgo.reglas_proyecto`
  de `factory.config.json`: `capabase_core/src/plataforma/**`, «estado de cuenta de todos los SaaS»). El código del bloque
  pasa de 400 líneas (medio), sin cambiar el máximo. Lo subiría también tocar `package.json`, el lockfile o
  `capabase_core/src/api/**`, que este bloque excluye. La tanda ya sale alta por RF-35.
- **S1** · Formato de la franja `cuota`: {usados} y {limite} con punto de miles («1.000», como RF-10); {mes} = el mes
  siguiente al mes calendario de America/Santiago (RF-12, `santiagoMonth` de `util/chile.ts:300`), en minúscula, como en
  «1 de enero». Textos: Respuesta RF-40 · P1 (bajo el 100 %, el de la spec anterior, tomado de `v0/avisos/lib/mock.ts:52`;
  al 100 %, el literal de la respuesta). Acción y destino: «Ver planes» (respuesta) → `/configuracion/plan`, el de las demás
  franjas (`cuenta.ts:18`).
- **S2** · «Al 100 %» se lee como «en el límite o sobre él» (`uso ≥ límite`): es el mismo borde en que el núcleo deja de
  crear trabajos (`plataforma/limites.ts:51`, RF-12), y un uso mayor al límite pasa al bajar de plan a mitad de mes.
- **S3** · El botón «Reenviar» (diseño §6), «Reenviando…» (`v0/configuracion/…/seccion-perfil.tsx:135`) y el mensaje «Te
  enviamos un enlace nuevo. Revisa también la carpeta de spam.» (`v0/acceso/…/estado-verificacion.tsx:59`, el mismo que usa
  RF-36 · C21) son los textos de la franja de correo; «Confirma tu correo» sigue siendo el del servidor.
- **S4** · Lo que dejan los bloques anteriores: el bloque 1 deja `src/ui/`, los tres módulos de montaje con cuerpo
  provisorio (`01-spec-RF-35.md` S1) y las pruebas del paquete con jsdom y Testing Library (Respuesta INT-1 · P2); el bloque 2
  deja `src/comun/use-accion.ts`, `src/comun/piezas.tsx` y `api.resendVerification()` (`01-spec-RF-36.md` §4); el bloque 4
  deja `api.account()`, `src/comun/estados-lista.tsx` y `src/lib/formato.ts` (`01-spec-RF-38.md` §4). Si al construir un
  nombre o una ruta cambió, se usa el que dejó el bloque anterior y las filas de §4 se corrigen antes de construir.
- **S5** · Si `GET account` falla, `<FranjaCuenta />` no dibuja nada (C19): las franjas acompañan a la página y la vista v0
  no tiene estado de error. La campana y la página sí muestran el error (C11, C16).
- **S6** · El panel de la campana muestra los 5 más recientes (`v0/avisos/…/campana-avisos.tsx:34`) y el contador sale de
  `unread` de `GET notifications` (RF-25), no de contar la lista.
- **Aviso para INT-1:** C17 (b) mantiene la suspendida con «Importante: » y sin enlace, y C17 (c) la prueba con «Elegir
  plan», como cita `01-spec-INT-1.md` (versión previa) en su recorrido de estados; una cuenta suspendida ya no trae franja
  de cuota (C3).

## 7. Preguntas abiertas
- P1 · Con la cuenta en `pago_pendiente`, ¿la acción de la franja sigue diciendo «Actualizar medio de pago» (texto que el
  núcleo ya manda, `cuenta.ts:46`) aunque Plan no tenga todavía ese botón, o cambia a otra etiqueta que lleve a Plan? ·
  **Bloquea:** no (esta spec no cambia el texto del núcleo, §3 NO; otra etiqueta cambia solo `cuenta.ts:46` y el enlace de
  C17 (a)) · **Se resuelve con:** Respuesta RF-39 · P2 (la franja «dice qué pasó y enlaza a Plan»; la función va a un issue
  de seguimiento, no dice la etiqueta) y `01-spec-RF-39.md` §7 P1 (misma duda para el texto de la suspensión); respuesta de
  smorales-ia.

## 8. Fuera de la Spec
- Navegar desde un aviso a su pantalla (el componente de v0 lo admite con `href`): el núcleo no lo entrega; va a un issue
  de seguimiento del núcleo (Respuesta RF-40 · P2).
- «Actualizar medio de pago» como función: issue de seguimiento del núcleo (Respuesta RF-39 · P2).
- Actualizar el contador sin recargar la página (sondeo cada cierto tiempo): v0 lo simula con temporizadores; la Spec no
  lo pide. La campana recarga al abrir el panel.
- Las acciones de muestra de `v0/avisos/lib/mock.ts` («Pagar saldo» en la suspendida, «Reenviar enlace» como enlace) y sus
  textos largos con datos de ejemplo: las franjas muestran lo que manda el servidor.
- Documentar los métodos nuevos en `capabase_core/docs/CONTRATO-UI.md` (diseño §14): ningún requisito lo pide en RF-40.
