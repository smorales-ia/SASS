# Spec · tarea 84 · Nombre legible del adjunto en el correo de entrada

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #84

## 1. Objetivo
El aviso del proveedor de correo entrante trae `Attachments[].Name` codificado (espacios como `+`, letras con tilde
como `%XX`) y el núcleo lo guarda y lo muestra así en «Por asociar» y en el cotejo. Desde este cambio, `leerAviso`
entrega el nombre decodificado, que sigue pasando por `safeFileName` antes de guardarse; lo ven las personas de
cualquier nicho que usan el correo de entrada.

## 2. Contexto (fuentes)
- RF-69 (Spec §1.14): correo de entrada, adjunto que se asocia y bandeja «Por asociar». La Spec no habla del nombre
  del adjunto ni de su codificación: el cambio es de transporte, no de producto (§8).
- issue.md «Criterios» 1 a 5 y «Supuesto» (la spec elige la regla para un `+` sin `%XX`: §3 SÍ, S1 y S2).
- ADR-050 (correo de visto bueno por reenvío) · RO-110 (el aviso se acota antes de leerlo; no cambia) · RO-99 (las
  pruebas existentes de `correo-entrada.test.ts` siguen en verde).
- Código medido (FA-48): `capabase_core/src/entrada/brevo.ts:85` copia `a.Name` sin decodificar;
  `capabase_core/src/entrada/correo-entrada.ts:264` y `:268` aplican `isSupported(safeFileName(a.nombre))` y
  `safeFileName(elegido.nombre)` sobre lo que entrega `leerAviso`; `capabase_core/src/util/misc.ts:39`
  (`safeFileName`) cambia `/`, `\`, `<>:"|?*` y los caracteres de control por `_`; `joinRel`
  (`capabase_core/src/storage/storage.ts:28`) rechaza un segmento `..`. `leerAviso` solo lo llama
  `capabase_core/src/api/handler.ts:492`. La premisa se confirma: hoy no hay decodificación.
- Sin ⚠ en el mapa para RF-69. RN-06 no aplica: no hay texto visible nuevo.

## 3. Alcance
**SÍ**
- `leerAviso` entrega en `adjuntos[].nombre` el nombre decodificado con esta regla (la elige esta spec, issue.md
  «Supuesto»):
  - R1 · Si el nombre trae algún espacio en blanco (`/\s/`), ya viene legible y queda igual.
  - R2 · Si no, cada `+` pasa a espacio y el resultado se decodifica como `%XX` en UTF-8 (`decodeURIComponent`). Un
    `+` sin ninguna `%XX` también es espacio (`Informe+final.txt` → `Informe final.txt`); un `+` literal llega como
    `%2B`.
  - R3 · Si la decodificación falla (un `%` que no forma una secuencia válida), el nombre queda exactamente como llegó
    (con sus `+`) y el correo se procesa igual.
- El nombre decodificado llega a `correo-entrada.ts` y pasa por `safeFileName` como hoy: la ruta del adjunto guardado
  no sale de `orgs/<empresa>/correos/<id>/`.
- La elección del primer adjunto admitido (`isSupported`) y la lectura del archivo usan el nombre decodificado.
- Las pruebas C1–C10 en el archivo de pruebas existente; las previas siguen en verde (C11).

**NO**
- Cambiar `capabase_core/src/entrada/correo-entrada.ts`, `capabase_core/src/util/misc.ts` (`safeFileName`) o
  `capabase_core/src/storage/storage.ts`: la decodificación vive en `leerAviso`.
- Tocar `capabase_core/src/api/**` (la ruta `POST entrada/correo/:secreto`, su secreto o su tope): subiría el riesgo a
  alto.
- Renombrar los correos ya guardados en `correos_entrada` (issue.md «Fuera de alcance»).
- Decodificar `Subject`, `From.Name` u otro campo del aviso; cambiar la descarga (`bajarAdjunto`), la interfaz de
  «Por asociar» o la configuración del proveedor (issue.md «Fuera de alcance»).
- Una dependencia nueva para decodificar.
- Escribir en `brevo.ts` (código o comentarios) un término de rubro: la prueba existente «C21 · sin términos del rubro
  en lo común» lo prohíbe (`capabase_core/test/correo-entrada.test.ts:745`).
