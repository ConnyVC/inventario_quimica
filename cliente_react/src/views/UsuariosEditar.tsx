import { Form, useLoaderData, redirect, useNavigate, type LoaderFunctionArgs, type ActionFunctionArgs } from 'react-router-dom'
import { getUsuarioById, usuarioEditar } from '../services/UsuarioService'

// 1. Loader para obtener los datos del usuario antes de renderizar la vista
export async function loader({ params }: LoaderFunctionArgs) {
  if (params.id) {
    const usuario = await getUsuarioById(params.id)
    if (usuario) {
      return usuario
    }
  }
  return redirect('/usuarios') // Si no existe, redirige al listado
}

// 2. Action para procesar el envío del formulario de actualización
export async function action({ request, params }: ActionFunctionArgs) {
  const formData = await request.formData()
  const datosActualizados = Object.fromEntries(formData)

  // Ajustar el estado a booleano o número según lo requiera tu base de datos
  datosActualizados.estado = datosActualizados.estado === 'on' ? '1' : '0'

  if (params.id) {
    const respuesta = await usuarioEditar(datosActualizados, Number(params.id))
    if (!respuesta.success) {
      return { error: respuesta.error }
    }
  }
  return redirect('/usuarios')
}

// 3. Componente visual de Edición
export default function UsuarioEditar() {
  const usuario: any = useLoaderData()
  const navigate = useNavigate()

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
              <h4 className="mb-0">Editar Usuario: {usuario.nombres} {usuario.apellidoPaterno}</h4>
              <button 
                type="button" 
                className="btn btn-sm btn-light"
                onClick={() => navigate(-1)}
              >
                Volver
              </button>
            </div>
            <div className="card-body">
              <Form method="POST">
                
                {/* Nombres */}
                <div className="mb-3">
                  <label className="form-label fw-bold">Nombres</label>
                  <input 
                    type="text" 
                    name="nombres" 
                    defaultValue={usuario.nombres} 
                    className="form-control" 
                    required 
                  />
                </div>

                {/* Apellido Paterno */}
                <div className="mb-3">
                  <label className="form-label fw-bold">Apellido Paterno</label>
                  <input 
                    type="text" 
                    name="apellidoPaterno" 
                    defaultValue={usuario.apellidoPaterno || usuario.apellido_paterno} 
                    className="form-control" 
                    required 
                  />
                </div>

                {/* Apellido Materno */}
                <div className="mb-3">
                  <label className="form-label fw-bold">Apellido Materno</label>
                  <input 
                    type="text" 
                    name="apellidoMaterno" 
                    defaultValue={usuario.apellidoMaterno || usuario.apellido_materno} 
                    className="form-control" 
                  />
                </div>

                {/* Correo */}
                <div className="mb-3">
                  <label className="form-label fw-bold">Correo Institucional</label>
                  <input 
                    type="email" 
                    name="correo" 
                    defaultValue={usuario.correo || usuario.correoInstitucional} 
                    className="form-control" 
                    required 
                  />
                </div>

                {/* Switch de Estado (Activo / Inactivo) con restricción */}
                <div className="mb-4 form-check form-switch">
                  <input 
                    type="checkbox" 
                    name="estado" 
                    id="estadoSwitch" 
                    className="form-check-input"
                    defaultChecked={Boolean(usuario.estado)}
                  />
                  <label className="form-check-label fw-bold" htmlFor="estadoSwitch">
                    Usuario Activo (Inactivar si se desmarca)
                  </label>
                </div>

                {/* Botones de acción */}
                <div className="d-flex justify-content-end gap-2">
                  <button 
                    type="submit" 
                    className="btn btn-success"
                  >
                    Guardar Cambios
                  </button>
                </div>

              </Form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}