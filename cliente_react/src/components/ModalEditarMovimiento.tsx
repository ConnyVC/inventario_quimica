import { useState, type FormEvent } from 'react';
import axiosInstance from '../services/axiosInstance';

export interface MovimientoEditable {
  idMovimiento: number;
  tipoMovimiento: string;
  fechaMovimiento?: string;
  nombreReactivo: string;
  codigoLote: string;
  cantidad: number;
  unidadMedida: string;
  observacion: string;
}

type Props = {
  movimiento: MovimientoEditable;
  onClose: () => void;
  onGuardado: (mensaje: string) => void;
};

export default function ModalEditarMovimiento({
  movimiento,
  onClose,
  onGuardado,
}: Props) {
  const [cantidad, setCantidad] = useState<string>(String(movimiento.cantidad ?? ''));
  const [observacion, setObservacion] = useState<string>(
    movimiento.observacion && movimiento.observacion !== '-' ? movimiento.observacion : ''
  );
  const [guardando, setGuardando] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cantidadNormalizada = Number(String(cantidad).replace(',', '.'));

    if (Number.isNaN(cantidadNormalizada) || cantidadNormalizada <= 0) {
      setError('La cantidad debe ser un número mayor a 0.');
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      await axiosInstance.put(`/movimientos/${movimiento.idMovimiento}`, {
        cantidad: cantidadNormalizada,
        observacion: observacion.trim(),
      });

      onGuardado(
        `Movimiento #${movimiento.idMovimiento} actualizado y stock recalculado correctamente.`
      );
      onClose();
    } catch (err: any) {
      console.error('Error al modificar movimiento:', err);
      setError(
        err?.response?.data?.message ||
          'No se pudo guardar la modificación del movimiento.'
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
                Modificar Movimiento #{movimiento.idMovimiento}
              </h5>
              <small className="text-muted">
                {movimiento.tipoMovimiento} · {movimiento.nombreReactivo} ({movimiento.codigoLote})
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
                <label htmlFor="edit-cantidad-mov" className="form-label fw-semibold">
                  Cantidad ({movimiento.unidadMedida || 'unid'})
                </label>
                <input
                  id="edit-cantidad-mov"
                  type="number"
                  step="any"
                  min="0.01"
                  className="form-control"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  required
                />
                <div className="form-text">
                  Se ajustará automáticamente el stock del lote y del reactivo.
                </div>
              </div>

              <div className="mb-2">
                <label htmlFor="edit-observacion-mov" className="form-label fw-semibold">
                  Observación
                </label>
                <textarea
                  id="edit-observacion-mov"
                  rows={2}
                  className="form-control"
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  placeholder="Detalle o motivo de la corrección..."
                />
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