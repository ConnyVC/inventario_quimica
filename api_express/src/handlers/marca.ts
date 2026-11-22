import { Request, Response } from 'express';
import { Op, where, fn, col } from 'sequelize';
import Marca from '../models/Marca';
import Lote from '../models/Lote';

const normalizarNombre = (valor: unknown): string =>
  String(valor ?? '').trim().replace(/\s+/g, ' ');

export const listarMarcas = async (req: Request, res: Response) => {
  try {
    const soloActivas = String(req.query.activas || '') === '1';
    const filtroWhere = soloActivas ? { estado: 1 } : undefined;

    const marcas = await Marca.findAll({
      where: filtroWhere,
      order: [['nombreMarca', 'ASC']],
    });

    return res.json({
      success: true,
      data: marcas,
    });
  } catch (error) {
    console.error('Error al listar marcas:', error);
    return res.status(500).json({ message: 'Error al obtener las marcas.' });
  }
};

export const crearMarca = async (req: Request, res: Response) => {
  try {
    const nombre = normalizarNombre(req.body.nombreMarca ?? req.body.nombre_marca);

    if (!nombre) {
      return res.status(400).json({ message: 'El nombre de la marca es obligatorio.' });
    }

    const existente = await Marca.findOne({
      where: where(fn('LOWER', col('nombre_marca')), nombre.toLowerCase()),
    });

    if (existente) {
      return res.status(409).json({
        success: false,
        message: `La marca "${nombre}" ya existe.`,
      });
    }

    const nuevaMarca = await Marca.create({
      nombreMarca: nombre,
      estado: 1,
    });

    return res.status(201).json({
      success: true,
      data: nuevaMarca,
    });
  } catch (error) {
    console.error('Error al crear marca:', error);
    return res.status(500).json({ message: 'Error interno al crear la marca.' });
  }
};

export const editarMarca = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID de marca no válido.' });
    }

    const marca = await Marca.findByPk(id);
    if (!marca) {
      return res.status(404).json({ message: 'Marca no encontrada.' });
    }

    const nombre =
      req.body.nombreMarca !== undefined || req.body.nombre_marca !== undefined
        ? normalizarNombre(req.body.nombreMarca ?? req.body.nombre_marca)
        : normalizarNombre(marca.get('nombreMarca'));

    if (!nombre) {
      return res.status(400).json({ message: 'El nombre de la marca no puede quedar vacío.' });
    }

    // Validar duplicidad excluyendo la marca actual
    const duplicada = await Marca.findOne({
      where: {
        idMarca: { [Op.ne]: id },
        [Op.and]: where(fn('LOWER', col('nombre_marca')), nombre.toLowerCase()),
      },
    });

    if (duplicada) {
      return res.status(409).json({
        success: false,
        message: `Ya existe otra marca con el nombre "${nombre}".`,
      });
    }

    const updates: Record<string, any> = { nombreMarca: nombre };
    if (req.body.estado !== undefined) {
      updates.estado = Number(req.body.estado) === 1 ? 1 : 0;
    }

    await marca.update(updates);

    return res.json({
      success: true,
      data: marca,
      message: 'Marca actualizada correctamente.',
    });
  } catch (error) {
    console.error('Error al editar marca:', error);
    return res.status(500).json({ message: 'Error interno al editar la marca.' });
  }
};

export const cambiarEstadoMarca = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID de marca no válido.' });
    }

    const marca = await Marca.findByPk(id);
    if (!marca) {
      return res.status(404).json({ message: 'Marca no encontrada.' });
    }

    const nuevoEstado =
      req.body.estado !== undefined
        ? Number(req.body.estado) === 1
          ? 1
          : 0
        : Number(marca.estado) === 1
        ? 0
        : 1;

    await marca.update({ estado: nuevoEstado });

    return res.json({
      success: true,
      data: marca,
    });
  } catch (error) {
    console.error('Error al cambiar estado de la marca:', error);
    return res.status(500).json({ message: 'Error al actualizar el estado de la marca.' });
  }
};

export const eliminarMarca = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID de marca no válido.' });
    }

    const marca = await Marca.findByPk(id);
    if (!marca) {
      return res.status(404).json({ message: 'Marca no encontrada.' });
    }

    // Verifica si existen lotes asociados antes de eliminar
    const lotesAsociados = await Lote.count({
      where: { idMarca: id }, // ajusta a id_marca si en Lote el atributo TS se llama así
    });

    if (lotesAsociados > 0) {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar la marca porque tiene lotes asociados. Puedes inactivarla.',
      });
    }

    await marca.destroy();

    return res.json({
      success: true,
      message: 'Marca eliminada correctamente.',
    });
  } catch (error: any) {
    if (error?.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar la marca porque está en uso. Puedes inactivarla.',
      });
    }
    console.error('Error al eliminar marca:', error);
    return res.status(500).json({ message: 'Error al eliminar la marca.' });
  }
};