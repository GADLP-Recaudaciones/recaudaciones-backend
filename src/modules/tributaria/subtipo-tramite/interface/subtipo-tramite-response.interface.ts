/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: subtipo-tramite-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface SubtipoTramiteResponse {
  id: string;
  tipo_tramite_id: string;
  tipo_tramite_nombre: string | null;
  codigo: string;
  nombre: string;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface SubtipoTramiteCreateResponse {
  message: string;
  id: string;
}

export interface SubtipoTramiteMessageResponse {
  message: string;
}