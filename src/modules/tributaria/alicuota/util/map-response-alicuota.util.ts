import { Alicuota } from '../entities/alicuota.entity';
import { AlicuotaResponse } from '../interface/alicuota-response.interface';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: map-response-alicuota.util.ts
 * Descripción:
 * Convierte una entidad Alicuota a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(entidad: Alicuota): AlicuotaResponse {
  return {
    id: entidad.id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    subtipo_tramite_nombre: entidad.subtipo_tramite?.nombre ?? null,
    parentesco: entidad.parentesco,
    porcentaje: entidad.porcentaje,
    vigente_desde: entidad.vigente_desde,
    vigente_hasta: entidad.vigente_hasta,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}