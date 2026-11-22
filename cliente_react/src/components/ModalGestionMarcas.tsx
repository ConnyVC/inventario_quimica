import { useState } from 'react';
import axiosInstance from '../services/axiosInstance';

export interface MarcaItem {
  id: number;
  nombre: string;
  estado: number;
}

interface ModalGestionMarcasProps {
  marcas: MarcaItem[];
  onClose: () => void;
  onActualizarMarcas: (marcasActualizadas: MarcaItem[]) => void;
}

export default function ModalGestionMarcas({
  marcas,
  onClose,
  onActualizarMarcas,
}: ModalGestionMarcasProps) {
  const [actualizandoId, setActualizandoId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleToggleEstado = async (marca: MarcaItem) => {
    setError('');
    setActualizandoId(marca.id);
    const nuevoEstado = Number(marca.estado) === 1 ? 0 : 1;

    try {
      const { data } = await axiosInstance.patch(`/marcas/${marca.id}/estado`, {
        estado: nuevoEstado,
      });
      const raw = data?.data ?? data;
      const estadoFinal = Number(raw?.estado ?? nuevoEstado);

      const actualizadas = marcas.map((m) =>
        m.id === marca.id ? { ...m, estado: estadoFinal } : m
      );
      onActualizarMarcas(actualizadas);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || 'No se pudo cambiar el estado de la marca.'
      );
    } finally {
      setActualizandoId(null);
    }
  };

  return (
    <div
      className="modal fade show d-block bg-dark bg-opacity-50"
      tabIndex={-1}
      style={{ zIndex: 1060 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content shadow">
          <div className="modal-header">
            <h6 className="modal-title fw-bold mb-0">Activar / Inactivar Marcas</h6>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">
            {error && (
              <div className="alert alert-danger py-2 small mb-2" role="alert">
                {error}
              </div>
            )}

            {marcas.length === 0 ? (
              <p className="text-muted small mb-0">No hay marcas registradas.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {marcas.map((m) => {
                  const activa = Number(m.estado) === 1;
                  return (
                    <li
                      key={m.id}
                      className="list-group-item d-flex justify-content-between align-items-center px-0 py-2"
                    >
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-semibold small">{m.nombre}</span>
                        <span
                          className={`badge ${activa ? 'bg-success' : 'bg-secondary'}`}
                        >
                          {activa ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>

                      <button
                        type="button"
                        className={`btn btn-sm ${
                          activa ? 'btn-outline-warning' : 'btn-outline-success'
                        }`}
                        disabled={actualizandoId === m.id}
                        onClick={() => handleToggleEstado(m)}
                      >
                        {actualizandoId === m.id
                          ? '...'
                          : activa
                          ? 'Inactivar'
                          : 'Activar'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="modal-footer py-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}