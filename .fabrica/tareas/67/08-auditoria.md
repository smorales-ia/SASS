VEREDICTO: FALLA

INTEGRACIÓN: FALLA

# Auditoría ciega · tarea 67 · modo tanda · vuelta 2

Auditor ciego (DF-007, etapa 8; modo tanda DF-041 · DF-043). Leí solo las diez specs (`01-spec-RF-43/44/76/77/78/79/80/81/82.md`,
`01-spec-INT-1.md`), `factory.config.json`, `CLAUDE.md`, las skills de proyecto y `referencia.md` / `auditor-tanda.md`.
Diff medido: `git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` (123 archivos, +15 707 / −524) sobre la
cabeza `2ed0e02` de `fabrica/67-carpeta-cliente-cola-nocturna`.

**Causa única de las dos líneas en FALLA:** el criterio estándar CE1 (alcance) sale `FALLA` en `node scripts/fabrica/alcance.mjs
verificar 67`: tres archivos del diff no están en la tabla «Archivos a tocar» de ninguna de las once specs. Los tres son coherentes con
el alcance SÍ de RF-80 y RF-44 (ver «FAIL»), pero la regla es «un CE en FALLA es FAIL» y la línea de integración mira también el alcance.
Todo lo demás —los 256 criterios de las specs, las cuatro clases de integración, las reglas duras y el gate completo medido por mí— está OK.

## Criterios estándar (salida literal de `node scripts/fabrica/alcance.mjs verificar 67`)

```
CE1 FALLA · archivos fuera de la tabla «Archivos a tocar» (de las 11 specs de la tanda): capa_estructura_sass/src/plataforma/contenedor.tsx, capa_estructura_sass/src/plataforma/controlador.ts, capabase_core/test/tareas-resumen-mensual.test.ts
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: FALLA
```

| Criterio | OK / FAIL | Evidencia |
|---|---|---|
| CE1 | **FAIL** | los tres archivos de arriba; sus diffs en «FAIL» |
| CE2 | OK | salida literal de arriba |
| CE3 | OK | salida literal de arriba; `pnpm brain:check` medido por mí: exit 0 (11 avisos `[tamano]` en `.claude/agents/*.md`, archivos que el diff no toca) |
| CE4 | No aplica | el diff no toca `plantillas/produccion/**` (`git diff --name-status`: ningún archivo bajo esa ruta) |

## Gate medido por mí (cabeza de la tanda, una sola vez; `test -d node_modules` ya existía)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | exit 0 · `tsc --noEmit` Done en los 4 paquetes |
| `TZ=UTC pnpm test` | exit 0 · capabase_core 123 archivos / 1462 tests · capa_estructura_sass 64 / 336 · nicho genérico 6 / 14 · nicho jurídico 43 / 172, todos en verde |
| `pnpm lint` | exit 0 · 0 errores, 7 warnings (`no-unused-vars` en tests del nicho jurídico, p. ej. `tests/envio-notaria.test.ts:57:33 '_m'`) |
| `pnpm test:hooks` | exit 0 · `# tests 1049 · # pass 1022 · # fail 0` |
| `pnpm brain:check` | exit 0 (ver CE3) |
| `pnpm spec:check` | exit 0 · «126 archivos revisados · 0 errores · 0 avisos», mapa al día |
| `pnpm build` | exit 0 · `capabase_core build: Done`, nicho genérico «Compiled successfully in 7.1s», nicho jurídico «Compiled successfully in 10.4s» |

Ningún `it.only`, `describe.only`, `.skip` ni `.todo` agregado en los tests del diff (grep sobre las líneas `+`: 0 y 0).

## Criterios por RF (`<RF> · Cn → OK/FAIL → evidencia`)

Cada «Verifica» de las specs nombra un `it(...)`; comprobé que existe con ese nombre en el archivo indicado (línea) y que la suite
entera corre en verde con `TZ=UTC pnpm test` (arriba). Los criterios que se miden con un comando llevan el comando y su salida.

