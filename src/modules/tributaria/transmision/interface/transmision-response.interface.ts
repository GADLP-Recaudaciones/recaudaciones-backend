/**
 * Módulo: Tributaria - Transmisión
 * Archivo: transmision-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface TransmisionResponse {
  id: string;
  tramite_id: string;
  subtipo_tramite_id: string;
  subtipo_tramite_nombre: string | null;
  inmueble_id: string | null;
  mueble_id: string | null;
  fecha_hecho_generador: string | null;
  fecha_liquidacion: string | null;
  superficie_trans: string | null;
  base_imponible_doc: string | null;
  base_imponible_dec: string | null;
  ufv_actual: string | null;
  ufv_hecho_generador: string | null;
  estado_transmision: string;
  paso_actual: string;
  observaciones: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  tipo_tramite_id?: string | null;
  nro_tramite?: string | null;
  fecha_ingreso?: string | null;
  persona_natural_id?: string | null;
  persona_juridica_id?: string | null;
  persona_nombre?: string | null;
  persona_documento?: string | null;
}

export interface TransmisionCreateResponse {
  message: string;
  id: string;
}

export interface AtencionTributariaCreateResponse {
  message: string;
  tramite_id: string;
  transmision_id: string;
  nro_tramite: string;
  paso_actual: string;
}

export interface TransmisionMessageResponse {
  message: string;
}
