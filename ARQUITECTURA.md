# Fábrica de SaaS documentales — Arquitectura

> Decisiones del equipo (arquitectura, producto, legal-tech, seguridad y operación) para construir
> SaaS que **leen datos de documentos y generan otro documento**, vendibles a empresas de un nicho
> específico o de cualquier rubro.

## 1. La idea en una línea

**Un SaaS = núcleo común (`capabase_core`) + un "pack" de nicho + una interfaz propia (`capausuario_nicho_*`).**

El núcleo se construye una sola vez y hace todo el trabajo pesado. Cada nicho solo aporta lo que lo
hace distinto: qué documentos entran, qué datos se leen, qué documentos salen y cómo se ve.

```
                ┌──────────────────────── capabase_core (una vez) ────────────────────────┐
 documentos ──► │ lectores PDF/Word/Excel/imagen → extracción (IA o lector local) →        │
 (subidos o     │ validaciones → REVISIÓN HUMANA → plantilla fija o redacción dinámica →   │ ──► Word / PDF /
  de la carpeta)│ entrega en carpeta · cotejo · mantenedores · cuentas, equipos y roles    │     Markdown + carpeta
                └───────────────▲──────────────────────────────────────▲──────────────────┘
                                │ Pack (datos del dominio)             │ API REST + SDK tipado
                ┌───────────────┴──────────────┐         ┌─────────────┴──────────────┐
                │ capausuario_nicho_generico   │   ...   │ capausuario_nicho_juridico │
                │ Generador de documentos      │         │ Escritura en un clic       │
                └──────────────────────────────┘         └────────────────────────────┘
```

## 2. Estructura del repositorio

| Carpeta | Qué es |
|---|---|
| `capabase_core/` | Paquete `@capabase/core`: motor, API HTTP, SDK de navegador, utilidades chilenas. Sin interfaz. |
| `capausuario_nicho_generico/` | SaaS para cualquier empresa: resúmenes, comparativos, actas, informes, checklists (puerto 3001). |
| `capausuario_nicho_juridico/` | SaaS para abogados escrituradores: escritura de compraventa + mutuo hipotecario, informe final y visto bueno (puerto 3002). |
| `idea_base/` | Material de referencia del primer cliente. **Contiene datos personales reales: está excluido de git.** |
| `scripts/nuevo-nicho.mjs` | Crea un SaaS nuevo copiando la capa genérica y dejando un pack listo para completar. |

Monorepo **pnpm** (`pnpm-workspace.yaml`). Las apps consumen el núcleo como código fuente TypeScript (`transpilePackages`).

## 3. Decisiones clave y por qué

| # | Decisión | Razón |
|---|---|---|
| D1 | **Pack declarativo** por nicho (campos, tipos de documento, mantenedores, plantillas, validaciones, cotejos) | El segundo SaaS cuesta una fracción: se escribe configuración, no motor. |
| D2 | **Dos modos de plantilla**: *fija* (Word con etiquetas, texto idéntico siempre) y *dinámica* (la IA redacta un borrador) | En documentos legales la IA solo **lee**; nunca redacta (criterio 8.2-a de la spec). En nichos genéricos la redacción asistida es el valor. |
| D3 | **Revisión humana configurable** (`required` / `optional` / `none`) con campos de *criterio profesional* que siempre exigen confirmación | "Nada sale sin la aprobación del profesional". El motor bloquea la aprobación si falta confirmar algo o hay errores. |
| D4 | **Anti-invención**: lo que no está en los documentos queda vacío y marcado; en el Word sale `______` | Un dato inventado en una escritura tiene costo legal. La cita de la IA se verifica contra el texto fuente. |
| D5 | **Gateway de IA compatible con OpenAI** (OpenRouter por defecto), modelo por variable de entorno y por nivel (Rápido / Equilibrado / Máxima precisión) | Sin amarre a un proveedor. Cambiar de modelo = cambiar una variable. |
| D6 | **Lector local sin IA** (rótulo → valor en texto y planillas) cuando no hay clave | El sistema funciona desde el día uno, sin cuentas externas, y sirve de respaldo si la IA falla. |
| D7 | **Precisión decimal exacta** (montos como texto canónico, sumas con BigInt), números en palabras con convención notarial | "821,25 vs 821,52 basta para reparar una escritura". |
| D8 | **Mantenedores versionados con instantánea por operación** | Cambiar el representante de una institución no altera escrituras ya hechas (criterio 8.2-g). |
| D9 | **Carpeta de entrega con estructura del nicho** (jurídico: mutuaria → proyecto → operaciones individuales → comprador) y lectura de insumos desde esa carpeta | El profesional no cambia su forma de ordenar. Almacenamiento local o compatible con S3 (`S3Storage`, ADR-030); OneDrive/Drive se enchufan implementando `FileStorage`. |
| D10 | **Plantilla Word propia por organización** (subir su matriz, validada antes de aceptarla) | Cada estudio tiene sus matrices: el SaaS se vende a muchos sin programar. |
| D11 | **Persistencia detrás de interfaces** (`Store`, `FileStorage`, `LlmGateway`) | Hoy JSON en disco (cero infraestructura); mañana Postgres/Supabase sin tocar el motor. |
| D12 | **Multiempresa con roles** (admin / editor / lector), sesiones firmadas HMAC, contraseñas scrypt, límite de intentos, protección CSRF por origen | Venta B2B segura desde el MVP. |
| D13 | **Una sola ruta API por app** (`app/api/[...path]/route.ts`) y SDK tipado | Cada capa visual solo se preocupa de verse bien. |