### RF-43 · Flow (bloque 6)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-43 · C1 | OK | `capabase_core/test/cobro-flow.test.ts:284` `probarContrato("RF-43 · Flow", armarArnes())` + `:287` «C1 · la batería de contrato trae sus seis casos…» (`casosContrato` → 6) |
| RF-43 · C2–C14 | OK | `cobro-flow.test.ts` › `:294` C2 · `:307` C3 · `:324` C4 · `:359` C5 · `:372` C6 · `:381` C7 · `:396` C8 · `:406` C9 · `:417` C10 · `:458` C11 · `:468` C12 · `:489` C13 · `:503` C14 |
| RF-43 · C15 | OK | `capabase_core/test/cobro-contrato.test.ts:281` «RF-43 · C15 · la batería exime de reanudar a quien declara que no puede»; los casos vigentes (`:192`–`:270`, `:314`) siguen |
| RF-43 · C16–C18 | OK | `cobro-flow.test.ts` › `:515` C16 · `:576` C17 · `:597` C18 |
| RF-43 · C19–C20 | OK | `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx:673` «RF-43 · C19 · con Flow no se ofrece reanudar» · `:691` «RF-43 · C20 · el diálogo de cancelar avisa…» (describe nuevo `:668`) |
| RF-43 · C21 | OK | `git diff origin/dev...HEAD --stat -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` → salida vacía |

### RF-44 · Lemon Squeezy (bloque 7)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-44 · C1 | OK | `capabase_core/test/cobro-lemonsqueezy.test.ts:238` |
| RF-44 · C2 | OK | `cobro-lemonsqueezy.test.ts:235` `probarContrato("RF-44 · Lemon Squeezy", armarArnes())` + `:257` C2 |
| RF-44 · C3–C10 | OK | `cobro-lemonsqueezy.test.ts` › `:263` C3 · `:284` C4 · `:306` C5 · `:319` C6 · `:332` C7 · `:342` C8 · `:369` C9 · `:383` C10 |
| RF-44 · C4 (grep) | OK | `grep -n timingSafeEqual capabase_core/src/cobro/lemonsqueezy.ts` → `:27` import · `:267` comparación de la firma |
| RF-44 · C11 | OK | `capabase_core/test/cobro-contrato-moneda.test.ts:125`; `cobro-mercadopago.test.ts` y `cobro-contrato.test.ts` dentro del `pnpm test` verde |
| RF-44 · C12–C20 | OK | `capabase_core/test/cobro-usd.test.ts` › `:122` C12 · `:143` C13 · `:173` C14 · `:217` C15 · `:232` C16 · `:258` C17 · `:288` C18 · `:308` C19 · `:341` C20 |
| RF-44 · C21–C24 | OK | `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` › `:45` C21 · `:60` C22 · `:81` C23 · `:94` C24 |
| RF-44 · C25, C28, C29 | OK | `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx` › `:70` C25 · `:94` C28 · `:101` C29 |
| RF-44 · C26–C27 | OK | `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx` › `:81` C26 · `:111` C27 |
| RF-44 · C30 | OK | mismo comando de RF-43 · C21 → salida vacía |

### RF-76 · Volver a depositar en la carpeta (bloque 2)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-76 · C1–C10 | OK | `capabase_core/test/carpeta-volver-a-guardar.test.ts` › `:53` C1 · `:64` C2 · `:71` C3 · `:84` C4 · `:100` C5 · `:112` C6 · `:122` C7 · `:146` C8 · `:174` C9 · `:201` C10 |
| RF-76 · C8 (matriz) | OK | `capabase_core/test/aislamiento.test.ts` caso `ajeno` de `POST jobs/:id/outputs/:salida/folder` (diff: `{ clave: "POST jobs/:id/outputs/:salida/folder", tipo: "ajeno", … }`) y `solo-lectura.test.ts:223` en la tabla |
| RF-76 · C11–C14 | OK | `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` › `:38` C11 · `:52` C12 · `:69` C13 · `:83` C14 |
| RF-76 · C15 | OK | `grep -nE "CarpetaPendiente\|puedeEditar=\{canEdit\}" 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx'` → `:7` import desde `@capabase/estructura/marco` · `:257` `<CarpetaPendiente job={job} puedeEditar={canEdit} onJob={onJob} />` |
| RF-76 · C16 | OK | `grep -nE "NO_SE_PUDO_GUARDAR_EN_CARPETA\|folderCopyError" …/insumos/page.tsx` → `:6` import de `@capabase/core/client` · `:273`, `:275`; `grep -c "No se pudo guardar en la carpeta"` → `0` |
| RF-76 · C17 | OK | `carpeta-volver-a-guardar.test.ts:209` «C17 · RF-76 no suma tareas» |
| RF-76 · C18–C19 | OK | `carpeta-volver-a-guardar.test.ts` › `:215` C18 · `:230` C19 |

