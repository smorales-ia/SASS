# Pruebas en rojo · tarea 67 · bloque 2/8 · RF-76 y RF-77 (carpeta)

## RF-76 · Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 a C7 | capabase_core/test/carpeta-volver-a-guardar.test.ts | «C1 ·» a «C7 ·» | `la generación no debe fallar con la carpeta caída: … expected 'error_generacion' to be 'generada'` |
| C8 | ídem · aislamiento.test.ts · solo-lectura.test.ts | «C8 · permisos de volver a guardar» | ídem · `expected [ …(38) ] to deeply equal [ …(39) ]` |
| C9 | carpeta-volver-a-guardar | «C9 · la falla al copiar un insumo se informa» | `expected undefined to be 'Algo no salió bien. Inténtalo de nuev…'` |
| C10 | carpeta-volver-a-guardar | «C10 · sin carpeta de entrega no hay pendiente» | pasa hoy: guarda |
| C11 a C14 | capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx | «C11 ·» a «C14 ·» | `Failed to resolve import "./carpeta-pendiente"` (módulo que la spec crea) |
| C17 | carpeta-volver-a-guardar | «C17 · RF-76 no suma tareas» | pasa hoy: guarda |
| C18, C19 | carpeta-volver-a-guardar | «C18 ·», «C19 ·» | `conectar: {"error":"Ruta no encontrada"}: expected 404 to be 200` |

## RF-77 · Criterio → test
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 a C6, C27 a C29 | capabase_core/test/carpeta-contrato.test.ts | «C1 ·» … «C29 ·» | `Cannot find module '/src/carpeta/interna'` (o `onedrive`), módulos que la spec crea |
| C7 a C14 | capabase_core/test/carpeta-conexion.test.ts | «C7 ·» a «C14 ·» | `GET carpeta: {"error":"Ruta no encontrada"}: expected 404 to be 200` |
| C11 (matriz) | capabase_core/test/aislamiento.test.ts | casos de las 4 rutas | `GET carpeta: … expected 404 to be less than 400`; `rutasSinCaso` no vacío |
| C15 | capabase_core/test/carpeta-entrega.test.ts | «C15 · sin conexión, igual que hoy» | pasa hoy: guarda |
| C16 a C18 | carpeta-entrega | «C16 ·» a «C18 ·» | `conectar: … expected 404 to be 200` |
| C19, C30 a C34 | capabase_core/test/carpeta-borrado.test.ts | «C19 ·», «C30 ·» a «C34 ·» | `conectar: … expected 404 to be 200` |
| C20 | carpeta-entrega · avisos-catalogo, avisos-textos, avisos-preferencias, integracion-cuentas | «C20 · texto de carpeta_vencida» | `expected undefined to match object { destinatarios: 'admins', …` |
| C21 a C24 | capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx | «C21 ·» a «C24 ·» | `Failed to resolve import "./seccion-carpeta"` |
| C25 | capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx | «C25 · la sección solo para un admin» | `Unable to find an element with the text: Carpeta de entrega` |
| C35 | capausuario_nicho_juridico/lib/retencion.test.ts | «RF-77 · C35 · …» | `expected false to be true` (la frase nueva no está) |

## Comandos corridos (2026-12-26T03:30Z)
- `cd capabase_core && pnpm exec vitest run test/carpeta- test/aislamiento.test.ts test/solo-lectura.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/avisos-textos.test.ts test/integracion-cuentas.test.ts` → 68 pasados · 59 fallidos (antes de quitar una línea redundante de C29). Solo `test/carpeta-`: 38 fallidos · 3 pasados (C10, C15, C17).
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/carpeta-pendiente.test.tsx src/componentes/configuracion/seccion-carpeta.test.tsx src/contenedores/configuracion/pagina-empresa.test.tsx` → 6 pasados · 1 fallido (C25); los otros 2 archivos no cargan.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/retencion.test.ts` → 3 pasados · 1 fallido (C35).
- `pnpm typecheck` en los tres paquetes: solo dos `TS2307` (`./seccion-carpeta`, `./carpeta-pendiente`), que desaparecen al crearlos.
- El simulador y el mundo del motor se probaron con una sonda temporal (2 casos en verde, ya borrada). Los adaptadores aún no existen: el simulador no se ha probado contra ellos.

