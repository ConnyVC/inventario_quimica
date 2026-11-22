import { useState, type FormEvent } from 'react';
import axiosInstance from '../services/axiosInstance';
import type { LoteItem } from './TablaLotes';
import type { MarcaItem } from './ModalGestionMarcas';

type Props = {
  lote: LoteItem;
  marcas: MarcaItem[];
  onClose: () => void;
  onGuardado: (mensaje: string) => void;
};

// Convierte "DD/MM/YYYY" a "YYYY-MM-DD" para inputs tipo date si viene formateada
function aInputDate(fechaStr: string): string {
  if (!fechaStr) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(fechaStr)) return fechaStr.slice(0, 10);
  const partes = fechaStr.split('/');
  if (partes.length === 3) {
    const [dd, mm, yyyy] = partes;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  return '';
}

export default function ModalEditarLote({
  lote,
  marcas,
  onClose,
  onGuardado,
}: Props) {
  const marcaEncontrada = marcas.find(
    (m) => m.nombre.toLowerCase() === String(lote.nombreMarca).toLowerCase()
  );

  const [idMarca, setIdMarca] = useState<string>(
    marcaEncontrada ? String(marcaEncontrada.id) : String(marcas[0]?.id ?? 1)
  );
  const [fechaVencimiento, setFechaVencimiento] = useState<string>(
    aInputDate(lote.fechaVencimiento)
  );
  const [cantidadIngresada, setCantidadIngresada] = useState<string>(
    String(lote.cantidadIngresada ?? '')
  );
  const [stockDisponible, setStockDisponible] = useState<string>(
    String(lote.stockDisponible ?? '')
  );
  const [guardando, setGuardando] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const cantInicial = Number(String(cantidadIngresada).replace(',', '.'));
    const stockAct = Number(String(stockDisponible).replace(',', '.'));

    if (Number.isNaN(cantInicial) || cantInicial <= 0) {
      setError('La cantidad inicial debe ser mayor a 0.');
      return;
    }
    if (Number.isNaN(stockAct) || stockAct < 0) {
      setError('El stock actual no puede ser negativo.');
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      await axiosInstance.put(`/lotes/${lote.idLote}`, {
        idMarca: Number(idMarca),
        fechaVencimiento,
        cantidadIngresada: cantInicial,
        stockDisponible: stockAct,
      });

      onGuardado(`Lote ${lote.codigoLote} actualizado correctamente.`);
      onClose();
    } catch (err: any) {
      console.error('Error al editar lote:', err);
      setError(
        err?.response?.data?.message || 'No se pudo actualizar el lote en el servidor.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="modal fade show d-block bg-dark bg-opacity-50"
      tabIndex={-1}
      onClick={onClose}
    >
      <div
        className="modal-dialog modal-dialog-centered"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content text-start">
          <div className="modal-header">
            <div>
              <h5 className="modal-title fw-bold mb-0">
                Editar Lote {lote.codigoLote}
              </h5>
              <small className="text-muted">
                {lote.nombreReactivo} ({lote.unidadMedida})
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={guardando}
            />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2 small" role="alert">
                  ⚠️ {error}
                </div>
              )}

              <div className="mb-3">
                <label className="form-label fw-semibold">Marca / Fabricante</label>
                <select
                  className="form-select"
                  value={idMarca}
                  onChange={(e) => setIdMarca(e.target.value)}
                >
                  {marcas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Fecha de Vencimiento</label>
                <input
                  type="date"
                  className="form-control"
                  value={fechaVencimiento}
                  onChange={(e) => setFechaVencimiento(e.target.value)}
                  required
                />
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label fw-semibold">
                    Cant. Inicial ({lote.unidadMedida})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    className="form-control"
                    value={cantidadIngresada}
                    onChange={(e) => setCantidadIngresada(e.target.value)}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label fw-semibold">
                    Stock Actual ({lote.unidadMedida})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-control"
                    value={stockDisponible}
                    onChange={(e) => setStockDisponible(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={guardando}
              >
                {guardando ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}