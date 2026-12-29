# Spec · tarea 65 · RF-60 · Datos de las personas (tanda 3, bloque 2)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 · **Bloque:** 2 «personas: segundo comprador y datos» (con RF-59)

## 1. Objetivo
En la revisión de una operación del nicho jurídico, quien revisa elige el tipo de cédula (nacional o de extranjería) del
comprador, del cónyuge, del fiador y del mandatario. La escritura escribe el texto de cada una. Cada matriz puede usar
el RUT en palabras como etiqueta. Si el fiador es casado, su régimen y su cónyuge se piden y quedan de confirmación
obligatoria, como ya pasa con el estado civil.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-60** (línea 190; sin ⚠ en el mapa). Reglas del tramo: RN-10 (la escritura sale solo de una
  matriz), RN-12 (en las pruebas solo van muestras ficticias).
- ADR-009 (la plantilla es fija y la IA solo lee) · ADR-010 (nada se inventa: un dato ausente sale `______`) · ADR-045
  (el núcleo no usa términos del rubro) · ADR-002 (el dominio va en `lib/pack.ts`; lo que sirve a todos, al núcleo).
- RO-86 (las pruebas no usan `idea_base/`, sino `muestras/`) · RO-99 (un campo obligatorio nuevo obliga a revisar las
  pruebas que exigen una revisión sin errores: §4).
- `issue.md:16` «Notas»: los datos ya guardados siguen abriendo sin migración manual; lo que la Spec no dice se resuelve
  con el supuesto más simple, escrito aquí (§6).
- **Respuestas** (`issue.md:19-31`, 23-dic-2026). Ninguna es para RF-60 y ninguna contradice un criterio de esta spec.
  Una toca las etiquetas que esta spec agrega:
  - **INT-1 · P1** (`issue.md:31`): «Una etiqueta derivada da por presente el campo del que sale y no aparece como
    faltante». Las etiquetas `*.cedulaTexto` y `fiador.estadoCivilTexto` de esta spec son derivadas: §3 NO y §6
    «Para el bloque 1 (RF-58) y la integración (INT-1)» dejan el campo de origen de cada una.
  - RF-64 · P2 (`issue.md:24`) compara RUT, nombre y estado civil del segundo comprador: es del bloque 4, no cambia nada
    aquí.
- Código medido (FA-48, 23-dic-2026), **nada de RF-60 existe hoy**:
  - `capausuario_nicho_juridico/lib/pack.ts:21-52` no tiene un campo de tipo de cédula. El fiador no tiene régimen ni cónyuge.
  - `pack.ts:214` arma el estado civil del fiador sin régimen (`estadoCivilTexto(f.estadoCivil, null, …)`).
  - `scripts/construir-plantilla.mjs:40,46,47,76` deja escrito «cédula nacional de identidad número {…rut}» para las 4
    personas; `:42` y `:44` lo dejan para los representantes del vendedor y del acreedor.
  - `capabase_core/src/engine/data.ts:39-58` arma `x_palabras` solo para los tipos número, monto, porcentaje y fecha. Un RUT no lo tiene.
  - `capabase_core/src/engine/capabase.ts:1504-1510`: tras `reviewFields`, un campo activo con `humanReview` vuelve a
    pedir confirmación; así un campo que se activa al revisar (el régimen del fiador) queda pendiente (C7).
- Sin adjuntos.

## 3. Alcance
**SÍ**
- Se agregan 4 campos enum en el pack, con las opciones «Nacional» y «De extranjería»:
  - `comprador.tipoCedula`, obligatorio;
  - `comprador.conyugeTipoCedula`, visible si el comprador es «Casado(a)»;
  - `fiador.tipoCedula`, obligatorio y visible si hay fiador;
  - `mandatario.tipoCedula`, opcional.
- La regla de cada uno es la misma que la del RUT de esa persona en `pack.ts:28,34,42,51`.
- La preparación de la escritura arma para cada persona el texto de su cédula:
  - en `comprador.cedulaTexto`, `comprador.conyugeCedulaTexto`, `fiador.cedulaTexto` y `mandatario.cedulaTexto`;
  - «Nacional» da «cédula nacional de identidad» y «De extranjería» da «cédula de identidad para extranjeros»;
  - sin dato, el texto es `______` (ADR-010). Esto vale también para una operación guardada antes de este cambio.
- En la plantilla de ejemplo, las 4 menciones «cédula nacional de identidad número {…rut}» de esas personas pasan a la
  etiqueta de texto de cada una. Se regenera `plantillas/escritura-compraventa-mutuo.docx` con
  `scripts/construir-plantilla.mjs`. Las menciones de los representantes del vendedor y del acreedor no cambian.
