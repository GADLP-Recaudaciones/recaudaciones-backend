/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: requisito-tributario-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface RequisitoTributarioResponse {
  id: string;
  tipo_tramite_id: string;
  tipo_tramite_nombre: string | null;
  requisito_id: string;
  requisito_nombre: string | null;
  requisito_codigo: string | null;
  requisito_descripcion: string | null;
  orden: number;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface RequisitoTributarioCreateResponse {
  message: string;
  id: string;
  ids: string[];
  total: number;
}

export interface RequisitoTributarioMessageResponse {
  message: string;
}
