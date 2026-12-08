# Spec · bloque 1/9 · paquete y montaje (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-34 · C1». -->

- **Bloque:** 1/9 · **RF:** RF-34, RF-35 · **Base:** sí

---

<!-- 01-spec-RF-34.md -->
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

---

<!-- 01-spec-RF-35.md -->
# Spec · tarea 27 · Tanda C · RF-35 · Montaje en los nichos

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 1 «paquete y montaje» (con RF-34, base)
- **Rehecha con las Respuestas** de smorales-ia (`issue.md` §Respuestas, 06-12): RF-35 · P1, P2 y P3; RF-36 · P4; RF-37 · P5;
  RF-38 · P2; RF-41 · P3; INT-1 · P1. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
Los dos nichos (`capausuario_nicho_generico` y `capausuario_nicho_juridico`) y todo nicho que cree
`scripts/nuevo-nicho.mjs` montan las rutas y piezas comunes de `@capabase/estructura`: dependencia, compilación, fuente
de Tailwind, protección de sesión en el middleware (sin sesión, a `/entrar?volver=<ruta>`), un archivo de página por ruta
que pasa al paquete solo los valores del nicho, las tres piezas del marco y la portada que enlaza a `/entrar` y
`/crear-cuenta`. Cada nicho conserva su navegación y su paleta; los bloques 2 a 8 llenan las pantallas sin rehacer el montaje.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-35** (montaje: rutas comunes, `transpilePackages`, fuente de Tailwind, `matcher`, `<CampanaAvisos/>`,
  `<FranjaCuenta/>`, `<ListaBienvenida/>`, navegación y paleta, `scripts/nuevo-nicho.mjs`). Leída por el mapa (fila RF-35 →
  línea 136, §1.9). Sin ⚠ en el mapa.
- Spec §1.9 · RF-34 (el paquete en sí, mismo bloque) · RF-36…RF-42 (el contenido de cada ruta, bloques 2–8).
- RN-06 (textos en español sobrio): los únicos textos visibles que agrega este requisito son los dos enlaces de la portada,
  que reutilizan los rótulos que hoy tiene la tarjeta de acceso de cada nicho (S6).
- ADR-034 (pantallas comunes en `@capabase/estructura`, montadas por cada nicho; consola `/plataforma` dentro de cada SaaS).
- ADR-045 (genérico: barra superior Inicio · Plantillas · Historial · Configuración; `next.config.ts` y `railway.json` no
  cambian salvo lo que pide un requisito).
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §13.1 (`@source` hacia `capa_estructura_sass/src`) y §13.2 (rutas
  `/acceso/verificar|olvide|restablecer|invitacion`; sesión pública, usuario u operador por ruta; «Entrar y crear cuenta
  reemplazan la tarjeta de acceso de la portada; la portada de cada nicho enlaza a ellas»). No es la Spec: es el detalle
  donde la Spec dice `/acceso/*` y «rutas con sesión».
- **Respuestas** (`issue.md` §Respuestas):
  - RF-35 · P1: sin sesión, las rutas protegidas redirigen a `/entrar?volver=<ruta>` (solo rutas relativas del mismo sitio;
    otra cosa se ignora); tras entrar se vuelve a esa ruta y, sin `volver`, al inicio del nicho.
  - RF-35 · P2: la redirección de `/plataforma/**` sin cookie de operador la construye RF-41; RF-35 solo la deja fuera del
    redirect de usuario.
  - RF-35 · P3: Privacidad es pantalla del paquete y recibe el contenido de cada nicho como valor del nicho.
  - RF-36 · P4: lo hace el bloque 1 (montaje de RF-35): la portada de cada nicho enlaza a `/entrar` y `/crear-cuenta` y deja
    su tarjeta de acceso (diseño §13.2: «reemplazan la tarjeta de acceso»).
  - RF-37 · P5: contrato de la bienvenida `hrefInicio`, `hrefNuevoTrabajo`. RF-41 · P3: soporte vuelve al `hrefInicio` que el
    nicho ya pasa al paquete.
  - INT-1 · P1: el archivo de página «importa su pantalla de `@capabase/estructura` y la exporta por defecto, pasando solo
    valores del nicho».
  - RF-38 · P2: `/configuracion` redirige a `/configuracion/perfil` (lo hace RF-38).
