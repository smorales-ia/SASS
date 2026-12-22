# Tanda #64 · Tanda: cierre 2 · seguridad, acceso y venta

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 7 · listos 0 · parciales 0 · bloqueados 0 · por hacer 7
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | archivos y cabeceras | RF-45, RF-46 | sí | spec | — | 0 | — |
| 2 | límites por IP e inactividad | RF-47, RF-52 | no | spec | — | 0 | — |
| 3 | ingreso con Google y segundo factor | RF-50, RF-51 | no | spec | — | 0 | — |
| 4 | operaciones como unidad e IVA | RF-56, RF-57 | no | spec | — | 0 | — |
| 5 | página de venta, contacto y textos legales | RF-53, RF-54, RF-55 | no | spec | — | 0 | — |
| 6 | errores y respaldo | RF-48, RF-49 | no | spec | — | 0 | — |
| 7 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-45 | 1 | lista | — |
| RF-46 | 1 | lista | — |
| RF-47 | 2 | lista | — |
| RF-52 | 2 | lista | — |
| RF-50 | 3 | lista | — |
| RF-51 | 3 | lista | — |
| RF-56 | 4 | lista | — |
| RF-57 | 4 | lista | — |
| RF-53 | 5 | lista | — |
| RF-54 | 5 | lista | — |
| RF-55 | 5 | lista | — |
| RF-48 | 6 | lista | — |
| RF-49 | 6 | lista | — |
| INT-1 | 7 | lista | — |

