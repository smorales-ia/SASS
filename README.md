# Fábrica de SaaS documentales

SaaS que **leen datos de documentos y generan otro documento**, para un nicho específico o para cualquier empresa.
Un núcleo común (`capabase_core`) + una capa de usuario por nicho. Arquitectura y decisiones: [ARQUITECTURA.md](ARQUITECTURA.md).

| SaaS | Carpeta | Puerto | Usuario de prueba |
|---|---|---|---|
| Generador de documentos (genérico) | `capausuario_nicho_generico` | 3001 | `demo@generador.local` / `demo12345` |
| Escritura en un clic (jurídico) | `capausuario_nicho_juridico` | 3002 | `demo@escritura.local` / `demo12345` |

## Requisitos
Node 20 o superior y pnpm 9 (`npm i -g pnpm`).

## Puesta en marcha
```powershell
pnpm install
```
```powershell
pnpm dev:generico
```
```powershell
pnpm dev:juridico
```
Abre http://localhost:3001 o http://localhost:3002 y entra con el usuario de prueba.

Sin configurar nada funciona con el **lector local** (sin IA). Para activar la lectura y redacción con IA,
define `LLM_API_KEY` y `LLM_MODEL` (OpenRouter u otro endpoint compatible con OpenAI). Los secretos viven en
Doppler (proyecto `sass-juridico`), nunca en un archivo `.env*` del repo; la lista de variables y qué hace cada una
está en `docs/brain/despliegue.md`.

## Pruebas
```powershell
pnpm test
```
- Núcleo: utilidades chilenas, extracción, revisión obligatoria, plantilla fija determinista, entrega en carpeta, cotejo, roles.
- Jurídico: flujo completo con documentos de muestra ficticios (leer → revisar → aprobar → escritura + informe → visto bueno).

## Crear un SaaS de un nicho nuevo
```powershell
node scripts/nuevo-nicho.mjs contable "Estados financieros en un clic" 3003
```
Luego completa `capausuario_nicho_contable/lib/pack.ts` (campos, plantillas, reglas) y ajusta la interfaz.
