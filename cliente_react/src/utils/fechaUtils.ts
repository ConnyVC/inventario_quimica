export function calcularDiasRestantes(fechaStr: string): number {
  if (!fechaStr) return 999;
  const [anio, mes, dia] = fechaStr.split('T')[0].split('-').map(Number);
  const fechaVenc = new Date(anio, mes - 1, dia);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.ceil((fechaVenc.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatearFecha(fechaStr: string): string {
  if (!fechaStr) return '-';
  const partes = fechaStr.split('T')[0].split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : fechaStr;
}