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

### 2026-12-22 — Tarea #63 · Tanda cierre 1: cobro seguro y robustez del núcleo
**Contexto:** tanda de 6 bloques, riesgo alto, auditoría PASA (PR #69, en dev). Cierra lo que pedían los issues #46 a
#50: topes de cuerpo, chequeo de salud y revisión de tareas cada hora, día de Santiago en un solo lugar, nicho nuevo sin
`.env*` e intento de cobro con Mercado Pago.
**Números:** 308 min (gate 107, pruebas 75) · gate 8 verdes / 0 rojos · revisión 13 aprobado, 3 cambios, 0 omitidas ·
otra vuelta del aprobador 2 (bloque 3) · retomas 0 · esperas 2 · 0 relanzados · capturas 60 válidas, 1 inválida
(`03-constructor-bloque3-vuelta1`: firma con forma inválida) · 14 «no encontrado» · 3 fugas declaradas y 1 del barrido.
**Inconvenientes:**
- `api/irreversible-externo-sin-traza` (2.ª tarea) y `api/orden-de-eventos-en-lote`: el bloque 3 costó dos vueltas.
  Una marca de «cancelada en la pasarela» no decía qué transición la lee ni qué la limpia, y la regla de la mora falsa
  dependía del orden del lote de sincronizar (`06-aprobador-bloque3-vuelta1:aprobador-01`, `:aprobador-02`,
  `05-revisor-seguridad-bloque3-vuelta1:revisor-seguridad-03`). Cumplen la escalera de RO, pero no hay número RO libre.
- `tanda/specs-paralelas-se-contradicen` (2.ª tarea): RF-18 y RF-21 se rehicieron a la vez y cada una le dejó a la otra
  el mismo alcance, con nombres de campo distintos (`01-redactor-spec-INT-1:redactor-spec-01`, `-02`).
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99, fuga): la spec del bloque 2 sumó un evento y pidió «sin
  cambios» en una prueba que cuenta eventos (`05-revisor-codigo-bloque2-vuelta1:revisor-codigo-02`).
- `factory/pendiente-seguridad-sin-test`: un pendiente del aprobador cambió comportamiento sin pedir su prueba y costó la
  vuelta 3 (`06-aprobador-bloque3-vuelta2:aprobador-01`).
- `comandos/gate-en-serie`: con `test` y `test:hooks` en paralelo, 5 pruebas de cobro pasaron los 5000 ms; en serie,
  verde sin cambiar código (`04-probador-gate-bloque3-vuelta3:probador-gate-01`, `-reintento:probador-gate-01`).
- `factory/escribir-solo-con-write-edit` (2 fugas de FA-135): el probador-rojo editó pruebas por heredoc y sed
  (`02-probador-rojo-bloque2:probador-rojo-bloque2-02`, `02-probador-rojo-bloque3-vuelta3:probador-rojo-02`).
- `brain/ro-110-*`: RO-110 quedó atrasada tras el bloque 4 (`05-revisor-codigo-bloque4-vuelta1:revisor-codigo-01`,
  `08-auditor-ciego:auditor-03`). `brain/plataforma-datos-sin-estados`: el auditor no halló la máquina de estados en la
  skill (`08-auditor-ciego:auditor-06`). `brain/adr-034-tareas-en-proceso` (`06-aprobador-bloque1-vuelta1:aprobador-02`).
- `spec/glob-no-ve-dotfiles`: la spec dio por hecho que no había `.env*` porque Glob devolvió 0
  (`05-revisor-seguridad-bloque5-vuelta1:revisor-seguridad-02`).
- Deuda que queda: rutas JSON públicas sin tope, corte de la subida que sale como 500, temporizador de la revisión sin
  cierre, README del genérico que manda copiar `.env.example` y carpeta fija borrada con `rmSync` en una prueba.
- Once decisiones viven solo en `issue.md` §Respuestas (`spec/respuestas-sin-volver-a-la-spec`) y seis casos del cobro
  quedaron sin preguntar (`spec/cobro-casos-abiertos-tanda-63`).
**Destino:** 7 lecciones al buzón (107 en total); RO-110, la skill `plataforma-datos` y ADR-034, al PR de reglas;
issues pedidos para las pruebas de `scripts/` fuera del gate, el riesgo del generador de nichos, las rutas JSON sin tope,
los casos del cobro y la fecha «hoy» de los documentos.

### 2026-12-23 — Tarea #64 · Tanda cierre 2: seguridad, acceso y venta
**Contexto:** tanda de 7 bloques (RF-45 a RF-57 e INT-1), riesgo alto, auditoría FALLA por CE1 (PR #72, en dev):
archivos y cabeceras, límite por IP, cierre por inactividad, ingreso con Google, segundo factor, respaldo diario,
Sentry, página de venta, contacto, términos y cupo del mes.
**Números:** 699,5 min (gate 308,6, construcción 157,5) · gate 13 verdes / 4 rojos · revisión 31 aprobado, 15 cambios,
4 omitidas · otra vuelta del aprobador 10 · retomas 0 · esperas 2 · 0 relanzados · capturas 123 válidas, 1 inválida
(`03-constructor-bloque6-vuelta3`: firma con forma inválida) · 31 «no encontrado» · 15 fugas declaradas.
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99, 4 fugas): rutas nuevas de la consola y eventos de aviso
  nuevos rompieron pruebas viejas que cuentan a mano y que la §4 no listó; costó vueltas de los bloques 3, 5 y 6
  (`06-aprobador-bloque5-vuelta1:aprobador-01`, `06-aprobador-bloque6-vuelta1:aprobador-02`,
  `05-revisor-codigo-bloque3-vuelta1:revisor-codigo-03`, `02-probador-rojo-bloque4:probador-rojo-02`).
- `tests/reloj-simulado-vence-la-sesion` (2.ª tarea, 1 fuga): un plazo por omisión nuevo (cierre por inactividad de 480
  min), un tope por IP nuevo y la semilla de planes rompieron 17 pruebas viejas que adelantan el reloj o repiten pedidos
  (`06-aprobador-bloque2-vuelta1:aprobador-01`, `06-aprobador-bloque6-vuelta1:aprobador-01`). RO-99 no nombra este caso.
- `factory/probador-rojo-fuera-de-tabla-4` y `factory/ce1-pendiente-tras-descarte`: los 8 archivos de pruebas viejas que
  el probador-rojo ajustó no quedaron en ninguna §4 y la auditoría falló por CE1 (`08-auditor-ciego:auditor-ciego-01`).
- `datos/constante-con-dos-fuentes-asuntos` y `reutilizacion/fila-aviso-duplicada` (5 fugas en total): plazos, textos y
  literales del servidor escritos otra vez en la pantalla, un subcomponente copiado de una pantalla hermana y un comando
  que rehízo la disposición de datos del motor (`05-revisor-codigo-bloque2-vuelta2:revisor-codigo-01`,
  `05-revisor-codigo-bloque5-vuelta2:revisor-codigo-01`, `06-aprobador-bloque5-vuelta2:aprobador-02`,
  `06-aprobador-bloque6-vuelta2:aprobador-03`).
- `texto-legal/promesa-que-el-nucleo-no-cumple` (2 fugas): la portada y la política de privacidad prometían un borrado y
  un plazo que el código no garantiza (`06-aprobador-bloque5-vuelta2:aprobador-01`, `06-aprobador-bloque6-vuelta2:aprobador-04`).
- `ui/paso-con-token-sin-salida` y `ui/pantalla-con-sesion-fuera-del-proveedor`: pasos de acceso que vencen sin salida
  en pantalla y una pantalla fuera del proveedor de sesión (`06-aprobador-bloque3-vuelta1:aprobador-01`,
  `05-revisor-ux-bloque2-vuelta2:revisor-ux-01`). `api/redireccion-con-error-en-json`: la vuelta de Google mostraba
  JSON crudo (`05-revisor-codigo-bloque3-vuelta1:revisor-codigo-01`).
- `ui/select-toque-menor-44` y `ui/contraste-aviso-warning`: la lista desplegable y el botón común miden menos de 44 px y
  un aviso armado a mano no da el contraste (`06-aprobador-bloque2-vuelta2:aprobador-02`,
  `05-revisor-ui-bloque2-vuelta2:revisor-ui-02`). `ui/correo-partido-en-tabla`: tablas anchas que parten textos.
- `spec/campo-agregado-de-otra-fuente-sin-falla-aislada` (fuga): una lectura nueva del almacenamiento tumbaba todo el
  resumen de la consola (`06-aprobador-bloque6-vuelta2:aprobador-01`). `next/global-error-sin-viewport` (fuga).
- `tests/diaria-candado-tomado-por-el-arranque`: la prueba de una tarea diaria armó el motor el mismo día y el arranque
  ya había tomado el candado (`06-aprobador-bloque4-vuelta1:aprobador-01`). `tests/radix-jsdom-stubs`: Switch de radix sin
  `ResizeObserver` en jsdom (`06-aprobador-bloque4-vuelta1:aprobador-02`).
- `spec/evento-de-aviso-sin-rotulo-en-preferencias`: un evento nuevo sin su rótulo (`06-aprobador-bloque3-vuelta1:aprobador-03`).
  `api/nombre-de-coleccion-desde-archivo-sin-validar` y `api/extra-pisa-content-type`: bajas de seguridad abiertas.
- `factory/gate-pnpm-r-corta-en-el-primer-paquete`: el gate solo mostró el primer paquete rojo
  (`06-aprobador-bloque4-vuelta1:aprobador-03`). `factory/riesgo-patrones-anclados-raiz`: `riesgo.mjs` no marca
  `next.config.ts` ni `middleware.ts` de los nichos (`07-revisor-riesgo:revisor-riesgo-01`).
- `factory/escribir-solo-con-write-edit` (fuga de FA-135): copias temporales de pruebas con awk
  (`03-constructor-bloque4-vuelta1:constructor-05`).
- `secretos/variable-nueva-con-nombre-documentado`: `GOOGLE_CLIENT_SECRET` y `SENTRY_DSN` no figuran en
  `factory.config.json` (`07-revisor-riesgo:revisor-riesgo-02`).
- Dieciséis huecos de la Especificación y una contradicción RF-07 / RF-47 quedaron como supuestos o en las Respuestas
  del issue (`spec/casos-abiertos-tanda-64`).
**Destino:** 12 lecciones al buzón (119 en total); ampliar RO-99, dos líneas de la skill `reglas-proyecto`, una de
`stack-app` y la corrección del diseño de la capa estructural, al PR de reglas; issues pedidos para el alto de toque de
las piezas comunes y los casos abiertos de la tanda.

### 2026-12-24 — Tarea #65 · Tanda cierre 3: escritura con matrices por mutuaria
**Contexto:** tanda de 9 bloques (RF-21, RF-23, RF-58 a RF-66 e INT-1), riesgo alto, auditoría FALLA por CE1 (PR #75, en
dev): matrices y mantenedores, segundo comprador, insumos completos, validaciones cruzadas, origen y confianza por dato,
lista y archivo de operaciones, crear desde insumos y en lote, y detalles del cobro.
**Números:** 776,8 min (gate 382,8, construcción 129,3) · gate 19 verdes / 1 rojo · revisión 52 aprobado, 24 cambios,
1 omitida · otra vuelta del aprobador 11 · retomas 0 · esperas 5 · 0 relanzados · capturas 153 válidas, 3 inválidas
(`04-probador-gate-bloque5-vuelta1`: falta `issue`; `05-revisor-codigo-bloque9-vuelta1`: falta `verificable_con_codigo`;
`05-revisor-ux-bloque2-vuelta2`: firma con forma inválida) · 290 ítems en 109 firmas · 20 «no encontrado» · 5 fugas.
**Inconvenientes:**
- `ui/select-toque-menor-44` (2.ª tarea): controles nuevos bajo 44 px a 375 px (`size=sm`, enlaces `p-0`, casillas con
  rótulo) costaron vueltas en los bloques 1, 3, 4, 6 y 7; la regla vive solo en FA-139 y en el agente revisor-ui, no en
  una skill del proyecto (`06-aprobador-bloque1-vuelta2:aprobador-02`, `06-aprobador-bloque3-vuelta1:aprobador-01`,
  `06-aprobador-bloque4-vuelta1:aprobador-03`, `06-aprobador-bloque6-vuelta1:aprobador-04`,
  `06-aprobador-bloque7-vuelta1:aprobador-04`).
- `ui/dialogo-sin-alto-maximo` y `ui/truncate-esconde-dato-nuevo`: un diálogo de largo variable sin alto máximo y un
  `truncate` que escondía el segundo comprador en una vista que la vuelta anterior no revisó
  (`05-revisor-ui-bloque3-vuelta1:revisor-ui-01`, `06-aprobador-bloque6-vuelta2:aprobador-01`).
  `tailwind/variante-gana-a-h-auto`: un alto con variante de la primitiva no se anula con una clase suelta
  (`06-aprobador-bloque1-vuelta1:aprobador-01`).
