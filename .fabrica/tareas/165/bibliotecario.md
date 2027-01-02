# Bibliotecario · tarea #165 (borrador para el barrido, no es una decisión)

Rutas de captura bajo `aprendizajes/`. Repo copia: nada de alcance factory o plataforma toca archivos de la fábrica.

| Ítem | Firma | ¿Existe? (o alias de) | Destino propuesto | Evidencia |
|---|---|---|---|---|
| redactor-spec-01 (código) · recepcion-01 | `api/mercadopago-estado-cancelado` | Sí (enviada, #22); alias `cobro/tabla-estados-mp` | Solo sumar ocurrencia; bitácora: la referencia admite solo «cancelled» | `01-redactor-spec:30` · `00-recepcion:35` |
| redactor-spec-01 (Spec) · aprobador-02 · auditor-ciego-03 | `spec/mercadopago-status-cancelled` | Nueva; alias `spec/rf-24-status-cancelled`, `spec/rf24-status-canceled` | Issue pedido `decision-de-producto` (corregir RF-24 y el apunte, §7 P1) | `06-aprobador-vuelta1:43` · `08-auditor-ciego:60` |
| redactor-spec-03 · probador-rojo-01 · revisor-codigo-01 | `tests/doble-proveedor-valida-valores` | Nueva (no es `tests/doble-con-estado`); alias `tests/doble-traduce-valor`, `tests/doble-tolerante` | Bitácora + buzón (costo alto: PUT irreversible). Alcance discrepa: proponer factory | `01-redactor-spec:74` · `02-probador-rojo:27` · `05-revisor-codigo-vuelta1:24` |
| redactor-spec-02 (y director-01, captura inválida) | `spec/nivel-riesgo-esperado` | Sí (enviada); alias `factory/riesgo-reglas-proyecto` | Solo sumar ocurrencia; no se reenvía | `01-redactor-spec:54` |
| revisor-riesgo-01 | `factory/riesgo-regla-proyecto-cobro` | Nueva | Cita (regla de riesgo `cobro/**` aplicada) | `07-revisor-riesgo:30` |
| constructor-01 | `datos/constante-con-dos-fuentes-asuntos` | Alias `metodo/una-sola-fuente` | Cita (FA-125) | `03-constructor-vuelta1:26` |
| constructor-02 | `nube/instalar-antes-de-vitest` | Sí | Cita (FA-138) | `03-constructor-vuelta1:44` |
| revisor-seguridad-01 | `secretos/error-sin-token` | Nueva | Cita | `05-revisor-seguridad-vuelta1:31` |
| revisor-seguridad-02 | `tests/integracion-sin-red-ni-disco-real` | Alias `tests/fetch-simulado-sin-red` | Cita (RO-86) | `05-revisor-seguridad-vuelta1:47` |
| revisor-seguridad-03 | `comandos/guardia-bloquea-grep-con-nombre-de-proveedor` | Alias `comandos/guardia-patron-grep` (la parte de entorno: `comandos/guardia-patron-env-en-grep`) | Sumar ocurrencia con **fuga** de FA-158; ya enviadas | `05-revisor-seguridad-vuelta1:68` |
| aprobador-01 · auditor-ciego-01 | `factory/aprobador-repite-criterios-por-comando` | Nueva; alias `metodo/criterios-con-comando-literal` | Cita (FA-111) | `06-aprobador-vuelta1:28` · `08-auditor-ciego:25` |
| auditor-ciego-02 | `factory/candado-redireccion-nombra-test` | Alias `factory/candado-tee-lectura` (mismo mecanismo: comando que escribe y nombra una ruta) | Solo sumar ocurrencia; ya enviada | `08-auditor-ciego:44` |

**Capturas inválidas (se saltan):** `09-director.json`: el `resumen` de un ítem pasa de 200 caracteres (validado contra
el esquema con `jsonschema`). Si se acorta antes del commit, entran `director-01` (tabla) y `director-02`
(`gate/pruebas-no-vistas`, nueva, `09-director:34`; sin síntoma ni causa, todavía no va al buzón).

**`lecturas.no_encontrado`:** `00-recepcion`: «¿Hay un ADR o una RO que fije el estado de anulación de Mercado Pago?»
No la hay; la fuente es la referencia del proveedor. Relacionada con `brain/cobro-sin-adr` (ya propuesta al índice):
sumar esa línea y una pregunta candidata para la batería (carril reglas, ámbito proyecto).

`04-probador-gate-vuelta1.json` no trae ítems.