### RF-77 · Carpeta del cliente (bloque 2)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-77 · C1–C6 | OK | `capabase_core/test/carpeta-contrato.test.ts` › `:592` C1 · `:616` C2 · `:634` C3 · `:645` C4 · `:657` C5 · `:666` C6; la batería corre `interna()` (`:576`, `LocalStorage` temporal) y `externa("onedrive" \| "google_drive")` (`:560`, `fetch` simulado) |
| RF-77 · C7–C14 | OK | `capabase_core/test/carpeta-conexion.test.ts` › `:20` C7 · `:29` C8 · `:50` C9 · `:61` C10 · `:81` C11 · `:104` C12 · `:127` C13 · `:140` C14 |
| RF-77 · C11 (matriz) | OK (desvío de forma) | las cuatro rutas en `CON_SESION` y sus casos `propio` en `aislamiento.test.ts` (diff: `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta`, `DELETE carpeta`; conexión de A sembrada con «MARCA-CARPETA-DE-A» en la foto); `POR_EMPRESA` suma `conexiones_carpeta`. No existe `test/aislamiento/casos-carpeta.ts` (§4): los casos viven dentro de `aislamiento.test.ts` |
| RF-77 · C15–C18, C20 | OK | `capabase_core/test/carpeta-entrega.test.ts` › `:28` C15 · `:39` C16 · `:54` C17 · `:71` C18 · `:92` C20 |
| RF-77 · C19, C30–C34 | OK | `capabase_core/test/carpeta-borrado.test.ts` › `:55` C19 · `:66` C30 · `:79` C31 · `:101` C32 · `:116` C33 · `:138` C34 |
| RF-77 · C21–C24 | OK | `capa_estructura_sass/src/componentes/configuracion/seccion-carpeta.test.tsx` › `:58` C21 · `:76` C22 · `:108` C23 · `:145` C24 |
| RF-77 · C25 | OK | `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx:291` «C25 · la sección solo para un admin» |
| RF-77 · C26 | OK | `git diff origin/dev...HEAD -- 'capabase_core/package.json' 'capa_estructura_sass/package.json' 'pnpm-lock.yaml' ':(exclude).fabrica'` → vacío (incluido en el comando de arriba) |
| RF-77 · C27–C29 | OK | `carpeta-contrato.test.ts` › `:680` C27 · `:703` C28 · `:716` C29 |
| RF-77 · C35 | OK | `capausuario_nicho_juridico/lib/retencion.test.ts:86` «RF-77 · C35 · la política dice qué se borra en la carpeta externa»; `legal.ts` 1 línea cambiada; C19/C20/C23 (`:37`, `:65`, `:72`) siguen |
| RF-77 · README (§4) | OK | `capabase_core/README.md:61-69` nombra `CAPABASE_CLAVE_CIFRADO`, `CARPETA_ONEDRIVE_CLIENT_ID/SECRET`, `CARPETA_GOOGLE_CLIENT_ID/SECRET` y el interruptor |

### RF-78 · Carpeta vigilada (bloque 3)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-78 · C1–C17 | OK | `capabase_core/test/carpeta-vigilada.test.ts` › `:247` C1 · `:261` C2 · `:279` C3 · `:297` C4 · `:307` C5 · `:321` C6 · `:343` C7 · `:356` C8 · `:387` C9 · `:417` C10 · `:452` C11 · `:468` C12 · `:494` C13 · `:541` C14 · `:558` C15 · `:585` C16 · `:624` C17 |
| RF-78 · C18–C20, C26 | OK | `pagina-empresa.test.tsx` › `:346` C18 · `:369` C19 · `:386` C20 · `:403` C26 |
| RF-78 · C21 | OK | `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx:147` «C21 · rótulo del aviso de la carpeta vigilada» |
| RF-78 · C22 | OK | `git diff origin/dev...HEAD -U0 -- capabase_core/src/api ':(exclude).fabrica' \| grep -E '^\+' \| grep -ci vigilad` → `0`; el diff de `package.json`/lockfile (arriba) → vacío |
| RF-78 · C23–C25 | OK | `carpeta-vigilada.test.ts` › `:640` C23 · `:678` C24 · `:703` C25 |

### RF-79 · Cola persistente (bloque 1)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-79 · C1–C7 | OK | `capabase_core/test/cola.test.ts` › `:76` C1 · `:88` C2 · `:110` C3 · `:126` C4 · `:149` C5 · `:173` C6 · `:188` C7 |
| RF-79 · C8–C18 | OK | `capabase_core/test/cola-motor.test.ts` › `:171` C8 · `:197` C9 · `:205` C10 · `:213` C11 · `:227` C12 · `:244` C13 · `:264` C14 · `:280` C15 · `:301` C16 · `:336` C17 · `:353` C18 |
| RF-79 · C9 (grep propio) | OK | `grep -c "createLimiter(\|this.launch(" capabase_core/src/engine/capabase.ts` → `0`; `grep -c '"leer_cierre"\|"generar_cierre"'` → `7` |
| RF-79 · C19 | OK | `pnpm test` verde en `@capabase/core` (1462) y `capausuario_nicho_juridico` (172) |
| RF-79 · §4 diseño | OK | `capa_estructura_sass/01-diseno-construccion.md:104` fila `cola_trabajos` |

