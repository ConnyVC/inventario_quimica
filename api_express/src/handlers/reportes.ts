import { Request, Response } from 'express'
import Consumo from '../models/Consumo'
import Movimiento from '../models/Movimiento'
import Asignatura from '../models/Asignatura'
import Docente from '../models/Docente'
import Lote from '../models/Lote'
import Reactivo from '../models/Reactivo'
import MermaAjuste from '../models/MermaAjuste'

const obtenerRangoPeriodo = (periodo?: string) => {
  const anioActual = new Date().getFullYear()
  if (periodo === 'Primer Semestre 2026') {
    return { desde: new Date('2026-01-01T00:00:00'), hasta: new Date('2026-07-31T23:59:59') }
  }
  if (periodo === 'Segundo Semestre 2026') {
    return { desde: new Date('2026-08-01T00:00:00'), hasta: new Date('2026-12-31T23:59:59') }
  }
  // Si es "Todos" o no viene, no restringe por fecha
  return null
}

export const getReporteConsumo = async (req: Request, res: Response) => {
  try {
    const idAsignaturaFiltro = req.query.idAsignatura ? Number(req.query.idAsignatura) : null
    const idDocenteFiltro = req.query.idDocente ? Number(req.query.idDocente) : null
    const periodoFiltro = req.query.periodo ? String(req.query.periodo) : ''
    const rango = obtenerRangoPeriodo(periodoFiltro)

    const whereConsumo: Record<string, any> = {}
    if (idAsignaturaFiltro) whereConsumo.idAsignatura = idAsignaturaFiltro
    if (idDocenteFiltro) whereConsumo.idDocente = idDocenteFiltro

    const [consumosRaw, asignaturas, docentes, reactivos, lotes, mermasRaw] = await Promise.all([
      Consumo.findAll({
        where: whereConsumo,
        include: [
          { model: Movimiento, required: true },
          { model: Asignatura, required: true },
          { model: Docente, required: true },
        ],
      }),
      Asignatura.findAll(),
      Docente.findAll(),
      Reactivo.findAll(),
      Lote.findAll(),
      MermaAjuste.findAll({ order: [['fechaAjuste', 'DESC']] }),
    ])

    const mapLote = new Map<number, any>(lotes.map((l: any) => [Number(l.idLote), l]))
    const mapReactivo = new Map<number, any>(reactivos.map((r: any) => [Number(r.idReactivo), r]))
    const mapAsig = new Map<number, any>(asignaturas.map((a: any) => [Number(a.idAsignatura), a]))
    const mapDoc = new Map<number, any>(docentes.map((d: any) => [Number(d.idDocente), d]))

    // Filtrar consumos por periodo si corresponde
    const consumosFiltrados = consumosRaw.filter((c: any) => {
      const mov = c.movimiento
      const fechaMov = mov?.fechaMovimiento ? new Date(mov.fechaMovimiento) : null
      if (!rango || !fechaMov) return true
      return fechaMov >= rango.desde && fechaMov <= rango.hasta
    })

    const filasConsumo = consumosFiltrados
      .map((c: any) => {
        const mov = c.movimiento
        const lote = mapLote.get(Number(mov?.idLote))
        const reactivo = lote ? mapReactivo.get(Number(lote.idReactivo)) : null
        const asig = c.asignatura ?? mapAsig.get(Number(c.idAsignatura))
        const doc = c.docente ?? mapDoc.get(Number(c.idDocente))

        const nombreDocente = doc
          ? `${doc.nombres ?? ''} ${doc.apellidoPaterno ?? ''} ${doc.apellidoMaterno ?? ''}`
              .replace(/\s+/g, ' ')
              .trim()
          : 'Docente'

        return {
          idConsumo: c.idConsumo,
          codigoAsignatura: asig?.codigoAsignatura ?? '-',
          nombreAsignatura: asig?.nombreAsignatura ?? '',
          actividadPractica: c.actividadPractica ?? '-',
          docenteResponsable: nombreDocente,
          reactivoQuimico: reactivo?.nombreQuimico ?? 'Reactivo',
          unidadMedida: reactivo?.unidadMedida ?? 'unid',
          cantidadEntregada: Number(mov?.cantidad ?? 0),
          fechaRetiro: mov?.fechaMovimiento ?? '',
          idReactivo: Number(lote?.idReactivo ?? 0),
        }
      })
      .sort((a, b) => new Date(b.fechaRetiro).getTime() - new Date(a.fechaRetiro).getTime())

    // Consumo acumulado por reactivo en el periodo filtrado
    const consumoPorReactivo = new Map<number, number>()
    for (const fila of filasConsumo) {
      if (!fila.idReactivo) continue
      consumoPorReactivo.set(
        fila.idReactivo,
        (consumoPorReactivo.get(fila.idReactivo) ?? 0) + fila.cantidadEntregada
      )
    }

    // Proyección de compra / reposición por reactivo
    const proyecciones = reactivos.map((r: any) => {
      const idReactivo = Number(r.idReactivo)
      const stockActual = Number(r.cantidadDisponible ?? 0)
      const puntoReorden = Number(r.puntoReordenMinimo ?? 0)
      const consumidoPeriodo = Number(consumoPorReactivo.get(idReactivo) ?? 0)

      // Proyección simple: consumo del periodo + punto de reorden como colchón de seguridad
      const demandaProyectada = consumidoPeriodo + puntoReorden
      const sugeridoCompra = Math.max(0, Number((demandaProyectada - stockActual).toFixed(2)))

      let estadoProyeccion: 'Crítico / Reponer' | 'Preventivo' | 'Suficiente' = 'Suficiente'
      if (stockActual <= puntoReorden || sugeridoCompra > 0) {
        estadoProyeccion = stockActual < puntoReorden ? 'Crítico / Reponer' : 'Preventivo'
      }

      return {
        idReactivo,
        nombreQuimico: r.nombreQuimico,
        formulaQuimica: r.formulaQuimica ?? '',
        unidadMedida: r.unidadMedida ?? 'unid',
        stockActual,
        puntoReorden,
        consumidoPeriodo,
        sugeridoCompra,
        estadoProyeccion,
      }
    })

    // Historial de mermas / ajustes enriquecido
    const historialMermas = mermasRaw.map((m: any) => {
      const lote = mapLote.get(Number(m.idLote))
      const reactivo = lote ? mapReactivo.get(Number(lote.idReactivo)) : null
      return {
        idAjuste: m.idAjuste,
        fechaAjuste: m.fechaAjuste,
        tipoAjuste: m.tipoAjuste,
        motivoAjuste: m.motivoAjuste,
        cantidadAfectada: Number(m.cantidadAfectada ?? 0),
        unidadMedida: reactivo?.unidadMedida ?? 'unid',
        nombreReactivo: reactivo?.nombreQuimico ?? 'Reactivo',
        observacion: m.observacion ?? '-',
      }
    })

    return res.json({
      data: {
        consumos: filasConsumo,
        proyecciones,
        mermas: historialMermas,
      },
    })
  } catch (error) {
    console.error('Error al generar reporte:', error)
    return res.status(500).json({ message: 'Error al generar el reporte de trazabilidad y proyección' })
  }
}