- Etiqueta `{<campo rut>_palabras}` en los datos de cualquier plantilla:
  - vale para todo campo de tipo `rut`; queda en el núcleo porque el tipo `rut` y `util/chile.ts` ya viven ahí;
  - el cuerpo del RUT se escribe en palabras, sigue «guion» y después el dígito verificador en palabras («k» si es K);
  - un RUT vacío o con dígito verificador inválido da `null`, que sale `______`.
- Fiador casado: tres campos nuevos, visibles si `fiador.estadoCivil` es «Casado(a)»:
  - `fiador.regimen`: enum con las opciones de `REGIMENES`, obligatorio y de confirmación obligatoria;
  - `fiador.conyuge` (nombre) y `fiador.conyugeRut`: los dos de confirmación obligatoria.
- El estado civil del fiador en la escritura incluye su régimen. Usa la misma función que el del comprador (`pack.ts:207`).
- Ayuda de etiquetas en Plantillas: nombra `{comprador.cedulaTexto}` entre las etiquetas derivadas y `{comprador.rut_palabras}` entre las de palabras.
- `capabase_core/README.md` nombra los RUT en la línea de `{clave_palabras}`.

**NO**
- Lo siguiente sigue igual y no se agrega:
  - el tipo de cédula del cónyuge del fiador, y su texto en la escritura;
  - la comparecencia del cónyuge del fiador en la escritura (§8).
- No se toca la cédula de los representantes del vendedor, del acreedor ni del banco alzante. RF-61 se encarga de los mantenedores.
- No se usa `{…rut_palabras}` en la plantilla de ejemplo: RF-60 pide solo que esté disponible.
- No se cambia `isFieldActive` del núcleo para encadenar condiciones (§6, riesgo R3).
- No se agregan alias de lectura ni reglas que deduzcan el tipo de cédula desde la nacionalidad. Eso sería inventar (ADR-010).
- Los datos del segundo comprador no son de esta spec. RF-59 es del mismo bloque 2 de esta tanda y pide «los mismos datos y reglas de confirmación que el primero» (Spec §1.13 RF-59): su spec los toma de aquí.
- La validación de etiquetas al subir una matriz, su lista de etiquetas válidas y la regla de «faltan» que da por
  presente el campo de origen de una etiqueta derivada (→ #65 RF-58, bloque 1, e INT-1, bloque 9 · Spec §1.13 RF-58 ·
  `issue.md:31` Respuesta INT-1 · P1). §6 deja el origen de cada etiqueta que agrega esta spec.
- El cotejo (`comparisons` del pack) y el informe final no cambian. El cotejo de régimen y fiador es RF-68, fuera de esta tanda.
- No se toca el nicho genérico, no se agregan dependencias y no se refactoriza `estadoCivilTexto` ni el resto de `prepareEscritura`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | 7 campos nuevos, `TIPOS_CEDULA`, textos de cédula en `prepareEscritura` y régimen del fiador en su estado civil |
| `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` | modificar | 4 menciones de cédula → etiquetas `…cedulaTexto` |
| `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` | modificar | regenerada con `pnpm --filter capausuario_nicho_juridico plantilla` |
| `capabase_core/src/engine/data.ts` | modificar | `x_palabras` para campos `rut` |
| `capabase_core/src/util/chile.ts` | modificar | ayudante puro del RUT en palabras (si el constructor lo pone aquí) |
| `capabase_core/README.md` | modificar | línea de `{clave_palabras}` |
| `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` | modificar | ayuda de etiquetas: `{comprador.cedulaTexto}` y `{comprador.rut_palabras}` |
| `capabase_core/test/rut-palabras.test.ts` | crear | C9 |
| `capausuario_nicho_juridico/tests/datos-personas.test.ts` | crear | C1–C8 y C10 |
| `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` | modificar | la revisión elige `comprador.tipoCedula` «Nacional» para que siga en verde, porque el campo nuevo es obligatorio (RO-99); no se quita ninguna comprobación |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/65/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (la plantilla del nicho no está en `plantillas/produccion/**`).

