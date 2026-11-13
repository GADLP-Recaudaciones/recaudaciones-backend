import { Entrega } from '../entities/entrega-tramite.entity';
import { EntregaResponse } from '../interface/entrega-response.interface';

/**
 * Función: mapearRespuestaEntrega
 * Descripción:
 * Convierte una entidad Entrega en su interfaz de respuesta.
 *
 * Desarrollado por: Missael Apaza
 */
export function mapearRespuestaEntrega(entrega: Entrega): EntregaResponse {
  return {
    id: entrega.id,
    tramite_id: entrega.tramite_id,
    fecha_entrega: entrega.fecha_entrega,
    nombre_receptor: entrega.nombre_receptor,
    ci_receptor: entrega.ci_receptor,
    es_titular: entrega.es_titular,
    poder_o_respaldo: entrega.poder_o_respaldo,
    entregado_por_id: entrega.entregado_por_id,
    observacion: entrega.observacion,
    estado: entrega.estado,
  };
}
