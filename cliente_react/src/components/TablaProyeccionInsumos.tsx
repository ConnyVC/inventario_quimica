import { useMemo, useState } from 'react';

interface TablaProyeccionInsumosProps {
  proyecciones: any[];
  onExportarCsv: (proyeccionesOrdenadas: any[]) => void;
}

type OrdenReactivo = 'none' | 'asc' | 'desc';

export default function TablaProyeccionInsumos({
  proyecciones,
  onExportarCsv,
}: TablaProyeccionInsumosProps) {
  const [ordenReactivo, setOrdenReactivo] = useState<OrdenReactivo>('none');

  const toggleOrdenReactivo = () => {
    setOrdenReactivo((prev) =>
      prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none'
    );
  };

  const proyeccionesOrdenadas = useMemo(() => {
    if (ordenReactivo === 'none') return proyecciones;

    return [...proyecciones].sort((a, b) => {
      const nombreA = String(a.nombreQuimico ?? '').trim();
      const nombreB = String(b.nombreQuimico ?? '').trim();
      const cmp = nombreA.localeCompare(nombreB, 'es', { sensitivity: 'base' });
      if (cmp !== 0) {
        return ordenReactivo === 'asc' ? cmp : -cmp;
      }
      return Number(a.idReactivo ?? 0) - Number(b.idReactivo ?? 0);
    });
  }, [proyecciones, ordenReactivo]);

  return (
    <div className="card border-0 shadow-sm rounded-3">
      <div className="card-header bg-white py-3 border-0 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0 text-primary">
          <i className="bi bi-graph-up-arrow me-2"></i>Proyección de Insumos
        </h5>
        <button
          type="button"
          onClick={() => onExportarCsv(proyeccionesOrdenadas)}
          className="btn btn-outline-success btn-sm"
        >
          <i className="bi bi-file-earmark-spreadsheet me-1"></i> Exportar CSV
        </button>
      </div>
      <div className="card-body pt-0">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr className="small text-muted text-uppercase">
                <th>
                  <button
                    type="button"
                    onClick={toggleOrdenReactivo}
                    className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    title={
                      ordenReactivo === 'none'
                        ? 'Ordenar reactivo A → Z'
                        : ordenReactivo === 'asc'
                          ? 'Ordenar reactivo Z → A'
                          : 'Quitar orden alfabético'
                    }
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
                <th>Stock Actual</th>
                <th>Punto Reorden</th>
                <th>Consumo en Periodo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {proyeccionesOrdenadas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-muted">
                    No hay reactivos para proyectar.
                  </td>
                </tr>
              ) : (
                proyeccionesOrdenadas.map((p: any) => (
                  <tr key={p.idReactivo}>
                    <td className="fw-semibold">
                      {p.nombreQuimico}{' '}
                      {p.formulaQuimica ? (
                        <span className="text-muted small">({p.formulaQuimica})</span>
                      ) : null}
                    </td>
                    <td>
                      {p.stockActual} {p.unidadMedida}
                    </td>
                    <td>
                      {p.puntoReorden} {p.unidadMedida}
                    </td>
                    <td>
                      {p.consumidoPeriodo} {p.unidadMedida}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          String(p.estadoProyeccion).includes('Crítico')
                            ? 'bg-danger'
                            : String(p.estadoProyeccion).includes('Preventivo')
                              ? 'bg-warning text-dark'
                              : 'bg-success'
                        }`}
                      >
                        {p.estadoProyeccion}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}