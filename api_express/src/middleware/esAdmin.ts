import { Request, Response, NextFunction } from 'express';

export const esAdmin = (req: Request, res: Response, next: NextFunction) => {
  // Asumimos que 'verificarToken' inyecta los datos del usuario en req.usuario
  const usuario = (req as any).usuario;

  if (usuario && usuario.idRol === 1) {
    return next(); // Es administrador, puede continuar
  }

  return res.status(403).json({ 
    success: false, 
    error: 'Acceso denegado. Se requiere rol de Administrador para realizar esta acción.' 
  });
};