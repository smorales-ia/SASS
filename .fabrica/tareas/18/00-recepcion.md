# Recepción · tarea 18 · Tanda: capa estructural A · base de cuentas y plataforma

- **Interfaz:** APP
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
Pedido: RF-01…RF-17, RF-25, RF-26, RF-27, RF-29, RF-30 (22 RF, una tanda). Las RN que citan se leen en su § de origen.

| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| §1.1 Reglas de negocio (RN-01…RN-09) | 28 · 14 | Las RN están en la tabla de §1.1 de la Spec, no en el mapa de RN. Sin ⚠ |
| RF-01 | 46 · 1 (§1.2) | |
| RF-02 | 47 · 1 (§1.2) | |
| RF-03 | 48 · 1 (§1.2) | |
| RF-04 | 54 · 1 (§1.3) | |
| RF-05 | 55 · 1 (§1.3) | |
| RF-06 | 56 · 1 (§1.3) | |
| RF-07 | 57 · 1 (§1.3) | |
| RF-08 | 58 · 1 (§1.3) | |
| RF-09 | 59 · 1 (§1.3) | El texto fijo del mapa (líneas 41–42) da a «RF-09» otro sentido; aquí manda la fila 59 de la Spec (ver Dudas) |
| RF-10 | 65 · 1 (§1.4) | |
| RF-11 | 66 · 1 (§1.4) | |
| RF-12 | 67 · 1 (§1.4) | |
| RF-13 | 68 · 1 (§1.4) | |
| RF-14 | 74 · 1 (§1.5) | |
| RF-15 | 75 · 1 (§1.5) | |
| RF-16 | 76 · 1 (§1.5; cita §1.6) | |
| RF-17 | 77 · 1 (§1.5) | |
| RF-25 | 95 · 1 (§1.7) | |
| RF-26 | 96 · 1 (§1.7) | |
| RF-27 | 97 · 1 (§1.7) | |
| RF-29 | 99 · 1 (§1.7) | |
| RF-30 | 100 · 1 (§1.7) | |

