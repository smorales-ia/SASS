# ADR-901 · Un SaaS = núcleo + pack + capa visual

- **Fecha:** 25-nov-2026 · **Decidió:** el responsable (encargo inicial del proyecto) · **Estado:** vigente
- **Detalle:** [ARQUITECTURA.md](../../../ARQUITECTURA.md) §1–§3

**Contexto.** Se venderán SaaS a empresas de un nicho específico (jurídico) y de cualquier rubro (genérico), todos
con la misma idea base: leer datos de documentos y generar otro documento.

**Decisión.**
- El trabajo pesado vive una sola vez en `capabase_core` (paquete `@capabase/core`): lectores, extracción, validación,
  revisión, generación, entrega, cotejo, mantenedores, cuentas, roles y API.
- Cada nicho es una carpeta `capausuario_nicho_<nombre>` con su `lib/pack.ts` (dominio declarativo) y su interfaz.
- Un nicho nuevo se crea con `node scripts/nuevo-nicho.mjs`.

**Consecuencias.** Un cambio en el núcleo afecta a todos los nichos: sus pruebas y las del jurídico deben pasar.
Un nicho nunca copia código del núcleo; si le falta algo, se agrega al núcleo.