## Preguntas para smorales-ia
- **RF-45** · P1 · ¿Un PDF servido con la CSP de S4 se abre en línea en Chrome, Firefox y Safari de teléfono? · **Bloquea:** no · **Se resuelve con:** abrir un PDF de un trabajo en `dev` tras el merge (RF-46: «el visor de documentos … sigue funcionando»; `capa_estructura_sass/06-plan-cierre-tandas.md` §5 E, revisión externa de seguridad). Si no se abre, se ajusta solo el valor de S4.
- **RF-46** · P1 · ¿HSTS debe llevar `includeSubDomains` y `preload` cuando exista el dominio propio de producción? · **Bloquea:** no · **Se resuelve con:** decisión del responsable al configurar el dominio (plan de cierre §5 E); hoy S4.
- **RF-47** · P1 · ¿Crear cuenta con Google (RF-50) también suma al límite de 5 cuentas por hora por IP? · **Bloquea:** no (RF-50 aún no existe; supuesto: sí suma, y lo fija la spec de RF-50 en el bloque 3 o INT-1 de esta tanda) · **Se resuelve con:** Spec §1.11 RF-47 y RF-50.
- **RF-50** · P1 · ¿La spec `01-spec-RF-51.md` pide el código tras la vuelta de Google? Si no lo pide, el bloque de integración (INT-1) debe unirlos: la vuelta de Google con segundo factor activo lleva a la pantalla del código en vez de abrir la sesión · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-51 y `01-spec-RF-51.md`
- **RF-50** · P2 · RF-55 (bloque 5) debe agregar la aceptación de términos a la pantalla de empresa de Google (`form-empresa-google.tsx`) y a `POST auth/google/cuenta`, como supone la recepción en sus «Dudas» · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-55 y `01-spec-RF-55.md`
- **RF-50** · P3 · ¿El límite de RF-47 «crear cuenta admite 5 por hora por IP» cuenta también las altas con Google? Supuesto: sí, y lo une INT-1 · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-47
- **RF-50** · P4 · Texto de C21 («Esta invitación es para {correo}. Entra con la cuenta de Google de ese correo.»): la Spec no trae uno y la skill `reglas-proyecto` pide literales de la Spec; se usa este supuesto y el responsable lo corrige en la revisión (`CLAUDE.md`, «Autonomía») · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-50
- **RF-50** · P5 · Para `email_verified` falso se reutiliza «Confirma tu correo para continuar» (RF-06): ¿basta, o se quiere un texto que diga «en Google»? · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06
- **RF-51** · P1 · ¿Aceptas los textos nuevos de S6 (incluido el correo de C16)? · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-51 no fija textos; RN-06 pide textos fijos; issue Notas «supuesto más simple».
- **RF-51** · P2 · ¿Una persona debe poder desactivar su propio segundo factor o regenerar sus códigos de respaldo? Hoy queda fuera (solo un admin puede quitarlo) · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-51 (solo «activar» y «quitar el de otra persona»).
- **RF-51** · P3 · Para RF-50 y el bloque de integración: la vuelta de Google debe terminar en el mismo paso de esta RF (`segundoFactor: "codigo"|"inscribir"` y `POST auth/login/totp`) · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-50 «RN-08 y RF-51 se mantienen»; `01-spec-RF-50.md` e `01-spec-INT-1.md` de esta tanda.
- **RF-56** · P1 · ¿El diálogo de borrar una operación procesada avisa que no devuelve el cupo? · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-56 no lo pide; queda fuera (§8).
- **RF-57** · P1 · ¿El desglose de un cobro que no sale de un precio con IVA (suscripción vigente que paga su monto anterior, pago manual de cualquier monto) se calcula desde el total con la tasa vigente (S3), o queda con IVA 0? · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-57 (no lo dice).
- **RF-57** · P2 · ¿El monto que propone la consola al registrar un pago manual pasa del neto al total con IVA? Hoy propone el neto y queda igual · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-20 y §1.9 RF-41 (no lo dicen).
- **RF-53** · P1 · ¿La portada debe seguir llevando a `/inicio` a quien ya tiene sesión, o mostrarle también la página de venta? · **Bloquea:** no · **Se resuelve con:** S1 (comportamiento actual de `app/page.tsx`); RF-53 no lo dice.
- **RF-54** · P1 · RF-55 pide enlazar `/terminos` y `/privacidad` desde contacto, y su spec todavía no existe. Su redactor debe agregar los enlaces en `capa_estructura_sass/src/publico/pagina-contacto.tsx`, y si no lo hace, los une INT-1 · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-55
- **RF-54** · P2 · Al construir RF-50 y RF-51, ¿sus rutas públicas se suman a las listas exactas de `integracion-cobro.test.ts` y `integracion-cuentas.test.ts`? Hoy sus specs solo nombran `aislamiento.test.ts` · **Bloquea:** no · **Se resuelve con:** RO-99 y `01-spec-RF-50.md`, `01-spec-RF-51.md`
- **RF-54** · P3 · Los textos de S3, S4 y S10 no están en la Spec. Se usan como supuestos y el responsable los corrige en la revisión (`CLAUDE.md`, «Autonomía») · **Bloquea:** no · **Se resuelve con:** Spec RN-06 y RF-54
- **RF-54** · P4 · ¿El 429 de contacto usa el texto de RF-05 («Demasiados intentos…»)? RF-54 no trae texto propio, así que se toma el de RF-05, como hace RF-47 · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-05 y §1.12 RF-54
- **RF-55** · P1 · Textos sin fuente: «Versión 0.2 · 1 de diciembre de 2026», «Actualizamos los términos de servicio y la política de privacidad. Para continuar, revísalos y acéptalos.», «Aceptar y continuar» / «Aceptando…». Se usan y el responsable los corrige en la revisión (`CLAUDE.md`, «Autonomía») · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-55
- **RF-55** · P2 · ¿Aceptar una invitación también debe mostrar la casilla (en vez de pedirla al volver a entrar, S5)? · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-55 y §1.3 RF-08
- **RF-55** · P3 · INT-1 debe unir C4/C5 de esta spec con el paso del segundo factor de `01-spec-RF-51.md` (C6, C13) y con la vuelta de Google de `01-spec-RF-50.md` (C5) en el orden de S4 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-51.md`, `01-spec-RF-50.md`
- **RF-55** · P4 · Si el bloque 3 o RF-54 quedan bloqueados o parciales, C8, C9, C18, C19 y la parte de `/contacto` de C22 no se pueden cumplir en este bloque y pasan a INT-1 o al responsable · **Bloquea:** no · **Se resuelve con:** `tanda.md`
- **RF-48** · P1 · ¿El ambiente `dev` de Railway debe mandar errores a Sentry o solo `production`? · **Bloquea:** no · **Se resuelve con:** poner o no `SENTRY_DSN` en la config `dev` de Doppler (plan de cierre §5 B lo pone en las dos); el recolector de la fábrica solo lee los ambientes de `factory.config.json` (`errores.ambientes`), hoy `qa` y `production`.
- **RF-49** · P1 · ¿Aceptas los textos de S7 (correo, consola y comando)? · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-49 no fija textos; RN-06; issue Notas.
- **RF-49** · P2 · ¿«8 semanales» son las 8 semanas más recientes (pueden coincidir con los diarios, S2) o 8 semanas anteriores a los 14 diarios? · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-49.
- **RF-49** · P3 · ¿El aviso de 48 horas es solo por correo a los operadores, o también debe verse en la lista «Avisos» de la consola (S1, S4)? · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-49 · RF-41.
- **INT-1** · P1 · RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C13 piden un `git diff` vacío sobre archivos que otros bloques de la tanda cambian (§6). ¿Se reescriben para medir los casos que protegen por nombre, como C22? · **Bloquea:** no para esta spec. Sí para que la auditoría de la tanda pase: el director lo resuelve relanzando esas cuatro specs antes de construir · **Se resuelve con:** `01-spec-RF-46.md`, `01-spec-RF-47.md`, `01-spec-RF-54.md` y `01-spec-RF-55.md`, y RO-99
- **INT-1** · P2 · ¿Se suman `capabase_core/test/integracion-cobro.test.ts` e `integracion-cuentas.test.ts` al §4 de `01-spec-RF-50.md` y `01-spec-RF-51.md`? Sin eso, el gate del bloque 3 queda rojo por las listas exactas de rutas públicas · **Bloquea:** no (este bloque los lista «solo si falta») · **Se resuelve con:** RO-99 y `01-spec-RF-54.md` P2
- **INT-1** · P3 · ¿Se suman `capa_estructura_sass/src/rutas/venta.tsx`, `src/publico/pagina-venta.tsx`, `src/rutas/contacto.tsx` y `src/publico/pagina-contacto.tsx` al §4 de `01-spec-RF-55.md`, que en su SÍ pide esos enlaces? · **Bloquea:** no (este bloque los lista «solo si falta») · **Se resuelve con:** Spec RF-55 («enlazados desde el pie, crear cuenta y contacto»)
