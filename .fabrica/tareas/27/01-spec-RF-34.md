# Spec · tarea 27 · RF-34 · Paquete de pantallas comunes `@capabase/estructura` (base del bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 (tanda, bloque 1 «paquete y montaje», RF-34)

## 1. Objetivo
Crear en `capa_estructura_sass/` el paquete del workspace `@capabase/estructura` con su stack y sus primitivas propias en
`src/ui/`, que usan solo las variables CSS de tema que fija la Spec. Así los dos nichos lo montan (RF-35) y cada uno
conserva su paleta, y los bloques de pantallas (RF-36 a RF-42) construyen sobre una base común sin copiar lo simulado de v0.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-34** (paquete, stack, primitivas en `src/ui/` con la lista cerrada de variables, fuente visual
  `capa_estructura_sass/v0/` adaptada y sin lo simulado, móvil a 375 px, textos RN-06). Sin ⚠ en el mapa.
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores de IA).
- **ADR-034** (pantallas comunes en `@capabase/estructura`, dibujadas en v0 y montadas por cada nicho).
- **ADR-045** (stack `radix-ui` estilo nova, sin `@base-ui/react` ni Next 16, sin `next-themes`; ningún término de rubro
  en la interfaz, con el `grep` en cero como evidencia).
- Issue #27, «Notas»: stack igual al de los nichos (Next 15.5, React 19.1, Tailwind 4, radix-ui estilo radix-nova),
  primitivas propias con las variables de tema, cero términos de rubro en el paquete.
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §13.1 (primitivas copiadas del estilo de los nichos; «tarjeta»
  entre ellas) y §13.3 (`v0/` no se compila ni se publica). `capa_estructura_sass/README.md` (fila `v0/`: fuera del
  workspace de pnpm). Si chocan con la Spec, gana la Spec.
- Código medido (FA-48): `capa_estructura_sass/` no tiene `src/` ni `package.json` (solo los `.md` y `v0/`); ningún archivo
  fuera de los documentos nombra `@capabase/estructura`; `pnpm-workspace.yaml` lista solo `capabase_core` y
  `capausuario_nicho_*`. Los nichos fijan `next` `15.5.29`, `react` y `react-dom` `19.1.0`
  (`capausuario_nicho_generico/package.json`) y mapean `@/*` a su propia raíz (`capausuario_nicho_generico/tsconfig.json`).
- RO: ninguna RO del brain aplica a este requisito.

## 3. Alcance
**SÍ**
- `capa_estructura_sass/` pasa a ser el paquete `@capabase/estructura` del workspace de pnpm (sin incluir `v0/`), con
  exportaciones `.` y `./ui`, scripts `test` y `typecheck`, y el lockfile al día.
- Dependencias del stack de RF-34 con las mismas versiones de Next y React que los nichos; `@capabase/core` del workspace
  (para los contenedores que llaman al SDK); `components.json` con el estilo `radix-nova`.
- 22 primitivas propias en `src/ui/`: las 21 que usa la fuente visual (`accordion`, `alert`, `alert-dialog`, `badge`,
  `button`, `checkbox`, `dialog`, `dropdown-menu`, `input`, `label`, `popover`, `progress`, `select`, `separator`, `sheet`,
  `skeleton`, `sonner`, `switch`, `table`, `tabs`, `textarea`, tomadas de `v0/*/components/ui/`) más `card` (diseño §13.1),
  exportadas desde `src/ui/index.ts` y desde la raíz del paquete.
- Las primitivas usan solo las variables de tema de RF-34 (`--background`, `--foreground`, `--primary`, `--muted`, `--card`,
  `--border`, `--destructive`, `--warning`, `--success`, `--radius`): ningún color fijo ni otra variable de color.
- Las primitivas no fijan anchos mayores a 375 px fuera de un punto de quiebre (móvil a 375 px sin desborde).
- Las primitivas interactivas llevan `"use client"`; el paquete importa por rutas relativas (nunca `@/` ni desde `v0/`).
- Guardas del paquete en sus pruebas: textos según RN-06, cero términos de rubro y nada de lo simulado de v0 en `src/`.