**Del cambio** (todos citan Spec §1.13 RF-60):
- **C1** · Dado el `pack` del nicho jurídico · Cuando se leen sus `fields` · Entonces los 4 campos de tipo de cédula
  cumplen lo siguiente:
  - los 4 son `type: "enum"` con `options` exactamente `["Nacional", "De extranjería"]`;
  - `comprador.tipoCedula` tiene `required: true` y no tiene `showIf`;
  - `comprador.conyugeTipoCedula` tiene `showIf {key:"comprador.estadoCivil", equals:"Casado(a)"}` y no es obligatorio;
  - `fiador.tipoCedula` tiene `required: true` y `showIf {key:"fiador.tiene", equals:"true"}`;
  - `mandatario.tipoCedula` no es obligatorio y no tiene `showIf`;
  - los 4 están en `fields` de la plantilla `escritura`.

  · **Verifica:** `capausuario_nicho_juridico/tests/datos-personas.test.ts` › «C1 · tipo de cédula de las cuatro personas»
- **C2** · Dado un objeto de datos con estos valores:
  - comprador `{tipoCedula:"Nacional", conyugeTipoCedula:"De extranjería", estadoCivil:"Casado(a)", genero:"Femenino"}`;
  - fiador `{tiene:true, genero:"Masculino", tipoCedula:"De extranjería"}`;
  - mandatario `{nombre:"Mandatario Prueba", tipoCedula:"Nacional"}`.

  · Cuando se llama a `prepare` de la plantilla `escritura` · Entonces se cumple:
  - `comprador.cedulaTexto` es «cédula nacional de identidad»;
  - `comprador.conyugeCedulaTexto` es «cédula de identidad para extranjeros»;
  - `fiador.cedulaTexto` es «cédula de identidad para extranjeros»;
  - `mandatario.cedulaTexto` es «cédula nacional de identidad».

  · **Verifica:** `datos-personas.test.ts` › «C2 · texto de cada cédula»
- **C3** · Dado el mismo objeto de C2 pero sin `tipoCedula` ni `conyugeTipoCedula` en ninguna persona (es lo que trae
  una operación guardada antes de este cambio) · Cuando se llama a `prepare` · Entonces los 4 textos de cédula valen
  `"______"` · **Verifica:** `datos-personas.test.ts` › «C3 · cédula sin dato queda en blanco»
- **C4** · Dado `capausuario_nicho_juridico/scripts/construir-plantilla.mjs` · Cuando se corren 2 comandos ·
  Entonces la salida es la siguiente:
  - `grep -c "cédula nacional de identidad número {" capausuario_nicho_juridico/scripts/construir-plantilla.mjs`
    imprime `2`. Hoy imprime `6` (medido: líneas 40, 42, 44, 46, 47 y 76). Quedan solo las líneas de
    `proyecto.representanteVendedorRut` y `mutuaria.representanteRut`;
  - `grep -cE "\{(comprador\.cedulaTexto\} número \{comprador\.rut|comprador\.conyugeCedulaTexto\} número \{comprador\.conyugeRut|fiador\.cedulaTexto\} número \{fiador\.rut|mandatario\.cedulaTexto\} número \{mandatario\.rut)\}" capausuario_nicho_juridico/scripts/construir-plantilla.mjs`
    imprime `4`.

  · **Verifica:** los dos comandos y su salida.
- **C5** · Dado lo siguiente:
  - una operación `escritura` con los 4 archivos de `muestras/Operación de ejemplo` (sin «Borrador» ni «Inscripciones»),
    con `MemoryStore`, `LocalStorage` temporal y `LocalGateway`, procesada;
  - revisada con los mismos valores que `tests/flujo-escritura.test.ts`, más `comprador.tipoCedula` «De extranjería»
    y `mandatario.tipoCedula` «Nacional»;
  - todo lo pendiente confirmado.

  · Cuando se aprueba y se lee la salida `escritura` en `md` · Entonces el texto cumple lo siguiente:
  - contiene «empleada, cédula de identidad para extranjeros número »;
  - calza con `/MANDATARIO[^\n]*cédula nacional de identidad número/`;
  - no contiene la secuencia `cedulaTexto`.

  · **Verifica:** `datos-personas.test.ts` › «C5 · la escritura de ejemplo escribe la cédula elegida»
- **C6** · Dado el `pack` · Cuando se leen sus `fields` · Entonces existen tres campos nuevos, los tres con
  `showIf {key:"fiador.estadoCivil", equals:"Casado(a)"}`, en la plantilla `escritura`:
  - `fiador.regimen`: `enum`, con `label` «Régimen matrimonial del fiador», `options` igual a `REGIMENES`,
    `required: true` y `humanReview: true`;
  - `fiador.conyuge`: `text`, con `label` «Nombre del cónyuge del fiador» y `humanReview: true`;
  - `fiador.conyugeRut`: `rut`, con `label` «RUT del cónyuge del fiador» y `humanReview: true`.

  · **Verifica:** `datos-personas.test.ts` › «C6 · régimen y cónyuge del fiador»
