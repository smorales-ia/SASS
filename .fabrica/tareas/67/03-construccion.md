# Construcción · tarea 67 · bloque 2/8 (RF-76, RF-77) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/carpeta/contrato.ts | A | RF-77: interfaz `CarpetaCliente`, `AccesoVencidoCarpeta`, `FallaProveedorCarpeta` (su texto nunca llega a la pantalla), rutas seguras (`..` → 400 «Ruta no permitida»), cuerpos con tope (RO-110), `pedirToken` y `TokenConector` (renovación con rotación: entrega el token nuevo antes de la primera escritura; 401 = acceso vencido) |
| capabase_core/src/carpeta/interna.ts | A | RF-77: `carpetaInterna(storage, orgId)` sobre `orgs/<org>/carpeta`, mismos nombres que antes («(2)»), `listar` y `leer` con tope |
| capabase_core/src/carpeta/onedrive.ts | A | RF-77: Graph con `fetch`; `conflictBehavior=fail` y «(2)»; `borrar` consulta el `eTag` y borra con `If-Match`; `listar` con `@odata.nextLink` (el token solo viaja a Graph); `leer` sin pedir el contenido si el tamaño pasa el tope y la descarga temporal sin `Authorization`; `raizOneDrive`; `POR_CONFIRMAR_ONEDRIVE` |
| capabase_core/src/carpeta/google-drive.ts | A | RF-77: Drive v3 con `fetch`, subida multipart, «(2)», `borrar` por `version`; sin `listar` ni `leer`; `raizGoogleDrive`; `POR_CONFIRMAR_GOOGLE_DRIVE` |
| capabase_core/src/carpeta/conexion.ts | A | RF-77: `ConexionesCarpeta` (colección `conexiones_carpeta` con `paraEmpresa`): interruptor por variables, estado público, inicio OAuth con PKCE S256 y cookie firmada de 10 min, vuelta (canje, carpeta raíz, credencial cifrada con `encryptSecret`), desconectar, carpeta efectiva, `paraBorrar` y `vencer` (aviso `carpeta_vencida` una vez por conexión) |
| capabase_core/src/engine/capabase.ts | M | RF-76: la entrega de `generateOne` no tumba la generación (`folderError` con motivo saneado y fila de bitácora); `saveOutputToFolder` (un intento); reintento dentro del cuerpo horario `avisos` hasta 5; la copia de `acceptUploads` registra su falla. RF-77: entregas por la carpeta efectiva (`entregar`, `entregarSalida`), acceso vencido → interna + aviso; `borrarFuera` en la baja y la retención con la línea «archivos dejados en la carpeta»; el cierre borra fuera solo lo propio sin cambios; `removeFile` guarda la copia externa suelta; `deleteOrg` borra la conexión; métodos de la conexión para el handler. `generateOne` toma sus datos de `datosDeSalida` (la misma función que usa el reintento) y se quitó `freeFileName`, que quedó sin uso |
| capabase_core/src/engine/retencion.ts | M | RF-77: `copiasRegistradas` deja fuera lo entregado fuera; `itemsExternos` |
| capabase_core/src/api/rutas.ts | M | 5 filas `emp`: `POST jobs/:id/outputs/:salida/folder`, `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta`, `DELETE carpeta` |
| capabase_core/src/api/handler.ts | M | sus manejadores; las cuatro de la carpeta con `requireRole(s, "admin")` antes de leer o escribir; cookie `…_carpeta` con `Path=/api/carpeta` |
| capabase_core/src/types.ts | M | `folderError`, `deliveredIn`, `deliveredItem`, `folderCopyIn`, `folderCopyItem`, `folderCopyError`, `copiasExternasSueltas`, `ProveedorCarpeta`, `ItemCarpeta`, `EstadoCarpeta`, `NOMBRE_PROVEEDOR_CARPETA` y las 3 constantes de RF-76 |
| capabase_core/src/client.ts | M | reexporta las constantes y `NOMBRE_PROVEEDOR_CARPETA`; `saveOutputToFolder`, `folderConnection`, `connectFolder`, `disconnectFolder` |
| capabase_core/src/avisos/textos.ts · catalogo.ts | M | `carpeta_vencida` (admins, app y correo, apagable) con el texto de la respuesta P1 |
| capabase_core/README.md | M | variables de la carpeta y su interruptor |
| capa_estructura_sass/src/marco/carpeta-pendiente.tsx · index.ts | A · M | `CarpetaPendiente({ job, puedeEditar, onJob })` con el aviso, el motivo y «Volver a guardar» (Regla D, `mensajeDeError` vía `useAccion`) |
| capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.tsx · index.ts | A · M | `SeccionCarpeta` por props: interna, conectada y vencida; conectar con `mantenerTrasExito` y `location.assign` |
| capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts | M | rótulo de `carpeta_vencida` |
| capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx | M | solo para un admin: carga `api.folderConnection()`, monta la sección y avisa `?carpeta=conectada|error` (lo lee de `window.location` en un efecto para no exigir `Suspense` en la ruta, que no está en §4) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | monta `CarpetaPendiente` en el resultado con `puedeEditar={canEdit}` |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx | M | pinta `NO_SE_PUDO_GUARDAR_EN_CARPETA: f.folderCopyError` junto al insumo |
| capausuario_nicho_juridico/lib/legal.ts | M | la frase literal de la respuesta P2, sin tocar `version` ni `fecha` |