- Cambiar los casos C1–C21 que ya existen en `correo-entrada.test.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/entrada/brevo.ts` | modificar | decodificar `Attachments[].Name` en `leerAviso` con R1–R3 |
| `capabase_core/test/correo-entrada.test.ts` | modificar | un `describe("#84 · nombre del adjunto", …)` nuevo con C1–C10, reutilizando `armar`, `adjuntos` y `descargas` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 84`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (C1–C10 van en el `describe("#84 · nombre del adjunto", …)` de
`capabase_core/test/correo-entrada.test.ts`; los nombres de ejemplo son inventados, con la forma del de issue.md
«Criterios» 1; «correo» = aviso de un remitente autorizado a la dirección de la empresa, como el `aviso` de `armar`):
- **C1** · Dado un aviso `{ items: [ { MessageId, From, Recipients, Attachments: [ { Name:
  "Borrador+versi%C3%B3n+con+diferencia+-+Pe%C3%B1a+Prueba.pdf", ContentLength: 80, DownloadToken: "tok-x" } ] } ] }`
  · Cuando se llama `leerAviso(aviso)` (importado de `../src/entrada/brevo`) · Entonces `[0].adjuntos[0].nombre` es
  exactamente `Borrador versión con diferencia - Peña Prueba.pdf`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C1 · leerAviso decodifica el nombre codificado»
- **C2** · Dado una operación con RUT `12.345.678-5` y un correo cuyo adjunto tiene `Name`
  `Borrador+versi%C3%B3n+-+Pe%C3%B1a+Prueba.txt` y un texto que no coincide (`RUT 99.999.999-9`) · Cuando se envía a
  `POST entrada/correo/:secreto` · Entonces responde 200, `GET inbox` trae un ítem con `reason` `sin_coincidencia` y
  `attachmentName` `Borrador versión - Peña Prueba.txt`, y el registro de `correos_entrada` tiene `attachmentPath`
  terminado en `/Borrador versión - Peña Prueba.txt`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C2 · Por asociar muestra el nombre decodificado»
- **C3** · Dado una operación con RUT `12.345.678-5` y un correo cuyo adjunto tiene `Name`
  `Borrador+versi%C3%B3n+-+Pe%C3%B1a+Prueba.txt` y `DownloadToken` `tok-1` (texto `TEXTO_ADJUNTO`, que coincide) ·
  Cuando se envía a `POST entrada/correo/:secreto` · Entonces responde 200 y el único cotejo de la operación tiene
  `fileName` `Borrador versión - Peña Prueba.txt`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C3 · el cotejo usa el nombre decodificado»
- **C4** · Dado un aviso con tres adjuntos de `Name` `Informe final Peña.pdf`, `Acción ñandú.docx` y
  `Plan A+B final.txt` · Cuando se llama `leerAviso(aviso)` · Entonces los tres `nombre` son idénticos a su `Name`
  (R1: el último conserva su `+`)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C4 · un nombre legible queda igual»
- **C5** · Dado un aviso con adjuntos de `Name` `Informe+final.txt` y `C%2B%2B+notas.txt` · Cuando se llama
  `leerAviso(aviso)` · Entonces sus `nombre` son `Informe final.txt` y `C++ notas.txt` (R2)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C5 · un + sin %XX es espacio y %2B es +»
- **C6** · Dado un aviso con adjuntos de `Name` `Informe%ZZ+final.txt` y `Avance+100%.txt` · Cuando se llama
  `leerAviso(aviso)` · Entonces no lanza y sus `nombre` son exactamente `Informe%ZZ+final.txt` y `Avance+100%.txt` (R3)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C6 · un % que no se decodifica deja el nombre como llegó»
- **C7** · Dado una operación con RUT `12.345.678-5` y un correo cuyo adjunto tiene `Name` `Informe%ZZ+final.txt` y
  `DownloadToken` `tok-1` · Cuando se envía a `POST entrada/correo/:secreto` · Entonces responde 200, hay un registro
  en `correos_entrada` y el único cotejo de la operación tiene `fileName` `Informe%ZZ+final.txt`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C7 · el correo con un % inválido se procesa»
- **C8** · Dado un correo cuyo adjunto tiene `Name` `..%2F..%2Fotra%2Fborrador.txt` y un texto que no coincide
  (`RUT 99.999.999-9`) · Cuando se envía a `POST entrada/correo/:secreto` · Entonces responde 200, `GET inbox` trae
  `attachmentName` `.._.._otra_borrador.txt`, el registro tiene `attachmentPath` exactamente
  `orgs/<id de la empresa>/correos/<id del registro>/.._.._otra_borrador.txt` y `storage.get` de esa ruta devuelve el
  texto del adjunto
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C8 · %2F decodificado no saca el adjunto de su carpeta»
- **C9** · Dado una operación con RUT `12.345.678-5` y un correo cuyo adjunto tiene `Name`
  `Borrador+versi%C3%B3n%2Etxt` (la extensión solo se ve al decodificar) y `DownloadToken` `tok-1` · Cuando se envía a
  `POST entrada/correo/:secreto` · Entonces hay una sola descarga, a `https://api.brevo.com/v3/inbound/attachments/tok-1`,
  y el único cotejo tiene `fileName` `Borrador versión.txt`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C9 · el tipo se detecta con el nombre decodificado»
