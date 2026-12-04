import { Request, Response } from "express"
import { Op, fn, col, where } from "sequelize"
import Reactivo from "../models/Reactivo"
import Categoria from "../models/CategoriaPeligrosidad"
import Lote from "../models/Lote"
import { registrarHistorial } from "../utils/auditoria"

const normalizarTexto = (valor: unknown): string =>
  String(valor ?? "").trim().replace(/\s+/g, " ")

// Lista todos los reactivos
export const getReactivos = async (request: Request, response: Response) => {
  try {
    const reactivos = await Reactivo.findAll({
      order: [["idReactivo", "ASC"]],
    })
    response.json({ data: reactivos })
  } catch (error) {
    console.error("Error al listar reactivos:", error)
    response.status(500).json({ error: "Error interno al obtener los reactivos" })
  }
}

// Lista cantidad de reactivos
export const getReactivosConCantidad = async (request: Request, response: Response) => {
  try {
    const total = await Reactivo.count()
    response.json({ data: { total } })
  } catch (error) {
    console.error("Error al obtener cantidad de reactivos:", error)
    response.status(500).json({ error: "Error interno al contar reactivos" })
  }
}

// Lista info de un reactivo segun su id
export const getReactivoById = async (request: Request, response: Response) => {
  try {
    const idReactivo = Number(request.params.id)
    if (!idReactivo) {
      return response.status(400).json({ error: "ID de reactivo inválido" })
    }

    const reactivo = await Reactivo.findByPk(idReactivo)
    if (!reactivo) {
      return response.status(404).json({ error: "Reactivo no encontrado" })
    }

    response.json({ data: reactivo })
  } catch (error) {
    console.error("Error al buscar reactivo por ID:", error)
    response.status(500).json({ error: "Error interno al obtener el reactivo" })
  }
}

// Lista los reactivos indicando la categoria a la que pertenecen
export const getReactivosConCategoria = async (request: Request, response: Response) => {
  try {
    const reactivos = await Reactivo.findAll({
      include: [
        {
          model: Categoria,
          attributes: ["idCategoria", "nombreCategoria"],
        },
      ],
      order: [
        ["nombreQuimico", "ASC"],
        ["idCategoria", "DESC"],
      ],
    })
    response.json({ data: reactivos })
  } catch (error) {
    console.error("Error al listar reactivos con categoría:", error)
    response.status(500).json({ error: "Error interno al obtener reactivos con categoría" })
  }
}

// Crear un reactivo
export const crearReactivo = async (request: Request, response: Response) => {
  try {
    const nombreQuimico = normalizarTexto(request.body.nombreQuimico)
    const formulaQuimica = normalizarTexto(request.body.formulaQuimica)
    const unidadMedida = normalizarTexto(request.body.unidadMedida)
    const idCategoriaRaw = request.body.idCategoria
    const idCategoria =
      idCategoriaRaw === "" || idCategoriaRaw === undefined || idCategoriaRaw === null
        ? null
        : Number(idCategoriaRaw)

    if (!nombreQuimico) {
      return response.status(400).json({
        success: false,
        error: "El nombre del reactivo químico es obligatorio.",
      })
    }

    // Validar duplicidad de nombre químico usando el nombre real de columna en BD
    const duplicadoNombre = await Reactivo.findOne({
      where: where(fn("LOWER", col("nombre_quimico")), nombreQuimico.toLowerCase()),
    })
    if (duplicadoNombre) {
      return response.status(400).json({
        success: false,
        error: `Ya existe un reactivo registrado con el nombre "${nombreQuimico}".`,
      })
    }

    // Validar duplicidad de fórmula química (si viene informada)
    if (formulaQuimica) {
      const duplicadoFormula = await Reactivo.findOne({
        where: where(fn("LOWER", col("formula_quimica")), formulaQuimica.toLowerCase()),
      })
      if (duplicadoFormula) {
        return response.status(400).json({
          success: false,
          error: `Ya existe un reactivo registrado con la fórmula "${formulaQuimica}".`,
        })
      }
    }

    const reactivoNuevo = await Reactivo.create({
      ...request.body,
      nombreQuimico,
      formulaQuimica: formulaQuimica || null,
      unidadMedida: unidadMedida || null,
      idCategoria: idCategoria && !Number.isNaN(idCategoria) ? idCategoria : null,
    })

    await registrarHistorial({
      req: request,
      accion: "AGREGAR",
      tabla: "tbl_reactivo",
      registroId: Number(reactivoNuevo.get("idReactivo")),
      descripcion: `Se creó el reactivo ${nombreQuimico}${formulaQuimica ? ` (${formulaQuimica})` : ""}`,
    })

    response.status(201).json({ data: reactivoNuevo })
  } catch (error) {
    console.error("Error al crear reactivo:", error)
    response.status(500).json({ success: false, error: "Error interno al crear reactivo" })
  }
}

