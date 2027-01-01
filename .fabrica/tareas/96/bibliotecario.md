# Bibliotecario · tarea #96 (borrador para el barrido)

Evidencia = `captura:línea` en `aprendizajes/` (sin `.json`). Solo capturas válidas; las inválidas van abajo. Copia (`es_fabrica: false`): lo `factory` o `plataforma` va al buzón, sin RO ni skill.

| Ítem | Firma | ¿Existe? / alias de | Destino propuesto | Evidencia |
|---|---|---|---|---|
| Campo de nombre o identificador nuevo sin clasificar en equivalencias (RF-82) | spec/equivalencias-campo-nuevo | nueva | bitácora + issue pedido `aprendizaje-a-codigo` (prueba) | 05-revisor-codigo-vuelta1:22 |
| Marca de confirmación aplicada al leer y no al revisar (costó vuelta) | tests/marca-campo-dos-caminos (une tests/recalculo-tras-revision-sin-cubrir) | nueva | bitácora; una sola tarea, sin RO | 05-revisor-codigo-vuelta1:38 · 02-probador-rojo-vuelta2:17 |
| `blankOk` gana a `required` y `humanReview`; el tipo no lo impide | api/blankok-y-required (une api/blankok-con-required) | nueva | bitácora + issue pedido (prueba o tipo) | 05-revisor-seguridad-vuelta1:45 · vuelta3:53 · 06-aprobador-vuelta2:44 |
| Select opcional que no se puede dejar vacío (centinela y `""`) | ui/select-opcional-sin-vaciar (une ui/select-opcional-centinela) | nueva | bitácora | 05-revisor-ui-vuelta1:32 · vuelta2:32 |
| `requires` opcional cambia toda pantalla que lo recorre | spec/consumidores-de-una-lista-ampliada (une ui/requires-opcional-en-todas-las-pantallas) | nueva | bitácora | 05-revisor-ux-vuelta1:19 · 05-revisor-ui-vuelta1:49 |
| Placeholder de un selector opcional dice «pendiente» | ui/placeholder-de-selector-opcional | nueva | bitácora | 05-revisor-ux-vuelta2:21 |
| Matriz de prueba sin `{mandatario.nombre}` no deja aprobar | tests/matriz-de-prueba-sin-persona-obligatoria | nueva | bitácora | 02-probador-rojo:19 |
| Propiedad por campo que trae la otra rama no llega a los campos propios | metodo/mezcla-propiedad-campo-nuevo (`factory`) | nueva | bitácora + buzón | 05-revisor-codigo-vuelta3:20 |
| La mezcla no revirtió archivos de la fábrica ni de docs | git/mezcla-no-revierte-fabrica | alias de mezcla/hook-cierre-revierte-archivos-de-la-integracion | cita; sumar ocurrencia | 05-revisor-seguridad-vuelta3:28 |
| Alias largos para no robar datos de otro campo | tests/alias-lector-local | alias de lectura/alias-prefijo-de-otro-campo (tiene «RO pendiente»: revisarla) | cita (RO-99 relacionada) | 03-constructor-vuelta1:22 |
| Una sola constante para los datos del proyecto | metodo/reutilizar-antes-de-crear | sí | sumar cita | 03-constructor-vuelta1:39 |
| `git stash` bloqueado; se usó `git show` | comandos/candado-git-stash | alias de factory/constructor-sin-git-stash (duplicada con candado/git-stash-bloqueado: fundir) | sumar cita | 03-constructor-vuelta1:51 |
| Pendientes con «verifica» se cierran en una vuelta | factory/pendiente-con-verificacion | alias ya registrado de factory/pendiente-probador-rojo-con-linea-exacta (enviada) | solo sumar ocurrencia | 06-aprobador-vuelta2:26 |
| Id de otra empresa rechazado también en un mantenedor opcional | api/aislamiento-empresa-selecciones | posible alias de api/capa-servidor-sesion-y-rol (RO-118) | cita | 05-revisor-seguridad-vuelta1:27 · vuelta3:74 |
| Pruebas con datos ficticios y base en memoria | tests/datos-ficticios-y-base-en-memoria | alias de comandos/ro-86 | cita | 05-revisor-seguridad-vuelta1:67 · vuelta3:92 |
| Rojo medido por la aserción que falta | tests/rojo-medido | sí | solo historia | 02-probador-rojo:34 |

## `lecturas.no_encontrado` (índice o tema + pregunta candidata a la batería)
- Clasificar un campo nuevo para equivalencias (RF-82): respuesta en `.fabrica/tareas/67/01-spec-RF-82.md` y `SIN_EQUIVALENCIA` de `lib/pack.ts`; falta en el brain (05-revisor-codigo-vuelta1).
- Qué RF cubren crédito, gracia, inmueble y subsidio; dónde está «Tu matriz no usa estos datos» (00-recepcion).

## Capturas inválidas contra el esquema (9 de 28; anotadas y saltadas)
Fallas de forma (`resumen` > 200, `id` con «v2»/«v3», `destino_sugerido` «skill»/«script», regla `FA-`/`DF-`). El barrido decide si rescata su contenido:
- `09-director`: el hook de cierre del constructor revirtió archivos de dev en la mezcla (alias de mezcla/hook-cierre-…, que esperaba causa para ir al buzón); anotar órdenes en `estado.mjs`; paralelo consumió la vuelta 3.
- `01-redactor-spec`: ~56 datos fuera de RF-60/61/63 (issue `decision-de-producto`); alias corto del lector; redactor sin Bash (alias de factory/redactor-sin-bash-ni-edit); «Agregado» sin «Respuestas» (alias de factory/respuestas-como-agregado). Trae un `no_encontrado`: spec de la hermana #95.
- `06-aprobador-vuelta1` y `vuelta3`: motivo de la vuelta (marca en dos sitios; opcional sin salida en pantalla); mezcla medida contra el padre dev.
- `03-constructor-vuelta2` y `vuelta3`: ayudante único `vacioOpcional`; choque de fondo fuera de las marcas (`factory`); vitest por filtro (alias de factory/candado-redireccion-nombra-test).
- `05-revisor-seguridad-vuelta2`, `07-revisor-riesgo`, `08-auditor-ciego`: refuerzan blankOk y la mezcla; el auditor suma ceguera con Grep en la raíz y un `no_encontrado` (qué cambió desde su PASA anterior).
