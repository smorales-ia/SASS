# Spec · tarea 27 · RF-34 · Paquete de pantallas comunes `@capabase/estructura` (base del bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 (tanda, bloque 1 «paquete y montaje», RF-34)
- **Reescrita con las Respuestas del issue** (06-12): RF-34 · P1, INT-1 · P2 (que reemplaza a la S3 anterior), INT-1 · P3 y
  RF-37 · P6. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
Crear en `capa_estructura_sass/` el paquete del workspace `@capabase/estructura`: su stack, sus primitivas propias en `src/ui/`
(solo con las variables CSS de tema permitidas, para que cada nicho conserve su paleta) y su entorno de pruebas con DOM. Es la
base sobre la que el montaje (RF-35) y las pantallas (RF-36 a RF-42) construyen sin copiar lo simulado de v0.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-34** (paquete, stack, primitivas en `src/ui/` con variables CSS de tema, fuente visual
  `capa_estructura_sass/v0/` adaptada y sin lo simulado, móvil a 375 px, textos RN-06). Sin ⚠ en el mapa.
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores de IA).
- **ADR-034** (pantallas comunes en `@capabase/estructura`, dibujadas en v0 y montadas por cada nicho).
- **ADR-045** (stack `radix-ui` estilo nova, sin `@base-ui/react` ni Next 16, sin `next-themes`; ningún término de rubro, con
  el `grep` en cero como evidencia).
- Issue #27, «Notas»: stack igual al de los nichos (Next 15.5, React 19.1, Tailwind 4, radix-ui estilo radix-nova), primitivas
  propias con las variables de tema, cero términos de rubro en el paquete.
- **Respuestas** (issue.md §Respuestas):
  - **RF-34 · P1:** la lista de variables se amplía con `--primary-foreground`, `--card-foreground`, `--muted-foreground`,
    `--input` y `--ring` (el foco visible usa `--ring`); siguen fuera `--destructive-foreground`, `--warning-foreground`,
    `--success-foreground`, `--popover`, `--accent` y `--secondary`. Texto sobre `--primary`: `text-primary-foreground`; sobre
    `--destructive`: `text-background`. Cambian la Spec RF-34 y la lista de C9 (c) de la spec anterior (aquí C15 (c)).
  - **INT-1 · P2** (y **RF-37 · P6**: «sí, ver INT-1 · P2»): el bloque 1 suma a `capa_estructura_sass` en `devDependencies`,
    con versión exacta, `jsdom`, `@testing-library/react` y `@testing-library/user-event`; las pruebas de pantalla usan
    jsdom y las de render en servidor pueden seguir en node.
  - **INT-1 · P3:** una sola ubicación común: `src/comun/` (`use-accion`, botón con gerundio, lo que compartan las pantallas)
    y `src/lib/formato.ts` (formatos); los crea el primer bloque que los necesite.
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §13.1 (primitivas del estilo de los nichos; «tarjeta» entre ellas) y
  §13.3 (`v0/` no se compila ni se publica). `capa_estructura_sass/README.md` (`v0/` fuera del workspace de pnpm). Si chocan
  con la Spec, gana la Spec.
- Código medido (FA-48), 06-dic-2026: `capa_estructura_sass/` no tiene `src/` ni `package.json` (solo los `.md` y `v0/`);
  `pnpm-workspace.yaml` lista solo `capabase_core` y `capausuario_nicho_*`; los nichos fijan `next` `15.5.29`, `react` y
  `react-dom` `19.1.0` y mapean `@/*` a su propia raíz; el núcleo y el jurídico prueban con `vitest` `^5.1.2`;
  `pnpm-lock.yaml` no trae `jsdom` ni `@testing-library/*`; `.npmrc` tiene `auto-install-peers=true`. Las cinco variables
  nuevas están declaradas y mapeadas a `--color-*` en los dos `capausuario_nicho_*/app/globals.css`;
  `--destructive-foreground` no existe en ninguno y `--warning-foreground`/`--success-foreground` faltan en el jurídico.
  La fuente visual `v0/*/components/ui/` trae 22 primitivas distintas (las 21 de §3 más `input-otp`).
- RO: ninguna RO del brain aplica a este requisito.

