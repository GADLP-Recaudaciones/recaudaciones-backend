/**
 * Módulo: Tributaria - Mueble
 * Archivo: mueble-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface MuebleResponse {
  id: string;
  numero_mueble: string;
  tipo_bien: string;
  descripcion: string;
  matricula: string | null;
  marca: string | null;
  modelo: string | null;
  anio: number | null;
  placa: string | null;
  valor: string | null;
  detalle: Record<string, unknown> | null;
  eslora: string | null;
  material_construccion: string | null;
  potencia_motor: string | null;
  cilindrada: string | null;
  procedencia: string | null;
  tipo_casco: string | null;
  tipo_vehiculo: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface MuebleCreateResponse {
  message: string;
  id: string;
}

export interface MuebleMessageResponse {
  message: string;
}
