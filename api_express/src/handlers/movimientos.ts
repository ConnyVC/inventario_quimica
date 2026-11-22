import { Request, Response } from 'express'
import Movimiento from '../models/Movimiento'
import Consumo from '../models/Consumo'
import Asignatura from '../models/Asignatura'
import Docente from '../models/Docente'
import Lote from '../models/Lote'
import Reactivo from '../models/Reactivo'
import Usuario from '../models/Usuario'

const ID_ROL_DOCENTE = 2

const TIPOS_SALIDA = new Set(['Despacho', 'Merma', 'Salida'])
const TIPOS_ENTRADA = new Set(['Devolución', 'Devolucion', 'Ingreso', 'Entrada'])

function estaVencido(fechaVencRaw: unknown): boolean {
  if (!fechaVencRaw) return false
  const venc = new Date(String(fechaVencRaw))
  if (Number.isNaN(venc.getTime())) return false

  const hoy = new Date()
  const hoyInicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0)
  const vencInicio = new Date(venc.getFullYear(), venc.getMonth(), venc.getDate(), 0, 0, 0, 0)
  return vencInicio <= hoyInicio
}

export const getAsignaturas = async (req: Request, res: Response) => {
  try {
    const asignaturas = await Asignatura.findAll({
      where: { estado: 1 }
    })
    res.json({ data: asignaturas })
  } catch (error) {
    console.error('Error al obtener asignaturas:', error)
    res.status(500).json({ message: 'Error al obtener las asignaturas' })
  }
}

export const getDocentes = async (_req: Request, res: Response) => {
  try {
    const usuariosDocentes = await Usuario.findAll({
      where: {
        idRol: ID_ROL_DOCENTE,
        estado: 1,
      },
      order: [['nombres', 'ASC']],
    })

    const docentesActivos = await Promise.all(
      usuariosDocentes.map(async (u) => {
        let docente = await Docente.findOne({
          where: { rut: u.rut },
        })

        if (!docente) {
          docente = await Docente.create({
            rut: u.rut,
            nombres: u.nombres,
            apellidoPaterno: u.apellidoPaterno,
            apellidoMaterno: u.apellidoMaterno ?? null,
            correoInstitucional: u.correoInstitucional,
            estado: 1,
          })
        } else {
          await docente.update({
            nombres: u.nombres,
            apellidoPaterno: u.apellidoPaterno,
            apellidoMaterno: u.apellidoMaterno ?? null,
            correoInstitucional: u.correoInstitucional,
            estado: 1,
          })
        }

        return {
          idDocente: docente.idDocente,
          idUsuario: u.idUsuario,
          rut: u.rut,
          nombres: u.nombres,
          apellidoPaterno: u.apellidoPaterno,
          apellidoMaterno: u.apellidoMaterno,
        }
      })
    )

    res.json({ data: docentesActivos })
  } catch (error) {
    console.error('Error al obtener docentes activos:', error)
    res.status(500).json({ message: 'Error al obtener la lista de docentes' })
  }
}

export const getMovimientos = async (req: Request, res: Response) => {
  try {
    const movimientos = await Movimiento.findAll()
    movimientos.sort((a: any, b: any) => Number(b.idMovimiento ?? 0) - Number(a.idMovimiento ?? 0))
    res.json({ data: movimientos })
  } catch (error) {
    console.error('Error al obtener movimientos:', error)
    res.status(500).json({ message: 'Error al obtener la bitácora de movimientos' })
  }
}

