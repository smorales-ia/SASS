# Capa estructural de todo SaaS · Plan de construcción por tandas

> **Qué es:** el orden exacto para que la fábrica de este proyecto construya, sola y en la nube, lo que diseña
> [01-diseno-construccion.md](01-diseno-construccion.md), con el **mínimo de tandas** y lo mínimo del responsable.
> **Requisitos que construye:** [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md) (se insertan en la
> Spec en el paso 0). **Pantallas:** [04-prompts-v0.md](04-prompts-v0.md). **Si la fábrica está lista:**
> [05-fabrica-lista.md](05-fabrica-lista.md).

---

## 1. El plan en una mirada

```
 Paso 0  (una sesión local + 1 merge tuyo)            ── deja todo listo para que la fábrica arranque
    │
    ├──► Tanda A · Base de cuentas y plataforma        ── la fábrica, sola en la nube
    │         en paralelo: tú pegas los prompts en v0 y una sesión local trae el código a capa_estructura_sass/v0/
    ▼
 Tanda B · Cobro, tareas y bienvenida                   ── la fábrica, sola en la nube
    ▼
 Tanda C · Interfaces comunes (paquete + montaje)       ── la fábrica, sola en la nube
    ▼
 Cierre  (credenciales, prueba en sandbox, revisión de seguridad)
```

**Son 3 tandas, y no menos, por tres razones:**
1. **A y B tocan los mismos archivos del núcleo** (`engine`, `api`, `store`): la fábrica reserva los archivos de cada
   tanda en curso, así que no pueden correr a la vez. Juntarlas en una sola daría unos 13 bloques (5 sesiones con
   relevos), y si el primer bloque se bloquea, se detiene todo. Separadas, cada una cierra con su PR revisable.
2. **C necesita lo de A y B:** las pantallas se conectan a endpoints que deben existir y estar probados.
3. **C necesita el código de v0 en el repo,** y la nube de la fábrica no llega a v0. Ese código se trae mientras corre A.

Cada tanda sigue el procedimiento de la fábrica (skill `fabrica` §Tanda): fase «solo specs» → **pausa** → bloques de
construcción (3 por sesión, con relevo automático del Reanudador cada hora) → bloque de integración → riesgo y
auditor ciego → un solo PR borrador a `dev`. **Riesgo alto siempre: nunca entra sola, la mergeas tú.**

---

## 2. Lo que haces tú, y nada más

| Momento | Qué haces | Tiempo aproximado |
|---|---|---|
| **Paso 0** | Revisar y mergear el PR del paso 0 | 15 min |
| **Cada tanda, al abrir** | Crear el issue (texto listo en §5) y ponerle la etiqueta `fabrica` | 2 min |
| **Cada tanda, tras «solo specs»** | Abrir el PR borrador, leer «Preguntas» en `tanda.md`, responder en el issue (sección «Respuestas») **solo si hay preguntas**, y **quitar la etiqueta `revision-responsable`** del PR | 5–15 min |
| **Cada tanda, al cerrar** | Leer el PR («Qué decides tú», bloques PARCIAL, auditoría), «Ready for review» y merge a `dev` | 20–30 min |
| **Durante la tanda A** | Pegar los 7 prompts de v0 y pedirle a una sesión local que traiga el código | 1–2 h repartidas |
| **Después de A** | Poner `BREVO_API_KEY` y `CORREO_REMITENTE` en Doppler `dev` | 5 min |
| **Después de B** | Credenciales de prueba de Mercado Pago (`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`) en Doppler `dev` y una contratación con un usuario comprador de prueba; importar el workflow de tareas en n8n con `CAPABASE_CRON_SECRET` | 45 min |
| **Antes de vender** | Planes y precios en la consola; datos de transferencia; credenciales de producción de Mercado Pago; revisión externa de seguridad | según el caso |

