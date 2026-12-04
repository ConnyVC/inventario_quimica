import { useState, useEffect, useMemo } from 'react';
import { useLoaderData, Link, useNavigate, useActionData, useSearchParams } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { getReactivos } from '../services/ReactivoService';
import axiosInstance from '../services/axiosInstance';
import { getUsuarioAutenticado } from '../utils/auth';
import ReactivoFilaCatMaestro from '../components/ReactivoFilaCatMaestro';
import type { Reactivo } from '../types/reactivo';

interface CategoriaOption {
  idCategoria: number;
  nombreCategoria: string;
}

interface UserTokenPayload {
  idUsuario?: number;
  idRol?: number;
  id_rol?: number;
}

function verificarEsAdmin(): boolean {
  const usuario = getUsuarioAutenticado() as any;
  if (usuario && (usuario.idRol !== undefined || usuario.id_rol !== undefined)) {
    return Number(usuario.idRol ?? usuario.id_rol) === 1;
  }

  const token = localStorage.getItem('token');
  if (!token) return false;

  try {
    const decoded = jwtDecode<UserTokenPayload>(token);
    return Number(decoded.idRol ?? decoded.id_rol) === 1;
  } catch {
    return false;
  }
}

export async function loader() {
  const [reactivos, categoriasRes] = await Promise.all([
    getReactivos(),
    axiosInstance.get('/categorias').catch(() => ({ data: [] })),
  ]);

  const rawCategorias = Array.isArray(categoriasRes.data)
    ? categoriasRes.data
    : categoriasRes.data?.data || categoriasRes.data?.categorias || [];

  const categorias: CategoriaOption[] = rawCategorias.map((c: any) => ({
    idCategoria: Number(c.idCategoria ?? c.id_categoria ?? c.id ?? 0),
    nombreCategoria: c.nombreCategoria ?? c.nombre_categoria ?? 'Sin categoría',
  }));

  return { reactivos, categorias };
}