**NO**
- Montar el paquete en los nichos: su `package.json`, `transpilePackages`, `@source`, `matcher`, `<CampanaAvisos/>`,
  `<FranjaCuenta/>`, `<ListaBienvenida/>` y `scripts/nuevo-nicho.mjs` (→ RF-35, bloque 1 de esta tanda · Spec §1.9 RF-35).
- Pantallas, componentes por props y contenedores con el SDK (→ RF-36 a RF-42, bloques 2 a 8 de esta tanda · Spec §1.9).
  Tampoco se traen ahora `lib/tipos-estructura.ts`, `lib/formato.ts` ni `components/estructura/comun/*` de v0: los trae el
  bloque de pantallas que los use.
- La primitiva `input-otp` y la dependencia `input-otp`: no están en el stack que fija RF-34 (si la consola de RF-41 la
  necesita, lo dice su spec).
- Copiar `lib/mock.ts`, `app/demo/**`, temporizadores de demostración, `@vercel/analytics` o cualquier otra pieza del
  andamiaje de v0 que no sea una primitiva.
- Tocar `capa_estructura_sass/v0/**` (fuente visual, queda fuera del workspace), los `.md` de `capa_estructura_sass/`
  (incluido su `README.md`), `capabase_core/**` o cualquier archivo de los nichos.
