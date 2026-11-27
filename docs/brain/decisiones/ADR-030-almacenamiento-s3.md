# ADR-030 · Archivos en un bucket compatible con S3, sin SDK y elegido por `STORAGE_S3_BUCKET`

- **Fecha:** 26-nov-2026 · **Decidió:** el equipo técnico (criterio delegado por el responsable) · **Estado:** vigente

**Decisión.** El núcleo trae `S3Storage`, un adaptador de `FileStorage` (ADR-017) para cualquier servicio compatible con
S3 (Supabase Storage, Cloudflare R2, AWS S3, MinIO) **sin dependencias nuevas**: `fetch` de Node y una firma AWS
Signature V4 propia con `node:crypto`, probada contra un servidor S3 falso que verifica cada firma. Usa PutObject,
GetObject, HeadObject, ListObjectsV2 (con `delimiter="/"` y paginación) y DeleteObject. Como S3 no tiene carpetas,
`ensureDir` deja un marcador `<carpeta>/.keep` cuando no hay nada bajo el prefijo y `list` oculta los nombres que empiezan
con «.»; `remove` lista todo lo que cuelga del prefijo y lo borra objeto por objeto. Las claves se codifican en RFC 3986
por segmento (tildes, ñ, espacios) y `joinRel` sigue rechazando `..`. Errores de red o 5xx: un reintento corto y después
`S3StorageError` con la operación, el estado y el código de S3, sin credenciales. `defineCapabase` lo usa cuando
`STORAGE_S3_BUCKET` está definida y no se pasa un `storage` explícito (`STORAGE_S3_ENDPOINT`, `STORAGE_S3_REGION` con
`us-east-1` por defecto, credenciales, `STORAGE_S3_PREFIX` y `STORAGE_S3_FORCE_PATH_STYLE`, por ruta por defecto como
exigen Supabase y MinIO); sin el bucket todo sigue en disco con `LocalStorage`. Con el bucket y sin credenciales la app
falla al arrancar.

**Consecuencias.** Con Postgres (ADR-029) y S3 la app ya no guarda datos en disco: en un hosting efímero basta fijar
`SESSION_SECRET`, sin volumen. Un SDK oficial no hacía falta para seis operaciones y habría sumado peso al servidor de
cada app; a cambio, la firma es código propio y sus pruebas son las que la sostienen. Borrar una carpeta grande hace una
petición por objeto (de a 8 en paralelo); si algún día pesa, se cambia por DeleteObjects por lotes en `S3Storage.remove`.
Los archivos se suben enteros en una sola petición (sin multipart): sirve para documentos de oficina, no para archivos de
varios GB. Las claves S3 de Supabase saltan las políticas RLS del bucket: se tratan como la clave de servicio y el bucket
se crea privado.