**Por qué existe la pausa tras «solo specs»:** es una regla de la fábrica para código de la app (DF-003, DF-047): la
fábrica no decide producto. Este diseño ya responde las decisiones de producto, así que lo esperable es **cero
preguntas**: la pausa se reduce a quitar una etiqueta. La única tanda que pasa sin pausa es la «con llave», y esa
solo sirve para que la fábrica se construya a sí misma (DF-107), no para el código de la app.

---

## 3. Paso 0 · Dejar lista la entrada (una sesión local, un PR)

> **Estado (05-dic-2026):** hecho en la rama `claude/estructura-paso-0` (PR a `dev`). Al mergearlo, se puede crear el
> issue de la tanda A.

Lo hace **una sesión local de Claude** en una rama `claude/estructura-paso-0` con PR a `dev`. Tú solo lo revisas y
mergeas. Contenido del PR:

| # | Cambio | Por qué |
|---|---|---|
| 0.1 | Insertar el capítulo de [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md) en la Spec (§1.1–§1.9), subir la versión del cuerpo a v0.2.0 con su fila en el historial y regenerar el mapa (`pnpm spec:mapa`) en el mismo commit | Sin RF en la Spec y en su mapa, la fábrica rechaza la tanda (DF-049) |
| 0.2 | `factory.config.json` → `riesgo.reglas_proyecto`: agregar `capabase_core/src/datos/**`, `cuentas/**`, `plataforma/**`, `cobro/**`, `tareas/**` como **alto** (`excepto_tests: true`). Validar con `node scripts/fabrica/config.mjs validar` | El revisor de riesgo debe tratar estos módulos como `engine`, `auth` y `api` |
| 0.3 | ADR nuevo en `docs/brain/decisiones/` («Capa estructural propia: multiempresa, cuentas, cobro con Mercado Pago (Flow y Lemon Squeezy preparados) y pantallas comunes en `@capabase/estructura`») que resume las decisiones E1–E10 del diseño y enlaza esta carpeta; fila en `decisiones/README.md` | Cambia la arquitectura: regla del proyecto |
| 0.4 | Fila nueva en `docs/brain/INDICE.md`: «Capa estructural de todo SaaS (diseño, plan, prompts de v0)» → `capa_estructura_sass/` | Que el brain lo encuentre |
| 0.5 | Crear en GitHub la etiqueta **`revision-responsable`** (y `en-dev`, `riesgo:bajo`, `riesgo:medio`, `riesgo:alto`, `conflicto-dev`, `actualizar-rama` si faltan). **Nunca** `fabrica-pausa`, `fabrica-cuenta-pro` ni `fabrica-motor-respaldo` | La pausa de la tanda usa esa etiqueta en el PR borrador y hoy no existe en el repo |
| 0.6 | Gate liviano en verde: `pnpm test:hooks`, `pnpm brain:check`, `pnpm spec:check` (en Windows `spec:check` puede fallar por CRLF; en el CI pasa) | El PR entra con el gate del CI |

Con el paso 0 en `dev` se puede crear el issue de la tanda A.

---

## 4. Las tres tandas

### Tanda A · Base de cuentas y plataforma
- **Construye:** aislamiento por empresa, sesiones revocables, límite de intentos compartido, avisos y correo
  (consola, Brevo, webhook), verificación de correo, recuperación de contraseña, invitaciones por enlace, planes,
  límites, estado de cuenta y solo lectura, operadores con TOTP, consola (API) y entrar como soporte.
- **Requisitos:** RF-01…RF-17 (las RN-01…RN-09 las citan las RF), RF-25…RF-27, RF-29, RF-30.
- **Bloques:** 7 + integración (3 sesiones con relevos automáticos).
- **Solo backend:** API, motor y pruebas. Las pantallas actuales siguen funcionando: el flujo de invitación cambia
  (ya no hay contraseña temporal) y la tanda adapta lo mínimo de la pantalla de equipo de cada nicho para que no se
  rompa (mostrar «Invitación enviada» en vez de la contraseña).
