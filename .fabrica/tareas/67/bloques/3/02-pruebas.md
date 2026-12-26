# Pruebas en rojo · tarea 67 · bloque 3/8 · RF-78 carpeta vigilada

Vuelta 0. Spec: `01-spec.md` (C1 a C26; C22 es de comando).

## Cn → test → falla con

Archivos: **CV** = `capabase_core/test/carpeta-vigilada.test.ts` · **PE** =
`capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` · **PA** =
`capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx`.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | CV | C1 · el admin activa la carpeta vigilada | `expected { activa: true, …(2) } to deeply equal { activa: true, …(2) }` (guarda el `activadaPor` del cuerpo y la ruta sin recortar) |
| C2 | CV | C2 · rol y ruta del ajuste | `expected 200 to be 400` (`../otra` se acepta) |
| C3 | CV | C3 · apagada por omisión no escribe nada | gemelo de presencia: `expected [] to have a length of 1` |
| C4 | CV | C4 · una ronda cada 15 minutos | `expected [] to deeply equal [ 'carpeta_vigilada:2026-11-20T12:15' ]` |
| C5 | CV | C5 · dos servidores no repiten la ronda | `expected [] to have a length of 1` |
| C6 | CV | C6 · crea una operación en borrador | `expected [] to have a length of 1` |
| C7 | CV | C7 · agrupa por RUT | `expected [] to have a length of 1` |
| C8 | CV | C8 · completa la operación sin procesar | `sin procesar: expected undefined to be defined` |
| C9 | CV | C9 · no procesa el mismo archivo dos veces | `MemoryStore: expected [] to have a length of 1` |
| C10 | CV | C10 · lo que no se asocia queda a la vista | `expected [] to have a length of 4` |
| C11 | CV | C11 · no procesa ni aprueba ni toca el archivo | `expected [] to have a length of 1` |
| C12 | CV | C12 · avisa a los admins una vez por ronda | `expected undefined to be 'carpeta_vigilada:2026-11-20T12:15'` |
| C13 | CV | C13 · cuenta suspendida y cupo agotado | gemela activa: `expected [] to have a length of 1` |
| C14 | CV | C14 · hasta 30 operaciones por ronda | `expected [] to have a length of 30` |
| C15 | CV | C15 · un conector que falla no frena a las demás | `expected [] to have a length of 1` |
| C16 | CV | C16 · una creación que falla se reintenta | `la creación se intentó y falló: expected 1 to be less than or equal to 0` |
| C17 | CV | C17 · registro sin datos en claro y borrado en la baja | `expected [] to have a length of 1` |
| C18 | PE | C18 · el bloque solo para el admin con intake | `Unable to find role="switch" and name "Revisar la carpeta de entrada"` |
| C19 | PE | C19 · guardar con Regla D | igual que C18 |
| C20 | PE | C20 · error al guardar | igual que C18 |
| C21 | PA | C21 · rótulo del aviso de la carpeta vigilada | `Unable to find an element with the text: Llegaron archivos a la carpeta de entrada` |
| C23 | CV | C23 · con OneDrive lee la carpeta de entrada sin escribir en ella | `expected [] to have a length of 1` |
| C24 | CV | C24 · el acceso vencido al listar avisa como RF-77 | `expected 'conectada' to be 'vencida'` |
| C25 | CV | C25 · con Google Drive no se activa y con acceso vencido no se lee | `expected 200 to be 400` |
| C26 | PE | C26 · con Google Drive el bloque no deja activar | igual que C18 |

RO-99 (§4), en rojo hasta que exista el evento `carpeta_vigilada`: `avisos-catalogo.test.ts` (6 casos),
`avisos-preferencias.test.ts` (3), `avisos-textos.test.ts` (3) e `integracion-cuentas.test.ts` (C7). El texto literal del
aviso no se suma a `avisos-textos.test.ts`: lo mide CV · C12 (los nombres de sus variables no los fija la spec).

## Cn sin test
- **C22** (comandos, no vitest): `git diff origin/dev...HEAD -U0 -- capabase_core/src/api ':(exclude).fabrica' | grep -E '^\+' | grep -ci vigilad`
  debe imprimir `0`; `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json capausuario_nicho_juridico/package.json capausuario_nicho_generico/package.json pnpm-lock.yaml ':(exclude).fabrica'`
  no debe imprimir nada. Corridos hoy: `0` y vacío.
- El tope de tamaño (`textoTope`, S8) no tiene criterio propio y no se probó.

## Comandos corridos
- `cd capabase_core && pnpm exec vitest run test/carpeta-vigilada.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/avisos-textos.test.ts test/integracion-cuentas.test.ts`
  → 5 archivos fallidos · **33 fallidos, 40 pasados** (73). CV: 20 de 20 fallan.
- `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion/pagina-empresa.test.tsx src/contenedores/configuracion/pagina-avisos.test.tsx`
  → **5 fallidos, 9 pasados** (14).
- `pnpm exec vitest run test/carpeta-contrato.test.ts` (CV importa su simulador) → 9 pasados.
- `pnpm typecheck`: núcleo y capa estructural sin errores. El nicho jurídico falla con `Cannot find module '@sentry/nextjs'`
  en 4 archivos de la app que este bloque no toca (la dependencia no está instalada en este contenedor).

## Lo que las pruebas dan por hecho (para el constructor)
- La ronda se dispara sola con un temporizador creado al construir el motor (`setInterval` o `setTimeout`, simulados):
  la primera llega a los 15 minutos. La prueba no llama a ningún método de la ronda ni fija su nombre.
- La prueba da la ronda por terminada cuando la base deja de cambiar durante unos 300 ms.
- La carpeta interna se lista con `storage.list` (el `listar` de `carpetaInterna`); C13, C15, C23 y C25 lo espían.
- El registro es `paraEmpresa(org).collection("vistos_carpeta")`, con una fila por archivo (también el sin asociar, C9).
- La creación pasa por la colección `jobs` del store (C16 hace fallar su primer `insert`).
- PE busca el bloque como el ancestro más cercano del interruptor que además tiene el botón «Guardar».

## Candado
- `capabase_core/test/carpeta-vigilada.test.ts` (nuevo)
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx`

## Vuelta 2 · pendiente [probador-rojo] de `06-aprobacion.json`
| Cn | Archivo de test | Caso | Cambio |
|---|---|---|---|
| C12 (S9) | `capabase_core/test/avisos-preferencias.test.ts:130` | C1 · GET lista los eventos con lo que se puede apagar | apagables 9 → 10: `carpeta_vigilada` es apagable |

No es un caso en rojo: corrige un conteo que la vuelta 0 dejó sin actualizar; el gate falló con `expected 9, received 10`.
El código de la app no cambia.

- `cd capabase_core && TZ=UTC pnpm exec vitest run test/avisos-preferencias.test.ts` → **13 pasados, 0 fallidos**.
- `pnpm typecheck` → los 4 paquetes sin errores.

**Candado:** sin cambios en la lista; de ella solo se tocó `capabase_core/test/avisos-preferencias.test.ts`.