- Una hoja de estilos de tema dentro del paquete, modo oscuro, `next-themes` o fuentes remotas: el tema lo pone cada nicho.
- Refactorizar las primitivas que ya tienen los nichos en `components/ui/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `pnpm-workspace.yaml` | modificar | agrega la entrada `capa_estructura_sass` (sin `v0/`) |
| `pnpm-lock.yaml` | modificar | lo regenera `pnpm install` al sumar el paquete y sus dependencias |
| `capa_estructura_sass/package.json` | crear | `@capabase/estructura`: exportaciones, scripts, dependencias (C1, C2) |
| `capa_estructura_sass/tsconfig.json` | crear | typecheck solo de `src/`, JSX para React 19 |
| `capa_estructura_sass/vitest.config.ts` | crear | si hace falta para JSX en las pruebas (entorno node) |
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
| `capa_estructura_sass/src/ui/primitivas.test.tsx` | crear | pruebas de C5 a C11 |
| `capa_estructura_sass/src/paquete.test.ts` | crear | pruebas de C1, C2, C3 y C12 a C15 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Las pruebas corren con `pnpm --filter @capabase/estructura test`.
«Archivos de `src/`» = los `*.ts` y `*.tsx` bajo `capa_estructura_sass/src/`, **sin** los `*.test.ts` ni `*.test.tsx`;
«archivos de `src/ui/`», lo mismo bajo `capa_estructura_sass/src/ui/`.

- **C1** · Dado `capa_estructura_sass/package.json` · Cuando la prueba lo lee como JSON · Entonces `name` es
  `@capabase/estructura`, `exports["."]` es `./src/index.ts`, `exports["./ui"]` es `./src/ui/index.ts`,
  `scripts.test` es `vitest run` y `scripts.typecheck` es `tsc --noEmit`
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C1 · nombre, exportaciones y scripts del paquete»
- **C2** · Dado el mismo `package.json` y `capausuario_nicho_generico/package.json` · Cuando la prueba junta
  `dependencies`, `peerDependencies` y `devDependencies` del paquete · Entonces `next` es igual al `next` del nicho
  (`15.5.29`), `react` y `react-dom` son iguales a los del nicho (`19.1.0`), existen `radix-ui`, `lucide-react` y `sonner`,
  `tailwindcss` empieza con `^4` o `4`, `@capabase/core` es `workspace:*`, y no aparecen `@base-ui/react` ni `next-themes`;
  además `capa_estructura_sass/components.json` tiene `"style": "radix-nova"`
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C2 · stack igual al de los nichos y estilo radix-nova»
- **C3** · Dado `pnpm-workspace.yaml` · Cuando la prueba lee su lista `packages` · Entonces contiene la entrada
  `capa_estructura_sass` y ninguna entrada empieza con `capa_estructura_sass/` (la carpeta `v0/` queda fuera)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C3 · el paquete está en el workspace y v0 no» ·
  y, en la raíz, `pnpm install --frozen-lockfile` termina con código 0 (el lockfile está al día con el paquete nuevo)
- **C4** · Dado el paquete instalado · Cuando se corre `pnpm --filter @capabase/estructura typecheck` · Entonces termina
  con código 0, y `grep -c "v0" capa_estructura_sass/tsconfig.json` imprime `0` (el typecheck no cubre la fuente visual)
  · **Verifica:** los dos comandos y su salida (no es vitest: es el typecheck del gate)
- **C5** · Dado `capa_estructura_sass/src/ui/index.ts` · Cuando la prueba lo importa · Entonces exporta como función o
  componente cada uno de estos 22 nombres: `Accordion`, `Alert`, `AlertDialog`, `Badge`, `Button`, `Card`, `Checkbox`,
  `Dialog`, `DropdownMenu`, `Input`, `Label`, `Popover`, `Progress`, `Select`, `Separator`, `Sheet`, `Skeleton`, `Toaster`,
  `Switch`, `Table`, `Tabs`, `Textarea`; y `capa_estructura_sass/src/index.ts` también exporta esos 22 nombres
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C5 · las 22 primitivas se exportan desde ui y desde la raíz»
- **C6** · Dado el entorno node de vitest · Cuando la prueba pasa por `renderToStaticMarkup` (de `react-dom/server`)
  `<Button>Guardar</Button>`, `<Input />`, `<Textarea />`, `<Label>Correo</Label>`, `<Table>` con una fila, `<Alert>`,
  `<Badge>`, `<Card>`, `<Progress value={40} />`, `<Separator />` y `<Skeleton />` · Entonces ninguno lanza error, cada
  salida no está vacía, y las de `Button`, `Input`, `Textarea`, `Label` y `Table` contienen `<button`, `<input`,
  `<textarea`, `<label` y `<table` respectivamente
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C6 · las primitivas sin portal se dibujan en el servidor»
- **C7** · Dado `<Button disabled>Guardando…</Button>` · Cuando se dibuja con `renderToStaticMarkup` · Entonces la salida
  contiene el atributo `disabled` y el texto «Guardando…» (la primitiva sostiene el botón deshabilitado en vuelo de las
  pantallas)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C7 · el botón deshabilitado conserva su texto»
- **C8** · Dado cada archivo de `src/ui/` que importa de `radix-ui` algo distinto de `Slot`, o que importa de `sonner` ·
  Cuando la prueba lee su primera línea no vacía · Entonces es `"use client"` o `'use client'` (con o sin `;`)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C8 · las primitivas interactivas son de cliente»
- **C9** · Dado cada archivo de `src/ui/` · Cuando la prueba lo pasa por el verificador de colores · Entonces no hay
  ninguna de estas apariciones:
  (a) un color literal: `#` seguido de 3 a 8 dígitos hexadecimales, `rgb(`, `rgba(`, `hsl(`, `hsla(`, `oklch(` u `oklab(`;
  (b) una utilidad de color de Tailwind (prefijo `bg`, `text`, `border` y sus lados, `ring`, `ring-offset`, `outline`,
  `fill`, `stroke`, `from`, `via`, `to`, `divide`, `placeholder`, `caret`, `accent`, `shadow` o `decoration`, con o sin
  variantes delante y con o sin `/NN` detrás) cuyo color sea `white`, `black` o un tono de la paleta de Tailwind
  (`slate`, `gray`, `zinc`, `neutral`, `stone`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`,
  `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose` seguido de `-<número>`);
  (c) esa misma utilidad, o `var(--<nombre>)`, o `(--<nombre>)`, con un nombre entero de esta lista cerrada de variables
  de tema que RF-34 no permite: `primary-foreground`, `card-foreground`, `popover`, `popover-foreground`, `secondary`,
  `secondary-foreground`, `muted-foreground`, `accent`, `accent-foreground`, `destructive-foreground`, `input`, `ring`,
  `warning-foreground`, `warning-surface`, `warning-soft`, `success-foreground`, `success-surface`, `success-soft`,
  `sidebar` y todo `sidebar-*`, `ink`, `ink-foreground`, `brand`, `brand-foreground`, `link`, `gold`, `gold-soft`,
  `gold-ink`, `danger`, `danger-soft`, `paper`, `paper-foreground`
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C9 · las primitivas usan solo las variables de tema de RF-34»
- **C10** · Dado el texto de ejemplo `className="bg-white text-primary-foreground ring-ring/50 border-[#e3e0d8] text-red-600"`
  · Cuando se pasa al mismo verificador de C9 · Entonces devuelve exactamente cinco apariciones: `bg-white`,
  `text-primary-foreground`, `ring-ring/50`, `#e3e0d8` y `text-red-600`; y con el texto
  `className="bg-primary text-background ring-offset-background rounded-lg ring-2"` devuelve cero (camino de error del
  guarda: una violación se detecta y lo permitido no se marca)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C10 · el verificador de colores marca lo prohibido y deja pasar lo permitido»
- **C11** · Dado cada archivo de `src/ui/` · Cuando la prueba busca clases de ancho sin prefijo de punto de quiebre
  (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`) · Entonces no hay ninguna `w-[Npx]` ni `min-w-[Npx]` con N > 375, ninguna
  `w-[Nrem]` ni `min-w-[Nrem]` con N × 16 > 375, y ninguna `w-N` ni `min-w-N` de la escala con N × 4 > 375 (N ≥ 94)
  · **Verifica:** `capa_estructura_sass/src/ui/primitivas.test.tsx` › «C11 · ninguna primitiva fija un ancho mayor a 375 px en móvil»
- **C12** · Dado cada archivo de `src/` · Cuando la prueba lo recorre · Entonces no contiene `¡`, ni un `!` precedido de
  una letra o un número y seguido (con espacios opcionales) de `"`, `'`, `` ` `` o `<`, ni (sin distinguir mayúsculas,
  como palabra entera) `OpenAI`, `GPT`, `ChatGPT`, `Claude`, `Anthropic`, `Gemini`, `Mistral`, `Llama`, `Copilot` o
  `DeepSeek` (RN-06)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C12 · textos del paquete según RN-06»
- **C13** · Dado cada archivo de `src/` · Cuando la prueba busca, sin distinguir mayúsculas, `jur[ií]dic`, `\blegal`,
  `abogad`, `tribunal`, `demanda`, `notar[ií]`, `m[ée]dic`, `paciente`, `cl[ií]nic`, `inmobiliari` y `arriendo` ·
  Entonces hay cero coincidencias (cero términos de rubro en el paquete, ADR-045)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C13 · cero términos de rubro en el paquete»
- **C14** · Dado el árbol de `capa_estructura_sass/src/` · Cuando la prueba lo recorre · Entonces ninguna ruta contiene
  `mock` ni un segmento `demo`, ningún archivo de `src/` tiene un `import` o `require` cuyo especificador contenga
  `mock`, y ningún archivo de `src/ui/` contiene `setTimeout(` ni `setInterval(` (nada de lo simulado de v0)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C14 · nada de lo simulado de v0 en el paquete»
- **C15** · Dado cada archivo de `src/` · Cuando la prueba lee sus especificadores de `import` y `export … from` ·
  Entonces ninguno empieza con `@/` ni contiene `v0/` (los nichos mapean `@/*` a su propia raíz, y `v0/` no se publica)
  · **Verifica:** `capa_estructura_sass/src/paquete.test.ts` › «C15 · el paquete importa por rutas relativas y nunca desde v0»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras a la base ni al orquestador; el paquete no llama al SDK en este bloque.
- **Riesgo de seguridad:** bajo. Ningún secreto ni variable de entorno; `v0/*/lib/mock.ts` tiene datos ficticios y no se
  copia (C14).
- **Nivel esperado: alto** (nunca auto-merge). Lo suben `pnpm-workspace.yaml`, `pnpm-lock.yaml`,
  `capa_estructura_sass/package.json` (`**/package.json`), `capa_estructura_sass/tsconfig.json` (`tsconfig*.json`) y
  `capa_estructura_sass/vitest.config.ts` (`vitest.config.*`), según la tabla de `scripts/fabrica/riesgo.mjs`. Las 22
  primitivas pasan de 400 líneas de código (medio), sin cambiar el máximo. Tocar `capabase_core/**` no está previsto:
  sería hallazgo de alcance.
- **No aplica aquí:** mensajes canónicos de error y Regla D en una mutación: el bloque no tiene acciones ni llamadas al
  servidor. El sostén del botón deshabilitado queda en C7; el gerundio y el reset son de cada pantalla. El camino de error
  de este bloque es el del guarda de colores (C10).
- **Supuesto S1** · La lista de variables de RF-34 es cerrada: las primitivas no usan las parejas `-foreground`, `--input`,
  `--ring`, `--popover`, `--accent` ni `--secondary` (C9). Fuente: Spec RF-34, «usan solo las variables CSS de tema (…)».
  Respaldo medido: las 10 variables de la lista están declaradas y mapeadas a `--color-*` en los dos
  `capausuario_nicho_*/app/globals.css`; `--destructive-foreground` no existe en ninguno y `--warning-foreground` y
  `--success-foreground` no existen en el jurídico, así que una primitiva que las use (como `v0/acceso/components/ui/button.tsx`
  en su variante `destructive`) quedaría sin color en un nicho. Texto sobre `--primary` o `--destructive`: `text-background`
  o `text-card`; texto atenuado: `text-foreground/NN`.
- **Supuesto S2** · El juego de primitivas es la unión de `v0/*/components/ui/` (21 sin `input-otp`) más `card`. Fuente:
  RF-34 («la fuente visual es `capa_estructura_sass/v0/`») y diseño §13.1 («botón, campo, tarjeta, tabla, diálogo,
  pestañas, insignia…»). «Campo» lo cubren `input` y `label`; «franja» es `<FranjaCuenta/>` de RF-40, no una primitiva.
  Los bloques siguientes pueden sumar primitivas a `src/ui/`: les rigen C8, C9 y C11.
- **Supuesto S3** · Las pruebas corren en el entorno node de vitest con `react-dom/server`, sin jsdom ni Testing Library:
  no se suman dependencias de pruebas aparte de `vitest`. Fuente: el núcleo y el jurídico ya prueban con `vitest`
  (`capabase_core/package.json`, `capausuario_nicho_juridico/package.json`).
- **Supuesto S4** · La lista de C13 es la prueba mínima de «cero términos de rubro»: sale de «nada legal, médico,
  inmobiliario» (`capa_estructura_sass/04-prompts-v0.md` §1, «TEXTOS OBLIGATORIOS») y del vocabulario del nicho jurídico.
  ADR-045 no trae una lista; si el responsable quiere otra, se cambia en la prueba.
- **Supuesto S5** · En la nube hay red para `pnpm install` (FA-138) y así se regenera `pnpm-lock.yaml`; un lockfile hecho
  a mano no pasa C3.
- **Aviso para RF-35:** al montar el paquete, cada nicho tiene que tener mapeadas en su `@theme` las 10 variables de
  RF-34 (hoy las tiene) y sumar `@source` hacia `capa_estructura_sass/src`; sin eso las clases de las primitivas no se generan.

## 7. Preguntas abiertas
- P1 · ¿La lista de variables de RF-34 es cerrada (solo esas 10) o incluye sus parejas `-foreground`, `--input` y
  `--ring` que trae el prompt base de v0? · **Bloquea:** no · **Se resuelve con:** Spec RF-34 (la lista literal después de
  «solo»; esta spec la toma cerrada, S1). Si el responsable la amplía, cambia la Spec y la lista de C9 (c).

## 8. Fuera de la Spec
- «Teclado accesible» y «mensajes literales, estado de carga en cada acción y errores del núcleo tal como vienen»
  (diseño §13.1): RF-34 no los nombra; lo primero lo mira el revisor de UI y lo demás es de las pantallas (RF-36 a RF-42).
- «Capturas del robot de la fábrica a 375 px y de escritorio» (plan §4 «Tanda C · Sale con»): evidencia del PR, no un
  criterio de este requisito; el ancho de las primitivas se mide en C11.
- Actualizar `capa_estructura_sass/README.md` («Hoy esta carpeta tiene el diseño y el plan»): ningún requisito lo pide.