- **Sale con:** matriz de aislamiento en verde con `FileStore` y Postgres, consola usable por API, correos visibles
  en modo consola.

### Tanda B · Cobro, tareas y bienvenida
- **Construye:** interfaz de cobro con su batería de contrato, datos de facturación, cobro manual, Mercado Pago
  (suscripción con enlace de pago, notificaciones firmadas, cambiar, pausar y cancelar), historial y facturas, morosidad, cambiar, cancelar y reanudar, tareas programadas, estado de
  bienvenida, trabajo de muestra y secuencia de correos.
- **Requisitos:** RF-18…RF-24, RF-28, RF-31…RF-33.
- **Bloques:** 5 + integración (2 sesiones).
- **Empieza** cuando A esté mergeada en `dev`.
- **Sale con:** Mercado Pago probado con `fetch` simulado (firma, consulta al proveedor, idempotencia) y la batería
  de contrato lista para Flow o Lemon Squeezy, tareas idempotentes y la
  bienvenida calculada de los datos.

### Tanda C · Interfaces comunes
- **Construye:** el paquete `@capabase/estructura` en esta carpeta, todas las pantallas comunes desde
  `capa_estructura_sass/v0/`, conectadas al SDK, montadas en los dos nichos y en `scripts/nuevo-nicho.mjs`.
- **Requisitos:** RF-34…RF-42.
- **Bloques:** 8 + integración (3 sesiones).
- **Empieza** cuando B esté mergeada en `dev` **y** el código de v0 de los 7 grupos esté en `capa_estructura_sass/v0/`.
- **Sale con:** las pantallas en los dos nichos a 375 px sin desborde, capturas del robot de la fábrica al pasar el
  PR a «Ready for review» y el `grep` de términos de rubro en cero en el paquete común (regla de ADR-045).

**Duración estimada de cada tanda:** de medio día a dos días, según bloqueos, relevos (el Reanudador pasa cada hora)
y el cupo de la cuenta. La fábrica de este repo aún no completa una tarea propia (ver
[05-fabrica-lista.md](05-fabrica-lista.md) §3): la tanda A es también su primera corrida real.

---

## 5. Issues listos para pegar

Crear cada issue en `smorales-ia/SASS` → «New issue», pegar título y cuerpo tal cual, y **al final** poner la
etiqueta `fabrica` (ponerla dispara la rutina). Un solo issue de tanda a la vez.

### Issue de la tanda A

**Título:**
```
Tanda: capa estructural A · base de cuentas y plataforma
```
**Cuerpo:**
```markdown
Requisitos: RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-12, RF-13, RF-14, RF-15, RF-16, RF-17, RF-25, RF-26, RF-27, RF-29, RF-30
Orden sugerido (opcional): 1 aislamiento (RF-01–03, base) · 2 sesiones (RF-04–05) · 3 avisos y correo (RF-25–27, RF-29–30) · 4 verificación, recuperación e invitaciones (RF-06–09) · 5 planes, límites y estado (RF-10–13) · 6 operadores y acceso (RF-14) · 7 consola y soporte (RF-15–17) · integración
Notas (opcional): Diseño completo en capa_estructura_sass/01-diseno-construccion.md (§4–§8, §10, §14–§16): resuelve las decisiones de producto, úsalo como supuesto antes de preguntar. Solo backend: API, motor y pruebas; de las pantallas actuales, solo lo mínimo para que la invitación sin contraseña temporal no rompa la pantalla de equipo de cada nicho. Módulos nuevos en capabase_core/src/{datos,cuentas,plataforma,avisos}/; capabase.ts delega en ellos y no crece. Sin dependencias nuevas: node:crypto y fetch. El TOTP se prueba con los vectores del RFC 6238. Correo y Brevo con fetch simulado. Los tokens anteriores sin sid dejan de valer: decirlo en el PR.

## Respuestas
```

