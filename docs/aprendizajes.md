# Bitácora de aprendizajes · Fabrica SaaS documental

Historia de los inconvenientes de cada tarea de la fábrica y de cada sesión manual. La escribe solo el bibliotecario en
su barrido (DF-012), por el carril registro, y **solo se agrega al final**: nunca se edita ni se borra una entrada. Es
historia, no fuente de un dato actual (para eso, `docs/brain/INDICE.md`). El conteo de cada lección vive en
`.fabrica/aprendizajes/registro.json`; aquí va el relato agrupado, una entrada por tarea, con su firma entre comillas
invertidas y la captura que la respalda (`<captura>:<id>`, bajo `.fabrica/tareas/<n>/aprendizajes/`).

Formato de cada entrada: `### AAAA-MM-DD — <título>` · **Contexto** · **Números** (de `recolectar-senales.mjs tarea`) ·
**Inconvenientes** (síntoma → causa → qué se hizo) · **Destino** (qué subió de escalón y adónde).

### 2026-12-05 — Tarea #18 · Tanda capa estructural A: base de cuentas y plataforma
**Contexto:** tanda de 8 bloques, riesgo alto, auditoría PASA. Primera tanda grande del núcleo (cuentas, operadores,
planes, límites, avisos).
**Números:** 1070 min (spec 494) · gate 10 verdes / 1 rojo · revisión 31 aprobado, 3 cambios, 1 omitida · otra vuelta
del aprobador 3 · retomas 1 · 1 relanzado · capturas 101 válidas, 2 inválidas (`03-constructor-bloque7-vuelta2`,
`04-probador-gate-bloque6-vuelta2`) · 31 «no encontrado».
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo`: la spec del bloque 4 cambió la forma de `app.team` y no listó
  `store-filtro.test.ts`; el gate quedó rojo en typecheck, test y build (`04-probador-gate-bloque4-vuelta1:probador-gate-01..03`,
  `02-probador-rojo-bloque4:probador-rojo-01`). Se arregló en la vuelta 2.
- `store/contrato-unico-insert-duplicado`: los tres stores no se comportan igual ante un `insert` con id repetido
  (`MemoryStore` sobrescribe); los contadores compartidos y la idempotencia se resolvieron a mano en cada módulo
  (`05-revisor-seguridad-bloque1-vuelta1:revisor-seguridad-01`, `03-constructor-bloque2-vuelta1:constructor-02`,
  `03-constructor-bloque3-vuelta1:constructor-02`).
- `api/cuerpo-sin-tope`: la subida de la factura no tenía tope de tamaño aunque el núcleo ya tiene `maxFileBytes`;
  costó la vuelta del bloque 7 (`05-revisor-codigo-bloque7-vuelta1:revisor-codigo-b7-01`,
  `05-revisor-seguridad-bloque7-vuelta1:revisor-seguridad-01`).
- `api/capa-servidor-sesion-y-rol` y `brain/regla-capa-servidor-ausente`: el revisor de seguridad buscó la regla de la
  capa de servidor en `docs/brain/reglas/` y no existe (solo `comandos.md`); revisó sesión, rol, CSRF y solo lectura
  con el código como única fuente (`05-revisor-seguridad-bloque1-vuelta1`, «no encontrado»).
- `brain/regla-d-ausente`: el revisor de UX cita §Mensajes y §Regla D de la skill `reglas-proyecto`, que no las trae
  (`05-revisor-ux-bloque4-vuelta2:revisor-ux-01`, se repite en el bloque 7).
- `factory/riesgo-avisos-sin-regla`: `capabase_core/src/avisos/**` (correos reales) y `src/store/**` (índices en
  producción) no tienen regla de riesgo en la config (`07-revisor-riesgo:revisor-riesgo-01..02`, severidad alta).
- `secretos/enlace-de-alta-en-log-consola`: RF-14 pide el enlace de alta en claro en el log y en el 201; choca con
  `stack-app` §Doppler («nunca se imprime un secreto») (`08-auditor-ciego:auditor-ciego-04`).
- Una vez cada una (detalle en el libro mayor): datos falsos del mapa de la Spec sobre RF-09 (`spec/mapa-rf-09`),
  restos de borrador en la Spec, sesión firmada que revivía al reactivar la cuenta (`api/sesion-firmada-invalida-al-cambiar-credencial`,
  arreglada en la vuelta 2), `GET health` que nombra al proveedor de IA (preexistente), duplicados de constantes y del
  día en Santiago (`duplicado/dia-en-santiago`), contrato de pruebas sin nombre en la spec.
**Destino:** 36 lecciones de fábrica o plataforma al buzón de salida; propuestas de reglas para la prueba previa
frágil, el contrato del store, el tope de cuerpo y la capa de servidor; secciones nuevas en `reglas-proyecto`.

### 2026-12-06 — Tarea #22 · Tanda capa estructural B: cobro, tareas y bienvenida
**Contexto:** tanda de 6 bloques, riesgo alto, auditoría PASA. Cobro con Mercado Pago, tareas diarias y bienvenida.
**Números:** 1373 min (gate 813) · gate 7 verdes / 3 rojos · revisión 13 aprobado, 1 cambios, 3 omitidas · otra vuelta
del aprobador 4 · retomas 1 · esperas 4 · capturas 67 válidas, 1 inválida (`03-constructor-bloque3-vuelta1`) · 20 «no
encontrado». Ojo: `recolectar-senales` da `vueltas: 1` aunque 4 bloques tuvieron 2 vueltas (lo cuenta `estado.json`).
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (2.ª tarea): un correo nuevo en el registro y rutas públicas nuevas
  rompieron pruebas de bloques cerrados que leían el correo por posición o fijaban la lista exacta de rutas; costó las
  vueltas de los bloques 1 y 5 (`06-aprobador-bloque1-vuelta1:aprobador-01..02`, `06-aprobador-bloque5-vuelta1:aprobador-01`,
  `04-probador-gate-bloque1-vuelta1:probador-gate-01`).
- `store/contrato-unico-insert-duplicado` (2.ª tarea): la spec dio por hecho que los tres stores lanzan «Duplicado»;
  `MemoryStore` sobrescribe (`03-constructor-bloque1-vuelta1:constructor-01`).
- `api/cuerpo-sin-tope` (2.ª tarea): la ruta pública del webhook de pago leía el cuerpo entero antes de validar la
  firma; costó la vuelta del bloque 2 (`05-revisor-seguridad-bloque2-vuelta1:revisor-seguridad-01`).
- `tests/cuerpo-latin1`: una prueba decodificó el cuerpo como latin1 y comparó con texto en español; costó la vuelta del
  bloque 3 (`04-probador-gate-bloque3-vuelta1:probador-gate-01`, `06-aprobador-bloque3-vuelta1:aprobador-01`).
- `api/health-espera-arranque`: el chequeo de salud pasó a esperar las tareas diarias del arranque (con llamadas al
  proveedor de pago); en producción el despliegue podría marcarse caído (`07-revisor-riesgo:revisor-riesgo-02`).
- `duplicado/dia-en-santiago` (2.ª tarea): la ayuda `diaEnSantiago` quedó copiada cuatro veces en el núcleo
  (`05-revisor-codigo-bloque5-vuelta2:revisor-codigo-01`).
- `brain/regla-capa-servidor-ausente` (2.ª tarea) y `factory/riesgo-avisos-sin-regla` (2.ª tarea, ahora también
  `bienvenida/**`): siguen sin regla del proyecto ni regla de riesgo.
- Contradicción de mismo nivel entre la spec de #18 (RF-25 S4) y la Respuesta RF-18 de #22 sobre `{periodo}`
  (`spec/aviso-periodo-texto-y-clave`): queda como duda para el responsable.
- Una vez cada una: referencia de Mercado Pago incompleta, campo privado que sigue saliendo por otras rutas del store,
  llamada irreversible al proveedor sin traza previa, pantallas destino que son de otra tanda.
**Destino:** 19 lecciones nuevas al buzón (55 en total); la prueba previa frágil, el contrato del store, el tope de
cuerpo y la capa de servidor pasan a propuesta de regla; `diaEnSantiago` y el chequeo de salud, a issue de código.

### 2026-12-07 — Tarea #27 · Tanda capa estructural C: interfaces comunes
**Contexto:** tanda de 9 bloques, riesgo alto, **auditoría FALLA (CE1)**. Paquete de pantallas comunes
`capa_estructura_sass/` montado en los dos nichos.
**Números:** 963 min (construcción 374) · gate 11 verdes / 6 rojos · revisión 39 aprobado, 5 cambios, 6 omitidas · otra
vuelta del aprobador 8 · retomas 1 · esperas 3 · capturas 112 válidas, 11 inválidas (firma con «:» en 5, ítems sin
campos obligatorios en 6 del revisor de UI) · 23 «no encontrado» · 1 fuga declarada y 8 de FA-158.
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (3.ª tarea): la ruta nueva `GET plataforma/me` rompió un test de
  INT-1 que cuenta a mano las rutas `plataforma/`; el arreglo tocó un archivo fuera de §4 y la auditoría falló por CE1
  (`08-auditor-ciego:auditor-01`, `04-probador-gate-bloque7-vuelta1:probador-gate-01`, `06-aprobador-bloque7-vuelta1:aprobador-01`).
- `ui/mensaje-tecnico-al-usuario`: `request()` del SDK no protege `res.json()` ante un 200 sin JSON y el texto técnico
  llega al usuario; quedó abierto cuatro bloques (`05-revisor-seguridad-bloque5-vuelta2:revisor-seguridad-03`,
  `05-revisor-seguridad-bloque6-vuelta3:revisor-seguridad-03`).
- `ui/skill-sin-innegociables`: el revisor de UI pide §Innegociables y §Móvil de `stack-app`, que no existen; revisó
  con la spec y `capa_estructura_sass/01-diseno-construccion.md` (`05-revisor-ui-bloque4-vuelta1:revisor-ui-01`).
- `brain/regla-d-ausente` (2.ª tarea) y `brain/regla-capa-servidor-ausente` (3.ª tarea): los punteros siguen sin
  resolver (`05-revisor-ux-bloque4-vuelta1`, `05-revisor-seguridad-bloque2-vuelta1:revisor-seguridad-05`).
- `comandos/guardia-bloquea-grep-con-nombre-de-proveedor`: ocho veces un criterio grep con el nombre de un proveedor o
  del asistente se corrió por la terminal y el guardia lo bloqueó, aunque FA-158 ya lo dice (`08-auditor-ciego:auditor-02`).
- `secretos/copia-nicho-sin-excluir-env`: `scripts/nuevo-nicho.mjs` copia el nicho genérico sin excluir `.env*`
  (`05-revisor-seguridad-bloque1-vuelta2:revisor-seguridad-04`).
- `spec/accion-irreversible-sin-confirmacion`: «Contactar» contrata y avisa a los operadores con un solo clic; la spec
  se contradice entre §3/C12 y §6 (`06-aprobador-bloque5-vuelta2:aprobador-02`).
- `secretos/demo-password-por-omision`: preexistente en dev, una cuenta de demostración con contraseña por omisión
  (`05-revisor-seguridad-bloque1-vuelta2:revisor-seguridad-05`): duda para el responsable.
- Vueltas por pruebas de jsdom y testing-library (`import.meta.url`, texto del botón que cambia en vuelo, espera solo de
  la primera carga —la fuga declarada—, `beforeEach` que devuelve limpieza) y por un `any` explícito en el lint: van al
  buzón como lecciones de plataforma.
- Una vez cada una: resumen «Estás al día.» junto a un error de carga, botón que se rehabilita tras un éxito que
  navega, código interno visible en la bitácora de la consola, llamada al SDK con token vacío, mailto sin validar.
**Destino:** 35 lecciones nuevas al buzón (90 en total); la prueba previa frágil pasa a regla con issue de código; el
mensaje técnico y la copia de nicho, a issue de código; §Innegociables y §Móvil a `stack-app`.

### 2026-11-26 — Instalación de la fábrica 1.1.0 en un proyecto nuevo (smorales-ia/SASS) y puesta en marcha
**Contexto:** Primera instalación con «instalar.mjs nuevo» en un proyecto consumidor distinto del origen. Cada ítem es un
hueco que apareció en el gate o en la primera corrida del Reanudador y cómo se resolvió del lado del proyecto; varios
piden un arreglo en la fábrica. (Sesión manual `sesion-local`, captura `.fabrica/sesiones/2026-11-26-instalacion-fabrica-en-sass.json`, PR #1.)
**Inconvenientes:**
- `fabrica/consumidor-sin-libro-mayor`: el barrido y el parte diario exigían un libro mayor que la instalación no creaba
  (`sesion-01`). Hoy ya hay semilla (2026-12-07).
- `fabrica/numeracion-consumidor`: los números de ADR y RO del proyecto chocan con los DF y FA de la fábrica; el
  proyecto usa números libres y bajos (`sesion-02`). Tras este barrido quedan sin usar todos los números libres que
  anota `docs/brain/reglas/comandos.md`.
- `fabrica/esqueleto-nuevo-incompleto`: faltaban `.nvmrc`, rutas de Railway que la ficha daba por existentes y una regla
  de gitleaks de una plataforma que el proyecto no usa (`sesion-03`).
- `fabrica/nombres-plataforma`: nombres de plataforma que rompían la portabilidad o el guardia (`sesion-04`).
**Destino:** las cuatro al buzón de salida (alcance fábrica).

### 2026-12-08 — Ambientes dev y prd del nicho jurídico en Railway (ADR-048)
**Contexto:** Sesión en el PC del responsable, con navegador: Railway, Cloudflare, Brevo, Doppler, Mercado Pago y GitHub.
Encargo original de tres ambientes; el responsable lo bajó a dos (dev y prd), un nicho y un Railway. (Sesión manual
`sesion-local`, captura `.fabrica/sesiones/2026-12-08-tres-ambientes.json`, PR #33.)
**Inconvenientes:**
- `railway/config-as-code-obsoleto`: un servicio nuevo ya no puede usar Config as Code; build, arranque y chequeo van a
  mano en el panel (`sesion-01`). Escrito en `docs/brain/despliegue.md` y en `stack-app`.
- `dns/cname-con-txt-de-correo`: el subdominio de la app (CNAME al hosting) no admite el TXT de Brevo; el correo va en
  un subdominio propio (`sesion-02`). Escrito en ADR-048.
- `navegador/panel-oculto-sin-pintar`: con el panel del navegador oculto las páginas no se dibujan (`sesion-03`).
- `doppler/generate-y-sync-sin-borrado`: los secretos propios se crean con GENERATE de Doppler y la sincronización con
  Railway no borra variables previas (`sesion-04`).
- `doppler/login-recaptcha-panel-integrado`: el ingreso a Doppler falla en el navegador integrado; se entra desde Chrome
  (`sesion-05`). Escrito en `docs/brain/puesta-en-marcha.md`.
- `mercadopago/crear-aplicacion-403`: el formulario «Crear aplicación» respondía 403; la creó el asistente de soporte
  (`sesion-06`). Escrito en `docs/brain/puesta-en-marcha.md`.
**Destino:** las seis al buzón de salida (alcance plataforma).
