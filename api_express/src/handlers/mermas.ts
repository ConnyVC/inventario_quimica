import { Request, Response } from 'express'
import MermaAjuste from '../models/MermaAjuste'
import Lote from '../models/Lote'
import Reactivo from '../models/Reactivo'

const MOTIVOS_VALIDOS = new Set([
  'Vencimiento',
  'Contaminación',
  'Contaminacion',
  'Quiebre/Deterioro',
  'Ajuste Por Conteo',
  'Otro',
])

export const getMermas = async (_req: Request, res: Response) => {
  try {
    const mermas = await MermaAjuste.findAll({
      order: [['fechaAjuste', 'DESC']],
    })
    return res.json({ data: mermas })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'Error al obtener las mermas y ajustes' })
  }
}

export const createMerma = async (req: Request, res: Response) => {
  const sequelize = MermaAjuste.sequelize
  const transaction = await sequelize?.transaction()

  try {
    const {
      idLote,
      tipoAjuste,
      motivoAjuste,
      cantidadAfectada,
      observacion,
      borrarLoteCompleto,
      mermaCompleta,
      alcance,
    } = req.body

    const numLote = Number(idLote)
    if (!numLote || Number.isNaN(numLote)) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'Debe seleccionar un lote válido' })
    }

    const motivoLimpio = String(motivoAjuste || 'Vencimiento').trim()
    if (!MOTIVOS_VALIDOS.has(motivoLimpio)) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: `Motivo de ajuste no válido: "${motivoLimpio}"` })
    }

    const obsLimpia = String(observacion ?? '').trim()
    if (!obsLimpia) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'La justificación u observación es obligatoria' })
    }

    const lote = await Lote.findByPk(numLote, { transaction })
    if (!lote) {
      if (transaction) await transaction.rollback()
      return res.status(404).json({ message: 'El lote seleccionado no existe' })
    }

    const tipoNormalizado = String(tipoAjuste || 'Salida').trim()
    const esEntrada = tipoNormalizado.toLowerCase().includes('entrada')
    const tipoFinal = esEntrada ? 'Entrada' : 'Salida'

    const esLoteCompleto =
      !esEntrada &&
      (Boolean(borrarLoteCompleto) ||
        Boolean(mermaCompleta) ||
        String(alcance ?? '').toUpperCase() === 'COMPLETO' ||
        String(alcance ?? '').toUpperCase() === 'TOTAL')

    const stockLoteActual = Number(lote.stockDisponible ?? 0)
    const idReactivo = Number(lote.idReactivo)

    let cantidadFinal: number
    let nuevoStockLote: number
    let observacionFinal = obsLimpia

    if (esLoteCompleto) {
      if (stockLoteActual <= 0) {
        if (transaction) await transaction.rollback()
        return res.status(400).json({
          message: 'El lote no tiene stock disponible para dar de baja completo',
        })
      }

      cantidadFinal = stockLoteActual
      nuevoStockLote = 0
      if (!observacionFinal.toLowerCase().includes('lote completo')) {
        observacionFinal = `[BAJA LOTE COMPLETO] ${observacionFinal}`
      }
    } else {
      const cantNum = Number(cantidadAfectada)
      if (!Number.isFinite(cantNum) || cantNum <= 0) {
        if (transaction) await transaction.rollback()
        return res.status(400).json({ message: 'La cantidad afectada debe ser mayor a 0' })
      }

      if (!esEntrada && cantNum > stockLoteActual) {
        if (transaction) await transaction.rollback()
        return res.status(400).json({
          message: `Stock insuficiente en el lote (disponible: ${stockLoteActual})`,
        })
      }

      cantidadFinal = cantNum
      nuevoStockLote = esEntrada
        ? stockLoteActual + cantNum
        : Math.max(0, stockLoteActual - cantNum)
    }

    const nuevaMerma = await MermaAjuste.create(
      {
        idLote: numLote,
        tipoAjuste: tipoFinal,
        motivoAjuste: motivoLimpio,
        fechaAjuste: new Date(),
        cantidadAfectada: cantidadFinal,
        observacion: observacionFinal,
        idUsuario: (req as any).usuario?.idUsuario ?? 1,
      },
      { transaction }
    )

    // Se mantiene el registro en BD para trazabilidad, dejando saldo en 0 (y desactivado si existe columna estado)
    const loteUpdates: Record<string, any> = { stockDisponible: nuevoStockLote }
    if (esLoteCompleto && 'estado' in (lote.get() as object)) {
      loteUpdates.estado = 0
    }
    await lote.update(loteUpdates, { transaction })

    // Recalcular stock del reactivo a partir de los lotes en BD
    const reactivo = await Reactivo.findByPk(idReactivo, { transaction })
    if (reactivo) {
      const sumaLotes = await Lote.sum('stockDisponible', {
        where: { idReactivo },
        transaction,
      })
      await reactivo.update(
        {
          cantidadDisponible: Math.max(0, Number(sumaLotes ?? 0)),
        },
        { transaction }
      )
    }

    if (transaction) await transaction.commit()
    return res.status(201).json({
      data: nuevaMerma,
      loteDadoDeBaja: esLoteCompleto,
      message: esLoteCompleto
        ? 'Merma registrada y lote dado de baja visualmente sin afectar el historial.'
        : 'Merma o ajuste registrado correctamente.',
    })
  } catch (error) {
    if (transaction) await transaction.rollback()
    console.error('Error al registrar merma:', error)
    return res.status(500).json({ message: 'Error al registrar la merma o ajuste' })
  }
}