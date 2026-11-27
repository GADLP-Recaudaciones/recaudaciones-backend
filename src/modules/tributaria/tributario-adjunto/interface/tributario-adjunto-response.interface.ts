/**
 * Módulo: Tributaria - Adjunto
 * Archivo: tributario-adjunto-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface TributarioAdjuntoResponse {
  id: string;
  transmision_id: string;
  requisito_entregado_id: string | null;
  nombre_origen: string;
  nombre_archivo: string;
  ruta: string;
  mime_type: string;
  tamanio: number | null;
  descripcion: string | null;
  orden: number;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface TributarioAdjuntoCreateResponse {
  message: string;
  id: string;
}

export interface TributarioAdjuntoMessageResponse {
  message: string;
}
