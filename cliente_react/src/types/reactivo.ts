import { object, string, number, array, nullable, optional, union } from 'valibot'

// Permite number o string (por el formato "2.50" de la base de datos)
const NumberOrString = union([number(), string()])

export interface Reactivo {
  idReactivo: number | string
  nombreQuimico: string
  formulaQuimica?: string | null
  idCategoria: number | string
  categoriaPeligrosidad?: string
  ubicacion?: string | null
  stockReal: number
  unidadMedida: string
  puntoCritico: number
  estadoAlerta?: 'Óptimo' | 'Bajo Reorden' | 'Crítico'
  cantidadDisponible?: number
  puntoReordenMinimo?: number
  estado?: number | string | null
}

export const ReactivoFormSchema = object({
  nombreQuimico: string(),
  formulaQuimica: optional(nullable(string())),
  unidadMedida: optional(nullable(string())),
  puntoReordenMinimo: NumberOrString,
  idCategoria: optional(nullable(number())),
  ubicacion: optional(nullable(string())),
  cantidadDisponible: NumberOrString
})

export const ReactivoSchema = object({
  idReactivo: NumberOrString,
  nombreQuimico: string(),
  formulaQuimica: optional(nullable(string())),
  unidadMedida: optional(nullable(string())),
  puntoReordenMinimo: NumberOrString,
  idCategoria: optional(nullable(NumberOrString)),
  ubicacion: optional(nullable(string())),
  cantidadDisponible: NumberOrString,
  estado: optional(nullable(NumberOrString))
})

export const ReactivosSchema = array(ReactivoSchema)

export type ReactivoFormData = {
  [k: string]: FormDataEntryValue
}