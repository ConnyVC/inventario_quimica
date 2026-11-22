import { safeParse } from "valibot";
import { LoginFormSchema } from "../types/usuario";
import axios from '../services/axiosInstance'
import axiosInstance from "./axiosInstance";
import type { Usuario } from "../types/usuario";

type UsuarioFormData = {
    [key: string]: FormDataEntryValue;
}

export async function login(formData:UsuarioFormData){
    try {
        const resultado = safeParse(LoginFormSchema, formData)
        if(resultado.success){
            //data del form pasa la validacion del schema
            //const url = `${import.meta.env.VITE_API_URL}/login`
            const url = '/login'
            const {data} = await axios.post(url, resultado.output)
            localStorage.setItem('token', data.token)
            return {success: true}
        } else {
            //no pasa validacion, mostrar errores
            const detalleErrores: Record<string, string[]> = {}

            for (const issue of resultado.issues) {
                const campo = issue.path![0].key as string
                if (!detalleErrores[campo]) {
                    detalleErrores[campo] = []
                }
                detalleErrores[campo].push(issue.message)
            }
            return {
                success: false,
                error: 'Datos de formulario no validos',
                detalleErrores: detalleErrores,
            }

        }
    } catch (error: any) {
    console.group('🔍 Depuración de Error en Login');
    console.error('Objeto Error Completo:', error);

    if (error.response) {
      const mensajeBackend = error.response.data?.msg || error.response.data?.message || error.response.data?.error;
      return {
        success: false,
        error: mensajeBackend || `Error ${error.response.status}: Respuesta no válida del servidor`
      };
    } else if (error.request) {
      return {
        success: false,
        error: `No se pudo conectar con el servidor en "${error.config?.baseURL || ''}${error.config?.url || ''}". Revisa si el backend está activo o los permisos CORS.`
      };
    } else {
      return {
        success: false,
        error: error.message || 'Error desconocido al procesar la solicitud'
      };
    }
  }
}

// Obtener Usuarios (GET)
export async function getUsuarios(): Promise<Usuario[]> {
  try {
    const respuesta = await axiosInstance.get('/usuarios')
    
    const data = respuesta.data
    const datosArray = Array.isArray(data) ? data : (data?.data || data?.usuarios || [])

    const usuariosMapeados = datosArray.map((item: any) => ({
      idUsuario: item.idUsuario ?? item.id_usuario ?? item.id,
      rut: item.rut ?? '',
      nombres: item.nombres ?? '',
      apellidoPaterno: item.apellidoPaterno ?? item.apellido_paterno ?? '',
      apellidoMaterno: item.apellidoMaterno ?? item.apellido_materno ?? '',
      correoInstitucional: item.correoInstitucional ?? item.correo_institucional ?? item.correo ?? '',
      contrasena: item.contrasena ?? '',
      estado: Number(item.estado ?? 1),
      idRol: Number(item.idRol ?? item.id_rol ?? 0),
      nombreRol: item.nombreRol ?? item.nombre_rol ?? ''
    }))

    return usuariosMapeados as Usuario[]
  } catch (error) {
    console.error('Error en la petición GET /usuarios:', error)
    return []
  }
}

// Obtener un usuario por ID (GET - útil para la vista de edición)
export async function getUsuarioById(id: string | number): Promise<Usuario | null> {
  try {
    const { data } = await axiosInstance.get(`/usuarios/${id}`)
    const usuarioData = data.data ? data.data : data
    return usuarioData as Usuario
  } catch (error) {
    console.error(`Error al obtener el usuario con ID ${id}:`, error)
    return null
  }
}

// Crear Usuario (POST)
export async function usuarioCrear(datosUsuario: any) {
  try {
    const { data } = await axiosInstance.post('/usuarios', datosUsuario)
    return { success: true, data }
  } catch (error: any) {
    console.error('Error al registrar usuario en la API:', error)
    if (error.response && error.response.data) {
      return error.response.data
    }
    return { success: false, error: 'No se pudo crear el usuario' }
  }
}

// Editar Usuario (PUT)
export async function usuarioEditar(datosUsuario: any, usuarioId: number) {
  try {
    const { data } = await axiosInstance.put(`/usuarios/${usuarioId}`, datosUsuario)
    return { success: true, data }
  } catch (error: any) {
    console.error('Error al editar usuario:', error)
    if (error.response && error.response.data) {
      return error.response.data
    }
    return { success: false, error: 'No se pudo editar el usuario' }
  }
}

// Eliminar Usuario (DELETE)
export async function usuarioEliminar(usuarioId: number) {
  try {
    const { data } = await axiosInstance.delete(`/usuarios/${usuarioId}`)
    // Si el backend respondió, consideramos que fue exitoso
    return { success: true, data }
  } catch (error: any) {
    console.error('Error al eliminar usuario:', error)
    return { 
      success: false, 
      error: error.response?.data?.error || 'No se pudo eliminar el usuario' 
    }
  }
}