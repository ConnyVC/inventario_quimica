import { Link, Form, redirect, type ActionFunctionArgs } from 'react-router-dom'
import type { Reactivo } from '../types/reactivo'
import { reactivoBorrar } from '../services/ReactivoService'

type ReactivoFilaCatMaestroProps = {
  reactivo: Reactivo & {
    categoriaNombre?: string
  }
  nombrePeligro: string
  colorBadge: string
  onVerFicha: (reactivo: Reactivo) => void
  esAdmin?: boolean
}

// Action que procesa el borrado
export async function action({ params }: ActionFunctionArgs) {
  if (params.id !== undefined) {
    const respuesta = await reactivoBorrar(Number(params.id))
    if (!respuesta.success) {
      console.error(respuesta.error)
      const msg = encodeURIComponent(
        respuesta.error || 'No se pudo eliminar el reactivo.'
      )
      return redirect(`/catalogo?errorEliminar=${msg}`)
    }
  }
  return redirect('/catalogo')
}

export default function ReactivoFilaCatMaestro({
  reactivo,
  nombrePeligro,
  colorBadge,
  esAdmin = false,
}: ReactivoFilaCatMaestroProps) {
  const stock = Number(reactivo.cantidadDisponible ?? reactivo.stockReal ?? 0)
  const reorden = Number(reactivo.puntoReordenMinimo ?? reactivo.puntoCritico ?? 0)
  const esCritico = stock <= reorden

  return (
    <tr>
      <td className="fw-bold text-muted">#{reactivo.idReactivo}</td>
      <td>
        <span className="fw-bold d-block text-dark">{reactivo.nombreQuimico}</span>
        <small className="text-muted">Insumo / Reactivo de bodega</small>
      </td>
      <td>
        <span className="text-danger fw-semibold font-monospace">
          {reactivo.formulaQuimica || 'S/F'}
        </span>
      </td>
      <td>
        <span className={`badge rounded-pill px-3 py-2 ${colorBadge}`}>
          {nombrePeligro}
        </span>
      </td>
      <td>
        <span className="badge bg-light text-dark border font-monospace">
          {reactivo.ubicacion || 'Sin asignar'}
        </span>
      </td>
      <td>
        <span className={`fw-bold ${esCritico ? 'text-danger' : 'text-dark'}`}>
          {stock} {reactivo.unidadMedida}
        </span>
      </td>
      <td className="text-muted">
        {reorden} {reactivo.unidadMedida}
      </td>
      <td className="text-end">
        <div className="d-flex justify-content-end gap-1">
          
          {esAdmin && (
            <>
              <Link
                to={`/reactivos/${reactivo.idReactivo}/editar`}
                className="btn btn-outline-secondary btn-sm px-2"
              >
                Editar
              </Link>

              <Form
                method="POST"
                action={`/reactivos/${reactivo.idReactivo}/eliminar`}
                onSubmit={(e) => {
                  if (!confirm('¿Deseas eliminar este reactivo del catálogo maestro?')) {
                    e.preventDefault()
                  }
                }}
              >
                <button type="submit" className="btn btn-outline-danger btn-sm px-2">
                  Eliminar
                </button>
              </Form>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}