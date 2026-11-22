import { Request, Response } from 'express'
import { Op, fn, col, where } from 'sequelize'
import Lote from '../models/Lote'
import Marca from '../models/Marca'
import Reactivo from '../models/Reactivo'
import Movimiento from '../models/Movimiento'

function inicioDelDia(fechaInput: unknown): Date | null {
  if (!fechaInput) return null
  if (fechaInput instanceof Date) {
    if (Number.isNaN(fechaInput.getTime())) return null
    return new Date(fechaInput.getFullYear(), fechaInput.getMonth(), fechaInput.getDate(), 0, 0, 0, 0)
  }

  const str = String(fechaInput).trim()
  const matchIso = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (matchIso) {
    const [, yyyy, mm, dd] = matchIso
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), 0, 0, 0, 0)
  }

  const matchLatam = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (matchLatam) {
    const [, dd, mm, yyyy] = matchLatam
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), 0, 0, 0, 0)
  }

  const d = new Date(str)
  if (Number.isNaN(d.getTime())) return null
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

function validarFechaVencimiento(
  fechaVencRaw: unknown,
  fechaIngresoRaw?: unknown
): string | null {
  const venc = inicioDelDia(fechaVencRaw)
  if (!venc) {
    return 'La fecha de vencimiento no es válida.'
  }

  const hoy = new Date()
  const hoyInicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0)

  if (venc <= hoyInicio) {
    return 'La fecha de vencimiento debe ser mayor a la fecha actual.'
  }

  const ingreso = fechaIngresoRaw ? inicioDelDia(fechaIngresoRaw) : hoyInicio
  if (ingreso && venc <= ingreso) {
    return 'La fecha de vencimiento debe ser mayor a la fecha de ingreso.'
  }

  return null
}

export const getMarcas = async (req: Request, res: Response) => {
  try {
    const marcas = await Marca.findAll({
      where: { estado: 1 },
      order: [['nombreMarca', 'ASC']]
    })
    res.json({ data: marcas })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error al obtener las marcas' })
  }
}

export const getLotes = async (req: Request, res: Response) => {
  try {
    const lotes = await Lote.findAll({
      order: [['fechaVencimiento', 'ASC']]
    })
    res.json({ data: lotes })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Error al obtener los lotes' })
  }
}

export const createLote = async (req: Request, res: Response) => {
  const sequelize = Lote.sequelize
  const transaction = await sequelize?.transaction()

  try {
    const {
      idReactivo,
      idMarca,
      codigoLote,
      fechaIngreso,
      fechaVencimiento,
      cantidadIngresada,
      stockDisponible
    } = req.body

    const numReactivo = Number(idReactivo)
    const numMarca = Number(idMarca)
    const cantidad = Number(cantidadIngresada)
    const stockInicial = stockDisponible !== undefined ? Number(stockDisponible) : cantidad

    if (!numReactivo || Number.isNaN(numReactivo)) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'Debe seleccionar un reactivo válido' })
    }

    if (!numMarca || Number.isNaN(numMarca)) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'Debe seleccionar una marca válida' })
    }

    if (Number.isNaN(cantidad) || cantidad <= 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'La cantidad ingresada debe ser mayor a 0' })
    }

    if (Number.isNaN(stockInicial) || stockInicial < 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'El stock disponible no puede ser negativo' })
    }

    const errFecha = validarFechaVencimiento(fechaVencimiento, fechaIngreso)
    if (errFecha) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: errFecha })
    }

    const codigoNormalizado = codigoLote !== undefined ? String(codigoLote).trim() : ''
    if (codigoNormalizado) {
      const duplicadoCodigo = await Lote.findOne({
        where: where(fn('LOWER', col('codigoLote')), codigoNormalizado.toLowerCase()),
        transaction,
      })
      if (duplicadoCodigo) {
        if (transaction) await transaction.rollback()
        return res.status(409).json({
          message: `Ya existe un lote registrado con el código "${codigoNormalizado}".`,
        })
      }
    }

    const reactivo = await Reactivo.findByPk(numReactivo, { transaction })
    if (!reactivo) {
      if (transaction) await transaction.rollback()
      return res.status(404).json({ message: 'El reactivo seleccionado no existe' })
    }

    const nuevoLote = await Lote.create(
      {
        idReactivo: numReactivo,
        idMarca: numMarca,
        ...(codigoNormalizado ? { codigoLote: codigoNormalizado } : {}),
        ...(fechaIngreso ? { fechaIngreso } : {}),
        fechaVencimiento,
        cantidadIngresada: cantidad,
        stockDisponible: stockInicial,
      },
      { transaction }
    )

    // Actualizar stock acumulado en tbl_reactivo
    const stockActual = Number(reactivo.cantidadDisponible ?? 0)
    await reactivo.update(
      {
        cantidadDisponible: stockActual + stockInicial,
      },
      { transaction }
    )

    if (transaction) await transaction.commit()
    return res.status(201).json({ data: nuevoLote })
  } catch (error) {
    if (transaction) await transaction.rollback()
    console.error(error)
    return res.status(500).json({ message: 'Error al registrar el lote' })
  }
}

