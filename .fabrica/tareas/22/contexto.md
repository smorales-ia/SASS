# Contexto · tarea 22 (punteros, no copia)

## Filas del INDICE (docs/brain/INDICE.md)
- Especificación (capítulos por interfaz) → `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md` · mapa `docs/brain/spec-mapa.md`
- Núcleo: API, pack, variables → `capabase_core/README.md`
- Contrato para construir o reemplazar una interfaz → `capabase_core/docs/CONTRATO-UI.md`
- Capa estructural de todo SaaS (ADR-034) → `capa_estructura_sass/` (README, 01-diseno-construccion.md, 02-plan-construccion-tandas.md, referencias/mercadopago-suscripciones.md)
- Privacidad → `capabase_core/docs/PRIVACIDAD.md` (no aplica a esta tanda salvo retención de cobros)

## ADR y RO que aplican
- ADR-034 · Capa estructural propia: multiempresa, cuentas, cobro y pantallas comunes → `docs/brain/decisiones/ADR-034-capa-estructural-propia.md`
- ADR-002 · Un SaaS = núcleo + pack + capa visual → `docs/brain/decisiones/ADR-002-nucleo-y-packs.md`
- ADR-009 · Plantilla fija y dinámica → `docs/brain/decisiones/ADR-009-plantilla-fija-y-dinamica.md`
- ADR-010 · Revisión humana y nada inventado → `docs/brain/decisiones/ADR-010-revision-humana-sin-invencion.md`
- ADR-029 · Persistencia en Postgres → `docs/brain/decisiones/ADR-029-postgres-store.md`
- ADR-030 · Archivos en bucket S3 → `docs/brain/decisiones/ADR-030-almacenamiento-s3.md`
- RO-26, RO-36 (gate local), RO-86 (idea_base fuera) → `docs/brain/reglas/comandos.md`

## Tramos de la Spec (líneas de `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md`)
- §1.6 Cobro · líneas 79–90 (RF-18…RF-24)
- §1.7 Avisos automatizados · líneas 91–122 (RF-28)
- §1.8 Bienvenida automatizada · líneas 123–130 (RF-31…RF-33)
- §1.10 Proveedores de pago preparados · líneas 145–155 (RF-43, RF-44: fuera de esta tanda; solo referencia)

## CLAUDE.md de carpeta
- Ninguno en `capabase_core/src/` o `capabase_core/` que cite esta tanda; se cargará el `CLAUDE.md` raíz.

## Código existente probable (ver 00-recepcion.md §Archivos probables)
- `capabase_core/src/api/handler.ts`, `api/rutas.ts`, `util/chile.ts`, `plataforma/{cobros,suscripciones,planes,cuenta}.ts`, `datos/cobros-plataforma.ts`, `avisos/{catalogo,correo}.ts`
