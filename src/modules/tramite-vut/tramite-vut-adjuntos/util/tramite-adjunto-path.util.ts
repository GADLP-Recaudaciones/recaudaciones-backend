import { resolve, join } from 'path';

const CARPETA_BASE = resolve(process.cwd(), 'uploads', 'tramites-vut');

export function obtenerCarpetaBaseAdjuntos(): string {
  return CARPETA_BASE;
}

export function obtenerCarpetaAdjuntos(nroTramite: string): string {
  return join(CARPETA_BASE, nroTramite, 'archivos');
}

export function obtenerRutaRelativaAdjunto(
  nroTramite: string,
  nombreArchivo: string,
): string {
  return join('uploads', 'tramites-vut', nroTramite, 'archivos', nombreArchivo);
}
