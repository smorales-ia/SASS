# ADR-050 · Cierre del producto jurídico: cinco tandas, correo por reenvío y carpeta por conector

- **Fecha:** 21-dic-2026 · **Decidió:** el responsable pidió completar el proyecto con la fábrica y dejar al final solo lo suyo; el equipo técnico definió el resto con criterio delegado · **Estado:** vigente

**Decisión.** Lo que falta se construye en cinco tandas en serie y una etapa final del responsable
([plan](../../../capa_estructura_sass/06-plan-cierre-tandas.md); requisitos: Spec §1.11–§1.15). Cambian la arquitectura:

- **Correo de visto bueno por reenvío.** Cada empresa recibe una dirección propia y reenvía ahí esos correos. La app no
  se conecta a su casilla: leer un buzón completo es un tratamiento de datos más amplio que lo necesario y exige permisos
  de terceros. Costo: el cliente configura un reenvío, y la respuesta sale con el remitente de la app y respuesta dirigida
  a él, no desde su propia cuenta.
- **Carpeta de entrega separada del almacenamiento.** Los archivos internos siguen en el bucket (ADR-030); la carpeta del
  cliente es un conector por empresa (`interna`, `onedrive`, `google_drive`). Se construyen los dos externos porque el
  cliente aún no confirma cuál usa.
- **Cola en la base, sin servicio nuevo.** El trabajo nocturno necesita sobrevivir a un reinicio; se resuelve con el
  Postgres que ya existe. Las tareas las revisa el propio servidor, sin depender de un programador externo.
- **Una matriz por mutuaria.** Reemplaza la plantilla única por empresa: sin matriz que corresponda no se genera
  (RN-10). La plantilla del repo queda como ejemplo.
- **La unidad del plan es la operación**, no el trabajo: escritura, cotejos e informe final cuentan una vez.
- **Lo externo se construye apagado.** Google, Sentry, correo de entrada, carpetas, Flow y Lemon Squeezy se prueban con
  respuestas simuladas y se confirman con la cuenta real al final, como se hizo con Mercado Pago.

**Queda fuera** (con su razón, en el plan §6): boleta electrónica automática, estudio de títulos, firma avanzada, API
pública, complemento para Word, chat sobre el expediente y las demás brechas que la investigación marca «después».