- `spec/marca-sin-transicion-que-la-limpie` (2 fugas de la skill `plataforma-datos`): «el plan nuevo no hereda la
  cancelación de la pasarela» se escribió y se probó solo para el pago por pasarela; el pago manual llega al mismo estado
  (`06-aprobador-bloque8-vuelta1:aprobador-01`, `02-probador-rojo-bloque8-vuelta2:probador-rojo-01`).
  `api/irreversible-externo-sin-traza`: contratar un plan manual ahora anula en la pasarela sin rastro propio
  (`07-revisor-riesgo:revisor-riesgo-04`).
- `datos/constante-con-dos-fuentes-asuntos` y `reutilizacion/fila-aviso-duplicada` (3 fugas): la pantalla reescribió la
  marca de página, las extensiones de imagen, el umbral 0,5 y la igualdad de valores porque el núcleo no los exportaba al
  navegador; una pantalla hermana se copió (`06-aprobador-bloque5-vuelta1:aprobador-02`,
  `05-revisor-codigo-bloque4-vuelta1:revisor-codigo-03`, `05-revisor-codigo-bloque7-vuelta1:revisor-codigo-03`).
- `lectura/alias-prefijo-de-otro-campo` (3 vueltas): el rótulo genérico «RUT» calza con «RUT Vendedor» y el cruce aceptaba
  lecturas que el lector local marca como dudosas (`06-aprobador-bloque4-vuelta1:aprobador-02`,
  `06-aprobador-bloque7-vuelta1:aprobador-01`, `06-aprobador-bloque7-vuelta2:aprobador-01`).
- Pantalla: `ui/mutacion-fuera-de-la-cola` (una sección guarda fuera de la cola de la página,
  `06-aprobador-bloque4-vuelta1:aprobador-01`), `ui/orden-que-salta-al-editar` (`06-aprobador-bloque5-vuelta1:aprobador-01`),
  `ui/tabla-columnas-escritorio` (`06-aprobador-bloque6-vuelta1:aprobador-01`), `ui/pagina-vacia-tras-quitar`
  (`06-aprobador-bloque6-vuelta1:aprobador-03`), `ui/propuesta-repetida-y-lote-parcial`
  (`06-aprobador-bloque7-vuelta1:aprobador-02`) y `api/mutacion-deja-derivado-viejo`
  (`06-aprobador-bloque3-vuelta1:aprobador-02`): cada uno costó una vuelta.
- `api/choque-por-existencia` y `api/get-que-escribe-almacenamiento`: la carpeta de entrega «creada al primer uso» dejó
  el renombre sin sufijo y un GET de lector que escribe en el almacenamiento (`06-aprobador-bloque6-vuelta1:aprobador-02`,
  `05-revisor-seguridad-bloque6-vuelta1:revisor-seguridad-01`).
- `ui/mensaje-error-generico`: el texto genérico de error de las pantallas comunes no es el canónico del SDK
  (`01-redactor-spec-RF-58:redactor-spec-04`). `ui/mensaje-tecnico-al-usuario`: la explicación técnica de docxtemplater
  llegaba a la pantalla (`05-revisor-seguridad-bloque1-vuelta1:revisor-seguridad-03`).
- `tanda/archivo-del-director-fuera-de-spec` y `spec/export-fuera-de-tabla`: `.gitleaksignore`, que agregó el director en
  la fase specs, y un export de una línea en `heuristic.ts` quedaron fuera de toda §4: CE1 falló
  (`08-auditor-ciego:auditor-ciego-01`, `08-auditor-ciego:auditor-ciego-02`). `secretos/gitleaksignore-sin-riesgo`: el
  cálculo de riesgo no marca ese archivo (`07-revisor-riesgo:revisor-riesgo-02`). `factory/riesgo-avisos-sin-regla`:
  `capabase_core/src/plantillas/` y el generador de la plantilla fija no tienen regla de riesgo
  (`07-revisor-riesgo:revisor-riesgo-01`).
- `entorno/node-modules-desfasado`: typecheck y build en rojo porque `node_modules` existía pero sin `@sentry/nextjs`;
  FA-138 solo mira si la carpeta existe (`04-probador-gate-vuelta1:probador-gate-01`).
- `factory/pendiente-seguridad-sin-test` (1 fuga): arreglos pedidos por el aprobador y un desvío del umbral entraron sin
  prueba porque el test del bloque está bajo candado (`05-revisor-codigo-bloque5-vuelta1:revisor-codigo-02`).
- `spec/mapa-retirada-falso-positivo`: el mapa de la Spec marca RF-58 como retirada por la palabra en su lista de estados
  (`00-recepcion:recepcion-01`).
- Diecinueve huecos de la Especificación (RF-21 a RF-66) quedaron como supuestos o en las Respuestas del issue
  (`spec/casos-abiertos-tanda-65`).
**Destino:** 16 lecciones al buzón (135 en total); dos líneas de `stack-app` §Móvil, una de `plataforma-datos`, una de
`reglas-proyecto`, dos reglas de riesgo en la config y dos filas del índice, al PR de reglas; issues pedidos para los
casos abiertos de la tanda, el texto genérico de error y el GET que escribe en el almacenamiento.

### 2026-12-25 — Tarea #66 · Tanda cierre 4: visto bueno, informe final y seguimiento
**Contexto:** tanda de 7 bloques (RF-67 a RF-75 e INT-1), riesgo alto, auditoría FALLA solo por CE1 (PR #79): etapas
de la operación e informe final, cotejo completo, correo de entrada y respuesta, plazos y vencimientos, seguimiento
público, informe mensual y retención. El bloque base 1 quedó bloqueado tras 3 vueltas y se desbloqueó con un arreglo.
**Números:** 1526,7 min (pruebas 857,1, gate 250,8, construcción 166,1, bloqueada 95,9) · gate 15 verdes / 6 rojos ·
revisión 38 aprobado, 22 cambios, 6 omitidas · otra vuelta del aprobador 13 · retomas 0 · esperas 2 · 5 relanzados ·
capturas 148 válidas, 3 inválidas (`03-constructor-bloque4-vuelta1` y `03-constructor-bloque5-vuelta3`: firma con forma
inválida; `04-probador-gate-bloque4-vuelta2`: falta `issue`) · 297 ítems en 106 firmas (60 nuevas) · 21 «no
encontrado» · 20 fugas.
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99, 10 fugas): cada ruta pública, tarea o evento nuevo rompió
  listas fijas en pruebas de integración que la spec no listó; en un mismo archivo se actualizaron dos de tres listas;
  una prueba vieja afirmaba lo contrario del borrado nuevo de RF-75, y un espía de correo medía también los correos del
  registro (`06-aprobador-bloque3-vuelta1:aprobador-01`, `06-aprobador-bloque4-vuelta1`, `06-aprobador-bloque5-vuelta1`,
  `06-aprobador-bloque6-vuelta1:aprobador-01`, `06-aprobador-bloque6-vuelta1:aprobador-02`,
  `03-constructor-bloque3-vuelta1`, `04-probador-gate-vuelta1`). Gates rojos en los bloques 3, 5 y 6.
- `ui/select-toque-menor-44` (3.ª tarea): botones a 32 px en el teléfono; el aprobador descartó la media tres veces
  porque `stack-app` no fija el mínimo, y en el bloque 5 costó la vuelta 3 (`05-revisor-ui-bloque1-vuelta1`,
  `06-aprobador-bloque1-vuelta2-reanudada`, `06-aprobador-bloque5-vuelta2`). `ui/dialogo-sin-trigger-pierde-foco`
  (2.ª tarea) quedó abierto en los bloques 3 y 5 (`05-revisor-ux-bloque5-vuelta3`).
- `reutilizacion/fila-aviso-duplicada` y `datos/constante-con-dos-fuentes-asuntos` (4 fugas): el correo de entrada
  reescribió el extractor de RUT, el nicho la fecha de Santiago, `SIN_DATO` y la descarga, y la pantalla común los topes
  y el plazo de 14 días (`06-aprobador-bloque3-vuelta2`, `06-aprobador-bloque6-vuelta2`, `06-aprobador-bloque4-vuelta2`).
- `ui/mensaje-tecnico-al-usuario`: la bitácora de la operación mostraba «error_extraccion» y el error crudo; junto con un
  literal duplicado y una prueba faltante bloquearon el bloque base (`05-revisor-ux-bloque1-vuelta3`,
  `05-revisor-seguridad-bloque1-vuelta2`). `brain/skill-mensaje-de-error-ruta-falsa`: la skill `reglas-proyecto` pide
  `mensajeDeError` del paquete, que no exporta `comun/*` (`01-redactor-spec-RF-67`, `05-revisor-seguridad-bloque1-vuelta2`).
- `api/lectura-en-segundo-plano-pisa-cambio-humano` y `spec/campo-manual-sin-aliases-lo-lee-la-ia`: una lectura tardía
  pisó lo que la persona guardó, y campos «que escribe la persona» igual se pedían a la IA
  (`06-aprobador-bloque1-vuelta2:aprobador-02`, `06-aprobador-bloque1-vuelta2:aprobador-01`).
- `api/texto-cortado-al-guardar`: una lista de claves en un campo de texto del mantenedor se cortaba a 300 caracteres y
  perdía los saltos de línea (`06-aprobador-bloque2-vuelta1`, `05-revisor-codigo-bloque2-vuelta1`).
- `api/borrado-deja-copia-huerfana` (1 fuga) y `texto-legal/promesa-que-el-nucleo-no-cumple` (1 fuga): quitar un insumo
  perdía su copia en la carpeta de entrega, y la purga de 365 días borraba líneas de acceso que `PRIVACIDAD.md` dice que
  viven con su operación (`06-aprobador-bloque6-vuelta2`, `05-revisor-seguridad-bloque6-vuelta2`).
- `ui/seleccion-oculta-tras-buscar`: un selector con búsqueda conservaba la elección que ya no se ve
  (`05-revisor-ui-bloque3-vuelta2`, `05-revisor-codigo-bloque3-vuelta3`). `store/contrato-unico-insert-duplicado`: un
  reintento en paralelo del webhook de correo cotejaba dos veces (`06-aprobador-bloque3-vuelta2`).
- `ui/termino-de-rubro-en-pantalla-comun` (1 fuga): literales aprobados con «operación» en pantallas comunes chocan con
  ADR-045 (`06-aprobador-bloque4-vuelta1`, `06-aprobador-bloque4-vuelta3`).
- `factory/riesgo-avisos-sin-regla`: `capabase_core/src/entrada/` (ruta pública con secreto) y `src/seguimiento/` (acceso
  por token) no tienen regla de riesgo (`07-revisor-riesgo`).
- Fábrica (al buzón): CE1 volvió a fallar por pruebas que el rojo tocó fuera de §4 (`tanda/archivo-del-director-fuera-de-spec`,
  2 fugas; `tanda/ce1-sin-freno-al-cerrar-bloque`), lint sin correr en la prueba del candado
  (`tests/lint-no-explicit-any-en-test-del-candado`, 1 fuga), reapertura de un bloque ya construido, revisiones sin rastro
  y medias nuevas en la vuelta 3.
- Quince huecos de la Especificación (RF-67 a RF-75) quedaron como supuestos o en las Respuestas del issue
  (`spec/casos-abiertos-tanda-66`).
**Destino:** 15 lecciones al buzón (150 en total; una retenida por incidente); ampliar RO-99, una línea de `stack-app`
§Móvil, dos de `reglas-proyecto`, dos reglas de riesgo en la config y filas del índice, al PR de reglas; issue pedido
para los casos abiertos de la tanda.

### 2026-12-29 — Tarea #67 · Tanda cierre 5: carpeta del cliente, cola nocturna y envíos
**Contexto:** tanda de 8 bloques (RF-43, RF-44, RF-76 a RF-82 e INT-1), riesgo alto, auditoría FALLA solo por CE1 (PR #81):
cobro con Flow y Lemon Squeezy, carpeta del cliente (OneDrive y Google Drive) y carpeta vigilada, cola persistente, trabajo
de la noche, envío por correo y equivalencias guardadas.
**Números:** 1637,5 min (pruebas 903,5, gate 279,4, construcción 216,9, revisión 140,3) · gate 18 verdes / 4 rojos ·
revisión 43 aprobado, 23 cambios, 4 omitidas · otra vuelta del aprobador 14 · retomas 0 · esperas 3 · 0 relanzados ·
capturas 155 válidas, 5 inválidas (`00-recepcion`, `04-probador-gate-bloque7-vuelta1`, `04-probador-gate-bloque7-vuelta2` y
`04-probador-gate-bloque8-vuelta2`: falta `issue`; `03-constructor-bloque3-vuelta3`: firma con mayúsculas) · 290 ítems en
158 firmas (118 nuevas) · 25 «no encontrado» · 13 fugas.
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99, 7 fugas): la tarea horaria nueva y los avisos apagables nuevos
  rompieron listas y conteos fijos que el rojo actualizó a medias, tres bloques seguidos; gates rojos en los bloques 3 y 4
  y vueltas del aprobador (`04-probador-gate-bloque3-vuelta1:probador-gate-01`, `04-probador-gate-bloque4-vuelta1`,
  `06-aprobador-bloque3-vuelta1`, `06-aprobador-bloque4-vuelta1`, `05-revisor-codigo-bloque8-vuelta2`).
