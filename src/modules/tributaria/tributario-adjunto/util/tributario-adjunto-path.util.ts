import { join, relative, resolve, sep } from 'path';

const CARPETA_BASE = resolve(process.cwd(), 'uploads', 'tributaria');

export function obtenerCarpetaAdjuntos(nroTramite: string): string {
  return join(CARPETA_BASE, nroTramite, 'archivos');
}

export function obtenerRutaRelativaAdjunto(
  nroTramite: string,
  nombreArchivo: string,
): string {
  return join('uploads', 'tributaria', nroTramite, 'archivos', nombreArchivo);
}

export function resolverRutaAdjunto(ruta: string): string {
  const absoluta = resolve(process.cwd(), ruta);
  const relativa = relative(CARPETA_BASE, absoluta);
  if (!relativa || relativa.startsWith('..') || relativa.includes(`..${sep}`)) {
    throw new Error('La ruta del adjunto no es válida.');
  }
  return absoluta;
}
