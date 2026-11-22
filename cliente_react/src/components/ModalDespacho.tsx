import { useState, useEffect, useMemo } from 'react';
import { Form } from 'react-router-dom';
import axiosInstance from '../services/axiosInstance';
import type { LoteItem } from './TablaLotes';
import type { OpcionSelect } from './ModalLote';
import ModalAsignatura from './ModalAsignatura';

interface ModalDespachoProps {
  lotes: LoteItem[];
  asignaturas: OpcionSelect[];
  docentes: OpcionSelect[];
  onClose: () => void;
}

function extraerNumeroLote(codigo: string): number {
  const match = String(codigo ?? '').match(/\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}

export default function ModalDespacho({
  lotes,
  asignaturas,
  docentes,
  onClose,
}: ModalDespachoProps) {
  const [listaAsignaturas, setListaAsignaturas] = useState<OpcionSelect[]>(asignaturas);
  const [idAsignaturaSel, setIdAsignaturaSel] = useState<string>('');
  const [idDocenteSel, setIdDocenteSel] = useState<string>('');
  const [errorAsignatura, setErrorAsignatura] = useState<string>('');
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);
  const [modalAsignatura, setModalAsignatura] = useState<'crear' | 'editar' | null>(null);

  useEffect(() => {
    setListaAsignaturas(asignaturas);
  }, [asignaturas]);

  const lotesDisponiblesOrdenados = useMemo(() => {
    return [...lotes]
      .filter((l) => {
        const estadoActivo = l.estado === undefined || Number(l.estado) !== 0;
        return estadoActivo && Number(l.stockDisponible ?? 0) > 0;
      })
      .sort((a, b) => {
        const numA = extraerNumeroLote(a.codigoLote);
        const numB = extraerNumeroLote(b.codigoLote);
        if (numA !== numB) return numA - numB;

        return String(a.codigoLote ?? '').localeCompare(
          String(b.codigoLote ?? ''),
          'es',
          { sensitivity: 'base' }
        );
      });
  }, [lotes]);

  const handleEliminarAsignatura = async (idStr: string) => {
    const id = Number(idStr);
    if (!id) return;

    const itemObj = listaAsignaturas.find((it) => it.id === id);
    if (!window.confirm(`¿Eliminar la asignatura "${itemObj?.nombre ?? ''}"?`)) {
      return;
    }

    setErrorAsignatura('');
    setEliminandoId(id);

    try {
      await axiosInstance.delete(`/asignaturas/${id}`);
      setListaAsignaturas((prev) => prev.filter((it) => it.id !== id));
      setIdAsignaturaSel('');
    } catch (err: any) {
      setErrorAsignatura(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          'No se pudo eliminar la asignatura (puede tener despachos asociados).'
      );
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <>
      <div className="modal fade show d-block bg-dark bg-opacity-50" tabIndex={-1}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title fw-bold">Registrar Salida / Despacho a Cátedra</h5>
              <button type="button" className="btn-close" onClick={onClose} />
            </div>
            <Form method="POST">
              <input type="hidden" name="tipoOperacion" value="despacho_docencia" />
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label fw-semibold">Lote Físico a Descontar</label>
                  <select name="idLote" className="form-select" required>
                    <option value="">-- Seleccione lote con saldo --</option>
                    {lotesDisponiblesOrdenados.map((l) => (
                      <option key={l.idLote} value={String(l.idLote)}>
                        {l.codigoLote} - {l.nombreReactivo} (Disp: {l.stockDisponible}
                        {l.unidadMedida ? ` ${l.unidadMedida}` : ''})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Asignatura con +, Editar y Eliminar */}
                <div className="mb-3">
                  <label className="form-label fw-semibold">Asignatura</label>
                  <div className="input-group">
                    <select
                      name="idAsignatura"
                      className="form-select"
                      value={idAsignaturaSel}
                      onChange={(e) => {
                        setIdAsignaturaSel(e.target.value);
                        if (errorAsignatura) setErrorAsignatura('');
                      }}
                      required
                    >
                      <option value="">-- Seleccione ramo --</option>
                      {listaAsignaturas.map((a) => (
                        <option key={a.id} value={String(a.id)}>
                          {a.nombre}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      title="Agregar asignatura"
                      onClick={() => setModalAsignatura('crear')}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      title="Editar asignatura seleccionada"
                      disabled={!idAsignaturaSel}
                      onClick={() => setModalAsignatura('editar')}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      title="Eliminar asignatura seleccionada"
                      disabled={!idAsignaturaSel || eliminandoId === Number(idAsignaturaSel)}
                      onClick={() => handleEliminarAsignatura(idAsignaturaSel)}
                    >
                      {eliminandoId === Number(idAsignaturaSel) ? '...' : '🗑'}
                    </button>
                  </div>
                  {errorAsignatura && (
                    <div className="form-text text-danger small mt-1">{errorAsignatura}</div>
                  )}
                </div>

                {/* Docente Responsable (usuarios de tipo docente activos) */}
                <div className="mb-3">
                  <label className="form-label fw-semibold">Docente Responsable</label>
                  <select
                    name="idDocente"
                    className="form-select"
                    value={idDocenteSel}
                    onChange={(e) => setIdDocenteSel(e.target.value)}
                    required
                  >
                    <option value="">-- Seleccione docente activo --</option>
                    {docentes.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Actividad Práctica / Laboratorio</label>
                  <input
                    type="text"
                    name="actividadPractica"
                    className="form-control"
                    placeholder="Ej: Laboratorio N°2: Reacciones de Precipitación"
                    required
                  />
                </div>

                <div className="mb-2">
                  <label className="form-label fw-semibold">Cantidad Retirada</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    name="cantidad"
                    className="form-control"
                    placeholder="Ej: 50"
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Confirmar Despacho
                </button>
              </div>
            </Form>
          </div>
        </div>
      </div>

      {modalAsignatura && (
        <ModalAsignatura
          modo={modalAsignatura}
          asignaturas={listaAsignaturas}
          asignaturaSeleccionadaId={idAsignaturaSel}
          onClose={() => setModalAsignatura(null)}
          onGuardado={(nuevas, selId) => {
            setListaAsignaturas(nuevas);
            setIdAsignaturaSel(selId);
          }}
        />
      )}
    </>
  );
}