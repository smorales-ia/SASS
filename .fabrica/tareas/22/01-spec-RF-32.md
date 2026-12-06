# Spec · tarea 22 · RF-32 Trabajo de muestra (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 5 «bienvenida» (RF-31, RF-32, RF-33; no base) · esta spec cubre solo RF-32 · reescrita con las
  «Respuestas» del issue (RF-32 · P1 y P2, `issue.md:62-63`).

## 1. Objetivo
Un admin o un editor de una empresa puede pedir al núcleo un trabajo ya armado con los documentos de muestra que trae el
nicho (`POST onboarding/sample-job`), para probar el producto sin subir documentos propios. El pack de cada nicho
declara sus `muestras`; si no declara, la ruta responde 404 y la interfaz lleva a «Nuevo trabajo». El nicho jurídico
declara las suyas.

## 2. Contexto (fuentes)
- Spec RF-32 (§1.8): si el pack declara `muestras` (archivos ficticios del repo), `POST onboarding/sample-job` crea un
  trabajo con ellos y devuelve su id; si no, 404 y la interfaz lleva a «Nuevo trabajo»; el nicho jurídico declara sus
  `muestras/`. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md`, fila RF-32: línea 128, §1.8).
- Respuestas del responsable (`issue.md` §Respuestas): **RF-32 · P1** — el 404 dice «Este producto no tiene documentos de
  muestra»; **RF-32 · P2** — admin y editor reciben 201; lector y sesión de soporte reciben 403.
- Spec RF-12 (§1.4): crear un trabajo por sobre `trabajosMes` responde 402 `limite_trabajos`.
- Spec RF-13 (§1.4) · RN-02: con la cuenta `suspendida`, toda mutación de trabajos responde 402 `cuenta_suspendida`.
- Spec RF-17 (§1.5): la sesión de soporte es de solo lectura (en el código, el handler responde 403 «Tu rol no permite esta
  acción» a toda ruta que no es GET, `capabase_core/src/api/handler.ts:386-388`).
- Spec RF-03 (§1.2): toda ruta con sesión de empresa tiene su caso en la matriz de aislamiento · RN-01.
- Diseño de referencia (no normativo): `capa_estructura_sass/01-diseno-construccion.md` §11 (el paso 3 ofrece «Probar con
  un documento de muestra»; ejemplo `capausuario_nicho_juridico/muestras/`) y la tabla de rutas de §14 (`POST onboarding/sample-job`).
- ADR-002: el comportamiento va al núcleo y cada nicho aporta su `lib/pack.ts`. ADR-034: capa estructural propia.
- RO-86 y `CLAUDE.md` raíz: `idea_base/` no se usa; los documentos ficticios son los de `capausuario_nicho_juridico/muestras/`.
- Código medido (FA-48, 06-12): `Pack` (`capabase_core/src/types.ts`) no tiene `muestras`; no existe ninguna ruta
  `onboarding/*` ni la carpeta `capabase_core/src/bienvenida/`; `capausuario_nicho_juridico/lib/pack.ts` no declara
  `muestras`. `Capabase.createJob` (`exigirCuentaActiva`, `requireRole(s, "editor")`, `exigirCupoTrabajos`) y
  `Capabase.addFiles` (`capabase_core/src/engine/capabase.ts:637` y `:734`) ya existen y se reutilizan. La matriz de
  aislamiento descubre sola los `capabase_core/test/aislamiento/casos-*.ts` (`aislamiento.test.ts:152-162`).
- Specs hermanas del bloque: `01-spec-RF-31.md` §3 NO deja `POST onboarding/sample-job` y las `muestras` a esta spec;
  `01-spec-RF-33.md` §3 NO, igual. `01-spec-INT-1.md` usa el pack «con muestras» de §5, la fila `sample-job` de C6
  (201 · 201 · 403 · 403 · 401) y S7 (el trabajo de muestra queda sin `outputs`).
- Skill `reglas-proyecto`: `capabase_core/src/api/**` es riesgo alto; el cambio del núcleo lleva su prueba en
  `capabase_core/test/` y la prueba del jurídico sigue en verde.

## 3. Alcance
**SÍ**
- Campo opcional `muestras` en el tipo `Pack` con la forma `{ templateId: string; files: string[] }`: plantilla con la que
  se crea el trabajo y rutas absolutas de los archivos ficticios (S1).
- Ruta nueva con sesión de empresa en la tabla `RUTAS`: `POST onboarding/sample-job`.
- Con `muestras` declaradas: lee los archivos, crea un trabajo de la plantilla `muestras.templateId` con
  `Capabase.createJob` (por cada `requires` de la plantilla elige el primer ítem del mantenedor de la empresa, S2), le
  agrega los archivos con `Capabase.addFiles` y responde 201 `{ "id": "<id del trabajo>" }` (S3).
- Sin `muestras` en el pack: 404 `{"error":"Este producto no tiene documentos de muestra"}` y no se crea nada
  (Respuesta RF-32 · P1).
- Roles: admin y editor reciben 201; lector y sesión de soporte reciben 403 «Tu rol no permite esta acción» sin crear
  nada (Respuesta RF-32 · P2).
- Lo que ya exige crear un trabajo sigue valiendo aquí, sin trabajo creado a medias: cuenta suspendida 402
  `cuenta_suspendida` (RF-13), cupo del mes agotado 402 `limite_trabajos` (RF-12).
- Un archivo de `muestras.files` que no se puede leer: responde el 500 genérico del handler y no se crea ningún trabajo
  (se leen todos los archivos antes de crear).
- El pack jurídico declara `muestras` con la plantilla `escritura` y los 4 archivos de
  `capausuario_nicho_juridico/muestras/Operación de ejemplo/` cuyo nombre no empieza con «Borrador» ni «Inscripciones» (S4).
- Caso de la ruta en la matriz de aislamiento (RF-03).

**NO**
- `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide` y el cálculo del paso `primer_trabajo` (→ #22 RF-31 ·
  Spec §1.8, bloque 5; está en el SÍ de `01-spec-RF-31.md`).
- Las marcas `equipoHecho` y `primerTrabajoHecho` de `Org.bienvenida`, que escribe solo la tarea diaria `bienvenida`
  (→ #22 RF-31, RF-33 e INT-1 · Spec §1.8; pedidas con palabras en `issue.md:70`, INT-1 · P1). Esta ruta no las escribe.
- Los correos de la secuencia de bienvenida (→ #22 RF-33 · Spec §1.8, bloque 5; está en el SÍ de `01-spec-RF-33.md`).
- El botón «Probar con un documento de muestra» y el paso a «Nuevo trabajo» en la pantalla de bienvenida (RF-37, Spec
  §1.9): el issue pide «Solo backend» (`issue.md:17`).
- Procesar (leer o extraer) el trabajo de muestra: la ruta lo deja en `documentos_cargados` y sin `outputs`; procesar
  sigue siendo `POST jobs/:id/process` (por eso no cuenta como «trabajo generado» de RF-31 · P2, `issue.md:57`).
- Declarar `muestras` en `capausuario_nicho_generico/lib/pack.ts`: RF-32 solo lo pide al jurídico.
- Exponer `muestras` (ni sus rutas del servidor) en `GET pack` / `PackInfo`, métodos del SDK (`capabase_core/src/client.ts`)
  y `capabase_core/docs/CONTRATO-UI.md`: RF-32 no los pide.
- Cambiar `createJob`, `addFiles` o el motor (`capabase_core/src/engine/**`), la regla de la sesión de soporte del handler,
  regenerar las muestras (`scripts/generar-muestras.mjs`) o tocar los archivos de `muestras/`.
- Un nombre especial para el trabajo de muestra o impedir pedir más de uno (ver §8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/muestra.ts` | crear | lee `pack.muestras.files`, elige los ítems de `requires`, llama `createJob` y `addFiles`; 404 sin muestras |
| `capabase_core/src/types.ts` | modificar | campo opcional `muestras?: { templateId: string; files: string[] }` en `Pack` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "onboarding/sample-job")` |
| `capabase_core/src/api/handler.ts` | modificar | acción `"POST onboarding/sample-job"` en `conSesion` (201 `{ id }`) |
| `capabase_core/test/muestra.test.ts` | crear | pruebas de C1..C8 y C11 |
| `capabase_core/test/aislamiento/casos-muestra.ts` | crear | caso `propio` de `POST onboarding/sample-job` en la matriz RF-03; C9 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `muestras` con `templateId: "escritura"` y los 4 archivos de `muestras/Operación de ejemplo/` (rutas con `path.join(process.cwd(), …)`, como `docxPath`) |
| `capausuario_nicho_juridico/tests/muestra.test.ts` | crear | prueba de C10 con el pack jurídico (sigue la carpeta `tests/` que ya usa el nicho) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Datos inventados de las pruebas del núcleo (`capabase_core/test/muestra.test.ts`):
en una carpeta temporal, `muestra-uno.txt` («Nombre: Cliente Prueba») y `muestra-dos.txt` («Documento de muestra 2»).
Pack «con muestras»: mantenedor `proyectos` con la semilla «Proyecto semilla», plantilla `tpl-muestra` con
`requires: [{ catalog: "proyectos", label: "Proyecto" }]` y `muestras: { templateId: "tpl-muestra", files: [<ruta de
muestra-uno.txt>, <ruta de muestra-dos.txt>] }`. Pack «sin muestras»: el mismo, sin el campo `muestras`. Empresa
«Empresa Prueba A» creada con `POST auth/register`, cuyo admin está verificado; un editor «Beto Prueba» y un lector «Luis
Prueba» insertados en `users` de A; las llamadas van por `createHandlers(app)`, con un doble de correo (nunca un envío real).

- **C1** · Dado la tabla `RUTAS` · Cuando se busca `POST onboarding/sample-job` · Entonces está con `sesion: true` y sin
  `operador`, y una llamada sin cookie ni `Authorization` responde 401 con el cuerpo
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C1 · la ruta está en RUTAS con sesión de empresa»
- **C2** · Dado el pack «con muestras» y la sesión del admin de A · Cuando llama `POST onboarding/sample-job` · Entonces
  responde 201, el JSON tiene una sola clave `id` que empieza con `job_`, y `GET jobs/<id>` devuelve `templateId`
  "tpl-muestra", `status` "documentos_cargados", `outputs` vacío, `files` con 2 elementos cuyos `name` son
  "muestra-uno.txt" y "muestra-dos.txt" y cuyos `size` son los bytes de cada archivo en disco, `selections.proyectos` igual
  al id del primer ítem de `GET catalogs/proyectos`, y en `audit` las acciones "creado" y "archivos agregados"
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C2 · crea un trabajo con los archivos de muestra y devuelve su id»
- **C3** · Dado el pack «sin muestras» y la sesión del admin de A · Cuando llama `POST onboarding/sample-job` · Entonces
  responde 404 con el cuerpo `{"error":"Este producto no tiene documentos de muestra"}` y `GET jobs` de A sigue con
  `total` 0
  · **Respuesta:** issue.md §Respuestas RF-32 · P1
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C3 · sin muestras en el pack responde 404 y no crea nada»
- **C4** · Dado el pack «con muestras» y las sesiones del lector Luis y del editor Beto de A · Cuando Luis llama
  `POST onboarding/sample-job` y después Beto llama la misma ruta · Entonces la de Luis responde 403 con `error` "Tu rol no
  permite esta acción" y, tras ella, `GET jobs` de A sigue con `total` 0; la de Beto responde 201 y `GET jobs` de A queda
  con `total` 1
  · **Respuesta:** issue.md §Respuestas RF-32 · P2
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C4 · el lector no crea el trabajo de muestra y el editor sí»
- **C5** · Dado el pack «con muestras» y la suscripción de A con `estado` "suspendida" · Cuando su admin llama
  `POST onboarding/sample-job` · Entonces responde 402 con `error` "Tu cuenta está suspendida: puedes ver y exportar tus
  datos. Para seguir generando documentos, activa un plan." y `code` "cuenta_suspendida", y no se crea ningún trabajo (RF-13)
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C5 · con la cuenta suspendida responde 402 sin crear el trabajo»
- **C6** · Dado el pack «con muestras», el plan de A con `limites.trabajosMes` 1 y un trabajo ya creado este mes con
  `POST jobs` · Cuando su admin llama `POST onboarding/sample-job` · Entonces responde 402 con `error` "Llegaste al límite
  de 1 trabajos de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes." y `code` "limite_trabajos", y
  `GET jobs` de A sigue con `total` 1 (RF-12)
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C6 · con el cupo del mes agotado responde 402 limite_trabajos»
- **C7** · Dado un pack como «con muestras» cuyo `muestras.files` nombra además un archivo que no existe en disco · Cuando
  el admin de A llama `POST onboarding/sample-job` · Entonces responde 500 con el cuerpo
  `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}` (el error genérico del handler) y `GET jobs`
  de A sigue con `total` 0
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C7 · si falta un archivo de muestra no queda un trabajo a medias»
- **C8** · Dado el pack «con muestras» y las empresas A y B («Empresa Prueba B»), cada una con la sesión de su admin ·
  Cuando el admin de B llama `POST onboarding/sample-job` · Entonces el trabajo creado es de B (`GET jobs/<id>` con la
  sesión de B responde 200) y `GET jobs/<id>` con la sesión de A responde 404 (RN-01)
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C8 · el trabajo de muestra queda en la empresa de la sesión»
- **C9** · Dado `capabase_core/test/aislamiento/casos-muestra.ts` con un caso `propio` para `POST onboarding/sample-job` ·
  Cuando se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` (antes, `test -d node_modules ||
  pnpm install --frozen-lockfile`, FA-138) · Entonces termina con código 0, con sus casos C4 (ninguna ruta con sesión sin
  caso), C5 y C8 en verde, con `FileStore` y con `PostgresStore`
  · **Verifica:** el comando de este criterio (salida sin `FAIL`)
- **C10** · Dado el pack de `capausuario_nicho_juridico/lib/pack.ts` (`MemoryStore`, `LocalStorage` en una carpeta
  temporal, `LocalGateway`) y la sesión del admin de una empresa recién registrada · Cuando llama
  `POST onboarding/sample-job` · Entonces responde 201 y el trabajo tiene `templateId` "escritura", `status`
  "documentos_cargados", `selections.mutuarias` y `selections.proyectos` iguales a los ids del primer ítem de
  `listCatalog` de cada mantenedor, y 4 archivos cuyos nombres son exactamente los de
  `capausuario_nicho_juridico/muestras/Operación de ejemplo/` que no empiezan con «Borrador» ni «Inscripciones»
  (comparados con `fs.readdir` de esa carpeta); además `pnpm --filter @capabase/core typecheck` y
  `pnpm --filter capausuario_nicho_juridico typecheck` terminan con código 0
  · **Verifica:** `capausuario_nicho_juridico/tests/muestra.test.ts` › «C10 · el nicho jurídico crea el trabajo de muestra con sus muestras/» y los dos comandos de typecheck
- **C11** · Dado el pack «con muestras», un operador creado con `entrarComoOperador` (`capabase_core/test/ayudantes/operador.ts`)
  y la cookie de soporte que devuelve `POST plataforma/orgs/<id de A>/impersonate` con `{ "motivo": "Revisión de prueba" }` ·
  Cuando con esa cookie se llama `POST onboarding/sample-job` · Entonces responde 403 con el cuerpo
  `{"error":"Tu rol no permite esta acción"}` y `GET jobs` con la sesión del admin de A sigue con `total` 0
  · **Respuesta:** issue.md §Respuestas RF-32 · P2
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C11 · la sesión de soporte no crea el trabajo de muestra»

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas», `issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la ruta escribe en la base (un trabajo en `jobs` de la empresa de la sesión, con su bitácora) y en
  el almacenamiento (copias de los archivos de muestra en la carpeta del trabajo y, si el nicho la define, en su carpeta
  de entrega). Es reversible con `DELETE jobs/:id`. Nada va al orquestador ni a un proveedor de cobro. Las pruebas usan
  `MemoryStore`/`FileStore`/PGlite y `LocalStorage` en carpetas temporales, con datos inventados; los archivos de
  `muestras/` son ficticios (README del nicho). Cada trabajo de muestra cuenta para `trabajosMes` (RF-12).
- **Riesgo de seguridad:** que el trabajo quede en otra empresa (C8, C9), que una sesión de soporte o un lector escriba
  (C4, C11) o que la ruta lea un archivo que no sea de `muestras`: las rutas salen solo del pack (código del repo), nunca
  del cuerpo de la petición. Las rutas absolutas del servidor no salen en ninguna respuesta (la respuesta es solo
  `{ id }`; `PackInfo` no cambia).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/rutas.ts` y `capabase_core/src/api/handler.ts`
  (`riesgo.reglas_proyecto` y skill `reglas-proyecto` §revisor-riesgo). `capabase_core/src/bienvenida/**`, `types.ts` y
  el pack del jurídico son bajo. Lo subiría además tocar `capabase_core/src/engine/**` o `src/auth/**` (fuera de alcance).
  Nunca auto-merge.
- **S1** · La forma `muestras: { templateId: string; files: string[] }` (rutas absolutas) es técnica: RF-32 solo dice que
  el pack declara `muestras` (archivos ficticios del repo); hace falta la plantilla porque `createJob` la exige, y las
  rutas absolutas siguen el patrón de `docxPath` del pack jurídico (`path.join(process.cwd(), …)`). Aceptado
  («Todas las demás preguntas: se acepta el supuesto», `issue.md:73`).
- **S2** · Para los `requires` de la plantilla se usa el primer ítem del mantenedor de la empresa (la semilla del pack en
  una empresa nueva); si no hay ítem y es obligatorio, se responde el 400 que ya da `createJob` («Elige …»). Fuente:
  `createJob` en `capabase_core/src/engine/capabase.ts:643-646` y `capausuario_nicho_juridico/tests/flujo-escritura.test.ts`,
  que arma el trabajo con las muestras de la misma forma.
- **S3** · 201 y cuerpo `{ "id" }`: RF-32 dice «devuelve su id»; 201 es lo que responde hoy `POST jobs` al crear un trabajo.
- **S4** · El trabajo de muestra del jurídico lleva la ODE, la hoja resumen, la resolución del subsidio y el anexo; el
  borrador de notaría es para el cotejo y las inscripciones del Conservador para el informe final de cierre. Fuente:
  `capausuario_nicho_juridico/README.md` (sección de `muestras/`) y `tests/flujo-escritura.test.ts`, que excluye esos dos.
- **S5** · El bloque 5 de esta tanda (RF-31) crea también archivos en `capabase_core/src/bienvenida/` y rutas
  `onboarding/*` en `rutas.ts` y `handler.ts`; esta spec usa un archivo propio (`muestra.ts`) y una sola ruta. Las dos
  specs comparten `rutas.ts`, `handler.ts` y la matriz de aislamiento en el mismo bloque.
- **S6** · El 403 de la sesión de soporte (C11) ya lo da el handler antes de llegar a la acción (RF-17,
  `handler.ts:386-388`); el 403 del lector (C4) lo da `createJob` con `requireRole(s, "editor")` (`capabase.ts:639`). La
  respuesta RF-32 · P2 coincide con ambos: no hace falta un chequeo de rol nuevo.

## 7. Preguntas abiertas
- Ninguna. P1 (texto del 404) y P2 (roles) quedaron respondidas en `issue.md` §Respuestas RF-32 · P1 y P2 y están
  aplicadas en C3, C4 y C11.

## 8. Fuera de la Spec
- El nombre del trabajo de muestra (hoy sale el nombre por omisión de `createJob`: «<plantilla> — <fecha>») y si se puede
  pedir más de un trabajo de muestra: RF-32 no lo dice; cada llamada crea uno nuevo y cuenta para `trabajosMes` (RF-12).
- El texto «Probar con un documento de muestra» del diseño §11 es de la pantalla (RF-37), fuera de esta tanda solo backend.
