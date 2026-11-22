import { getReactivos } from './ReactivoService';
import axiosInstance from './axiosInstance';
import { calcularDiasRestantes, formatearFecha } from '../utils/fechaUtils';
import type { LoteItem } from '../components/TablaLotes';
import type { OpcionSelect } from '../components/ModalLote';
import type { MovimientoItem } from '../components/TablaBitacora';

const extractArray = (res: any) =>
  Array.isArray(res?.data) ? res.data : res?.data?.data || [];

export async function cargarDatosBodega() {
  const [reactivos, lotesRes, movsRes, marcasRes, asignaturasRes, docentesRes] =
    await Promise.all([
      getReactivos(),
      axiosInstance.get('/lotes').catch(() => ({ data: [] })),
      axiosInstance.get('/movimientos').catch(() => ({ data: [] })),
      axiosInstance.get('/marcas').catch(() => ({ data: [] })),
      axiosInstance.get('/asignaturas').catch(() => ({ data: [] })),
      axiosInstance.get('/docentes').catch(() => ({ data: [] })),
    ]);

  const marcas: OpcionSelect[] = extractArray(marcasRes).map((m: any) => ({
    id: Number(m.idMarca ?? m.id_marca ?? m.id),
    nombre: m.nombreMarca ?? m.nombre_marca ?? 'Sin marca',
  }));

  const asignaturas: OpcionSelect[] = extractArray(asignaturasRes).map((a: any) => ({
    id: Number(a.idAsignatura ?? a.id_asignatura ?? a.id),
    nombre: `${a.codigoAsignatura ?? a.codigo_asignatura ?? ''} - ${
      a.nombreAsignatura ?? a.nombre_asignatura ?? ''
    }`.trim(),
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
      codigoLote:
        l.codigoLote ?? l.codigo_lote ?? `LT-${String(idLote).padStart(3, '0')}`,
      idReactivo,
      nombreReactivo:
        reactivo?.nombreQuimico ?? l.nombreQuimico ?? `Reactivo #${idReactivo}`,
      unidadMedida: reactivo?.unidadMedida ?? 'unid',
      nombreMarca:
        marca?.nombre ?? l.nombreMarca ?? l.marca?.nombreMarca ?? 'Genérica',
      fechaIngreso: formatearFecha(l.fechaIngreso ?? l.fecha_ingreso ?? ''),
      fechaVencimiento: formatearFecha(fechaVenc),
      cantidadIngresada: Number(l.cantidadIngresada ?? l.cantidad_ingresada ?? 0),
      stockDisponible: Number(l.stockDisponible ?? l.stock_disponible ?? 0),
      diasRestantes: calcularDiasRestantes(fechaVenc),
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

export async function ejecutarOperacionBodega(
  data: Record<string, FormDataEntryValue>
): Promise<{ ok: boolean; mensaje?: string; error?: string }> {
  const tipoOperacion = String(data.tipoOperacion || '');

  try {
    if (tipoOperacion === 'recepcionar_lote') {
      const cantidad = Number(data.cantidadIngresada);
      await axiosInstance.post('/lotes', {
        idReactivo: Number(data.idReactivo),
        idMarca: Number(data.idMarca),
        fechaIngreso: data.fechaIngreso,
        fechaVencimiento: data.fechaVencimiento,
        cantidadIngresada: cantidad,
        stockDisponible: cantidad,
      });
      return {
        ok: true,
        mensaje: 'Nuevo lote recepcionado y stock actualizado correctamente.',
      };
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
      return {
        ok: true,
        mensaje: 'Salida / despacho registrado con trazabilidad académica.',
      };
    }

    if (tipoOperacion === 'declarar_merma') {
      await axiosInstance.post('/mermas', {
        idLote: Number(data.idLote),
        tipoAjuste: String(data.tipoAjuste || 'Salida'),
        motivoAjuste: String(data.motivoAjuste || 'Vencimiento'),
        cantidadAfectada: Number(data.cantidadAfectada),
        observacion: String(data.observacion || ''),
      });
      return {
        ok: true,
        mensaje: 'Ajuste / merma registrado correctamente en el inventario.',
      };
    }

    return { ok: false, error: 'Operación no reconocida.' };
  } catch (error: any) {
    console.error('Error en operación de bodega:', error);
    return {
      ok: false,
      error:
        error?.response?.data?.message ||
        'No se pudo registrar la operación en el servidor.',
    };
  }
}