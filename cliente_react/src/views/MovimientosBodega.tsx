import { useState, useEffect } from 'react';
import { useLoaderData, useSearchParams, useActionData, useRevalidator } from 'react-router-dom';
import { getReactivos } from '../services/ReactivoService';
import axiosInstance from '../services/axiosInstance';
import type { Reactivo } from '../types/reactivo';
import { formatearFecha, calcularDiasRestantes } from '../utils/fechaUtils';
import TablaLotes, { type LoteItem } from '../components/TablaLotes';
import TablaBitacora from '../components/TablaBitacora';
import ModalLote, { type OpcionSelect } from '../components/ModalLote';
import ModalDespacho from '../components/ModalDespacho';
import ModalMerma from '../components/ModalMerma';
import type { MarcaItem } from '../components/ModalGestionMarcas';
import ModalEditarMovimiento, { type MovimientoEditable } from '../components/ModalEditarMovimiento';
import ModalEditarLote from '../components/ModalEditarLote';

interface MovimientoItem {
  idMovimiento: number;
  tipoMovimiento: string;
  fechaMovimiento: string;
  nombreReactivo: string;
  codigoLote: string;
  cantidad: number;
  unidadMedida: string;
  observacion: string;
}

const extractArray = (res: any) =>
  Array.isArray(res?.data) ? res.data : res?.data?.data || [];

export async function loader() {
  const [reactivos, lotesRes, movsRes, marcasRes, asignaturasRes, docentesRes] = await Promise.all([
    getReactivos(),
    axiosInstance.get('/lotes').catch(() => ({ data: [] })),
    axiosInstance.get('/movimientos').catch(() => ({ data: [] })),
    axiosInstance.get('/marcas').catch(() => ({ data: [] })),
    axiosInstance.get('/asignaturas').catch(() => ({ data: [] })),
    axiosInstance.get('/docentes').catch(() => ({ data: [] })),
  ]);

  const marcas: MarcaItem[] = extractArray(marcasRes).map((m: any) => ({
    id: Number(m.idMarca ?? m.id_marca ?? m.id),
    nombre: m.nombreMarca ?? m.nombre_marca ?? 'Sin marca',
    estado: Number(m.estado ?? 1),
  }));

  const asignaturas: OpcionSelect[] = extractArray(asignaturasRes).map((a: any) => ({
    id: Number(a.idAsignatura ?? a.id_asignatura ?? a.id),
    nombre: `${a.codigoAsignatura ?? a.codigo_asignatura ?? ''} - ${a.nombreAsignatura ?? a.nombre_asignatura ?? ''}`.trim(),
  }));

  const docentes: OpcionSelect[] = extractArray(docentesRes).map((d: any) => ({
    id: Number(d.idDocente ?? d.id_docente ?? d.id),
    nombre: `${d.nombres ?? ''} ${d.apellidoPaterno ?? d.apellido_paterno ?? ''}`.trim(),
  }));

  const lotes: LoteItem[] = extractArray(lotesRes).map((l: any) => {
    const idLote = Number(l.idLote ?? l.id_lote ?? l.id);
    const idReactivo = Number(l.idReactivo ?? l.id_reactivo ?? 0);
    const idMarca = Number(l.idMarca ?? l.id_marca ?? 0);
    const reactivo = reactivos.find((r) => Number(r.idReactivo) === idReactivo);
    const marca = marcas.find((m) => m.id === idMarca);
    const fechaVenc = l.fechaVencimiento ?? l.fecha_vencimiento ?? '';

    return {
      idLote,
      codigoLote: l.codigoLote ?? l.codigo_lote ?? `LT-${String(idLote).padStart(3, '0')}`,
      idReactivo,
      nombreReactivo: reactivo?.nombreQuimico ?? l.nombreQuimico ?? `Reactivo #${idReactivo}`,
      unidadMedida: reactivo?.unidadMedida ?? 'unid',
      nombreMarca: marca?.nombre ?? l.nombreMarca ?? l.marca?.nombreMarca ?? 'Genérica',
      fechaIngreso: formatearFecha(l.fechaIngreso ?? l.fecha_ingreso ?? ''),
      fechaVencimiento: formatearFecha(fechaVenc),
      cantidadIngresada: Number(l.cantidadIngresada ?? l.cantidad_ingresada ?? 0),
      stockDisponible: Number(l.stockDisponible ?? l.stock_disponible ?? 0),
      diasRestantes: calcularDiasRestantes(fechaVenc),
      estado: l.estado !== undefined ? Number(l.estado) : 1,
    };
  });

  const movimientos: MovimientoItem[] = extractArray(movsRes).map((m: any) => {
    const idMov = Number(m.idMovimiento ?? m.id_movimiento ?? m.id);
    const idLote = Number(m.idLote ?? m.id_lote ?? 0);
    const lote = lotes.find((lt) => lt.idLote === idLote);

    return {
      idMovimiento: idMov,
      tipoMovimiento: m.tipoMovimiento ?? m.tipo_movimiento ?? 'Movimiento',
      fechaMovimiento: formatearFecha(m.fechaMovimiento ?? m.fecha_movimiento ?? ''),
      nombreReactivo: lote?.nombreReactivo ?? m.nombreQuimico ?? 'Reactivo',
      codigoLote: lote?.codigoLote ?? `LT-${String(idLote).padStart(3, '0')}`,
      cantidad: Number(m.cantidad ?? 0),
      unidadMedida: lote?.unidadMedida ?? 'unid',
      observacion: m.observacion ?? '-',
    };
  });

  return { reactivos, lotes, movimientos, marcas, asignaturas, docentes };
}

