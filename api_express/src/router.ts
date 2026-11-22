import { Router } from "express";
import {
  borrarReactivo,
  crearReactivo,
  editarReactivo,
  getReactivoById,
  getReactivos,
  getReactivosConCantidad,
  getReactivosConCategoria,
} from "./handlers/reactivos";
import {
  borrarCategoria,
  crearCategoria,
  editarCategoria,
  getCategoriaById,
  getCategoriasPeligrosidad,
  getCategoriasConCantidadReactivos,
} from "./handlers/categoriasPeligrosidad";
import {
  crearUsuario,
  login,
  obtenerUsuarios,
  eliminarUsuario,
  editarUsuario,
  getUsuarioById,
} from "./handlers/usuarios";
import { verificarToken } from "./middleware/verificarToken";
import { esAdmin } from "./middleware/esAdmin";
import { getReporteConsumo } from "./handlers/reportes";
import {
  crearAsignatura,
  editarAsignatura,
  eliminarAsignatura,
  listarAsignaturas,
} from "./handlers/asignatura";
import { getDocentesFiltro } from "./handlers/docente";
import { getMarcas, getLotes, createLote, updateLote, deleteLote } from "./handlers/lotes";
import { getMermas, createMerma } from "./handlers/mermas";
import {
  getDocentes,
  getMovimientos,
  createMovimiento,
  updateMovimiento,
} from "./handlers/movimientos";
import {
  listarMarcas,
  cambiarEstadoMarca,
  crearMarca,
  eliminarMarca,
  editarMarca,
} from "./handlers/marca";

const router = Router();

// Login (pública)
router.post("/login", login);

// Middleware global para rutas protegidas
router.use(verificarToken);

// Reactivos
router.get("/reactivos", getReactivos);
router.get("/reactivos/con-cantidad", getReactivosConCantidad);
router.get("/reactivos/con-categoria", getReactivosConCategoria);
router.get("/reactivos/:id", getReactivoById);
router.post("/reactivos", esAdmin, crearReactivo);
router.put("/reactivos/:id", esAdmin, editarReactivo);
router.delete("/reactivos/:id", esAdmin, borrarReactivo);

// Categorías de peligrosidad
router.get("/categorias", getCategoriasPeligrosidad);
router.get("/categorias/con-cantidad", getCategoriasConCantidadReactivos);
router.get("/categorias/:id", getCategoriaById);
router.post("/categorias", esAdmin, crearCategoria);
router.put("/categorias/:id", esAdmin, editarCategoria);
router.delete("/categorias/:id", esAdmin, borrarCategoria);

// Usuarios
router.get("/usuarios", obtenerUsuarios);
router.get("/usuarios/:id", getUsuarioById);
router.post("/usuarios", esAdmin, crearUsuario);
router.put("/usuarios/:id", esAdmin, editarUsuario);
router.delete("/usuarios/:id", esAdmin, eliminarUsuario);

// Reportes y filtros
router.get("/reportes/consumo", esAdmin, getReporteConsumo);
router.get("/asignaturas/filtro", listarAsignaturas);
router.get("/docentes/filtro", getDocentesFiltro);

// Marcas
router.get("/marcas", listarMarcas);
router.get("/marcas/activas", getMarcas);
router.post("/marcas", esAdmin, crearMarca);
router.put("/marcas/:id", esAdmin, editarMarca);
router.patch("/marcas/:id/estado", esAdmin, cambiarEstadoMarca);
router.delete("/marcas/:id", esAdmin, eliminarMarca);

// Asignaturas
router.get("/asignaturas", listarAsignaturas);
router.post("/asignaturas", esAdmin, crearAsignatura);
router.put("/asignaturas/:id", esAdmin, editarAsignatura);
router.delete("/asignaturas/:id", esAdmin, eliminarAsignatura);

// Lotes
router.get("/lotes", getLotes);
router.post("/lotes", esAdmin, createLote);
router.put("/lotes/:id", esAdmin, updateLote);
router.delete("/lotes/:id", esAdmin, deleteLote);

// Mermas y ajustes
router.get("/mermas", getMermas);
router.post("/mermas", esAdmin, createMerma);

// Despachos, docentes y bitácora
router.get("/docentes", getDocentes);
router.get("/movimientos", getMovimientos);
router.post("/movimientos", esAdmin, createMovimiento);
router.put("/movimientos/:id", esAdmin, updateMovimiento);

export default router;