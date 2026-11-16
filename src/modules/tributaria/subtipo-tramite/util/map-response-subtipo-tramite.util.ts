import { SubtipoTramite } from '../entities/subtipo-tramite.entity';
import { SubtipoTramiteResponse } from '../interface/subtipo-tramite-response.interface';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: map-response-subtipo-tramite.util.ts
 * Descripción:
 * Convierte una entidad SubtipoTramite a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: SubtipoTramite,
): SubtipoTramiteResponse {
  return {
    id: entidad.id,
    tipo_tramite_id: entidad.tipo_tramite_id,
    tipo_tramite_nombre: entidad.tipo_tramite?.nombre ?? null,
    codigo: entidad.codigo,
    nombre: entidad.nombre,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}