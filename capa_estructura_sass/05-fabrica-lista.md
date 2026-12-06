# ¿Se puede usar ya la fábrica de este proyecto para construir las tandas?

> Investigación del 05-dic-2026 sobre el repo `smorales-ia/SASS` (rama `dev`), su `factory.config.json`, la skill
> `fabrica`, `docs/brain/puesta-en-marcha.md` y las corridas recientes de GitHub Actions.

## Respuesta corta

> **Actualización (05-dic-2026):** el paso 0 ya está hecho en la rama `claude/estructura-paso-0` (requisitos en la Spec
> v0.2.0, reglas de riesgo, ADR-034 y etiquetas). Con su merge a `dev`, F1, F2 y F3 quedan resueltas.

**Casi.** La fábrica está instalada y conectada: rutinas en la nube encendidas, disparo por etiqueta, Actions
corriendo. Pero **hoy rechazaría las tandas**, por dos faltas que se resuelven en el **paso 0** del plan (una sesión
local y un merge tuyo, sin credenciales nuevas):

1. **La Spec del repo está vacía** (7 líneas, «Aún sin requisitos»). La fábrica solo construye RF que estén en la
   Spec y en su mapa: una tanda sin requisitos se rechaza (DF-049). → Se inserta
   [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md) y se regenera el mapa.
2. **Falta la etiqueta `revision-responsable`** en GitHub. La tanda la pone en su PR borrador tras la fase «solo
   specs», y quitarla es tu señal para que siga. → Se crea en el paso 0.

Con eso, la fábrica puede llevar cada tanda sola en la nube, salvo **dos momentos tuyos por tanda** que la fábrica
exige por diseño: quitar la etiqueta tras las specs (responder antes solo si hay preguntas) y mergear el PR final.

## 1. Lo que ya funciona

| Pieza | Estado | Fuente |
|---|---|---|
| Fábrica instalada | Versión 1.1.0, manifiesto y brain propio | `.fabrica/VERSION`, `.fabrica/manifiesto.json` |
| Repo y ramas | `smorales-ia/SASS` privado, `main` y `dev`, remoto configurado | `git remote -v` |
| Ruleset | `dev`, `qa` y `main` protegidas: PR obligatorio, checks `gate` y `secretos`, sin force push | `docs/brain/puesta-en-marcha.md` |
| Rutina «Fábrica · SASS» (cuenta Max) | Disparo por API con token, Opus 5.5 | ídem, `trig_01NQ4jm9zqfH5sb2ThFg2mNg` |
| Rutina «Reanudador · SASS» (cuenta Max) | Encendida cada hora (minuto 52 UTC): retoma tandas, hace relevos cada 3 bloques y revisa tu señal | ídem, `trig_01LcquYebMQhQxQ7RjrFfwiJ` |
| Environment `fabrica` de GitHub | Con `FABRICA_FIRE_URL` y `FABRICA_FIRE_TOKEN` | ídem |
| Etiqueta `fabrica` | Existe: ponerla en un issue dispara la rutina | `gh label list` |
| GitHub Actions | Vuelve a correr (el medio de pago se arregló): `fabrica-vigia`, `recolector` y `fabrica-recoger` en verde el 04 y 05-dic | `gh run list` |
| Gate de la fábrica | `typecheck`, `lint`, `test`, `test:hooks`, `brain:check`, `spec:check`, `build` | `factory.config.json` → `gate` |
| Reglas de riesgo del proyecto | `engine`, `auth`, `api` y la plantilla jurídica en riesgo alto | `factory.config.json` → `riesgo` |

## 2. Lo que falta y cómo se resuelve

