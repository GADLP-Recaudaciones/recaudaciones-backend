import { RequisitoTributario } from '../entities/requisito-tributario.entity';
import { RequisitoTributarioResponse } from '../interface/requisito-tributario-response.interface';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: map-response-requisito-tributario.util.ts
 * Descripción:
 * Convierte una entidad RequisitoTributario a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: RequisitoTributario,
): RequisitoTributarioResponse {
  return {
    id: entidad.id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    subtipo_tramite_nombre: entidad.subtipo_tramite?.nombre ?? null,
    requisito_id: entidad.requisito_id,
    requisito_descripcion: entidad.requisito?.descripcion ?? null,
    obligatorio: entidad.obligatorio,
    orden: entidad.orden,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}