export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  const data = Object.fromEntries(formData);
  const tipoOperacion = String(data.tipoOperacion || '');

  try {
    if (tipoOperacion === 'recepcionar_lote') {
      const cantidad = Number(data.cantidadIngresada);
      await axiosInstance.post('/lotes', {
        idReactivo: Number(data.idReactivo),
        idMarca: Number(data.idMarca || 1),
        fechaIngreso: data.fechaIngreso,
        fechaVencimiento: data.fechaVencimiento,
        cantidadIngresada: cantidad,
        stockDisponible: cantidad,
      });
      return { ok: true, mensaje: 'Nuevo lote recepcionado y stock actualizado correctamente.' };
    }

    if (tipoOperacion === 'despacho_docencia') {
      await axiosInstance.post('/movimientos', {
        idLote: Number(data.idLote),
        tipoMovimiento: 'Despacho',
        cantidad: Number(data.cantidad),
        idAsignatura: Number(data.idAsignatura),
        idDocente: Number(data.idDocente),
        actividadPractica: String(data.actividadPractica || ''),
        observacion: String(data.observacion || ''),
      });
      return { ok: true, mensaje: 'Salida / despacho registrado con trazabilidad académica.' };
    }

    if (tipoOperacion === 'declarar_merma') {
      const borrarLoteCompleto = String(data.borrarLoteCompleto || '').toLowerCase() === 'true';
      const alcanceMerma = String(
        data.alcanceMerma || (borrarLoteCompleto ? 'COMPLETO' : 'PARCIAL')
      );

      const resp = await axiosInstance.post('/mermas', {
        idLote: Number(data.idLote),
        tipoAjuste: String(data.tipoAjuste || 'Salida'),
        motivoAjuste: String(data.motivoAjuste || 'Vencimiento'),
        cantidadAfectada: Number(data.cantidadAfectada),
        borrarLoteCompleto,
        alcance: alcanceMerma,
        observacion: String(data.observacion || ''),
      });

      return {
        ok: true,
        mensaje:
          resp?.data?.message ||
          (borrarLoteCompleto
            ? 'Merma registrada y lote dado de baja por completo.'
            : 'Ajuste / merma registrado correctamente en el inventario.'),
      };
    }

    return { ok: false, error: 'Operación no reconocida.' };
  } catch (error: any) {
    console.error('Error en operación de bodega:', error);
    return {
      ok: false,
      error:
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        'No se pudo registrar la operación en el servidor.',
    };
  }
}

