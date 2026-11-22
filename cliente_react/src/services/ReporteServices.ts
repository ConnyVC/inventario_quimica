import axiosInstance from "./axiosInstance" // O la instancia de axios que uses en tu proyecto

export const getReporteConsumo = async (params?: {
  idAsignatura?: string;
  idDocente?: string;
  periodo?: string;
}) => {
  const { data } = await axiosInstance.get('/reportes/consumo', { params });
  return data?.data ?? data;
};

export const getAsignaturasFiltro = async () => {
  try {
    const { data } = await axiosInstance.get('/reportes/asignaturas');
    return data;
  } catch (error) {
    console.error('Error al cargar asignaturas:', error);
    return [];
  }
}

export const getDocentesFiltro = async () => {
  try {
    const { data } = await axiosInstance.get('/reportes/docentes');
    return data;
  } catch (error) {
    console.error('Error al cargar docentes:', error);
    return [];
  }
}