## Vuelta 2 · pendiente [probador-rojo] de 06-aprobacion.json
`carpeta-contrato.test.ts` (C4 y C29): la clase `AccesoVencidoCarpeta` se resuelve antes de crear la promesa del adaptador. Antes, el `await` dentro de `toBeInstanceOf(…)` dejaba la promesa rechazada sin manejador y vitest salía con 4 «Unhandled Rejection» y código 1. No cambia lo que se afirma. El código ya está construido, así que aquí no hay rojo: los casos pasan.

| Comando (2026-12-26T04:08Z) | Resumen |
|---|---|
| `cd capabase_core && TZ=UTC pnpm exec vitest run test/carpeta-contrato.test.ts` | 9 pasadas · 0 fallidas · sin «Errors» · exit 0 |
| `pnpm typecheck` | los 4 paquetes en verde |
| `TZ=UTC pnpm run test` | exit 0 · núcleo 1317 · capa_estructura_sass 311 · genérico 14 · jurídico 163 · sin fallidas |

## Criterios sin test
- RF-76 C15 y C16 · se verifican con los `grep` de la spec (el nicho jurídico no tiene pruebas de componentes).
- RF-77 C26 · `git diff origin/dev...HEAD -- capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` con salida vacía.

## Lo que el test fija y la spec no dice letra por letra (para el constructor)
- Adaptadores: `carpetaInterna(storage, orgId)` (`carpeta/interna`); `carpetaOneDrive(cfg)` y `carpetaGoogleDrive(cfg)` con `cfg = { clientId, clientSecret, refreshToken, raiz (id), guardarCredencial(token) }`.
- `guardar(carpeta, nombre, bytes)` → `{ ruta, item?: { id, marca } }`; `borrar(item)` → `"borrado" | "cambiado" | "no_esta"`; `listar(ruta)` → `{ nombre, id, tamano }[]`; `leer(id, tope)`. `AccesoVencidoCarpeta` en `carpeta/contrato`. El permiso de las tablas «por confirmar» va en `alcance`.
- `CarpetaPendiente({ job, puedeEditar, onJob })`; `SeccionCarpeta({ estado, onConectar(proveedor, carpeta) → { url }, onDesconectar() → estado nuevo })`, y la sección llama `window.location.assign(url)`.
- Los errores de la pantalla llegan como `ApiError` del SDK (incluido «Algo no salió bien. Inténtalo de nuevo.»).
- El archivo subido a OneDrive se busca por su ruta bajo la carpeta elegida, sin fijar qué llamadas de Graph se usan. El simulador entiende rutas `root`/`items/{id}[:/ruta:]` con `children`, `content`, `createUploadSession`, y en Drive `files` (multipart, resumable, media). Una petición de otra forma responde 400 o 404.
- El canje y la renovación van a una URL que termina en `/token` de `login.microsoftonline.com` o `oauth2.googleapis.com`.

## Diferencias con la spec (para el aprobador)
- §4 `carpeta/contrato.test-kit.ts`: la batería la escribió el probador dentro de `carpeta-contrato.test.ts`; el test no importa el kit. El constructor no necesita crearlo.
- §4 `test/aislamiento/casos-carpeta.ts`: el candado no deja al probador escribir un `.ts` que no es test. Los casos de las 4 rutas, `conexiones_carpeta` y su foto quedaron en `aislamiento.test.ts`. El constructor no necesita crearlo.
- `carpeta-contrato.test.ts` exporta además el simulador y el mundo del motor para las otras 4 pruebas; sus casos solo corren cuando vitest ejecuta ese archivo.
- RF-76 C19 pide borrar solo `item-prueba-1`; el insumo de ese caso se sube antes de conectar, para que no haya otra copia propia fuera.
- RO-99: se actualizaron las listas y cuentas fijas de avisos (26 eventos), rutas (39 en solo lectura) y el simulador del SDK de `pagina-empresa.test.tsx` (ahí `avisoSalio` cuenta también `toast.error`).

## Candado (el constructor no puede editarlos)
- capabase_core/test/carpeta-contrato.test.ts
- capabase_core/test/carpeta-volver-a-guardar.test.ts
- capabase_core/test/carpeta-conexion.test.ts
- capabase_core/test/carpeta-entrega.test.ts
- capabase_core/test/carpeta-borrado.test.ts
- capabase_core/test/aislamiento.test.ts
- capabase_core/test/solo-lectura.test.ts
- capabase_core/test/avisos-catalogo.test.ts
- capabase_core/test/avisos-preferencias.test.ts
- capabase_core/test/avisos-textos.test.ts
- capabase_core/test/integracion-cuentas.test.ts
- capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx
- capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx
- capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx
- capausuario_nicho_juridico/lib/retencion.test.ts