### Issue de la tanda B

**Título:**
```
Tanda: capa estructural B · cobro, tareas y bienvenida
```
**Cuerpo:**
```markdown
Requisitos: RF-18, RF-19, RF-20, RF-21, RF-22, RF-23, RF-24, RF-28, RF-31, RF-32, RF-33
Orden sugerido (opcional): 1 proveedor de cobro, batería de contrato, datos de facturación y cobro manual (RF-18–20, base) · 2 Mercado Pago (RF-21) · 3 historial, morosidad, cambiar y cancelar (RF-22–24) · 4 tareas programadas (RF-28) · 5 bienvenida (RF-31–33) · integración
Notas (opcional): Diseño en capa_estructura_sass/01-diseno-construccion.md (§9, §11, §12, §14, §15). Primer proveedor real: Mercado Pago (el responsable ya tiene cuenta); Flow (RF-43) y Lemon Squeezy (RF-44) NO entran en esta tanda: solo deben poder enchufarse después pasando la batería de contrato. La nube no llega a Mercado Pago: su API está resumida en capa_estructura_sass/referencias/mercadopago-suscripciones.md (modelo sin plan asociado con pago pendiente, firma x-signature, consulta del recurso) y todas las pruebas simulan fetch, como las de S3. Lo que la referencia marca «confirmar» va en una sola tabla del adaptador. Módulos nuevos en capabase_core/src/{cobro,tareas,bienvenida}/. Montos con sumDecimals y equalDecimals. Solo backend.

## Respuestas
```

### Issue de la tanda C

**Título:**
```
Tanda: capa estructural C · interfaces comunes
```
**Cuerpo:**
```markdown
Requisitos: RF-34, RF-35, RF-36, RF-37, RF-38, RF-39, RF-40, RF-41, RF-42
Orden sugerido (opcional): 1 paquete @capabase/estructura y montaje en los nichos (RF-34–35, base) · 2 acceso (RF-36) · 3 bienvenida (RF-37) · 4 configuración (RF-38) · 5 plan y facturación (RF-39) · 6 avisos y franjas (RF-40) · 7 consola del operador (RF-41) · 8 precios (RF-42) · integración
Notas (opcional): Diseño en capa_estructura_sass/01-diseno-construccion.md (§13 y §14). La fuente visual es capa_estructura_sass/v0/<grupo>/ (código traído de v0 tal cual): se adapta al paquete, se quita lo simulado (lib/mock.ts, temporizadores) y se conecta al SDK de @capabase/core/client; nunca al revés. Stack igual al de los nichos: Next 15.5, React 19.1, Tailwind 4, radix-ui estilo radix-nova; no Next 16 ni @base-ui/react. Primitivas propias del paquete con las variables CSS de tema, para que cada nicho conserve su paleta. Cero términos de rubro en el paquete (regla de ADR-045).

## Respuestas
```

---

## 6. Al cerrar cada tanda: qué revisas

| Tanda | Antes de mergear, comprueba en el PR | Después de mergear |
|---|---|---|
| A | Auditoría `PASA`; matriz de aislamiento en verde con Postgres; ningún bloque PARCIAL (o su causa aceptada en «Qué decides tú») | Doppler `dev`: `BREVO_API_KEY`, `CORREO_REMITENTE`, `CAPABASE_APP_URL`, `CAPABASE_OPERADOR_EMAIL`. Al desplegar `dev`, te llega el enlace de alta del operador |
| B | Auditoría `PASA`; pruebas de Mercado Pago con firma e idempotencia; batería de contrato; tareas idempotentes | Mercado Pago: credenciales de prueba en Doppler `dev`, contratar un plan con un usuario comprador de prueba, ver el cobro en la consola y anotar lo que el adaptador marca «confirmar». n8n: importar el workflow de tareas (cada hora) con `CAPABASE_CRON_SECRET` |
| C | Capturas del robot a 375 px y de escritorio; los dos nichos con las rutas comunes; `grep` de términos de rubro en cero | Recorrer el ciclo completo en `dev`: crear cuenta → confirmar correo → bienvenida → invitar → contratar → consola del operador |