export default function MovimientosBodega() {
  const { reactivos, lotes, movimientos, marcas, asignaturas, docentes } = useLoaderData() as {
    reactivos: Reactivo[];
    lotes: LoteItem[];
    movimientos: MovimientoItem[];
    marcas: MarcaItem[];
    asignaturas: OpcionSelect[];
    docentes: OpcionSelect[];
  };

  const actionData = useActionData() as { ok?: boolean; mensaje?: string; error?: string } | undefined;
  const [searchParams, setSearchParams] = useSearchParams();

  const [tabActiva, setTabActiva] = useState<'lotes' | 'bitacora'>('lotes');
  const [modalAbierto, setModalAbierto] = useState<'lote' | 'despacho' | 'merma' | null>(null);
  const [reactivoPreseleccionado, setReactivoPreseleccionado] = useState<string>('');
  const [lotePreseleccionado, setLotePreseleccionado] = useState<string>('');

  const lotesVigentes = lotes.filter((l) => {
    const estadoActivo = l.estado === undefined || Number(l.estado) !== 0;
    return estadoActivo && Number(l.stockDisponible ?? 0) > 0;
  });

  useEffect(() => {
    const idReponer = searchParams.get('reponer');
    const idMerma = searchParams.get('merma');

    if (idReponer) {
      setReactivoPreseleccionado(idReponer);
      setModalAbierto('lote');
    } else if (idMerma) {
      setLotePreseleccionado(idMerma);
      setModalAbierto('merma');
    }
  }, [searchParams]);

  useEffect(() => {
    if (actionData?.ok) {
      cerrarModal();
    }
  }, [actionData]);

  const cerrarModal = () => {
    setModalAbierto(null);
    setReactivoPreseleccionado('');
    setLotePreseleccionado('');
    if (searchParams.has('reponer') || searchParams.has('merma')) {
      setSearchParams({});
    }
  };

  const revalidator = useRevalidator();
  const [movimientoAEditar, setMovimientoAEditar] = useState<MovimientoEditable | null>(null);
  const [mensajeEdicion, setMensajeEdicion] = useState<string | null>(null);
  const [loteAEditar, setLoteAEditar] = useState<LoteItem | null>(null);

  return (
    <div className="container mt-4 mb-5">
      {/* Encabezado */}
      <div
        className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 bg-dark text-white p-4 rounded-3 shadow-sm no-print"
        style={{ border: '1px solid rgba(255, 255, 255, 0.12)' }}
      >
        <div>
          <h2 className="fw-bold m-0 mb-1" style={{ color: '#ffffff' }}>
            <i className="bi bi-arrow-left-right me-1"></i> Gestión de Lotes y Movimientos de Bodega
          </h2>
          <p className="small m-0" style={{ color: '#cbd5e1' }}>
            Recepción de compras, control físico de envases y ajuste de mermas
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModalAbierto('lote')}
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
          >
            Recepcionar Nuevo Lote
          </button>
          <button
            type="button"
            onClick={() => setModalAbierto('despacho')}
            className="btn btn-outline-light btn-sm d-flex align-items-center gap-1"
          >
            Registrar Despacho
          </button>
          <button
            type="button"
            onClick={() => setModalAbierto('merma')}
            className="btn btn-danger btn-sm d-flex align-items-center gap-1"
          >
            Declarar Merma / Ajuste
          </button>
        </div>
      </div>

      {/* Feedback de operación */}
      {actionData?.mensaje && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          ✅ {actionData.mensaje}
        </div>
      )}
      {actionData?.error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          ⚠️ {actionData.error}
        </div>
      )}

      {mensajeEdicion && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          ✅ {mensajeEdicion}
        </div>
      )}

      {/* Pestañas de navegación */}
      <div className="d-flex gap-2 mb-3">
        <button
          type="button"
          onClick={() => setTabActiva('lotes')}
          className={`btn btn-sm fw-semibold ${
            tabActiva === 'lotes' ? 'btn-primary' : 'btn-outline-secondary border-0'
          }`}
        >
          Lotes Físicos Vigentes
        </button>
        <button
          type="button"
          onClick={() => setTabActiva('bitacora')}
          className={`btn btn-sm fw-semibold ${
            tabActiva === 'bitacora' ? 'btn-primary' : 'btn-outline-secondary border-0'
          }`}
        >
          Bitácora de Transacciones
        </button>
      </div>

      {/* Tablas */}
      {tabActiva === 'lotes' && (
        <TablaLotes
          lotes={lotesVigentes}
          onEditarLote={(lote) => {
            setMensajeEdicion(null);
            setLoteAEditar(lote);
          }}
        />
      )}

      {tabActiva === 'bitacora' && (
        <TablaBitacora
          movimientos={movimientos}
          onEditarMovimiento={(mov: MovimientoItem) => {
            setMensajeEdicion(null);
            setMovimientoAEditar(mov);
          }}
        />
      )}

      {/* Modales */}
      {modalAbierto === 'lote' && (
        <ModalLote
          reactivos={reactivos}
          marcas={marcas}
          reactivoPreseleccionado={reactivoPreseleccionado}
          onClose={cerrarModal}
        />
      )}

      {modalAbierto === 'despacho' && (
        <ModalDespacho
          lotes={lotesVigentes}
          asignaturas={asignaturas}
          docentes={docentes}
          onClose={cerrarModal}
        />
      )}

      {modalAbierto === 'merma' && (
        <ModalMerma
          lotes={lotesVigentes}
          lotePreseleccionado={lotePreseleccionado}
          onClose={cerrarModal}
        />
      )}

      {loteAEditar && (
        <ModalEditarLote
          lote={loteAEditar}
          marcas={marcas}
          onClose={() => setLoteAEditar(null)}
          onGuardado={(msg) => {
            setMensajeEdicion(msg);
            revalidator.revalidate();
          }}
        />
      )}

      {movimientoAEditar && (
        <ModalEditarMovimiento
          movimiento={movimientoAEditar}
          onClose={() => setMovimientoAEditar(null)}
          onGuardado={(msg) => {
            setMensajeEdicion(msg);
            revalidator.revalidate();
          }}
        />
      )}
    </div>
  );
}