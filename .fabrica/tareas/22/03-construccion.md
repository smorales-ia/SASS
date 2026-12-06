# Construcción · tarea 22 · bloque 5/6 · vuelta 1
Estado: LISTA

Bloque «bienvenida» (RF-31, RF-32, RF-33). Las tres rutas de RF-31, la ruta de RF-32 y la secuencia de RF-33 quedaron
construidas en el núcleo. Los tests del bloque están en verde. **Dos tests existentes que no están en la lista de la
spec fallan por el correo `bienvenida` nuevo**: no los toqué (candado); van en «Tests que creo mal». Hasta que se
ajusten, RF-31 · C19 y RF-33 · C26 (suite del núcleo con código 0) no se cumplen.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/bienvenida/estado.ts | A | RF-31: `estadoBienvenida` (cuatro pasos, «marca o cálculo»), `tieneTrabajoGenerado`, `marcarPasosHechos`, `omitirPaso` (400 «Este paso no se puede omitir»), `ocultarLista` y la constante `NOMBRE_POR_OMISION`. Las invitaciones se cuentan con `countTokens` de `auth/tokens.ts` (cualquier estado, desde `new Date(0)`); `jobs` solo por `paraEmpresa`. Leer no escribe; `anotar` no reescribe si el campo ya está |
| capabase_core/src/bienvenida/muestra.ts | A | RF-32: `crearTrabajoDeMuestra(app, s)`: 404 sin `pack.muestras`; lee todos los archivos antes de crear; primer ítem de `listCatalog` por cada `requires`; `createJob` y `addFiles` (roles, cuenta activa y cupo salen de `createJob`) |
| capabase_core/src/bienvenida/secuencia.ts | A | RF-33: `avisarBienvenida` (días tomados de la suscripción recién creada, S1; no lanza, el log lleva el id de la persona y nunca su correo), `tareaBienvenida` (marcas y recordatorio por admin, período «dia3», ventana de 72 h a 7 días), `tareaPrueba` (aviso previo, `cerrarPruebas`, `prueba_terminada` de los últimos 7 días, período `pruebaHasta`). Sin `.update(` |
| capabase_core/src/api/rutas.ts | M | `GET onboarding`, `POST onboarding/skip`, `POST onboarding/hide`, `POST onboarding/sample-job` (las cuatro con `emp`) |
| capabase_core/src/api/handler.ts | M | Las cuatro acciones en `conSesion`; skip y hide piden `app.requireRole(s, "admin")` antes de leer el cuerpo; sample-job responde 201 `{ id }` |
| capabase_core/src/engine/capabase.ts | M | `createAccount` usa `NOMBRE_POR_OMISION`; `register` llama a `avisarBienvenida` después de `verificacion.enviar`; las tareas `prueba` y `bienvenida` llaman a `tareaPrueba` y `tareaBienvenida`. Se quitó el import de `cerrarPruebas`, que ya no se usa ahí |
| capabase_core/src/avisos/avisos.ts | M | `destinatarios` con `admins` y `datos.uid`: solo ese admin; si no es admin de la empresa, lanza antes de crear nada. Sin `uid`, igual que antes |
| capabase_core/src/avisos/textos.ts | M | `armarTexto`: con `dias` igual a 1, «{dias} días» sale «1 día». La plantilla no cambia |
| capabase_core/src/types.ts | M | `Org.bienvenida?` y `Pack.muestras?` |
| capabase_core/test/aislamiento/casos-bienvenida.ts | A | Matriz RF-03: los tres casos `propio` (GET de lectura). La siembra fija `bienvenida` en A y `fotoA` comprueba que no cambia |
| capabase_core/test/aislamiento/casos-muestra.ts | A | Matriz RF-03: caso `propio` de `POST onboarding/sample-job` (el pack de la matriz no trae muestras: responde 404) |
| capausuario_nicho_juridico/lib/pack.ts | M | `muestras`: plantilla `escritura` y los 4 archivos de `muestras/Operación de ejemplo/` que no empiezan con «Borrador» ni «Inscripciones», con `path.join(process.cwd(), …)` |

`capabase_core/src/tareas/tareas.ts` no se tocó: los cuerpos de las tareas viven en `engine/capabase.ts` (§4 lo dejaba condicional).

