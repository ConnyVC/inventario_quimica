import { useMemo, useState } from 'react';
import {
  type CampoPrincipal,
  type DireccionOrden,
  type OrdenReactivo,
  ordenarConsumos,
  agruparConsumosPorAsignatura,
  formatearFechaCorta,
} from '../utils/reportesUtils';

interface TablaConsumoAsignaturaProps {
  consumos: any[];
  loading: boolean;
  onExportarCsv: (filasOrdenadas: any[]) => void;
  onImprimir: () => void;
}

export default function TablaConsumoAsignatura({
  consumos,
  loading,
  onExportarCsv,
  onImprimir,
}: TablaConsumoAsignaturaProps) {
  const [campoPrincipal, setCampoPrincipal] = useState<CampoPrincipal>('none');
  const [dirPrincipal, setDirPrincipal] = useState<DireccionOrden>('asc');
  const [ordenReactivo, setOrdenReactivo] = useState<OrdenReactivo>('none');
  const [agruparPorAsignatura, setAgruparPorAsignatura] = useState<boolean>(false);

  const toggleAsignatura = () => {
    if (campoPrincipal !== 'asignatura') {
      setCampoPrincipal('asignatura');
      setDirPrincipal('asc');
    } else if (dirPrincipal === 'asc') {
      setDirPrincipal('desc');
    } else {
      setCampoPrincipal('none');
    }
  };

  const toggleFecha = () => {
    if (campoPrincipal !== 'fecha') {
      setCampoPrincipal('fecha');
      setDirPrincipal('desc');
    } else if (dirPrincipal === 'desc') {
      setDirPrincipal('asc');
    } else {
      setCampoPrincipal('none');
    }
  };

  const toggleReactivo = () => {
    setOrdenReactivo((prev) =>
      prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none'
    );
  };

  const consumosOrdenados = useMemo(
    () => ordenarConsumos(consumos, campoPrincipal, dirPrincipal, ordenReactivo),
    [consumos, campoPrincipal, dirPrincipal, ordenReactivo]
  );

  const grupos = useMemo(
    () => agruparConsumosPorAsignatura(consumosOrdenados, campoPrincipal, dirPrincipal),
    [consumosOrdenados, campoPrincipal, dirPrincipal]
  );

  return (
    <div className="card border-0 shadow-sm rounded-3">
      <div className="card-header bg-white py-3 border-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h5 className="fw-bold mb-0 text-primary">
          <i className="bi bi-table me-2"></i>Consumo Registrado por Asignatura y Cátedra
        </h5>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAgruparPorAsignatura((prev) => !prev)}
            className={`btn btn-sm ${
              agruparPorAsignatura ? 'btn-primary' : 'btn-outline-primary'
            }`}
          >
            <i className="bi bi-collection me-1"></i>
            {agruparPorAsignatura ? 'Ver Tabla Unificada' : 'Separar por Asignatura'}
          </button>
          <button
            type="button"
            onClick={() => onExportarCsv(consumosOrdenados)}
            className="btn btn-outline-success btn-sm"
          >
            <i className="bi bi-file-earmark-spreadsheet me-1"></i> Exportar CSV
          </button>
          <button
            type="button"
            onClick={onImprimir}
            className="btn btn-outline-secondary btn-sm"
          >
            <i className="bi bi-printer me-1"></i> Imprimir
          </button>
        </div>
      </div>

      <div className="card-body pt-0">
        {loading ? (
          <div className="text-center py-4 text-muted">Cargando reporte...</div>
        ) : consumosOrdenados.length === 0 ? (
          <div className="text-center py-4 text-muted">
            No se encontraron registros de consumo para los filtros seleccionados.
          </div>
        ) : agruparPorAsignatura ? (
          <div className="d-flex flex-column gap-3">
            {grupos.map((grupo) => (
              <div key={grupo.clave} className="border rounded-3 overflow-hidden">
                <div className="bg-light px-3 py-2 d-flex justify-content-between align-items-center border-bottom">
                  <span className="fw-bold text-dark">{grupo.titulo}</span>
                  <span className="badge bg-secondary">{grupo.items.length} registros</span>
                </div>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr className="small text-muted text-uppercase">
                        <th>Actividad Práctica</th>
                        <th>Docente Responsable</th>
                        <th>
                          <button
                            type="button"
                            onClick={toggleReactivo}
                            className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                          >
                            <span>Reactivo Químico</span>
                            <i
                              className={`bi ${
                                ordenReactivo === 'asc'
                                  ? 'bi-sort-alpha-down text-primary'
                                  : ordenReactivo === 'desc'
                                  ? 'bi-sort-alpha-up text-primary'
                                  : 'bi-arrow-down-up'
                              }`}
                            ></i>
                          </button>
                        </th>
                        <th>Cantidad Entregada</th>
                        <th>
                          <button
                            type="button"
                            onClick={toggleFecha}
                            className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                          >
                            <span>Fecha Retiro</span>
                            <i
                              className={`bi ${
                                campoPrincipal === 'fecha'
                                  ? dirPrincipal === 'asc'
                                    ? 'bi-sort-numeric-up text-primary'
                                    : 'bi-sort-numeric-down text-primary'
                                  : 'bi-arrow-down-up'
                              }`}
                            ></i>
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {grupo.items.map((item: any, idx: number) => (
                        <tr key={item.idConsumo ?? idx}>
                          <td className="fw-semibold">{item.actividadPractica || '-'}</td>
                          <td>{item.docenteResponsable || 'N/A'}</td>
                          <td>{item.reactivoQuimico || 'N/A'}</td>
                          <td className="fw-bold text-dark">
                            {item.cantidadEntregada ?? 0} {item.unidadMedida || ''}
                          </td>
                          <td className="text-muted small">
                            {formatearFechaCorta(item.fechaRetiro)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr className="small text-muted text-uppercase">
                  <th>
                    <button
                      type="button"
                      onClick={toggleAsignatura}
                      className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    >
                      <span>Cód. Asignatura</span>
                      <i
                        className={`bi ${
                          campoPrincipal === 'asignatura'
                            ? dirPrincipal === 'asc'
                              ? 'bi-sort-alpha-down text-primary'
                              : 'bi-sort-alpha-up text-primary'
                            : 'bi-arrow-down-up'
                        }`}
                      ></i>
                    </button>
                  </th>
                  <th>Actividad Práctica</th>
                  <th>Docente Responsable</th>
                  <th>
                    <button
                      type="button"
                      onClick={toggleReactivo}
                      className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    >
                      <span>Reactivo Químico</span>
                      <i
                        className={`bi ${
                          ordenReactivo === 'asc'
                            ? 'bi-sort-alpha-down text-primary'
                            : ordenReactivo === 'desc'
                            ? 'bi-sort-alpha-up text-primary'
                            : 'bi-arrow-down-up'
                        }`}
                      ></i>
                    </button>
                  </th>
                  <th>Cantidad Entregada</th>
                  <th>
                    <button
                      type="button"
                      onClick={toggleFecha}
                      className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    >
                      <span>Fecha Retiro</span>
                      <i
                        className={`bi ${
                          campoPrincipal === 'fecha'
                            ? dirPrincipal === 'asc'
                              ? 'bi-sort-numeric-up text-primary'
                              : 'bi-sort-numeric-down text-primary'
                            : 'bi-arrow-down-up'
                        }`}
                      ></i>
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {consumosOrdenados.map((item: any, idx: number) => (
                  <tr key={item.idConsumo ?? idx}>
                    <td>
                      <span className="badge bg-secondary">
                        {item.codigoAsignatura || 'N/A'}
                      </span>
                    </td>
                    <td className="fw-semibold">{item.actividadPractica || '-'}</td>
                    <td>{item.docenteResponsable || 'N/A'}</td>
                    <td>{item.reactivoQuimico || 'N/A'}</td>
                    <td className="fw-bold text-dark">
                      {item.cantidadEntregada ?? 0} {item.unidadMedida || ''}
                    </td>
                    <td className="text-muted small">
                      {formatearFechaCorta(item.fechaRetiro)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}