## 3. Alcance
**SÍ**
- `capa_estructura_sass/` pasa a ser el paquete `@capabase/estructura` del workspace de pnpm (sin incluir `v0/`), con
  exportaciones `.` y `./ui`, scripts `test` y `typecheck`, y el lockfile al día.
- Dependencias del stack de RF-34 con las mismas versiones de Next y React que los nichos; `@capabase/core` del workspace
  (para los contenedores que llaman al SDK); `components.json` con el estilo `radix-nova`.
- Entorno de pruebas del paquete con `vitest` y, en `devDependencies` con versión exacta, `jsdom`, `@testing-library/react`
  y `@testing-library/user-event`: una prueba de pantalla corre en jsdom y una de render en servidor puede correr en node.
- 22 primitivas propias en `src/ui/`: las 21 que usa la fuente visual (`accordion`, `alert`, `alert-dialog`, `badge`,
  `button`, `checkbox`, `dialog`, `dropdown-menu`, `input`, `label`, `popover`, `progress`, `select`, `separator`, `sheet`,
  `skeleton`, `sonner`, `switch`, `table`, `tabs`, `textarea`, tomadas de `v0/*/components/ui/`) más `card` (diseño §13.1),
  exportadas desde `src/ui/index.ts` y desde la raíz del paquete.
- Las primitivas usan solo las 15 variables de tema permitidas: `--background`, `--foreground`, `--primary`,
  `--primary-foreground`, `--muted`, `--muted-foreground`, `--card`, `--card-foreground`, `--border`, `--input`, `--ring`,
  `--destructive`, `--warning`, `--success`, `--radius`; ningún color fijo ni otra variable de color.
- Texto sobre `--primary` con `text-primary-foreground`, texto sobre `--destructive` con `text-background`, y el foco visible
  de las primitivas que reciben foco con `--ring`.
- Las primitivas se pueden usar con clic y teclado en jsdom (botón, botón deshabilitado, foco con tabulador, interruptor).
- Las primitivas no fijan anchos mayores a 375 px fuera de un punto de quiebre (móvil a 375 px sin desborde).
- Las primitivas interactivas llevan `"use client"`; el paquete importa por rutas relativas (nunca `@/` ni desde `v0/`).
- Guardas del paquete en sus pruebas: textos según RN-06, cero términos de rubro y nada de lo simulado de v0 en `src/`.

**NO**
- Montar el paquete en los nichos: su `package.json`, `transpilePackages`, `@source`, `matcher`, `<CampanaAvisos/>`,
  `<FranjaCuenta/>`, `<ListaBienvenida/>` y `scripts/nuevo-nicho.mjs` (→ #27 RF-35 · Spec §1.9, mismo bloque 1: la Spec se los
  da a RF-35 con esas palabras). Tampoco las exportaciones `./rutas/*` y `./marco` del `package.json`, que suma RF-35.
