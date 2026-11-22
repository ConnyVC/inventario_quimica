import { useMemo, useState } from 'react';

export interface MovimientoItem {
  idMovimiento: number;
  tipoMovimiento: string;
  fechaMovimiento: string;
  nombreReactivo: string;
  codigoLote: string;
  cantidad: number;
  unidadMedida: string;
  observacion: string;
}

interface TablaBitacoraProps {
  movimientos: MovimientoItem[];
  onEditarMovimiento?: (movimiento: MovimientoItem) => void;
}

type OrdenReactivo = 'none' | 'asc' | 'desc';

function extraerNumeroLote(codigo: string): number {
  const match = String(codigo ?? '').match(/\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}

function getBadgeClass(tipo: string): string {
  const normalizado = String(tipo ?? '').trim().toLowerCase();
  if (normalizado === 'ingreso' || normalizado.includes('entrada')) {
    return 'bg-success';
  }
  if (normalizado === 'despacho' || normalizado.includes('salida')) {
    return 'bg-primary';
  }
  if (normalizado.includes('merma') || normalizado.includes('baja')) {
    return 'bg-danger';
  }
  if (normalizado.includes('ajuste')) {
    return 'bg-warning text-dark';
  }
  return 'bg-secondary';
}

export default function TablaBitacora({
  movimientos,
  onEditarMovimiento,
}: TablaBitacoraProps) {
  const [ordenReactivo, setOrdenReactivo] = useState<OrdenReactivo>('none');

  const toggleOrdenReactivo = () => {
    setOrdenReactivo((prev) =>
      prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none'
    );
  };

  const movimientosOrdenados = useMemo(() => {
    const copia = [...movimientos];

    // Orden base por número de lote (LT-001, LT-002...)
    const porNumeroLote = (a: MovimientoItem, b: MovimientoItem) => {
      const numA = extraerNumeroLote(a.codigoLote);
      const numB = extraerNumeroLote(b.codigoLote);
      if (numA !== numB) return numA - numB;

      const cmpLote = String(a.codigoLote ?? '').localeCompare(
        String(b.codigoLote ?? ''),
        'es',
        { sensitivity: 'base' }
      );
      if (cmpLote !== 0) return cmpLote;

      return Number(a.idMovimiento ?? 0) - Number(b.idMovimiento ?? 0);
    };

    if (ordenReactivo === 'none') {
      return copia.sort(porNumeroLote);
    }

    return copia.sort((a, b) => {
      const nombreA = String(a.nombreReactivo ?? '').trim();
      const nombreB = String(b.nombreReactivo ?? '').trim();
      const cmp = nombreA.localeCompare(nombreB, 'es', { sensitivity: 'base' });
      if (cmp !== 0) {
        return ordenReactivo === 'asc' ? cmp : -cmp;
      }
      return porNumeroLote(a, b);
    });
  }, [movimientos, ordenReactivo]);

  return (
    <div className="card shadow-sm border-0">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light text-secondary text-uppercase small fw-bold">
            <tr>
              <th>ID</th>
              <th>Tipo</th>
              <th>Fecha</th>
              <th>
                <button
                  type="button"
                  onClick={toggleOrdenReactivo}
                  className="btn btn-link p-0 text-decoration-none text-uppercase small fw-bold text-secondary d-inline-flex align-items-center gap-1"
                  title={
                    ordenReactivo === 'none'
                      ? 'Ordenar reactivo A → Z'
                      : ordenReactivo === 'asc'
                        ? 'Ordenar reactivo Z → A'
                        : 'Volver al orden por N° de lote'
                  }
                >
                  <span>Reactivo / Lote</span>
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
              <th>Cantidad</th>
              <th>Observación</th>
              {onEditarMovimiento && <th className="text-end">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {movimientosOrdenados.length === 0 ? (
              <tr>
                <td
                  colSpan={onEditarMovimiento ? 7 : 6}
                  className="text-center py-4 text-muted"
                >
                  Aún no existen movimientos registrados en la bitácora.
                </td>
              </tr>
            ) : (
              movimientosOrdenados.map((m) => (
                <tr key={m.idMovimiento}>
                  <td className="text-muted fw-bold">#{m.idMovimiento}</td>
                  <td>
                    <span className={`badge rounded-pill px-3 ${getBadgeClass(m.tipoMovimiento)}`}>
                      {m.tipoMovimiento || 'Movimiento'}
                    </span>
                  </td>
                  <td>{m.fechaMovimiento}</td>
                  <td>
                    <span className="fw-semibold d-block">
                      {m.nombreReactivo || 'Reactivo'}
                    </span>
                    <small className="text-muted font-monospace">
                      {m.codigoLote || '-'}
                    </small>
                  </td>
                  <td className="fw-bold">
                    {Number(m.cantidad ?? 0)} {m.unidadMedida || ''}
                  </td>
                  <td className="text-muted small">{m.observacion || '-'}</td>
                  {onEditarMovimiento && (
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                        onClick={() => onEditarMovimiento(m)}
                        title={`Editar movimiento #${m.idMovimiento}`}
                      >
                        <i className="bi bi-pencil-square"></i>
                        <span>Editar</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}