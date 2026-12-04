import { Request, Response } from 'express';
import { Op, fn, col, where } from 'sequelize';
import Asignatura from '../models/Asignatura';
import Consumo from '../models/Consumo';
import { registrarHistorial } from '../utils/auditoria';

const normalizarCodigo = (valor: unknown): string =>
  String(valor ?? '').trim().toUpperCase();

const normalizarNombre = (valor: unknown): string =>
  String(valor ?? '').trim().replace(/\s+/g, ' ');

export const listarAsignaturas = async (req: Request, res: Response) => {
  try {
    const soloActivas = String(req.query.activas || '') === '1';
    const filtroWhere = soloActivas ? { estado: 1 } : undefined;

    const asignaturas = await Asignatura.findAll({
      where: filtroWhere,
      order: [['nombreAsignatura', 'ASC']],
    });

    return res.json({
      success: true,
      data: asignaturas,
    });
  } catch (error) {
    console.error('Error al listar asignaturas:', error);
    return res.status(500).json({ message: 'Error al obtener las asignaturas.' });
  }
};

export const crearAsignatura = async (req: Request, res: Response) => {
  try {
    const codigo = normalizarCodigo(req.body.codigoAsignatura ?? req.body.codigo_asignatura);
    const nombre = normalizarNombre(req.body.nombreAsignatura ?? req.body.nombre_asignatura);

    if (!codigo || !nombre) {
      return res.status(400).json({ message: 'Código y nombre de asignatura son obligatorios.' });
    }

    const duplicadoCodigo = await Asignatura.findOne({
      where: where(fn('LOWER', col('codigo_asignatura')), codigo.toLowerCase()),
    });

    if (duplicadoCodigo) {
      return res.status(409).json({
        success: false,
        message: `Ya existe una asignatura registrada con el código "${codigo}".`,
      });
    }

    const duplicadoNombre = await Asignatura.findOne({
      where: where(fn('LOWER', col('nombre_asignatura')), nombre.toLowerCase()),
    });

    if (duplicadoNombre) {
      return res.status(409).json({
        success: false,
        message: `Ya existe una asignatura registrada con el nombre "${nombre}".`,
      });
    }

    const nueva = await Asignatura.create({
      codigoAsignatura: codigo,
      nombreAsignatura: nombre,
      estado: 1,
    });

    await registrarHistorial({
      req,
      accion: 'AGREGAR',
      tabla: 'tbl_asignatura',
      registroId: Number(nueva.get('idAsignatura')),
      descripcion: `Se creó la asignatura ${codigo} - ${nombre}`,
    });

    return res.status(201).json({ success: true, data: nueva });
  } catch (error: any) {
    console.error('Error al crear asignatura:', error);
    return res.status(500).json({
      message: 'Error al crear la asignatura.',
      detalle: error?.original?.sqlMessage || error?.message,
    });
  }
};

export const editarAsignatura = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID de asignatura no válido.' });
    }

    const asignatura = await Asignatura.findByPk(id);
    if (!asignatura) {
      return res.status(404).json({ message: 'Asignatura no encontrada.' });
    }

    const codigo = normalizarCodigo(
      req.body.codigoAsignatura ?? req.body.codigo_asignatura ?? asignatura.get('codigoAsignatura')
    );
    const nombre = normalizarNombre(
      req.body.nombreAsignatura ?? req.body.nombre_asignatura ?? asignatura.get('nombreAsignatura')
    );

    if (!codigo || !nombre) {
      return res.status(400).json({ message: 'Código y nombre de asignatura son obligatorios.' });
    }

    const duplicadoCodigo = await Asignatura.findOne({
      where: {
        id_asignatura: { [Op.ne]: id },
        [Op.and]: where(fn('LOWER', col('codigo_asignatura')), codigo.toLowerCase()),
      },
    });

    if (duplicadoCodigo) {
      return res.status(409).json({
        success: false,
        message: `Otra asignatura ya utiliza el código "${codigo}".`,
      });
    }

    const duplicadoNombre = await Asignatura.findOne({
      where: {
        id_asignatura: { [Op.ne]: id },
        [Op.and]: where(fn('LOWER', col('nombre_asignatura')), nombre.toLowerCase()),
      },
    });

    if (duplicadoNombre) {
      return res.status(409).json({
        success: false,
        message: `Otra asignatura ya utiliza el nombre "${nombre}".`,
      });
    }

    await asignatura.update({
      codigoAsignatura: codigo,
      nombreAsignatura: nombre,
      ...(req.body.estado !== undefined ? { estado: Number(req.body.estado) === 1 ? 1 : 0 } : {}),
    });

    await registrarHistorial({
      req,
      accion: 'MODIFICAR',
      tabla: 'tbl_asignatura',
      registroId: id,
      descripcion: `Se modificó la asignatura ${codigo} - ${nombre}`,
    });

    return res.json({ success: true, data: asignatura });
  } catch (error: any) {
    console.error('Error al editar asignatura:', error);
    return res.status(500).json({
      message: 'Error al actualizar la asignatura.',
      detalle: error?.original?.sqlMessage || error?.message,
    });
  }
};

export const eliminarAsignatura = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID de asignatura no válido.' });
    }

    const asignatura = await Asignatura.findByPk(id);
    if (!asignatura) {
      return res.status(404).json({ message: 'Asignatura no encontrada.' });
    }

    const usos = await Consumo.count({ where: { idAsignatura: id } });
    if (usos > 0) {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar la asignatura porque tiene despachos/consumos asociados.',
      });
    }

    const codigoPrevio = String(asignatura.get('codigoAsignatura') ?? '').trim();
    const nombrePrevio = String(asignatura.get('nombreAsignatura') ?? '').trim();

    await asignatura.destroy();

    await registrarHistorial({
      req,
      accion: 'ELIMINAR',
      tabla: 'tbl_asignatura',
      registroId: id,
      descripcion: `Se eliminó la asignatura ${codigoPrevio || `ID ${id}`}${nombrePrevio ? ` - ${nombrePrevio}` : ''}`,
    });

    return res.json({ success: true, message: 'Asignatura eliminada correctamente.' });
  } catch (error: any) {
    if (error?.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar la asignatura porque está en uso.',
      });
    }
    console.error('Error al eliminar asignatura:', error);
    return res.status(500).json({ message: 'Error al eliminar la asignatura.' });
  }
};