### RF-80 · Trabajo nocturno (bloque 4)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-80 · C1–C17, C27 | OK | `capabase_core/test/trabajo-nocturno.test.ts` › `:222` C1 · `:243` C2 · `:274` C3 · `:287` C4 · `:302` C5 · `:316` C6 · `:346` C7 · `:367` C8 · `:380` C9 · `:400` C10 · `:426` C11 · `:455` C12 · `:470` C13 · `:487` C14 · `:499` C15 · `:522` C16 · `:557` C17 · `:586` C27 |
| RF-80 · C18 | OK | `capausuario_nicho_juridico/lib/pack-noche.test.ts:20` |
| RF-80 · C19–C22 | OK | `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › `:68` C19 · `:89` C20 · `:107` C21 · `:125` C22 |
| RF-80 · C23 | OK | `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx:80` |
| RF-80 · C24 | OK | `capausuario_nicho_juridico/components/app/document-preview.test.tsx:35` |
| RF-80 · C25 | OK | `grep -c ResultadoNoche …/inicio/page.tsx` → 2 · `grep -c ParaLaNoche …/operaciones/page.tsx` → 3 · `grep -c BORRADOR_SIN_REVISAR …/revision/page.tsx` → 4 · `git diff … revision/page.tsx \| grep -c '^+.*outputUrl'` → 0 |
| RF-80 · C26 | OK | `pagina-avisos.test.tsx:161` «C26 · rótulo del resultado de la noche» |

### RF-81 · Envío a la notaría (bloque 5)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-81 · C1–C14 | OK | `capabase_core/test/envio-documento.test.ts` › `:177` C1 · `:199` C2 · `:213` C3 · `:222` C4 · `:238` C5 · `:266` C6 · `:277` C7 · `:286` C8 · `:304` C9 · `:312` C10 · `:322` C11 · `:331` C12 · `:344` C13 · `:367` C14 |
| RF-81 · C15–C17 | OK | `capabase_core/test/correo.test.ts` › `:350` «RF-81 · C15 · brevo con adjunto» · `:361` C16 · `:370` C17 |
| RF-81 · C18 | OK (desvío de forma) | `GET/POST jobs/:id/send` en `RUTAS` (`rutas.ts`, `emp(...)`) y en `CON_SESION`, con casos `ajeno` en `aislamiento.test.ts` (diff: «#67 RF-81 · C18 … el candado del probador no deja escribir `casos-envio.ts`»); `aislamiento.test.ts` verde. No existe `test/aislamiento/casos-envio.ts` (§4) |
| RF-81 · C19 | OK | `solo-lectura.test.ts:225` `POST jobs/:id/send` en la tabla · `:247` `toHaveLength(43)` · `:267` lo exige en `claves`; suite verde |
| RF-81 · C20–C21 | OK | `capausuario_nicho_juridico/tests/envio-notaria.test.ts` › `:39` C20 · `:53` C21; `tests/mantenedores-completos.test.ts:49` «C10 · mantenedores del nicho» sigue |
| RF-81 · C22 | OK | `envio-documento.test.ts:384` y `rg -n -i 'notar\|escritura\|mutuari\|conservador\|abogad' capabase_core/src/engine/envio.ts` → sin salida |
| RF-81 · C23 | OK | `rg 'Enviar a la notaría\|prepareSend\|canEdit' enviar-documento.tsx` → `:30`, `:31`, `:57`, `:59` (`canEdit && conEnvio && job.status === "generada"`), `:60`; `rg enviar-documento …/operaciones/[id]/page.tsx` → `:17` |
| RF-81 · C24 | OK | los nueve patrones con ≥1 coincidencia en `enviar-documento.tsx` (AlertDialog 23 · Select 10 · Textarea 2 · Texto del correo 1 · Responder a 1 · Remitente 1 · Adjunto 1 · No hay notarías con correo 2 · /mantenedores 1) |
| RF-81 · C25 | OK | los cinco patrones (Enviando… 1 · Correo enviado a la notaría. 1 · api.getJob( 1 · errorMessage 4 · disabled= 4) |
| RF-81 · C26 | OK | `Enviada a` 2 · `envios` 2; `git diff … enviar-documento.tsx \| grep -cE 'w-\[\d+px\]\|…colores fijos'` → 0 |

### RF-82 · Correcciones que se repiten (bloque 5)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-82 · C1–C10 | OK | `capabase_core/test/equivalencias.test.ts` › `:198` C1 · `:215` C2 · `:257` C3 · `:289` C4 · `:304` C5 · `:327` C6 · `:340` C7 · `:353` C8 · `:368` C9 · `:393` C10 |
| RF-82 · C11 | OK (desvío de forma) | las cinco rutas en `RUTAS` y `CON_SESION`; `POR_EMPRESA` suma `equivalencias`; casos `propio` (dos `GET`) y `ajeno` (accept, dismiss, DELETE) con propuesta y aceptada de A sembradas («MARCA-LEIDO-DE-A»); `aislamiento.test.ts` «RF-82 · C11 · A ve su equivalencia aceptada y B no». No existe `test/aislamiento/casos-equivalencias.ts` (§4) |
| RF-82 · C12 | OK | `solo-lectura.test.ts:227-229` las tres rutas · `:235` `GRUPOS` con `equivalences` · `:247` `toHaveLength(43)` |
| RF-82 · C13–C14 | OK | `equivalencias.test.ts` › `:434` C13 · `:446` C14; `rg -n -i '…\|profesi\|avalu\|avalú' capabase_core/src/engine/equivalencias.ts` → sin salida |
| RF-82 · C15–C16 | OK | `capausuario_nicho_juridico/tests/equivalencias.test.ts` › `:34` C15 · `:49` C16 |
| RF-82 · C17 | OK | `field-row.tsx:86` `case "equivalence":` · `:95` «Equivalencia de la empresa» · `:238` «Se leyó «…» y se aplicó la equivalencia de la empresa.» |
| RF-82 · C18 | OK | los seis patrones en `equivalence-proposals.tsx` (1 cada uno); `revision/page.tsx:21` importa `equivalence-proposals` |
| RF-82 · C19 | OK | los nueve patrones (Guardando… 1 · Descartando… 1 · Equivalencia guardada… 1 · Propuesta descartada. 1 · acceptEquivalence 1 · dismissEquivalence 1 · errorMessage 2 · Alert 4 · disabled= 2) |
| RF-82 · C20 | OK | `flex-wrap` 1 · `break-words` 2; colores fijos agregados en `equivalence-proposals.tsx` + `field-row.tsx` → 0 |
| RF-82 · C21 | OK | `client.ts:380-388` las cinco funciones contra `/equivalences…`; `rg -c equivalences capabase_core/docs/CONTRATO-UI.md` → 5 |
| RF-82 · C22–C25 | OK | `equivalencias.test.ts` › `:452` C22 · `:464` C23 · `:483` C24 · `:502` C25 |
| RF-82 · C26 | OK | los siete patrones en `equivalencias-guardadas.tsx` (Equivalencias guardadas 1 · No hay equivalencias guardadas. 1 · Valor leído 1 · Valor nuevo 1 · savedEquivalences 1 · errorMessage 3 · Alert 32) |
| RF-82 · C27 | OK | los ocho patrones (AlertDialog 25 · Quitar 9 · Quitando… 2 · Se dejará de aplicar… 1 · Cancelar 1 · removeEquivalence 1 · canEdit 2 · disabled= 2) |
| RF-82 · C28 | OK | `configuracion/documentos/page.tsx:13` import; el diff monta `<EquivalenciasGuardadas />` después de `</form>` dentro de un `div` contenedor; `flex-wrap` 2 · `break-words` 1; colores fijos → 0 |

### INT-1 · Integración (bloque 8)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| INT-1 · C1–C7 | OK | `capabase_core/test/integracion-cierre5.test.ts` › `:291` C1 · `:322` C2 · `:368` C3 · `:419` C4 · `:458` C5 · `:521` C6 · `:555` C7 |
| INT-1 · C8, C9, C11, C19, C25 | OK | `capabase_core/test/integracion-cierre5-cobro.test.ts` › `:195` C8 · `:259` C9 · `:330` C11 · `:378` C19 · `:407` C25 |
| INT-1 · C10, C14, C15, C23 | OK | `integracion-cierre5.test.ts` › `:624` C10 · `:747` C14 · `:787` C15 · `:858` C23 |
| INT-1 · C12, C20, C21 | OK | `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` › `:112` C12 · `:160` C20 · `:257` C21 |
| INT-1 · C13 | OK | `aislamiento.test.ts` y `solo-lectura.test.ts` dentro del `pnpm test` verde; `grep -c "toHaveLength(43)" capabase_core/test/solo-lectura.test.ts` → `1` (`:247`); la tabla trae las cinco rutas (`:223-229`) |
| INT-1 · C16–C18 | OK | `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › `:114` C16 · `:172` C17 · `:192` C18 |
| INT-1 · C22 | OK | gate de arriba: `pnpm test` (los 4 paquetes), `pnpm typecheck` (los 4) y `pnpm build`, todos exit 0 |
| INT-1 · C24 | OK | `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica' \| grep -E '^\+' \| grep -ciE 'notar[ií]a\|mutuari\|conservador\|abogad\|comprador\|deslinde\|superficie'` → `0`; `git diff … --stat -- capausuario_nicho_generico` → vacío; `git diff … --stat -- package.json … pnpm-lock.yaml` → vacío |

