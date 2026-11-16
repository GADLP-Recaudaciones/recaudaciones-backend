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
  subtipo_tramite_id: string;
  subtipo_tramite_nombre: string | null;
  requisito_id: string;
  requisito_descripcion: string | null;
  obligatorio: boolean;
  orden: number;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface RequisitoTributarioCreateResponse {
  message: string;
  id: string;
}

export interface RequisitoTributarioMessageResponse {
  message: string;
}