- **C7** · Dado lo siguiente:
  - la operación de C5 revisada y confirmada;
  - además, `reviewFields` con fiador `tiene` «true», `nombre` «Fiador Prueba», `rut` «11.111.111-1», `genero`
    «Masculino», `nacionalidad` «chileno», `profesion` «contador», `domicilio` «Calle Prueba 123», `tipoCedula`
    «Nacional» y `estadoCivil` «Casado(a)»;
  - sin régimen ni cónyuge del fiador.

  · Cuando se llama a `pendingApproval(job)` · Entonces se cumple:
  - `errors` contiene «Falta régimen matrimonial del fiador», el mensaje canónico del núcleo (`data.ts:93`);
  - `unconfirmed` contiene «Régimen matrimonial del fiador», «Nombre del cónyuge del fiador» y «RUT del cónyuge del fiador»;
  - `approve` rechaza la operación con 409.

  · **Verifica:** `datos-personas.test.ts` › «C7 · fiador casado exige régimen y confirmar al cónyuge»
- **C8** · Dado el estado de C7 · Cuando se hace lo siguiente:
  - se revisan `fiador.regimen` «Separación total de bienes», `fiador.conyuge` «Cónyuge Prueba» y `fiador.conyugeRut` «22.222.222-2»;
  - se confirma todo lo pendiente;
  - se aprueba.

  · Entonces el resultado es el siguiente:
  - antes de aprobar, `pendingApproval` es `{ unconfirmed: [], errors: [] }`;
  - el `md` de la escritura contiene «don Fiador Prueba, chileno, casado y separado totalmente de bienes, contador,
    cédula nacional de identidad número 11.111.111-1».

  · **Verifica:** `datos-personas.test.ts` › «C8 · la escritura escribe el régimen del fiador»
- **C9** · Dado un `Job` con 4 valores en el campo `persona.rut` (tipo `rut`, sin términos del rubro) · Cuando se
  llama a `buildTemplateData(job, [campo], ctx)` · Entonces `persona.rut_palabras` da lo siguiente:
  - con «11.111.111-1»: «once millones ciento once mil ciento once guion uno»;
  - con «10.000.030-K»: «diez millones treinta guion k»;
  - con `null`: `null`;
  - con «11.111.111-2» (dígito inválido): `null`.

  En los 4 casos `persona.rut` sigue siendo el valor formateado de hoy.
  · **Verifica:** `capabase_core/test/rut-palabras.test.ts` › «C9 · RUT en palabras»
- **C10** · Dado un `Job` de la plantilla `escritura` con estos valores:
  - `comprador.rut` «11.111.111-1» y `fiador.rut` «22.222.222-2»;
  - `fiador.tiene` «true» y `mandatario.rut` «11.111.111-1».

  · Cuando se llama a `buildTemplateData(job, templateFields(pack, escritura), ctx)` · Entonces
  `comprador.rut_palabras`, `fiador.rut_palabras` y `mandatario.rut_palabras` son textos que terminan en «guion uno»,
  «guion dos» y «guion uno». Así la etiqueta queda disponible para la matriz del nicho.
  · **Verifica:** `datos-personas.test.ts` › «C10 · RUT en palabras disponible en la escritura»
- **C11** · Dado `capausuario_nicho_juridico/app/(app)/plantillas/page.tsx` y `capabase_core/README.md` · Cuando se
  corren 3 comandos · Entonces la salida es la siguiente:
  - `grep -c "{comprador.cedulaTexto}" "capausuario_nicho_juridico/app/(app)/plantillas/page.tsx"` imprime un número
    `≥ 1`. Hoy imprime `0` (medido);
  - `grep -c "{comprador.rut_palabras}" "capausuario_nicho_juridico/app/(app)/plantillas/page.tsx"` imprime un número `≥ 1`;
  - `grep -n "clave_palabras" capabase_core/README.md` muestra una línea que contiene «RUT» (hoy la línea 36 dice
    «montos y fechas en palabras», sin «RUT»).

  · **Verifica:** los tres comandos. Es un texto de ayuda estático y no necesita un test de vitest.

No aplica la Regla D: no hay mutación nueva, porque los datos se guardan con la revisión existente (`reviewFields`).
El camino de error es el mensaje canónico del núcleo, `Falta <etiqueta>` (`data.ts:93`), y el 409 de `approve`
(`capabase.ts:1534`), cubiertos en C7.