## Integración · las cuatro clases (medidas por mí sobre el diff completo)

La spec INT-1 cubre las cuatro clases con criterios marcados `**Integración:** <clase>` (estados: C1–C9, C17, C20; permisos: C10–C13;
documentos: C14–C16; navegación: C18, C19). Ninguna clase queda sin criterio.

| Clase | Criterio | OK / FAIL | Evidencia |
|---|---|---|---|
| navegación | INT-1 · C18, C19 | OK | destinos de los enlaces nuevos y sus páginas: `carpeta/conexion.ts:34` `PANTALLA_CARPETA = "/configuracion/empresa"` → existe `app/(app)/configuracion/empresa/page.tsx`; `tareas/carpeta-vigilada.ts:45` y `noche/noche.ts:37` `INICIO = "/inicio"` → existe `app/(app)/inicio/page.tsx`; `enviar-documento.tsx:145` `href="/mantenedores"` → existe `app/(app)/mantenedores/page.tsx`; `plataforma/acciones.ts:24` `PANTALLA_PLAN = "/configuracion/plan"` → existe `app/(app)/configuracion/plan/page.tsx`. Cada pantalla nueva tiene entrada: `CarpetaPendiente` (`operaciones/[id]/page.tsx:257`), `ParaLaNoche`/`BotonParaLaNoche` (`operaciones/page.tsx`, 3), `ResultadoNoche` (`inicio/page.tsx`, 2), `EnviarDocumento` (`operaciones/[id]/page.tsx:17`), `EquivalenceProposals` (`revision/page.tsx:21`), `EquivalenciasGuardadas` (`documentos/page.tsx:13`), `SeccionCarpeta` y el bloque de la carpeta vigilada en `pagina-empresa.tsx` (tests C25 RF-77 y C18 RF-78). Test `cierre5-integracion.test.ts:192` C18 y `integracion-cierre5-cobro.test.ts:378` C19 en verde |
| permisos | INT-1 · C10–C13 | OK | las 16 rutas nuevas de empresa entran por `emp(...)` y la del operador por `opr("POST","plataforma/orgs/:id/night-work", true)` (diff de `capabase_core/src/api/rutas.ts`); en `handler.ts` las cuatro de `carpeta/*` llevan `app.requireRole(s, "admin")` antes de leer o escribir y las demás delegan en métodos del motor que exigen rol y cuenta activa (medidos por `aislamiento.test.ts` C4/C5, `solo-lectura.test.ts` 43 mutaciones → 402, `integracion-cierre5.test.ts:624` C10 y `-cobro.test.ts:330` C11, todos verdes); rol excluido recibe 403 «Tu rol no permite esta acción», ajeno 404, sin cookie 401; ninguna ruta pública nueva (INT-1 C23 compara con las 21 de `PUBLICAS_PERMITIDAS`) |
| estados | INT-1 · C1–C9, C17, C20 | OK | los estados de la suscripción siguen cambiando solo en `capabase_core/src/plataforma/suscripciones.ts` (el diff de ese archivo toca únicamente el calce del intento/variante en `pagoConfirmado`; `git diff -U0 -- capabase_core/src ':(exclude)…/suscripciones.ts' \| grep -E '^\+' \| grep -E 'estado: "(activa\|prueba\|pago_pendiente\|suspendida)"\|suspendidaPor'` → 0 líneas); la UI solo muestra (`sinReanudar`, `precioUsd` vienen de `GET account`); recorridos de punta a punta en `integracion-cierre5-cobro.test.ts:195` (Flow: contratar → notificación → activa → cancelar → 409 de reanudar) y `:259` (Lemon Squeezy: … → reanudar), más `integracion-cierre5.test.ts:291-555` (cola, carpeta, noche, baja, retención), todos verdes; el rastro queda en `eventos_cobro`, `cobros`, `avisos`, `job.audit`, `org_audit`, `tareas_corridas` y `bitacora_plataforma` (skill `plataforma-datos`) |
| documentos | INT-1 · C14–C16 | OK | los correos de la tanda (`carpeta_vencida`, `carpeta_vigilada`, `resumen_noche`, `pago_recibido`, envío a la notaría con `.docx` adjunto) se prueban con el correo doble y `fetch` simulado (`correo.test.ts:345-370` con `fetch` falso; `integracion-cierre5.test.ts:747` C14 y `:787` C15; `cierre5-integracion.test.ts:114` C16 con el pack real y `muestras/`); ninguna prueba del diff lee `.env*`, Doppler ni envía de verdad (CE2 OK; `grep NEXT_PUBLIC` en líneas `+` → 0); la vista previa nocturna no se descarga ni se envía (RF-80 C10, INT-1 C14) |

