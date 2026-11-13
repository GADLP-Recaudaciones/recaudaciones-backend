import { Derivacion } from '../entities/derivacion.entity';
import { DerivacionResponse } from '../interface/derivacion-response.interface';

export function mapearRespuesta(derivacion: Derivacion): DerivacionResponse {
  return {
    id: derivacion.id,
    tramite_id: derivacion.tramite_id,
    dependencia_destino_id: derivacion.dependencia_destino_id,
    dependencia_destino: {
      id: derivacion.dependenciaDestino.id,
      codigo: derivacion.dependenciaDestino.codigo,
      nombre: derivacion.dependenciaDestino.nombre,
      abreviacion: derivacion.dependenciaDestino.abreviacion,
    },
    fecha_derivacion: derivacion.fecha_derivacion,
    estado_derivacion: derivacion.estado_derivacion,
    recibido_por: derivacion.recibido_por,
    fecha_recepcion: derivacion.fecha_recepcion,
    observacion: derivacion.observacion,
    estado: derivacion.estado,
    createdAt: derivacion.createdAt,
    updatedAt: derivacion.updatedAt,
  };
}
