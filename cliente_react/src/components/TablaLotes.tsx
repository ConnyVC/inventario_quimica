import { useMemo, useState } from 'react';

export interface LoteItem {
  idLote: number;
  codigoLote: string;
  idReactivo: number;
  nombreReactivo: string;
  unidadMedida: string;
  nombreMarca: string;
  fechaIngreso: string;
  fechaVencimiento: string;
  cantidadIngresada: number;
  stockDisponible: number;
  diasRestantes: number;
  estado?: number;
}

interface TablaLotesProps {
  lotes: LoteItem[];
  onEditarLote?: (lote: LoteItem) => void;
}

type OrdenReactivo = 'none' | 'asc' | 'desc';

function extraerNumeroLote(codigo: string): number {
  const match = String(codigo ?? '').match(/\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}

function esLoteVigente(lote: LoteItem): boolean {
  if (lote.estado !== undefined && Number(lote.estado) === 0) {
    return false;
  }
  return Number(lote.stockDisponible ?? 0) > 0;
}

export default function TablaLotes({ lotes, onEditarLote }: TablaLotesProps) {
  const [ordenReactivo, setOrdenReactivo] = useState<OrdenReactivo>('none');

  const toggleOrdenReactivo = () => {
    setOrdenReactivo((prev) =>
      prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none'
    );
  };

  const lotesOrdenados = useMemo(() => {
    const copia = lotes.filter(esLoteVigente);

    // Orden base por número de lote (LT-001, LT-002, LT-003...)
    const porNumeroLote = (a: LoteItem, b: LoteItem) => {
      const numA = extraerNumeroLote(a.codigoLote);
      const numB = extraerNumeroLote(b.codigoLote);
      if (numA !== numB) return numA - numB;
      return String(a.codigoLote ?? '').localeCompare(String(b.codigoLote ?? ''), 'es', {
        sensitivity: 'base',
      });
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
      // Desempate por número de lote
      return porNumeroLote(a, b);
    });
  }, [lotes, ordenReactivo]);

  return (
    <div className="card shadow-sm border-0">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light text-secondary text-uppercase small fw-bold">
            <tr>
              <th>N° Lote</th>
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
                  <span>Reactivo</span>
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
              <th>Marca / Fabricante</th>
              <th>F. Ingreso</th>
              <th>F. Vencimiento</th>
              <th>Cant. Inicial</th>
              <th>Stock Actual</th>
              <th>Estado</th>
              {onEditarLote && <th className="text-end">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {lotesOrdenados.length === 0 ? (
              <tr>
                <td colSpan={onEditarLote ? 9 : 8} className="text-center py-4 text-muted">
                  No hay lotes físicos vigentes en bodega. Usa &ldquo;Recepcionar Nuevo Lote&rdquo; para ingresar stock.
                </td>
              </tr>
            ) : (
              lotesOrdenados.map((l) => {
                const vencido = l.diasRestantes < 0;
                const proximo = l.diasRestantes >= 0 && l.diasRestantes <= 30;

                return (
                  <tr key={l.idLote}>
                    <td className="fw-bold font-monospace">{l.codigoLote}</td>
                    <td className="fw-semibold text-dark">{l.nombreReactivo}</td>
                    <td className="text-uppercase small text-muted">{l.nombreMarca}</td>
                    <td>{l.fechaIngreso}</td>
                    <td className={vencido || proximo ? 'text-danger fw-semibold' : ''}>
                      {l.fechaVencimiento}
                    </td>
                    <td>
                      {l.cantidadIngresada} {l.unidadMedida}
                    </td>
                    <td>
                      <span className={`fw-bold ${proximo || vencido ? 'text-warning' : 'text-success'}`}>
                        {l.stockDisponible} {l.unidadMedida}
                      </span>
                    </td>
                    <td>
                      {vencido ? (
                        <span className="badge bg-danger rounded-pill px-3">Vencido</span>
                      ) : proximo ? (
                        <span className="badge bg-warning text-dark rounded-pill px-3">
                          Próximo a Vencer
                        </span>
                      ) : (
                        <span className="badge bg-success rounded-pill px-3">Vigente</span>
                      )}
                    </td>
                    {onEditarLote && (
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                          onClick={() => onEditarLote(l)}
                          title={`Editar lote ${l.codigoLote}`}
                        >
                          <i className="bi bi-pencil-square"></i>
                          <span>Editar</span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}