- `ui/texto-viejo-contradice-estado-nuevo` (2 vueltas, bloques 2 y 6): al sumar la carpeta externa, al quitar «reanudar»
  con Flow y al sumar el perfil internacional, quedaron textos que nombraban lo anterior: un 409 que manda a reanudar, un
  aviso que pide campos de la otra variante, un enlace a la carpeta interna (`06-aprobador-bloque6-vuelta1:aprobador-01`,
  `06-aprobador-bloque2-vuelta2`, `05-revisor-ux-bloque7-vuelta1`, `05-revisor-ui-bloque2-vuelta2`). Cumple para RO; sin
  número libre.
- `api/reintento-repite-efectos` (2 vueltas, bloques 1 y 3): la cola con reintentos perdía un pedido nuevo al terminar,
  `cancel` borraba los trabajos del cierre y una tarea que crea y luego guarda archivos duplicaba en cada ronda si fallaba lo
  segundo (`06-aprobador-bloque1-vuelta1`, `05-revisor-codigo-bloque1-vuelta1`, `06-aprobador-bloque3-vuelta2`). Cumple para
  RO; sin número libre. Ligadas: `api/premisa-de-llamador-se-verifica-en-cada-llamador` (`regenerate` sin la guardia de en
  curso, `06-aprobador-bloque1-vuelta2`) y `api/proceso-fuera-de-running` (la lectura de la noche fuera del registro que
  espera la baja, `06-aprobador-bloque4-vuelta2`).
- `ui/mutacion-fuera-de-la-cola` (2.ª tarea) y `ui/relectura-atada-a-un-solo-llamador`: la lista «Para la noche» se
  reemplazaba entera y dos clics se pisaban; una relectura colgada de un solo guardado no veía el otro camino
  (`06-aprobador-bloque4-vuelta2`, `06-aprobador-bloque5-vuelta1`, `05-revisor-ux-bloque5-vuelta1`).
- `spec/accion-de-plataforma-sin-contenedor` (2 fugas de `stack-app`): §4 no listó contenedor ni controlador y una pantalla
  común de la consola llamó al SDK por sí misma (`06-aprobador-bloque4-vuelta2`, `02-probador-rojo-bloque4-vuelta3`).
- `tests/coleccion-por-empresa-en-lista-blanca-aislamiento`: `vistos_carpeta` entró sin sumarse a `POR_EMPRESA` de la
  prueba de aislamiento y el descarte «lo trae INT-1» no se cumplió (`05-revisor-seguridad-bloque3-vuelta3`,
  `07-revisor-riesgo`).
- `tests/await-en-matcher-de-rejects`: un `await import(...)` dentro de `rejects.toBeInstanceOf` dejó promesas sin manejar;
  1317 casos en verde y vitest salió con 1 (`04-probador-gate-bloque2-vuelta1`, `06-aprobador-bloque2-vuelta1`).
- `spec/hash-de-salida-es-del-texto`: la spec pidió comparar el sha256 del Word con `hash`, que es el del texto
  (`02-probador-rojo-bloque5`, `06-aprobador-bloque8-vuelta2`). `tests/integracion-sin-origin-csrf` (1 fuga): las pruebas de
  integración mutan sin la cabecera Origin (`05-revisor-seguridad-bloque8-vuelta2`).
- `factory/riesgo-avisos-sin-regla`: `capabase_core/src/carpeta/`, `cola/` y `noche/` salen sin regla de riesgo
  (`07-revisor-riesgo`).
- Fábrica (al buzón): 15 lecciones nuevas, entre ellas §4 sin el archivo que un criterio exige (`spec/archivos-a-tocar-incompletos`,
  causa de CE1), el rojo que repite RO-99 a medias, el actor guardado de una tarea sin ciclo de vida y el scratchpad
  compartido entre agentes. Siguen sumando las ya enviadas: arreglos de vuelta sin prueba por el candado (17 ítems), lint
  sin correr en la prueba del candado, CE1 sin dueño al cerrar un bloque.
- Diecisiete huecos de la Especificación (cobro con Flow y en dólares, carpeta del cliente, carpeta vigilada, envío a
  notarías, equivalencias) quedaron como supuestos o en las Respuestas del issue (`spec/casos-abiertos-tanda-67`).
**Destino:** 15 lecciones al buzón (165 en total); issue pedido para la guardia de aislamiento y para los casos abiertos
de la tanda; riesgo alto para `carpeta/`, `cola/` y `noche/` y filas del índice, al PR de reglas.

### 2026-12-29 — Tarea #46 · Lección a código: tope de tamaño en toda ruta que recibe archivos o avisos
**Contexto:** issue pedido por el bibliotecario (`api/cuerpo-sin-tope`), riesgo bajo, auditoría PASA. El código ya lo hacía
desde la tanda #63: la tarea quedó de tipo test, con la prueba de tope de matrices, propuesta desde un documento y cierre, y
un guardia que cuenta los lectores de archivo en `capabase_core/test/topes-cuerpo.test.ts`.
**Números:** 34,5 min (auditoría 9,7, gate 8,1) · gate 1 verde / 0 rojos · revisión 2 aprobado, 0 cambios · otra vuelta del
aprobador 0 · retomas 0 · esperas 0 · 0 relanzados · capturas 11 válidas, 0 inválidas · 24 ítems · 4 «no encontrado» ·
1 fuga.
**Inconvenientes:**
- `factory/leccion-ya-construida`: el pedido llegó cuando una tanda posterior ya lo había cerrado; faltaban solo pruebas
  de rutas que #66 sumó sin probar (`01-redactor-spec:redactor-spec-03`, `00-recepcion:recepcion-02`). Ligada: las
  pruebas nacen en verde y nadie puede comprobar que se pongan rojas sin tocar el código (`factory/bloque-integracion-sin-rojo`,
  `02-probador-rojo:probador-rojo-02`, `06-aprobador-vuelta1:aprobador-02`, `09-director:director-01`).
- `api/cuerpo-sin-tope`: RO-110 apuntaba a una línea vieja de `bytesConTope` y su «resto conocido» decía que el JSON
  público no tiene tope, cuando entrar, registro y contacto ya lo tienen (`00-recepcion:recepcion-01`,
  `01-redactor-spec:redactor-spec-01`, `redactor-spec-02`).
- `tests/guardia-conteo-atado`: el guardia cuenta sitios y filas con dos números sueltos y la forma literal de la llamada;
  se pone verde subiendo un número, no ve una ruta con otro tope ni un parámetro con otro nombre, y debe saltar
  comentarios (`req.text()` aparece en uno) (`03-constructor-vuelta1:constructor-03`, `05-revisor-codigo-vuelta1:revisor-codigo-01`,
  `05-revisor-seguridad-vuelta1:revisor-seguridad-02`, `06-aprobador-vuelta1:aprobador-01`, `08-auditor-ciego:auditor-ciego-04`,
  `01-redactor-spec:redactor-spec-04`). Lo de los comentarios ya pasó en #18 (`grep-de-coleccion/comentarios-cuentan`).
- `api/rol-despues-del-tope` (1 fuga): `POST jobs/:id/closing/files`, `jobs/:id/files` y `compare` leen el archivo antes
  de exigir el rol; la spec afirmó lo contrario (`05-revisor-seguridad-vuelta1:revisor-seguridad-01`,
  `08-auditor-ciego:auditor-ciego-02`).
- `tests/typescript-sin-api-js`: TypeScript 7 no expone `createSourceFile`; una prueba que lee código fuente no puede
  apoyarse en su árbol (`02-probador-rojo:probador-rojo-03`). `entorno/node-modules-desfasado`: otra vez node_modules
  atrasado frente al lockfile (`02-probador-rojo:probador-rojo-01`, `03-constructor-vuelta1:constructor-01`).
**Destino:** `factory/leccion-ya-construida` al buzón; issue pedido para exigir el rol antes del tope; RO-110 al día y
RO-119 (guardias que leen código) al PR de reglas.

### 2026-12-29 — Tarea #84 · Correo de entrada: nombre del archivo adjunto legible
**Contexto:** un correo real en dev mostró el nombre del adjunto con `+` y `%XX` en «Por asociar» (RF-69). Se decodifica en
`leerAviso` de `capabase_core/src/entrada/brevo.ts` antes del saneador de nombres. Riesgo alto (regla del proyecto para
`src/entrada/**`), auditoría PASA.
**Números:** 40,1 min (gate 14,4, auditoría 7,9) · gate 1 verde / 0 rojos · revisión 2 aprobado, 0 cambios · otra vuelta
del aprobador 0 · retomas 0 · esperas 0 · 1 relanzado · capturas 11 válidas, 0 inválidas · 17 ítems · 3 «no encontrado» ·
0 fugas.
**Inconvenientes:**
- `brevo/nombre-adjunto-codificado`: el proveedor entrega `Attachments[].Name` codificado como formulario y el código lo
  copiaba tal cual; con un solo ejemplo real, la regla de decodificar quedó en la spec (`05-revisor-seguridad-vuelta1:revisor-seguridad-03`,
  `01-redactor-spec:redactor-spec-01`). Decodificar antes de sanear mantuvo cerrado el recorrido de ruta
  (`05-revisor-seguridad-vuelta1:revisor-seguridad-02`).
