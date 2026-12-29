# Pruebas · tarea 84 · Nombre legible del adjunto en el correo de entrada

Vuelta 0. Todos los casos van en `capabase_core/test/correo-entrada.test.ts`, en `describe("#84 · nombre del adjunto", …)`.

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/correo-entrada.test.ts` | C1 · leerAviso decodifica el nombre codificado | esperado `Borrador versión con diferencia - Peña Prueba.pdf`, recibido `Borrador+versi%C3%B3n+con+diferencia+-+Pe%C3%B1a+Prueba.pdf` |
| C2 | idem | C2 · Por asociar muestra el nombre decodificado | `inbox` trae `attachmentName` codificado `Borrador+versi%C3%B3n+-+Pe%C3%B1a+Prueba.txt` |
| C3 | idem | C3 · el cotejo usa el nombre decodificado | `fileName` del cotejo llega codificado |
| C4 | idem | C4 · un nombre legible queda igual | pasa hoy (guarda de regresión de R1) |
| C5 | idem | C5 · un + sin %XX es espacio y %2B es + | recibido `Informe+final.txt`, `C%2B%2B+notas.txt` |
| C6 | idem | C6 · un % que no se decodifica deja el nombre como llegó | pasa hoy (guarda de regresión de R3) |
| C7 | idem | C7 · el correo con un % inválido se procesa | pasa hoy (guarda de regresión de R3) |
| C8 | idem | C8 · %2F decodificado no saca el adjunto de su carpeta | esperado `.._.._otra_borrador.txt`, recibido `..%2F..%2Fotra%2Fborrador.txt` |
| C9 | idem | C9 · el tipo se detecta con el nombre decodificado | sin descargas: esperado `[…/tok-1]`, recibido `[]` |
| C10 | idem | C10 · un tipo no admitido tras decodificar sigue sin adjunto | pasa hoy (guarda de regresión; lleva gemelo de presencia con `tok-1`) |

## Corrida
Desde `capabase_core/`:

```
pnpm exec vitest run test/correo-entrada.test.ts
```

Resumen: 33 casos, 27 pasados, 6 fallidos (C1, C2, C3, C5, C8, C9 de #84), todos por aserción de comportamiento.
Los 23 casos previos del archivo (C1–C21, con C7 en tres almacenes) siguen en verde.

`pnpm typecheck` (en `capabase_core/`): sin errores.

## Cn sin test propio
- **C11:** es el comando `pnpm --filter @capabase/core test` (código de salida 0, sin `FAIL`). Se verifica tras construir; hoy
  falla por los seis casos de arriba. No se corrió la suite completa del paquete en esta etapa.
- C4, C6, C7 y C10 tienen test, pero pasan antes del cambio: fijan lo que no debe romperse.

## Candado
- `capabase_core/test/correo-entrada.test.ts` (import de `leerAviso` desde `../src/entrada/brevo` y el `describe` nuevo al
  final; los casos previos no se tocaron).
