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