- **C10** · Dado un correo cuyo único adjunto tiene `Name` `datos%2Ezip` y `DownloadToken` `tok-datos` · Cuando se
  envía a `POST entrada/correo/:secreto` · Entonces responde 200, `descargas` queda vacío y `GET inbox` trae un ítem con
  `reason` `sin_adjunto` y `attachmentName` `null`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C10 · un tipo no admitido tras decodificar sigue sin adjunto»
- **C11** · Dado la rama con el cambio · Cuando se corre `pnpm --filter @capabase/core test` · Entonces termina con
  código 0 y los casos C1–C21 previos de `correo-entrada.test.ts` siguen en verde, incluido «C21 · sin términos del
  rubro en lo común», que lee `brevo.ts` (RO-99)
  · **Verifica:** el comando; salida sin `FAIL` y código de salida 0

## 6. Riesgos y supuestos
- **Riesgo de datos:** desde el cambio, `correos_entrada.attachmentName` y la ruta del archivo en el almacenamiento se
  escriben con el nombre decodificado; el nombre codificado no se guarda en ninguna parte. Los registros ya guardados
  no cambian. Las pruebas usan `MemoryStore` y `LocalStorage` temporal; ninguna toca la base ni el proveedor reales.
  No hay escrituras al orquestador.
- **Riesgo de seguridad:** decodificar puede producir `/`, `\`, `..` o caracteres de control; `safeFileName` (sin
  cambios) cambia `/`, `\` y los de control por `_` y `joinRel` rechaza un segmento `..` (C8). Un nombre que
  decodifica a `..` exacto no tiene extensión admitida y no se elige.
- **Nivel esperado: bajo.** `capabase_core/src/entrada/**` no está en el contrato de riesgo ni en
  `riesgo.reglas_proyecto`. Subiría a **alto** si el cambio toca `capabase_core/src/api/**` (p. ej. `handler.ts`); a
  **medio** si pasa el límite de líneas de código.
- **S1** · El proveedor codifica el nombre como formulario: espacio → `+`, otros caracteres → `%XX` en UTF-8. Fuente:
  issue.md «Supuesto» (una sola muestra real, issue.md «Qué pasa»).
- **S2** · Un nombre codificado así nunca trae un espacio en blanco; por eso R1 deja igual un nombre con espacios
  (cumple issue.md «Criterios» 2 aun con un `+` literal). Fuente: S1.

## 7. Preguntas abiertas
- P1 · ¿El proveedor codifica también un nombre sin tildes (`Informe final.txt` → `Informe+final.txt`)? · **Bloquea:**
  no · **Se resuelve con:** un segundo correo real en dev con ese adjunto; con R1 y R2 el nombre sale legible en los
  dos casos, y solo un nombre con `+` literal, sin codificar y sin espacios (`C++.txt`), saldría con espacios.

## 8. Fuera de la Spec
- RF-69 no dice cómo se muestra el nombre del adjunto ni cómo llega del proveedor; el cambio corrige el transporte y
  no agrega una regla de producto.
- Renombrar los correos ya recibidos (issue.md «Fuera de alcance»).
