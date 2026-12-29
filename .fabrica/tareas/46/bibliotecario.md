# Bibliotecario · tarea #46 (borrador para el barrido, no decide)

Capturas: NN = `aprendizajes/NN-*.json` (05c código, 05s seguridad). «cita» = suma ocurrencia, sin texto nuevo.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| RO-110 con línea y conteo viejos (rec-01, spec-01) | `brain/ro-110-punteros-viejos` | alias de `api/cuerpo-sin-tope` (RO-110) | carril reglas `[regla]`: citar `bytesConTope` sin número de línea | 00:28, 01:29 |
| «Resto conocido» de RO-110 viejo (spec-02) | `brain/ro-110-resto-conocido-viejo` | alias de `api/cuerpo-sin-tope` | misma propuesta; contrastar con `api/json-publico-sin-tope` | 01:52 |
| Pedido ya resuelto antes de empezar (rec-02) | `factory/premisa-del-pedido-ya-cubierta` | alias de `metodo/medir-premisa-antes-de-construir` (FA-48) | cita | 00:45 |
| Lección a código ya construida (spec-03) | `factory/leccion-ya-construida` | nueva | buzón de salida (trae síntoma, causa y prevención) | 01:75 |
| Guardia que ve comentarios (spec-04) | `tests/grep-guardia-comentarios` | alias de `grep-de-coleccion/comentarios-cuentan` | cita | 01:95 |
| `node_modules` atrasado (rojo-01, constr-01) | `entorno/node-modules-atrasado` | alias de `entorno/node-modules-desfasado` (enviada) | una ocurrencia, sin reenvío; sin fuga (FA-138 dice «si faltan») | 02:19, 03:21 |
| Candado impide probar la mutación (rojo-02, aprob-02) | `factory/probador-sin-mutacion` (+ `tests/tarea-test-sin-rojo`) | nueva | captura factory; no se envía sin síntoma, causa y prevención | 02:36, 06:41 |
| TypeScript 7 sin `createSourceFile` (rojo-03) | `tests/typescript-sin-api-js` | nueva | bitácora | 02:50 |
| Tarea de tipo test: solo verificar (constr-02) | `factory/tarea-de-tipo-test` | nueva | cita | 03:38 |
| Guardia de conteo burlable (constr-03, cod-01, seg-02, aprob-01, audit-04) | `tests/guardia-conteo-atado` (alias: `guardia-estatico-por-nombre`, `conteo-literal-de-lectores`) | nueva | bitácora (1 tarea, baja); arreglo concreto `filas = sitios + 1` | 03:53, 05c:20, 05s:57, 06:24, 08:90 |
| Rol después del tope en `closing/files` (seg-01, audit-02) | `api/rol-despues-del-tope` | nueva (vecina de RO-118, que no fija ese orden) | bitácora + issue pedido `aprendizaje-a-codigo` (severidad media; `src/api/**`, riesgo alto) | 05s:33, 08:48 |
| Diff sin secretos (seg-03) | `secretos/diff-limpio-tarea-test` | alias de RO-86 (`comandos/ro-86`) | cita | 05s:80 |
| Riesgo bajo confirmado (riesgo-01) | `factory/riesgo-test-solo-lectura` | nueva | cita | 07:24 |
| Guardia medido aparte (audit-01) | `tests/guardia-estatico-medido-aparte` | nueva | captura factory; falta síntoma para el buzón | 08:29 |
| `revisor-ux.md` pasa el tope (audit-03) | `brain/agente-sobre-tamano` | alias de `brain/agente-sobre-tope` | cita; archivo de la fábrica: no se edita en esta copia | 08:71 |

Para el barrido:
- `api/rol-despues-del-tope`: el auditor marca fuga y seguridad no. RO-118 pide rol antes de buscar o escribir, no antes del tope.
- El arreglo de RO-110 toca `docs/brain/reglas/`: carril reglas, no registro.

## Capturas inválidas
- `09-director.json`: `items[0].resumen` pasa los 200 caracteres del esquema; se salta. Su tema (`factory/leccion-ya-construida-pruebas-en-verde`) queda cubierto en parte por spec-03 y aprob-02.

## `lecturas.no_encontrado` (candidatas a índice y batería)
- ¿Qué prueba cubre los topes de cuerpo? `capabase_core/test/topes-cuerpo.test.ts` (00).
- ¿Dónde están hoy `bytesConTope` y `body()`? `handler.ts:150` y `:221`; la RO no debe fijar línea (01).
- ¿Qué rutas exigen el rol antes del tope y cuáles después? `handler.ts:607,622,694`, `capabase.ts:3116-3118` (05s, 08).
