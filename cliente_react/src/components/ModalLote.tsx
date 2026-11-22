import { useState, useEffect, useMemo } from 'react';
import { Form } from 'react-router-dom';
import type { Reactivo } from '../types/reactivo';
import axiosInstance from '../services/axiosInstance';
import ModalNuevaMarca from './ModalNuevaMarca';
import ModalGestionMarcas, { type MarcaItem } from './ModalGestionMarcas';

export interface OpcionSelect {
  id: number;
  nombre: string;
}

interface ModalLoteProps {
  reactivos: Reactivo[];
  marcas: MarcaItem[];
  reactivoPreseleccionado: string;
  marcaInicialId?: number | string;
  onClose: () => void;
}

export default function ModalLote({
  reactivos,
  marcas,
  reactivoPreseleccionado,
  marcaInicialId = '',
  onClose,
}: ModalLoteProps) {
  const hoyISO = new Date().toISOString().split('T')[0];

  const [listaMarcas, setListaMarcas] = useState<MarcaItem[]>(marcas);
  const [idMarcaSeleccionada, setIdMarcaSeleccionada] = useState<string>('');
  const [mostrarModalMarca, setMostrarModalMarca] = useState(false);
  const [mostrarGestionMarcas, setMostrarGestionMarcas] = useState(false);
  const [errorMarca, setErrorMarca] = useState('');
  const [eliminando, setEliminando] = useState(false);

  const marcasDisponibles = listaMarcas.filter(
    (m) => Number(m.estado) === 1 || String(m.id) === String(marcaInicialId)
  );

  useEffect(() => {
    setListaMarcas(marcas);
  }, [marcas]);

  useEffect(() => {
    if (marcaInicialId) {
      setIdMarcaSeleccionada(String(marcaInicialId));
      return;
    }

    const activas = listaMarcas.filter((m) => Number(m.estado) === 1);
    const actualSigueActiva = activas.some((m) => String(m.id) === idMarcaSeleccionada);

    if (!actualSigueActiva) {
      setIdMarcaSeleccionada(activas[0] ? String(activas[0].id) : '');
    }
  }, [listaMarcas, marcaInicialId]);

  const handleMarcaCreada = (nuevaMarca: MarcaItem) => {
    const marcaConEstado: MarcaItem = {
      ...nuevaMarca,
      estado: nuevaMarca.estado ?? 1,
    };
    setListaMarcas((prev) => [...prev, marcaConEstado]);
    if (marcaConEstado.id) {
      setIdMarcaSeleccionada(String(marcaConEstado.id));
    }
    setErrorMarca('');
  };

  const handleActualizarMarcas = (actualizadas: MarcaItem[]) => {
    setListaMarcas(actualizadas);
    const activas = actualizadas.filter((m) => Number(m.estado) === 1);
    const sigueDisponible = activas.some(
      (m) => String(m.id) === idMarcaSeleccionada || String(m.id) === String(marcaInicialId)
    );
    if (!sigueDisponible) {
      setIdMarcaSeleccionada(activas[0] ? String(activas[0].id) : '');
    }
  };

  const handleEliminarMarca = async (idMarca: number) => {
    if (!idMarca) return;
    const marcaObj = listaMarcas.find((m) => m.id === idMarca);
    if (!window.confirm(`¿Eliminar la marca "${marcaObj?.nombre ?? ''}"?`)) return;

    setErrorMarca('');
    setEliminando(true);
    try {
      await axiosInstance.delete(`/marcas/${idMarca}`);
      const restantes = listaMarcas.filter((m) => m.id !== idMarca);
      setListaMarcas(restantes);
      const primeraActiva = restantes.find((m) => Number(m.estado) === 1);
      setIdMarcaSeleccionada(primeraActiva ? String(primeraActiva.id) : '');
    } catch (err: any) {
      setErrorMarca(
        err?.response?.data?.message ||
          'No se pudo eliminar la marca (puede tener lotes asociados; considera inactivarla).'
      );
    } finally {
      setEliminando(false);
    }
  };

  const reactivosOrdenados = useMemo(() => {
    return [...reactivos].sort((a, b) => {
      const nombreA = String(a.nombreQuimico ?? '').trim();
      const nombreB = String(b.nombreQuimico ?? '').trim();
      return nombreA.localeCompare(nombreB, 'es', { sensitivity: 'base' });
    });
  }, [reactivos]);

  return (
    <>
      <div className="modal fade show d-block bg-dark bg-opacity-50" tabIndex={-1}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title fw-bold">Recepcionar Nuevo Lote (Ingreso de Stock)</h5>
              <button type="button" className="btn-close" onClick={onClose} />
            </div>
            <Form method="POST">
              <input type="hidden" name="tipoOperacion" value="recepcionar_lote" />
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label fw-semibold">Reactivo Químico</label>
                  <select
                    name="idReactivo"
                    className="form-select"
                    defaultValue={reactivoPreseleccionado}
                    required
                  >
                    <option value="">-- Seleccione reactivo --</option>
                    {reactivosOrdenados.map((r) => (
                      <option key={r.idReactivo} value={String(r.idReactivo)}>
                        {r.nombreQuimico} ({r.unidadMedida})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">Marca / Fabricante</label>
                  <div className="input-group">
                    <select
                      name="idMarca"
                      className="form-select"
                      value={idMarcaSeleccionada}
                      onChange={(e) => {
                        setIdMarcaSeleccionada(e.target.value);
                        if (errorMarca) setErrorMarca('');
                      }}
                      required
                    >
                      {marcasDisponibles.length === 0 ? (
                        <option value="">-- Sin marcas activas, agrega una con + --</option>
                      ) : (
                        marcasDisponibles.map((m) => (
                          <option key={m.id} value={String(m.id)}>
                            {m.nombre} {Number(m.estado) !== 1 ? '(Inactiva)' : ''}
                          </option>
                        ))
                      )}
                    </select>

                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      title="Agregar nueva marca"
                      onClick={() => setMostrarModalMarca(true)}
                    >
                      +
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline-warning"
                      title="Activar / inactivar marcas"
                      onClick={() => setMostrarGestionMarcas(true)}
                    >
                      Estado
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      title="Eliminar marca seleccionada"
                      disabled={!idMarcaSeleccionada || eliminando}
                      onClick={() => handleEliminarMarca(Number(idMarcaSeleccionada))}
                    >
                      {eliminando ? '...' : '🗑'}
                    </button>
                  </div>
                  {errorMarca && (
                    <div className="form-text text-danger small mt-1">{errorMarca}</div>
                  )}
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-semibold">Fecha de Ingreso</label>
                    <input
                      type="date"
                      name="fechaIngreso"
                      className="form-control"
                      defaultValue={hoyISO}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Fecha de Vencimiento</label>
                    <input
                      type="date"
                      name="fechaVencimiento"
                      className="form-control"
                      required
                    />
                  </div>
                </div>

                <div className="mb-2">
                  <label className="form-label fw-semibold">
                    Cantidad Ingresada (según unidad del reactivo)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    name="cantidadIngresada"
                    className="form-control"
                    placeholder="Ej: 500"
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Guardar Ingreso de Lote
                </button>
              </div>
            </Form>
          </div>
        </div>
      </div>

      {mostrarModalMarca && (
        <ModalNuevaMarca
          marcasExistentes={listaMarcas}
          onClose={() => setMostrarModalMarca(false)}
          onMarcaCreada={handleMarcaCreada}
        />
      )}

      {mostrarGestionMarcas && (
        <ModalGestionMarcas
          marcas={listaMarcas}
          onClose={() => setMostrarGestionMarcas(false)}
          onActualizarMarcas={handleActualizarMarcas}
        />
      )}
    </>
  );
}