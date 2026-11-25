/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: requisito-transmision-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface RequisitoTransmisionResponse {
  id: string;
  transmision_id: string;
  requisito_trib_id: string;
  requisito_trib_descripcion: string | null;
  requisito_trib_nombre?: string | null;
  entregado: boolean;
  estado_revision: 'PENDIENTE' | 'OBSERVADO' | 'VERIFICADO';
  observaciones: string | null;
  verificado_por: string | null;
  verificador_username: string | null;
  fecha_verificacion: Date | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface RequisitoTransmisionCreateResponse {
  message: string;
  id: string;
}

export interface RequisitoTransmisionMessageResponse {
  message: string;
}
