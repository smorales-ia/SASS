# Construcción · tarea 151 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/legal.ts | M | Cambian los 9 párrafos de C1–C7 en `TEXTOS_LEGALES`, con el texto literal de la spec: precios (l. 81), devoluciones (l. 105), baja (l. 119 reemplazado y l. 120 quitado), descarga en términos (l. 128), proveedores (l. 139), tope (l. 154), descarga y reclamo en privacidad (l. 248–249). El tope usa la constante `SIN_DATO` que ya existe, en un template literal, en vez de repetir `______` (FA-125). `version`, `fecha`, `preliminar`, `DATOS_EMPRESA` y la cabecera no se tocan. |

`legal.test.ts` no se toca: es el archivo del candado (el `describe` «tarea 151» lo escribió el probador-rojo).

## Criterios → test que lo cubre
Todos en `capausuario_nicho_juridico/lib/legal.test.ts` › «tarea 151 · términos y privacidad alineados con la app», en verde
con `pnpm --filter capausuario_nicho_juridico exec vitest run lib/legal.test.ts legal.test.ts venta.test.ts` (3 archivos y 22
pruebas pasadas; incluye `legal.test.ts` de la tarea 89 y `venta.test.ts` C8, que siguen en verde).
- C1 → «C1 · la baja se hace desde Privacidad y es inmediata»
- C2 → «C2 · la descarga de todos los datos se hace desde Privacidad»
- C3 → «C3 · no disponible son más de 24 horas seguidas»
- C4 → «C4 · proveedor nuevo con excepción de urgencia»
- C5 → «C5 · piso del tope en UF sin monto»
- C6 → «C6 · precio neto y total con IVA o A convenir, sin dólares»
- C7 → «C7 · reclamo ante la Agencia sin condición»
- C8 → «C8 · la baja y la descarga existen en Configuración → Privacidad»
- C9 → «C9 · versión, borrador y plazos que no cambian». Su segunda verificación, medida:
  `git diff --unified=0 origin/dev -- capausuario_nicho_juridico/lib/legal.ts` da 9 líneas `-`, en los trozos
  `@@ -81`, `@@ -105`, `@@ -119,2`, `@@ -128`, `@@ -139`, `@@ -154` y `@@ -248,2`: las líneas 81, 105, 119, 120, 128, 139, 154,
  248 y 249.

Otras verificaciones: `pnpm typecheck` sin errores en los 4 paquetes · `node scripts/fabrica/base-vigente.mjs revisar --spec
.fabrica/tareas/151/01-spec.md` sale 0 («SIN PLANTILLAS») · `alcance.mjs ver 151`: carril `sin-ui`, solo los 2 archivos de §4.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- El texto de C2 va igual en `terminos` y en `privacidad`: queda escrito dos veces. Se podría sacar a una constante, como
  `DATOS_EMPRESA`; no se hizo para no cambiar nada que la spec no pide.
- Las preguntas P1–P4 de la spec siguen abiertas para el responsable. Ninguna bloquea.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
