# Trabajo con el responsable y gajes del entorno

Lo que una sesión necesita saber para trabajar con smorales-ia sin perder tiempo. Viene de las memorias del PC
(pasadas al brain el 8-dic-2026).

## Cómo hablarle y qué pedirle

- **Idioma:** en español chileno, cercano pero sobrio y entendible, sin caricaturizarlo. Vale para el chat, los
  cierres, las preguntas, los pasos y los PR o commits que él lea. Los nombres de botones, los términos técnicos y los
  comandos se dejan tal como aparecen. En la interfaz de las apps sigue la regla de CLAUDE.md: español sobrio y sin
  signos de exclamación.
- **Autonomía:** lo técnico se decide con criterio propio, sin preguntar. Al responsable se le pide solo lo
  imprescindible: credenciales, decisiones de negocio, aceptar términos o pagos, y mergear.
- **«Yo solo pego, señala y marca dónde»:** lo que solo puede hacer él se le pide un paso a la vez, con la página
  exacta abierta en el navegador del panel y el botón o campo marcado. Formato: «Paso N · Dónde: … · Botón: … ·
  Pega: …». Nada de listas largas para que las siga solo.

## Mergear

El guardia de comandos (`.claude/hooks/guardia-comandos.mjs`) bloquea `gh pr merge`, y el repo no tiene activado
«Allow auto-merge», así que tampoco sirve «Merge when ready» (comprobado el 5-dic-2026 con el PR 21). El control es
deliberado: no se busca otra vía aunque él diga «mergéalo». Hay que esperar el `gate` en verde y pasarle el enlace del
PR con el botón marcado. Si algún día quiere que una sesión mergee, la vía es que active «Allow auto-merge» en la
configuración del repo.

## GitHub Actions

- **`startup_failure` con `path: BuildFailed`**, y `gh run view` diciendo «likely failed because of a workflow file
  issue»: puede no ser el workflow. La anotación de la página web de la corrida (el CLI no la muestra) dijo el
  29-nov-2026 que el medio de pago de la cuenta había fallado («Invalid payment method - authorization hold failed»
  en Billing → Payment information). Arreglarlo lo hace solo el responsable.
- **Workflow inválido de verdad:** la página de la corrida muestra «Invalid workflow file» con la línea exacta. Una
  corrida así falla al tiro y sin jobs, y basta para que Railway salte el despliegue (ver
  [puesta-en-marcha.md](puesta-en-marcha.md), prueba de cobro en `dev`, punto 6).

## Gajes de este PC (Windows)

- **Guardia con timeout de git:** el guardia corre `git cat-file` con 3 s de espera. Con la máquina cargada falla con
  «no encuentro factory.config.json en refs/remotes/origin/…». Basta reintentar el mismo comando, sin `git fetch`.
- **Rutas de scripts:** el guardia no deja correr un script con una ruta en una variable (`$S/x.mjs`). Hay que
  escribir la ruta literal del scratchpad.
- **`pnpm spec:check`** falla en Windows con `core.autocrlf=true` (calcula la huella de la Spec con CRLF); en CI pasa.
- **Pruebas del núcleo lentas:** con la máquina cargada, vitest corta pruebas a los 5 s. Para confirmar:
  `pnpm --filter @capabase/core exec vitest run --testTimeout=60000` (pasar el flag por `pnpm -r` no funciona).
- **Preview local:** el dev server tarda entre 30 y 70 s por página; conviene el build de producción
  (`next start -p 3001`). Con el panel del navegador oculto las capturas fallan; sirve Chrome sin interfaz por CDP.

## Traer código de v0

- «Download ZIP» de v0.app no hace nada en el navegador de la app Claude. Lo que funciona: pestaña Code → «Search
  files» → abrir el archivo → «Copy file contents» → `Get-Clipboard -Raw` en PowerShell, un archivo por ciclo. Llamar
  a la API interna de v0 no está permitido.
- Para un proyecto entero: pedirle al chat de v0 que concatene los archivos en un exportar-codigo.txt con separadores
  `===== ARCHIVO <ruta> =====`, copiar ese archivo una vez y desarmarlo con un script local que rechace `..` y rutas
  absolutas. Revisar la lista de archivos después de cada copia: un clic fallido deja el portapapeles anterior.

## n8n de la fábrica

«El n8n de la fábrica» es el n8n propio de iapro: un servicio «n8n» por ambiente en el proyecto Railway
«embudo-iapro», con infraestructura y workflows en el repo `smorales-ia/sitio_embudo_venta` (infra/n8n/README.md,
n8n/workflows/pruebas/*.json, que se importan a mano con Import from File). Lee secretos por `$env` y envía correo
por Brevo. Las instancias `n8n-pruebas` y `n8n-prd` de if-ejecutiva son de un cliente y no se mezclan (decisión del
26-nov-2026). El workflow `supabase-despierto` llama cada día a las apps en Supabase gratis; un SaaS que pase a
Supabase se suma con otro nodo igual.
