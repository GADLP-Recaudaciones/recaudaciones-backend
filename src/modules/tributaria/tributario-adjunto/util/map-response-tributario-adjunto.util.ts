import { TributarioAdjunto } from '../entities/tributario-adjunto.entity';
import { TributarioAdjuntoResponse } from '../interface/tributario-adjunto-response.interface';

/**
 * Módulo: Tributaria - Adjunto
 * Archivo: map-response-tributario-adjunto.util.ts
 * Descripción:
 * Convierte una entidad TributarioAdjunto a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: TributarioAdjunto,
): TributarioAdjuntoResponse {
  return {
    id: entidad.id,
    transmision_id: entidad.transmision_id,
    requisito_entregado_id: entidad.requisito_entregado_id,
    nombre_origen: entidad.nombre_origen,
    nombre_archivo: entidad.nombre_archivo,
    ruta: entidad.ruta,
    mime_type: entidad.mime_type,
    tamanio: entidad.tamanio,
    descripcion: entidad.descripcion,
    orden: entidad.orden,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
