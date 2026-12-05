import type { PasoBienvenida } from "@/lib/tipos-estructura"

export const estadosAsistente: {
  slug: string
  titulo: string
  paso: PasoBienvenida["id"]
  muestras: boolean
  jobNoun: string
}[] = [
  { slug: "empresa", titulo: "Paso 1: Empresa", paso: "empresa", muestras: true, jobNoun: "trabajo" },
  { slug: "equipo", titulo: "Paso 2: Equipo", paso: "equipo", muestras: true, jobNoun: "trabajo" },
  {
    slug: "equipo-con-fallo",
    titulo: "Paso 2: Equipo, con una invitación que falla",
    paso: "equipo",
    muestras: true,
    jobNoun: "trabajo",
  },
  { slug: "primer-trabajo", titulo: "Paso 3: Primer trabajo, con muestras", paso: "primer_trabajo", muestras: true, jobNoun: "trabajo" },
  {
    slug: "primer-trabajo-sin-muestras",
    titulo: "Paso 3: Primer documento, sin muestras",
    paso: "primer_trabajo",
    muestras: false,
    jobNoun: "documento",
  },
  { slug: "listo", titulo: "Paso 4: Listo", paso: "listo", muestras: true, jobNoun: "trabajo" },
]

export const estadosLista: { slug: string; titulo: string }[] = [
  { slug: "a-medias", titulo: "A medias (1 hecho, 1 omitido)" },
  { slug: "completa", titulo: "Completa" },
  { slug: "cargando", titulo: "Cargando" },
  { slug: "error", titulo: "Error al cargar" },
  { slug: "vacia", titulo: "Sin pasos" },
]