- Pantallas, componentes por props y contenedores con el SDK (→ #27 RF-36 a RF-42 · Spec §1.9, bloques 2 a 8). Tampoco se
  traen ahora `lib/tipos-estructura.ts` ni `components/estructura/comun/*` de v0.
- Crear `src/comun/` (`use-accion`, botón con gerundio) o `src/lib/formato.ts`: este bloque no los usa; los crea ahí el
  primer bloque de pantallas que los necesite (issue.md §Respuestas INT-1 · P3).
- La primitiva `input-otp` y la dependencia `input-otp`: no están en el stack que fija RF-34 (si la consola de RF-41 la
  necesita, lo dice su spec).
- Variantes de primitivas que necesiten `--secondary`, `--accent` o `--popover` (p. ej. la `secondary` y la `ghost` de
  `v0/*/components/ui/badge.tsx` tal como vienen): se adaptan a las variables permitidas o se dejan fuera.
- Otras dependencias de pruebas (`@testing-library/jest-dom`, `happy-dom`, `@vitejs/plugin-react` u otras) más allá de las
  tres de la respuesta INT-1 · P2, `vitest`, `typescript` y los tipos de React.
- Copiar `lib/mock.ts`, `app/demo/**`, temporizadores de demostración, `@vercel/analytics` o cualquier otra pieza del andamiaje
  de v0 que no sea una primitiva.
- Tocar `capa_estructura_sass/v0/**` (fuente visual, queda fuera del workspace), los `.md` de `capa_estructura_sass/`
  (incluido su `README.md`), `capabase_core/**`, cualquier archivo de los nichos o la Spec (`docs/_md/**`).
- Una hoja de estilos de tema dentro del paquete, modo oscuro, `next-themes` o fuentes remotas: el tema lo pone cada nicho.
- Refactorizar las primitivas que ya tienen los nichos en `components/ui/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `pnpm-workspace.yaml` | modificar | agrega la entrada `capa_estructura_sass` (sin `v0/`) |
| `pnpm-lock.yaml` | modificar | lo regenera `pnpm install` al sumar el paquete y sus dependencias |
| `capa_estructura_sass/package.json` | crear | `@capabase/estructura`: exportaciones, scripts, dependencias y `devDependencies` de pruebas (C1 a C3) |
| `capa_estructura_sass/tsconfig.json` | crear | typecheck solo de `src/`, JSX para React 19 |
| `capa_estructura_sass/vitest.config.ts` | crear | si hace falta para JSX o para el entorno de las pruebas (por omisión node; jsdom por archivo) |
| `capa_estructura_sass/components.json` | crear | estilo `radix-nova`, alias hacia `src/ui` |
| `capa_estructura_sass/src/index.ts` | crear | reexporta `./ui` |
| `capa_estructura_sass/src/lib/utils.ts` | crear | utilidad de clases (`cn`) que usan las primitivas |
| `capa_estructura_sass/src/ui/index.ts` | crear | exporta las 22 primitivas |
| `capa_estructura_sass/src/ui/accordion.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/alert.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/alert-dialog.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/badge.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/button.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/card.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/checkbox.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/dialog.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/dropdown-menu.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/input.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/label.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/popover.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/progress.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/select.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/separator.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/sheet.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/skeleton.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/sonner.tsx` | crear | primitiva (`Toaster`) |
| `capa_estructura_sass/src/ui/switch.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/table.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/tabs.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/textarea.tsx` | crear | primitiva |
| `capa_estructura_sass/src/ui/primitivas.test.tsx` | crear | pruebas en servidor (node): C6, C7, C12 a C17 |
| `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` | crear | pruebas con DOM (jsdom): C8 a C11 |
| `capa_estructura_sass/src/paquete.test.ts` | crear | pruebas de C1 a C4 y C18 a C21 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Las pruebas corren con `pnpm --filter @capabase/estructura test`.
«Archivos de `src/`» = los `*.ts` y `*.tsx` bajo `capa_estructura_sass/src/`, **sin** los `*.test.ts` ni `*.test.tsx`;
«archivos de `src/ui/`», lo mismo bajo `capa_estructura_sass/src/ui/`. «Clases de» un elemento = su atributo `class`
dividido por espacios; un token se compara entero.

- **C1** · Dado `capa_estructura_sass/package.json` · Cuando la prueba lo lee como JSON · Entonces `name` es
  `@capabase/estructura`, `exports["."]` es `./src/index.ts`, `exports["./ui"]` es `./src/ui/index.ts`,
  `scripts.test` es `vitest run` y `scripts.typecheck` es `tsc --noEmit`
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C1 · nombre, exportaciones y scripts del paquete»
- **C2** · Dado el mismo `package.json` y `capausuario_nicho_generico/package.json` · Cuando la prueba junta
  `dependencies`, `peerDependencies` y `devDependencies` del paquete · Entonces `next` es igual al `next` del nicho
  (`15.5.29`), `react` y `react-dom` son iguales a los del nicho (`19.1.0`), existen `radix-ui`, `lucide-react` y `sonner`,
  `tailwindcss` empieza con `^4` o `4`, `@capabase/core` es `workspace:*`, y no aparecen `@base-ui/react`, `next-themes` ni
  `input-otp`; además `capa_estructura_sass/components.json` tiene `"style": "radix-nova"`
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C2 · stack igual al de los nichos y estilo radix-nova»
- **C3** · Dado el mismo `package.json` · Cuando la prueba lee `devDependencies` y `dependencies` · Entonces
  `devDependencies` tiene `jsdom`, `@testing-library/react` y `@testing-library/user-event`, cada uno con una versión que
  cumple `^\d+\.\d+\.\d+$` (exacta, sin `^`, `~` ni rango), y `vitest`; y ninguno de esos cuatro está en `dependencies`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2 (y RF-37 · P6)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C3 · dependencias de pruebas con DOM en versión exacta»
- **C4** · Dado `pnpm-workspace.yaml` · Cuando la prueba lee su lista `packages` · Entonces contiene la entrada
  `capa_estructura_sass` y ninguna entrada empieza con `capa_estructura_sass/` (la carpeta `v0/` queda fuera)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C4 · el paquete está en el workspace y v0 no» ·
  y, en la raíz, `pnpm install --frozen-lockfile` termina con código 0 (el lockfile está al día con el paquete nuevo y sus
  dependencias de pruebas)
- **C5** · Dado el paquete instalado · Cuando se corre `pnpm --filter @capabase/estructura typecheck` · Entonces termina
  con código 0, y `grep -c "v0" capa_estructura_sass/tsconfig.json` imprime `0` (el typecheck no cubre la fuente visual)
  · **Verifica:** los dos comandos y su salida (no es vitest: es el typecheck del gate)
- **C6** · Dado `capa_estructura_sass/src/ui/index.ts` · Cuando la prueba lo importa · Entonces exporta como función o
  componente cada uno de estos 22 nombres: `Accordion`, `Alert`, `AlertDialog`, `Badge`, `Button`, `Card`, `Checkbox`,
  `Dialog`, `DropdownMenu`, `Input`, `Label`, `Popover`, `Progress`, `Select`, `Separator`, `Sheet`, `Skeleton`, `Toaster`,
  `Switch`, `Table`, `Tabs`, `Textarea`; y `capa_estructura_sass/src/index.ts` también exporta esos 22 nombres
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C6 · las 22 primitivas se exportan desde ui y desde la raíz»
- **C7** · Dado el entorno node de vitest · Cuando la prueba pasa por `renderToStaticMarkup` (de `react-dom/server`)
  `<Button>Guardar</Button>`, `<Input />`, `<Textarea />`, `<Label>Correo</Label>`, `<Table>` con una fila, `<Alert>`,
  `<Badge>`, `<Card>`, `<Progress value={40} />`, `<Separator />` y `<Skeleton />` · Entonces ninguno lanza error, cada
  salida no está vacía, y las de `Button`, `Input`, `Textarea`, `Label` y `Table` contienen `<button`, `<input`,
  `<textarea`, `<label` y `<table` respectivamente
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C7 · las primitivas sin portal se dibujan en el servidor»
- **C8** · Dado un archivo de prueba cuya primera línea es `// @vitest-environment jsdom`, con `<Button onClick={fn}>Guardar</Button>`
  dibujado con `render` de `@testing-library/react` y `fn` un `vi.fn()` · Cuando `userEvent.setup().click` pulsa el botón de
  rol `button` y nombre «Guardar» · Entonces `fn` se llamó exactamente 1 vez
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` › «C8 · el botón responde al clic en jsdom»
- **C9** · Dado el mismo entorno jsdom y `<Button disabled onClick={fn}>Guardando…</Button>` · Cuando `userEvent` pulsa el
  botón de nombre «Guardando…» · Entonces `fn` se llamó 0 veces, el botón tiene el atributo `disabled` y su texto sigue
  siendo «Guardando…» (la primitiva sostiene el botón deshabilitado en vuelo de las pantallas, skill `reglas-proyecto`)
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` › «C9 · el botón deshabilitado no responde y conserva su texto»
- **C10** · Dado el mismo entorno jsdom y `<Button>Guardar</Button>` dibujado, con el foco en `document.body` · Cuando
  `userEvent.tab()` se ejecuta una vez · Entonces `document.activeElement` es el botón de nombre «Guardar»
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` › «C10 · el botón recibe el foco con el tabulador»
- **C11** · Dado el mismo entorno jsdom y `<Switch aria-label="Recibir avisos" />` dibujado, con `aria-checked="false"` ·
  Cuando `userEvent` pulsa el elemento de rol `switch` y nombre «Recibir avisos» · Entonces su `aria-checked` es `"true"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas-dom.test.tsx` › «C11 · el interruptor de radix cambia con el clic en jsdom»
- **C12** · Dado el entorno node de vitest · Cuando la prueba dibuja con `renderToStaticMarkup` `<Button>`,
  `<Button variant="destructive">`, `<Badge>` y `<Badge variant="destructive">` · Entonces las clases del elemento raíz de
  `<Button>` y de `<Badge>` contienen los tokens `bg-primary` y `text-primary-foreground`; las de las dos variantes
  `destructive` contienen `bg-destructive` y `text-background`; y ninguna de las cuatro contiene un token que empiece con
  `text-destructive-foreground` ni `text-white`
  · **Respuesta:** issue.md §Respuestas RF-34 · P1 («Texto sobre `--primary`: `text-primary-foreground`; sobre `--destructive`: `text-background`»)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C12 · texto sobre primario y sobre destructivo»
- **C13** · Dado el entorno node de vitest · Cuando la prueba dibuja con `renderToStaticMarkup` `<Button>Guardar</Button>`,
  `<Input />`, `<Textarea />`, `<Checkbox aria-label="Acepto" />` y `<Switch aria-label="Recibir avisos" />` · Entonces las
  clases del elemento que recibe el foco (`button`, `input`, `textarea`, o el elemento de rol `checkbox` o `switch`) contienen
  un token que cumple `^focus-visible:ring-ring(/\d+)?$`
  · **Respuesta:** issue.md §Respuestas RF-34 · P1 («el foco visible usa `--ring`»)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C13 · el foco visible usa la variable ring»
- **C14** · Dado cada archivo de `src/ui/` que importa de `radix-ui` algo distinto de `Slot`, o que importa de `sonner` ·
  Cuando la prueba lee su primera línea no vacía · Entonces es `"use client"` o `'use client'` (con o sin `;`)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C14 · las primitivas interactivas son de cliente»
- **C15** · Dado cada archivo de `src/ui/` · Cuando la prueba lo pasa por el verificador de colores · Entonces no hay
  ninguna de estas apariciones:
  (a) un color literal: `#` seguido de 3 a 8 dígitos hexadecimales, `rgb(`, `rgba(`, `hsl(`, `hsla(`, `oklch(` u `oklab(`;
  (b) una utilidad de color de Tailwind (prefijo `bg`, `text`, `border` y sus lados, `ring`, `ring-offset`, `outline`,
  `fill`, `stroke`, `from`, `via`, `to`, `divide`, `placeholder`, `caret`, `accent`, `shadow` o `decoration`, con o sin
  variantes delante y con o sin `/NN` detrás) cuyo color sea `white`, `black` o un tono de la paleta de Tailwind
  (`slate`, `gray`, `zinc`, `neutral`, `stone`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`,
  `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose` seguido de `-<número>`);
  (c) esa misma utilidad, o `var(--<nombre>)`, o `(--<nombre>)`, con un nombre entero de esta lista cerrada de variables
  de tema que no están permitidas: `destructive-foreground`, `warning-foreground`, `success-foreground`, `popover`,
  `popover-foreground`, `accent`, `accent-foreground`, `secondary`, `secondary-foreground`, `warning-surface`,
  `warning-soft`, `success-surface`, `success-soft`, `sidebar` y todo `sidebar-*`, `ink`, `ink-foreground`, `brand`,
  `brand-foreground`, `link`, `gold`, `gold-soft`, `gold-ink`, `danger`, `danger-soft`, `paper`, `paper-foreground`.
  `primary-foreground`, `card-foreground`, `muted-foreground`, `input` y `ring` **no** están en la lista (son permitidas)
  · **Respuesta:** issue.md §Respuestas RF-34 · P1 («Cambian la Spec RF-34 y la lista de C9 (c)»)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C15 · las primitivas usan solo las variables de tema permitidas»
- **C16** · Dado el texto de ejemplo
  `className="bg-white text-destructive-foreground ring-accent/50 border-[#e3e0d8] text-red-600"` · Cuando se pasa al mismo
  verificador de C15 · Entonces devuelve exactamente cinco apariciones: `bg-white`, `text-destructive-foreground`,
  `ring-accent/50`, `#e3e0d8` y `text-red-600`; y con el texto
  `className="bg-primary text-primary-foreground border-input text-muted-foreground bg-card text-card-foreground focus-visible:ring-ring/50 ring-offset-background rounded-lg ring-2"`
  devuelve cero (camino de error del guarda: una violación se detecta y lo permitido no se marca)
  · **Respuesta:** issue.md §Respuestas RF-34 · P1
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C16 · el verificador de colores marca lo prohibido y deja pasar lo permitido»
- **C17** · Dado cada archivo de `src/ui/` · Cuando la prueba busca clases de ancho sin prefijo de punto de quiebre
  (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`) · Entonces no hay ninguna `w-[Npx]` ni `min-w-[Npx]` con N > 375, ninguna
  `w-[Nrem]` ni `min-w-[Nrem]` con N × 16 > 375, y ninguna `w-N` ni `min-w-N` de la escala con N × 4 > 375 (N ≥ 94)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C17 · ninguna primitiva fija un ancho mayor a 375 px en móvil»
- **C18** · Dado cada archivo de `src/` · Cuando la prueba lo recorre · Entonces no contiene `¡`, ni un `!` precedido de
  una letra o un número y seguido (con espacios opcionales) de `"`, `'`, `` ` `` o `<`, ni (sin distinguir mayúsculas,
  como palabra entera) `OpenAI`, `GPT`, `ChatGPT`, `Claude`, `Anthropic`, `Gemini`, `Mistral`, `Llama`, `Copilot` o
  `DeepSeek` (RN-06)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C18 · textos del paquete según RN-06»
- **C19** · Dado cada archivo de `src/` · Cuando la prueba busca, sin distinguir mayúsculas, `jur[ií]dic`, `\blegal`,
  `abogad`, `tribunal`, `demanda`, `notar[ií]`, `m[ée]dic`, `paciente`, `cl[ií]nic`, `inmobiliari` y `arriendo` ·
  Entonces hay cero coincidencias (cero términos de rubro en el paquete, ADR-045)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C19 · cero términos de rubro en el paquete»
- **C20** · Dado el árbol de `capa_estructura_sass/src/` · Cuando la prueba lo recorre · Entonces ninguna ruta contiene
  `mock` ni un segmento `demo`, ningún archivo de `src/` tiene un `import` o `require` cuyo especificador contenga
  `mock`, y ningún archivo de `src/ui/` contiene `setTimeout(` ni `setInterval(` (nada de lo simulado de v0)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C20 · nada de lo simulado de v0 en el paquete»
- **C21** · Dado cada archivo de `src/` · Cuando la prueba lee sus especificadores de `import` y `export … from` ·
  Entonces ninguno empieza con `@/` ni contiene `v0/` (los nichos mapean `@/*` a su propia raíz, y `v0/` no se publica)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C21 · el paquete importa por rutas relativas y nunca desde v0»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras a la base ni al orquestador; el paquete no llama al SDK en este bloque.
- **Riesgo de seguridad:** bajo. Ningún secreto ni variable de entorno; `v0/*/lib/mock.ts` tiene datos ficticios y no se
  copia (C20). Las tres dependencias nuevas son solo de desarrollo (C3): no viajan a lo que corre en producción.
- **Nivel esperado: alto** (nunca auto-merge). Lo suben `pnpm-workspace.yaml`, `pnpm-lock.yaml`,
  `capa_estructura_sass/package.json` (`**/package.json`), `capa_estructura_sass/tsconfig.json` (`tsconfig*.json`) y
  `capa_estructura_sass/vitest.config.ts` (`vitest.config.*`), según la tabla de `scripts/fabrica/riesgo.mjs`. Las 22
  primitivas pasan de 400 líneas de código (medio), sin cambiar el máximo. Tocar `capabase_core/**` no está previsto: sería
  hallazgo de alcance.
- **La Spec RF-34 todavía lista 10 variables** (`docs/_md/…` línea 135). La respuesta RF-34 · P1 dice que la Spec cambia y
  manda sobre esta spec (DF-047), pero esta tarea no edita `docs/_md/` (§3 NO). Un revisor que marque `--ring`,
  `--input` o una pareja `-foreground` permitida como «fuera de RF-34» se descarta citando issue.md §Respuestas RF-34 · P1
  (§7 P1).
- **No aplica aquí:** mensajes canónicos de error y Regla D en una mutación: el bloque no tiene acciones ni llamadas al
  servidor. El sostén del botón deshabilitado queda en C9; el gerundio y el reset son de cada pantalla. El camino de error
  de este bloque es el del guarda de colores (C16).
- **S1** · El juego de primitivas es la unión de `v0/*/components/ui/` (21 sin `input-otp`) más `card`. Fuente: RF-34 («la
  fuente visual es `capa_estructura_sass/v0/`») y diseño §13.1 («botón, campo, tarjeta, tabla, diálogo, pestañas,
  insignia…»). Los bloques siguientes pueden sumar primitivas a `src/ui/`: les rigen C14, C15 y C17.
- **S2** · Entorno de las pruebas del paquete: por omisión node (las de render en servidor, como C7 y C12); una prueba de
  pantalla declara jsdom en su primera línea con `// @vitest-environment jsdom` y usa `@testing-library/react` y
  `@testing-library/user-event` (C8 a C11). Es el contrato que siguen los bloques 2 a 8. Fuente: issue.md §Respuestas
  INT-1 · P2 («Las pruebas de pantalla usan jsdom; las de render en servidor pueden seguir en node»); reemplaza a la S3 de la
  spec anterior.
- **S3** · `@testing-library/dom`, que `@testing-library/react` pide como dependencia par, lo instala pnpm solo por
  `auto-install-peers=true` (`.npmrc`); no se escribe en el `package.json`. Si el typecheck o las pruebas no lo encuentran,
  el constructor lo anota como pendiente en vez de sumar una cuarta dependencia (la respuesta nombra tres).
- **S4** · La lista de C19 es la prueba mínima de «cero términos de rubro»: sale de «nada legal, médico, inmobiliario»
  (`capa_estructura_sass/04-prompts-v0.md` §1, «TEXTOS OBLIGATORIOS») y del vocabulario del nicho jurídico. ADR-045 no trae
  una lista; si el responsable quiere otra, se cambia en la prueba.
- **S5** · En la nube hay red para `pnpm install` (FA-138) y así se regenera `pnpm-lock.yaml` con `jsdom` y Testing Library;
  un lockfile hecho a mano no pasa C4.
- **Aviso para RF-35:** al montar el paquete, cada nicho tiene que tener mapeadas en su `@theme` las 15 variables permitidas
  (hoy las tiene: medido en los dos `globals.css`) y sumar `@source` hacia `capa_estructura_sass/src`; sin eso las clases de
  las primitivas no se generan.
- **Aviso para los bloques 2 a 8:** `src/comun/` y `src/lib/formato.ts` no existen al cerrar este bloque (§3 NO): el primero
  que los necesite los crea ahí (issue.md §Respuestas INT-1 · P3).

## 7. Preguntas abiertas
- P1 · La respuesta RF-34 · P1 dice «Cambian la Spec RF-34»: ¿el responsable edita la fila RF-34 de la Spec (lista de 15
  variables, regla de texto sobre `--primary` y `--destructive`, foco con `--ring`) y regenera el mapa (`pnpm spec:mapa`) en
  un cambio propio, ya que esta tarea no toca `docs/_md/`? · **Bloquea:** no (esta spec ya construye con la respuesta) ·
  **Se resuelve con:** issue.md §Respuestas RF-34 · P1; Spec §1.9 RF-34; skill `leer-spec` «Si cambias la Spec».

## 8. Fuera de la Spec
- «Mensajes literales, estado de carga en cada acción y errores del núcleo tal como vienen» (diseño §13.1): RF-34 no los
  nombra; son de las pantallas (RF-36 a RF-42). El uso con teclado de las primitivas se prueba aquí solo en lo mínimo (C10).
- «Capturas del robot de la fábrica a 375 px y de escritorio» (plan §4 «Tanda C · Sale con»): evidencia del PR, no un
  criterio de este requisito; el ancho de las primitivas se mide en C17.
- Actualizar `capa_estructura_sass/README.md` («Hoy esta carpeta tiene el diseño y el plan»): ningún requisito lo pide.