## Criterios → test que lo cubre
Comprobado en local con `pnpm exec vitest run` desde `capabase_core/` y desde `capausuario_nicho_juridico/`.
- RF-31 · C1–C16, C18 → `capabase_core/test/bienvenida.test.ts` › casos «C1 · …» a «C18 · …» (17/17 en verde)
- RF-31 · C17 → `capabase_core/test/aislamiento.test.ts` › C4, C7 y C8 con FileStore y PostgresStore (en verde)
- RF-31 · C19 → `pnpm --filter @capabase/core test`: **sale 1** por los 2 tests de «Tests que creo mal»; el resto (665) en verde
- RF-32 · C1–C8, C11 → `capabase_core/test/muestra.test.ts` (9/9 en verde)
- RF-32 · C9 → `aislamiento.test.ts` (sale 0, sin `FAIL`, con los dos stores)
- RF-32 · C10 → `capausuario_nicho_juridico/tests/muestra.test.ts` (en verde; la suite del jurídico, 4/4) + `pnpm typecheck` (los tres paquetes salen 0)
- RF-33 · C1–C25 → `capabase_core/test/bienvenida-secuencia.test.ts` (25/25 en verde)
- RF-33 · C26 → la suite **sale 1** (los mismos 2 tests); `git diff origin/dev...HEAD -- <los 3 tests> ':(exclude).fabrica' | grep -c '^-.*it("'` imprime `0`
- Reescritos por el probador: `verificacion.test.ts` C1, C8, C9, C11; `integracion-cuentas.test.ts` C4, C5, C6; `integracion-consola.test.ts` C13 → en verde
- Otros: `pnpm brain:check` sin errores; `base-vigente.mjs revisar` sale 0 (la rama no toca plantillas de producción)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `diaEnSantiago` (día en America/Santiago para `{fecha}`) queda como función local en `secuencia.ts`: ya hay copias privadas en `cobro/morosidad.ts` y `avisos/contrasena.ts`, y `util/chile.ts` no está en §4. Propuesta fuera de alcance (FA-128): exportar una sola desde `util/chile.ts`.
- `tareaBienvenida` devuelve `{ recordatorios: <n> }` (empresas que recibieron el recordatorio) como `detalle`. La spec no fija ese detalle; C24 solo pide `estado: "corrida"`.
- Para la RF-31 · P1 abierta (`issue.md`): la tarea `bienvenida` llama a `marcarPasosHechos` y a `tieneTrabajoGenerado` de `bienvenida/estado.ts` y no escribe marcas por su cuenta. Así lo piden S4 y RF-33 · C25.
- Aviso: `GET auth/me` y `GET settings` entregan `s.org` tal cual, así que tras omitir u ocultar traen también `org.bienvenida` (datos de la empresa, nada sensible). La spec deja esas rutas en el NO y por eso no las cambié.

## Tests que creo mal (no los toqué: decide el aprobador)
Los dos están en la lista «Candado» de `02-pruebas.md`, pero no entre los casos que la spec RF-33 §4 manda reescribir. Los dos fallan porque el registro ahora manda un segundo correo («Tu cuenta en Producto Prueba está lista») después de «Confirma tu correo», como pide RF-33 · C1. S6 de la spec preveía que el gate podía mostrar otros casos y que había que avisar antes de tocarlos (FA-128).
- `capabase_core/test/verificacion.test.ts` › «C19 · reenviar anula el enlace anterior» · espera el reenvío de verificación en `estado.llamadas[1]`, pero ahí está ahora el correo `bienvenida` (`tokenDe` no encuentra `/acceso/verificar?t=`) · Propongo tomar los tokens de los correos con asunto «Confirma tu correo» (`estado.llamadas.filter((m) => m.asunto === "Confirma tu correo")`, el primero y el segundo) y esperar 3 mensajes tras el reenvío. Mismo arreglo que el probador ya hizo en C11.
- `capabase_core/test/integracion-cuentas.test.ts` › «C22 · la invitación de otra empresa al mismo correo sobrevive a la baja de A» · `tokenDe(ultimoA(m, "olga@prueba.test"))` toma el último correo de Olga, que ahora es la bienvenida, sin `?t=` (TypeError en la línea 625) · Propongo tomar el último correo de Olga con asunto «Confirma tu correo» (o con `?t=`, como en C5) y subir en 1 los `m.esperar(n)` que siguen a su registro.
