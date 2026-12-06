# Recepción · Tarea 27 · Tanda C · interfaces comunes

**Interfaz:** APP (`interfaces`, scope `fabrica-saas-documental`) · **Tipo:** `feat`
**Modo:** tanda (sin llave: la cabecera de `issue.md` no trae «Llave de tanda»; rige la Spec, no el documento de la llave).
**Fuentes:** Spec §1.9 (RF-34…RF-42) · diseño `capa_estructura_sass/01-diseno-construccion.md` §13 · plan `capa_estructura_sass/02-plan-construccion-tandas.md` §4 (Tanda C) · ADR-034 · ADR-045 · RO del brain: ninguna RO nombrada en el issue.

## Requisitos (Spec §1.9, una línea por RF)
| RF | Spec (línea · nº de líneas) | Qué pide, en corto |
|---|---|---|
| RF-34 | 135 · 1 | paquete `@capabase/estructura` en `capa_estructura_sass/`, primitivas en `src/ui/` con variables CSS, móvil 375 px, textos RN-06 |
| RF-35 | 136 · 1 | montaje en `capausuario_nicho_generico` y `capausuario_nicho_juridico` (rutas comunes, `transpilePackages`, `@source`, `matcher`, `<CampanaAvisos/>`, `<FranjaCuenta/>`, `<ListaBienvenida/>`); `scripts/nuevo-nicho.mjs` |
| RF-36 | 137 · 1 | pantallas de acceso según `v0/acceso` |
| RF-37 | 138 · 1 | bienvenida según `v0/bienvenida` |
| RF-38 | 139 · 1 | configuración según `v0/configuracion` |
| RF-39 | 140 · 1 | plan y facturación según `v0/plan` (depende de cobro: tanda B, #22, ya en `cerrada`) |
| RF-40 | 141 · 1 | avisos y franjas según `v0/avisos` |
| RF-41 | 142 · 1 | consola del operador `/plataforma` según `v0/plataforma` |
| RF-42 | 143 · 1 | página de precios `/precios` según `v0/publico` |

Sin ⚠ en el mapa para estos IDs. Textos: RN-06 (español sobrio, sin «!» ni nombres de modelos o proveedores de IA). Tanda A (#18) también `cerrada`: sus dependencias están cubiertas.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | paquete y montaje | RF-34, RF-35 | sí |
| 2 | acceso | RF-36 | no |
| 3 | bienvenida | RF-37 | no |
| 4 | configuración | RF-38 | no |
| 5 | plan y facturación | RF-39 | no |
| 6 | avisos y franjas | RF-40 | no |
| 7 | consola del operador | RF-41 | no |
| 8 | precios | RF-42 | no |
| 9 | integración | INT-1 | no |

El orden es el del pedido («Orden sugerido»); «Base» sigue al pedido (solo el bloque 1).

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `capa_estructura_sass/src/` (ui, componentes, contenedores) | a crear | el paquete (RF-34); la carpeta `src/` no existe aún |
| `capa_estructura_sass/package.json` | a crear (verificar si existe) | nombre `@capabase/estructura`, deps Next 15.5, React 19.1, Tailwind 4, radix-ui, lucide-react, sonner |
| `capa_estructura_sass/v0/{acceso,bienvenida,configuracion,plan,avisos,plataforma,publico}/` | existe | fuente visual, se adapta y no se copia lo simulado (`lib/mock.ts`, temporizadores) |
| `capausuario_nicho_generico/package.json` | existe | dependencia del paquete · **riesgo alto** |
| `pnpm-lock.yaml` | existe | cambia al agregar el paquete y sus deps · **riesgo alto** |
| `pnpm-workspace.yaml` | existe | si el workspace lista paquetes · confirmar en la tabla de `riesgo.mjs` |
| `capausuario_nicho_generico/next.config.ts` | existe | `transpilePackages` · **riesgo alto** (configuración del framework) |
| `capausuario_nicho_juridico/next.config.ts` | existe | igual · **riesgo alto** |
| `capausuario_nicho_generico/middleware.ts` | existe | `matcher` con rutas con sesión · **riesgo alto** (middleware de autenticación) |
| `capausuario_nicho_juridico/middleware.ts` | existe | igual · **riesgo alto** |
| `capausuario_nicho_generico/app/globals.css` | existe | `@source` hacia el paquete y variables de tema |
| `capausuario_nicho_juridico/app/globals.css` | existe | igual (no se leyó; verificar) |
| `capausuario_nicho_{generico,juridico}/app/page.tsx` | existe | portada, enlaza `/entrar` y `/crear-cuenta` |
| `capausuario_nicho_{generico,juridico}/app/(app)/layout.tsx` | existe | marco: `<CampanaAvisos/>` y `<FranjaCuenta/>` |
| `capausuario_nicho_generico/app/(app)/configuracion/page.tsx` y `…/juridico/…` | existe | reemplazo por las rutas comunes `/configuracion/*` |
| `capausuario_nicho_{generico,juridico}/app/(app)/**` (dashboard, nuevo, historial, plantillas, trabajos) | existen | solo si el montaje de RF-35 las toca (inicio con `<ListaBienvenida/>`); no se enumera más aquí |
| `capabase_core/src/client.ts` | existe | SDK que usan los contenedores (no se cambia salvo que falte un método, ver Dudas) |
| `scripts/nuevo-nicho.mjs` | existe | RF-35: el nicho nuevo queda con todo montado |

## Riesgo previsible
- **Alto** (no auto-merge; etiqueta de revisión): `next.config.ts` y `middleware.ts` de los dos nichos, `package.json` y `pnpm-lock.yaml`. RF-35 los toca por obligación de la Spec.
- **Medio:** si falta un método del SDK para una pantalla (planes, bitácora, operadores), habría que tocar `capabase_core/src/api/**` (capa de servidor) o el núcleo (`engine/**`, `auth/**`, riesgo alto). Eso no se sabe hasta leer el SDK en la construcción.
- **Candado:** ninguna ruta del pedido cae en `.claude/`, `.github/`, `*.check.mjs` ni en la tabla `FIJAS`. No hay bloqueo de candado previsto.

## Pedidos hermanos
Sin «otro pedido» en el issue ni en la Spec de estas RF. Ninguna RF de Tanda C queda a otro número.

| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| — | nada | — |

## Dudas
1. **Acceso como base.** El orden del pedido marca solo el bloque 1 como base. El acceso (entrar, crear cuenta) es lo que sostiene la navegación de las pantallas siguientes. Si `<responsable>` quiere que sea base, cambiar la fila 2 a «sí». Sin decisión, se sigue el pedido.
2. **SDK sin método.** RF-38 (equipo, sesiones), RF-39 (cobro), RF-41 (consola) suponen métodos del SDK que quizá no existen en `capabase_core/src/client.ts`. Si falta alguno, la tanda lo agrega al núcleo: es riesgo alto y entra en el alcance de la spec del bloque correspondiente. Se verifica en la construcción, no aquí.
3. **Repos sin `capa_estructura_sass/src/`.** La carpeta no existe: la spec debe nombrar cada archivo nuevo de `src/` en §4.
4. Ningún dato de cliente en el issue; no hay adjuntos.

## Preguntas de producto
Ninguna. No hay `BLOQUEADO`.
