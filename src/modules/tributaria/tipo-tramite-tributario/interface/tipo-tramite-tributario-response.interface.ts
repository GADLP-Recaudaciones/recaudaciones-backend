/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: tipo-tramite-tributario-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface TipoTramiteTributarioResponse {
  id: string;
  codigo: string;
  nombre: string;
  grupo: string | null;
  ocurrencia: number | null;
  descripcion: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface TipoTramiteTributarioCreateResponse {
  message: string;
  id: string;
}

export interface TipoTramiteTributarioMessageResponse {
  message: string;
}
