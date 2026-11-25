import { Transmision } from '../entities/transmision.entity';
import { TransmisionResponse } from '../interface/transmision-response.interface';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: map-response-transmision.util.ts
 * Descripción:
 * Convierte una entidad Transmision a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(entidad: Transmision): TransmisionResponse {
  return {
    id: entidad.id,
    tramite_id: entidad.tramite_id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    subtipo_tramite_nombre: entidad.subtipo_tramite?.nombre ?? null,
    inmueble_id: entidad.inmueble_id,
    mueble_id: entidad.mueble_id,
    fecha_hecho_generador: entidad.fecha_hecho_generador,
    fecha_liquidacion: entidad.fecha_liquidacion,
    superficie_trans: entidad.superficie_trans,
    base_imponible_doc: entidad.base_imponible_doc,
    base_imponible_dec: entidad.base_imponible_dec,
    ufv_actual: entidad.ufv_actual,
    ufv_hecho_generador: entidad.ufv_hecho_generador,
    estado_transmision: entidad.estado_transmision,
    paso_actual: entidad.paso_actual ?? 'SOLICITUD',
    observaciones: entidad.observaciones,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