- Código medido (FA-48), 06-12: `capausuario_nicho_generico/middleware.ts:9-19` (redirige a `/` sin cookie; matcher por lista,
  ya incluye `/configuracion/:path*`); `capausuario_nicho_juridico/middleware.ts:9-20` (igual redirect; matcher «todo menos
  `/`, api y estáticos»: hoy manda `/entrar`, `/precios` y `/plataforma` a la portada); `next.config.ts:5` de ambos
  (`transpilePackages: ["@capabase/core"]`); `pnpm-workspace.yaml` (sin `capa_estructura_sass`); `scripts/nuevo-nicho.mjs:28`
  (copia el genérico y deja `sessionCookieName("generico")` en el middleware del nicho nuevo); la consola usa otra cookie
  (`capabase_core/src/plataforma/operadores.ts:65`), validada por la API (`capabase_core/src/api/handler.ts:354`); la vuelta del
  pago llega a `/configuracion/plan?pago=confirmando` (`handler.ts:141`); la portada del genérico dibuja `AccessCard`
  (`app/page.tsx:2,51`, único uso de `components/app/access-card.tsx`) y la del jurídico trae su propio formulario de ingreso y
  registro (`app/page.tsx:72-82,129-325`) y, con sesión, `router.replace("/inicio")` (`app/page.tsx:36`); inicio `/dashboard` y
  `/inicio`, nuevo trabajo `/nuevo` y `/operaciones/nueva` (Glob). Ninguna ruta común existe aún en los nichos;
  `capa_estructura_sass/src/` no existe (Glob).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Los dos nichos dependen de `@capabase/estructura` (`workspace:*`) y el workspace de pnpm incluye `capa_estructura_sass`.
- `transpilePackages` de los dos `next.config.ts` suma `@capabase/estructura`; el resto de la configuración no cambia.
- El `app/globals.css` de cada nicho agrega `@source "../../capa_estructura_sass/src";` y no cambia ninguna otra línea (paleta).
- El paquete expone un módulo por ruta común, `capa_estructura_sass/src/rutas/<módulo>.tsx` (14, tabla de C5), y las tres
  piezas en `capa_estructura_sass/src/marco/` con su índice, con `exports` `./rutas/*` y `./marco` en
  `capa_estructura_sass/package.json`. En este bloque cada módulo de ruta llama a `notFound()` y cada pieza devuelve `null`,
  sin texto visible (S1); cada uno ya acepta los valores del nicho de la tabla de C5 (contrato que usan RF-36, RF-37 y RF-41).
- Archivo de página por ruta en cada nicho: importa su pantalla de `@capabase/estructura` y la exporta por defecto, pasando
  solo valores del nicho (inicio y nuevo trabajo donde la tabla de C5 los pide) y reenviando `params` en los comodines
  (`acceso/[...ruta]`, `plataforma/[[...ruta]]`) y `searchParams` en `/entrar`. Sin lógica propia.
- Piezas del marco: `CampanaAvisos` en la barra del nicho (genérico: `components/app/top-nav.tsx`; jurídico:
  `components/app/app-header.tsx`), `FranjaCuenta` en `app/(app)/layout.tsx` y `ListaBienvenida` con `hrefNuevoTrabajo` en el
  inicio (genérico: `app/(app)/dashboard/page.tsx`; jurídico: `app/(app)/inicio/page.tsx`), importadas de
  `@capabase/estructura/marco`.
- `matcher` de los dos middleware: protege con la cookie de sesión de usuario `/bienvenida`, `/avisos` y `/configuracion/*`
  (más lo que ya protegía) y **no** intercepta las públicas (`/entrar`, `/crear-cuenta`, `/acceso/*`, `/precios`) ni
  `/plataforma/**`.
- Destino sin sesión: en los dos middleware, una ruta protegida sin cookie redirige (307) a `/entrar` con `volver` = la ruta
  pedida (camino y consulta), en vez de a `/`.