export const updateLote = async (req: Request, res: Response) => {
  const sequelize = Lote.sequelize
  const transaction = await sequelize?.transaction()

  try {
    const idLote = Number(req.params.id)
    const {
      idMarca,
      codigoLote,
      fechaIngreso,
      fechaVencimiento,
      cantidadIngresada,
      stockDisponible,
    } = req.body

    if (!idLote) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'ID de lote inválido' })
    }

    const lote = await Lote.findByPk(idLote, { transaction })
    if (!lote) {
      if (transaction) await transaction.rollback()
      return res.status(404).json({ message: 'Lote no encontrado' })
    }

    const stockAnterior = Number(lote.stockDisponible ?? 0)
    const nuevoStock =
      stockDisponible !== undefined ? Number(stockDisponible) : stockAnterior
    const nuevaCantIngresada =
      cantidadIngresada !== undefined
        ? Number(cantidadIngresada)
        : Number(lote.cantidadIngresada ?? 0)

    if (Number.isNaN(nuevoStock) || nuevoStock < 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'El stock disponible no puede ser negativo' })
    }

    if (Number.isNaN(nuevaCantIngresada) || nuevaCantIngresada <= 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'La cantidad ingresada debe ser mayor a 0' })
    }

    if (fechaVencimiento !== undefined) {
      const fechaIngresoRef = fechaIngreso ?? lote.get('fechaIngreso')
      const errFecha = validarFechaVencimiento(fechaVencimiento, fechaIngresoRef)
      if (errFecha) {
        if (transaction) await transaction.rollback()
        return res.status(400).json({ message: errFecha })
      }
    }

    let codigoNormalizado: string | undefined = undefined
    if (codigoLote !== undefined) {
      codigoNormalizado = String(codigoLote).trim()
      if (!codigoNormalizado) {
        if (transaction) await transaction.rollback()
        return res.status(400).json({ message: 'El código de lote no puede quedar vacío' })
      }

      const duplicadoCodigo = await Lote.findOne({
        where: {
          idLote: { [Op.ne]: idLote },
          [Op.and]: where(fn('LOWER', col('codigoLote')), codigoNormalizado.toLowerCase()),
        },
        transaction,
      })
      if (duplicadoCodigo) {
        if (transaction) await transaction.rollback()
        return res.status(409).json({
          message: `Ya existe otro lote con el código "${codigoNormalizado}".`,
        })
      }
    }

    const deltaStock = nuevoStock - stockAnterior

    await lote.update(
      {
        ...(idMarca !== undefined ? { idMarca: Number(idMarca) } : {}),
        ...(codigoNormalizado !== undefined ? { codigoLote: codigoNormalizado } : {}),
        ...(fechaIngreso ? { fechaIngreso } : {}),
        ...(fechaVencimiento ? { fechaVencimiento } : {}),
        cantidadIngresada: nuevaCantIngresada,
        stockDisponible: nuevoStock,
      },
      { transaction }
    )

    // Sincronizar stock acumulado en tbl_reactivo si cambió el stock del lote
    if (deltaStock !== 0) {
      const reactivo = await Reactivo.findByPk(Number(lote.idReactivo), { transaction })
      if (reactivo) {
        const stockReactivoActual = Number(reactivo.cantidadDisponible ?? 0)
        const nuevoStockReactivo = Math.max(0, stockReactivoActual + deltaStock)
        await reactivo.update({ cantidadDisponible: nuevoStockReactivo }, { transaction })
      }
    }

    if (transaction) await transaction.commit()
    return res.json({ data: lote, message: 'Lote actualizado correctamente' })
  } catch (error) {
    if (transaction) await transaction.rollback()
    console.error('Error al actualizar lote:', error)
    return res.status(500).json({ message: 'Error al actualizar el lote' })
  }
}

export const deleteLote = async (req: Request, res: Response) => {
  try {
    const idLote = Number(req.params.id)
    if (!idLote) {
      return res.status(400).json({ message: 'ID de lote inválido' })
    }

    const lote = await Lote.findByPk(idLote)
    if (!lote) {
      return res.status(404).json({ message: 'Lote no encontrado' })
    }

    const movimientosAsociados = await Movimiento.count({ where: { idLote } })
    if (movimientosAsociados > 0 || Number(lote.stockDisponible ?? 0) > 0) {
      return res.status(409).json({
        message:
          'No se puede eliminar el lote porque tiene movimientos registrados o aún mantiene saldo disponible.',
      })
    }

    await lote.destroy()
    return res.json({ message: 'Lote eliminado correctamente' })
  } catch (error) {
    console.error('Error al eliminar lote:', error)
    return res.status(500).json({ message: 'Error al eliminar el lote' })
  }
}