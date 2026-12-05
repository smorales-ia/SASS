"use client"

import * as React from "react"
import { ShieldCheck, UserMinus, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatoFecha } from "@/lib/formato"
import type { Operador } from "@/lib/tipos-estructura"
import type { EstadoLista } from "@/lib/tipos-plataforma"
import { Campo, EncabezadoSeccion } from "./comunes"
import { DialogoAccion } from "./dialogo-accion"
import { EsqueletoLista, EstadoError, EstadoVacio } from "./estados-lista"
import { Insignia } from "./insignias"
import { type Columna, TablaResponsiva } from "./tabla-responsiva"

export interface ListaOperadoresProps extends EstadoLista {
  operadores: Operador[]
  idActual: string
  onInvitar: (datos: { email: string }) => Promise<void>
  onDesactivar: (id: string) => Promise<void>
  dialogoInicial?: "invitar" | { desactivar: string }
}

const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())

export function ListaOperadores({ operadores, idActual, onInvitar, onDesactivar, dialogoInicial, cargando, error, onReintentar }: ListaOperadoresProps) {
  const [invitar, setInvitar] = React.useState(dialogoInicial === "invitar")
  const [email, setEmail] = React.useState("")
  const [desactivar, setDesactivar] = React.useState<Operador | null>(() =>
    typeof dialogoInicial === "object" ? (operadores.find((o) => o.id === dialogoInicial.desactivar) ?? null) : null,
  )

  const columnas: Columna<Operador>[] = [
    {
      id: "nombre",
      encabezado: "Nombre",
      principal: true,
      celda: (o) => (
        <span className="flex flex-wrap items-center gap-2">
          {o.nombre}
          {o.id === idActual ? <span className="text-xs font-normal text-muted-foreground">(tú)</span> : null}
        </span>
      ),
    },
    { id: "email", encabezado: "Correo", celda: (o) => <span className="break-all">{o.email}</span> },
    { id: "estado", encabezado: "Estado", celda: (o) => (o.activo ? <Insignia tono="exito">Activo</Insignia> : <Insignia>Desactivado</Insignia>) },
    { id: "creado", encabezado: "Creado", celda: (o) => formatoFecha(o.creado) },
  ]

  return (
    <>
      <EncabezadoSeccion
        titulo="Operadores"
        descripcion="Personas con acceso a esta consola. Cada una entra con contraseña y app de autenticación."
        acciones={
          <Button
            onClick={() => {
              setEmail("")
              setInvitar(true)
            }}
          >
            <UserPlus aria-hidden="true" />
            Invitar operador
          </Button>
        }
      />

      {error ? (
        <EstadoError mensaje={error} onReintentar={onReintentar} />
      ) : cargando ? (
        <EsqueletoLista filas={4} columnas={4} />
      ) : operadores.length === 0 ? (
        <EstadoVacio icono={ShieldCheck} titulo="No hay operadores" />
      ) : (
        <TablaResponsiva
          etiqueta="Operadores"
          filas={operadores}
          columnas={columnas}
          clave={(o) => o.id}
          acciones={(o) =>
            o.id !== idActual && o.activo ? (
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDesactivar(o)} aria-label={`Desactivar a ${o.nombre}`}>
                <UserMinus aria-hidden="true" />
                Desactivar
              </Button>
            ) : null
          }
        />
      )}

      <DialogoAccion
        idBase="invitar-op"
        abierto={invitar}
        onCambio={setInvitar}
        conMotivo={false}
        titulo="Invitar operador"
        descripcion="Le enviaremos un enlace para crear su cuenta. El enlace vence en 48 horas."
        textoBoton="Enviar invitación"
        textoPendiente="Enviando…"
        valido={emailValido(email)}
        onEnviar={() => onInvitar({ email: email.trim() })}
      >
        <Campo id="invitar-op-email" etiqueta="Correo">
          <Input id="invitar-op-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
      </DialogoAccion>

      <DialogoAccion
        idBase="desactivar-op"
        abierto={!!desactivar}
        onCambio={(v) => !v && setDesactivar(null)}
        conMotivo={false}
        titulo={desactivar ? `Desactivar a ${desactivar.nombre}` : "Desactivar operador"}
        descripcion="Se cierran sus sesiones y ya no podrá entrar a la plataforma. Sus registros en la bitácora se conservan."
        textoBoton="Desactivar"
        textoPendiente="Desactivando…"
        destructivo
        onEnviar={() => onDesactivar(desactivar!.id)}
      />
    </>
  )
}
