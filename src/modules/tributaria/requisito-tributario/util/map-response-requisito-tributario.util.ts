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
    tipo_tramite_id: entidad.tipo_tramite_id,
    tipo_tramite_nombre: entidad.tipo_tramite?.nombre ?? null,
    requisito_id: entidad.requisito_id,
    requisito_nombre: entidad.requisito?.nombre ?? null,
    requisito_codigo: entidad.requisito?.codigo ?? null,
    requisito_descripcion: entidad.requisito?.descripcion ?? null,
    orden: entidad.orden,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