export default function CatalogoReactivos() {
  const { reactivos, categorias } = useLoaderData() as {
    reactivos: Reactivo[];
    categorias: CategoriaOption[];
  };
  const navigate = useNavigate();

  const [esAdmin, setEsAdmin] = useState<boolean>(() => verificarEsAdmin());
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('habilitados');
  const [reactivoSeleccionado, setReactivoSeleccionado] = useState<Reactivo | null>(null);

  useEffect(() => {
    setEsAdmin(verificarEsAdmin());
  }, []);

  const obtenerNombreCategoria = (idCat: number | string, fallback?: string) => {
    if (fallback && fallback.trim() !== '') return fallback;
    const encontrada = categorias.find((c) => c.idCategoria === Number(idCat));
    return encontrada ? encontrada.nombreCategoria : 'Sin clasificar';
  };

  const obtenerColorBadge = (nombre: string) => {
    const texto = nombre.toLowerCase();
    if (texto.includes('mortal') || texto.includes('tóxic') || texto.includes('toxic')) {
      return 'bg-danger';
    }
    if (
      texto.includes('corrosiv') ||
      texto.includes('inflamable') ||
      texto.includes('comburente')
    ) {
      return 'bg-warning text-dark';
    }
    if (texto.includes('nociv') || texto.includes('atención') || texto.includes('atencion')) {
      return 'bg-info text-dark';
    }
    return 'bg-dark';
  };

  const reactivosFiltrados = reactivos.filter((r) => {
    const nombre = r.nombreQuimico ? r.nombreQuimico.toLowerCase() : '';
    const formula = r.formulaQuimica ? r.formulaQuimica.toLowerCase() : '';
    const termino = busqueda.toLowerCase();

    const coincideBusqueda = nombre.includes(termino) || formula.includes(termino);

    const coincideCategoria =
      categoriaFiltro === '' || String(r.idCategoria) === categoriaFiltro;

    const coincideEstado =
      estadoFiltro === 'todos' ||
      (estadoFiltro === 'habilitados' && Number(r.estado ?? 1) === 1);

    return coincideBusqueda && coincideCategoria && coincideEstado;
  });

  const totalColumnas = esAdmin ? 8 : 7;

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

  const actionData = useActionData() as { ok?: boolean; error?: string } | undefined;

  const [searchParams, setSearchParams] = useSearchParams();
  const errorEliminar = searchParams.get('errorEliminar');

  return (
    <div className="container-fluid px-4 py-4">
      {/* Encabezado */}
      <div
        className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 bg-dark text-white p-4 rounded-3 shadow-sm no-print"
        style={{ border: '1px solid rgba(255, 255, 255, 0.12)' }}
      >
        <div className="text-start">
          <h4 className="fw-bold mb-1" style={{ color: '#ffffff' }}>
            <i className="bi bi-flask me-1"></i>Catálogo Maestro Reactivos e Insumos Químicos
          </h4>
          <p className="small mb-0" style={{ color: '#cbd5e1' }}>
            Clasificación GHS de peligrosidad y gestión administrativa de bodega
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-outline-light btn-sm"
          >
            Imprimir Catálogo
          </button>
          {esAdmin && (
            <Link to="/reactivos/crear" className="btn btn-primary btn-sm">
              Agregar al Catálogo
            </Link>
          )}
        </div>
      </div>

      {actionData?.error && (
        <div className="alert alert-danger alert-dismissible fade show no-print" role="alert">
          {actionData.error}
        </div>
      )}

      {errorEliminar && (
        <div className="alert alert-danger alert-dismissible fade show no-print" role="alert">
          <span>⚠️ {errorEliminar}</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            onClick={() => {
              searchParams.delete('errorEliminar');
              setSearchParams(searchParams, { replace: true });
            }}
          />
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="card card-body shadow-sm border-0 mb-4 bg-light no-print">
        <div className="row g-3">
          <div className="col-md-5">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Buscar por reactivo o fórmula química..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <select
              className="form-select form-select-sm"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              <option value="">Todas las clasificaciones de peligro</option>
              {categorias.map((cat) => (
                <option key={cat.idCategoria} value={String(cat.idCategoria)}>
                  {cat.nombreCategoria}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
            >
              <option value="habilitados">Solo Reactivos Habilitados</option>
              <option value="todos">Todos los Estados</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla del Catálogo Maestro (solo esto se imprime con App.css) */}
      <div className="card shadow-sm border-0 zona-impresion">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light text-secondary text-uppercase small fw-bold">
              <tr>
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
                <th>Fórmula</th>
                <th>Peligrosidad GHS</th>
                <th>Ubicación</th>
                <th>Stock Acumulado</th>
                <th>Pto. Reorden</th>
                {esAdmin && (
                  <th className="text-end no-print">Acciones / Gestión</th>
                )}
              </tr>
            </thead>
            <tbody>
              {reactivosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={totalColumnas} className="text-center py-4 text-muted">
                    No se encontraron reactivos que coincidan con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                reactivosOrdenados.map((r) => {
                  const nombrePeligro = obtenerNombreCategoria(
                    r.idCategoria,
                    r.categoriaPeligrosidad
                  );
                  const colorBadge = obtenerColorBadge(nombrePeligro);

                  return (
                    <ReactivoFilaCatMaestro
                      key={r.idReactivo}
                      reactivo={{
                        ...r,
                        categoriaNombre: nombrePeligro,
                      }}
                      nombrePeligro={nombrePeligro}
                      colorBadge={colorBadge}
                      esAdmin={esAdmin}
                      onVerFicha={(item) => setReactivoSeleccionado(item)}
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nota: si deseas eliminar desde esta vista con recarga controlada, el Form está en ReactivoFilaCatMaestro */}
      {reactivoSeleccionado && (
        <div className="d-none" data-selected-id={reactivoSeleccionado.idReactivo} onClick={() => navigate('/catalogo')} />
      )}
    </div>
  );
}