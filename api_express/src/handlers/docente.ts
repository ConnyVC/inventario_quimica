import { Request, Response } from "express";
import Docente from "../models/Docente";

export const getDocentesFiltro = async (_req: Request, res: Response) => {
  const docentes = await Docente.findAll({ where: { estado: 1 } });
  res.json(docentes);
};