**Si algo sale mal en una tanda:**
- Un bloque **no base** que no cierra queda PARCIAL con su causa y la tanda sigue: decides en el PR.
- Un bloque **base** que no cierra detiene la tanda: la fábrica abre el PR borrador con el motivo y una sesión aparte
  lo repara (regla FA-186: nunca se relanza desde cero). La tanda siguiente no parte hasta que no queden reparaciones
  pendientes (FA-187).
- **Punto de control de la decisión «comprar o construir»:** si la tanda A no cumple su auditoría después de las
  reparaciones, se compra el plan Solo de supastarter (US$349) **como referencia** para la consola y las invitaciones,
  sin migrar el proyecto.

---

## 7. v0 en paralelo con la tanda A

1. Crear en v0 un proyecto por grupo (7 proyectos) y pegar en cada uno **primero** el prompt base y **después** el
   prompt del grupo de [04-prompts-v0.md](04-prompts-v0.md). Ajustar en v0 lo visual hasta que te guste.
2. Pedirle a una sesión local: «trae el código de v0 del grupo <grupo> a `capa_estructura_sass/v0/<grupo>/`». La
   sesión copia archivo a archivo (el método del portapapeles que ya se usó) y abre un PR a `dev` con solo esa
   carpeta. Un PR por grupo o uno con todos.
3. Con los 7 grupos en `dev` y la tanda B mergeada, se crea el issue de la tanda C.

---

## 8. Cierre: lo que queda para vender

| Qué | Quién |
|---|---|
| Nombres, precios y límites de los planes | Tú, en `/plataforma/planes` |
| Datos de transferencia del cobro manual | Tú, en `CAPABASE_COBRO_INSTRUCCIONES` |
| Credenciales de producción de Mercado Pago en Doppler `prd` | Tú |
| Flow (empresas chilenas) o Lemon Squeezy (clientes fuera de Chile), si los quieres | Tú abres la cuenta; la fábrica construye el adaptador con una tarea suelta (§9) |
| Textos legales (términos y privacidad) | Tú o tu abogado; la fábrica los publica después con una tarea suelta |
| Emisor de factura electrónica | Decisión comercial; integrarlo es una tarea aparte (`EmisorDte`) |
| Revisión externa de seguridad (aislamiento, sesiones, consola) | Proveedor que elijas, antes del primer cliente con datos reales |

---

## 9. Agregar otro proveedor de pago después (Flow, Lemon Squeezy u otro)

El camino queda listo en la tanda B: interfaz `ProveedorCobro`, batería de contrato y requisito escrito en la Spec
(RF-43 Flow, RF-44 Lemon Squeezy). Cuando abras la cuenta:

1. Pon las credenciales de prueba del proveedor en Doppler `dev` (nombres en el diseño, §15).
2. Crea un issue **sin** «Tanda:» en el título, con la etiqueta `fabrica`:
   - Título: `Adaptador de cobro Flow` (o `Adaptador de cobro Lemon Squeezy`).
   - Cuerpo: `Requisitos: RF-43` (o `RF-44`) y `Notas: pasa la batería de contrato de RF-18; referencia en
     capa_estructura_sass/referencias/`.
3. La fábrica lo lleva sola como tarea suelta (sin pausa de specs) y abre el PR; tú lo mergeas.
4. Prueba una contratación en el modo de prueba del proveedor y cambia `CAPABASE_COBRO` cuando quieras usarlo.

Para un proveedor que no está en la Spec (por ejemplo Paddle o Stripe con una sociedad en el extranjero): una sesión
local escribe su RF siguiendo el modelo de RF-43 y su apunte en `referencias/`, y después se sigue el mismo camino.