- Regla de vuelta: el paquete tiene una función pura que, dado `volver` y el inicio del nicho, devuelve `volver` solo si es una
  ruta relativa del mismo sitio y, si no (ausente, absoluta, de protocolo, `//…`, con `\`), el inicio. Es la que usa Entrar.
- Portada de cada nicho (`app/page.tsx`): enlaza a `/entrar` y `/crear-cuenta` y deja la tarjeta de acceso (sin formulario de
  ingreso ni de registro); el genérico borra `components/app/access-card.tsx`, que queda sin uso.
- `scripts/nuevo-nicho.mjs`: el nicho nuevo nace con todo lo anterior y su middleware usa `sessionCookieName("<nombre>")`.
- `capausuario_nicho_generico` gana el script `test` con `vitest` (el jurídico ya lo tiene) para correr sus pruebas.

**NO**
- El contenido de cada pantalla y de cada pieza (→ RF-36 acceso, RF-37 bienvenida y `ListaBienvenida`, RF-38 configuración,
  RF-39 plan, RF-40 campana, franjas y `/avisos`, RF-41 `/plataforma`, RF-42 `/precios`; misma tanda #27 · Spec §1.9).
- Leer `volver` en la pantalla Entrar y llevar a la persona a `destinoTrasEntrar(volver, hrefInicio)` tras entrar (→ RF-36,
  bloque 2 de esta tanda · Spec §1.9 RF-36 · `issue.md` §Respuestas RF-35 · P1). Este bloque deja la función y su prueba.
- La redirección de `/plataforma/**` sin cookie de operador a `/plataforma/entrar` (→ RF-41, bloque 7 · Spec §1.9 RF-41 ·
  `issue.md` §Respuestas RF-35 · P2). Aquí `/plataforma/**` solo queda fuera del redirect de usuario.
- Mover la privacidad actual de cada nicho y pasarla como contenido a `/configuracion/privacidad`; redirigir `/configuracion`
  a `/configuracion/perfil`; las entradas extra del menú y `/configuracion/documentos` (→ RF-38, bloque 4 · Spec §1.9 RF-38 ·
  `issue.md` §Respuestas RF-35 · P3 y RF-38 · P2). Aquí la página de privacidad se monta sin contenido.
- Crear el paquete (su `package.json` base, dependencias, `devDependencies` de pruebas, `tsconfig`, `src/ui/`, índice)
  (→ RF-34, mismo bloque · Spec §1.9 · `issue.md` §Respuestas INT-1 · P2). Este requisito solo agrega `exports` `./rutas/*` y
  `./marco` y, si RF-34 no lo hizo, la línea del workspace.
- Cambiar la cookie o el resto de la lógica del middleware: solo cambian el `matcher` y el destino sin sesión.
- Tocar la lista de enlaces de la navegación (`NAV` de `top-nav.tsx`; `components/app/app-sidebar.tsx` del jurídico), el resto
  de la portada (titular, beneficios, pie, la cabecera del jurídico con «Acceder a mi espacio» y su comprobación `api.me()` →
  `router.replace("/inicio")`), la página actual `app/(app)/configuracion/page.tsx`, `lib/pack.ts`,
  `app/api/[...path]/route.ts`, `railway.json`, las otras claves de `next.config.ts` o las variables de tema de `globals.css`.
- Tocar `capabase_core` (no hace falta ningún método del SDK para montar).
- Corregir el `railway.json` que copia `nuevo-nicho.mjs` (filtra por `capausuario_nicho_generico`): defecto previo, §8.
- Dependencias nuevas fuera de `@capabase/estructura` (workspace) y `vitest` en el genérico (misma versión que el jurídico, `^5.1.2`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `pnpm-workspace.yaml` | modificar | agrega `capa_estructura_sass` (si RF-34 ya lo agregó en este bloque, no se repite) |
| `pnpm-lock.yaml` | modificar | enlace del workspace y `vitest` del genérico |
| `capa_estructura_sass/package.json` | modificar | (lo crea RF-34 en este bloque) `exports` `./rutas/*` → `./src/rutas/*.tsx` y `./marco` → `./src/marco/index.ts` |
| `capa_estructura_sass/src/comun/volver.ts` | crear | `destinoTrasEntrar(volver, hrefInicio)` (C14) |
| `capa_estructura_sass/src/comun/volver.test.ts` | crear | C14 |
| `capa_estructura_sass/src/rutas/entrar.tsx` | crear | módulo de ruta `/entrar` (`hrefInicio`, `searchParams`) |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | crear | módulo de ruta `/crear-cuenta` (`hrefInicio`) |
| `capa_estructura_sass/src/rutas/acceso.tsx` | crear | módulo de ruta `/acceso/*` (`hrefInicio`, `params.ruta`) |
| `capa_estructura_sass/src/rutas/precios.tsx` | crear | módulo de ruta `/precios` |
| `capa_estructura_sass/src/rutas/bienvenida.tsx` | crear | módulo de ruta `/bienvenida` (`hrefInicio`, `hrefNuevoTrabajo`) |
| `capa_estructura_sass/src/rutas/configuracion-perfil.tsx` | crear | módulo de ruta `/configuracion/perfil` |
| `capa_estructura_sass/src/rutas/configuracion-empresa.tsx` | crear | módulo de ruta `/configuracion/empresa` |
| `capa_estructura_sass/src/rutas/configuracion-equipo.tsx` | crear | módulo de ruta `/configuracion/equipo` |
| `capa_estructura_sass/src/rutas/configuracion-seguridad.tsx` | crear | módulo de ruta `/configuracion/seguridad` |
| `capa_estructura_sass/src/rutas/configuracion-avisos.tsx` | crear | módulo de ruta `/configuracion/avisos` |
| `capa_estructura_sass/src/rutas/configuracion-plan.tsx` | crear | módulo de ruta `/configuracion/plan` |
| `capa_estructura_sass/src/rutas/configuracion-privacidad.tsx` | crear | módulo de ruta `/configuracion/privacidad` (`children` opcional: contenido del nicho) |
| `capa_estructura_sass/src/rutas/avisos.tsx` | crear | módulo de ruta `/avisos` |
| `capa_estructura_sass/src/rutas/plataforma.tsx` | crear | módulo de ruta `/plataforma/**` (`hrefInicio`, `params.ruta`) |
| `capa_estructura_sass/src/marco/index.ts` | crear | exporta `CampanaAvisos`, `FranjaCuenta`, `ListaBienvenida` |
| `capa_estructura_sass/src/marco/campana-avisos.tsx` | crear | punto de montaje de `CampanaAvisos` |
| `capa_estructura_sass/src/marco/franja-cuenta.tsx` | crear | punto de montaje de `FranjaCuenta` |
| `capa_estructura_sass/src/marco/lista-bienvenida.tsx` | crear | punto de montaje de `ListaBienvenida` (`hrefNuevoTrabajo`) |
| `capausuario_nicho_generico/package.json` | modificar | dependencia `@capabase/estructura: workspace:*`; script `test` y `vitest` |
| `capausuario_nicho_generico/next.config.ts` | modificar | `transpilePackages` |
| `capausuario_nicho_generico/app/globals.css` | modificar | línea `@source` |
| `capausuario_nicho_generico/middleware.ts` | modificar | `matcher` y destino `/entrar?volver=` |
| `capausuario_nicho_generico/middleware.test.ts` | crear | C9, C11, C12 (genérico) |
| `capausuario_nicho_generico/montaje.test.ts` | crear | C1, C2, C3, C5, C6, C7, C15 (genérico) |
| `capausuario_nicho_generico/app/page.tsx` | modificar | enlaces a `/entrar` y `/crear-cuenta` en lugar de `AccessCard` |
| `capausuario_nicho_generico/components/app/access-card.tsx` | borrar | queda sin uso (C15) |
| `capausuario_nicho_generico/app/(app)/layout.tsx` | modificar | `<FranjaCuenta/>` |
| `capausuario_nicho_generico/components/app/top-nav.tsx` | modificar | `<CampanaAvisos/>` (sin tocar `NAV`) |
| `capausuario_nicho_generico/app/(app)/dashboard/page.tsx` | modificar | `<ListaBienvenida hrefNuevoTrabajo="/nuevo" />` |
| `capausuario_nicho_generico/app/entrar/page.tsx` | crear | pantalla `/entrar` con `hrefInicio="/dashboard"` y `searchParams` |
| `capausuario_nicho_generico/app/crear-cuenta/page.tsx` | crear | pantalla `/crear-cuenta` con `hrefInicio="/dashboard"` |
| `capausuario_nicho_generico/app/acceso/[...ruta]/page.tsx` | crear | pantalla `/acceso/*` con `hrefInicio="/dashboard"` y `params` |
| `capausuario_nicho_generico/app/precios/page.tsx` | crear | pantalla `/precios` |
| `capausuario_nicho_generico/app/bienvenida/page.tsx` | crear | pantalla `/bienvenida` con `hrefInicio="/dashboard"` y `hrefNuevoTrabajo="/nuevo"` |
| `capausuario_nicho_generico/app/(app)/configuracion/perfil/page.tsx` | crear | pantalla `configuracion-perfil` |
| `capausuario_nicho_generico/app/(app)/configuracion/empresa/page.tsx` | crear | pantalla `configuracion-empresa` |
| `capausuario_nicho_generico/app/(app)/configuracion/equipo/page.tsx` | crear | pantalla `configuracion-equipo` |
| `capausuario_nicho_generico/app/(app)/configuracion/seguridad/page.tsx` | crear | pantalla `configuracion-seguridad` |
| `capausuario_nicho_generico/app/(app)/configuracion/avisos/page.tsx` | crear | pantalla `configuracion-avisos` |
| `capausuario_nicho_generico/app/(app)/configuracion/plan/page.tsx` | crear | pantalla `configuracion-plan` |
| `capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx` | crear | pantalla `configuracion-privacidad` (sin contenido en este bloque) |
| `capausuario_nicho_generico/app/(app)/avisos/page.tsx` | crear | pantalla `/avisos` |
| `capausuario_nicho_generico/app/plataforma/[[...ruta]]/page.tsx` | crear | pantalla `/plataforma/**` con `hrefInicio="/dashboard"` y `params` |
| `capausuario_nicho_juridico/package.json` | modificar | dependencia `@capabase/estructura: workspace:*` |
| `capausuario_nicho_juridico/next.config.ts` | modificar | `transpilePackages` |
| `capausuario_nicho_juridico/app/globals.css` | modificar | línea `@source` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `matcher` (excluye públicas y `/plataforma`) y destino `/entrar?volver=` |
| `capausuario_nicho_juridico/middleware.test.ts` | crear | C10, C11, C12 (jurídico) |
| `capausuario_nicho_juridico/montaje.test.ts` | crear | C1, C2, C3, C5, C6, C7, C16 (jurídico) |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | enlaces a `/entrar` y `/crear-cuenta` en lugar del formulario de acceso |
| `capausuario_nicho_juridico/app/(app)/layout.tsx` | modificar | `<FranjaCuenta/>` |
| `capausuario_nicho_juridico/components/app/app-header.tsx` | modificar | `<CampanaAvisos/>` |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | `<ListaBienvenida hrefNuevoTrabajo="/operaciones/nueva" />` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | crear | pantalla `/entrar` con `hrefInicio="/inicio"` y `searchParams` |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | crear | pantalla `/crear-cuenta` con `hrefInicio="/inicio"` |
| `capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx` | crear | pantalla `/acceso/*` con `hrefInicio="/inicio"` y `params` |
| `capausuario_nicho_juridico/app/precios/page.tsx` | crear | pantalla `/precios` |
| `capausuario_nicho_juridico/app/bienvenida/page.tsx` | crear | pantalla `/bienvenida` con `hrefInicio="/inicio"` y `hrefNuevoTrabajo="/operaciones/nueva"` |
| `capausuario_nicho_juridico/app/(app)/configuracion/perfil/page.tsx` | crear | pantalla `configuracion-perfil` |
| `capausuario_nicho_juridico/app/(app)/configuracion/empresa/page.tsx` | crear | pantalla `configuracion-empresa` |
| `capausuario_nicho_juridico/app/(app)/configuracion/equipo/page.tsx` | crear | pantalla `configuracion-equipo` |
| `capausuario_nicho_juridico/app/(app)/configuracion/seguridad/page.tsx` | crear | pantalla `configuracion-seguridad` |
| `capausuario_nicho_juridico/app/(app)/configuracion/avisos/page.tsx` | crear | pantalla `configuracion-avisos` |
| `capausuario_nicho_juridico/app/(app)/configuracion/plan/page.tsx` | crear | pantalla `configuracion-plan` |
| `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` | crear | pantalla `configuracion-privacidad` (sin contenido en este bloque) |
| `capausuario_nicho_juridico/app/(app)/avisos/page.tsx` | crear | pantalla `/avisos` |
| `capausuario_nicho_juridico/app/plataforma/[[...ruta]]/page.tsx` | crear | pantalla `/plataforma/**` con `hrefInicio="/inicio"` y `params` |
| `scripts/nuevo-nicho.mjs` | modificar | cookie del middleware con el nombre del nicho nuevo |
| `scripts/nuevo-nicho.test.mjs` | crear | C17 (runner de Node) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (RF-35; con varias RF en el bloque se citan «RF-35 · Cn»). No aplica Regla D: el montaje no agrega
mutaciones. El camino de error de este requisito es un `volver` que no sirve (C14): se ignora y se va al inicio.
Las pruebas de los nichos leen los archivos relativos al propio test (para que sigan valiendo en el nicho que copia
`nuevo-nicho.mjs`) y no prueban el cuerpo provisorio de los módulos (S1), para seguir en verde cuando los bloques 2–8 lo llenen.

- **C1** · Dado el repo tras el bloque · Cuando se leen `pnpm-workspace.yaml` y el `package.json` de cada nicho ·
  Entonces `packages` incluye `capa_estructura_sass` y `dependencies["@capabase/estructura"]` vale `"workspace:*"` en los dos nichos
  · **Verifica:** `capausuario_nicho_generico/montaje.test.ts` y `capausuario_nicho_juridico/montaje.test.ts` › «C1 · dependencia del paquete»
- **C2** · Dado el `next.config.ts` de cada nicho · Cuando se importa su `default` · Entonces `transpilePackages` es
  `["@capabase/core", "@capabase/estructura"]` (en cualquier orden) y `serverExternalPackages` y `experimental` siguen
  iguales a los de `dev` (`["pdfkit","unpdf","exceljs","mammoth","docx","docxtemplater","pizzip","pg"]` y
  `{ serverActions: { bodySizeLimit: "30mb" } }`)
  · **Verifica:** `montaje.test.ts` de cada nicho › «C2 · transpilePackages»
- **C3** · Dado el `app/globals.css` de cada nicho · Cuando se lee · Entonces contiene exactamente una vez la línea
  `@source "../../capa_estructura_sass/src";`
  · **Verifica:** `montaje.test.ts` de cada nicho › «C3 · fuente de Tailwind»
- **C4** · Dado el diff de la rama · Cuando se corre
  `git diff origin/dev...HEAD -- capausuario_nicho_generico/app/globals.css capausuario_nicho_juridico/app/globals.css ':(exclude).fabrica' | grep -E '^[-+][^-+]'`
  · Entonces la salida son exactamente dos líneas, ambas `+@source "../../capa_estructura_sass/src";` (ninguna variable de
  tema quitada ni cambiada: la paleta se conserva)
  · **Verifica:** el comando y su salida literal (no es vitest: compara contra la rama de integración).
- **C5** · Dado cada nicho · Cuando la prueba lee cada archivo de página de la tabla y el módulo del paquete de su fila ·
  Entonces (a) el archivo de página existe, tiene `export default` y al menos un especificador de `import` o `export … from`
  que empieza con `@capabase/estructura`; (b) no contiene `notFound`, `"use client"`, `useState`, `useEffect` ni
  `@capabase/core` (solo pasa valores del nicho); (c) contiene los valores de la columna «Valores» del nicho (con sus comillas
  dobles), `params` en los dos comodines y `searchParams` en `entrar/page.tsx`; y (d)
  `capa_estructura_sass/src/rutas/<módulo>.tsx` existe con un `export default`:
  | Ruta | Archivo del nicho (bajo `app/`) | `<módulo>` | Valores (genérico · jurídico) |
  |---|---|---|---|
  | `/entrar` | `entrar/page.tsx` | `entrar` | `"/dashboard"` · `"/inicio"` |
  | `/crear-cuenta` | `crear-cuenta/page.tsx` | `crear-cuenta` | `"/dashboard"` · `"/inicio"` |
  | `/acceso/*` | `acceso/[...ruta]/page.tsx` | `acceso` | `"/dashboard"` · `"/inicio"` |
  | `/precios` | `precios/page.tsx` | `precios` | — |
  | `/bienvenida` | `bienvenida/page.tsx` | `bienvenida` | `"/dashboard"` y `"/nuevo"` · `"/inicio"` y `"/operaciones/nueva"` |
  | `/configuracion/<x>` (x = perfil, empresa, equipo, seguridad, avisos, plan, privacidad) | `(app)/configuracion/<x>/page.tsx` | `configuracion-<x>` | — |
  | `/avisos` | `(app)/avisos/page.tsx` | `avisos` | — |
  | `/plataforma/**` | `plataforma/[[...ruta]]/page.tsx` | `plataforma` | `"/dashboard"` · `"/inicio"` |
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P1, RF-37 · P5, RF-41 · P3 y RF-35 · P3
  · **Verifica:** `montaje.test.ts` de cada nicho › «C5 · rutas comunes montadas con los valores del nicho»
- **C6** · Dado el marco de cada nicho · Cuando se leen sus archivos · Entonces `components/app/top-nav.tsx` (genérico) y
  `components/app/app-header.tsx` (jurídico) importan `CampanaAvisos` de `@capabase/estructura/marco` y contienen
  `<CampanaAvisos`; y el `app/(app)/layout.tsx` de cada nicho importa `FranjaCuenta` de `@capabase/estructura/marco` y
  contiene `<FranjaCuenta`
  · **Verifica:** `montaje.test.ts` de cada nicho › «C6 · piezas del marco»
- **C7** · Dado el inicio de cada nicho · Cuando se lee · Entonces `app/(app)/dashboard/page.tsx` (genérico) importa
  `ListaBienvenida` de `@capabase/estructura/marco` y contiene `<ListaBienvenida` y `hrefNuevoTrabajo="/nuevo"`, y
  `app/(app)/inicio/page.tsx` (jurídico) lo mismo con `hrefNuevoTrabajo="/operaciones/nueva"`
  · **Respuesta:** `issue.md` §Respuestas RF-37 · P5
  · **Verifica:** `montaje.test.ts` de cada nicho › «C7 · lista de bienvenida en el inicio»
- **C8** · Dado el diff de la rama · Cuando se corren
  `git diff origin/dev...HEAD -- capausuario_nicho_juridico/components/app/app-sidebar.tsx ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD -- capausuario_nicho_generico/components/app/top-nav.tsx capausuario_nicho_juridico/components/app/app-header.tsx ':(exclude).fabrica' | grep -E '^-[^-].*(href|label)'`
  · Entonces las dos salidas están vacías (la navegación de cada nicho no pierde ni cambia un enlace)
  · **Verifica:** los dos comandos y su salida vacía (no es vitest: compara contra la rama de integración).
- **C9** · Dado el `middleware.ts` del genérico · Cuando se evalúa su `config` contra cada ruta (p. ej. con
  `unstable_doesMiddlewareMatch` de `next/experimental/testing/server`) · Entonces intercepta `/bienvenida`, `/avisos`,
  `/configuracion/perfil`, `/configuracion/plan`, `/dashboard`, `/plantillas`, `/historial` y `/trabajos/abc` y **no**
  intercepta `/`, `/entrar`, `/crear-cuenta`, `/acceso/olvide`, `/acceso/invitacion`, `/precios`, `/plataforma`,
  `/plataforma/empresas` ni `/api/health`
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P2
  · **Verifica:** `capausuario_nicho_generico/middleware.test.ts` › «C9 · matcher del genérico»
- **C10** · Dado el `middleware.ts` del jurídico · Cuando se evalúa su `config` contra cada ruta · Entonces intercepta
  `/bienvenida`, `/avisos`, `/configuracion/equipo`, `/configuracion`, `/inicio` y `/operaciones/abc` y **no** intercepta
  `/`, `/entrar`, `/crear-cuenta`, `/acceso/restablecer`, `/acceso/verificar`, `/precios`, `/plataforma`,
  `/plataforma/bitacora`, `/api/health` ni `/favicon.ico`
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P2
  · **Verifica:** `capausuario_nicho_juridico/middleware.test.ts` › «C10 · matcher del jurídico»
- **C11** · Dado cada nicho y una petición `GET http://localhost/avisos` · Cuando se llama a `middleware(req)` sin cookies ·
  Entonces responde 307 y su `location`, leída con `new URL(...)`, tiene `pathname` `/entrar` y
  `searchParams.get("volver")` igual a `/avisos`; y con la cookie `sessionCookieName(pack.id)` presente (valor `prueba`)
  responde sin redirección (cabecera `x-middleware-next: 1`)
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P1
  · **Verifica:** `middleware.test.ts` de cada nicho › «C11 · sin sesión va a entrar con volver» (el nombre de la cookie se
  calcula con `pack.id` de `lib/pack.ts`, no escrito a mano, para que la copia de `nuevo-nicho.mjs` siga valiendo)
- **C12** · Dado cada nicho y una petición sin cookies a `GET http://localhost/configuracion/plan?pago=confirmando` · Cuando se
  llama a `middleware(req)` · Entonces responde 307 a `pathname` `/entrar` con `searchParams.get("volver")` igual a
  `/configuracion/plan?pago=confirmando` y sin otro parámetro de consulta (la vuelta del pago, `handler.ts:141`, llega a su
  pantalla tras entrar)
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P1
  · **Verifica:** `middleware.test.ts` de cada nicho › «C12 · volver conserva la consulta»
- **C13** · Dado el bloque construido · Cuando se corren `pnpm --filter capausuario_nicho_generico build` y
  `pnpm --filter capausuario_nicho_juridico build` · Entonces los dos salen con código 0 (Next resuelve
  `@capabase/estructura/rutas/*` y `@capabase/estructura/marco`, los valores que pasa cada página calzan con los tipos de su
  módulo, y la lista de rutas del build incluye `/entrar`, `/precios`, `/avisos`, `/bienvenida` y `/configuracion/perfil`)
  · **Verifica:** los dos comandos y su salida (no es vitest: compila la app entera).
- **C14** · Dado `destinoTrasEntrar` de `capa_estructura_sass/src/comun/volver.ts` con `hrefInicio` = `"/inicio-prueba"` ·
  Cuando se llama con cada `volver` · Entonces devuelve `volver` tal cual para `"/avisos"` y
  `"/configuracion/plan?pago=confirmando"`, y devuelve `"/inicio-prueba"` para `undefined`, `null`, `""`, `["/avisos"]`,
  `"avisos"`, `"https://otro.ejemplo/x"`, `"//otro.ejemplo/x"`, `"/\\otro.ejemplo"` (barra y barra invertida),
  `"/\t/otro.ejemplo"` (con tabulación) y `"javascript:alert(1)"` (solo rutas relativas del mismo sitio; otra cosa se ignora)
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P1
  · **Verifica:** `capa_estructura_sass/src/comun/volver.test.ts` › «C14 · solo vuelve a rutas del mismo sitio» (`pnpm --filter @capabase/estructura test`)
- **C15** · Dado la portada del genérico · Cuando la prueba lee `app/page.tsx` · Entonces contiene `href="/entrar"` con el
  texto `Entrar` y `href="/crear-cuenta"` con el texto `Crear una cuenta`, y no contiene `AccessCard`, `api.login(` ni
  `api.register(`; y `components/app/access-card.tsx` no existe
  · **Respuesta:** `issue.md` §Respuestas RF-36 · P4
  · **Verifica:** `capausuario_nicho_generico/montaje.test.ts` › «C15 · la portada enlaza a entrar y crear cuenta»
- **C16** · Dado la portada del jurídico · Cuando la prueba lee `app/page.tsx` · Entonces contiene `href="/entrar"` con el
  texto `Entrar` y `href="/crear-cuenta"` con el texto `Crear la cuenta de mi estudio`; no contiene `AccessCard`,
  `api.login(` ni `api.register(`; y sigue conteniendo `id="acceso"` (destino del enlace «Acceder a mi espacio» de la
  cabecera) y `router.replace("/inicio")` (con sesión, entra directo)
  · **Respuesta:** `issue.md` §Respuestas RF-36 · P4
  · **Verifica:** `capausuario_nicho_juridico/montaje.test.ts` › «C16 · la portada enlaza a entrar y crear cuenta»
- **C17** · Dado el repo sin `capausuario_nicho_pruebamontaje` · Cuando se corre
  `node scripts/nuevo-nicho.mjs pruebamontaje "Producto de prueba" 3999` · Entonces sale con código 0 y la carpeta nueva
  tiene: `middleware.ts` con `sessionCookieName("pruebamontaje")`, sin `sessionCookieName("generico")` y con `/entrar`;
  `package.json` con `@capabase/estructura: workspace:*`; `next.config.ts` con `@capabase/estructura` en `transpilePackages`;
  `app/globals.css` con la línea `@source` de C3; los 14 archivos de página de C5; `<CampanaAvisos`, `<FranjaCuenta` y
  `<ListaBienvenida` en los mismos archivos que el genérico (C6, C7); y `app/page.tsx` con `href="/entrar"` y
  `href="/crear-cuenta"`. La prueba borra la carpeta al terminar, pase o falle
  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C17 · el nicho nuevo nace con todo montado» (runner de
  Node: `pnpm test` solo recorre los paquetes del workspace)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. Sin escrituras a la base ni a un orquestador; C17 escribe una carpeta temporal en la raíz del
  repo y la borra (si quedara, el glob `capausuario_nicho_*` del workspace la tomaría: la prueba la borra en `after`).
- **Riesgo de seguridad:** el `matcher` decide qué pantallas exigen cookie; abrir de más `/configuracion/*`, `/avisos` o
  `/bienvenida` las dejaría sin redirección (la API igual exige sesión); C9–C11 lo fijan. `volver` es un redirect abierto en
  potencia: el middleware lo arma solo con el camino de la propia petición, y la regla de C14 descarta toda ruta que no sea del
  mismo sitio; RF-36 debe usar esa función en Entrar (§3 NO). `/plataforma/**` queda fuera del redirect de usuario (S3). Para el
  revisor de seguridad: ninguna ruta nueva del handler; nada de `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado: alto** (contrato de riesgo y skill `stack-app`): `next.config.ts` (configuración del framework),
  `middleware.ts` (middleware de autenticación), `package.json` y `pnpm-lock.yaml`. Además medio por borrar
  `components/app/access-card.tsx`. Nunca auto-merge. Lo subiría aún más (o lo haría bloquear) tocar `railway.json` o
  `capabase_core/src/**`, que este requisito excluye.
- **Avisos para las specs hermanas** (rehechas con las mismas Respuestas): RF-36 · C28 (versión previa) pedía que
  `grep -nE '"/(entrar|crear-cuenta|acceso)'` sobre los `middleware.ts` no imprimiera nada; con la Respuesta RF-35 · P1 el
  middleware contiene `"/entrar"` como destino, así que la publicidad de esas rutas se mide con el `matcher` (C9, C10).
  INT-1 · C6 (versión previa) esperaba 307 a `/`; ahora es a `/entrar?volver=<ruta>` (C11). RF-36 tiene que leer `volver` y
  usar `destinoTrasEntrar` (§3 NO).
- **S1** · En este bloque los 14 módulos de `src/rutas/` llaman a `notFound()` de `next/navigation` y las 3 piezas de
  `src/marco/` devuelven `null`: RF-35 va en el bloque 1 (base) y sus pantallas y piezas se construyen en los bloques 2–8
  (`00-recepcion.md` §Bloques de la tanda). Ningún criterio prueba ese cuerpo provisorio.
- **S2** · Convención para RF-36…RF-42: cada pantalla se conecta llenando su módulo `capa_estructura_sass/src/rutas/<módulo>.tsx`
  (o, si su spec lo pide, importando otra pantalla de `@capabase/estructura` en el archivo de página: C5 acepta las dos) y cada
  pieza su archivo de `src/marco/`, sin cambiar el nombre exportado ni los valores que ya pasa el nicho. Fuente: Spec RF-35 y
  `issue.md` §Respuestas INT-1 · P1.
- **S3** · La sesión de operador usa otra cookie (`operadorCookieName`, `capabase_core/src/plataforma/operadores.ts:65`) y la
  valida la API (`capabase_core/src/api/handler.ts:354`); diseño §13.2 marca `/plataforma/**` con sesión «operador»; su
  redirección a `/plataforma/entrar` es de RF-41 (`issue.md` §Respuestas RF-35 · P2).
- **S4** · `/bienvenida` va fuera del grupo `(app)` (sin el marco del nicho) porque RF-37 pide «asistente a pantalla completa»;
  `/configuracion/*` y `/avisos` van dentro de `(app)` para mostrarse con la navegación del nicho (RF-35 «conservando su navegación»).
- **S5** · El genérico no tenía pruebas (sin `vitest` ni script `test`); se agregan con la versión del jurídico (`^5.1.2`).
  Las del jurídico siguen en `tests/`; las nuevas van co-ubicadas en la raíz de cada nicho (skill `spec-factory` §5).
- **S6** · Rótulos de los enlaces de la portada: los mismos que hoy usa la tarjeta de acceso de cada nicho (genérico «Entrar» y
  «Crear una cuenta», `components/app/access-card.tsx:114,124`; jurídico «Entrar» y «Crear la cuenta de mi estudio»,
  `app/page.tsx:184,192`). La Respuesta RF-36 · P4 no fija otro texto.
- **S7** · `volver` lleva el camino y la consulta de la petición (C12): la Respuesta RF-35 · P1 pide que la vuelta de Mercado
  Pago llegue a su pantalla, y esa vuelta trae `?pago=confirmando` (`capabase_core/src/api/handler.ts:141`).
- **S8** · Inicio y nuevo trabajo de cada nicho: `/dashboard` (`components/app/access-card.tsx:41`) e `/inicio`
  (`app/page.tsx:36`); `/nuevo` y `/operaciones/nueva` (Glob). `PackInfo` y `PackBranding` no los traen, así que los escribe el
  archivo de página del nicho (`issue.md` §Respuestas INT-1 · P1: «pasando solo valores del nicho»).

## 7. Preguntas abiertas
Ninguna. Las tres de la versión anterior (destino sin sesión, `/plataforma/**`, Privacidad) las contestó smorales-ia
(`issue.md` §Respuestas RF-35 · P1, P2 y P3) y están aplicadas en C5, C9–C12 y C14 y en §3 NO.

## 8. Fuera de la Spec
- El `railway.json` que copia `scripts/nuevo-nicho.mjs` sigue con `--filter capausuario_nicho_generico`: defecto previo
  medido en el código, no lo pide RF-35.
- La ayuda «Usuario de demostración» que la tarjeta de acceso del genérico mostraba en desarrollo
  (`components/app/access-card.tsx:128-145`) se va con la tarjeta; si Entrar la muestra lo decide la spec de RF-36.
