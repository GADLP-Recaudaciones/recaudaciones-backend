/**
 * Módulo: Tributaria - Alícuota
 * Archivo: alicuota-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface AlicuotaResponse {
  id: string;
  subtipo_tramite_id: string;
  subtipo_tramite_nombre: string | null;
  parentesco: string;
  porcentaje: string;
  vigente_desde: string;
  vigente_hasta: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface AlicuotaCreateResponse {
  message: string;
  id: string;
}

export interface AlicuotaMessageResponse {
  message: string;
}