## Criterios → test que lo cubre (verde en local)
- RF-76 · C1 a C10, C17 a C19 → `capabase_core/test/carpeta-volver-a-guardar.test.ts` (13/13).
- RF-76 · C8 → además `test/aislamiento.test.ts` y `test/solo-lectura.test.ts` (verdes en FileStore y PostgresStore).
- RF-76 · C11 a C14 → `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` (4/4).
- RF-76 · C15, C16 → los `grep` de la spec: 1 import y 1 `<CarpetaPendiente … puedeEditar={canEdit}>` en `page.tsx`; `NO_SE_PUDO_GUARDAR_EN_CARPETA` y `folderCopyError` en `insumos/page.tsx`, y `grep -c "No se pudo guardar en la carpeta"` → 0.
- RF-77 · C1 a C6, C27 a C29 → `capabase_core/test/carpeta-contrato.test.ts` (9/9 pasan; ver «Tests que creo mal»).
- RF-77 · C7 a C14 → `test/carpeta-conexion.test.ts` (8/8); C11 matriz → `test/aislamiento.test.ts`.
- RF-77 · C15 a C18, C20 → `test/carpeta-entrega.test.ts` (5/5); C20 además en `avisos-catalogo`, `avisos-textos`, `avisos-preferencias` e `integracion-cuentas`.
- RF-77 · C19, C30 a C34 → `test/carpeta-borrado.test.ts` (6/6).
- RF-77 · C21 a C24 → `seccion-carpeta.test.tsx` (4/4); C25 → `pagina-empresa.test.tsx`.
- RF-77 · C26 → `git diff origin/dev...HEAD -- capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml` vacío (no se tocaron).
- RF-77 · C35 → `capausuario_nicho_juridico/lib/retencion.test.ts` (verde, con C19, C20 y C23).
- Corridas: núcleo 113 archivos · 1317 pruebas pasadas (4 «Unhandled Rejection» de `carpeta-contrato`, abajo); paquete 58 · 311; jurídico 38 · 163; `pnpm typecheck` en los 4 paquetes, sin errores; `alcance.mjs verificar 67` → CUMPLE; `base-vigente revisar` → 0.

## Pendientes del aprobador
- No aplica (vuelta 1).

## Desvíos
- `capabase_core/src/carpeta/contrato.test-kit.ts` y `capabase_core/test/aislamiento/casos-carpeta.ts` (§4) no se crearon: la batería y los casos quedaron dentro de los tests del probador (`02-pruebas.md` «Diferencias con la spec»).
- `NOMBRE_PROVEEDOR_CARPETA` vive en `types.ts` (no en `carpeta/contrato.ts`) para que el SDK lo reexporte sin arrastrar `node:crypto` al navegador; `contrato.ts` lo reexpone como `NOMBRE_PROVEEDOR`.
- La sección en estado «vencida» trae también «Desconectar» (la spec nombra los dos botones; C24 solo mide «Conectar de nuevo»).

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/carpeta-contrato.test.ts` › «C4 · …» (líneas 649) y «C29 · …» (línea 732): `await expect(promesa).rejects.toBeInstanceOf(await accesoVencido())`. La promesa del adaptador se crea antes de que se resuelva el `import()` dinámico del argumento; rechaza (AccesoVencidoCarpeta, lo que pide el criterio) sin un manejador puesto, Node la marca como no manejada y vitest termina con «4 errors» y **código de salida 1** aunque los 9 casos pasen. Probé retrasar el rechazo un ciclo (`setImmediate`) y sigue igual: el `import()` tarda más; no hay arreglo limpio del lado del código. Propuesta (dos líneas): `const Vencido = await accesoVencido();` antes de cada `expect` y `.rejects.toBeInstanceOf(Vencido)`. Con eso el archivo sale en verde sin errores. Mientras no se cambie, el gate del núcleo sale rojo por este archivo.
