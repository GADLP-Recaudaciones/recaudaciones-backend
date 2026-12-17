/**
 * Módulo: Tributaria - Inmueble
 * Archivo: inmueble-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface InmuebleResponse {
  id: string;
  numero_inmueble: string;
  municipio_id: string | null;
  municipio_nombre: string | null;
  provincia_id: string | null;
  provincia_nombre: string | null;
  codigo_catastral: string | null;
  folio_real: string | null;
  direccion: string;
  latitud: string | null;
  longitud: string | null;
  superficie_transferida: string | null;
  localidad: string | null;
  zona: string | null;
  superficie_total: string;
  tipo_inmueble: string | null;
  valor_catastral: string | null;
  unidad_medida: string | null;
  ambito: string | null;
  gestion_catastro: number;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface InmuebleCreateResponse {
  message: string;
  id: string;
}

export interface InmuebleMessageResponse {
  message: string;
}
