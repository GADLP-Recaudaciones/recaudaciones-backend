import { RequisitoTransmision } from '../entities/requisito-transmision.entity';
import { RequisitoTransmisionResponse } from '../interface/requisito-transmision-response.interface';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: map-response-requisito-transmision.util.ts
 * Descripción:
 * Convierte una entidad RequisitoTransmision a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: RequisitoTransmision,
): RequisitoTransmisionResponse {
  return {
    id: entidad.id,
    transmision_id: entidad.transmision_id,
    requisito_trib_id: entidad.requisito_trib_id,
    requisito_trib_descripcion:
      entidad.requisito_tributario?.requisito?.descripcion ?? null,
    requisito_trib_nombre: entidad.requisito_tributario?.requisito?.nombre ?? null,
    entregado: entidad.entregado,
    estado_revision: entidad.estado_revision as
      'PENDIENTE' | 'OBSERVADO' | 'VERIFICADO',
    observaciones: entidad.observaciones,
    verificado_por: entidad.verificado_por,
    verificador_username: entidad.verificador?.username ?? null,
    fecha_verificacion: entidad.fecha_verificacion,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
