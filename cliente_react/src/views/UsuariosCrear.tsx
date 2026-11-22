// src/views/UsuariosCrear.tsx
import { Form, useNavigate, useActionData, redirect, type ActionFunctionArgs } from 'react-router-dom'
import { usuarioCrear } from '../services/UsuarioService'

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData()
  const datos = Object.fromEntries(formData)

  const nuevoUsuario = {
    rut: datos.rut as string,
    nombres: datos.nombres as string,
    apellidoPaterno: datos.apellidoPaterno as string,
    apellidoMaterno: datos.apellidoMaterno as string,
    correoInstitucional: datos.correoInstitucional as string,
    contrasena: datos.contrasena as string,
    idRol: Number(datos.idRol)
  }

  try {
    const respuesta = await usuarioCrear(nuevoUsuario)
    
    if (respuesta?.success) {
      return redirect('/usuarios')
    }
    
    const mensajeError = respuesta?.error || 'Ocurrió un error al registrar el usuario.'
    return { errorMsg: mensajeError }

  } catch (error) {
    console.error('Error en la action:', error)
    return { errorMsg: 'Error de conexión con el servidor.' }
  }
}

export default function UsuariosCrear() {
  const navigate = useNavigate()
  const actionData = useActionData() as { errorMsg?: string }

  return (
    <main className="container-fluid px-4 py-4">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-6">
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-header bg-white py-3 border-0 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-person-plus text-primary me-2"></i>Registrar Nuevo Usuario
              </h5>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigate('/usuarios')}
              >
                Volver
              </button>
            </div>

            <div className="card-body">
              {/* 🔴 Alerta única superior para mostrar el error exacto */}
              {actionData?.errorMsg && (
                <div className="alert alert-danger d-flex align-items-center py-2 small mb-3" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2 fs-5"></i>
                  <div>{actionData.errorMsg}</div>
                </div>
              )}

              <Form method="POST">
                <div className="mb-3">
                  <label className="form-label small fw-bold">RUT</label>
                  <input
                    type="text"
                    name="rut"
                    className="form-control"
                    placeholder="12345678-K"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-bold">Nombres</label>
                  <input
                    type="text"
                    name="nombres"
                    className="form-control"
                    placeholder="Ej. Constanza Camille"
                    required
                  />
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Apellido Paterno</label>
                    <input
                      type="text"
                      name="apellidoPaterno"
                      className="form-control"
                      placeholder="Ej. Victoriano"
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Apellido Materno</label>
                    <input
                      type="text"
                      name="apellidoMaterno"
                      className="form-control"
                      placeholder="Ej. Claure"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-bold">Correo Institucional</label>
                  <input
                    type="text"
                    name="correoInstitucional"
                    className="form-control"
                    placeholder="ejemplo@usm.cl"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-bold">Contraseña</label>
                  <input
                    type="password"
                    name="contrasena"
                    className="form-control"
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-bold">Rol de Acceso</label>
                  <select name="idRol" className="form-select" defaultValue={2} required>
                    <option value={1}>Administrador</option>
                    <option value={2}>Docente (Visualización)</option>
                  </select>
                </div>

                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => navigate('/usuarios')}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Guardar Usuario
                  </button>
                </div>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}