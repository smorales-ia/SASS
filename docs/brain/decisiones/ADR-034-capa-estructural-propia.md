# ADR-034 · Capa estructural propia: multiempresa, cuentas, cobro y pantallas comunes en `@capabase/estructura`

- **Fecha:** 05-dic-2026 · **Decidió:** el responsable (no comprar un kit; Mercado Pago como primer proveedor de pago) y
  el equipo técnico (diseño) · **Estado:** vigente

**Decisión.** Lo que todo SaaS de la fábrica necesita para venderse a empresas se construye una sola vez y en casa, sin
comprar un kit como supastarter: aislamiento entre empresas garantizado por la capa de datos (`store.paraEmpresa`, filtro
declarativo traducido a SQL, matriz de aislamiento en las pruebas), sesiones en servidor revocables, verificación de
correo, recuperación de contraseña e invitaciones con tokens de un solo uso, planes y límites como datos, estados de
cuenta con solo lectura en vez de borrado, consola del operador en `/plataforma` dentro de cada SaaS con TOTP
obligatorio y soporte de solo lectura auditado, avisos con textos fijos (app y correo por Brevo o webhook de n8n),
tareas programadas por un endpoint idempotente, y bienvenida calculada de los datos. El cobro pasa por una interfaz
`ProveedorCobro` con una batería de pruebas de contrato: **Mercado Pago** (suscripción sin plan asociado con pago
pendiente; el cliente paga en su página) y cobro **manual** se construyen primero; **Flow** y **Lemon Squeezy** quedan
como requisitos escritos (RF-43, RF-44) que se construyen con una tarea suelta cuando exista la cuenta. La lógica vive en
módulos nuevos de `capabase_core` (`datos`, `cuentas`, `plataforma`, `cobro`, `avisos`, `tareas`, `bienvenida`) y las
pantallas comunes en el paquete `@capabase/estructura` (`capa_estructura_sass/`), dibujadas en v0 y montadas por cada
nicho. Requisitos: Spec §1.1–§1.10. Diseño, plan por tandas, prompts de v0 y referencias de las APIs de pago:
`capa_estructura_sass/`.

**Por qué.** El núcleo ya resolvía empresas, roles, equipo, sesiones firmadas, privacidad, Postgres y S3: un kit obligaba
a reconectar el motor completo para ganar menos de una décima parte, y su cobro (Stripe y comerciantes registrados en
dólares) no sirve para cobrar en pesos a empresas chilenas que necesitan factura. Comprarlo después cuesta lo mismo: la
decisión es reversible y queda un punto de control en el plan (si la tanda A no pasa su auditoría tras las
reparaciones, se compra como referencia, sin migrar).

**Consecuencias.** Los tokens de sesión sin `sid` dejan de valer al entrar la tanda A (todos vuelven a entrar una vez).
Los módulos `datos`, `cuentas`, `plataforma`, `cobro` y `tareas` son riesgo alto en `factory.config.json`. Cada SaaS
sigue con su propia base: un correo pertenece a una sola empresa por SaaS y la consola es por SaaS; un panel central,
una persona en varias empresas, el segundo factor para usuarios, el inicio de sesión con Microsoft o Google y la factura
electrónica automática quedan fuera de la v1 (diseño §17). Antes del primer cliente con datos reales, revisión externa
de seguridad.

**Actualización (22-dic-2026, tarea #63 · RF-28).** Las tareas programadas siguen con su endpoint idempotente
(`POST plataforma/tareas`) y además cada proceso las revisa solo cada hora, con el mismo candado `tareas_corridas` (dos
réplicas no repiten) y sin depender de un servicio externo como n8n (`capabase_core/src/engine/capabase.ts:251`). Las
diarias corren al arrancar y se saltan hasta que cambie el día de Santiago; `GET health` no espera esas tareas.
