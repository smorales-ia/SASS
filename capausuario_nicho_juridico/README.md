# Escritura en un clic

SaaS multiempresa para abogados escrituradores chilenos: escrituras de compraventa con mutuo hipotecario endosable y subsidio habitacional.

El abogado crea la operación (mutuaria y proyecto), entrega los insumos desde la carpeta del comprador o subiéndolos, el sistema lee los datos, el abogado los revisa campo a campo con el documento al lado y aprueba. La escritura sale en Word con **plantilla fija** (la IA solo lee datos, nunca redacta) junto con el borrador del informe final, y queda en la carpeta del comprador. Después se coteja el borrador de la notaría para el visto bueno. **Nada se genera ni se envía sin la aprobación del abogado.**

Cuando vuelven los papeles del Conservador, el abogado crea para la misma operación (mismo nombre, mutuaria y proyecto) un trabajo con la plantilla **Informe final de la operación** y le entrega la ODE u hoja resumen junto con el certificado de inscripciones. Se leen fojas, número y año de la inscripción de dominio, la hipoteca y las prohibiciones del acreedor y del SERVIU; siempre se confirman a mano y, si falta una o el año no tiene 4 dígitos, no se aprueba. El certificado también se puede cotejar contra los datos de la escritura («Cotejo del certificado del Conservador»).

## Cómo correr

Desde la raíz del monorepo (`SASS/`):

```bash
pnpm install
pnpm --filter capausuario_nicho_juridico dev      # http://localhost:3002
```

Otros comandos de la app:

```bash
pnpm --filter capausuario_nicho_juridico typecheck
pnpm --filter capausuario_nicho_juridico test     # flujo completo del motor con las muestras
pnpm --filter capausuario_nicho_juridico build
```

## Usuario de prueba

Al primer arranque se crea un estudio de demostración con una mutuaria y un proyecto de ejemplo:

- Correo: `demo@escritura.local`
- Contraseña: `demo12345`

Los datos de ejecución (base de datos, archivos y la carpeta de cada estudio) quedan en `.data/`. Borra esa carpeta para empezar de cero.

## Muestras

`muestras/Operación de ejemplo/` trae documentos 100 % ficticios para probar el flujo: ODE (Excel), hoja resumen, resolución del subsidio y un anexo, más un borrador de notaría con una diferencia en el monto del mutuo para probar el visto bueno y un certificado de inscripciones del Conservador para el informe final. Se regeneran con `pnpm --filter capausuario_nicho_juridico muestras`.

## Plantillas

`plantillas/escritura-compraventa-mutuo.docx` es la plantilla base de la escritura (etiquetas `{campo}` de docxtemplater; se reconstruye con `pnpm --filter capausuario_nicho_juridico plantilla`). Cada estudio puede subir su propia matriz en **Plantillas**; el servidor valida las etiquetas antes de aceptarla. La referencia de etiquetas está en esa misma pantalla. Un dato ausente sale como `______`.

El dominio (campos, mantenedores, validaciones, plantillas y cotejo) vive en `lib/pack.ts`.

## Variables de entorno

Ver `.env.example`. Todas son opcionales en desarrollo.

| Variable | Para qué sirve |
| --- | --- |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` (+ `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`) | Lectura con IA mediante un gateway compatible con OpenAI. Sin ellas se usa el lector local. |
| `DATABASE_URL`, `DATABASE_SSL` | Base de datos Postgres/Supabase (opcional). Sin ella se usa JSON en disco. La tabla se crea sola; `DATABASE_SSL` por defecto `true` salvo en localhost. |
| `CAPABASE_DATA_DIR` | Carpeta de datos (por defecto `./.data`). |
| `SESSION_SECRET` | Secreto para firmar sesiones; si falta se genera y guarda en la carpeta de datos. |
| `CAPABASE_ALLOW_SIGNUP` | `false` cierra el registro público (solo por invitación). |
| `DEMO_EMAIL`, `DEMO_PASSWORD`, `DEMO_DISABLED` | Usuario de demostración (solo desarrollo). |
