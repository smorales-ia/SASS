# Bibliotecario · tarea #91 · borrador para el barrido (no es decisión)

Claves: `recep`=00, `redac`=01, `pr1/2/3`=02-probador-rojo(-vueltaN), `con1/2/3`=03, `gate1`=04, `cod2/3`, `seg2/3`, `ux2/3`=05, `apr1/2/3`=06, `riesgo`=07, `aud`=08, `dir`=09 (`:L` = línea de la captura).

| Ítem | Firma | ¿Existe? (o alias de) | Destino propuesto | Evidencia |
|---|---|---|---|---|
| Spec §4 omitió `tareas.test.ts` (costó vuelta) | tests/prueba-previa-fragil-ante-cambio-aditivo | RO-99; alias: spec/ro99-*, spec/pruebas-viejas-omitidas-ro99, tests/spec-omite-test-de-orden, tests/orden-fijado-sin-barrer | ocurrencia + fuga | pr2:L36, con1:L42, gate1:L45, apr1:L44, dir:L20 |
| Diarias ya tomadas por el arranque (C5) | tests/diaria-candado-tomado-por-el-arranque | RO-120; alias: tests/candado-*, pruebas/candado-tareas-arranque, tests/criterio-c5-detalle-prueba | ocurrencia; no fuga (RO-120 llegó con la mezcla de dev 9f5166a) | pr2:L19, con1:L21, gate1:L22, apr1:L22, dir:L34 |
| Evento que falla siempre frena el lote | spec/reintento-sin-aislamiento-en-lote | nueva; alias: tests/reintento-sin-lote, api/reintento-bloquea-lote, codigo/lote-no-corta-en-el-primer-error | costo alto: RO; buzón (factory) | pr3:L19, cod2:L25, con3:L22, apr2:L22 |
| Corte tras cambiar estado pierde avisos | api/reintento-repite-efectos | alias: tests/reaplicacion-corte-intermedio | bitácora (ocurrencia) | cod2:L42 |
| «Sin terminar» no distingue en curso de cortado | api/reintento-en-curso | nueva | bitácora; deuda baja | cod3:L23, apr3:L40 |
| Pago que falla deja pasar el rechazo del lote | api/orden-de-eventos-en-lote | alias: api/lote-pagos-primero-con-fallo | bitácora (ocurrencia) | aud:L48 |
| «Como hoy» sin decir cuál es el hoy | spec/como-hoy-sin-definir | nueva | buzón (factory) | aud:L28 |
| Aviso de empresa inexistente queda huérfano | api/aviso-sin-empresa-huerfano | nueva | bitácora | seg2:L31, seg3:L29 |
| Texto del aviso sin empresa no está en la Spec | spec/aviso-pago-sin-empresa | nueva; alias: spec/aviso-empresa-inexistente | issue pedido decision-de-producto | redac:L54, ux2:L19, ux3:L19 |
| RF-23/RF-28 contradicen lo pedido | spec/rf-23-sincroniza-suspendidas | nueva; alias: spec/rf-23-cambio-intencional | issue pedido decision-de-producto (actualizar Spec) | recep:L36, redac:L35 |
| Recepción listó pendientes ya construidos | metodo/medir-premisa-antes-de-construir | alias: spec/premisa-recepcion-sin-medir | ocurrencia; buzón si se separa como factory | redac:L73 |
| Redactor sin Edit | factory/redactor-sin-edit | existe (captura) | ya trae síntoma, causa y prevención: buzón | redac:L91 |
| Guardia bloquea patrón grep con nombre de la CLI | comandos/guardia-bloquea-grep-con-nombre-de-proveedor | enviada; alias: comandos/guardia-patron-grep-nombre-cli | ocurrencia | seg3:L71 |
| Candado niega comando que nombra node_modules | factory/candado-node-modules | nueva | captura (falta causa y prevención) | pr2:L53 |
| Typecheck sin @sentry/nextjs | entorno/node-modules-desfasado | enviada; alias: entorno/sentry-sin-instalar | ocurrencia (FA-138 aplicada en con1) | pr1:L34, con1:L61 |
| Probar tramos no alcanzados con sonda temporal | tests/temporal-debe-ejercer-el-tramo-del-arreglo | alias: tests/tramo-no-alcanzado | cita | pr1:L17 |
| Supuesto POR_CONFIRMAR_ no lo ve el gate | factory/riesgo-por-confirmar-api-externa | nueva | issue pedido aprendizaje-a-codigo (regla de riesgo del proyecto) | riesgo:L36 |
| Regla de riesgo de cobro y tareas funcionó | factory/riesgo-reglas-proyecto-cobro | nueva | cita | riesgo:L21 |
| Reaplicar exige firma; secretos de prueba; store | api/capa-servidor-sesion-y-rol · comandos/ro-86 · tests/store-metodo-en-postgres (nueva) | RO-118 · RO-86 · nueva | cita | seg3:L51, seg2:L53, aud:L67 |
| Método cumplido (FA-48, FA-111, FA-128, FA-04, FA-125, AM5, descartes, sha del gate) | metodo/*, flujo/informe-en-curso | factory/informe-en-curso-primero, factory/aprobar-con-sha-del-gate, nucleo/grep-un-solo-lugar, otras citas | cita, sin texto nuevo | con1:L75/L89, con2:L23-52, con3:L37/L51, apr2:L46, apr3:L22/L40 |

**Capturas inválidas contra el esquema** (el barrido las anota y salta): `03-constructor-vuelta2` (ids), `03-constructor-vuelta3` (ids y un resumen largo), `06-aprobador-vuelta3` (resumen largo), `09-director` (resumen largo). Lo que la tabla toma de ellas tiene, salvo las citas, otra captura válida.

**`lecturas.no_encontrado`** (candidatas a índice y batería ciega):
- No hay ADR ni RO de cobro: la regla está en la Spec §1.6 y en `plataforma-datos` (recep).
- Los issues #82 y #90 no tienen carpeta local ni specs en la rama (recep, redac).
- Quién purga un aviso cuyo `orgId` no tiene empresa: nadie (seg2).
- Qué hace `aplicar` con los eventos que siguen a uno que falla: antes cortaba, ahora sigue y rechaza al final (aud).
