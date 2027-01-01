# Pruebas en rojo · tarea 93

## Cn → test

Archivos: **T** = `capabase_core/test/texto-largo.test.ts` · **P** = `capabase_core/test/personas-en-matriz.test.ts` ·
**J** = `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` ·
**R** = `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts`.

| Cn | Archivo | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | T | C1 · un longtext de 12.000 llega entero al documento | `to have a length of 12000 but got 4000` |
| C2 | T | C2 · normalizeValue no corta un longtext ni un text | `longtext 30001: … length of 30001 but got 4000` |
| C3 | T | C3 · el mantenedor rechaza un longtext de más de 30.000 sin guardar | `expected 201 to be 400` |
| C4 | T | C4 · el mantenedor rechaza un text de más de 300 sin guardar | `expected 201 to be 400` |
| C5 | T | C5 · la revisión rechaza un longtext de más de 30.000 sin guardar nada | `expected 200 to be 400` |
| C6 | T | C6 · la revisión rechaza un text de más de 300 sin guardar nada | `expected 200 to be 400` |
| C7 | T | C7 · un longtext leído que se pasa queda entero y por confirmar | `length of 30001 but got 4000` |
| C7 | T | C7 · un longtext del mantenedor que se pasa queda entero y por confirmar (§3 SÍ) | `length of 30001 but got 4000` |
| C8 | T | C8 · un text leído que se pasa queda entero y por confirmar | `length of 301 but got 300` |
| C9 | T | C9 · lo guardado antes abre sin migración | **pasa hoy** (guarda de no regresión) |
| C10 | P | C10 · la revisión avisa la persona que la matriz no trae | `expected [] to deep equally contain` el aviso |
| C10 | P | C10 · el aviso aparece ya al terminar la lectura, sin guardar nada (§3 SÍ) | `expected [] to deep equally contain` el aviso |
| C11 | P | C11 · aprobar se rechaza y no genera | `expected 200 to be 409` |
| C12 | P | C12 · aprobar compara con la matriz vigente de ese momento | sin el aviso previo en `job.issues` (`expected []`) |
| C13 | P | C13 · el cambio de matriz después de revisar también se detecta | `expected 200 to be 409` |
| C14 | P | C14 · generar sin revisión tampoco crea el documento | `expected 'generada' to be 'error_generacion'` |
| C15 | P | C15 · sin la persona o con su etiqueta se genera como hoy | **pasa hoy** (guarda) |
| C16 | P | C16 · sin matriz vigente manda RF-58 | **pasa hoy** (guarda) |
| C17 | J | C17 · la escritura declara las personas que no pueden faltar | `expected undefined to deeply equal [ …(3) ]` |
| C18 | J | C18 · fiador sin su etiqueta: aviso y sin documento | `job.issues` sin el aviso del fiador |
| C19 | J | C19 · segundo comprador y mandatario se comportan igual | `job.issues` sin el aviso del segundo comprador |
| C20 | J | C20 · con la etiqueta o sin la persona se genera como hoy | **pasa hoy** (guarda) |
| C21 | J | C21 · los antecedentes largos salen completos | el `md` no contiene los 12.000 caracteres (se cortan a 4.000) |
| C22 | R | C22 · un error al guardar deja el borrador y el mensaje en la fila del dato | `FieldRowProps` no declara `saveError?: string` |

## Comandos corridos

```
cd capabase_core && pnpm exec vitest run test/texto-largo.test.ts test/personas-en-matriz.test.ts
  texto-largo: 9 fallidos, 1 pasado (C9) · personas-en-matriz: 6 fallidos, 2 pasados (C15, C16)
cd capausuario_nicho_juridico && pnpm exec vitest run tests/personas-en-matriz.test.ts tests/revision-conserva-borrador.test.ts
  personas-en-matriz: 4 fallidos, 1 pasado (C20) · revision-conserva-borrador: 1 fallido
```

Total: 24 casos, 20 fallidos por la aserción del comportamiento que falta y 4 en verde (C9, C15, C16, C20).

Segunda parte de C16 y de C20 (suites viejas sin cambios), hoy en verde:
`vitest run test/matrices.test.ts test/integracion-escritura.test.ts` (núcleo) 22/22 ·
`vitest run tests/flujo-escritura.test.ts` (jurídico) 1/1.

`pnpm typecheck`: núcleo, estructura y genérico en verde. El jurídico falla solo con 4 errores
`Cannot find module '@sentry/nextjs'` en archivos de la app (dependencia sin instalar en este contenedor; correr
`pnpm install --frozen-lockfile` antes del gate). Ningún error en los archivos de esta etapa.

## Cn sin test en vitest
- **C23:** documento. `grep -c "30.000" capabase_core/docs/CONTRATO-UI.md`, `grep -cw "300" …` (2 o más) y
  `grep -c "requiredPeople" …` (1 o más).
- **C24:** búsqueda en el código. `grep -rniE "fiador|mandatari|segundo comprador|comprador2" capabase_core/src --include=*.ts`
  (una sola línea, `render/docx.ts:83`).
- **C25:** diff. `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` (vacío).

## Notas para construir
- C22 mira la fuente: `saveError` debe aparecer dentro del `<div id={descId}>` de `field-row.tsx`, las dos páginas pasan
  `saveError=` a `<FieldRow` y siguen llamando `api.reviewFields(` sin `.finally(() => after?.())`.
- Sin caso propio (no tienen Cn): el 400 en las claves del cierre y que el 400 nombre el primer campo de la petición (S1).
- Los tests del jurídico van en `tests/`, donde la spec (§4) los manda.

## Candado
- `capabase_core/test/texto-largo.test.ts` (nuevo)
- `capabase_core/test/personas-en-matriz.test.ts` (nuevo)
- `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` (nuevo)
- `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts` (nuevo)
