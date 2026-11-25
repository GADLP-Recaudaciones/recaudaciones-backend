/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: sujeto-transmision-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface SujetoTransmisionResponse {
  id: string;
  transmision_id: string;
  persona_natural_id: string | null;
  persona_natural_nombre: string | null;
  persona_natural_documento?: string | null;
  persona_juridica_id: string | null;
  persona_juridica_razon_social: string | null;
  persona_juridica_documento?: string | null;
  rol: string;
  parentesco: string | null;
  participacion: string;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface SujetoTransmisionCreateResponse {
  message: string;
  id: string;
}

export interface SujetoTransmisionMessageResponse {
  message: string;
}
