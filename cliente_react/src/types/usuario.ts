import { email, nonEmpty, object, pipe, string} from "valibot";

export const LoginFormSchema = object({
    correo: pipe(string(), nonEmpty('Indique su email'), email('Correo no valido')),
    password: pipe(string(), nonEmpty('Indique su contraseña'))
})

export interface Usuario {
  idUsuario: number
  rut: string
  nombres: string
  apellidoPaterno: string
  apellidoMaterno?: string
  correo: string
  idRol: number
  nombreRol?: string
  estado: boolean | number
}