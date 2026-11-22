export type DireccionOrden = 'asc' | 'desc';
export type CampoPrincipal = 'none' | 'asignatura' | 'fecha';
export type OrdenReactivo = 'none' | 'asc' | 'desc';

export interface GrupoConsumo {
  clave: string;
  titulo: string;
  items: any[];
}

export const extractArray = (res: any): any[] => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

export function parsearFechaValor(fechaRaw: unknown): number {
  if (!fechaRaw) return 0;
  if (fechaRaw instanceof Date) return fechaRaw.getTime();
  const str = String(fechaRaw).trim();
  const matchSlash = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (matchSlash) {
    const [, dd, mm, yyyy] = matchSlash;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd)).getTime();
  }
  const parsed = Date.parse(str);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatearFechaCorta(fechaRaw: unknown): string {
  if (!fechaRaw) return 'N/A';
  const d = new Date(String(fechaRaw));
  if (!Number.isNaN(d.getTime())) return d.toLocaleDateString();
  return String(fechaRaw);
}

export function ordenarConsumos(
  consumos: any[],
  campoPrincipal: CampoPrincipal,
  dirPrincipal: DireccionOrden,
  ordenReactivo: OrdenReactivo
): any[] {
  const copia = [...consumos];

  const compararAsignatura = (a: any, b: any) => {
    const valA = String(a.codigoAsignatura ?? a.nombreAsignatura ?? '').trim();
    const valB = String(b.codigoAsignatura ?? b.nombreAsignatura ?? '').trim();
    return valA.localeCompare(valB, 'es', { sensitivity: 'base' });
  };

  const compararFecha = (a: any, b: any) => {
    return parsearFechaValor(a.fechaRetiro) - parsearFechaValor(b.fechaRetiro);
  };

  const compararReactivo = (a: any, b: any) => {
    const valA = String(a.reactivoQuimico ?? '').trim();
    const valB = String(b.reactivoQuimico ?? '').trim();
    return valA.localeCompare(valB, 'es', { sensitivity: 'base' });
  };

  copia.sort((a, b) => {
    if (campoPrincipal === 'none' && ordenReactivo !== 'none') {
      const cmpR = compararReactivo(a, b);
      if (cmpR !== 0) return ordenReactivo === 'asc' ? cmpR : -cmpR;
      return compararFecha(b, a);
    }

    if (campoPrincipal === 'asignatura') {
      const cmpA = compararAsignatura(a, b);
      if (cmpA !== 0) return dirPrincipal === 'asc' ? cmpA : -cmpA;
    } else if (campoPrincipal === 'fecha') {
      const cmpF = compararFecha(a, b);
      if (cmpF !== 0) return dirPrincipal === 'asc' ? cmpF : -cmpF;
    }

    if (ordenReactivo !== 'none') {
      const cmpR = compararReactivo(a, b);
      if (cmpR !== 0) return ordenReactivo === 'asc' ? cmpR : -cmpR;
    }

    return Number(a.idConsumo ?? 0) - Number(b.idConsumo ?? 0);
  });

  return copia;
}

export function agruparConsumosPorAsignatura(
  consumosOrdenados: any[],
  campoPrincipal: CampoPrincipal,
  dirPrincipal: DireccionOrden
): GrupoConsumo[] {
  const mapa = new Map<string, GrupoConsumo>();

  for (const item of consumosOrdenados) {
    const cod = String(item.codigoAsignatura || 'N/A').trim();
    const nom = String(item.nombreAsignatura || '').trim();
    const clave = `${cod}__${nom}`;
    const titulo = nom ? `${cod} - ${nom}` : cod;

    if (!mapa.has(clave)) {
      mapa.set(clave, { clave, titulo, items: [] });
    }
    mapa.get(clave)!.items.push(item);
  }

  const grupos = Array.from(mapa.values());
  if (campoPrincipal === 'asignatura' && dirPrincipal === 'desc') {
    grupos.sort((a, b) => b.titulo.localeCompare(a.titulo, 'es', { sensitivity: 'base' }));
  } else {
    grupos.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' }));
  }
  return grupos;
}