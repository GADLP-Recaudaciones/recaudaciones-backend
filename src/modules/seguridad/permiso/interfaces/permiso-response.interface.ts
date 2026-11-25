/**
 * Módulo: Seguridad - Permiso
 * Archivo: permiso-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo Permiso.
 */

export interface PermisoResponse {
  id: string;
  modulo_id: string;
  modulo_codigo: string;
  modulo_nombre: string;
  codigo: string;
  descripcion: string;
  estado: string;

  responsable_creacion: string | null;
  responsable_actualizacion: string | null;

  fecha_creacion: Date | null;
  fecha_actualizacion: Date | null;
}

export interface PermisoMessageResponse {
  message: string;
}