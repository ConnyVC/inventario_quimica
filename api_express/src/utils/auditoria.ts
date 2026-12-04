import { Request } from 'express';
import HistorialModificacion from '../models/HistorialModificacion';
import Usuario from '../models/Usuario';

export type AccionAuditoria = 'AGREGAR' | 'MODIFICAR' | 'ELIMINAR';

interface ParamsAuditoria {
  req?: Request;
  accion: AccionAuditoria;
  tabla: string;
  registroId: number;
  descripcion: string;
  idUsuarioOverride?: number;
}

export async function registrarHistorial({
  req,
  accion,
  tabla,
  registroId,
  descripcion,
  idUsuarioOverride,
}: ParamsAuditoria): Promise<void> {
  try {
    const reqAny = req as any;
    let idUsuario = Number(
      idUsuarioOverride ??
        reqAny?.usuario?.idUsuario ??
        reqAny?.usuario?.id_usuario ??
        reqAny?.user?.idUsuario ??
        reqAny?.user?.id_usuario ??
        reqAny?.body?.idUsuario ??
        reqAny?.body?.id_usuario ??
        0
    );

    // Fallback: si la ruta no inyectó usuario en req, toma el primer usuario activo
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
      const usuarioFallback = await Usuario.findOne({ where: { estado: 1 } });
      idUsuario = Number(usuarioFallback?.get('idUsuario') ?? 0);
    }

    const idRegistro = Number(registroId);
    if (!idUsuario || !Number.isInteger(idRegistro) || idRegistro <= 0) {
      console.warn('Auditoría omitida: idUsuario o registroId inválido', {
        idUsuario,
        idRegistro,
      });
      return;
    }

    await HistorialModificacion.create({
      idUsuario,
      fechaAccion: new Date(),
      accionRealizada: accion,
      tablaAfectada: tabla,
      registroAfectado: idRegistro,
      descripcion: descripcion.slice(0, 255),
    });
  } catch (error) {
    // No interrumpe la operación principal si falla la auditoría
    console.error('Error al registrar en tbl_historial_modificaciones:', error);
  }
}