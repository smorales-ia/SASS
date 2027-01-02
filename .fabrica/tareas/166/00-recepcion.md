# Recepción · tarea 166 · La prueba de aislamiento entre empresas debe encontrar sola cada colección nueva

- **Interfaz:** APP (`factory.config.json` · `interfaces`: la del núcleo `capabase_core`, scope `fabrica-saas-documental`)
- **Tipo:** test · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-03 · Pruebas de aislamiento (matriz A/B) | 44 (§1.2) | |
| RF-01 · Acceso filtrado por empresa; colecciones con `orgId` | 42 (§1.2) | |
| RN-01 · Un dato de una empresa nunca se entrega, modifica ni borra desde otra | 28 (§1.1) · aplica en §1.2 | |
| §1.2 · Aislamiento entre empresas (tramo completo) | 38 · 45 | |

Sin ⚠ en el mapa. El issue no nombra ningún RF; estos son los que implica (la garantía de aislamiento que la prueba mide).

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `capabase_core/test/aislamiento.test.ts` | existe | Lista a mano `POR_EMPRESA` (línea 42) que hay que reemplazar por descubrimiento; ya tiene `aperturasFueraDeDatos` (líneas 44-60) y el caso C10 (líneas 673-683) que escanea `capabase_core/src/` |
| `capabase_core/test/ayudantes/` (p. ej. un ayudante de lectura de colecciones) | existe el directorio · archivo a crear si hace falta | RO-99: la prueba sale de un ayudante junto a ella; hoy hay `operador.ts`, `rutas-publicas.ts`, `correos.ts` |
| `capabase_core/src/datos/para-empresa.ts` | existe (solo lectura) | Define `paraEmpresa`: la única vía por la que una colección por empresa se abre; no se toca |
| `capabase_core/src/plataforma/limites.ts` (línea 43) | existe (solo lectura) | Colección `operaciones_borradas` que hoy falta en la lista |
| `capabase_core/src/tareas/carpeta-vigilada.ts` (línea 130) | existe (solo lectura) | Constante `VISTOS` que hoy falta en la lista |

No se toca código de la app (el issue lo prohíbe en NO). Ruta de prueba `*.test.ts`: el candado del probador la permite.

## Riesgo previsible
**bajo.** Solo toca pruebas de `capabase_core/test/`. Ninguna ruta de riesgo alto (`capabase_core/src/engine/**`, `src/auth/**`, `src/api/**`) ni de la lista de candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`). Los tests no cuentan para el límite de líneas de riesgo.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | Si al descubrir colecciones aparece una que de verdad no está aislada, es un hallazgo para otro issue (no se arregla aquí) | issue #166 · §Alcance NO |

## Dudas
- **Nombres que no son literales.** La lectura estática de `paraEmpresa(...).collection(X)` encuentra cadenas, pero hoy hay aperturas por constante o variable: `VISTOS` (`tareas/carpeta-vigilada.ts:130`), `AVISOS` (`avisos/avisos.ts:126`), `COLECCION` (`seguimiento/enlaces.ts:61`), `COLECCION_EQUIVALENCIAS` (`engine/capabase.ts:639`), y la variable `coleccion` (`engine/capabase.ts:2036`). La spec debe decidir cómo resolver esos nombres (leer la constante, o fallar con un mensaje si no se resuelve). El issue no lo dice.
- **Colecciones que deben quedar fuera a propósito (C4).** Hoy `datos/cobros-plataforma.ts`, `datos/enlaces-seguimiento.ts` y `datos/todas-las-colecciones.ts` cruzan empresas por diseño y la prueba actual los excluye por carpeta (`datos/`). La spec decide si la exclusión sigue por carpeta o por lista con razón escrita. Nada se declara todavía.
- **Lectura de fuente (RO-119).** El escaneo lee código fuente: debe quitar los comentarios antes de buscar (`docs/brain/reglas/tests.md` RO-119; `docs/brain/INDICE.md` fila de lector de pruebas de fechas). La spec lo fija.
- **RO-99.** El número o la lista de colecciones sale del código, no de un número escrito en la prueba (`docs/brain/reglas/tests.md` RO-99).
- Ninguna otra duda: el alcance está claro (solo la prueba y su ayudante).