- `spec/nivel-riesgo-plantilla-nicho` (2.ª tarea, como en #65): la spec esperó riesgo bajo para `src/entrada/**` y la
  config lo marca alto; el script mandó (`07-revisor-riesgo:revisor-riesgo-01`, `06-aprobador-vuelta1:aprobador-01`,
  `05-revisor-seguridad-vuelta1:revisor-seguridad-01`, `09-director:director-02`).
- `spec/nombres-codigo-espanol-capa-estructural` (2.ª tarea, como en #18): `brevo.ts` usa nombres en español y la skill
  `reglas-proyecto` dice «código en inglés» (`08-auditor-ciego:auditor-ciego-03`).
- `entorno/node-modules-desfasado`: tras mezclar `dev` con un lockfile nuevo, node_modules quedó viejo y el gate no
  reinstala (`09-director:director-01`). `brain/indice-correo-de-entrada`: la recepción no halló la fila del índice,
  que existe (`00-recepcion:recepcion-01`). `spec/rf69-nombre-adjunto`: RF-69 no dice cómo se muestra el nombre; se trató
  como corrección de transporte (`01-redactor-spec:redactor-spec-03`).
**Destino:** `brevo/nombre-adjunto-codificado` y `spec/nivel-riesgo-esperado` al buzón; fila del índice para el saneo de
nombres de archivo y preguntas de batería al PR de reglas; duda sobre el idioma del código para smorales-ia.

### 2026-12-29 — Tarea #82 · Contrato de conversión con el embudo iapro
**Contexto:** `/crear-cuenta` conserva el origen y las UTM, y el núcleo avisa al sitio de ventas (`capabase_core/src/embudo/`)
cuando una cuenta que llegó desde él se crea, contrata su primer plan o cierra su cancelación. Riesgo alto, auditoría
PASA. La spec quedó bloqueada una vez por decisión de producto (a quién se avisa y el cambio a la política de privacidad);
smorales-ia respondió P1 en el issue.
**Números:** 122,5 min (spec 66,4 con la espera, auditoría 16,3) · gate 1 verde / 0 rojos · revisión 3 aprobado, 1 cambios ·
otra vuelta del aprobador 0 · retomas 0 · esperas 0 · 1 relanzado · capturas 13 válidas, 0 inválidas · 27 ítems ·
7 «no encontrado» · 0 fugas en las capturas (1 contada en el barrido).
**Inconvenientes:**
- `api/org-campo-nuevo-sale-al-cliente`: el campo nuevo `Org.embudo` (código del enlace y marca del primer plan) llega al
  navegador en la sesión, porque `sinPerfil` quita un solo campo por nombre; el arreglo quedó fuera por no estar en §4
  (`05-revisor-seguridad-vuelta1:revisor-seguridad-01`, `05-revisor-codigo-vuelta1:revisor-codigo-01`,
  `06-aprobador-vuelta1:aprobador-01`, `08-auditor-ciego:auditor-03`).
- `texto-legal/promesa-que-el-nucleo-no-cumple` (1 fuga): la política de privacidad enumera lo que se envía al embudo
  sin el código del enlace ni el nombre del producto; la spec copió el texto de la Respuesta P1 sin contrastarlo con el
  cuerpo del aviso (`08-auditor-ciego:auditor-02`, `05-revisor-ux-vuelta1:revisor-ux-01`).
- `tests/diaria-candado-tomado-por-el-arranque` (3.ª tarea, como en #64 y #66): la prueba que corre `plataforma/tareas`
  el mismo día del arranque ve las diarias saltadas; hay que mover el reloj al día siguiente (`02-probador-rojo:probador-rojo-01`).
- `factory/riesgo-avisos-sin-regla`: `capabase_core/src/embudo/` hace envíos irreversibles a un tercero y no tiene regla de
  riesgo (`07-revisor-riesgo:revisor-riesgo-01`). `spec/privacidad-envio-externo`: un envío de datos personales a un
  sistema externo chocó con la política publicada y bloqueó la spec (`09-director:director-02`).
- Una vez cada una: el pedido citó §1.10 como pantallas y RN-09 con otro sentido (`spec/cita-del-pedido-no-coincide`,
  `00-recepcion:recepcion-01`, `01-redactor-spec:redactor-spec-03`); el redactor no pudo leer la spec de la hermana #89,
  que solo vive en su rama (`factory/hermano-sin-spec-legible`); el candado leyó una regex de grep como ruta y bloqueó
  `pnpm --filter <carpeta>` (ya enviadas); PR borrador ya abierto al desbloquear (HTTP 422) y etiqueta de disparo quitada
  y repuesta (`09-director:director-01`, `director-03`).
**Destino:** issue pedido para que la sesión no entregue los datos internos de la empresa y pregunta para smorales-ia
sobre el texto de privacidad; `factory/hermano-sin-spec-legible` y `spec/fa137-mencion-en-prosa` al buzón; al PR de
reglas, la regla de las diarias del arranque, la regla de riesgo de `src/embudo/` y una fila del índice.

### 2026-12-29 — Tarea #89 · Términos y privacidad: propuesta completa de los textos y correcciones de la portada
**Contexto:** versión 0.2 de los términos y la privacidad del nicho jurídico (`capausuario_nicho_juridico/lib/legal.ts`), aún
«preliminar», con el texto entero en el Anexo A de la spec y C11 comparándolo con un diff; arreglos de la portada y de la
tarjeta de plan. Riesgo medio, auditoría PASA. Esperó la reserva mientras #82 entraba a `dev` y tocaba el mismo archivo.
**Números:** 147,9 min (PR 63,2, gate 25,1, auditoría 20,7) · gate 3 verdes / 0 rojos · revisión 11 aprobado, 1 cambios ·
otra vuelta del aprobador 1 · retomas 0 · esperas 1 · 0 relanzados · capturas 26 válidas, 1 inválida
(`05-revisor-codigo-vuelta1`) · 45 ítems · 4 «no encontrado» · 1 fuga en las capturas (2 contadas en el barrido).
**Inconvenientes:**
- `spec/anexo-literal-vs-mezcla`: C11 pedía `legal.ts` idéntico al Anexo A y #82 ya había sumado a `dev` dos párrafos sobre
  el aviso al sitio de ventas; quitarlos dejaba la política desmentida por el código, así que ganó la skill y el aprobador
  aceptó C11 con ese agregado (`08-auditor-ciego:auditor-ciego-01`, `05-revisor-seguridad-vuelta3:revisor-seguridad-02`,
  `06-aprobador-vuelta2:aprobador-02`, `09-director:director-02`).
- `git/conflicto-en-texto-legal` (motivo de la vuelta 2 del aprobador): al resolver el conflicto, la frase de #82 quedó al
  final de un párrafo que dice «solo para prestar el servicio»; pasó a párrafo propio en la vuelta 3
  (`06-aprobador-vuelta2:aprobador-01`, `05-revisor-codigo-vuelta2:revisor-codigo-01`).
- `git/revision-tras-mezcla-con-integracion` y `mezcla/hook-cierre-revierte-archivos-de-la-integracion`: en la vuelta por
  conflicto, el diff de siempre ya no mostraba la vuelta y el hook de cierre del constructor devolvió a HEAD tres archivos
  que traía la mezcla; se repusieron desde `MERGE_HEAD` antes del commit (`05-revisor-seguridad-vuelta2:revisor-seguridad-01`,
  `09-director:director-01`).
- `spec/texto-legal-plazos-humanos`: el texto trae plazos comerciales (devolución, avisos de precio y de cierre, baja y
  entrega de datos) que solo cumple una persona; quedan para smorales-ia antes de quitar «preliminar»
  (`01-redactor-spec:redactor-spec-02`, `05-revisor-seguridad-vuelta3:revisor-seguridad-03`, `06-aprobador-vuelta1:aprobador-01`).
- `spec/rn-02-exportar-sin-pantalla`: RN-02, RF-13, la tarjeta del plan y el diálogo de cancelar prometen «exportar» y
  ninguna pantalla lo ofrece; los textos públicos pasaron a «ver y descargar» (`01-redactor-spec:redactor-spec-01`,
  `05-revisor-ux-vuelta1:revisor-ux-01`).
- `factory/riesgo-avisos-sin-regla`: el texto legal del nicho y las preguntas frecuentes comunes salen riesgo bajo
  (`07-revisor-riesgo:revisor-riesgo-01..02`). `ui/esqueleto-no-sigue-al-contenido`: el esqueleto de la tarjeta de plan
  quedó con una línea menos las tres vueltas (`05-revisor-ui-vuelta1..3:revisor-ui-01`, baja).
- Una vez cada una: los `git grep` de «Verifica» sin `':(exclude).fabrica'` (FA-137, 1 fuga; `08-auditor-ciego:auditor-ciego-02`);
  `riesgo.mjs 89` responde «alto» por uso incorrecto (`08-auditor-ciego:auditor-ciego-04`); node_modules incompleto
  (`02-probador-rojo:probador-rojo-01`); un heredoc de pruebas frenado por el guardia (1 fuga, `02-probador-rojo:probador-rojo-02`);
  falta la fila de los textos legales en el índice (`00-recepcion:recepcion-01`).
**Destino:** `spec/anexo-literal-vs-mezcla`, `git/revision-tras-mezcla-con-integracion`, `factory/git-grep-exclusion-fabrica`
y `metodo/texto-legal-contraste-controles` al buzón; issues pedidos con las preguntas de los plazos y de exportar; al PR
de reglas, riesgo medio para los textos públicos, la fila del índice y una pregunta de batería.

### 2026-12-29 — Tarea #90 · Baja de la cuenta: cancelar el cobro en la pasarela y dar pantalla para exportar y dar de baja
**Contexto:** la baja de la empresa (`DELETE` de la cuenta) cancela antes el cobro en la pasarela, y la sección «Tus datos»
del paquete común ofrece exportar y dar de baja. Riesgo alto (cobro), auditoría PASA. La Spec no tiene esa baja: la spec
de la tarea partió de `capabase_core/docs/PRIVACIDAD.md` §6-7.
**Números:** 167,3 min (pruebas 93,1, gate 23,9, auditoría 15,8) · gate 3 verdes / 0 rojos · revisión 7 aprobado, 5 cambios ·
otra vuelta del aprobador 2 · retomas 0 · esperas 2 · 0 relanzados · capturas 27 válidas, 0 inválidas · 50 ítems ·
7 «no encontrado» · 0 fugas.
**Inconvenientes:**
- `ui/dialogo-sin-alto-maximo` (motivo de la vuelta 1 del aprobador, 3.ª tarea): el diálogo de baja usa `AlertDialogContent`
  sin alto máximo ni desplazamiento y a 375 px los botones quedan fuera de la pantalla; se tomó el patrón de los diálogos
  vecinos (`06-aprobador-vuelta1:aprobador-01`, `05-revisor-ux-vuelta1:revisor-ux-01`, `05-revisor-ui-vuelta1:revisor-ui-01`,
  `03-constructor-vuelta2:constructor-01`). En la misma vuelta, `ui/select-toque-menor-44`: botones de 40 px en el teléfono
  (`06-aprobador-vuelta1:aprobador-02`).
- `ui/break-words-en-grid-auto-desborda` (motivo de la vuelta 2): el pendiente de la vuelta 1 cambió `break-all` por
  `break-words` en el nombre de la cuenta, pero dentro de una rejilla sin `grid-cols` la columna implícita crece con la palabra
  y el diálogo volvió a desbordar; se arregló con `grid-cols-1` en la vuelta 3 (`06-aprobador-vuelta2:aprobador-01`,
  `05-revisor-codigo-vuelta2:revisor-codigo-01`, `03-constructor-vuelta3:constructor-01`, `09-director:director-02`).
- `tests/desborde-medido-por-nombre-de-clase`: C15 seguía verde con el desborde porque jsdom no mide anchos y la prueba solo
  mira la clase; la medición real fue una réplica en Chrome de otro revisor, porque el de UI no pudo medir (candado con la
  ruta en variable, `factory/candado-grep-variable`) (`06-aprobador-vuelta2:aprobador-02`, `06-aprobador-vuelta3:aprobador-01`,
  `05-revisor-ui-vuelta3:revisor-ui-01`).
- `cobro/baja-manual-con-suscripcion-externa`: con un pago manual sobre una cuenta que tiene la suscripción de la pasarela
  viva, la baja no la cancela y el diálogo promete que no hay más cobros; cumple la spec y queda para smorales-ia
  (`05-revisor-codigo-vuelta1:revisor-codigo-01`, `06-aprobador-vuelta3:aprobador-02`, `07-revisor-riesgo:revisor-riesgo-02`).
- `api/get-que-escribe-almacenamiento`: `Suscripciones.deEmpresa` crea la suscripción si falta, así que un camino que promete
  «no cambia nada» puede escribir antes de fallar (`05-revisor-seguridad-vuelta1:revisor-seguridad-03`, `-vuelta3:revisor-seguridad-03`,
  `08-auditor-ciego:auditor-ciego-03`). `secretos/error-proveedor-en-log`: el saneo del error de la pasarela vive en cada
  adaptador y no en el contrato `ProveedorCobro` (`05-revisor-seguridad-vuelta1:revisor-seguridad-02`).
- `ui/termino-de-rubro-en-pantalla-comun`: «las operaciones» en un texto del paquete común (`01-redactor-spec:redactor-spec-02`,
  `08-auditor-ciego:auditor-ciego-02`); sigue la duda abierta.
- Una vez cada una: el redactor agotó turnos antes del borrador (`01-redactor-spec:redactor-spec-05`); node_modules atrasado
  (`02-probador-rojo:probador-rojo-01`); un literal de un `.md` partido por el ancho de línea (`03-constructor-vuelta1:constructor-03`);
  `issue.md` cambia su fecha al retomar y ensucia el árbol antes de mezclar (`09-director:director-01`); una exclusión sin caso
  que la distinga (`05-revisor-codigo-vuelta1:revisor-codigo-02`); falta la fila de la baja en el índice (`00-recepcion:recepcion-01`).
**Destino:** `ui/break-words-en-grid-auto-desborda` y `tests/desborde-medido-por-nombre-de-clase` al buzón; issue pedido con
la pregunta de la baja con pago manual; al PR de reglas, el diálogo con alto máximo, el toque de 44 px y el contenedor del
texto largo en stack-app §Móvil, y la fila de la baja en el índice con su pregunta de batería.

### 2026-12-29 — Tarea #91 · Cobro: ningún pago se pierde y ningún rechazo ajeno deja en mora
**Contexto:** la revisión de cobros también mira las cuentas suspendidas por fin de la prueba o por cancelación y corre antes
que la de pruebas (cambio pedido a propósito, contra RF-23 y RF-28 de la Spec); un evento de pago a medias se reintenta; un
pago de una empresa inexistente avisa a los operadores. Riesgo alto (cobro y tareas), auditoría PASA. Corrió en paralelo con
#90 y trajo RO-120 a mitad de camino con la mezcla de `dev`.
**Números:** 159,8 min (pruebas 77,1, gate 26,0, construcción 22,2) · gate 2 verdes / 1 rojo · revisión 7 aprobado, 1 cambios,
1 omitida · otra vuelta del aprobador 2 · retomas 0 · esperas 2 · 2 relanzados · capturas 25 válidas, 0 inválidas ·
47 ítems · 5 «no encontrado» · 2 fugas en las capturas (1 contada en el barrido).
**Inconvenientes:**
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99, 1 fuga; motivo de la vuelta 1 del aprobador y del gate rojo): la
  spec listó cuatro pruebas que fijan el orden de `TAREAS` y omitió `test/tareas.test.ts` (`06-aprobador-vuelta1:aprobador-02`,
  `09-director:director-01`, `04-probador-gate-vuelta1:probador-gate-02`, `03-constructor-vuelta1:constructor-02`,
  `02-probador-rojo-vuelta2:probador-rojo-02`).
- `tests/diaria-candado-tomado-por-el-arranque` (RO-120; también en la vuelta 1): C5 corría las diarias con la fecha del
  arranque y las vio todas «saltada»; RO-120 llegó con la mezcla de `dev`, así que no cuenta como fuga
  (`06-aprobador-vuelta1:aprobador-01`, `04-probador-gate-vuelta1:probador-gate-01`, `03-constructor-vuelta1:constructor-01`,
  `09-director:director-02`).
- `spec/reintento-sin-aislamiento-en-lote` (motivo de la vuelta 2): al volver reintentable un evento a medias, uno que falla
  siempre frenaba al resto del lote en cada corrida; la vuelta 3 sigue con los demás y relanza el primer error al final
  (`06-aprobador-vuelta2:aprobador-01`, `05-revisor-codigo-vuelta2:revisor-codigo-01`, `02-probador-rojo-vuelta3:probador-rojo-01`,
  `03-constructor-vuelta3:constructor-v3-01`). Ligado: `api/orden-de-eventos-en-lote` (seguir tras un pago que falla deja que
  un rechazo del mismo lote abra una mora, `08-auditor-ciego:auditor-ciego-02`), `api/reintento-repite-efectos` (un corte tras
  escribir el estado pierde avisos, `05-revisor-codigo-vuelta2:revisor-codigo-02`) y `api/reintento-en-curso` (la marca no
  distingue en curso de cortado, deuda baja; `05-revisor-codigo-vuelta3:revisor-codigo-01`).
- `spec/como-hoy-sin-definir`: la spec decía «rechaza, como hoy» sin decir qué hacía hoy `aplicar` con el resto del lote, y
  el constructor lo cambió sin que un criterio lo midiera (`08-auditor-ciego:auditor-ciego-01`).
- `spec/aviso-pago-sin-empresa` y `api/aviso-sin-empresa-huerfano`: el aviso por un pago de una empresa inexistente no tiene
  texto en la Spec, reusa el de «pago sin plan» (remite a la consola) y queda guardado bajo una empresa que no existe
  (`01-redactor-spec:redactor-spec-02`, `05-revisor-ux-vuelta2:revisor-ux-01`, `05-revisor-seguridad-vuelta2:revisor-seguridad-01`).
- `spec/rf-23-sincroniza-suspendidas`: el pedido cambia RF-23 y RF-28 a propósito y la Spec sigue diciendo lo contrario
  (`00-recepcion:recepcion-01`, `01-redactor-spec:redactor-spec-01`).
- Una vez cada una: la recepción dio por pendientes puntos que #63 ya había construido (`metodo/medir-premisa-antes-de-construir`,
  `01-redactor-spec:redactor-spec-03`); el redactor sin Edit (`01-redactor-spec:redactor-spec-04`); el candado niega un comando
  que nombra node_modules (`02-probador-rojo-vuelta2:probador-rojo-03`); `@sentry/nextjs` sin instalar en el contenedor
  (`02-probador-rojo:probador-rojo-02`); el guardia frena un grep con el nombre de la CLI (`05-revisor-seguridad-vuelta3:revisor-seguridad-03`);
  un campo nuevo dentro de una constante `POR_CONFIRMAR_*` que el gate no puede verificar (`07-revisor-riesgo:revisor-riesgo-02`).
**Destino:** `spec/reintento-sin-aislamiento-en-lote`, `spec/como-hoy-sin-definir`, `metodo/medir-premisa-antes-de-construir`
y `factory/redactor-sin-edit` al buzón; issues pedidos con las preguntas de RF-23/RF-28 y del aviso de un pago sin empresa;
al PR de reglas, la fila del cobro en el índice con su pregunta de batería.

### 2026-12-29 — Tarea #92 · Cobro: una sola suscripción viva por empresa y corte cierto al cancelar
**Contexto:** una sola regla de «suscripción viva» y de la pasarela que la cobra (`plataforma/suscripciones.ts`), usada por
los cambios de plan, la baja y la consola; la baja cancela en la pasarela antes de borrar; una cuenta por pasarela con su
período vencido entra en mora. Riesgo alto (cobro, plataforma y avisos), auditoría PASA. Esperó dos horas y media por
archivos reservados de #82 y #91, y al retomarla la spec se rehízo antes de traer `dev`.
**Números:** 222,2 min (pruebas 169,7, casi todo en espera; auditoría 12,2; spec 12,1) · gate 1 verde / 0 rojos · revisión
4 aprobado, 0 cambios, 0 omitidas · otra vuelta del aprobador 0 · retomas 0 · esperas 3 · 0 relanzados · capturas 13
válidas, 0 inválidas · 26 ítems · 4 «no encontrado» · 0 fugas en las capturas (1 contada en el barrido).
**Inconvenientes:**
- `factory/retomar-sin-traer-integracion` (severidad alta): al retomar la espera, «respuestas» dio RESPEC antes de mezclar
  `dev` y el redactor reescribió la spec sin ver `cobro/baja.ts` de #90; el constructor midió la premisa y la rama ya traía
  `dev` (`01-redactor-spec:redactor-spec-01`, `09-director:director-01`, `03-constructor-vuelta1:constructor-01`).
- `factory/spec-integracion-sin-medir-forma-de-respuesta`: la spec pidió 200 para `POST plataforma/orgs/:id/payments`, que
  responde 201 desde antes y estaba fuera de alcance; las pruebas esperan 201 (`02-probador-rojo:probador-rojo-01`,
  `06-aprobador-vuelta1:aprobador-01`, `08-auditor-ciego:auditor-01`).
- `tests/integracion-sin-origin-csrf` (RO-118, 1 fuga; 2.ª tarea tras #67): las pruebas nuevas de cobro y de la baja mutan
  con cookie sin `Origin`, así que la protección contra pedidos de otro sitio no se prueba
  (`05-revisor-seguridad-vuelta1:revisor-seguridad-02`).
- `spec/suscripcion-viva-sin-definicion` y `spec/respuestas-sin-volver-a-la-spec`: la Spec no define la suscripción viva,
  ni la mora de 12 días por pasarela, ni el texto del aviso a operadores por esa mora, ni la baja de la cuenta; la spec de
  la tarea los fijó como supuestos (`01-redactor-spec:redactor-spec-02` a `redactor-spec-05`).
- `api/marca-pasarela-de-suscripcion`: con Lemon Squeezy el intento guarda su propio id, así que tras un pago manual la
  pasarela de la suscripción quedaba desconocida; se agregó la marca `proveedorSuscripcion`, que se escribe en
  `pagoConfirmado` y se borra junto a `suscripcionExterna` (`03-constructor-vuelta1:constructor-03`, `08-auditor-ciego:auditor-02`).
- `reutilizacion/fila-aviso-duplicada`: `contratar.ts` sigue decidiendo con el proveedor del último pago, no con la regla
  nueva; fuera de alcance, lo toma el issue #123 (`05-revisor-codigo-vuelta1:revisor-codigo-01`).
- Una vez cada una: la consola dice «procesador de pagos» y los avisos nuevos «pasarela» (`ui/termino-doble-pasarela`,
  `05-revisor-ux-vuelta1:revisor-ux-01`); `riesgo.mjs` no sube a alto un campo nuevo de `interface Suscripcion` en
  `types.ts` ni un plazo nuevo que depende de la pasarela (`factory/riesgo-tipo-persistido-suscripcion` y
  `factory/riesgo-plazo-supuesto-pasarela`, `07-revisor-riesgo:revisor-riesgo-02` y `-03`); `pnpm --filter
  capa_estructura_sass` corre sin error y sin pruebas, porque el paquete se llama `@capabase/estructura`
  (`comandos/pnpm-filter-nombre-paquete`, `08-auditor-ciego:auditor-03`); la recepción propuso partir un issue con tres RF
  (`spec/rf-multiples`, `00-recepcion:recepcion-01`).
**Destino:** `factory/retomar-sin-traer-integracion` al buzón; issue pedido con la pregunta de la suscripción viva y las
reglas de cobro que no están en la Spec, e issue pedido a código para que las pruebas manden `Origin`; al PR de reglas, la
línea de RO-118 para quien escribe pruebas, la marca `proveedorSuscripcion` en plataforma-datos y la fila de la suscripción
viva y de las rutas de cobro en el índice con su pregunta de batería.

### 2026-12-30 — Tarea #93 · Escritura: no cortar textos largos ni generar sin una persona de la operación
**Contexto:** el núcleo deja de cortar en silencio los textos largos (máximos de 30.000 y 300 caracteres con un 400 al
pasarlos y un aviso al leerlos) y no deja aprobar ni generar si una persona de la operación no tiene su etiqueta en la
matriz (`requiredPeople` en `lib/pack.ts` del jurídico); la revisión conserva lo escrito tras un guardado rechazado.
Riesgo alto (motor, plantillas y el pack del jurídico), auditoría PASA, PR #124. Esperó casi cuatro horas por archivos
reservados de #82 y #89 a #92.
**Números:** 371,1 min (pruebas 237,1, casi todo en espera; construcción 57,1; gate 24,6) · gate 3 verdes / 0 rojos ·
revisión 5 aprobado, 7 cambios, 0 omitidas · otra vuelta del aprobador 2 · retomas 0 · esperas 5 · 0 relanzados ·
capturas 27 válidas, 0 inválidas · 62 ítems · 7 «no encontrado» · 0 fugas en las capturas (1 contada en el barrido).
**Inconvenientes:**
- `ui/borrador-sin-guardar-no-bloquea` (severidad alta, vuelta 1 del aprobador): la spec pidió conservar el borrador tras
  un 400 y nadie dijo qué pasa con «Aprobar y generar», que quedó habilitado con un valor en pantalla que no se guardó y
  con el pie diciendo «Cambios guardados» (`06-aprobador-vuelta1:aprobador-01`, `05-revisor-ui-vuelta1:revisor-ui-01`,
  `05-revisor-ux-vuelta1:revisor-ux-01`, `05-revisor-codigo-vuelta1:revisor-codigo-01`, `08-auditor-ciego:auditor-02`).
- `ui/error-deshabilita-reintento` (1 fuga de la Regla D, vuelta 2 del aprobador): el pendiente de la vuelta 1
  deshabilitó la casilla «Confirmar» por cualquier error de guardado; cuando falló la propia confirmación no quedó cómo
  reintentar hasta recargar. Se ató el bloqueo a «hay un valor sin guardar» (`06-aprobador-vuelta2:aprobador-01`,
  `05-revisor-ux-vuelta2:revisor-ux-01`, `05-revisor-ui-vuelta2:revisor-ui-01`, `09-director:director-01`).
- `ui/error-huerfano-bloquea`: el error de un campo apagado (fiador) o de una tarjeta desmontada seguía bloqueando aprobar
  y generar sin fila donde corregirlo (`06-aprobador-vuelta2:aprobador-02`, `05-revisor-codigo-vuelta2:revisor-codigo-02`,
  `05-revisor-codigo-vuelta3:revisor-codigo-01`). `ui/aviso-persistente-sin-limpieza` (2.ª tarea tras #67): la nota de
  lectura larga no se quitaba al acortar el valor (`05-revisor-codigo-vuelta1:revisor-codigo-02`).
- `api/lectura-de-archivo-en-ruta-caliente`: leer la matriz Word en cada guardado de la revisión sumó un error sin manejar
  a rutas que antes no dependían del archivo; se le puso un `try/catch`, pero su log no distingue archivo ausente de Word
  ilegible (`api/log-sin-causa`) (`05-revisor-seguridad-vuelta1:revisor-seguridad-01`, `06-aprobador-vuelta1:aprobador-02`,
  `05-revisor-seguridad-vuelta2:revisor-seguridad-02`).
- `factory/pendiente-seguridad-sin-test`: la lógica del núcleo de las vueltas 2 y 3 quedó sin prueba en el repo porque un
  archivo de prueba fuera de §4 rompe CE1 (`06-aprobador-vuelta2:aprobador-03`, `07-revisor-riesgo:revisor-riesgo-03`,
  `09-director:director-02`).
- `spec/maximos-y-personas-fuera-de-spec`: los máximos, el 400, el aviso de lectura larga y el bloqueo por persona sin
  etiqueta vienen del issue y no están en la Spec; tampoco hay texto para «cambios sin guardar» y el aviso de persona no se
  recalcula al abrir la revisión (`08-auditor-ciego:auditor-04`, `01-redactor-spec:redactor-spec-01`, `-02`,
  `06-aprobador-vuelta1:aprobador-03`, `06-aprobador-vuelta3:aprobador-02`).
- Una vez cada una: las pantallas de revisión borraban el borrador en un `finally` (`ui/borrador-perdido-en-error`,
  `01-redactor-spec:redactor-spec-03`); al quitar el corte hubo que no volver a medir lo ya guardado
  (`api/validar-solo-lo-nuevo`, `03-constructor-vuelta1:constructor-03`); `riesgo.mjs` deja bajo un cambio de `lib/pack.ts`
  que bloquea la generación (`factory/riesgo-pack-bloquea-generacion`, `07-revisor-riesgo:revisor-riesgo-02`); la suite
  completa de vitest no nombra los archivos de prueba (`tests/vitest-resumen-no-lista-archivos`,
  `08-auditor-ciego:auditor-01`); el revisor de seguridad leyó por obligación una decisión de un orquestador que este
  proyecto no tiene (`factory/lectura-obligatoria-sin-plataforma`, `05-revisor-seguridad-vuelta1:revisor-seguridad-03`).
**Destino:** al PR de reglas, la propuesta RO-121 (un borrador que sobrevive a un error bloquea lo que lee el valor
guardado, sin quitar el reintento ni sobrevivir a su fila) y la fila de la revisión y los máximos de texto en el índice
con su pregunta de batería; issue pedido con las preguntas de la Spec; `factory/lectura-obligatoria-sin-plataforma` y
`tests/vitest-resumen-no-lista-archivos` al buzón.

### 2026-12-30 — Tarea #123 · Cobro: volver a contratar tras un pago manual no deja dos suscripciones
**Contexto:** `contratar.ts` decide con la regla de la suscripción viva de #92 (`suscripcionViva` y
`pasarelaDeSuscripcion`) en vez del proveedor del último pago, así que volver a contratar tras un pago manual anula la
suscripción viva de la otra pasarela. Riesgo alto (`capabase_core/src/cobro/**`), auditoría PASA, PR #125. El gate esperó
hora y media por un corte de la sesión (límite de uso) y se retomó en otra.
**Números:** 139 min (gate 110,9, casi todo en espera del relevo; auditoría 8,2) · gate 1 verde / 0 rojos · revisión 2
aprobado, 0 cambios, 0 omitidas · otra vuelta del aprobador 0 · retomas 0 · esperas 1 · 1 relanzado · capturas 11
válidas, 0 inválidas · 20 ítems · 3 «no encontrado» · 0 fugas.
**Inconvenientes:**
- `spec/cobro-lemonsqueezy-sin-anular`: con Lemon Squeezy como pasarela viva y elegida, contratar desde impago no anula nada
  (su adaptador no trae `anular`) y la baja sí cancela; la baja da 409 con intentos sin pagar de otro proveedor y
  contratar los ignora; y la regla de anular al volver a contratar vive en una respuesta de #63, no en RF-21
  (`01-redactor-spec:redactor-spec-01` a `-03`, `05-revisor-seguridad-vuelta1:revisor-seguridad-03`,
  `06-aprobador-vuelta1:aprobador-01`). Quedan para el responsable.
- `entorno/node-modules-desfasado` (y `entorno/node-modules-anidado`): al retomar en otra sesión, `node_modules` venía
  atrasado y el typecheck del jurídico falló por `@sentry/nextjs`; `pnpm install --frozen-lockfile` lo arregló (FA-138).
  Una captura anterior lo dio por ausente mirando solo la raíz, cuando pnpm lo instala en la carpeta de la app
  (`02-probador-rojo:probador-rojo-01`, `03-constructor-vuelta1:constructor-02`, `04-probador-gate-vuelta1:probador-gate-01`,
  `09-director:director-01`).
- `api/irreversible-externo-sin-traza` (5.ª tarea): `marcarAnulado` solo marca intentos, así que una suscripción viva sin
  intento se anula en la pasarela sin dejar marca (`05-revisor-codigo-vuelta1:revisor-codigo-01`).
- `spec/nivel-riesgo-esperado`: la recepción previó riesgo bajo para `cobro/**`, que `riesgo.reglas_proyecto` marca alto;
  la spec lo corrigió y el revisor de riesgo lo confirmó con la regla (`01-redactor-spec:redactor-spec-04`,
  `07-revisor-riesgo:revisor-riesgo-01`).
- Una vez cada una: en la nube, `git fetch origin dev` puede no crear `origin/dev` y el fetch con refspec sí
  (`git/fetch-sin-ref-remota`, `08-auditor-ciego:auditor-01`); el núcleo usa nombres en español y la skill pide «código en
  inglés» (`spec/nombres-codigo-espanol-capa-estructural`, 3.ª tarea, `08-auditor-ciego:auditor-03`); el índice no dice
  dónde vive la regla de anular al contratar (`brain/cobro-sin-adr`, `00-recepcion:recepcion-01`).
**Destino:** al PR de reglas, la propuesta RO-122 (una escritura irreversible en una pasarela deja su rastro en la base)
y la regla de anular al contratar en la fila del cobro del índice con su pregunta de batería; issue pedido con P1, P2 y
RF-21; `entorno/node-modules-anidado` y `git/fetch-sin-ref-remota` al buzón.

### 2027-01-01 — Tarea #94 · Lector local: no tomar signos ni rótulos como datos
**Contexto:** el lector local (`capabase_core/src/ai/heuristic.ts`) salta las celdas de signos, quita el rótulo de otro
campo y deja ganar al rótulo más largo; ante la duda, vacío. Riesgo alto solo porque el PR tocó `engine/**`, auditoría
PASA, PR #128. La etapa de pruebas esperó seis horas y media a que #82, #90 y #93 soltaran `engine/capabase.ts`.
**Números:** 451,9 min (pruebas 394, casi todo en espera de archivos reservados; auditoría 9,3) · gate 2 verdes / 0
rojos · revisión 3 aprobado, 1 cambios, 0 omitidas · otra vuelta del aprobador 1 · retomas 0 · esperas 4 · 0
relanzados · capturas 15 válidas, 1 inválida (`00-recepcion`: falta «issue») · 29 ítems · 3 «no encontrado» · 0 fugas.
**Inconvenientes:**
- `dato/cita-literal-del-texto-leido` (y `tests/cita-literal-sin-prueba`): al saltar la celda «:» la cita juntaba solo
  rótulo y valor, dejaba de estar en el texto de la planilla y bajaba el nivel de RF-65; costó la vuelta 1. La vuelta 2
  la armó con el tramo de celdas y el separador de `readers/index.ts`, pero sin prueba en el repo
  (`06-aprobador-vuelta1:aprobador-01`, `05-revisor-codigo-vuelta1:revisor-codigo-01`, `03-constructor-vuelta2:constructor-02`).
- `factory/pendiente-seguridad-sin-test` (8.ª tarea): ese arreglo no pudo sumar su prueba porque el archivo de la spec
  estaba bajo candado y uno nuevo salía de §4 (`06-aprobador-vuelta2:aprobador-01`, `07-revisor-riesgo:revisor-riesgo-03`,
  `09-director:director-02`, `03-constructor-vuelta2:constructor-01`).
- `factory/riesgo-avisos-sin-regla`: `capabase_core/src/ai/**`, que el motor y el ingreso importan para leer cada dato,
  no tiene regla de riesgo; la recepción lo estimó bajo midiendo solo el archivo y no a sus llamadores
  (`07-revisor-riesgo:revisor-riesgo-02`, `01-redactor-spec:redactor-spec-03`, alias de `spec/nivel-riesgo-esperado`).
- `spec/lector-local-sin-requisito` y `spec/cita-del-pedido-no-coincide` (2.ª tarea): el issue citaba RN-10 y RF-63,
  que tratan de otra cosa; las reglas del lector local solo están en el issue, `CLAUDE.md` y ADR-013, y el índice no
  tiene fila para `src/ai/` (`01-redactor-spec:redactor-spec-01..02`, «no encontrado»). Un campo de opciones acepta un
  texto fuera de su lista, conducta previa (`spec/enum-fuera-de-options`, `08-auditor-ciego:auditor-ciego-03`).
- `spec/alcance-no-cambio-colateral`: unificar la posición del valor con el calce del rótulo cambió una lectura no
  pedida (un alias dentro de otra palabra antes del rótulo real); la sonda del auditor lo vio, ninguna prueba lo fija
  (`08-auditor-ciego:auditor-ciego-02`).
- `api/origen-del-dato-en-regex` (2.ª tarea, con #65): la regex nueva se revisó por el origen de su patrón (alias del
  pack escapados con `aliasRegex`, alias vacío filtrado) y por backtracking sobre el texto subido
  (`05-revisor-seguridad-vuelta1:revisor-seguridad-03`, `05-revisor-seguridad-vuelta2:revisor-seguridad-02`).
- Una vez cada una, ya en el libro mayor: `node_modules` atrasado al retomar (`entorno/node-modules-desfasado`, FA-138),
  comandos de la spec escritos sin correr (`factory/redactor-sin-bash-ni-edit`), `issue.md` sucio antes de mezclar
  (`director/issue-md-fecha-ensucia-arbol`, 2.ª tarea), el guardia que no se rodea (`factory/candado-no-se-rodea`, FA-141).
**Destino:** al PR de reglas, la propuesta RO-123 (una regex del núcleo toma su patrón del pack y no se cuelga con el
texto del usuario), riesgo alto para `capabase_core/src/ai/**` y la fila del lector local en el índice con sus
preguntas de batería; issue pedido de las dos pruebas del lector y otro con las preguntas de la Spec.

### 2027-01-01 — Tarea #95 · Escritura: exigir solo lo que usa la matriz y respetar los números
**Contexto:** la escritura deja de exigir los datos que la matriz vigente no usa (van a una sección aparte de la
revisión), respeta los decimales de los dividendos (`keepDecimals`), escribe «No tiene» sin bodega ni estacionamiento y
pone la nacionalidad en femenino. Riesgo alto (motor y plantilla fija), auditoría PASA, PR #133. La etapa de pruebas
esperó casi tres días a que #82 y #89 a #94 soltaran `engine/capabase.ts`, `types.ts` y `lib/pack.ts`; al volver, el
issue traía un agregado y la spec se rehizo.
**Números:** 4295,3 min (pruebas 4213,7, casi todo en espera de archivos reservados) · gate 2 verdes / 0 rojos ·
revisión 5 aprobado, 3 cambios, 0 omitidas · otra vuelta del aprobador 1 · retomas 0 · esperas 6 · 1 relanzado
(redactor-spec, dos veces, para sumar archivos a §4) · capturas 20 válidas, 0 inválidas · 37 ítems · 4 «no
encontrado» · 1 fuga.
**Inconvenientes:**
- `api/premisa-de-llamador-se-verifica-en-cada-llamador` (3.ª tarea, con #67 y #93): el núcleo cambió dos propiedades
  de un campo y la app siguió leyendo la vieja. La fila de la revisión leía `field.required` del pack y pintaba
  obligatorio un dato que el núcleo ya no exige; `toEditable` llamaba a `formatNumber` sin `keepZeros` y un cruce
  guardaba el dividendo sin sus ceros. La spec listó el núcleo y el pack, no a sus lectores en la app; costó la vuelta
  1 (`06-aprobador-vuelta1:aprobador-01..02`, `05-revisor-ui-vuelta1:revisor-ui-01..02`,
  `05-revisor-ux-vuelta1:revisor-ux-01`, `05-revisor-codigo-vuelta1:revisor-codigo-01`, `03-constructor-vuelta2:constructor-01`).
- `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99, 1 fuga): la spec cambió la frase de nacionalidad y no listó
  `tests/flujo-escritura.test.ts`, que la fija (`02-probador-rojo:probador-rojo-01`); escribir siempre `unusedFields`
  rompió una prueba que exige que un registro de antes no gane claves (`03-constructor-vuelta1:constructor-01`).
- `tests/caso-negativo-discriminante`: la prueba «un porcentaje no cambia» usaba 4.5, que pasa con la opción aplicada o
  sin aplicar (`05-revisor-codigo-vuelta2:revisor-codigo-01`, `06-aprobador-vuelta2:aprobador-02`).
- `spec/reglas-escritura-fuera-de-spec` y `spec/adr-010-datos-fuera-de-matriz`: las reglas del issue no están en la
  Spec (RF-60 y RF-61, citadas, tratan otra cosa) y ADR-010 sigue pidiendo confirmar deslindes y superficies aunque la
  matriz no los use; gana el ADR y queda la pregunta (`01-redactor-spec:redactor-spec-01..02`).
- `factory/riesgo-pack-bloquea-generacion` (2.ª tarea, con #93) y `factory/riesgo-avisos-sin-regla`: `lib/pack.ts` (los
  datos que la escritura imprime) y `capabase_core/src/util/chile.ts` (montos y RUT de todos los SaaS) salen «bajo» en
  el script de riesgo (`07-revisor-riesgo:revisor-riesgo-02..03`).
- `factory/retomar-sin-traer-integracion` (2.ª tarea): la spec se rehízo sobre la base del 29-dic, sin lo que ya había
  entrado a dev (`personIssues` de #93 no estaba en la rama), porque la mezcla va después (`01-redactor-spec:redactor-spec-03`,
  `09-director:director-01`); el cambio del issue era un «Agregado» y se trató como «Respuestas»
  (`factory/respuestas-como-agregado`, 2.ª tarea, `01-redactor-spec:redactor-spec-04`).
- Una vez cada una, ya en el libro mayor: el candado frena `sed` con asteriscos, un `grep -E` con `*`, `vitest run`
  con la ruta de un test bajo candado y una redirección al revisar un `.docx`
  (`factory/escribir-solo-con-write-edit`, `comandos/comodin-bloqueado-por-candado`,
  `factory/candado-redireccion-nombra-test`); nuevas, solo captura: un Edit que perdió el espacio final
  (`factory/edit-espacio-final`), un commit antes de `estado.mjs vuelta` (`estado/commit-antes-de-vuelta`) y un espacio
  tras una coma sin prettier (`tests/formato-sin-prettier`).
**Destino:** al PR de reglas, la propuesta RO-125 (un cambio del núcleo en cómo se exige o se formatea un campo se sigue
en cada lector de las apps), riesgo para `lib/pack.ts` y `util/chile.ts` y la fila del obligatorio por matriz en el
índice con sus preguntas de batería; issue pedido con las preguntas de la Spec y de ADR-010;
`factory/respuestas-como-agregado` y `tests/caso-negativo-discriminante` al buzón.

### 2027-01-01 — Tarea #48 · Lección a código: el día de Santiago en un solo lugar
**Contexto:** el issue pedía juntar cuatro copias del cálculo del día en Santiago, pero #63 ya lo había hecho el 22-dic
(`santiagoDay` en `capabase_core/src/util/chile.ts`). La tarea quedó en la mitad que faltaba: una prueba del núcleo que
hace de guardia en el paso test del gate (`capabase_core/test/dia-santiago-unico.test.ts`). Riesgo bajo, auditoría
PASA, PR #141.
**Números:** 37 min (gate 15,6, auditoría 7,4) · gate 1 verde / 0 rojos · revisión 2 aprobado, 0 cambios, 0 omitidas ·
otra vuelta del aprobador 0 · retomas 0 · esperas 0 · 0 relanzados · capturas 11 válidas, 0 inválidas · 16 ítems · 3
«no encontrado» · 0 fugas.
**Inconvenientes:**
- `factory/leccion-a-codigo-premisa-vieja`: el issue se disparó con la premisa vieja; el libro mayor ya decía que #63
  lo había resuelto en `dev` y el issue siguió abierto sin cambio. La recepción no halló la función y dudó de cerrar el
  pedido (`00-recepcion:recepcion-01`, `01-redactor-spec:redactor-spec-01`, `06-aprobador-vuelta1:aprobador-01`,
  `09-director:director-01`).
- `tests/quitador-comentarios-duplicado`: `capabase_core/test/` ya tiene dos quitadores de comentarios distintos
  (`topes-cuerpo` de #46 y el nuevo); una tercera guardia debería usar uno común
  (`05-revisor-codigo-vuelta1:revisor-codigo-01`, `08-auditor-ciego:auditor-02`).
- `tests/guardia-sobre-fuente-gemelo-real` (amplía RO-119): los casos de la guardia prueban el buscador con textos de
  una línea; el auditor inyectó la copia prohibida en cada archivo real de `src/` para descartar un verde en falso
  (`08-auditor-ciego:auditor-01`).
- Decisión: el «chequeo del gate» de una lección del núcleo es una prueba vitest en `capabase_core/test/`, no un paso
  nuevo del workflow (`tests/guardia-fuente-unica`, `01-redactor-spec:redactor-spec-02`); la recepción había previsto
  que quedaría bloqueada.
**Destino:** al buzón para la fábrica, `factory/leccion-a-codigo-premisa-vieja`; al PR de reglas, la fila del día de
Santiago y de las guardias del núcleo en el índice, con sus preguntas de batería; `duplicado/dia-en-santiago` pasa a
escalón código cuando «Closes #48» llegue a `main`.

### 2027-01-01 — Tarea #96 · Escritura: datos que faltan de mandatario, crédito, inmueble y proyecto
**Contexto:** la escritura del jurídico suma unos 56 datos que pidió el issue (mandatario, representante de la mutuaria,
crédito, gracia, unidad, proyecto, banco y apoderado) y una marca del núcleo para los vacíos opcionales (`blankOk`).
Corrió en paralelo con #95 sobre `capabase.ts`, `types.ts` y `pack.ts`; la vuelta 3 fue la mezcla con #95. Riesgo alto,
auditoría PASA, PR #143.
**Números:** 4356 min (4257 en pruebas, en espera; spec 20,9, auditoría 17,2) · gate 3 verdes / 0 rojos · revisión 9
aprobado, 3 cambios, 0 omitidas · 3 vueltas (2 extra; otra vuelta del aprobador 1) · retomas 0 · esperas 9 · 1
relanzado · capturas 28 válidas, 0 inválidas · 49 ítems · 5 «no encontrado» · 0 fugas.
**Inconvenientes:**
- `spec/marca-confirmacion-dos-sitios` (costó la vuelta 1): la marca `blankOk` se aplicó al leer (`extractFields`) y no
  en el recálculo tras `reviewFields`; el núcleo calcula `requiresConfirmation` en dos lugares y la spec los nombraba
  como uno (`06-aprobador-vuelta1:aprobador-01`, `05-revisor-codigo-vuelta1:revisor-codigo-02`,
  `02-probador-rojo-vuelta2:probador-rojo-03`). La vuelta 2 lo llevó a un ayudante único (`03-constructor-vuelta2:constructor-v2-01`).
- `ui/opcional-sin-salida` (costó la vuelta 1): volver opcional un `requires` o sumar un enum opcional cambió pantallas
  que la spec no midió: el vacío de Mantenedores decía «para poder crear operaciones», la pantalla de lote pinta todo
  `requires` y un Select opcional no se podía vaciar ni mostraba un placeholder propio de lo opcional
  (`06-aprobador-vuelta1:aprobador-02`, `05-revisor-ux-vuelta1:revisor-ux-01`, `05-revisor-ui-vuelta1:revisor-ui-01..02`,
  `05-revisor-ui-vuelta2:revisor-ui-01`, `05-revisor-ux-vuelta2:revisor-ux-01`).
- `api/blankok-y-required`: `blankOk` gana sobre `required` y `humanReview`; hoy ningún campo junta las marcas, pero el
  tipo no lo impide y la mezcla sumó un tercer lugar del motor (`confirmacionesPorMatriz`) con la misma guarda
  (`05-revisor-seguridad-vuelta1:revisor-seguridad-02`, `06-aprobador-vuelta2:aprobador-02`, `07-revisor-riesgo:revisor-riesgo-02`).
- `mezcla/hook-cierre-revierte-archivos-de-la-integracion` (2.ª tarea): en la mezcla con conflicto,
  `cierre-constructor.mjs` devolvió a HEAD tres archivos que solo cambió dev; el director los restauró desde
  `origin/dev` y el aprobador midió contra el padre dev que la mezcla no revertía nada (`09-director:director-01`,
  `06-aprobador-vuelta3:aprobador-01`, `07-revisor-riesgo:revisor-riesgo-03`, `05-revisor-seguridad-vuelta3:revisor-seguridad-01`).
- `metodo/mezcla-propiedad-campo-nuevo`: resolver las marcas no bastó; una función nueva de #95 pisaba la regla propia
  fuera de las marcas (C2 en rojo) y las propiedades por campo de #95 no alcanzaban los campos de #96
  (`03-constructor-vuelta3:constructor-v3-01`, `05-revisor-codigo-vuelta3:revisor-codigo-01`, `08-auditor-ciego:auditor-01`).
- `spec/equivalencias-campo-nuevo`: los campos nuevos de nombre o identificador no se clasificaron para las
  equivalencias (RF-82) y la prueba no lo detecta (`05-revisor-codigo-vuelta1:revisor-codigo-01`, «no encontrado»).
- `spec/campos-fuera-de-rf`: RF-60, RF-61 y RF-63 no enumeran los datos nuevos; entraron por el issue
  (`01-redactor-spec:redactor-spec-01`, «no encontrado» de la recepción).
- Una vez cada una, ya en el libro mayor: un alias corto del lector calzaba con un rótulo más largo
  (`lectura/alias-prefijo-de-otro-campo`, 3.ª tarea), el redactor sin Bash no pudo leer la spec de #95
  (`factory/redactor-sin-bash-ni-edit`), un «Agregado» sin «Respuestas» (`factory/respuestas-como-agregado`), el candado
  frenó `git stash` y un vitest que nombra un test (`factory/constructor-sin-git-stash`,
  `factory/candado-redireccion-nombra-test`); nuevas, solo captura: la matriz de prueba necesita `{mandatario.nombre}`
  (`tests/matriz-de-prueba-sin-persona-obligatoria`), la ceguera frena un Grep con contenido desde la raíz
  (`factory/ceguera-grep-raiz`), `estado.mjs` no anota una orden del responsable (`estado/anotar-orden-responsable`) y
  seguir en paralelo costó la vuelta 3 (`frenos/paralelo-consume-vuelta`).
**Destino:** al PR de reglas, RO-128 (una marca que cambia la confirmación vale en los dos caminos del núcleo), RO-129
(un requires o un enum opcional nuevo se sigue en cada pantalla) y la fila de equivalencias en el índice; issues
pedidos: la prueba de `blankOk` con `required`, la de equivalencias y la pregunta de la Spec; al buzón,
`mezcla/hook-cierre-revierte-archivos-de-la-integracion`, `metodo/mezcla-propiedad-campo-nuevo` y `factory/ceguera-grep-raiz`.

### 2027-01-01 — Tarea #108 · Lectura con IA: no perder datos por respuestas cortadas ni documentos largos
**Contexto:** la lectura con IA pasa a leer por grupos de datos y por partes del documento, reintenta una respuesta
cortada y exige al proveedor no guardar los documentos. Toca el motor común (`capabase_core/src/engine/**`,
`src/ai/`). Riesgo alto, auditoría PASA, PR #138.
**Números:** 4310 min (4250 en pruebas, en espera; spec 8,6, gate 12,8) · gate 2 verdes / 0 rojos · revisión 2
aprobado, 2 cambios, 0 omitidas · 2 vueltas (1 extra; otra vuelta del aprobador 1) · retomas 0 · esperas 6 · 0
relanzados · capturas 16 válidas, 0 inválidas · 36 ítems · 8 «no encontrado» · 1 fuga.
**Inconvenientes:**
- `api/cola-sin-latido` (costó la vuelta 1): la lectura por grupos y el cotejo por partes metían varias llamadas lentas
  dentro de un trabajo de la cola sin renovar la toma ni mirar la cancelación entre llamadas; la toma y la
  cancelación solo se revisan en `step()` y la spec no nombraba la cola (`06-aprobador-vuelta1:aprobador-01`,
  `05-revisor-codigo-vuelta1:revisor-codigo-01`, «no encontrado» de los dos). En la vuelta 2 el corte quedó fuera del
  `try` que absorbe las fallas de la llamada (`03-constructor-vuelta2:constructor-v2-02`,
  `05-revisor-seguridad-vuelta2:revisor-seguridad-03`, `08-auditor-ciego:auditor-ciego-02`).
- `api/costo-ia-sin-tope`: sin el recorte de 60.000 caracteres, un cotejo de un archivo de 25 MB son unas 437 llamadas
  pagadas por petición; el aprobador lo dejó como decisión del responsable (`05-revisor-seguridad-vuelta2:revisor-seguridad-01`,
  `06-aprobador-vuelta2:aprobador-01`, `07-revisor-riesgo:revisor-riesgo-03`).
- `spec/privacidad-proveedor-ia`: ni la Spec ni ADR-013 dicen qué se exige al proveedor de IA; la exigencia de cero
  retención va solo con OpenRouter (`01-redactor-spec:redactor-spec-01`, `05-revisor-seguridad-vuelta1:revisor-seguridad-03`).
- `reutilizacion/tipo-duplicado-sdk` (fuga, 2.ª tarea): el tipo del dato leído con IA se escribió en línea en el motor
  cuando el módulo nuevo ya lo exportaba (`06-aprobador-vuelta1:aprobador-02`).
- `factory/pendiente-seguridad-sin-test`: lo que agregó la vuelta 2 (latido y corte) quedó sin prueba propia porque el
  único archivo de prueba de la spec estaba bajo candado (`05-revisor-codigo-vuelta2:revisor-codigo-01`,
  `07-revisor-riesgo:revisor-riesgo-02`, `06-aprobador-vuelta2:aprobador-02`).
- `spec/readme-copiado-cita-archivo-excluido` (2.ª tarea): `README.md` y `ARQUITECTURA.md` mandan a copiar un
  `.env.example` que no existe (`01-redactor-spec:redactor-spec-02`).
- Una vez cada una: el issue citó RF-45 para la lectura con IA (`spec/cita-del-pedido-no-coincide`, 3.ª tarea), C10
  traía dos RUT distintos como si calzaran (`spec/criterio-con-datos-contradictorios`), una aserción dentro del gateway
  doble la atrapaba el motor (`tests/asercion-atrapada-por-catch-del-motor`), la respuesta cortada viaja en una
  propiedad no enumerable del error (`secretos/propiedad-no-enumerable-en-error`), el nombre del archivo entra sin
  escapar al prompt (`api/prompt-nombre-archivo-sin-escapar`, ya estaba en dev) y una mezcla limpia que toca un archivo
  de la tarea no pide regate (`mezcla/limpia-archivo-compartido-sin-regate`).
**Destino:** al PR de reglas, RO-130 (un trabajo de la cola con varias llamadas lentas renueva la toma y mira la
cancelación entre llamadas), la fila del gateway de IA en el índice y la corrección de `README.md` y `ARQUITECTURA.md`;
issues pedidos: la privacidad del proveedor de IA y el tope de llamadas pagadas; al buzón,
`metodo/peor-caso-contra-limite-de-subida`.

### 2027-01-02 — Tarea #135 · [lección a código] Que los tres almacenes de datos traten igual un registro repetido
**Contexto:** issue pedido de `store/contrato-unico-insert-duplicado` (RO-106). `MemoryStore.insert` pasa a lanzar
«Duplicado» como `FileStore` y `PostgresStore`, y una prueba de contrato corre los mismos casos en los tres. Toca
`capabase_core/src/store/**`: riesgo alto, auditoría PASA, PR #148.
**Números:** 31,8 min (spec 3,6, gate 6, auditoría 11) · gate 1 verde / 0 rojos · revisión 2 aprobado, 0 cambios, 0
omitidas · 1 vuelta (0 extra; otra vuelta del aprobador 0) · retomas 0 · esperas 0 · 0 relanzados · capturas 11
válidas, 0 inválidas · 18 ítems · 2 «no encontrado» · 0 fugas.
**Inconvenientes:**
- `store/contrato-unico-insert-duplicado`: la regla quedó vieja al cerrarse en código: RO-106 sigue diciendo «Hoy no» y
  cita `file-store.ts:143`, cuando la clase está en la 148 y el `insert` en la 164-169
  (`01-redactor-spec:redactor-spec-01`, `05-revisor-seguridad-vuelta1:revisor-seguridad-02`,
  `08-auditor-ciego:auditor-01`). La prueba nueva es `capabase_core/test/store-contrato.test.ts` (18 casos verdes).
- `spec/nivel-riesgo-esperado` (ya enviada): la recepción estimó el riesgo «ni alto ni medio» sin mirar
  `riesgo.reglas_proyecto`, que marca alto `src/store/**`; lo corrigió la spec (`01-redactor-spec:redactor-spec-02`,
  `09-director:director-01`). La línea del revisor-riesgo de la skill `reglas-proyecto` nombra solo engine, auth y api
  (`07-revisor-riesgo:revisor-riesgo-01`).
- `bibliotecario/pedido-nombra-ro-vigente-como-propuesta`: el issue decía «Regla propuesta: RO-106» aunque la regla ya
  existía (`00-recepcion:recepcion-01`); el pedido se escribió el mismo día en que se propuso la regla.
- Una vez cada una: el candado del auditor leyó un `grep` con `.*` en una tubería como una ruta y bloqueó el comando de
  prueba (`factory/candado-regex-con-angulos`, ya enviada, `08-auditor-ciego:auditor-02`) y, cuando vitest no lista los
  archivos, que la prueba nueva corrió se probó contando los `*.test.ts` contra «Test Files»
  (`tests/prueba-nueva-en-suite`, `08-auditor-ciego:auditor-03`).
**Destino:** al PR de reglas, RO-106 sin «Hoy no», con la prueba que la verifica, y la línea del revisor-riesgo de la
skill `reglas-proyecto` que apunta a la lista de la config; índice: cómo se prueba `PostgresStore` sin base real
(«no encontrado» de la recepción). La lección pasa a escalón código cuando «Closes #135» llegue a `main`.

### 2027-01-02 — Tarea #136 · [lección a código] Que agregar una ruta o un correo no rompa pruebas viejas que cuentan a mano
**Contexto:** issue pedido de `tests/prueba-previa-fragil-ante-cambio-aditivo` (RO-99). 29 pruebas del núcleo dejan de
leer correos por posición (ayudante `capabase_core/test/ayudantes/correos.ts`: `correoCon`, `correosCon`) y de copiar
la lista de rutas públicas (`ayudantes/rutas-publicas.ts`). Solo pruebas: riesgo bajo, auditoría PASA, PR #149.
**Números:** 81,6 min (spec 6,1, construcción 21,3, gate 24, auditoría 13,7) · gate 2 verdes / 0 rojos · revisión 3
aprobado, 1 cambios, 0 omitidas · 2 vueltas (1 extra; otra vuelta del aprobador 1) · retomas 0 · esperas 0 · 0
relanzados · capturas 16 válidas, 0 inválidas · 33 ítems · 2 «no encontrado» · 3 fugas.
**Inconvenientes:**
- `spec/criterio-grep-mas-estrecho-que-alcance` (costó la vuelta 1): la spec definía como lectura por posición también
  la filtrada solo por destinatario, pero el grep de C6 solo buscaba índices y `.length`; el constructor se guió por el
  grep (`06-aprobador-vuelta1:aprobador-01`, `03-constructor-vuelta1:constructor-03`, `03-constructor-vuelta2:constructor-02`,
  `09-director:director-01`).
- `tests/correo-solo-por-destinatario` (2 fugas de RO-99): `verificacion.test.ts:197` y `:308` y
  `consola-catalogo.test.ts:404` buscaban el correo solo por destinatario; se arreglaron en la vuelta 2. Quedan como
  deuda, fuera de la tabla de la spec: `integracion-cuentas.test.ts:125` (`reverse().find`), `facturacion.test.ts:344` y
  `avisos-registro.test.ts:188` (`05-revisor-codigo-vuelta1:revisor-codigo-01`, `05-revisor-codigo-vuelta2:revisor-codigo-01`,
  `06-aprobador-vuelta1:aprobador-02`, `06-aprobador-vuelta2:aprobador-02`).
- `tests/guardia-conteo-atado` (RO-119): el conteo de `solo-lectura.test.ts` quedó atado a su tabla; siguen tres números
  sueltos en `topes-cuerpo.test.ts:323` (`01-redactor-spec:redactor-spec-02`). Otra lista copiada entera:
  `TAREAS` en `integracion-cierre5.test.ts:871` (`01-redactor-spec:redactor-spec-03`).
- `bibliotecario/pedido-nombra-ro-vigente-como-propuesta` (2.ª tarea, con #135): el issue decía «Regla propuesta:
  RO-99» con la regla vigente desde el 2026-12-08; la tarea se reorientó a cumplirla (`00-recepcion:recepcion-01`,
  `01-redactor-spec:redactor-spec-04`, `09-director:director-02`).
- Herramientas (ya enviadas, solo suman): el candado del revisor bloqueó una comparación que solo leía porque llevaba
  una redirección y `node -e` (`factory/candado-redireccion-nombra-test`, `05-revisor-seguridad-vuelta1:revisor-seguridad-02`);
  la ceguera del auditor leyó `grep -r … .` dentro de una subcarpeta como la raíz (`factory/ceguera-grep-raiz`,
  `08-auditor-ciego:auditor-ciego-03`); un hallazgo citó la línea del diff combinado y no la del archivo
  (`metodo/linea-del-diff-no-es-linea-del-archivo`, `05-revisor-seguridad-vuelta2:revisor-seguridad-03`). Nueva, sin
  síntoma ni prevención todavía: `02-pruebas.md` no puede nombrar las pruebas existentes porque el candado toma toda
  ruta de prueba del archivo (`factory/candado-lee-todo-el-informe`, `02-probador-rojo:probador-rojo-01`).
**Destino:** al PR de reglas, RO-99 dice que buscar solo por destinatario (o con `reverse().find`, `.at(-1)` o
desestructurando la lista) también es por posición y nombra el ayudante; índice: de dónde sale el asunto de un correo
(«no encontrado» del constructor). Issue pedido: la guarda de correos por destinatario con las tres lecturas que quedan.
Al buzón, `spec/criterio-grep-mas-estrecho-que-alcance` y `bibliotecario/pedido-nombra-ro-vigente-como-propuesta`. La
lección de RO-99 no pasa a código al llegar #136 a `main`: la tarea no dejó una guarda permanente.

### 2027-01-02 — Tarea #154 · «Contactar» con confirmación en Configuración › Plan y enlace a «Tus datos» (RF-39, RF-38)
**Contexto:** «Contactar» de un plan sin precio pasa a pedir confirmación en el diálogo de contratar (modo pago
manual) antes de `POST account/subscribe`, y la tarjeta del plan enlaza a «Tus datos» con la cuenta suspendida o con
una cancelación en curso. Toca `capa_estructura_sass/src/`: riesgo bajo, auditoría PASA, PR #161.
**Números:** 253,1 min (gate 220,5, con un relevo por límite de uso; spec 4,6, auditoría 9) · gate 2 verdes / 0 rojos
· revisión 7 aprobado, 1 cambios, 0 omitidas · 2 vueltas (1 extra; otra vuelta del aprobador 1) · retomas 0 · esperas
1 · relanzados sin dato (sin captura válida del director) · capturas 19 válidas, 1 inválida (`09-director`: una firma
con mayúscula) · 22 ítems · 3 «no encontrado» · 0 fugas.
**Inconvenientes:**
- `ui/select-toque-menor-44` (6.ª tarea, costó la vuelta 1): el enlace nuevo de la tarjeta del plan quedó en `h-10`
  (40 px) a 375 px, copiado de los botones vecinos; la regla de 44 px solo vive en `.claude/agents/revisor-ui.md:39` y
  ni `stack-app` §Móvil ni el constructor la nombran (`06-aprobador-vuelta1:aprobador-01`,
  `05-revisor-ui-vuelta1:revisor-ui-01`, «no encontrado» del aprobador). Queda como deuda baja el pie de los diálogos de
  Plan en `h-10` (`dialogo-contratar.tsx:229`, `06-aprobador-vuelta2:aprobador-02`).
- `ui/relectura-atada-a-un-solo-llamador` (2.ª tarea, con #67): tras «Enviar pedido» la pantalla Plan no vuelve a leer
  la cuenta (`configuracion-plan.tsx:181`), que sí se relee tras cambiar, cancelar o reanudar; era así antes y la spec
  no lo pidió (`08-auditor-ciego:auditor-03`).
- `spec/texto-aviso-pago-manual`: RF-39 no fija la frase del aviso del pago manual, y el pedido pedía enlazar «Tus
  datos» también al cancelar, más de lo que dice RF-39 (`01-redactor-spec:redactor-spec-01`, `redactor-spec-02`).
- Una vez cada una: la spec citó RO-121 (guardado con borrador) para el reintento de una confirmación, que es la Regla
  D (`spec/cita-del-pedido-no-coincide`, `08-auditor-ciego:auditor-02`); un comentario quedó describiendo el flujo
  viejo al quitar el último llamador (`metodo/comentario-desactualizado`, `05-revisor-codigo-vuelta1:revisor-codigo-01`);
  el barrido de secretos marca la palabra «secreto» del criterio estándar CE2 de toda spec
  (`secretos/falso-positivo-ce2`, `05-revisor-seguridad-vuelta1:revisor-seguridad-02`).
- La recepción no halló `/configuracion/privacidad` del nicho genérico porque el glob no entra al grupo `(app)`; el
  índice nombra la pantalla sin su ruta (`00-recepcion`, «no encontrado»).
**Destino:** al PR de reglas, la línea de 44 px en `stack-app` §Móvil, RO-131 (cada camino que cambia un dato vuelve a
leerlo) y la ruta de Privacidad en el índice, con preguntas de batería. Issues pedidos: la frase del aviso del pago
manual y el enlace al cancelar (decisión tuya), y que Plan vuelva a leer la cuenta tras un pedido manual.
