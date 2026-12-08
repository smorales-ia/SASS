# Pruebas en rojo · tarea 27 · bloque 4/9 · RF-38 Configuración

## Tabla Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/client-configuracion.test.ts` | C1 · sesiones y contraseña | `TypeError: api.changePassword is not a function` |
| C2 | idem | C2 · invitaciones y cuenta | `TypeError: api.resendInvitation is not a function` |
| C3 | idem | C3 · facturación y preferencias | `TypeError: api.billingProfile is not a function` |
| C4, C5 | `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` | C4 · menú fijo · C5 · entradas del nicho | `Failed to resolve import "./configuracion-marco"` (módulo que crea la spec) |
| C6–C10 | `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` | C6 · guardar nombre … C10 · error del núcleo | `Failed to resolve import "./pagina-perfil"` |
| C11–C14 | `…/contenedores/configuracion/pagina-empresa.test.tsx` | C11 … C14 | `Failed to resolve import "./pagina-empresa"` |
| C15–C22 | `…/contenedores/configuracion/pagina-equipo.test.tsx` | C15 … C22 | `Failed to resolve import "./pagina-equipo"` |
| C23–C25 | `…/contenedores/configuracion/pagina-seguridad.test.tsx` | C23 … C25 | `Failed to resolve import "./pagina-seguridad"` |
| C26–C27 | `…/contenedores/configuracion/pagina-avisos.test.tsx` | C26 · C27 | `Failed to resolve import "./pagina-avisos"` |
| C28 | `…/contenedores/configuracion/pagina-privacidad.test.tsx` | C28 · privacidad con el contenido del nicho | `Failed to resolve import "./pagina-privacidad"` |
| C29 | `capa_estructura_sass/src/rutas/configuracion.test.tsx` | C29 · las rutas de configuración dibujan su pantalla | `Cannot find module '/src/contenedores/configuracion/index'` |
| C30 (genérico) | `capausuario_nicho_generico/configuracion.test.ts` | C30 · Configuración del nicho | `AssertionError: falta app/(app)/configuracion/layout.tsx: expected false to be true` |
| C30 (jurídico) | `capausuario_nicho_juridico/configuracion.test.ts` | C30 · Configuración del nicho | idem |

Los fallos de C4–C29 son de importación de módulos que la spec crea (§4); no hay typo ni mock mal armado.

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/client-configuracion.test.ts` → 0 pasados / 3 fallidos.
- `cd capa_estructura_sass && pnpm exec vitest run src/componentes src/contenedores src/rutas/configuracion.test.tsx` → 8 archivos fallidos, 0 casos ejecutados (importan módulos aún inexistentes).
- `cd capausuario_nicho_generico && pnpm exec vitest run configuracion.test.ts` → 0 / 1 fallido.
- `cd capausuario_nicho_juridico && pnpm exec vitest run configuracion.test.ts` → 0 / 1 fallido.
- Typecheck (`pnpm typecheck` del núcleo y `tsc --noEmit` del paquete y de los dos nichos): solo errores esperados en mis archivos, `TS2339` por los 11 métodos del SDK que no existen (C1–C3) y `TS2307` por los módulos que la spec crea; ningún otro error de tipos en mis archivos.

## Supuestos de los tests (para el constructor)
- Cada `Pagina*` se exporta con nombre desde su archivo y sin props (`PaginaPrivacidad` recibe `children`); `ConfiguracionMarco` y `AvisoSoloAdmin` se exportan con nombre desde `configuracion-marco.tsx`.
- Los avisos de éxito se aceptan como `toast.success(texto)` de `sonner` o como texto visible.
- Etiquetas tomadas de v0: «Nombre», «Contraseña actual», «Nueva contraseña», «Repetir nueva contraseña», «Razón social», «RUT», «Giro», «Dirección», «Comuna», «Correo de facturación», «Correo» (diálogo de invitar), selector `Rol de {nombre}`, menú `Acciones para {nombre}`, interruptores con `role="switch"`.
- Equipo: el botón de confirmar de cada diálogo es el que no dice «Cancelar»; las filas pueden estar duplicadas (lista móvil y tabla).

## Cn sin test de vitest
- C31–C34 y C36–C37: verificación con `rg` / `test -f` según su propia fila de la spec (textos de páginas del nicho que ninguna prueba dibuja).
- C35: `rg … | wc -l` → 12 y los cuatro comandos `pnpm` typecheck y build de los nichos (no es vitest).

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/client-configuracion.test.ts`
- `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx`
- `capa_estructura_sass/src/rutas/configuracion.test.tsx`
- `capausuario_nicho_generico/configuracion.test.ts`
- `capausuario_nicho_juridico/configuracion.test.ts`
