import { useState, useEffect } from 'react'
import { jwtDecode } from 'jwt-decode'
import { Link, useLoaderData } from 'react-router-dom'
import type { Usuario } from '../types/usuario'
import { getUsuarios } from '../services/UsuarioService'
import UsuarioFila from '../components/UsuarioFila'

interface UserTokenPayload {
  idUsuario: number
  correo: string
  idRol: number
  nombreRol: string
}

// Loader que React Router ejecuta antes de renderizar la página
export async function loader() {
  try {
    const usuarios = await getUsuarios()
    return Array.isArray(usuarios) ? usuarios : []
  } catch (error) {
    console.error('Error al cargar usuarios en loader:', error)
    return []
  }
}

export default function Usuarios() {
  const [esAdmin, setEsAdmin] = useState<boolean>(false)

  const dataLoader = useLoaderData() as Usuario[]
  const [usuarios, setUsuarios] = useState<Usuario[]>(
    Array.isArray(dataLoader) ? dataLoader : []
  )

  // Sincroniza el estado local cada vez que el loader vuelva a traer información
  useEffect(() => {
    if (Array.isArray(dataLoader)) {
      setUsuarios(dataLoader)
    }
  }, [dataLoader])

  const [busqueda, setBusqueda] = useState<string>('')
  const [filtroRol, setFiltroRol] = useState<string>('')

  // Verificar el Rol del Usuario al cargar la vista mediante el token JWT
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      try {
        const decoded = jwtDecode<UserTokenPayload>(token)
        setEsAdmin(decoded.idRol === 1) // 1 = Administrador
      } catch (error) {
        console.error('Error al decodificar el token:', error)
      }
    }
  }, [])

  // Filtrado dinámico por texto (nombre, rut o correo) y por rol
  const usuariosFiltrados = usuarios.filter((item) => {
    const texto = busqueda.toLowerCase().trim()

    const nombres = (item.nombres || '').toLowerCase()
    const apellidoP = (item.apellidoPaterno || '').toLowerCase()
    const apellidoM = (item.apellidoMaterno || '').toLowerCase()
    const rut = (item.rut || '').toLowerCase()
    const correo = (item.correo || (item as any).correo || '').toLowerCase()

    const coincideTexto =
      nombres.includes(texto) ||
      apellidoP.includes(texto) ||
      apellidoM.includes(texto) ||
      rut.includes(texto) ||
      correo.includes(texto)

    const coincideRol =
      filtroRol === '' || Number(item.idRol) === Number(filtroRol)

    return coincideTexto && coincideRol
  })

  // Métricas para las tarjetas superiores
  const totalUsuarios = usuarios.length
  const totalAdmins = usuarios.filter((item) => Number(item.idRol) === 1).length
  const totalActivos = usuarios.filter((item) => Number(item.estado) === 1).length

  return (
    <main className="container-fluid px-4 py-4">
      {/* TARJETAS MÉTRICAS */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-primary-subtle text-primary me-3 rounded-circle p-3">
                <i className="bi bi-people-fill fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Total Usuarios Registrados</p>
                <h4 className="fw-bold mb-0">{totalUsuarios}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-success-subtle text-success me-3 rounded-circle p-3">
                <i className="bi bi-shield-check fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Administradores del Sistema</p>
                <h4 className="fw-bold mb-0 text-success">{totalAdmins}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-4">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-info-subtle text-info me-3 rounded-circle p-3">
                <i className="bi bi-person-check-fill fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Usuarios Activos</p>
                <h4 className="fw-bold mb-0 text-info">{totalActivos}</h4>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN DE USUARIOS */}
      <section className="card border-0 shadow-sm rounded-3 mb-4">
        <div className="card-header bg-white py-3 border-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h5 className="fw-bold mb-1">
              <i className="bi bi-people me-1"></i>Mantenedor de Usuarios y Docentes
            </h5>
            <p className="text-muted small mb-0">
              Control de credenciales, roles institucionales y accesos autorizados
            </p>
          </div>

          {/* Botón de Creación (Exclusivo de Administrador) */}
          {esAdmin && (
            <Link to="/usuarios/crear" className="btn btn-primary btn-sm">
              <i className="bi bi-person-plus-fill me-1"></i> Nuevo Usuario
            </Link>
          )}
        </div>

        {/* Barra de Filtro / Búsqueda */}
        <div className="card-body pt-0">
          <div className="row g-2 mb-3">
            <div className="col-md-6 col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-light text-muted">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por nombre, RUT o correo..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
                {busqueda && (
                  <button
                    className="btn btn-outline-secondary"
                    type="button"
                    onClick={() => setBusqueda('')}
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                )}
              </div>
            </div>
            <div className="col-md-4 col-lg-3">
              <select
                className="form-select form-select-sm"
                value={filtroRol}
                onChange={(e) => setFiltroRol(e.target.value)}
              >
                <option value="">Todos los roles</option>
                <option value="1">Administrador</option>
                <option value="2">Docente / Usuario</option>
              </select>
            </div>
          </div>

          {/* Tabla de Datos */}
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr className="small text-muted text-uppercase">
                  <th>ID</th>
                  <th>RUT</th>
                  <th>Nombre Completo</th>
                  <th>Correo Institucional</th>
                  <th>Rol Asignado</th>
                  <th>Estado</th>
                  {esAdmin && <th className="text-end">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={esAdmin ? 7 : 6} className="text-center py-4 text-muted">
                      No hay usuarios registrados
                    </td>
                  </tr>
                ) : (
                  usuariosFiltrados.map((usr) => (
                    <UsuarioFila
                      key={usr.idUsuario}
                      esAdmin={esAdmin}
                      usuario={usr}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  )
}