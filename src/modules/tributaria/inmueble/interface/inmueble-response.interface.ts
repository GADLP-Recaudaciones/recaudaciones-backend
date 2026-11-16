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
  subtipo_tramite_id: string;
  subtipo_tramite_nombre: string | null;
  codigo_catastral: string | null;
  folio_real: string | null;
  direccion: string;
  localidad: string | null;
  urbano_rural: string;
  superficie_total: string;
  tipo_vivienda: string | null;
  valor_catastral: string | null;
  gestion: number;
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