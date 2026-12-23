# Pruebas en rojo · tarea 65 · bloque 5/9 · RF-65 (vuelta 0)

Datos inventados (RN-12). Sin red ni base real: MemoryStore, carpeta temporal, `LocalGateway` o un gateway doble.

## Cn → test
Archivos: N = `capabase_core/test/origen-confianza.test.ts` · J = `capausuario_nicho_juridico/lib/nivel-lectura.test.ts`.

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | N | `C1 · la página sale de la marca previa a la cita` | `Cannot find module '/src/engine/provenance'` (la spec lo crea) |
| C2 | N | `C2 · formato válido e igualdad por tipo` | igual que C1 |
| C3 | N | `C3 · el nivel cuenta las tres reglas` | igual que C1 |
| C4 | N | `C4 · cada dato leído guarda documento, página, fragmento y nivel` | `precio` sin `page: 2` ni `level: "alto"` |
| C5 | N | `C5 · un desacuerdo entre documentos baja a medio` | `precio` sin `level: "medio"` ni `page: 2` |
| C6 | N | `C6 · formato inválido y desacuerdo dan bajo` | `cliente.rut` sin `level: "bajo"` |
| C7 | N | `C7 · lectura con IA: página, nivel y la imagen como documento` | `precio` (origen `ai`) sin `page` ni `level` |
| C8 | N | `C8 · los datos guardados abren sin migración` | `expected undefined to be 'alto'` (gemelo de presencia antes de simular el registro antiguo) |
| C9 | J | `C9 · solo un dato leído tiene nivel` | `Cannot find module '/lib/nivel-lectura'` (la spec lo crea) |
| C10 | J | `C10 · la revisión ordena primero los de nivel bajo` | igual que C9 |
| C11 | J | `C11 · el fragmento se resalta en su página` | igual que C9 |
| C12 | J | `C12 · el original abre en la página y la imagen se reconoce` | igual que C9 |
| C13 | J | `C13 · textos del nivel, la página y la imagen` | igual que C9 |
| C16 | N | `C16 · un dato de nivel bajo exige confirmación aunque su confidence sea 0.7 o más` | `cliente.rut`: `requiresConfirmation: false`, sin `level` |

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/origen-confianza.test.ts` → 0 pasados, 9 fallidos.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/nivel-lectura.test.ts` → 0 pasados, 5 fallidos.
- `pnpm typecheck` (raíz) → sin errores en los 4 paquetes. Los módulos que aún no existen se importan con la ruta en
  una variable y `page`/`level` se tipan en el test.

## Cn sin test
- **C14** (pantalla): el nicho no tiene entorno DOM y agregarlo es una dependencia nueva. Verificación:
  `pnpm --filter capausuario_nicho_juridico typecheck` y los Grep que lista la spec en C14 sobre `field-row.tsx`,
  `source-viewer.tsx` y `revision/page.tsx`; lo visual, el revisor de UI.
- **C15**: Grep de color fijo y ancho fijo de la spec sobre los tres archivos de pantalla (sin coincidencias).
- **C17**: documentación; los tres Grep de la spec sobre `capabase_core/docs/CONTRATO-UI.md` y su `git diff`.

## Notas para el constructor
- C11 agrega dos casos que salen del §3: la cita que no está en la página pedida (página inexistente) se busca en
  todo el texto, y la búsqueda tolera saltos de línea, espacios y mayúsculas.
- C4 barre todos los campos: solo un dato leído (`ai` o `heuristic` con valor) tiene `level`; los demás, ni `level`
  ni `page`.

## Candado
- `capabase_core/test/origen-confianza.test.ts`
- `capausuario_nicho_juridico/lib/nivel-lectura.test.ts`
