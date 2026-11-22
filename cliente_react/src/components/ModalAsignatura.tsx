import { useState, useEffect, type FormEvent } from 'react';
import axiosInstance from '../services/axiosInstance';
import type { OpcionSelect } from './ModalLote';

interface ModalAsignaturaProps {
  modo: 'crear' | 'editar';
  asignaturas: OpcionSelect[];
  asignaturaSeleccionadaId?: string;
  onClose: () => void;
  onGuardado: (nuevasAsignaturas: OpcionSelect[], idSeleccionar: string) => void;
}

export default function ModalAsignatura({
  modo,
  asignaturas,
  asignaturaSeleccionadaId,
  onClose,
  onGuardado,
}: ModalAsignaturaProps) {
  const actual =
    modo === 'editar' && asignaturaSeleccionadaId
      ? asignaturas.find((a) => String(a.id) === String(asignaturaSeleccionadaId))
      : undefined;

  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (modo === 'editar' && actual) {
      const partes = actual.nombre.split(' - ');
      if (partes.length > 1) {
        setCodigo(partes[0].trim());
        setNombre(partes.slice(1).join(' - ').trim());
      } else {
        setCodigo('');
        setNombre(actual.nombre.trim());
      }
    } else {
      setCodigo('');
      setNombre('');
    }
  }, [modo, actual]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');

    const codLimpio = codigo.trim().toUpperCase();
    const nomLimpio = nombre.trim().replace(/\s+/g, ' ');

    if (!codLimpio || !nomLimpio) {
      setError('Ingresa el código y el nombre de la asignatura.');
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        codigoAsignatura: codLimpio,
        nombreAsignatura: nomLimpio,
      };

      if (modo === 'crear') {
        const { data } = await axiosInstance.post('/asignaturas', payload);
        const raw = data?.data ?? data;
        const idCreado = Number(raw?.idAsignatura ?? raw?.id_asignatura ?? raw?.id ?? 0);
        const codFinal = String(
          raw?.codigoAsignatura ?? raw?.codigo_asignatura ?? codLimpio
        ).trim();
        const nomFinal = String(
          raw?.nombreAsignatura ?? raw?.nombre_asignatura ?? nomLimpio
        ).trim();

        const nueva: OpcionSelect = {
          id: idCreado,
          nombre: `${codFinal} - ${nomFinal}`,
        };

        onGuardado([...asignaturas, nueva], String(nueva.id));
        onClose();
      } else if (actual) {
        const { data } = await axiosInstance.put(`/asignaturas/${actual.id}`, payload);
        const raw = data?.data ?? data;
        const codFinal = String(
          raw?.codigoAsignatura ?? raw?.codigo_asignatura ?? codLimpio
        ).trim();
        const nomFinal = String(
          raw?.nombreAsignatura ?? raw?.nombre_asignatura ?? nomLimpio
        ).trim();

        const editada: OpcionSelect = {
          id: actual.id,
          nombre: `${codFinal} - ${nomFinal}`,
        };

        const actualizada = asignaturas.map((a) => (a.id === actual.id ? editada : a));
        onGuardado(actualizada, String(actual.id));
        onClose();
      }
    } catch (err: any) {
      const status = err?.response?.status;
      setError(
        err?.response?.data?.message ||
          `No se pudo ${modo === 'crear' ? 'agregar' : 'actualizar'} la asignatura${
            status ? ` (${status})` : ''
          }.`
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
            <h6 className="modal-title fw-bold mb-0">
              {modo === 'crear' ? 'Nueva Asignatura' : 'Editar Asignatura'}
            </h6>
            <button type="button" className="btn-close" onClick={onClose} disabled={guardando} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2 small mb-2" role="alert">
                  {error}
                </div>
              )}
              <div className="mb-2">
                <label className="form-label small fw-semibold">Código</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Ej: QUI-101"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="form-label small fw-semibold">Nombre de la asignatura</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Ej: Química General"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </div>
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