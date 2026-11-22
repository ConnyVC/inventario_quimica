import { jwtDecode } from 'jwt-decode';
import { redirect } from 'react-router-dom';

export interface UserTokenPayload {
  idUsuario: number;
  correo: string;
  idRol: number; // 1: Admin, 2: Docente
  nombreRol: string;
}

export function getUsuarioAutenticado(): UserTokenPayload | null {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const decoded = jwtDecode<UserTokenPayload>(token);
    return decoded;
  } catch (error) {
    return null;
  }
}

// 🛡️ NUEVO: Loader para bloquear páginas que solo los Administradores pueden ver
export function soloAdminLoader() {
  const usuario = getUsuarioAutenticado();

  if (!usuario) {
    return redirect('/auth/login'); // Si no hay sesión, al login
  }

  if (usuario.idRol !== 1) {
    alert('Acceso denegado. Zona exclusiva para administradores.');
    return redirect('/'); // Si es docente, lo expulsa al home general
  }

  return null; // Pasa sin problemas si es admin
}