## Alcance (archivo del diff → dentro / fuera)

123 archivos (`git diff origin/dev...HEAD --name-status -- . ':(exclude).fabrica'`). 120 están en la tabla §4 de alguna spec de la tanda
(unión que mide `alcance.mjs` CE1). **Fuera de toda §4 (CE1 FALLA):**

| Archivo | Qué cambia | Coherente con |
|---|---|---|
| `capa_estructura_sass/src/plataforma/contenedor.tsx` | +5 líneas: pasa `onTrabajoNocturno` a `DetalleEmpresa` llamando `h.c.trabajoNocturno(id, habilitado, motivo)` | RF-80 §3 SÍ («en el detalle de empresa de la consola, la acción Habilitar/Deshabilitar trabajo nocturno»), pero RF-80 §4 solo lista `plataforma/detalle-empresa.tsx` |
| `capa_estructura_sass/src/plataforma/controlador.ts` | +14 líneas: `BorradorPlan.idsProveedor?`/`precioUsd?`, método `trabajoNocturno(...)` y el paso de la variante y el precio en dólares a `updatePlan` | RF-44 §3 SÍ («la consola los edita») y RF-80 §3 SÍ; ni RF-44 §4 ni RF-80 §4 lo listan |
| `capabase_core/test/tareas-resumen-mensual.test.ts` | 1 línea: `TAREAS[TAREAS.length - 1]` → `toContainEqual(...)` | RO-99 y RF-80 §3 SÍ («las que fijan el último lugar pasan a medir que la tarea está incluida»); RF-80 §2 y §4 enumeran cinco pruebas que fijan `TAREAS` y omiten esta sexta |

