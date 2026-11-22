import { useState, useEffect, useMemo } from 'react'
import { jwtDecode } from 'jwt-decode'

import { getCategorias } from '../services/CategoriaPeligrosidadService'
import { type CategoriaPeligrosidad } from '../types/categoriaPeligrosidad'

import type { Reactivo } from '../types/reactivo'

import { getReactivos } from '../services/ReactivoService'
import axiosInstance from '../services/axiosInstance'

import ReactivoFila from '../components/ReactivoFilaCatGeneral'
import { useLoaderData } from 'react-router-dom'

interface UserTokenPayload {
  idUsuario: number
  correo: string
  idRol: number
  nombreRol: string
}

const extractArray = (res: any) => {
  if (Array.isArray(res)) return res
  if (Array.isArray(res?.data)) return res.data
  if (Array.isArray(res?.data?.data)) return res.data.data
  return []
}

// Loader que React Router ejecuta antes de renderizar la página
export async function loader() {
  try {
    const reactivos = await getReactivos()
    return Array.isArray(reactivos) ? reactivos : []
  } catch (error) {
    console.error('Error al cargar reactivos en loader:', error)
    return []
  }
}

export default function CatalogoGeneralReactivos() {
  const [esAdmin, setEsAdmin] = useState<boolean>(false)

  // Estado para almacenar las categorías recibidas de la base de datos
  const [categorias, setCategorias] = useState<CategoriaPeligrosidad[]>([])
  const [lotesPorVencerCount, setLotesPorVencerCount] = useState<number>(0)
  const [asignaturasActivasCount, setAsignaturasActivasCount] = useState<number>(0)

  const dataLoader = useLoaderData() as Reactivo[]
  const [reactivos, setReactivos] = useState<Reactivo[]>(
    Array.isArray(dataLoader) ? dataLoader : []
  )

  // Sincroniza el estado local cada vez que el loader vuelva a traer información actualizada
  useEffect(() => {
    if (Array.isArray(dataLoader)) {
      setReactivos(dataLoader)
    }
  }, [dataLoader])

  const [busqueda, setBusqueda] = useState<string>('')
  const [filtroCategoria, setFiltroCategoria] = useState<string>('')

  // Verificar el Rol del Usuario al cargar la vista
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

  // Cargar Reactivos directamente al montar el componente
  useEffect(() => {
    const cargarDatosReactivos = async () => {
      try {
        const datos = await getReactivos()
        if (Array.isArray(datos) && datos.length > 0) {
          setReactivos(datos)
        }
      } catch (error) {
        console.error('Error al obtener reactivos en Home:', error)
      }
    }

    cargarDatosReactivos()
  }, [])

  // Cargar Categorías, Lotes próximos a vencer (<= 30 días) y Asignaturas activas
  useEffect(() => {
    const cargarMetricasYCatalogos = async () => {
      try {
        const [dataCategorias, resLotes, resAsignaturas] = await Promise.all([
          getCategorias(),
          axiosInstance.get('/lotes').catch(() => ({ data: [] })),
          axiosInstance.get('/asignaturas').catch(() => ({ data: [] })),
        ])

        setCategorias(Array.isArray(dataCategorias) ? dataCategorias : [])

        const listaLotes = extractArray(resLotes)
        const ahora = new Date()
        const limite30Dias = new Date()
        limite30Dias.setDate(ahora.getDate() + 30)

        const proximosAVencer = listaLotes.filter((lote: any) => {
          const stockLote = Number(lote.stockDisponible ?? lote.stock_disponible ?? 0)
          const fechaRaw = lote.fechaVencimiento ?? lote.fecha_vencimiento
          if (!fechaRaw || stockLote <= 0) return false
          const fechaVence = new Date(fechaRaw)
          if (Number.isNaN(fechaVence.getTime())) return false
          return fechaVence <= limite30Dias
        }).length

        setLotesPorVencerCount(proximosAVencer)

        const listaAsignaturas = extractArray(resAsignaturas)
        const activas = listaAsignaturas.filter((a: any) => {
          if (a.estado === undefined || a.estado === null) return true
          return Number(a.estado) === 1 || a.estado === true
        }).length

        setAsignaturasActivasCount(activas)
      } catch (error) {
        console.error('Error al obtener métricas del catálogo:', error)
      }
    }

    cargarMetricasYCatalogos()
  }, [])

  // Filtrado dinámico por texto y categoría
  const reactivosFiltrados = reactivos.filter((item) => {
    const texto = busqueda.toLowerCase().trim()

    const nombreQuimico = (item.nombreQuimico || '').toLowerCase()
    const formulaQuimica = (item.formulaQuimica || '').toLowerCase()

    const coincideNombreOFormula =
      nombreQuimico.includes(texto) || formulaQuimica.includes(texto)

    const categoriaEncontrada = categorias.find(
      (cat) => Number(cat.idCategoria) === Number(item.idCategoria)
    )

    const categoriaNombre = categoriaEncontrada ? categoriaEncontrada.nombreCategoria : ''

    const coincideCategoria =
      filtroCategoria === '' || categoriaNombre === filtroCategoria

    return coincideNombreOFormula && coincideCategoria
  })

  // Cálculos dinámicos para las métricas de las tarjetas
  const totalReactivos = reactivos.length
  const stockCriticoCount = reactivos.filter(
    (item) => Number(item.stockReal ?? item.cantidadDisponible ?? 0) <= Number(item.puntoCritico ?? item.puntoReordenMinimo ?? 0)
  ).length

  type OrdenAlfabetico = 'none' | 'asc' | 'desc'

  const [ordenNombre, setOrdenNombre] = useState<OrdenAlfabetico>('none')

  const toggleOrdenNombre = () => {
    setOrdenNombre((prev) =>
      prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none'
    )
  }

  const reactivosOrdenados = useMemo(() => {
    if (ordenNombre === 'none') return reactivosFiltrados // o tu lista actual

    return [...reactivosFiltrados].sort((a, b) => {
      const nombreA = String(a.nombreQuimico ?? '').trim()
      const nombreB = String(b.nombreQuimico ?? '').trim()
      const comparacion = nombreA.localeCompare(nombreB, 'es', {
        sensitivity: 'base',
      })
      return ordenNombre === 'asc' ? comparacion : -comparacion
    })
  }, [reactivosFiltrados, ordenNombre])

  return (
    <main className="container-fluid px-4 py-4">
      {/* TARJETAS MÉTRICAS */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-primary-subtle text-primary me-3 rounded-circle p-3">
                <i className="bi bi-boxes fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Total Reactivos Activos</p>
                <h4 className="fw-bold mb-0">{totalReactivos}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-danger-subtle text-danger me-3 rounded-circle p-3">
                <i className="bi bi-exclamation-triangle-fill fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Stock Crítico</p>
                <h4 className="fw-bold mb-0 text-danger">{stockCriticoCount}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-warning-subtle text-warning me-3 rounded-circle p-3">
                <i className="bi bi-calendar-x fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Lotes Próximos a Vencer (&le; 30d)</p>
                <h4 className="fw-bold mb-0 text-warning">{lotesPorVencerCount}</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 h-100">
            <div className="card-body d-flex align-items-center">
              <div className="metric-icon bg-success-subtle text-success me-3 rounded-circle p-3">
                <i className="bi bi-mortarboard-fill fs-3"></i>
              </div>
              <div>
                <p className="text-muted small mb-0">Asignaturas Activas</p>
                <h4 className="fw-bold mb-0">{asignaturasActivasCount}</h4>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN INVENTARIO */}
      <section id="inventarioSection" className="card border-0 shadow-sm rounded-3 mb-4">
        <div className="card-header bg-white py-3 border-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h5 className="fw-bold mb-0">
            <i className="bi bi-house text-primary me-1"></i>Catálogo General de Reactivos
          </h5>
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
                  placeholder="Buscar por reactivo o fórmula..."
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
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
              >
                <option value="">Todas las categorías</option>
                {categorias.map((cat) => (
                  <option key={cat.idCategoria} value={cat.nombreCategoria}>
                    {cat.nombreCategoria}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabla de Datos */}
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr className="small text-muted text-uppercase">
                  <th>Cód.ID</th>
                  <th>
                    <button
                      type="button"
                      onClick={toggleOrdenNombre}
                      className="btn btn-link p-0 text-decoration-none fw-bold text-dark d-inline-flex align-items-center gap-1"
                      title="Ordenar alfabéticamente por Nombre Químico"
                    >
                      <span>NOMBRE QUÍMICO</span>
                      <i
                        className={`bi ${
                          ordenNombre === 'asc'
                            ? 'bi-sort-alpha-down text-primary'
                            : ordenNombre === 'desc'
                              ? 'bi-sort-alpha-up text-primary'
                              : 'bi-arrow-down-up text-muted'
                        }`}
                      ></i>
                    </button>
                  </th>
                  <th>Peligrosidad GHS</th>
                  <th>Peligrosidad</th>
                  <th>Stock Real</th>
                  <th>Pto. Crítico</th>
                  <th>Estado Alerta</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {reactivosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={esAdmin ? 8 : 7} className="text-center">
                      No hay reactivos registrados
                    </td>
                  </tr>
                ) : (
                  reactivosOrdenados.map((item) => {
                    const categoriaEncontrada = categorias.find(
                      (cat) => Number(cat.idCategoria) === Number(item.idCategoria)
                    )

                    return (
                      <ReactivoFila
                        key={item.idReactivo}
                        reactivo={{
                          ...item,
                          categoriaNombre: categoriaEncontrada
                            ? categoriaEncontrada.nombreCategoria
                            : 'Sin Categoría',
                        }}
                      />
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  )
}