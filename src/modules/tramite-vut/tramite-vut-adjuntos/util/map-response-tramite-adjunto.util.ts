import { TramiteAdjunto } from '../entities/tramite-vut-adjunto.entity';
import { TramiteAdjuntoResponse } from '../interface/tramite-adjunto-response.interface';

export function mapearRespuestaAdjunto(
  adjunto: TramiteAdjunto,
): TramiteAdjuntoResponse {
  return {
    id: adjunto.id,
    tramite_id: adjunto.tramite_id,
    nro_tramite: adjunto.tramite?.nro_tramite,
    nombre_origen: adjunto.nombre_origen,
    nombre_archivo: adjunto.nombre_archivo,
    ruta_archivo: adjunto.ruta_archivo,
    mime_type: adjunto.mime_type,
    extension: adjunto.extension,
    tamanio: String(adjunto.tamanio),
    descripcion: adjunto.descripcion,
    estado: adjunto.estado,
    createdAt: adjunto.createdAt,
    responsable_creacion: adjunto.usuario_creador?.username ?? null,
    responsable_actualizacion: adjunto.usuario_actualizador?.username ?? null,
  };
}
