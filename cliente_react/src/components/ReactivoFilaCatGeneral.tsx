import { useState, useEffect } from 'react'
import type { Reactivo } from '../types/reactivo'
import axiosInstance from '../services/axiosInstance'

type Props = {
  reactivo: Reactivo & { categoriaNombre?: string }
}

const extractArray = (res: any) =>
  Array.isArray(res?.data) ? res.data : res?.data?.data || []

export default function ReactivoFilaCatGeneral({ reactivo }: Props) {
  const [mostrarFicha, setMostrarFicha] = useState(false)
  const [lotes, setLotes] = useState<any[]>([])
  const [marcasPorId, setMarcasPorId] = useState<Record<string, string>>({})
  const [cargandoLotes, setCargandoLotes] = useState(false)

  const stock = Number(reactivo.stockReal ?? reactivo.cantidadDisponible ?? 0)
  const puntoCritico = Number(reactivo.puntoCritico ?? reactivo.puntoReordenMinimo ?? 0)
  const unidadLimpia = reactivo.unidadMedida ? String(reactivo.unidadMedida).trim() : ''
  const sufijoUnidad = unidadLimpia ? ` ${unidadLimpia}` : ''
  const categoria = reactivo.categoriaNombre || reactivo.categoriaPeligrosidad || 'Sin Categoría'
  const estadoActivo = Number((reactivo as any).estado ?? 1) === 1

  const esCritico = stock <= puntoCritico
  const estadoAlerta = esCritico ? 'Crítico' : 'Óptimo'

  useEffect(() => {
    if (!mostrarFicha || !reactivo.idReactivo) return

    let activo = true
    setCargandoLotes(true)

    Promise.all([
      axiosInstance.get('/lotes'),
      axiosInstance.get('/marcas').catch(() => ({ data: [] })),
    ])
      .then(([resLotes, resMarcas]) => {
        if (!activo) return

        const listaMarcas = extractArray(resMarcas)
        const mapa = new Map<number, string>()
        for (const m of listaMarcas) {
          const idM = Number(m.idMarca ?? m.id_marca ?? m.id)
          const nomM = String(m.nombreMarca ?? m.nombre_marca ?? m.nombre ?? '').trim()
          if (idM > 0 && nomM) {
            mapa.set(idM, nomM)
          }
        }
        setMarcasPorId(Object.fromEntries(mapa))

        const todos = extractArray(resLotes)
        const filtrados = todos.filter(
          (l: any) => Number(l.idReactivo ?? l.id_reactivo) === Number(reactivo.idReactivo)
        )
        setLotes(filtrados)
      })
      .catch((err) => {
        console.error('Error al cargar lotes o marcas del reactivo:', err)
        if (activo) setLotes([])
      })
      .finally(() => {
        if (activo) setCargandoLotes(false)
      })

    return () => {
      activo = false
    }
  }, [mostrarFicha, reactivo.idReactivo])

  const totalIngresado = lotes.reduce(
    (acc, l) => acc + Number(l.cantidadIngresada ?? l.cantidad_ingresada ?? 0),
    0
  )

  return (
    <>
      <tr>
        <td>#{reactivo.idReactivo}</td>
        <td className="fw-bold">{reactivo.nombreQuimico}</td>
        <td><code>{reactivo.formulaQuimica || '—'}</code></td>
        <td>
          <span className="badge bg-secondary">{categoria}</span>
        </td>
        <td>
          <span className={esCritico ? 'text-danger fw-bold' : ''}>
            {stock}{sufijoUnidad}
          </span>
        </td>
        <td>{puntoCritico} {sufijoUnidad}</td>
        <td>
          <span className={`badge ${esCritico ? 'bg-danger' : 'bg-success'}`}>
            {estadoAlerta}
          </span>
        </td>
        <td className="text-end">
          <button
            type="button"
            className="btn btn-sm btn-outline-info"
            onClick={() => setMostrarFicha(true)}
          >
            <i className="bi bi-file-earmark-text me-1"></i> Ficha
          </button>
        </td>
      </tr>

      {/* Modal de Ficha Técnica Ampliada */}
      {mostrarFicha && (
        <div
          className="modal fade show d-block bg-dark bg-opacity-50"
          tabIndex={-1}
          onClick={() => setMostrarFicha(false)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title fw-bold mb-0">
                    Ficha Técnica: {reactivo.nombreQuimico}
                  </h5>
                  <small className="text-muted">
                    Código #{reactivo.idReactivo} · Unidad: {unidadLimpia || 'No registrada'}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setMostrarFicha(false)}
                />
              </div>

              <div className="modal-body text-start">
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <span className={`badge ${esCritico ? 'bg-danger' : 'bg-success'}`}>
                    Estado Stock: {estadoAlerta}
                  </span>
                  <span className={`badge ${estadoActivo ? 'bg-primary' : 'bg-secondary'}`}>
                    {estadoActivo ? 'Activo' : 'Inactivo'}
                  </span>
                  <span className="badge bg-secondary">{categoria}</span>
                </div>

                <div className="row g-2 mb-3 small">
                  <div className="col-sm-6">
                    <div className="p-2 bg-light rounded">
                      <strong>Fórmula Química:</strong>{' '}
                      <code>{reactivo.formulaQuimica || 'No registrada'}</code>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div className="p-2 bg-light rounded">
                      <strong>Ubicación Asignada:</strong>{' '}
                      {reactivo.ubicacion || 'Sin asignar'}
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="p-2 border rounded">
                      <strong>Stock Real en Bodega:</strong> {stock} {sufijoUnidad}
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="p-2 border rounded">
                      <strong>Punto de Reorden Mínimo:</strong> {puntoCritico} {sufijoUnidad}
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="p-2 border rounded">
                      <strong>Total Ingresado en Lotes:</strong> {totalIngresado} {sufijoUnidad}
                    </div>
                  </div>
                </div>

                <h6 className="fw-bold mb-2">Lotes Asociados ({lotes.length})</h6>
                <div className="table-responsive border rounded">
                  <table className="table table-sm table-hover align-middle mb-0">
                    <thead className="table-light small text-muted">
                      <tr>
                        <th>ID Lote</th>
                        <th>Marca</th>
                        <th>Fecha Ingreso</th>
                        <th>Fecha Vencimiento</th>
                        <th>Stock Lote</th>
                      </tr>
                    </thead>
                    <tbody className="small">
                      {cargandoLotes ? (
                        <tr>
                          <td colSpan={5} className="text-center py-3 text-muted">
                            Cargando lotes...
                          </td>
                        </tr>
                      ) : lotes.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-3 text-muted">
                            No hay lotes registrados para este reactivo.
                          </td>
                        </tr>
                      ) : (
                        lotes.map((l: any) => {
                          const idLote = l.idLote ?? l.id_lote ?? l.id
                          const idMarca = Number(
                            l.idMarca ?? l.id_marca ?? l.marca?.idMarca ?? l.marca?.id_marca ?? 0
                          )
                          const marca =
                            l.marca?.nombreMarca ??
                            l.marca?.nombre_marca ??
                            l.nombreMarca ??
                            l.nombre_marca ??
                            marcasPorId[idMarca] ??
                            '-'
                          const ingreso = l.fechaIngreso ?? l.fecha_ingreso
                          const vence = l.fechaVencimiento ?? l.fecha_vencimiento
                          const stockLote = Number(
                            l.stockDisponible ?? l.stock_disponible ?? 0
                          )

                          return (
                            <tr key={idLote}>
                              <td className="fw-semibold">#{idLote}</td>
                              <td>{marca}</td>
                              <td>
                                {ingreso ? new Date(ingreso).toLocaleDateString() : '-'}
                              </td>
                              <td>
                                {vence ? new Date(vence).toLocaleDateString() : '-'}
                              </td>
                              <td className="fw-bold">
                                {stockLote} {sufijoUnidad}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setMostrarFicha(false)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}