Nada de `docs/`, `.github/`, `.claude/`, `scripts/`, `.env*`, `.data/`, `idea_base/`, `package.json`, `pnpm-lock.yaml`, `railway.json`,
`middleware.ts` ni `next.config.*` en el diff (`git diff --stat` sobre esas rutas → vacío). La carpeta de la Spec (`docs/_md/`) y
`docs/brain/` intactas (R4).

## Reglas duras (parte «auditor» de las skills de proyecto)

| Regla | OK / FAIL | Evidencia |
|---|---|---|
| Sin secretos en variables públicas ni en el código (`stack-app` §Doppler, CE2) | OK | CE2 OK; `grep -c NEXT_PUBLIC` en líneas `+` → 0; los tests usan valores inventados (`clave-api-prueba`, `rt-prueba-1`, `ls_clave_prueba`) y `vi.stubEnv` |
| Mensajes: literales de la Spec/respuestas o del núcleo, sin exclamaciones, canónicos del SDK (`reglas-proyecto` §Mensajes) | OK | `grep -c '¡'` en strings agregadas (no tests) → 0; `grep -cE '[a-záéíóú]![" »]'` → 0; «No hay conexión con el servidor…» y «Algo no salió bien…» medidos por RF-76 C13, RF-77 C22/C23/C25, RF-78 C20, RF-80 C20, RF-82 C19/C26/C27; textos de las Respuestas citados en los criterios con `**Respuesta:**` y medidos por sus tests |
| Sin nombres de modelos ni proveedores de IA en la interfaz | OK | grep en líneas `+` de `capa_estructura_sass/src/**` y `capausuario_nicho_juridico/**` → 0 |
| ADR-045: ningún término del rubro en el núcleo ni en el paquete común | OK | INT-1 C24 → 0 en `capabase_core/src`; en `capa_estructura_sass/src` la única coincidencia de «escritura» es el identificador `escrituras` (peticiones que no son `GET`) en `trabajo-nocturno.tsx` y su test: código, no texto visible |
| Montos con `equalDecimals`/`sumDecimals`, nunca `Number` sobre un monto (`reglas-proyecto`) | OK | `Number(` agregado en `cobro/`, `plataforma/`, `cuentas/`, `lib/formato.ts` solo en `lemonsqueezy.ts` para el id de la variante (`:737`, `:739`) y la página de la paginación (`:801`), nunca sobre un monto; `suscripciones.ts` sigue con `equalDecimals`; RF-44 C19 usa `equalDecimals` sobre las sumas en USD |
| Estados de la cuenta solo en `plataforma/suscripciones.ts` (`plataforma-datos`) | OK | ver clase «estados» |
| Colores solo por variables del tema, sin anchos fijos (`stack-app`) | OK | grep de `(bg\|text\|border)-(red\|green\|…)-\d` y `w-\[Npx\]` en líneas `+` de todos los `.tsx` no test → 0 |
| Regla D en cada mutación nueva | OK | medida por RF-76 C12, RF-77 C22/C23, RF-78 C19, RF-80 C20/C21/C23, RF-81 C25, RF-82 C19/C27, RF-43 C20, RF-44 C23/C26 (todos verdes) |
| Sin dependencias nuevas, sin Next 16 ni `@base-ui/react` (`stack-app`) | OK | diff de los cinco `package.json` y `pnpm-lock.yaml` → vacío |
| Texto público/legal solo promete lo que el código hace | OK | la única frase nueva (`lib/legal.ts`) la fija la Respuesta RF-77 · P2 y la cubren C35 y el borrado condicionado de C19/C29–C34 |
| Sentry: `avisarError` con origen fijo y ruta como patrón; sin payload | OK | RF-78 C15 mide `{ origen: "tarea", ruta: "tarea carpeta_vigilada" }` y que ningún aviso lleva «conector caído 321» |
| Sin `.only`/`.skip` agregados en tests | OK | grep → 0 y 0 |