// Editar un reactivo
export const editarReactivo = async (request: Request, response: Response) => {
  try {
    const idReactivo = Number(request.params.id)
    if (!idReactivo) {
      return response.status(400).json({ success: false, error: "ID de reactivo inválido" })
    }

    const reactivo = await Reactivo.findByPk(idReactivo)
    if (!reactivo) {
      return response.status(404).json({ success: false, error: "Reactivo no encontrado" })
    }

    const nombreQuimico =
      request.body.nombreQuimico !== undefined
        ? normalizarTexto(request.body.nombreQuimico)
        : normalizarTexto(reactivo.get("nombreQuimico"))

    const formulaQuimica =
      request.body.formulaQuimica !== undefined
        ? normalizarTexto(request.body.formulaQuimica)
        : normalizarTexto(reactivo.get("formulaQuimica"))

    const unidadMedida =
      request.body.unidadMedida !== undefined
        ? normalizarTexto(request.body.unidadMedida) || null
        : reactivo.get("unidadMedida")

    let idCategoria = reactivo.get("idCategoria")
    if (request.body.idCategoria !== undefined) {
      const raw = request.body.idCategoria
      const parsed = raw === "" || raw === null ? null : Number(raw)
      idCategoria = parsed && !Number.isNaN(parsed) ? parsed : null
    }

    if (!nombreQuimico) {
      return response.status(400).json({
        success: false,
        error: "El nombre del reactivo químico no puede quedar vacío.",
      })
    }

    // Validar duplicidad de nombre químico excluyendo el reactivo actual
    const duplicadoNombre = await Reactivo.findOne({
      where: {
        id_reactivo: { [Op.ne]: idReactivo },
        [Op.and]: where(fn("LOWER", col("nombre_quimico")), nombreQuimico.toLowerCase()),
      },
    })
    if (duplicadoNombre) {
      return response.status(400).json({
        success: false,
        error: `Ya existe otro reactivo con el nombre "${nombreQuimico}".`,
      })
    }

    // Validar duplicidad de fórmula química excluyendo el reactivo actual
    if (formulaQuimica) {
      const duplicadoFormula = await Reactivo.findOne({
        where: {
          id_reactivo: { [Op.ne]: idReactivo },
          [Op.and]: where(fn("LOWER", col("formula_quimica")), formulaQuimica.toLowerCase()),
        },
      })
      if (duplicadoFormula) {
        return response.status(400).json({
          success: false,
          error: `Ya existe otro reactivo con la fórmula "${formulaQuimica}".`,
        })
      }
    }

    await reactivo.update({
      ...request.body,
      nombreQuimico,
      formulaQuimica: formulaQuimica || null,
      unidadMedida,
      idCategoria,
    })

    await registrarHistorial({
      req: request,
      accion: "MODIFICAR",
      tabla: "tbl_reactivo",
      registroId: idReactivo,
      descripcion: `Se modificó el reactivo ${nombreQuimico}${formulaQuimica ? ` (${formulaQuimica})` : ""}`,
    })

    response.json({ data: reactivo })
  } catch (error) {
    console.error("Error al editar reactivo:", error)
    response.status(500).json({ success: false, error: "Error interno al editar reactivo" })
  }
}

// Borra un reactivo
export const borrarReactivo = async (request: Request, response: Response) => {
  try {
    const idReactivo = Number(request.params.id)
    if (!idReactivo) {
      return response.status(400).json({ success: false, error: "ID de reactivo inválido" })
    }

    const reactivo = await Reactivo.findByPk(idReactivo)
    if (!reactivo) {
      return response.status(404).json({ success: false, error: "Reactivo no encontrado" })
    }

    // No permitir eliminar si tiene lotes asociados
    const lotesAsociados = await Lote.count({
      where: { idReactivo },
    })

    if (lotesAsociados > 0) {
      return response.status(400).json({
        success: false,
        error: `No se puede eliminar el reactivo porque tiene ${lotesAsociados} lote(s) asociado(s).`,
      })
    }

    const nombrePrevio = normalizarTexto(reactivo.get("nombreQuimico"))

    await reactivo.destroy()

    await registrarHistorial({
      req: request,
      accion: "ELIMINAR",
      tabla: "tbl_reactivo",
      registroId: idReactivo,
      descripcion: `Se eliminó el reactivo ${nombrePrevio || `ID ${idReactivo}`}`,
    })

    response.json({ data: "Reactivo borrado" })
  } catch (error) {
    console.error("Error al borrar reactivo:", error)
    response.status(500).json({ success: false, error: "Error interno al borrar reactivo" })
  }
}