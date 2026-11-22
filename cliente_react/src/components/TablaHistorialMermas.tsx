import { useMemo, useState } from 'react';
import {
  type DireccionOrden,
  formatearFechaCorta,
  parsearFechaValor,
} from '../utils/reportesUtils';

interface TablaHistorialMermasProps {
  mermas: any[];
  onExportarCsv: (mermasOrdenadas: any[]) => void;
}

type CampoMermas = 'none' | 'fecha' | 'reactivo' | 'motivo';

export default function TablaHistorialMermas({
  mermas,
  onExportarCsv,
}: TablaHistorialMermasProps) {
  const [campoOrden, setCampoOrden] = useState<CampoMermas>('none');
  const [direccion, setDireccion] = useState<DireccionOrden>('desc');

  const alternarCampo = (campo: Exclude<CampoMermas, 'none'>, dirInicial: DireccionOrden) => {
    if (campoOrden !== campo) {
      setCampoOrden(campo);
      setDireccion(dirInicial);
    } else if (direccion === dirInicial) {
      setDireccion(dirInicial === 'asc' ? 'desc' : 'asc');
    } else {
      setCampoOrden('none');
    }
  };

  const mermasOrdenadas = useMemo(() => {
    if (campoOrden === 'none') return mermas;

    const copia = [...mermas];
    copia.sort((a, b) => {
      let cmp = 0;

      if (campoOrden === 'fecha') {
        cmp = parsearFechaValor(a.fechaAjuste) - parsearFechaValor(b.fechaAjuste);
      } else if (campoOrden === 'reactivo') {
        const nomA = String(a.nombreReactivo ?? '').trim();
        const nomB = String(b.nombreReactivo ?? '').trim();
        cmp = nomA.localeCompare(nomB, 'es', { sensitivity: 'base' });
      } else if (campoOrden === 'motivo') {
        const motA = String(a.motivoAjuste ?? '').trim();
        const motB = String(b.motivoAjuste ?? '').trim();
        cmp = motA.localeCompare(motB, 'es', { sensitivity: 'base' });
      }

      if (cmp !== 0) {
        return direccion === 'asc' ? cmp : -cmp;
      }

      // Desempate estable por ID
      return Number(a.idAjuste ?? 0) - Number(b.idAjuste ?? 0);
    });

    return copia;
  }, [mermas, campoOrden, direccion]);

  const iconoDe = (campo: Exclude<CampoMermas, 'none'>, esFecha = false) => {
    if (campoOrden !== campo) return 'bi-arrow-down-up';
    if (esFecha) {
      return direccion === 'asc'
        ? 'bi-sort-numeric-up text-primary'
        : 'bi-sort-numeric-down text-primary';
    }
    return direccion === 'asc'
      ? 'bi-sort-alpha-down text-primary'
      : 'bi-sort-alpha-up text-primary';
  };

  return (
    <div className="card border-0 shadow-sm rounded-3">
      <div className="card-header bg-white py-3 border-0 d-flex justify-content-between align-items-center">
        <h5 className="fw-bold mb-0 text-primary">
          <i className="bi bi-clock-history me-2"></i>Historial de Mermas y Ajustes
        </h5>
        <button
          type="button"
          onClick={() => onExportarCsv(mermasOrdenadas)}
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
                    onClick={() => alternarCampo('fecha', 'desc')}
                    className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    title="Ordenar por Fecha"
                  >
                    <span>Fecha</span>
                    <i className={`bi ${iconoDe('fecha', true)}`}></i>
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    onClick={() => alternarCampo('reactivo', 'asc')}
                    className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    title="Ordenar por Reactivo Químico"
                  >
                    <span>Reactivo Químico</span>
                    <i className={`bi ${iconoDe('reactivo')}`}></i>
                  </button>
                </th>
                <th>Tipo Ajuste</th>
                <th>
                  <button
                    type="button"
                    onClick={() => alternarCampo('motivo', 'asc')}
                    className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-muted d-inline-flex align-items-center gap-1"
                    title="Ordenar por Motivo"
                  >
                    <span>Motivo</span>
                    <i className={`bi ${iconoDe('motivo')}`}></i>
                  </button>
                </th>
                <th>Cantidad Afectada</th>
                <th>Observación</th>
              </tr>
            </thead>
            <tbody>
              {mermasOrdenadas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-muted">
                    No hay mermas o ajustes registrados.
                  </td>
                </tr>
              ) : (
                mermasOrdenadas.map((m: any, idx: number) => (
                  <tr key={m.idAjuste ?? idx}>
                    <td className="small text-muted">{formatearFechaCorta(m.fechaAjuste)}</td>
                    <td className="fw-semibold">{m.nombreReactivo || 'Reactivo'}</td>
                    <td>
                      <span className="badge bg-secondary">{m.tipoAjuste || 'N/A'}</span>
                    </td>
                    <td>{m.motivoAjuste || '-'}</td>
                    <td className="fw-bold">
                      {m.cantidadAfectada ?? 0} {m.unidadMedida || ''}
                    </td>
                    <td className="small">{m.observacion || '-'}</td>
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