## 6. Riesgos y supuestos
- **Riesgo de datos:** no hay escrituras irreversibles.
  - Los campos nuevos viajan en `job.fields`, el JSON que ya guarda el store, sin migración ni tabla nueva. No hay orquestador ni envío.
  - Una operación guardada abre igual: la revisión tolera un campo sin estado (`components/review/field-row.tsx:36`) y
    `reviewFields` lo crea al editarlo (`capabase.ts:1477`).
  - Si esa operación está en revisión, no se aprueba hasta elegir el tipo de cédula del comprador. Es lo esperado por ADR-010.
- **Riesgo de seguridad:** ninguno nuevo; no hay rutas ni permisos nuevos.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/data.ts` (`riesgo.reglas_proyecto`: «motor común») y
  `capausuario_nicho_juridico/plantillas/**` («texto legal que llega a notaría»). La tanda ya es alta por el núcleo de
  cobro y el resto: no entra sola.
- **R3:** `isFieldActive` mira una sola condición. Puede quedar un `fiador.estadoCivil` «Casado(a)» guardado con
  `fiador.tiene` «false», leído de un documento. En ese caso `fiador.regimen` quedaría activo y pediría el dato sin
  haber fiador. Es improbable con las muestras y no se corrige aquí (NO).
- **S1** · «Nacional» → «cédula nacional de identidad»: es el texto que la plantilla de ejemplo ya usa (`construir-plantilla.mjs:40`).
  «De extranjería» → «cédula de identidad para extranjeros»: es el nombre del documento que emite el Registro Civil.
  Es el supuesto más simple (`issue.md:16` «Notas») y lo corrige `smorales-ia` en la revisión. Cada matriz puede escribir su
  propio texto con `{#comprador.tipoCedula_es.de_extranjeria}`, que el núcleo ya arma para los enum (`data.ts:57`).
- **S2** · Cada tipo de cédula es obligatorio solo donde el RUT de esa persona lo es (`pack.ts:28,34,42,51`). No hay
  valor por omisión, porque suponer «Nacional» sería inventar (ADR-010).
- **S3** · «cónyuge» en la lista de RF-60 es el cónyuge del comprador, el único que comparece en la escritura
  (`construir-plantilla.mjs:46`). El cónyuge del fiador es nombre y RUT, igual que el del comprador (`pack.ts:33-34`).
- **S4** · El RUT en palabras se escribe así: el cuerpo con `integerToWords` del núcleo (`util/chile.ts:171`), «guion» y
  después el dígito en palabras («k» para K). Es el supuesto más simple (`issue.md:16`). Con un dígito inválido sale
  `______`, porque la validación ya marca ese RUT como error (`data.ts:97`).
- **S5** · El régimen del fiador entra en su estado civil de la escritura con la función del comprador (`pack.ts:169-196`).
  Sin régimen, el texto sigue siendo «casado/a» como hoy.
- **Para el bloque 1 (RF-58) y la integración (INT-1):** al subir una matriz, las etiquetas de esta spec no «sobran» y,
  por la Respuesta INT-1 · P1 (`issue.md:31`), cada derivada da por presente su campo de origen en «faltan»:

  | Etiqueta que arma esta spec | Campo de origen |
  |---|---|
  | `comprador.cedulaTexto` | `comprador.tipoCedula` |
  | `comprador.conyugeCedulaTexto` | `comprador.conyugeTipoCedula` |
  | `fiador.cedulaTexto` | `fiador.tipoCedula` |
  | `mandatario.cedulaTexto` | `mandatario.tipoCedula` |
  | `fiador.estadoCivilTexto` (ya existe; desde aquí suma el régimen) | `fiador.estadoCivil` y `fiador.regimen` |
  | `<campo rut>_palabras` (núcleo) | `<campo rut>`; ya lo cubre la regla de prefijo `<clave>_` de `01-spec-RF-58.md` S4 |

- **Para RF-59 (mismo bloque):** el segundo comprador lleva su propio `tipoCedula` y `conyugeTipoCedula` con la misma
  regla que el primero (RF-59 «los mismos datos y reglas de confirmación que el primero»).

## 7. Preguntas abiertas
- Ninguna. Las respuestas del issue no tocan RF-60; S1, S2, S4 y S5 siguen como supuesto más simple (`issue.md:16`) y
  `smorales-ia` los corrige en la revisión del PR.

## 8. Fuera de la Spec
- No se agrega lo siguiente porque la Spec no lo dice:
  - si el cónyuge del fiador comparece en la escritura para autorizar la fianza;
  - con qué texto lo haría.

  Hoy solo comparece el cónyuge del comprador en sociedad conyugal, una regla «a confirmar con el abogado» (`pack.ts:208`).
- No se agrega el tipo de cédula del cónyuge del fiador.
