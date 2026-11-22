import { Form, redirect, useNavigate, type ActionFunctionArgs } from 'react-router-dom'
import type { Usuario } from '../types/usuario'
import { usuarioEliminar } from '../services/UsuarioService'

type UsuarioFilaProps = {
  usuario: Usuario & {
    nombreRol?: string
  }
  esAdmin?: boolean
}

// Action que procesa el borrado
export async function action({ params }: ActionFunctionArgs) {
  if (params.id !== undefined) {
    const respuesta = await usuarioEliminar(Number(params.id))
    if (!respuesta.success) {
      console.error(respuesta.error)
      return { error: respuesta.error }
    }
  }
  return redirect('/usuarios') // Redirige y actualiza la tabla automáticamente
}

export default function UsuarioFila({ usuario, esAdmin = true }: UsuarioFilaProps) {
    const navigate = useNavigate()

    const nombreCompleto = `${usuario.nombres} ${usuario.apellidoPaterno} ${usuario.apellidoMaterno || ''}`.trim()
    const esAdministrador = usuario.idRol === 1
    const estaActivo = Boolean(usuario.estado)
    

    return (
    <tr>
      {/* 1. ID */}
      <td>{usuario.idUsuario}</td>

      {/* 2. RUT */}
      <td><code>{usuario.rut}</code></td>

      {/* 3. NOMBRE COMPLETO */}
      <td className="fw-bold">{nombreCompleto}</td>

      {/* 4. CORREO INSTITUCIONAL */}
      <td>{usuario.correo || (usuario as any).correoInstitucional || (usuario as any).correo_institucional || (usuario as any).email || '—'}</td>

      {/* 5. ROL ASIGNADO */}
      <td>
        <span className={`badge ${esAdministrador ? 'bg-primary' : 'bg-info text-dark'}`}>
          {usuario.nombreRol || (esAdministrador ? 'Administrador' : 'Docente / Usuario')}
        </span>
      </td>

      {/* 6. ESTADO */}
      <td>
        <span className={`badge ${estaActivo ? 'bg-success' : 'bg-secondary'}`}>
          {estaActivo ? 'Activo' : 'Inactivo'}
        </span>
      </td>

      {/* 7. ACCIONES (Solo para Admin) */}
      {esAdmin && (
        <td className="text-end">
          <div className="d-flex justify-content-end gap-2">
            {/* Botón Editar */}
            <button
              type="button"
              className="btn btn-sm btn-info text-white"
              onClick={() => navigate(`/usuarios/${usuario.idUsuario}/editar`)}
            >
              Editar
            </button>

            {/* Formulario y Botón Eliminar */}
            <Form
              method="POST"
              action={`/usuarios/${usuario.idUsuario}/eliminar`}
              onSubmit={(e) => {
                const confirmado = confirm('¿Deseas eliminar este usuario?')
                if (!confirmado) {
                  e.preventDefault()
                } else {
                  // Forzar recarga de la página tras la confirmación
                  setTimeout(() => {
                    window.location.reload()
                  }, 300)
                }
              }}
            >
              <button type="submit" className="btn btn-sm btn-danger">
                Eliminar
              </button>
            </Form>
          </div>
        </td>
      )}
    </tr>
  )
}