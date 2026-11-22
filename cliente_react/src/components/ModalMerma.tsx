import { useEffect, useMemo, useState } from 'react';
import { Form } from 'react-router-dom';
import type { LoteItem } from './TablaLotes';

interface ModalMermaProps {
  lotes: LoteItem[];
  lotePreseleccionado: string;
  onClose: () => void;
}

function extraerNumeroLote(codigo: string): number {
  const match = String(codigo ?? '').match(/\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}

export default function ModalMerma({
  lotes,
  lotePreseleccionado,
  onClose,
}: ModalMermaProps) {
  const [idLoteSeleccionado, setIdLoteSeleccionado] = useState<string>(lotePreseleccionado);
  const [tipoAjuste, setTipoAjuste] = useState<string>('Salida');
  const [borrarLoteCompleto, setBorrarLoteCompleto] = useState<boolean>(false);
  const [cantidadManual, setCantidadManual] = useState<string>('');

  useEffect(() => {
    setIdLoteSeleccionado(lotePreseleccionado);
  }, [lotePreseleccionado]);

  const lotesOrdenados = useMemo(() => {
    return [...lotes].sort((a, b) => {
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

  const loteActual = useMemo(() => {
    return lotesOrdenados.find((l) => String(l.idLote) === String(idLoteSeleccionado)) ?? null;
  }, [lotesOrdenados, idLoteSeleccionado]);

  const stockDisponibleLote = Number(loteActual?.stockDisponible ?? 0);
  const esSalida = tipoAjuste === 'Salida';
  const esLoteCompletoActivo = esSalida && borrarLoteCompleto;

  const handleTipoAjusteChange = (nuevoTipo: string) => {
    setTipoAjuste(nuevoTipo);
    if (nuevoTipo !== 'Salida') {
      setBorrarLoteCompleto(false);
    }
  };

  const handleAlcanceChange = (valorAlcance: string) => {
    const completo = valorAlcance === 'COMPLETO';
    setBorrarLoteCompleto(completo);
    if (completo) {
      setCantidadManual(stockDisponibleLote > 0 ? String(stockDisponibleLote) : '');
    }
  };

  const handleLoteChange = (nuevoIdLote: string) => {
    setIdLoteSeleccionado(nuevoIdLote);
    if (borrarLoteCompleto) {
      const encontrado = lotesOrdenados.find((l) => String(l.idLote) === String(nuevoIdLote));
      const saldo = Number(encontrado?.stockDisponible ?? 0);
      setCantidadManual(saldo > 0 ? String(saldo) : '');
    }
  };

  const valorCantidadInput = esLoteCompletoActivo
    ? String(stockDisponibleLote)
    : cantidadManual;

  return (
    <div className="modal fade show d-block bg-dark bg-opacity-50" tabIndex={-1}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title fw-bold">Declarar Merma o Ajuste de Inventario</h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>
          <Form method="POST">
            <input type="hidden" name="tipoOperacion" value="declarar_merma" />
            <input
              type="hidden"
              name="borrarLoteCompleto"
              value={esLoteCompletoActivo ? 'true' : 'false'}
            />
            <div className="modal-body">
              <div className="mb-3">
                <label className="form-label fw-semibold">Lote Afectado</label>
                <select
                  name="idLote"
                  className="form-select"
                  value={idLoteSeleccionado}
                  onChange={(e) => handleLoteChange(e.target.value)}
                  required
                >
                  <option value="">-- Seleccione lote --</option>
                  {lotesOrdenados.map((l) => (
                    <option key={l.idLote} value={String(l.idLote)}>
                      {l.codigoLote} - {l.nombreReactivo} (Saldo: {l.stockDisponible}
                      {l.unidadMedida ? ` ${l.unidadMedida}` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label className="form-label fw-semibold">Tipo de Ajuste</label>
                  <select
                    name="tipoAjuste"
                    className="form-select"
                    value={tipoAjuste}
                    onChange={(e) => handleTipoAjusteChange(e.target.value)}
                    required
                  >
                    <option value="Salida">Salida (Merma / Baja)</option>
                    <option value="Entrada">Entrada (Ajuste Positivo)</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label fw-semibold">Motivo Codificado</label>
                  <select name="motivoAjuste" className="form-select" required>
                    <option value="Vencimiento">Vencimiento</option>
                    <option value="Contaminación">Contaminación</option>
                    <option value="Quiebre/Deterioro">Quiebre/Deterioro</option>
                    <option value="Ajuste Por Conteo">Ajuste Por Conteo</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
              </div>

              {esSalida && (
                <div className="mb-3">
                  <label className="form-label fw-semibold">Alcance de la Merma</label>
                  <select
                    name="alcanceMerma"
                    className="form-select"
                    value={borrarLoteCompleto ? 'COMPLETO' : 'PARCIAL'}
                    onChange={(e) => handleAlcanceChange(e.target.value)}
                  >
                    <option value="PARCIAL">Parte del lote (cantidad parcial)</option>
                    <option value="COMPLETO">Borrar lote completo (baja total del saldo)</option>
                  </select>
                  {esLoteCompletoActivo && loteActual && (
                    <div className="form-text text-danger fw-semibold">
                      Se dará de baja todo el saldo restante del lote ({stockDisponibleLote}
                      {loteActual.unidadMedida ? ` ${loteActual.unidadMedida}` : ''}).
                    </div>
                  )}
                </div>
              )}

              <div className="mb-3">
                <label className="form-label fw-semibold">Cantidad Afectada</label>
                <input
                  type="number"
                  step="0.01"
                  min={esLoteCompletoActivo ? '0' : '0.01'}
                  max={esSalida && loteActual ? String(stockDisponibleLote) : undefined}
                  name="cantidadAfectada"
                  className="form-control"
                  placeholder="Ej: 20"
                  value={valorCantidadInput}
                  onChange={(e) => setCantidadManual(e.target.value)}
                  readOnly={esLoteCompletoActivo}
                  required
                />
              </div>

              <div className="mb-2">
                <label className="form-label fw-semibold">Justificación / Observación</label>
                <input
                  type="text"
                  name="observacion"
                  className="form-control"
                  placeholder={
                    esLoteCompletoActivo
                      ? 'Ej: Lote completo dado de baja...'
                      : 'Detalle para auditoría interna...'
                  }
                  required
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-danger btn-sm"
                disabled={esLoteCompletoActivo && stockDisponibleLote <= 0}
              >
                {esLoteCompletoActivo ? 'Borrar Lote Completo' : 'Registrar Ajuste'}
              </button>
            </div>
          </Form>
        </div>
      </div>
    </div>
  );
}