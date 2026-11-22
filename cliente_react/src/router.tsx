import { createBrowserRouter, redirect, type LoaderFunctionArgs, type ActionFunctionArgs } from "react-router-dom";
import Layout from "./layouts/Layout";
import Home from "./views/CatalogoGeneralReactivos";
import Login, { action as loginAction } from "./views/Login";
import { PrivateRoute } from "./components/PrivateRoute";
import ReactivosCrear, {
  action as reactivoCrearAction,
  loader as reactivosCrearLoader,
} from "./views/ReactivosCrear";
import ReactivosEditar, {
  loader as reactivosEditarLoader,
  action as reactivosEditarAction,
} from "./views/ReactivosEditar";
import { action as reactivoEliminarAction } from "./components/ReactivoFilaCatMaestro";
import Usuarios, { loader as usuariosLoader } from "./views/Usuarios";
import UsuariosCrear, { action as usuariosCrearAction } from "./views/UsuariosCrear";
import { action as usuarioEliminarAction } from "./components/UsuarioFila";
import UsuariosEditar, {
  loader as usuariosEditarLoader,
  action as usuariosEditarAction,
} from "./views/UsuariosEditar";
import { getUsuarioAutenticado } from "./utils/auth";
import Reportes from "./views/Reportes";
import CatalogoReactivos, { loader as catalogoLoader } from "./views/CatalogoMaestroReactivos";
import AlertasOperativas, { loader as alertasLoader } from "./views/AlertasReactivos";
import MovimientosBodega, {
  loader as movimientosLoader,
  action as movimientosAction,
} from "./views/MovimientosBodega";

// Loader rápido para validar si es Administrador (idRol === 1)
const requireAdmin = () => {
  const usuario = getUsuarioAutenticado();
  if (!usuario) return redirect("/login");
  if (Number(usuario.idRol ?? usuario.idRol) !== 1) {
    alert("Acceso denegado. Zona exclusiva para administradores.");
    return redirect("/"); // Lo saca y lo manda al Home
  }
  return null;
};

// Envuelve un loader existente con requireAdmin
const withAdminLoader = <T,>(fn?: (args: LoaderFunctionArgs) => Promise<T> | T) => {
  return async (args: LoaderFunctionArgs) => {
    const error = requireAdmin();
    if (error) return error;
    return fn ? await fn(args) : null;
  };
};

// Envuelve un action existente con requireAdmin
const withAdminAction = <T,>(fn?: (args: ActionFunctionArgs) => Promise<T> | T) => {
  return async (args: ActionFunctionArgs) => {
    const error = requireAdmin();
    if (error) return error;
    return fn ? await fn(args) : null;
  };
};

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
    action: loginAction,
  },
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        element: <PrivateRoute />,
        children: [
          {
            index: true,
            element: <Home />,
          },
          {
            path: "reactivos/crear",
            element: <ReactivosCrear />,
            loader: withAdminLoader(reactivosCrearLoader),
            action: withAdminAction(reactivoCrearAction),
          },
          {
            path: "reactivos/:id/editar",
            element: <ReactivosEditar />,
            loader: withAdminLoader(reactivosEditarLoader),
            action: withAdminAction(reactivosEditarAction),
          },
          {
            path: "reactivos/:id/eliminar",
            loader: withAdminLoader(reactivoEliminarAction as any),
            action: withAdminAction(reactivoEliminarAction),
          },
          {
            path: "usuarios",
            element: <Usuarios />,
            loader: withAdminLoader(usuariosLoader),
          },
          {
            path: "usuarios/crear",
            element: <UsuariosCrear />,
            loader: requireAdmin,
            action: withAdminAction(usuariosCrearAction),
          },
          {
            path: "/usuarios/:id/eliminar",
            action: withAdminAction(usuarioEliminarAction),
          },
          {
            path: "/usuarios/:id/editar",
            element: <UsuariosEditar />,
            loader: withAdminLoader(usuariosEditarLoader),
            action: withAdminAction(usuariosEditarAction),
          },
          {
            path: "reportes",
            element: <Reportes />,
            loader: requireAdmin,
          },
          {
            path: "catalogo",
            element: <CatalogoReactivos />,
            loader: catalogoLoader,
          },
          {
            path: "alertas",
            element: <AlertasOperativas />,
            loader: alertasLoader,
          },
          {
            path: "movimientos",
            element: <MovimientosBodega />,
            loader: withAdminLoader(movimientosLoader),
            action: withAdminAction(movimientosAction),
          },
        ],
      },
    ],
  },
]);