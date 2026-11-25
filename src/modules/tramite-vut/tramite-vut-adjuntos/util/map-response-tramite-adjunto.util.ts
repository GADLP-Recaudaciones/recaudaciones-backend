import { TramiteAdjunto } from '../entities/tramite-vut-adjunto.entity';
import { TramiteAdjuntoResponse } from '../interface/tramite-adjunto-response.interface';

export function mapearRespuestaAdjunto(adjunto: TramiteAdjunto): TramiteAdjuntoResponse {
  return {
    id: adjunto.id,
    requisito_entregado_id: adjunto.requisito_entregado_id,
    nombre_origen: adjunto.nombre_origen,
    nombre_archivo: adjunto.nombre_archivo,
    mime_type: adjunto.mime_type,
    extension: adjunto.extension,
    descripcion: adjunto.descripcion,
    estado: adjunto.estado,
    created_at: adjunto.created_at,
  };
}
