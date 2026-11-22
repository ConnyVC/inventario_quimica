import { useState, useEffect, useCallback } from 'react';
import { getReporteConsumo } from '../services/ReporteServices';
import axiosInstance from '../services/axiosInstance';
import { extractArray, formatearFechaCorta } from '../utils/reportesUtils';
import TablaConsumoAsignatura from '../components/TablaConsumoAsignatura';
import TablaProyeccionInsumos from '../components/TablaProyeccionInsumos';
import TablaHistorialMermas from '../components/TablaHistorialMermas';

export default function Reportes() {
  const [asignaturas, setAsignaturas] = useState<any[]>([]);
  const [docentes, setDocentes] = useState<any[]>([]);
  const [consumos, setConsumos] = useState<any[]>([]);
  const [proyecciones, setProyecciones] = useState<any[]>([]);
  const [mermas, setMermas] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [vistaActiva, setVistaActiva] = useState<'consumos' | 'proyeccion' | 'mermas'>('consumos');

  const [idAsignatura, setIdAsignatura] = useState<string>('');
  const [periodoAcademico, setPeriodoAcademico] = useState<string>('Segundo Semestre 2026');
  const [idDocente, setIdDocente] = useState<string>('');

  const ejecutarFiltrado = useCallback(
    async (periodoActual: string, asignaturaActual: string, docenteActual: string) => {
      setLoading(true);
      try {
        const res = await getReporteConsumo({
          idAsignatura: asignaturaActual || undefined,
          idDocente: docenteActual || undefined,
          periodo: periodoActual,
        });

        const payload = res?.data?.data ?? res?.data ?? res ?? {};

        setConsumos(Array.isArray(payload.consumos) ? payload.consumos : extractArray(payload));
        setProyecciones(Array.isArray(payload.proyecciones) ? payload.proyecciones : []);
        setMermas(Array.isArray(payload.mermas) ? payload.mermas : []);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const cargarFiltros = async () => {
      const [resAsignaturas, resDocentes] = await Promise.all([
        axiosInstance.get('/asignaturas').catch(() => ({ data: [] })),
        axiosInstance.get('/docentes').catch(() => ({ data: [] })),
      ]);

      const listaAsig = extractArray(resAsignaturas).map((a: any) => ({
        id: Number(a.idAsignatura ?? a.id_asignatura ?? a.id),
        codigo: a.codigoAsignatura ?? a.codigo_asignatura ?? '',
        nombre: a.nombreAsignatura ?? a.nombre_asignatura ?? a.nombre ?? '',
      }));

      const listaDoc = extractArray(resDocentes).map((d: any) => ({
        id: Number(d.idDocente ?? d.id_docente ?? d.id),
        nombreCompleto: `${d.nombres ?? ''} ${d.apellidoPaterno ?? d.apellido_paterno ?? ''} ${
          d.apellidoMaterno ?? d.apellido_materno ?? ''
        }`
          .replace(/\s+/g, ' ')
          .trim(),
      }));

      setAsignaturas(listaAsig);
      setDocentes(listaDoc);
    };

    cargarFiltros();
  }, []);

  useEffect(() => {
    ejecutarFiltrado(periodoAcademico, idAsignatura, idDocente);
  }, [idAsignatura, periodoAcademico, idDocente, ejecutarFiltrado]);

  const descargarCsv = (filename: string, headers: string[], rows: any[][]) => {
    const escapar = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv =
      '\uFEFF' +
      [headers.map(escapar).join(';'), ...rows.map((r) => r.map(escapar).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportarConsumos = (filasOrdenadas: any[]) => {
    descargarCsv(
      'consumo_catedras.csv',
      [
        'Cod. Asignatura',
        'Actividad Practica',
        'Docente Responsable',
        'Reactivo Quimico',
        'Cantidad Entregada',
        'Unidad',
        'Fecha Retiro',
      ],
      filasOrdenadas.map((item: any) => [
        item.codigoAsignatura || 'N/A',
        item.actividadPractica || '',
        item.docenteResponsable || 'N/A',
        item.reactivoQuimico || 'N/A',
        item.cantidadEntregada ?? 0,
        item.unidadMedida || '',
        item.fechaRetiro ? formatearFechaCorta(item.fechaRetiro) : 'N/A',
      ])
    );
  };

  const handleExportarProyeccion = (filasOrdenadas: any[]) => {
    descargarCsv(
      'proyeccion_insumos.csv',
      [
        'Reactivo Quimico',
        'Formula',
        'Stock Actual',
        'Punto Reorden',
        'Consumo Periodo',
        'Unidad',
        'Estado',
      ],
      filasOrdenadas.map((p: any) => [
        p.nombreQuimico,
        p.formulaQuimica || '',
        p.stockActual,
        p.puntoReorden,
        p.consumidoPeriodo,
        p.unidadMedida,
        p.estadoProyeccion,
      ])
    );
  };

  const handleExportarMermas = (filasOrdenadas: any[]) => {
    descargarCsv(
      'historial_mermas_ajustes.csv',
      [
        'Fecha',
        'Reactivo Quimico',
        'Tipo Ajuste',
        'Motivo',
        'Cantidad Afectada',
        'Unidad',
        'Observacion',
      ],
      filasOrdenadas.map((m: any) => [
        m.fechaAjuste ? formatearFechaCorta(m.fechaAjuste) : 'N/A',
        m.nombreReactivo || 'Reactivo',
        m.tipoAjuste || 'N/A',
        m.motivoAjuste || '-',
        m.cantidadAfectada ?? 0,
        m.unidadMedida || '',
        m.observacion || '-',
      ])
    );
  };

  return (
    <main className="container-fluid px-4 py-4">
      {/* ENCABEZADO */}
      <div
        className="d-flex justify-content-between align-items-center mb-4 bg-dark text-white p-4 rounded-3 shadow-sm"
        style={{ border: '1px solid rgba(255, 255, 255, 0.12)' }}
      >
        <div className="text-start">
          <h4 className="fw-bold mb-1" style={{ color: '#ffffff' }}>
            <i className="bi bi-file-earmark-bar-graph me-1"></i>Reportes de Trazabilidad y
            Proyección
          </h4>
          <p className="small mb-0" style={{ color: '#cbd5e1' }}>
            Consumo real por cátedras prácticas e insumos requeridos para compras
          </p>
        </div>
      </div>

      {/* FILTROS */}
      <div className="card border-0 shadow-sm rounded-3 mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label className="form-label small fw-bold text-muted">Asignatura</label>
              <select
                className="form-select form-select-sm"
                value={idAsignatura}
                onChange={(e) => setIdAsignatura(e.target.value)}
              >
                <option value="">Todas las Asignaturas</option>
                {asignaturas.map((asig) => (
                  <option key={asig.id} value={String(asig.id)}>
                    {asig.codigo ? `${asig.codigo} - ${asig.nombre}` : asig.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-bold text-muted">Periodo Académico</label>
              <select
                className="form-select form-select-sm"
                value={periodoAcademico}
                onChange={(e) => setPeriodoAcademico(e.target.value)}
              >
                <option value="Primer Semestre 2026">Primer Semestre 2026</option>
                <option value="Segundo Semestre 2026">Segundo Semestre 2026</option>
                <option value="Todos">Anual / Todos</option>
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-bold text-muted">Docente Responsable</label>
              <select
                className="form-select form-select-sm"
                value={idDocente}
                onChange={(e) => setIdDocente(e.target.value)}
              >
                <option value="">Filtrar por profesor...</option>
                {docentes.map((doc) => (
                  <option key={doc.id} value={String(doc.id)}>
                    {doc.nombreCompleto}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* PESTAÑAS */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          onClick={() => setVistaActiva('consumos')}
          className={`btn btn-sm fw-semibold ${
            vistaActiva === 'consumos' ? 'btn-primary' : 'btn-outline-secondary'
          }`}
        >
          Consumo por Asignatura y Cátedra
        </button>
        <button
          type="button"
          onClick={() => setVistaActiva('proyeccion')}
          className={`btn btn-sm fw-semibold ${
            vistaActiva === 'proyeccion' ? 'btn-primary' : 'btn-outline-secondary'
          }`}
        >
          Proyección de Insumos
        </button>
        <button
          type="button"
          onClick={() => setVistaActiva('mermas')}
          className={`btn btn-sm fw-semibold ${
            vistaActiva === 'mermas' ? 'btn-primary' : 'btn-outline-secondary'
          }`}
        >
          Historial de Mermas y Ajustes
        </button>
      </div>

      {vistaActiva === 'consumos' && (
        <TablaConsumoAsignatura
          consumos={consumos}
          loading={loading}
          onExportarCsv={handleExportarConsumos}
          onImprimir={() => window.print()}
        />
      )}

      {vistaActiva === 'proyeccion' && (
        <TablaProyeccionInsumos
          proyecciones={proyecciones}
          onExportarCsv={handleExportarProyeccion}
        />
      )}

      {vistaActiva === 'mermas' && (
        <TablaHistorialMermas
          mermas={mermas}
          onExportarCsv={handleExportarMermas}
        />
      )}
    </main>
  );
}