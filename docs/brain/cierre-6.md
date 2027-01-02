# Cierre 6 · la lista operativa del responsable

> **Qué es:** cada paso de la última etapa del producto (`capa_estructura_sass/06-plan-cierre-tandas.md` §5 · issue
> [#68](https://github.com/smorales-ia/SASS/issues/68)) con su botón exacto, su valor exacto y cómo se comprueba
> después. **Vigente desde:** 2-ene-2027. Se lee desde el celular. Los valores de los secretos **no están aquí**:
> viven solo en Doppler (skill `stack-app`).

**Verificador, sin ningún secreto** (corre en la nube, en el PC o en una sesión de la fábrica):

```
node scripts/cierre/verificar-produccion.mjs <url-del-ambiente>
```

Sale 0 si todo pasa y 1 si algo falta; `--planes`, `--legal`, `--cabeceras` y `--salud` corren una sola parte.
La tabla de planes decidida está en `scripts/cierre/planes-objetivo.json`.

## Orden que no se puede alterar

1. ~~Los PR que esperan tu botón~~ → 2. ~~merge `dev` → `main`~~ → **3. la consola de planes de producción** →
4. **el pago real**. Los pasos 1 y 2 están hechos (2-ene-2027). Los precios y las correcciones de cobro ya están en
producción: lo que falta es ponerlos en la consola, y hacerlo pronto, porque hasta entonces producción sirve código
nuevo con planes viejos.

## 1 y 2 · Hechos el 2-ene-2027

Los cinco PR que esperaban tu botón entraron a `dev` (#155, #156, #160, #162, #163, más #174), y el PR de promoción
[#177](https://github.com/smorales-ia/SASS/pull/177) se mergeó a `main`: **136 commits**, de los cuales el código de
producto eran 59 archivos. El gate quedó verde en `main` (`e3a24faf`) y Railway desplegó sin quedar en SKIPPED.

Se cerraron al llegar a `main`: #135, #136, #151, #152, #153, #154 y #165. Los #157, #158 y #159 se cerraron a mano,
porque ningún commit del tramo traía `Closes`.

**Lo que el merge no arregló, y por eso sigue abajo:** el verificador corrido contra producción después del merge
marca **8 de 13 por resolver**, y ninguna de las ocho depende del código. Son las cinco filas de planes (§3), los dos
textos legales (§6) y la lectura con IA, que espera `LLM_API_KEY` (§4).

## 3 · Consola de planes de producción

No es teclear cuatro precios: producción todavía sirve **los tres planes viejos**, sin precio y con límites que no
corresponden. Medido el 2-ene-2027 contra `GET /api/plans`:

| Plan | En producción hoy | Debe quedar |
|---|---|---|
| `independiente` | no existe | crear · 49.900 neto · 10 trabajos/mes · 1 miembro · orden 1 |
| `estudio` | no existe | crear · 99.900 neto · 30 trabajos/mes · 3 miembros · orden 2 |
| `profesional` | sin precio · 150 trabajos · orden 2 | 299.900 neto · 100 trabajos/mes · 10 miembros · orden 3 |
| `empresa` | sin precio · 1000 trabajos · orden 3 | 990.000 neto · 400 trabajos/mes · 50 miembros · orden 4 |
| `inicial` | visible · 30 trabajos · 3 miembros | ocultar: lo reemplazan Independiente y Estudio |

Los precios son **netos**; el total con IVA lo calcula el núcleo. Las descripciones exactas están en
`scripts/cierre/planes-objetivo.json`, que es lo que el verificador compara.

## 4 · Secretos que solo tú puedes poner (en Doppler, ambiente `prd`)

| Variable | Para qué | Antes de pegarla |
|---|---|---|
| `LLM_API_KEY` y `LLM_*` | **la lectura con IA**: hoy `dev` y `prd` responden `"ai":"local"`, o sea apagada | decidir proveedor y gasto: no está en §5 ni en #68 |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | entrar con Google | crear el cliente OAuth; URI de vuelta `<dominio>/api/auth/google/vuelta`, alcance `openid email profile` |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | registro de errores | el del navegador entra **al construir**: pegar el DSN **obliga a redesplegar** |
| `CORREO_ENTRADA_DOMINIO` / `CORREO_ENTRADA_SECRETO` | correo de entrada (Brevo) | crear el webhook y los dos MX en Cloudflare |
| `CAPABASE_CLAVE_CIFRADO` | carpeta del cliente | generarla con el generador de Doppler (un clic) |
| `CAPABASE_COBRO_INSTRUCCIONES` | datos de transferencia del cobro manual | escribir el texto que ve el cliente |

Ninguna de estas se puede poner desde una sesión: son tu candado.

## 5 · Lo que exige dinero, una cuenta ajena o tu PC

- **Un pago real y su devolución** en producción (Mercado Pago). Antes: los 6 fallos de cobro de
  [#41](https://github.com/smorales-ia/SASS/issues/41) **ya están corregidos y probados** por las tandas #63, #65, #91,
  #92 y #123 (238 pruebas de cobro en verde); lo que queda de #41 es exactamente este pago y confirmar en el panel de
  Mercado Pago tres valores de `POR_CONFIRMAR_MP` (`refunded`/`charged_back`, `cancelled` y la paginación).
- **Las matrices reales del cliente** (`idea_base/`, fuera de git por RN-12): convertirlas a plantillas con etiquetas,
  subirlas y probar 2 o 3 operaciones reales por matriz.
- **Restaurar un respaldo** en una base vacía: el comando ya existe y está probado
  (`capabase_core/src/tareas/restaurar-respaldo.ts`); cuidar que el servicio **no arranque antes**, porque al arrancar
  siembra los planes y la base deja de estar vacía.
- **Lo que decide el cliente**: qué carpeta usa (OneDrive o Google Drive), la segunda y tercera mutuaria, qué revisa en
  el visto bueno, y el acuerdo de confidencialidad con su plazo de conservación (24 meses por omisión).
- **Revisión externa de seguridad**: antes de pagarla, correr lo gratuito (`pnpm audit`, las cabeceras de RF-46 con el
  verificador, y `capabase_core/test/aislamiento.test.ts`).

## 6 · Los seis datos de los textos legales (solo tú los tienes)

`/terminos` y `/privacidad` siguen diciendo «Versión preliminar» en los dos ambientes y tienen **seis huecos**
`______`, en `capausuario_nicho_juridico/lib/legal.ts`. Promover no los arregla: son datos de la empresa.

| Hueco | Dónde |
|---|---|
| Razón social | `legal.ts:16-20` |
| RUT | `legal.ts:16-20` |
| Domicilio | `legal.ts:16-20` |
| Representante legal | `legal.ts:16-20` |
| Correo de contacto | `legal.ts:16-20` |
| Tope de responsabilidad, **en UF** | `legal.ts:153` |

Con los seis valores, una sesión deja el cambio en un PR a `dev` y baja `preliminar` a `false` (`legal.ts:26`); después
hace falta otra promoción a `main` para que lleguen a producción. Comprobación:
`node scripts/cierre/verificar-produccion.mjs <url> --legal`.

**Ojo, aparte:** el PR #155 cambió cláusulas materiales sin subir `version` (`legal.ts:24`, sigue en `"0.2"`), así que a
quien ya aceptó la 0.2 no se le vuelve a pedir la aceptación. Va por el issue
[#178](https://github.com/smorales-ia/SASS/issues/178).

## Lo que este documento no cubre

El usuario de demostración, los cobros y la consola del operador exigen sesión: el verificador no los mira. Para la
puesta en marcha paso a paso de un ambiente nuevo, [puesta-en-marcha.md](puesta-en-marcha.md); para las variables y el
volumen de Railway, [despliegue.md](despliegue.md).
