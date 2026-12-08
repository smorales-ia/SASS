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