export const createMovimiento = async (req: Request, res: Response) => {
  const sequelize = Movimiento.sequelize
  const transaction = await sequelize?.transaction()

  try {
    const {
      idLote,
      tipoMovimiento,
      cantidad,
      idAsignatura,
      idDocente,
      actividadPractica,
      observacion
    } = req.body

    const numLote = Number(idLote)
    const cant = Number(cantidad)
    const tipo = String(tipoMovimiento || 'Despacho').trim()

    if (!numLote || Number.isNaN(numLote) || Number.isNaN(cant) || cant <= 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'Lote o cantidad inválida' })
    }

    if (!TIPOS_SALIDA.has(tipo) && !TIPOS_ENTRADA.has(tipo)) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: `Tipo de movimiento no válido: "${tipo}"` })
    }

    const esSalida = TIPOS_SALIDA.has(tipo)

    if (tipo === 'Despacho' && (!idAsignatura || !idDocente)) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({
        message: 'Para un despacho académico debe seleccionar asignatura y docente responsable'
      })
    }

    const lote = await Lote.findByPk(numLote, { transaction })
    if (!lote) {
      if (transaction) await transaction.rollback()
      return res.status(404).json({ message: 'El lote seleccionado no existe' })
    }

    if (tipo === 'Despacho' && estaVencido(lote.get('fechaVencimiento'))) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({
        message: 'No se puede realizar un despacho desde un lote vencido'
      })
    }

    const stockLoteActual = Number(lote.stockDisponible ?? 0)
    if (esSalida && cant > stockLoteActual) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({
        message: `Stock insuficiente en el lote (disponible: ${stockLoteActual})`
      })
    }

    // 1. Registrar movimiento principal en tbl_movimiento
    const nuevoMovimiento = await Movimiento.create(
      {
        idLote: numLote,
        tipoMovimiento: tipo,
        fechaMovimiento: new Date(),
        cantidad: cant,
        observacion: observacion || actividadPractica || '',
        idUsuario: (req as any).usuario?.idUsuario ?? 1
      },
      { transaction }
    )

    // 2. Si es despacho académico, guardar detalle en tbl_consumo
    if (tipo === 'Despacho' && idAsignatura && idDocente) {
      await Consumo.create(
        {
          idMovimiento: nuevoMovimiento.idMovimiento,
          idAsignatura: Number(idAsignatura),
          idDocente: Number(idDocente),
          actividadPractica: actividadPractica || 'Práctica de laboratorio'
        },
        { transaction }
      )
    }

    // 3. Descontar o sumar saldo en tbl_lote
    const nuevoStockLote = esSalida
      ? Math.max(0, stockLoteActual - cant)
      : stockLoteActual + cant

    await lote.update({ stockDisponible: nuevoStockLote }, { transaction })

    // 4. Actualizar stock acumulado en tbl_reactivo
    const reactivo = await Reactivo.findByPk(Number(lote.idReactivo), { transaction })
    if (reactivo) {
      const stockReactivoActual = Number(reactivo.cantidadDisponible ?? 0)
      const nuevoStockReactivo = esSalida
        ? Math.max(0, stockReactivoActual - cant)
        : stockReactivoActual + cant

      await reactivo.update({ cantidadDisponible: nuevoStockReactivo }, { transaction })
    }

    if (transaction) await transaction.commit()
    return res.status(201).json({ data: nuevoMovimiento })
  } catch (error) {
    if (transaction) await transaction.rollback()
    console.error('Error al registrar despacho/movimiento:', error)
    return res.status(500).json({ message: 'Error al registrar el movimiento' })
  }
}

export const updateMovimiento = async (req: Request, res: Response) => {
  const sequelize = Movimiento.sequelize
  const transaction = await sequelize?.transaction()

  try {
    const idMovimiento = Number(req.params.id)
    const { cantidad, observacion } = req.body

    const nuevaCantidad = Number(cantidad)
    if (!idMovimiento || Number.isNaN(nuevaCantidad) || nuevaCantidad <= 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({ message: 'ID de movimiento o cantidad inválida' })
    }

    const movimiento = await Movimiento.findByPk(idMovimiento, { transaction })
    if (!movimiento) {
      if (transaction) await transaction.rollback()
      return res.status(404).json({ message: 'Movimiento no encontrado' })
    }

    const lote = await Lote.findByPk(Number(movimiento.idLote), { transaction })
    if (!lote) {
      if (transaction) await transaction.rollback()
      return res.status(404).json({ message: 'Lote asociado no encontrado' })
    }

    const cantidadAnterior = Number(movimiento.cantidad ?? 0)
    const tipo = String(movimiento.tipoMovimiento ?? 'Despacho')
    const esSalida = TIPOS_SALIDA.has(tipo)

    const stockLoteActual = Number(lote.stockDisponible ?? 0)
    const deltaLote = esSalida
      ? cantidadAnterior - nuevaCantidad
      : nuevaCantidad - cantidadAnterior

    const nuevoStockLote = stockLoteActual + deltaLote
    if (nuevoStockLote < 0) {
      if (transaction) await transaction.rollback()
      return res.status(400).json({
        message: `Stock insuficiente en el lote para aplicar esa cantidad (máximo disponible: ${
          stockLoteActual + (esSalida ? cantidadAnterior : 0)
        })`,
      })
    }

    await lote.update({ stockDisponible: nuevoStockLote }, { transaction })

    const reactivo = await Reactivo.findByPk(Number(lote.idReactivo), { transaction })
    if (reactivo) {
      const stockReactivoActual = Number(reactivo.cantidadDisponible ?? 0)
      const nuevoStockReactivo = Math.max(0, stockReactivoActual + deltaLote)
      await reactivo.update({ cantidadDisponible: nuevoStockReactivo }, { transaction })
    }

    await movimiento.update(
      {
        cantidad: nuevaCantidad,
        observacion: observacion !== undefined ? String(observacion) : movimiento.observacion,
      },
      { transaction }
    )

    if (transaction) await transaction.commit()
    return res.json({ data: movimiento, message: 'Movimiento actualizado correctamente' })
  } catch (error) {
    if (transaction) await transaction.rollback()
    console.error('Error al actualizar movimiento:', error)
    return res.status(500).json({ message: 'Error al actualizar el movimiento' })
  }
}