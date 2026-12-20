import { join } from 'path';

const CARPETA_BASE = join('uploads', 'tributaria');

export function obtenerCarpetaFormularios(nroTramite: string): string {
  return join(process.cwd(), CARPETA_BASE, nroTramite, 'formularios');
}

export function obtenerRutaRelativaFormulario(
  nroTramite: string,
  nombreArchivo: string,
): string {
  return join(CARPETA_BASE, nroTramite, 'formularios', nombreArchivo);
}

export function nombreArchivoFormulario(
  _esInmueble: boolean,
  transmisionId: string,
): string {
  return `${transmisionId}.pdf`;
}