| # | Falta | Efecto | Se resuelve en |
|---|---|---|---|
| F1 | Spec sin requisitos | La tanda se rechaza en la recepción | Paso 0.1 |
| F2 | Etiqueta `revision-responsable` no existe | La pausa de la tanda no puede marcar el PR borrador | Paso 0.5 |
| F3 | Módulos nuevos sin regla de riesgo | El revisor de riesgo los subestimaría | Paso 0.2 |
| F4 | Libro mayor (`.fabrica/aprendizajes/registro.json`) ausente a propósito | `fabrica-issues` y `fabrica-parte` fallan en cada corrida («no pude leer el libro mayor»). **No bloquea las tandas**: esos workflows crean issues de la llave de tanda y el parte diario. El arreglo ya se le pidió a la fábrica (`.fabrica/sesiones/2026-11-26-instalacion-fabrica-en-sass.json`) | Lo trae una actualización de la fábrica; no es tuyo |
| F5 | Tokens del ambiente de nube (`RAILWAY_TOKEN`, `DOPPLER_TOKEN`, `SENTRY_AUTH_TOKEN`) sin cargar | No afectan la construcción: el gate corre dentro de la sesión. Solo hacen falta para mirar despliegues o errores | Cuando quieras que la fábrica mire Railway o Sentry |
| F6 | La red de la nube no llega a v0, Mercado Pago, Flow ni Lemon Squeezy | La fábrica no puede leer v0 ni probar contra los proveedores reales | Diseño: el código de v0 entra al repo antes de la tanda C; las APIs de pago están resumidas en `referencias/` y sus pruebas simulan `fetch`; la prueba real la haces tú después |

## 3. Riesgo a tener presente

- **La fábrica todavía no termina una tarea en este repo:** `.fabrica/tareas/` está vacía y no hay issues con la
  etiqueta `fabrica`. Las interfaces de los nichos se hicieron con sesiones manuales (PR 14 y 15, ramas `claude/…`).
  La tanda A será también su primera corrida real. Por eso su primer bloque (aislamiento) es chico y es la base: si
  algo del circuito falla, falla temprano y barato.
- **Cupo de la cuenta:** cada tanda usa varias sesiones de Opus 5.5 (specs, 2 a 3 sesiones de bloques, integración).
  Si se acaba el cupo, la tanda espera y el Reanudador la retoma; no se pierde trabajo.
- **No crear** las etiquetas `fabrica-pausa`, `fabrica-cuenta-pro` ni `fabrica-motor-respaldo`: su sola existencia
  pausa la fábrica, cambia de cuenta o enciende el motor de respaldo (cobra por corrida).

## 4. ¿Puede la fábrica hacerlo sin ti de punta a punta?

| Momento | ¿Necesita a alguien? | Por qué |
|---|---|---|
| Crear el issue y poner la etiqueta | Sí, tú (2 min) | Es el disparo |
| Recepción, specs, pruebas, construcción, gate, revisores, aprobación, riesgo, auditoría | **No** | La fábrica lo hace sola, con relevos automáticos |
| Tras «solo specs» | Sí, tú: quitar una etiqueta (y responder solo si hay preguntas) | Regla de la fábrica para código de la app: no decide producto (DF-003, DF-047). El diseño ya responde lo de producto, así que lo esperable es cero preguntas |
| Merge del PR | Sí, tú | Una tanda siempre es riesgo alto: nunca entra sola (regla de la fábrica) |
| Traer el código de v0 | Sí, tú con una sesión local | La nube no llega a v0 |
| Credenciales (correo, Mercado Pago, n8n) | Sí, tú, después de cada tanda | Son secretos: solo en Doppler |

La pausa tras «solo specs» solo se salta en una tanda «con llave» (DF-107), que existe para que la fábrica se
construya a sí misma y deja cerrado el código de la app. Si quieres que una tanda de la app tampoco pause cuando no
hay preguntas, es un cambio de la fábrica: se le pide a `smorales-ia/fabrica` con una captura de sesión, no se edita
aquí.

## 5. Veredicto

Después del paso 0, **sí**: la fábrica puede construir las tres tandas en la nube, sola, con tus dos toques por tanda.
El orden y los textos listos para pegar están en [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md).
