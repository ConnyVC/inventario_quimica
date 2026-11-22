import { useState, type FormEvent } from 'react';
import axiosInstance from '../services/axiosInstance';
import type { MarcaItem } from './ModalGestionMarcas';

interface ModalNuevaMarcaProps {
  marcasExistentes: { id: number; nombre: string }[];
  onClose: () => void;
  onMarcaCreada: (nuevaMarca: MarcaItem) => void;
}

export default function ModalNuevaMarca({
  marcasExistentes,
  onClose,
  onMarcaCreada,
}: ModalNuevaMarcaProps) {
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');

    const limpio = nombre.trim().replace(/\s+/g, ' ');
    if (!limpio) {
      setError('Ingresa el nombre de la marca.');
      return;
    }

    const duplicada = marcasExistentes.some(
      (m) => m.nombre.trim().toLowerCase() === limpio.toLowerCase()
    );
    if (duplicada) {
      setError(`La marca "${limpio}" ya existe.`);
      return;
    }

    setGuardando(true);
    try {
      const { data } = await axiosInstance.post('/marcas', { nombreMarca: limpio });
      const raw = data?.data ?? data;

      const marcaCreada: MarcaItem = {
        id: Number(raw?.idMarca ?? raw?.id_marca ?? raw?.id ?? 0),
        nombre: String(raw?.nombreMarca ?? raw?.nombre_marca ?? raw?.nombre ?? limpio),
        estado: Number(raw?.estado ?? 1),
      };

      onMarcaCreada(marcaCreada);
      onClose();
    } catch (err: any) {
      const status = err?.response?.status;
      setError(
        err?.response?.data?.message ||
          `No se pudo crear la marca${status ? ` (${status})` : ''}.`
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="modal fade show d-block bg-dark bg-opacity-50"
      tabIndex={-1}
      style={{ zIndex: 1060 }}
    >
      <div className="modal-dialog modal-dialog-centered modal-sm">
        <div className="modal-content shadow">
          <div className="modal-header">
            <h6 className="modal-title fw-bold mb-0">Nueva Marca / Fabricante</h6>
            <button type="button" className="btn-close" onClick={onClose} disabled={guardando} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2 small mb-2" role="alert">
                  {error}
                </div>
              )}
              <label className="form-label small fw-semibold">Nombre de la marca</label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Ej: Merck"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className="modal-footer py-2">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
                disabled={guardando}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}