## 4. Flujo del motor

```
borrador → documentos_cargados → extrayendo → pendiente_revision → generando → generada
                                      │               │ (review none/optional: salta)   │
                                      └→ error_extraccion            error_generacion ←─┘
```

1. **Crear trabajo** (plantilla + ítems de mantenedor elegidos). Se crea la carpeta de entrega.
2. **Insumos**: subidos (quedan también en la carpeta) o tomados de la carpeta.
3. **Leer**: texto por página/hoja; clasificación por tipo de documento; extracción con IA (con cita y confianza) o lector local; precarga desde mantenedores; validaciones.
4. **Revisar**: cada corrección queda versionada (quién, cuándo, de qué a qué).
5. **Aprobar y generar**: plantilla fija (docxtemplater) o dinámica (IA o borrador extractivo local), acompañantes (p. ej. informe final), entrega en carpeta con versión.
6. **Descargar** en Word, PDF o Markdown. **Cotejar** un documento externo contra los datos aprobados y proponer la respuesta.

## 5. Seguridad y datos personales (Ley 21.719)

- Los documentos se procesan en el servidor del cliente; con IA activada, el texto viaja solo al proveedor configurado.
- Retención configurable por organización (30 / 90 días / indefinido) con purga automática.
- Bitácora por trabajo (`audit`): creación, archivos, revisiones, aprobación, generación, cotejos.
- `idea_base/` y `.data/` están fuera de git. Las muestras del repositorio son **ficticias**.

## 6. Pendiente que requiere decisiones o credenciales del dueño

| Tema | Qué se necesita | Dónde se enchufa |
|---|---|---|
| IA en producción | `LLM_API_KEY` y `LLM_MODEL` (OpenRouter u otro compatible) | variables del servicio: Doppler o panel de Railway (`docs/brain/despliegue.md`) |
| Base de datos administrada | `DATABASE_URL` de Postgres/Supabase (adaptador listo: `PostgresStore`, ADR-029) | variables del servicio: Doppler o panel de Railway (`docs/brain/despliegue.md`) |
| Archivos en la nube | `STORAGE_S3_BUCKET` y credenciales S3 (Supabase Storage, R2, AWS S3, MinIO; adaptador listo: `S3Storage`, ADR-030) | variables del servicio: Doppler o panel de Railway (`docs/brain/despliegue.md`) |
| OneDrive / Google Drive del cliente | App registrada en Microsoft Graph / Google | nuevo adaptador `FileStorage` |
| Correo (visto bueno automático, avisos) | Cuenta de Google Workspace / SMTP | borde con n8n o adaptador de correo |
| Despliegue | Cuenta en Railway u otro hosting Node | `pnpm build` + `pnpm start` por app |
| Matrices reales | Cada estudio sube su Word en **Plantillas** (o se convierten en la Fase 0) | `plantillas/` o pantalla Plantillas |
