# ADR-017 · Adaptadores de persistencia, archivos e IA

- **Fecha:** 25-nov-2026 · **Decidió:** el responsable · **Estado:** vigente

**Decisión.** El motor depende de tres interfaces: `Store` (hoy JSON en disco, `.data/db`), `FileStorage` (hoy carpeta
local, `.data/archivos`) y `LlmGateway`. Postgres/Supabase, OneDrive/Drive/S3 o un proveedor de IA distinto se agregan
como adaptadores nuevos sin tocar el motor.

**Consecuencias.** `.data/` nunca va al repositorio. Los adaptadores de producción esperan credenciales del responsable
(lista en [ARQUITECTURA.md](../../../ARQUITECTURA.md) §6).