## FAIL

- **CE1 · alcance** · causa: tres archivos del diff no figuran en «Archivos a tocar» de ninguna de las once specs:
  `capa_estructura_sass/src/plataforma/contenedor.tsx`, `capa_estructura_sass/src/plataforma/controlador.ts` y
  `capabase_core/test/tareas-resumen-mensual.test.ts` · evidencia: salida literal de `node scripts/fabrica/alcance.mjs verificar 67`
  (arriba) y los tres diffs resumidos en «Alcance». Los cambios son chicos y coherentes con el SÍ de RF-80 y RF-44 (y el tercero lo
  exige RO-99: sin él `tareas-resumen-mensual.test.ts` › «C11» quedaría rojo al sumar `noche` a `TAREAS`), pero la regla del auditor es
  «un CE en FALLA es FAIL». Quien decide: `smorales-ia`. Lo que lo deja en PASA sin tocar código: que `redactor-spec` sume las tres
  filas a §4 de `01-spec-RF-80.md` (`contenedor.tsx`, `tareas-resumen-mensual.test.ts`) y `01-spec-RF-44.md` (`controlador.ts`) y se
  vuelva a correr `alcance.mjs verificar 67`.

## Observaciones que no cambian el veredicto

- RF-77 C11, RF-81 C18 y RF-82 C11 piden casos en `test/aislamiento/casos-carpeta.ts`, `casos-envio.ts` y `casos-equivalencias.ts`;
  los casos existen pero dentro de `aislamiento.test.ts` (su diff lo dice: «el candado del probador no deja escribir `casos-envio.ts`»).
  Comprobado: `.claude/hooks/candado.mjs:98` deja al probador solo `*.test.ts(x)`. El comportamiento que piden los criterios (ruta en
  `RUTAS`/`CON_SESION`, `ajeno` → 404, `propio` sin datos de A, matriz verde) se cumple; la forma del archivo, no.
- RF-77 §3/§4 pide la batería compartida en `capabase_core/src/carpeta/contrato.test-kit.ts`; no existe y la batería vive dentro de
  `carpeta-contrato.test.ts` corriendo las tres implementaciones (`interna()` e `externa(...)`). Lo que miden C1–C6 y C27–C29 se cumple.
- `pnpm lint`: 7 warnings `no-unused-vars` en tests del nicho jurídico (0 errores). `pnpm brain:check`: 11 avisos `[tamano]` en
  `.claude/agents/*.md`, archivos que esta tanda no toca.
