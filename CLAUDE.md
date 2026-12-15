# CLAUDE.md — Fabrica SaaS documental

SaaS que **leen datos de documentos y generan otro documento**, vendibles a empresas de un nicho o de cualquier rubro.
Un núcleo común (`capabase_core`) + una capa de usuario por nicho (`capausuario_nicho_*`). Responsable: smorales-ia.

> **Brain del proyecto:** índice en **`docs/brain/INDICE.md`**; decisiones ADR en `docs/brain/decisiones/`; reglas RO en
> `docs/brain/reglas/`. **Brain de la fábrica:** `.fabrica/brain/` (FA y DF): llega solo con cada actualización, no se edita.

## Cómo trabajar aquí
1. **Al empezar:** `docs/brain/INDICE.md` → el tema que vas a tocar. Antes de proponer un comando, lee
   `docs/brain/reglas/comandos.md`.
2. **Autonomía:** el responsable no está frente a ninguna pantalla (ni PC ni celular). Se le consulta solo lo
   estrictamente necesario (un secreto que falta, dinero, lo destructivo fuera del repo, el merge a `main`, un cambio
   de alcance del producto) y nunca a mitad de camino: lo bloqueado queda `bloqueada` con su PR borrador, lo demás se
   termina y las preguntas van juntas en el informe final. Lo técnico se decide con criterio y se documenta como ADR
   si cambia la arquitectura; un requisito ambiguo se construye con el supuesto escrito en la spec y él corrige en la
   revisión. Vale también en una sesión manual del PC (regla de la fábrica «interacción nula», desde la versión 1.1.11).
3. **Tandas largas con la fábrica:** el trabajo grande entra como issue con la etiqueta `fabrica` (skill `fabrica`);
   piezas independientes por carpeta corren en paralelo.

## Arquitectura en una línea (ADR-002)
`capabase_core` hace todo el trabajo (leer → extraer → validar → revisión humana → plantilla fija o dinámica → entregar
→ cotejar); cada nicho aporta `lib/pack.ts` y su interfaz. Detalle: `ARQUITECTURA.md`.

## Reglas de oro
- Plantilla fija: la IA solo lee; nunca redacta (ADR-009). Nada se aprueba ni envía sin una persona (ADR-010).
- Lo que no está en los documentos queda vacío (`______`): nunca se inventa.
- `idea_base/` tiene datos personales reales y está fuera de git; las pruebas usan `capausuario_nicho_juridico/muestras/`.
- Montos con precisión decimal exacta (`sumDecimals`, `equalDecimals`), nunca aritmética de punto flotante.
- Interfaz en español sobrio, sin signos de exclamación y sin nombres de modelos ni proveedores de IA.

## Comandos (pnpm, desde la raíz)
`pnpm install` · `pnpm dev:generico` (3001) · `pnpm dev:juridico` (3002) · `pnpm test` · `pnpm typecheck` ·
`pnpm build` · `pnpm brain:check` · `pnpm test:hooks` · nicho nuevo: `node scripts/nuevo-nicho.mjs <nombre> "<producto>" <puerto>`.

## La fábrica en este proyecto (ADR-025)
- Copia de lo esencial según su manifiesto (`.fabrica/manifiesto.json`, versión en `.fabrica/VERSION`). No edites a mano
  esos archivos: se reemplazan al actualizar; un ajuste propio va en `factory.config.json`, en las 4 skills de proyecto
  (`reglas-proyecto`, `stack-app`, `plataforma-datos`, `plataforma-automatizacion`) o como `deriva` del manifiesto.
- Se actualiza sola: `fabrica-actualizar.yml` abre un PR a `dev` cuando `smorales-ia/fabrica` publica una versión mayor.
- Al cerrar una sesión con inconvenientes, deja una captura en `.fabrica/sesiones/<AAAA-MM-DD>-<slug>.json`
  (formato en `.fabrica/plantillas/sesion.json`); el bibliotecario de la fábrica la destila.

## Bitácora
`docs/aprendizajes.md`: historia de los inconvenientes de cada tarea y sesión (formato en su cabecera). Solo la escribe
el bibliotecario, solo agregando al final; nunca es fuente de un dato actual. Sobre ~1500 líneas, la parte vieja se
archiva en `docs/_archivo/aprendizajes-<AAAA>.md` en un PR aparte.

<!-- fabrica · metodologia · inicio (la pone instalar.mjs; se cambia en .fabrica/metodologia.md por PR a la fábrica, no aquí) -->
## Metodología de trabajo del responsable (fábrica · DF-111 · DF-112)
@.fabrica/metodologia.md
<!-- fabrica · metodologia · fin -->