Diseño de apoyo (no es la Spec; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §4–§8, §10, §14–§16, citado por el issue como supuesto.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/src/datos/ | a crear | RF-01…RF-03: acceso filtrado por empresa (`paraEmpresa`), lista blanca de `store.collection` (RF-03 b) |
| capabase_core/src/store/store.ts | existe | `paraEmpresa` y filtro de igualdad (RF-01, RF-02) |
| capabase_core/src/store/file-store.ts | existe | filtro en memoria (RF-02) |
| capabase_core/src/store/postgres-store.ts | existe | `where` sobre `data->>'campo'`, índices en `ensureSchema()` (RF-02) |
| capabase_core/src/auth/auth.ts | existe | sesiones en servidor con `sid` (RF-04), límite de intentos (RF-05), tokens de un solo uso (RF-09); los tokens sin `sid` dejan de valer |
| capabase_core/src/cuentas/ | a crear | verificación, recuperación, invitaciones por enlace (RF-06…RF-09) |
| capabase_core/src/plataforma/ | a crear | planes, suscripción y estados, límites, operadores TOTP, consola, soporte (RF-10…RF-17) |
| capabase_core/src/avisos/ | a crear | `avisos.emitir`, adaptador de correo Brevo por `fetch`, preferencias, catálogo de eventos (RF-25…RF-27, RF-29, RF-30) |
| capabase_core/src/engine/capabase.ts | existe | delega en los módulos nuevos sin crecer (issue, Notas); la regla de solo lectura de RF-13 va en un solo lugar del motor |
| capabase_core/src/api/handler.ts | existe | rutas nuevas (`auth/verify`, `plataforma/…`, `notifications/…`): sesión y rol en cada una |
| capabase_core/src/util/chile.ts | existe | mes calendario de America/Santiago para `trabajosMes` (RF-12) |
| capabase_core/test/ | existe (carpeta) | pruebas nuevas: matriz de aislamiento con `FileStore` y `PostgresStore` (RF-03), vectores RFC 6238 del TOTP, Brevo con `fetch` simulado. Tests existentes: api.test.ts, core.test.ts, postgres-store.test.ts |
| capausuario_nicho_generico/ · capausuario_nicho_juridico/ (pantalla de equipo) | existe, ruta exacta a confirmar | solo lo mínimo: que la invitación sin contraseña temporal no rompa la pantalla de equipo (issue, Notas). Glob `*equipo*` en `capausuario_nicho_*/app` no dio resultados: el constructor la localiza con Grep |
| capausuario_nicho_*/app/api/[...path]/route.ts | existe | NO se edita (skill reglas-proyecto) |

## Riesgo previsible
**alto.** Toca `capabase_core/src/auth/**`, `capabase_core/src/api/**`, `capabase_core/src/engine/**` (capabase.ts), y las carpetas nuevas `capabase_core/src/datos/**`, `capabase_core/src/cuentas/**` y `capabase_core/src/plataforma/**`: las cuatro son riesgo alto en `factory.config.json` (`riesgo.reglas_proyecto`). `capabase_core/src/avisos/**` no está en esa lista: su nivel lo decide el tamaño del cambio.
No toca rutas del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`). Sin dependencias nuevas (`package.json` queda igual). Ningún valor de secreto: los nombres de variables (`BREVO_API_KEY`, `CORREO_REMITENTE`, `CAPABASE_*`) van por el gestor de secretos, no al repo.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | aislamiento por empresa | RF-01, RF-02, RF-03 | sí |
| 2 | sesiones | RF-04, RF-05 | no |
| 3 | avisos y correo | RF-25, RF-26, RF-27, RF-29, RF-30 | no |
| 4 | verificación, recuperación e invitaciones | RF-06, RF-07, RF-08, RF-09 | no |
| 5 | planes, límites y estado | RF-10, RF-11, RF-12, RF-13 | no |
| 6 | operadores y acceso | RF-14 | no |
| 7 | consola y soporte | RF-15, RF-16, RF-17 | no |
| 8 | integración | INT-1 | no |

Orden: el del issue («Orden sugerido»). Avisos (bloque 3) va antes de verificación (bloque 4) porque el correo de verificación y de invitación sale por `avisos` y RF-26.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número (tanda B) | cobro (RF-18…RF-24), tareas programadas (RF-28), bienvenida (RF-31…RF-33) | Spec §1.6, §1.8 · `capa_estructura_sass/02-plan-construccion-tandas.md` §4 «Tanda B» |
| sin número (tanda C) | pantallas comunes, `/precios` y el banner de soporte de la app (RF-34…RF-42; RF-17 pide que «la app muestra» el aviso de soporte: en esta tanda solo API) | Spec §1.9 (RF-34 línea 135, RF-42 línea 143) · plan §4 «Tanda C» y «Solo backend» de la tanda A |

Ambas tienen spec en la Spec (RF-18 y RF-34…RF-42 existen en el mapa): no es «alcance sin dueño».

## Dudas
- **Pantalla de equipo de cada nicho:** la ruta no se halló con Glob. El constructor la localiza con Grep de «equipo» o de la invitación con contraseña temporal; si no existe en un nicho, lo anota.
- **RF-09 en el mapa:** el texto fijo del mapa (`docs/brain/spec-mapa.md` líneas 41–42) menciona otro «RF-09» (acceso del tasador). Este pedido usa la fila 59 de la Spec: tokens de un solo uso (§1.3). Lo nombro para que el redactor no lo confunda.
- **Diseño de apoyo:** `capa_estructura_sass/01-diseno-construccion.md` resuelve decisiones de producto según el issue. Si una decisión del diseño choca con una RF o RN de la Spec (por ejemplo prefijo de rutas: §14 del diseño habla de prefijo `/api`; la Spec escribe `POST auth/verify`), manda la Spec y el redactor lo anota en «Alcance NO» o en §7.
- **Tokens sin `sid`:** dejan de valer (issue, Notas). El PR lo dice (pedido del issue, no duda de producto).
- **RN-05 y RF-15:** los montos de la consola se suman con `sumDecimals` y se comparan con `equalDecimals` (skill reglas-proyecto); nunca `Number`.
- **RN-06 y RF-30:** textos en español sobrio, sin signos de exclamación y sin nombres de proveedores de IA.
- **Brevo:** en esta tanda, correo solo con `fetch` simulado. La clave real llega a Doppler `dev` después de la tanda A (plan §2): no se pide nada en el código ahora.
- **Varias RF en un issue:** es una tanda a propósito (modo tanda, 22 RF en 7 bloques + integración). No es una tanda con llave: la cabecera no trae «Llave de tanda».
- Ninguna decisión de producto pendiente: la Spec y el diseño de apoyo cubren lo pedido. No se bloquea.
