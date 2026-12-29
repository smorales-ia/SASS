# Construcción · tarea 89 · vuelta 2
Estado: LISTA

Motivo de la vuelta: conflicto con `dev` en `capausuario_nicho_juridico/lib/legal.ts` al mezclar el PR de #82 (aviso al
sitio de ventas en la política de privacidad). El aprobador había dado `listo` en la vuelta 1 (sin pendientes). Solo
resolví el conflicto en ese archivo; nada más cambió.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/legal.ts | M | Conflicto resuelto conservando los dos lados: el texto del Anexo A (esta tarea) y lo que #82 agregó en `dev`. En «Para qué los usamos», el párrafo del aviso al sitio de ventas de #82, literal, como tercer párrafo (tras el de los datos de cuentas, que son los que se envían). En «Quién más los procesa», la frase de #82 «Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.» al final del primer párrafo (el de los proveedores). El primer párrafo anterior de #82 («Solo para… No los usamos para otro fin.») no se conserva: el Anexo A lo reemplaza y el test de #82 no lo exige. Sin marcas de conflicto; archivo agregado al índice (`git add`), sin commit. |

No toqué ningún archivo del candado (`02-pruebas.md`), ni `capausuario_nicho_juridico/lib/legal.test.ts` (test de #82 que llegó con `dev`), ni `capabase_core/`.

## Criterios → test que lo cubre
Comandos de esta vuelta (tras `pnpm install --frozen-lockfile`: faltaba `@sentry/nextjs` en `node_modules`, FA-138):
- `cd capausuario_nicho_juridico && pnpm exec vitest run legal.test.ts lib/legal.test.ts lib/retencion.test.ts venta.test.ts` → 4 archivos, 17 pasados (incluye «tarea 82 · C15 · la política dice el aviso al sitio de ventas»).
- `cd capa_estructura_sass && pnpm exec vitest run src/publico/precios.test.tsx src/publico/tarjeta-plan-total.test.tsx src/publico/condiciones.test.tsx src/componentes/plan/precio-iva.test.tsx src/componentes/plan/precio-usd.test.tsx` → 5 archivos, 30 pasados.
- `cd capausuario_nicho_juridico && pnpm exec vitest run` → 44 archivos, 180 pasados.
- `cd capabase_core && pnpm exec vitest run test/terminos.test.ts test/embudo-conversion.test.ts` → 2 archivos, 25 pasados.
- `pnpm typecheck` → los 4 proyectos en verde.

- C1 → `capausuario_nicho_juridico/legal.test.ts` › «C1 · versión 0.2 en borrador» y «C27 · textos de partida en borrador» (verde)
- C2 → `capausuario_nicho_juridico/legal.test.ts` › «C2 · secciones en orden» (verde: los títulos no cambian); `condiciones.test.tsx` › «C13» (verde)
- C3 → `capausuario_nicho_juridico/legal.test.ts` › «C3 · datos en blanco y sin proveedores» (verde: «sitio de ventas» y «sistema de gestión de contactos» no nombran a ningún proveedor)
- C4, C5 → `capausuario_nicho_juridico/lib/retencion.test.ts` › «RF-77 · C35 …» y «C23 …» (verdes)
- C6 → `capausuario_nicho_juridico/legal.test.ts` › «C6 · atraso en el pago calza con la morosidad» (verde)
- C7 → `capausuario_nicho_juridico/legal.test.ts` › «C7 · la versión nueva pide aceptar otra vez»; `capabase_core/test/terminos.test.ts` › C4 y C5 (verdes)
- C8 → `venta.test.ts` › «C8 …» y `precios.test.tsx` › «C9 · preguntas frecuentes» (verdes); el `git grep` de la spec sale sin salida
- C9 → `tarjeta-plan-total.test.tsx` › «C9 · total con IVA en la tarjeta»; `precio-iva.test.tsx` › C25 y `precio-usd.test.tsx` › C21 (verdes)
- C10 → sin cambio en esta vuelta (`tarjeta-plan.tsx` no se tocó)
- C11 → **ya no sale sin salida**: ver Desvíos. El diff contra el Anexo A trae exactamente las dos líneas de #82 y nada más.
- C12 → `capausuario_nicho_juridico/legal.test.ts` › «C12 · compromiso de privacidad con el ingreso de soporte» (verde)

Estándar: `node scripts/fabrica/alcance.mjs verificar 89` → CE1 (37 archivos, todos en la spec o en la carpeta de la tarea), CE2 y CE3 OK, «Criterios estándar: CUMPLE» (CE3 con el aviso de tamaño de `.claude/agents/revisor-ux.md`, que ya existía). `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/89/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- `06-aprobacion.json` de la vuelta 1 no trae pendientes (`listo`). Esta vuelta la abre el conflicto con `dev`, no el aprobador.

## Desvíos
- **C11 (Anexo A idéntico) deja de cumplirse a la letra.** El comando de C11 ahora muestra dos diferencias, ambas de #82:
  una línea agregada en «Para qué los usamos» (el párrafo del aviso al sitio de ventas) y la frase final agregada al primer
  párrafo de «Quién más los procesa». Causa: #82 entró a `dev` con su test `capausuario_nicho_juridico/lib/legal.test.ts`
  › «C15 · la política dice el aviso al sitio de ventas», que exige ese párrafo literal en «Para qué» y esa frase en
  «Quién más». Quitar ese texto rompe un test vigente de `dev` y la promesa de la política sobre un envío que el código
  sí hace (`capabase_core/src/embudo/conversion.ts`, skill `reglas-proyecto` §Mensajes). La spec ya lo preveía en §8
  («el issue la deja al PR de #82 si ese aviso entra a `dev`»): entró, así que se conserva. Propuesta: que el aprobador o el
  director acepten C11 como «idéntico al Anexo A salvo el texto de #82», o que el redactor agregue esas dos frases al
  Anexo A (yo no edito la spec).
- La versión sigue en `0.2` y la fecha en `2026-12-29`: `0.2` ya incluye el aviso de #82, así que quien aceptó `0.1` acepta igual la versión que lo trae.
- **Cierre del constructor (hook AM9) sobre la mezcla con `dev`.** No edité ningún archivo bajo candado: lo único que toqué fue
  `legal.ts`. Pero la mezcla en curso (`git merge` de `origin/dev`, que ya venía preparada) traía en el índice los cambios de
  `dev` en archivos bajo candado, y el hook los trató como míos:
  - Restauró desde HEAD `docs/aprendizajes.md`, `docs/brain/reglas/capa-servidor.md` y `docs/brain/reglas/tests.md`, tanto en
    el índice como en la carpeta de trabajo. **Hoy esos tres archivos están en su versión de la rama, no en la de `dev`.**
    Si se hace commit de la mezcla así, se deshacen los cambios que #82 o #110 dejaron en ellos. Antes de ese commit, el director
    debe volver a tomarlos de `dev` (`git checkout MERGE_HEAD -- <los tres>`). Yo no lo hago porque están bajo candado.
  - Marcó como fuera de mi entrega, aunque llegaron con la mezcla de `dev` y no son cambios míos:
    `.fabrica/aprendizajes/para-la-fabrica.json`, `.fabrica/aprendizajes/registro.json`, la carpeta `.fabrica/tareas/82/`
    (00-recepcion, 01-spec, 02-pruebas, 04-gate, 05-rev-*, 06-aprobacion, 07-riesgo, 08-auditoria, bibliotecario, contexto,
    estado, issue) y `capausuario_nicho_juridico/lib/legal.test.ts`. Siguen en el índice, como los dejó la mezcla.
  - Después del cierre volví a correr los tests de la tarea. En el jurídico pasan 4 archivos y 17 tests, con el C15 de #82
    incluido. En `capa_estructura_sass` pasan 5 archivos y 30 tests.

## Notas para el director (fuera de alcance, sin aplicar)
- P1 y P2 de la spec siguen abiertas para el responsable.
- La auditoría de la vuelta 1 queda vieja: el conflicto se resolvió a mano (referencia §Auditoría vigente).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. El comando de C11 (no es un test) es el único criterio que choca con `dev`; ver Desvíos.
